import { randomUUID as uid, randomInt, createHash } from "node:crypto";
import { readFileSync, realpathSync, lstatSync } from "node:fs";
import { isAbsolute, relative, join, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual as equal } from "node:util";
export const read = (f) =>
  readFileSync(new URL(f, import.meta.url), "utf8").replace(/^\uFEFF/, "");
const demo = JSON.parse(read("config.json"));
const template = JSON.parse(read("docs.json"));
export const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");
function requireField(ok, key) {
  if (!ok) throw Error("正式版未启动，请核对：" + key);
}
// On-site paper delivery. This carries a researcher's report, not a verified
// institutional document. Keep its provenance separate from electronic consent.
const scoring = "M30-RIASEC-0-4-HOLD";
export const paperItemsHash = digest(JSON.stringify({
  items:template.items, choices:template.choices, order:demo.interest_measure.fixed_dimension_order, scoring,
}));
export function paperDocuments() {
  const d = structuredClone(template);
  delete d["01"];
  delete d["08"];
  d["02"][1] = "第 1 页，共 2 页";
  d["02"][8] = "第 2 页，共 2 页";
  return d;
}
export function paperConfig() {
  return {
    source_status:"SITE_CONFIRMED", study_id:"HCII1103", stage:"S2", config_version:"S2-A-4.2-P9",
    candidate_only:false, formal_mode_enabled:true, tasks:demo.tasks, relay:demo.relay,
    timing_seconds:demo.timing_demo_only_seconds,
    allocation:{method:"randomized_permuted_blocks",block_size:4,ratio:{GAME:1,SCENARIO:1}},
    interest_measure:{
      instrument_version:"M30-ZH-"+paperItemsHash.slice(0,12),
      fixed_dimension_order:demo.interest_measure.fixed_dimension_order,
    },
  };
}
function siteRelease(folder, load, r, hash) {
  requireField(r.study==="HCII1103" && r.stage==="S2" && r.delivery==="PAPER" &&
    r.cap===20 && r.limitType==="STAGE_ASSIGNMENTS" && r.scoring===scoring &&
    /^[a-f0-9]{64}$/.test(r.build), "现场版本、计分和本阶段分配上限");
  const {json:site}=load("site.json",r.siteSha256);
  requireField(site?.basis==="USER_REPORTED" && typeof site.reference==="string" && site.reference.trim() &&
    Number.isFinite(Date.parse(site.recordedAt)) && site.questionnaireSha256===paperItemsHash &&
    site.writtenApprovalOrExemptionReported===true && site.questionnaireAndScoringMatchReported===true &&
    site.paperConsentAndDebriefReported===true, "现场确认来源、范围与问卷版本");
  const {json:config}=load("config.json",r.configSha256);
  const {json:docs}=load("docs.json",r.docsSha256);
  requireField(equal(config,paperConfig()) && equal(docs,paperDocuments()),"现场配置和题本");
  const rules={protocol:config.config_version,consent:"PAPER",prompt:"05-"+digest(JSON.stringify(docs["05"])).slice(0,12),
    score:scoring,cap:r.cap,limitType:r.limitType,stop:null,snapshot:null};
  return {folder,config,docs,rules,hash,program:r.build,materials:[],delivery:"PAPER",basis:site.basis};
}
function releaseConfig() {
  if (process.argv.includes("--fingerprint")) return null;
  const requested = process.env.S2_RELEASE;
  if (requested === undefined) return null;
  requireField(requested && isAbsolute(requested), "项目外核准目录的绝对路径");
  requireField(process.env.S2_TEST !== "1" && process.env.S2_PREVIEW !== "1" &&
    (!process.env.S2_PORT || process.env.S2_PORT === "4325"), "仅限独立正式端口 4325，禁止测试或预览");
  const folder = realpathSync(requested);
  const project = realpathSync(fileURLToPath(new URL("../../../", import.meta.url)));
  const rel = relative(project, folder);
  requireField((isAbsolute(rel) || rel.startsWith(".." + sep)) &&
    !folder.startsWith("\\\\") && lstatSync(folder).isDirectory(), "项目外的本机受控目录");
  function load(name, sha) {
    const file = join(folder, name);
    requireField(lstatSync(file).isFile(), name);
    const bytes = readFileSync(file);
    const hash = digest(bytes);
    if (name !== "release.json")
      requireField(typeof sha === "string" && hash === sha.toLowerCase(), name + " SHA-256");
    try {
      const json = JSON.parse(bytes.toString("utf8").replace(/^\uFEFF/, ""));
      return {json, hash};
    } catch {
      // An invalid document must not echo potentially sensitive input.
      throw Error("请检查 JSON 格式：" + name);
    }
  }
  const {json:r, hash} = load("release.json");
  if (r?.source === "SITE_CONFIRMED") return siteRelease(folder,load,r,hash);
  requireField(r?.study === "HCII1103" && r.stage === "S2" && r.source === "AUTHORIZED",
    "研究、阶段与来源");
  for (const key of ["teamAttestation", "approvalCoversStudy2", "instrumentApproved", "storageApproved"])
    requireField(r[key] === true, key);
  const blocked = /SYNTHETIC|演练|试填|虚构答案|未验证|M30-ZH-REVIEW|待审稿/i;
  const blank = /待核|待定|未定|未填|请填写|待填|待确认|待批准|未批准|未知|未获批|未审批|待审|未设置|未核准|^[_?？\-— ]+$|^(?:TBD|TODO|NULL|UNKNOWN|N\/A|NA|填写)$/i;
  const safe = x => typeof x === "string" && x.trim() &&
    !blocked.test(x) && !/[<>]/.test(x);
  const filled = x => safe(x) && !blank.test(x.trim());
  for (const key of ["ethicsRef","consent","instrument","protocol","prompt","score","freezeRef","allocationRef"])
    requireField(filled(r[key]), key);
  for (const key of ["protocol","instrument","prompt","consent","score"])
    requireField(!/(?:^|[-_. ])(?:SYN|DEMO|REVIEW)(?:$|[-_. ])/i.test(r[key]), key);
  requireField(r.scoring === "M30-RIASEC-0-4-HOLD", "核准的 30 题计分及缺失规则");
  requireField(Number.isSafeInteger(r.cap) && r.cap > 0, "冻结的累计分配上限");
  for (const key of ["stop","snapshot"])
    requireField(r[key] === null || (typeof r[key] === "string" &&
      /T.+(?:Z|[+-]\d\d:\d\d)$/.test(r[key]) && Number.isFinite(Date.parse(r[key]))), key);
  requireField(typeof r.build === "string" && /^[a-f0-9]{64}$/i.test(r.build), "程序指纹");
  const {json:config} = load("config.json",r.configSha256);
  requireField(config?.source_status === r.source && config.stage === "S2" &&
    config.study_id === r.study && config.candidate_only === false &&
    config.formal_mode_enabled === true && filled(config.config_version) &&
    !/(?:^|[-_. ])(?:SYN|DEMO|REVIEW)(?:$|[-_. ])/i.test(config.config_version) &&
    !blocked.test(JSON.stringify(config)) && !config.timing_demo_only_seconds &&
    !config.allocation?.synthetic_cap, "正式任务配置与版本");
  requireField(equal(config.tasks, demo.tasks) && equal(config.relay, demo.relay) && equal(config.timing_seconds, demo.timing_demo_only_seconds),
    "已核程序对应的三个事件、活动、接力选项和时限");
  requireField(config.interest_measure?.instrument_version === r.instrument &&
    equal(config.interest_measure?.fixed_dimension_order, demo.interest_measure.fixed_dimension_order),
    "正式量表版本与固定题序");
  const {json:docs} = load("docs.json",r.docsSha256);
  const {json:materials} = load("materials.json",r.materialsSha256);
  requireField(Array.isArray(materials) && materials.length === 21 &&
    materials.every(x => filled(x) && !/[\[【](?:填写|渠道|截止日期或事件|截止日|获准渠道|核准办法|获批渠道与截止规则)[\]】]/.test(x)),
    "21 项正式说明材料");
  requireField(docs && equal(Object.keys(docs).sort(),Object.keys(template).sort()),"正式材料字段");
  for (const key of Object.keys(template)) {
    requireField(Array.isArray(docs[key]) && docs[key].length === template[key].length &&
      docs[key].every(safe), "docs.json " + key + " 题数及文案");
  }
  for (const [key,count] of [["01",14],["08",5]]) {
    const n = (docs[key].join("").match(/\[[^\]]+\]/g) || []).length;
    requireField(n === 0 || n === count, key + " 的材料替换位置");
    let i = key === "01" ? 0 : 14;
    for(const line of docs[key])
      requireField(filled(line.replace(/\[[^\]]+\]/g,()=>materials[i++])), key + " 未填项");
  }
  requireField(["items","choices"].every(key => docs[key].every(filled) &&
    new Set(docs[key].map(x=>x.trim())).size === docs[key].length), "30 个题项和 5 个选项");
  requireField(docs["06"][1].includes("____") && docs["06"][1].includes("[按本人的真实事实卡显示]") &&
    equal(docs["06"].slice(4,9),template["06"].slice(4,9)), "逐卡判断文案与导出映射");
  const rules = Object.fromEntries(["protocol","consent","prompt","score","cap","stop","snapshot"]
    .map(key => [key,r[key]]));
  return { folder, config, rules, docs, materials, hash, program:r.build.toLowerCase() };
}
// Always load deployment metadata from a separate local folder. No switch
// changes source labels on in-memory rehearsal sessions or exported files.
export const release = releaseConfig();
export const paperMode = release ? release.delivery==="PAPER" :
  process.env.S2_TEST==="1" && process.env.S2_PAPER_TEST==="1";
export const cfg = release ? release.config : demo,
  rules = release ? release.rules : JSON.parse(read("settings.json")),
  docs = release ? release.docs : paperMode ? paperDocuments() : template,
  tasks = cfg.tasks,
  times = release ? cfg.timing_seconds : cfg.timing_demo_only_seconds;
// The same build-specific work samples drive both conditions. Never trust
// the browser for actor, costs, valid actions, branch text or the outcome.
export const labs = Object.assign({}, ...["social","tech","craft"].map(x=>JSON.parse(read(x+".json"))));
const route = s=>labs[s.chosen]?.routes[s.plan+(s.change||"X")];
export const iso = (t) => new Date(t).toISOString(),
  check = (x) => {
    if (!x) throw Error("当前状态不允许此操作，请刷新核对进度");
  };
check(
  (release || (cfg.source_status === "SYNTHETIC" &&
    cfg.formal_mode_enabled === false &&
    cfg.candidate_only === true &&
    cfg.interest_measure.instrument_version === "M30-ZH-REVIEW-01")) &&
    cfg.stage === "S2" &&
    cfg.interest_measure.fixed_dimension_order.join("") === "RIASEC" &&
    cfg.allocation.method === "randomized_permuted_blocks" &&
    cfg.allocation.block_size === 4 &&
    cfg.allocation.ratio.GAME === 1 &&
    cfg.allocation.ratio.SCENARIO === 1 &&
    Number.isSafeInteger(rules.cap) &&
    rules.cap > 0 &&
    (release || rules.cap <= cfg.allocation.synthetic_cap) &&
    [rules.stop, rules.snapshot].every(
      (t) => t === null || Number.isFinite(Date.parse(t)),
    ) &&
    ["task", "review", "reflection"].every(
      (k) => Number.isSafeInteger(times[k]) && times[k] > 0,
    ),
);
const options = new Map();
check(tasks.length === 3 && new Set(tasks.map((t) => t.event_id)).size === tasks.length);
for (const task of tasks) {
  check(task.event_id && task.initial_budget === 1 && task.options.length === 4);
  for (const o of task.options) {
    const id=o.activity_id, lab=labs[id];
    const has=x=>typeof x==="string" && !!x.trim();
    check(/^K\d\d$/.test(id)&&!options.has(id)&&o.cost===1&&o.title&&o.outcome_id&&lab&&
        o.title===lab.plainTitle&&o.clue===lab.clue&&o.goal_contribution===lab.goal&&
        [lab.clue,lab.goal,lab.question,lab.adjust].every(has));
    for(const p of ["A","B"]){
      check([lab.plans[p].title,lab.plans[p].desc,lab.plans[p].feedback,lab.plans[p].reviewProblem].every(has));
      const {routes:r}=lab;
      check(equal(r[p+"X"].steps.slice(0,2),r[p+"Y"].steps.slice(0,2)));
      for(const a of ["X","Y"]){
        const q=r[p+a];
        check([q.result,q.reviewBenefit,lab.changes[a].title,lab.changes[a].desc].every(has));
        check(q.steps.length===3&&q.steps.every(st=>has(st.title)&&st.valid.length&&
            st.valid.every(v=>typeof v==="string"&&/^[A-Za-z0-9_.-]{1,80}$/.test(v))&&
            new Set(st.valid).size===st.valid.length));
      }
    }
    options.set(id, o);
  }
}
check(Object.keys(labs).length === options.size);
// P7: fixed activity references, not inferred participant traits. There is
// exactly one activity per represented dimension in a given event.
export const activityTags = Object.freeze({
  K17:"R", K42:"I", K08:"A", K31:"C", K25:"S", K53:"E",
  K14:"C", K66:"R", K37:"I", K72:"A", K49:"S", K20:"E",
});
check(Object.keys(activityTags).length===options.size &&
  [...options.keys()].every(id=>"RIASEC".includes(activityTags[id])) &&
  tasks.every(task=>new Set(task.options.map(o=>activityTags[o.activity_id])).size===task.options.length));
// P8 keeps optional follow-up work outside the main-task profile. Each
// event has four primary activities and two different follow-up possibilities.
check(Array.isArray(cfg.relay) && cfg.relay.length===tasks.length);
const nonblank=x=>typeof x==="string" && !!x.trim();
for(const [i,row] of cfg.relay.entries()){
  const codes=tasks[i].options.map(o=>activityTags[o.activity_id]);
  for(const k of ["L","R"]){
    const item=row[k];
    check(item && [item.title,item.result].every(nonblank) &&
      Array.isArray(item.steps) && item.steps.length===2 &&
      item.steps.every(st=>nonblank(st.title) && ["a","b","c"].includes(st.correct) &&
        Array.isArray(st.tiles) && st.tiles.length===3 && st.tiles.every(nonblank)));
    codes.push(item.code);
  }
  check(Array.from("RIASEC").every(code=>codes.includes(code)));
}
// P9. Array position is the stable item ID, independent of display order.
// The same content is served to both arms, separately from their original ratings.
export const roster=JSON.parse(read("roster.json"));
check(nonblank(roster.version) && Array.isArray(roster.groups) && roster.groups.length===5 &&
  roster.groups.every(g=>nonblank(g.title) && nonblank(g.note) &&
    Array.isArray(g.items) && g.items.length===6));
const rosterItems=roster.groups.flatMap(g=>g.items);
const dimensions=Array.from("RIASEC");
check(rosterItems.length===30 && rosterItems.every(i=>nonblank(i.title) &&
  Number.isInteger(i.id) && i.id>=0 && i.id<30 && dimensions.includes(i.code)) &&
  new Set(rosterItems.map(i=>i.id)).size===30 &&
  dimensions.every(code=>rosterItems.filter(i=>i.code===code).length===5));
// A reference is a content link, not evidence of participation. L/R only
// identify a relay within this group. The two new contexts have no source.
for(const [group,{items}] of roster.groups.entries()){
  check(new Set(items.map(i=>i.code)).size===6);
  if(group<tasks.length){
    const refs=new Map(tasks[group].options.map(o=>[o.activity_id,activityTags[o.activity_id]]));
    for(const key of ["L","R"])refs.set(key,cfg.relay[group][key].code);
    check(items.every(i=>refs.get(i.ref)===i.code));
  } else check(items.every(i=>i.ref==="-"));
}
function rosterForm(values,draft=false){
  check(Array.isArray(values) && values.length===30);
  const result=Array.from(values);
  check(result.every(v=>["0","1","2","3","4","skip"].includes(v) || (draft && v==="")));
  return result;
}
export function rosterScores(values){
  const answers=rosterForm(values);
  return dimensions.map(code=>{
    const selected=rosterItems.filter(i=>i.code===code).map(i=>answers[i.id]);
    return selected.includes("skip")?null:selected.reduce((sum,x)=>sum+Number(x),0);
  });
}
export function activityProfile(s) {
  const rows=Array.from("RIASEC",code=>({code,offered:[],seen:[],opened:[],chosen:[],finished:[]}));
  const byCode=new Map(rows.map(row=>[row.code,row]));
  function append(id,field){
    const row=byCode.get(activityTags[id]);
    if(row && !row[field].includes(id))row[field].push(id);
  }
  for(const e of s.logs){
    if(e.event_type==="available")append(e.activity_id,"offered");
    if(e.event_type==="visible")append(e.activity_id,"seen");
    if(e.event_type==="open")append(e.activity_id,"opened");
  }
  for(const c of s.cards){
    append(c.activity_id,"chosen");
    if(c.work)append(c.activity_id,"finished");
  }
  return rows;
}
// Link each switch of the explanatory display to a real prior decision.
// The decision and the replay request are separate events.
export const decisionEvents=Object.freeze({activity:"confirm",plan:"plan",change:"adapt"});
export function decisionSource(s,card,point){
  check(card && typeof point==="string" && (point==="relay" || Object.hasOwn(decisionEvents,point)));
  const event=point==="relay"?"helpPick":decisionEvents[point];
  return card.seq.map(seq=>s.logs[seq-1]).find(e=>
    e.event_type===event && e.activity_id===card.activity_id &&
    e.event_id===card.event_id && e.executor==="participant");
}
// 兴趣前测.py · M30-ZH-REVIEW-01. Browser choices are numbered 1–5.
// Preserve those original responses; only the scoring key uses 0–4.
export function rehearsalScores(values) {
  if (values.includes("skip") || values.every((x) => x === "1")) return null;
  const totals = [0, 0, 0, 0, 0, 0];
  values.forEach((choice, i) => {
    totals[i % 6] += Number(choice) - 1;
  });
  return totals;
}
export const shuffle = (a) => {
  for (let i = a.length - 1; i; i--) {
    let j = randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const resetRelay=()=>({helpPick:null,helpAnswers:[],helpDisplayed:false,helpStart:null,helpPause:0});
const relayEvents=new Set(["helpPick","helpStep","helpRetry","helpDisplay"]);
const relaySnapshot=s=>({
  offered:!!s.displayed, pick:s.helpPick, answers:s.helpAnswers.slice(), shown:s.helpDisplayed,
});
const relayTime=(s,n)=>s.helpStart==null?null:Math.max(0,n-s.helpStart-((s.taskPause||0)-s.helpPause));
export const fresh = () => ({
  ...resetRelay(),
  id: "S" + uid(),
  token: uid(),
  source: cfg.source_status,
  protocol: rules.protocol,
  delivery: paperMode ? "PAPER" : "SCREEN",
  config: cfg.config_version,
  stage: "consent",
  start: Date.now(),
  eventIndex: 0,
  rounds: [],
  answers: [],
  budget: tasks[0].initial_budget,
  logs: [],
  cards: [],
  forms: {},
  practice: 0,
  step: 0,
  rev: 0,
});
const current = (s) => tasks[s.eventIndex];
const option = (s, id) => current(s).options.find((o) => o.activity_id === id);
export function log(
  s,
  type,
  actor = "system",
  id = s.stage === "task" ? s.chosen || s.open || "" : "",
  detail = "",
  before = s.budget,
) {
  const t = Math.max(Date.now() - s.start, s.logs.at(-1)?.t_ms || 0);
  const inTask = s.stage === "task";
  const selected = !!id && inTask && id === s.chosen;
  const relay=relayEvents.has(type);
  const card = ["judge","branch_shown","review_card_visible","judgment_shown","picture_opened","comparison_offered","comparison_shown","comparison_saved","comparison_skipped","comparison_draft"].includes(type)
    ? s.cards.find((x) => x.id === detail) : undefined;
  s.logs.push({
    seq: s.logs.length + 1,
    t_ms: t,
    time: iso(s.start + t),
    stage: s.stage,
    event_id: inTask ? current(s).event_id : card?.event_id ?? "",
    event_type: type,
    executor: actor,
    activity_id: id,
    attempt_id: selected ? s.attempt : "",
    state_version: s.rev + 1,
    detail,
    budget_before: inTask ? before : "",
    budget_after: inTask ? s.budget : "",
    result_displayed: relay ? type==="helpDisplay" : selected && !!s.displayed,
    outcome_id: relay ? (type==="helpDisplay" ? current(s).event_id+"_relay_"+s.helpPick : "")
      : selected && s.step === 3 ? option(s, id).outcome_id+"_"+s.plan+s.change : "",
    ...(relay?{relayPick:s.helpPick,relayMs:relayTime(s,s.start+t)}:{}),
  });
}
function enter(s, stage) {
  delete s.forms[s.stage];
  if (stage === "ended") s.endTime = iso(Date.now());
  s.stage = stage;
  s.clock = null;
  s.deadline = null;
  log(s, "enter_" + stage);
}
// These are plain work descriptions, not scores or trait inferences. Each must
// describe all four complete routes. A partial record only shows observed facts.
export const workActivities = Object.freeze({
  K17:"检查设备哪里出了问题，换上合适的零件再试一次。",
  K42:"对照两份记录，找出设备出问题的原因。",
  K08:"设计线路的走向，用颜色和标记让人看懂怎么接线。",
  K31:"把单据分好类、排好顺序，方便同事核对。",
  K25:"教新同事对照清单，按箱号分货。",
  K53:"和另一组商量谁来帮忙、什么时候搬货。",
  K14:"查清哪些箱子已经检查过，分好货并标明发给谁。",
  K66:"装好设备的零件，边试边调，让货物送得更稳。",
  K37:"对照几条说法不同的消息，查清哪条路能走。",
  K72:"设计路牌的位置和标记，让人一眼看懂哪条路能走。",
  K49:"带新人走一遍路线，帮她记住下次怎么走。",
  K20:"两组都要用车，商量先送什么、怎么送。",
});
check(options.size===Object.keys(workActivities).length &&
  [...options.keys()].every(id=>workActivities[id]));
// Illustrations of similar work, separated from the task trace. No occupation,
// type or preference is inferred from a decision or from the route taken.
export const everydayWork = Object.freeze({
  K17:"检查一台开不了机的电脑，换个电源再试一次。",
  K42:"电脑总是死机，查查每次死机时都在运行哪些软件。",
  K08:"给展台画接线图，用不同颜色标出每条线。",
  K31:"按日期和设备编号整理维修单，方便同事查找。",
  K25:"教新同事对照订单，找出包裹里装错的商品。",
  K53:"同时办两场活动，和另一组商量怎么分配人手和推车。",
  K14:"按检查结果分拣快件，标明哪些能发走、哪些要留下。",
  K66:"调好包装机的滚轮，用几个纸箱试试还会不会卡住。",
  K37:"对照施工通知和现场照片，确认哪条路还能通行。",
  K72:"给校园开放日画路线图，标出各个入口和转弯处。",
  K49:"带新同事熟悉楼层，帮她记住去各个科室的路。",
  K20:"两家店都在等货，和店员商量送货的顺序和时间。",
});
check(options.size===Object.keys(everydayWork).length &&
  [...options.keys()].every(id=>everydayWork[id]));
// Short summaries for comparing completed work across the three stops.
export const workSummaries=Object.freeze({
  K17:"检查设备，换零件再试", K42:"对照记录，查找原因",
  K08:"设计线路，画出接线方法", K31:"分类整理，方便接班核对",
  K25:"示范分货，教新人核对", K53:"和别组商量借人或借车",
  K14:"核对检查结果，分拣货物", K66:"装好零件，边试边调",
  K37:"比较消息，核实路况", K72:"设计标记，让人看懂路线",
  K49:"陪新人走一遍，帮她记路", K20:"商量先送什么，安排车次",
});
check(options.size===Object.keys(workSummaries).length &&
  [...options.keys()].every(id=>workSummaries[id]));
// The three prompts appear only after the primary response has locked.
// They do not create three additional fields or enter the independent text.
export const reasonCues = Object.freeze([
  "当时为什么这样选？",
  "平时愿意做类似的事吗？",
  "和问卷里的回答有关吗？",
]);
function makeCard(s) {
  // A disclosed or inspected choice is not a committed activity. Episode
  // pointers include only this attempt's facts, not adjacent previews.
  if (!s.chosen) return;
  const o = option(s, s.chosen);
  const events = s.logs.filter((e) =>
    e.event_id === current(s).event_id && e.attempt_id === s.attempt &&
    (relayEvents.has(e.event_type) ||
     ["confirm", "plan", "step", "feedback", "adapt", "complete", "display"].includes(e.event_type)));
  const steps = events.filter((e) => e.event_type === "step");
  const actor = steps[0]?.executor ?? "none";
  const shown = events.some((e) => e.event_type === "display");
  check(events[0]?.event_type === "confirm" && steps.length === s.step &&
    steps.every((e) => e.executor === (s.arm === "GAME" ? "participant" : "system")));
  const lab=labs[s.chosen];
  // Each fact comes from this attempt only. The review, judgment and CSV share one account.
  const plan=lab.plans[s.plan], revision=lab.changes[s.change];
  const complete=steps.length===3;
  const method=!steps.length?"还没有完成操作":actor==="participant"
    ?(complete?"你亲手完成":"你完成了部分操作")
    :(complete?"你选择，系统演示":"系统演示了部分步骤");
  const facts=[];
  if(plan) facts.push(["你先选了",plan.title]);
  if(!complete && steps.length)facts.push([actor==="system"?"系统演示了":"你做了",steps.map(e=>e.detail).join("、")]);
  if(s.feedbackShown)facts.push(["遇到的问题",plan.reviewProblem]);
  if(revision)facts.push(["你接着选了",revision.title]);
  if(complete)facts.push([actor==="system"?"系统演示了":"你动手做了",steps.map(e=>e.detail).join("、")]);
  if(!complete)facts.push(["进度","活动未完成。"]);
  else if(!shown)facts.push(["进度","步骤已做完，未记录结果展示。"]);
  else facts.push(["帮上了什么忙",route(s).reviewBenefit]);
  // A recap is a reconstruction of confirmed work, not a screen capture.
  // Hold a separate reference to each logged step. Never include attempts or
  // unchosen continuations. Incomplete activities have only the confirmed prefix.
  const recap={
    plan:events.find(e=>e.event_type==="plan")?.answer ?? null,
    change:events.find(e=>e.event_type==="adapt")?.answer ?? null,
    frames:steps.map(e=>({seq:e.seq,answer:e.answer,title:e.detail})),
  };
  const title=o.title;
  const work=complete ? workActivities[s.chosen] : undefined;
  const example=complete ? everydayWork[s.chosen] : undefined;
  const text=[title+"（"+method+"）",...(work?["工作内容　"+work]:[]),...facts.map(([k,v])=>k+"　"+v),...(example?["现实例子　"+example]:[])].join("\n");
  s.cards.push({
    id: uid(), event_id: current(s).event_id, activity_id: s.chosen,
    text, title, method, recap, relay:relaySnapshot(s), ...(work?{work,example,summary:workSummaries[s.chosen]}:{}), facts, actor, seq: events.map((e) => e.seq), order: events[0].seq,
  });
}
function finish(s, why, end) {
  const task = current(s);
  const status = s.step === 3 ? "完成" : why;
  log(s, "finish", "system", s.chosen || "", why);
  makeCard(s);
  s.rounds.push({
    event_id: task.event_id, status, reason: why, activity_id: s.chosen || "",
    plan:s.plan, change:s.change, answers:s.answers.slice(),
    start: s.clock, end, pauseMs: s.taskPause || 0,
    activeMs: s.clock ? Math.max(0, end - s.clock - (s.taskPause || 0)) : null,
    completedSteps: s.step, displayed: !!s.displayed,
    relay:relaySnapshot(s), relayActiveMs:relayTime(s,end),
  });
  if (why !== "退出" && s.eventIndex + 1 < tasks.length) {
    s.eventIndex++;
    Object.assign(s, {
      chosen: null, open: null, attempt: null, step: 0, answers: [],
      plan:null,change:null,feedbackShown:false,
      ...resetRelay(), displayed: false, taskPause: 0, budget: current(s).initial_budget,
    });
    enter(s, "task");
    return;
  }
  s.taskEnd = end;
  s.taskStatus = s.rounds.length === tasks.length && s.rounds.every((r) => r.status === "完成")
    ? "完成" : "中断";
  s.index = 0;
  if (why !== "退出") {
    s.rosterSeen=[];
    s.forms.roster=Array(30).fill("");
    enter(s,"roster");
    s.rosterEntered=s.logs.at(-1).time;
  }
}
function lock(s, text, missing) {
  s.text = text;
  s.missing = missing;
  s.locked = iso(Date.now());
  s.textId = "T" + uid();
  delete s.draft;
  log(s, "locked");
  if (missing === "退出" || missing === "未呈现") return;
  enter(s, s.cards.length ? "judgment" : "experience");
  if (!s.cards.length) log(s, "no_cards");
}
export function tick(s) {
  if (!s.paused && s.deadline && Date.now() >= s.deadline) {
    s[s.stage + "End"] = s.deadline;
    log(s, "timeout");
    if (s.stage === "task") finish(s, "到时", s.deadline);
    else if (s.stage === "review") afterReview(s,Date.now());
    else lock(s, s.draft || "", s.draft?.trim() ? "" : "到时空白");
    s.rev++;
  }
}
// P7 makes the guided comparison part of the shared pre-writing material.
// Only completed episodes qualify. The timed writing begins on its own ready
// event, and no comparison choice can rewrite an original task or judgment.
const completeCards = s => s.cards.filter(card => !!card.work);
const insightOptions = {
  link: ["","same","different","depends","unclear","unrelated"],
  aspect: ["","a","b","neither","unsure"],
  next: ["","yes","maybe","no"],
};
function comparisonValues(values) {
  check(values && Object.getPrototypeOf(values) === Object.prototype);
  const result = {link:"",aspect:"",next:""};
  for (const [k,v] of Object.entries(values)) {
    check(Object.hasOwn(insightOptions,k) && insightOptions[k].includes(v));
    result[k]=v;
  }
  return result;
}
function comparisonCard(s, cardId) {
  const card=completeCards(s)[s.insights.length];
  check(card && card.id===cardId && card.id===s.comparison[s.insights.length].cardId);
  return card;
}
function afterReview(s,n) {
  const cards=completeCards(s);
  if (!cards.length) {
    log(s,"comparison_unavailable");
    enter(s,"reflection");
    return;
  }
  s.insights=[];
  s.comparison=cards.map(c=>({cardId:c.id}));
  enter(s,"compare");
  offerComparison(s,n);
}
function offerComparison(s,n) {
  const i=s.insights.length;
  if (i===s.comparison.length) {
    s.takeaway={enteredAt:iso(n)};
    enter(s,"takeaway");
    return;
  }
  s.comparison[i].enteredAt=iso(n);
  const card=completeCards(s)[i];
  log(s,"comparison_offered","system",card.activity_id,card.id);
}
export function change(s, p, db) {
  const a = p.action,
    n = Date.now(),
    stage = s.stage,
    game = s.arm === "GAME",
    task = current(s),
    o = option(s, s.chosen),
    who = "participant";
  if (
    (a === "allocate" && s.arm) ||
    (a === "submit" && s.locked) ||
    (a === "confirm" && s.chosen === p.id && s.chosen)
  )
    return;
  check((!s.paused || a === "exit") && stage !== "ended" && p.rev === s.rev);
  if (stage === "task" && p.eventIndex !== undefined) check(p.eventIndex === s.eventIndex);
  const at = (x) => check(stage === x),
    record = () => log(s, a, who);
  if (a === "exit") {
    if (s.paused && s.clock) {
      s[stage + "Pause"] = (s[stage + "Pause"] || 0) + n - s.paused;
    }
    s.paused = null;
    record();
    s.reason = "退出";
    s.exitStage = stage;
    if (s.clock) s[stage + "End"] = n;
    if (stage === "task") finish(s, "退出", n);
    if (s.arm && !s.locked) lock(s, "", "退出");
    enter(s, "ended");
  } else if (a === "consent") {
    at("consent");
    check(typeof p.agree === "boolean");
    if (p.agree) {
      check(
        ["yes", "no"].includes(p.eligible) && ["yes", "no"].includes(p.prior) &&
        (paperMode ? p.paperAcknowledged === true && p.credential === undefined &&
          p.quote === undefined && p.contact === undefined :
          p.credential === s.id.slice(0, 8) &&
          typeof p.quote === "boolean" && typeof p.contact === "boolean"),
      );
      if (paperMode) s.paperAcknowledged = true;
      s.eligible = p.eligible === "yes" && p.prior === "no";
      if (s.eligible) {
        s.person = "P" + uid();
        s.prior = p.prior;
        if (!paperMode) {
          s.credential = p.credential;
          s.quote = p.quote;
          s.contact = p.contact;
        }
      }
    }
    s.agree = p.agree;
    s.consentTime = iso(n);
    record();
    if (!s.agree || !s.eligible) {
      s.reason = !s.agree ? "不同意" : "资格未通过";
      s.exitStage = stage;
    }
    enter(s, s.reason ? "ended" : "baseline");
  } else if (a === "baseline") {
    at("baseline");
    check(
      Array.isArray(p.values) &&
        p.values.length === 30 &&
        p.values.every(
          (x) => typeof x === "string" && /^[1-5]$|^skip$/.test(x),
        ),
    );
    s.baseline = p.values;
    s.scores = rehearsalScores(p.values);
    s.baseTime = iso(n);
    record();
    if (!s.scores) {
      s.reason = p.values.includes("skip") ? "前测缺失" : "前测全部为最低选项，请联系主持人";
      s.exitStage = stage;
    }
    enter(s, s.reason ? "ended" : "allocate");
  } else if (a === "allocate") {
    at("allocate");
    check(
      s.eligible &&
        s.agree &&
        s.baseline &&
        !s.reason &&
        (!rules.stop || n < Date.parse(rules.stop)) &&
        s.scores,
    );
    const k = db
      .prepare("select count(*) as n from slots where person is not null")
      .get().n;
    check(k < rules.cap);
    if (k % 4 === 0)
      shuffle(["GAME", "GAME", "SCENARIO", "SCENARIO"]).forEach((arm, i) =>
        db.prepare("insert into slots values(?,?,null)").run(k + i, arm),
      );
    s.arm = db.prepare("select arm from slots where k=?").get(k).arm;
    db.prepare("update slots set person=? where k=?").run(s.person, k);
    s.slot = k + 1;
    s.allocated = iso(n);
    log(s, a);
    enter(s, "tutorial");
  } else if (a === "practice") {
    at("tutorial");
    check(["GAME", "SCENARIO"].includes(p.arm));
    if (!s.practice) s.tutorialStart = n;
    if (p.arm !== s.arm) {
      s.actual = p.arm === "GAME" ? "GAME" : "SCENARIO";
      s.reason = "错组";
      s.exitStage = stage;
      log(s, "wrong_arm");
      lock(s, "", "未呈现");
      enter(s, "ended");
    } else {
      check(p.part === s.practice);
      s.actual = s.arm;
      if (s.practice === 4) s.tutorialEnd = n;
      record();
      if (++s.practice === 5) enter(s, "task");
    }
  } else if (a === "rosterShown") {
    at("roster");
    check(Number.isInteger(p.group) && p.group>=0 && p.group<roster.groups.length);
    if(s.rosterSeen.includes(p.group))return;
    s.rosterSeen.push(p.group);
    log(s,"roster_shown");
    s.logs.at(-1).group=p.group;
  } else if (a === "form" && stage === "roster") {
    s.forms.roster=rosterForm(p.values,true);
    log(s,"roster_draft",who);
  } else if (a === "roster") {
    at("roster");
    check(!s.rosterValues);
    const values=rosterForm(p.values);
    s.rosterScores=rosterScores(values);
    s.rosterValues=values;
    log(s,"roster_submitted",who);
    s.rosterSubmitted=s.logs.at(-1).time;
    enter(s,"review");
  } else if (a === "ready") {
    check(["task","review","reflection"].includes(stage) && times[stage] && !s.clock);
    s.clock = n;
    s[stage + "Start"] ??= n;
    s.deadline = n + times[stage] * 1000;
    log(s, "ready");
    if (stage === "task")
      for (const x of task.options)
        log(s, "available", "system", x.activity_id);
  } else if (a === "reviewVisible") {
    at("review");
    const card=s.cards.find(x=>x.id===p.id);
    check(s.clock&&card);
    if(card.shown)return;
    card.shown=iso(n);
    log(s,"review_card_visible","system","",card.id);
  } else if (a === "branchShown") {
    at("review");
    check(s.clock);
    const card=s.cards.find(x=>x.id===p.cardId);
    const source=decisionSource(s,card,p.point);
    check(source);
    log(s,"branch_shown",who,card.activity_id,card.id);
    Object.assign(s.logs.at(-1),{point:p.point,decisionSeq:source.seq});
  } else if (a === "picture") {
    // Log requests to display a picture. This does not constitute a task
    // action and is not evidence of attention, learning, or reflection.
    check(["review","judgment","compare"].includes(stage));
    const card=stage==="review"?s.cards.find(x=>x.id===p.id):
      stage==="compare"?comparisonCard(s,p.id):s.cards[s.index];
    check(card && card.id===p.id && (stage==="review"?s.clock:stage==="compare" || card.jShown));
    check(Number.isInteger(p.step) && p.step>=0 && p.step<card.recap.frames.length);
    const f=card.recap.frames[p.step];
    log(s,"picture_opened",who,card.activity_id,card.id);
    Object.assign(s.logs.at(-1),{pictureStep:p.step+1, stepSeq:f.seq});
  } else if (a === "draft") {
    at("reflection");
    check(s.clock && typeof p.text === "string");
    s.draft = p.text;
    record();
  } else if (a === "form" && stage === "compare") {
    const card=comparisonCard(s,p.cardId);
    s.forms.compare=comparisonValues(p.values);
    log(s,"comparison_draft",who,card.activity_id,card.id);
  } else if (a === "form") {
    check(["experience", "baseline", "judgment", "consent"].includes(stage));
    if (stage === "consent") return;
    check(p.values && Object.getPrototypeOf(p.values) === Object.prototype);
    s.forms[stage] = p.values;
    record();
  } else if (a === "write") {
    at("review");
    check(s.clock);
    s.reviewEnd = n;
    record();
    afterReview(s,n);
  } else if (a === "submit") {
    at("reflection");
    check(s.clock && typeof p.text === "string");
    s.reflectionEnd = n;
    record();
    lock(
      s,
      p.skip ? "" : p.text,
      p.skip ? "拒答" : p.text.trim() ? "" : "空白",
    );
  } else if (a === "cardShown") {
    at("judgment");
    let card = s.cards[s.index];
    check(card && !card.jShown);
    card.jShown = iso(n);
    log(s, "judgment_shown", "system", "", card.id);
  } else if (a === "judge") {
    at("judgment");
    check(s.cards[s.index]?.jShown && typeof (p.reason ?? "") === "string");
    check(
      [
        "比较符合我",
        "取决于情境",
        "仍不确定",
        "不代表我的兴趣",
        "不愿回答",
      ].includes(p.value),
    );
    Object.assign(s.cards[s.index++], {
      value: p.value,
      reason: p.reason || "",
      judged: iso(n),
    });
    s.forms.judgment = {};
    log(s, a, who, "", s.cards[s.index - 1].id);
    if (s.index === s.cards.length) enter(s, "experience");
  } else if (a === "experience") {
    at("experience");
    check(
      Array.isArray(p.values) &&
        p.values.length === 10 &&
        p.values.every((x) => typeof x === "string") &&
        p.values.slice(0, 6).every((x) => /^[1-7]$|^跳过$/.test(x)) &&
        ["从不", "少于每月一次", "每月", "每周", "大部分日子", "跳过"].includes(p.values[6]) &&
        /^[1-5]$|^跳过$/.test(p.values[9]),
    );
    s.experience = p.values;
    s.experienceTime = iso(n);
    record();
    enter(s,"debrief");
  } else if (a === "compareShown") {
    at("compare");
    const card=comparisonCard(s,p.cardId), row=s.comparison[s.insights.length];
    if(row.shownAt)return;
    row.shownAt=iso(n);
    log(s,"comparison_shown","system",card.activity_id,card.id);
  } else if (a === "compare" && stage === "compare") {
    // Task-stage "compare" remains a separate action below. A card may
    // be passed over without a response. Never treat a saved draft as final.
    const card=comparisonCard(s,p.cardId), values=comparisonValues(p.values);
    s.comparison[s.insights.length].submittedAt=iso(n);
    s.insights.push({cardId:card.id,...values});
    delete s.forms.compare;
    log(s,Object.values(values).some(Boolean)?"comparison_saved":"comparison_skipped",who,card.activity_id,card.id);
    offerComparison(s,n);
  } else if (a === "takeawayShown") {
    at("takeaway");
    if(s.takeaway.shownAt)return;
    s.takeaway.shownAt=iso(n);
    log(s,"takeaway_shown");
  } else if (a === "takeaway") {
    at("takeaway");
    s.takeaway.submittedAt=iso(n);
    record();
    enter(s,"reflection");
  } else if (a === "end") {
    at("debrief");
    s.done = true;
    record();
    enter(s, "ended");
  } else {
    at("task");
    check(s.clock);
    if (a === "visible" || a === "approached") {
      check(option(s, p.id) && !o && !s.open);
      if (a === "approached") check(game);
      if (s.logs.some((e) => e.event_type === a && e.activity_id === p.id))
        return;
      log(s, a, a === "visible" ? "system" : who, p.id);
    } else if(a==="inspect_material"){
      check(!o&&s.open===p.id&&option(s,p.id)&&["A","B"].includes(p.plan));
      log(s,"inspect_material",who,p.id,labs[p.id].plans[p.plan].title);
      s.logs.at(-1).answer=p.plan;
    } else if(a==="compare"){
      check(!o && p.cardId===undefined && p.values===undefined && taskIds(s,"open").length>0);
      log(s,"compare",who,"",taskIds(s,"open").join(","));
    } else if(a==="archive"){
      check(!o&&s.rounds.some(t=>t.activity_id===p.id&&t.displayed));
      log(s,"archive",who,"",p.id);
    } else if (a === "open") {
      check(
        !o && !s.open &&
          option(s, p.id) &&
          s.logs.some(
            (e) => e.event_type === "visible" && e.activity_id === p.id,
          ),
      );
      s.open = p.id;
      record();
    } else if (a === "back") {
      check(!o && s.open);
      record();
      s.open = null;
    } else if (a === "confirm") {
      check(
        !o && s.open === p.id && option(s, p.id) && s.budget >= option(s, p.id).cost,
      );
      s.chosen = p.id;
      s.attempt = uid();
      s.budget -= option(s, p.id).cost;
      log(s, a, who, p.id, "", s.budget + option(s, p.id).cost);
    } else if (a === "plan") {
      check(o&&!s.plan&&s.step===0&&["A","B"].includes(p.value));
      s.plan=p.value;
      log(s,"plan",who,s.chosen,labs[s.chosen].plans[s.plan].title);
      s.logs.at(-1).answer=s.plan;
    } else if (a === "feedback") {
      check(o&&s.plan&&s.step===2&&!s.feedbackShown);
      s.feedbackShown=true;
      log(s,"feedback","system",s.chosen,labs[s.chosen].plans[s.plan].feedback);
    } else if (a === "adapt") {
      check(o&&s.feedbackShown&&s.step===2&&!s.change&&["X","Y"].includes(p.value));
      s.change=p.value;
      log(s,"adapt",who,s.chosen,labs[s.chosen].changes[s.change].title);
      s.logs.at(-1).answer=s.change;
    } else if (a === "step") {
      check(o && s.plan && (s.step!==2||s.change) && s.step < 3 && p.step === s.step);
      const allowed=route(s).steps[s.step].valid;
      if (!game) check(p.answer === allowed[0]);
      if (!allowed.includes(p.answer)) {
        log(s, "retry", who, s.chosen, "步骤 " + (s.step + 1));
        s.rev++;
        return;
      }
      s.answers.push(p.answer);
      log(
        s,
        a,
        game ? who : "system",
        s.chosen,
        route(s).steps[s.step++].title,
      );
      s.logs.at(-1).answer = p.answer;
      if (s.step === 3) log(s, "complete", game ? who : "system");
    } else if (a === "display") {
      check(s.step === 3 && !s.displayed);
      s.displayed = true;
      s.helpStart=n;
      s.helpPause=s.taskPause||0;
      log(s, a);
    } else if (a === "helpPick") {
      check(s.displayed && !s.helpPick && ["L","R"].includes(p.value));
      s.helpPick=p.value;
      log(s,a,who,s.chosen,cfg.relay[s.eventIndex][p.value].title);
      s.logs.at(-1).answer=p.value;
    } else if (a === "helpStep") {
      check(s.displayed && s.helpPick && p.step===s.helpAnswers.length && p.step<2 &&
        ["a","b","c"].includes(p.answer));
      const item=cfg.relay[s.eventIndex][s.helpPick].steps[p.step];
      const valid=p.answer===item.correct;
      check(game || valid);
      if(valid)s.helpAnswers.push(p.answer);
      log(s,valid?a:"helpRetry",game?who:"system",s.chosen,item.title);
      Object.assign(s.logs.at(-1),{answer:p.answer,helpStep:p.step});
    } else if (a === "helpDisplay") {
      check(s.displayed && s.helpPick && s.helpAnswers.length===2 && !s.helpDisplayed);
      s.helpDisplayed=true;
      log(s,a,"system",s.chosen,cfg.relay[s.eventIndex][s.helpPick].result);
    } else if (a === "finish") {
      log(s, "advance", who);
      finish(s, s.step === 3 ? "完成" : "中断", n);
    } else check(false);
  }
  s.rev++;
}
export function view(s) {
  const {
    id,
    stage,
    rev,
    arm,
    practice,
    deadline,
    paused,
    reason,
  } = s;
  if (stage === "ended") return { id, stage, rev, reason, done: !!s.done };
  if (paused) return { id, stage, rev, paused };
  return {
    id,
    stage,
    rev,
    arm,
    practice,
    deadline,
    paused,
    reason,
    form: s.forms[stage],
    materials: !paperMode && ["consent", "debrief"].includes(stage)
      ? (release ? release.materials : s.materials) : undefined,
    cardCount: s.cards.length,
    ...(["review","compare","takeaway"].includes(stage) ? {
      // Retain the browser's original 1–5 codes. Only scoring uses 0–4.
      profile:activityProfile(s), ratings:s.baseline, scores:s.scores,
      rosterValues:s.rosterValues, rosterScores:s.rosterScores,
    } : {}),
    ...(["compare","takeaway"].includes(stage) ? {
      insights:s.insights,
      index:s.insights.length, cardCount:s.comparison.length,
      presented:!!(stage==="compare"?s.comparison[s.insights.length]:s.takeaway).shownAt,
      cards:completeCards(s).map(({value,reason,judged,jShown,...card})=>card),
    } : {}),
    ...(stage === "roster" ? {cards:completeCards(s),cardCount:completeCards(s).length,rosterSeen:s.rosterSeen} : {}),
    ...(stage === "review"
      ? { cards: s.cards }
      : stage === "reflection"
        ? { draft: s.draft }
        : stage === "judgment"
          ? { card: s.cards[s.index], index: s.index, scores:s.scores, reasonCues }
          : {}),
    ...(stage === "task"
      ? {
          eventIndex: s.eventIndex, previousStatus: s.rounds.at(-1)?.status,
          budget: s.budget, chosen: s.chosen, open: s.open, step: s.step,
          displayed: !!s.displayed, answers: s.answers, plan:s.plan,change:s.change,feedbackShown:s.feedbackShown,
          helpPick:s.helpPick,helpAnswers:s.helpAnswers,helpDisplayed:s.helpDisplayed,
          voyage:s.rounds.filter(t=>t.status==="完成"&&t.displayed).map(({activity_id,plan,change,answers,relay})=>({activity_id,plan,change,answers,relay})),
          seen: taskIds(s, "visible"),
          approached: taskIds(s, "approached"),
          visited: taskIds(s, "open"),
        }
      : {}),
  };
}
function taskIds(s, type) {
  return [...new Set(s.logs.filter((e) =>
    e.event_id === current(s).event_id && e.event_type === type).map((e) => e.activity_id))];
}
