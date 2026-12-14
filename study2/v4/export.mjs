import { readdirSync, readFileSync, writeFileSync, mkdirSync, renameSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createHash, randomUUID } from "node:crypto";
import { activityTags, activityProfile, decisionEvents, decisionSource, labs, cfg, roster, rosterScores, reasonCues, everydayWork, workSummaries, rules, release, paperMode, times, shuffle, check, iso } from "./engine.mjs";
const headers = fileURLToPath(new URL("headers", import.meta.url)),
  src = cfg.source_status;
// Freeze field order and destinations together with the running application.
// Never re-read a modified CSV during an active session or a later export.
const schema = [];
for (const folder of readdirSync(headers, {withFileTypes:true}).filter(d=>d.isDirectory())) {
  for (const file of readdirSync(headers + "/" + folder.name).filter(f=>f.endsWith(".csv"))) {
    const name = folder.name + "/" + file;
    const line = readFileSync(headers + "/" + name, "utf8").replace(/^\uFEFF/,"").trim();
    check(line.startsWith("来源,") && !/[\r\n]/.test(line));
    schema.push([name, file.slice(0,-4), line]);
  }
}
check(schema.length === 22 && new Set(schema.map(([,key]) => key)).size === 22 &&
  schema.filter(([name])=>!name.startsWith("受限/")).length===16 &&
  ["活动选择","决策对照","兴趣对照","接力决策","排班选择","排班计分"].every(key=>schema.some(([name])=>name==="受限/"+key+".csv")));
const guideVersion="P9-guided-04";
const eventFor=new Map(cfg.tasks.flatMap(t=>t.options.map(o=>[o.activity_id,t.event_id])));
schema.sort(([a],[b]) => a < b ? -1 : a > b ? 1 : 0);
export const schemaHash = createHash("sha256").update(JSON.stringify(schema)).digest("hex");
// Convert the UI's descriptive labels to the codes in 表结构.py and 研究工具.py.
const judgments = {
  比较符合我: "符合",
  取决于情境: "情境",
  仍不确定: "不确定",
  不代表我的兴趣: "不代表",
  不愿回答: "拒答",
};
const events = {
  available: "opportunity_available",
  visible: "opportunity_visible",
  approached: "opportunity_approached",
  open: "opportunity_opened",
  confirm: "activity_committed",
  plan: "strategy_selected", adapt:"adjustment_selected", feedback:"feedback_displayed",
  step: "activity_step",
  complete: "activity_completed",
  display: "outcome_displayed",
  finish: "event_finished",
  judge: "review_judgment",
  help: "assistance_provided",
  pause: "interruption",
};
function eventType(e, s) {
  if (e.event_type === "branch_shown") return "review_branch_"+e.point;
  if (e.event_type === "picture_opened") return e.stage+"_picture_"+e.pictureStep;
  if (e.event_type === "locked") return s.missing ? "reflection_missing" : "reflection_submitted";
  if (e.event_type === "ready") {
    return { task: "event_started", review: "review_started", reflection: "writing_started" }[e.stage];
  }
  return events[e.event_type] || e.event_type;
}
function visitStatus(s) {
  if (s.done) return "完成";
  if (s.reason === "退出") return "退出";
  if (!s.actual) return "未启动";
  return "中断";
}
function writingStatus(s) {
  if (!s.missing) return "已交";
  return s.missing === "到时空白" ? "空白" : s.missing;
}
function textLength(text) {
  // Match Python's NFC + isspace() without counting CSV formula protection.
  return [...text.normalize("NFC").replace(/[\p{White_Space}\u001c-\u001f]/gu, "")].length;
}
const cell = (v) => {
  let t = String(v ?? "");
  // Literal "-" is the roster's no-reference code. Retain it exactly while
  // still escaping every nontrivial formula-like prefix in spreadsheet copies.
  if (t==="-") return '"-"';
  return (
    '"' + (/^\s*[=+@-]/.test(t) ? "'" : "") + t.replaceAll('"', '""') + '"'
  );
};
export function exportAll(dir, list, p, blind, build) {
  check(src === (release ? (paperMode ? "SITE_CONFIRMED" : "AUTHORIZED") : "SYNTHETIC") && list.every((s) =>
    s.source === src && s.build === build && s.config === cfg.config_version && s.protocol === rules.protocol,
  ));
  const out = dir + "/" + src + "-" + (blind ? "blind" : "full") + "-" +
    Date.now() + "-" + randomUUID().slice(0, 8);
  const staging = out + ".partial";
  const files = [];
  const put = (name, body, rows) => {
    mkdirSync(staging + "/" + name.slice(0, name.lastIndexOf("/")), {
      recursive: true,
    });
    writeFileSync(staging + "/" + name, body, { flag: "wx" });
    files.push({
      name,
      rows,
      sha256: createHash("sha256").update(body).digest("hex"),
    });
  };
  const csv = (name, h, rows) => {
    check(rows.every((r) => r.length === h.split(",").length - 1));
    put(
      name,
      "\uFEFF" +
        h +
        "\r\n" +
        rows.map((r) => [src, ...r].map(cell).join(",") + "\r\n").join(""),
      rows.length,
    );
  };
  if (blind) {
    check(
      p.review === true &&
        Array.isArray(p.rows) &&
        p.rows.length &&
        new Set(p.rows.map((r) => r.id)).size === p.rows.length,
    );
    let rows = p.rows.map((r) => {
      check(list.some((s) => s.textId === r.id && !s.missing && s.locked) &&
        typeof r.text === "string" && r.text.trim() &&
        !/@|1[3-9]\d{9}|GAME|SCENARIO|\d{17}[\dX]/i.test(r.text));
      return [r.id, r.text];
    });
    for (let code of ["甲", "乙"])
      csv(code + "/盲评.csv", "来源,文本号,正文", shuffle([...rows]));
    put(
      "保管人/复核.json",
      JSON.stringify({ time: iso(Date.now()), source: src, operator: "keeper", build, review: true, files }, null, 2),
      1,
    );
    renameSync(staging, out);
    return { out };
  }
  const tables = {},
    add = (k, ...r) => (tables[k] ??= []).push(r),
    stats = {};
  const cutoff = rules.snapshot ? Date.parse(rules.snapshot) : Infinity;
  // No consent previews or individually identifiable declined visits belong
  // in the research tables, restricted transcripts, or individual log exports.
  const screening = {
    declined: list.filter(s => s.agree === false).length,
    ineligible: list.filter(s => s.agree && s.eligible === false).length,
    exitedBeforeConsent: list.filter(s => s.agree === undefined && s.stage === "ended").length,
  };
  list = list.filter(s => s.agree && s.eligible)
    .sort((a, b) => (a.slot ?? Infinity) - (b.slot ?? Infinity));
  for (let s of list) {
    let { id, person, arm, baseline, logs } = s,
      sec = (k) =>
        k === "task"
          ? s.taskStatus && s.rounds.some((r) => r.activeMs !== null)
            ? Math.round(s.rounds.reduce((sum, r) => sum + (r.activeMs || 0), 0) / 1000)
            : ""
          : s[k + "End"] && s[k + "Start"]
          ? Math.max(
              0,
              Math.round((s[k + "End"] - s[k + "Start"] - (s[k + "Pause"] || 0)) / 1000),
            )
          : "",
      v = cfg.interest_measure.instrument_version;
    if (baseline) {
      baseline.forEach((x, i) =>
        add(
          "量表反应",
          person,
          v,
          "Q" + String(i + 1).padStart(2, "0"),
          x === "skip" ? "" : Number(x) - 1,
          x === "skip" ? "跳过" : "",
          s.baseTime,
        ),
      );
      add("六维计分", person, v, ...(s.scores || Array(6).fill("")),
        s.scores ? (release ? rules.score : "仅合成演练，不作研究结果") : s.reason);
    }
    add(
      "同意记录",
      person,
      s.consentTime,
      paperMode ? "PAPER" : rules.consent,
      s.eligible,
      s.prior,
      s.agree,
      s.quote,
      s.contact,
      s.credential,
      (release ? release.materials : s.materials)?.[19],
      (release ? release.materials : s.materials)?.[20],
    );
    const unfinished = s.rounds.filter((r) => r.status !== "完成" || !r.displayed)
      .map((r) => r.event_id + " " + (r.status !== "完成" ? r.status : "未记录结果展示"));
    const reason = [s.reason, s.missing !== s.reason && s.missing, ...unfinished]
      .filter(Boolean).join("，");
    const exception = reason ? "X" + id.slice(1) : "";
    if (exception)
      add(
        "缺失与异常",
        exception,
        id,
        logs.at(-1)?.time,
        s.exitStage || (s.missing ? "reflection" : "task"),
        s.reason ? "流程" : s.missing ? "写作" : "任务",
        reason,
        "留存",
        "待复核",
        rules.protocol,
        "",
        "",
      );
    if (!arm) continue;
    add(
      "分配导出",
      person,
      "S2",
      s.slot,
      Math.ceil(s.slot / 4),
      arm,
      s.allocated,
      rules.protocol,
    );
    add(
      "正式场次",
      person,
      id,
      "S2",
      rules.protocol,
      s.build,
      cfg.config_version,
      s.actual || "未启动",
      visitStatus(s),
      "是",
      "是",
      "是",
      sec("task"),
      sec("review"),
      sec("reflection"),
      s.done ? "已读" : "未完成",
      logs.at(-1)?.time,
      reason || (s.stage !== "ended" ? "截取时仍在进行" : ""),
    );
    add(
      "完成核对",
      id,
      "S2",
      "完成",
      "完成",
      s.taskStatus === "完成" ? "完成" : "缺失",
      s.reviewEnd && s.exitStage !== "review" ? "完成" : "缺失",
      s.locked && !s.missing ? "完成" : s.missing === "拒答" ? "跳过" : "缺失",
      !s.cards.length ? "不适用" : s.index === s.cards.length ? "完成" : "缺失",
      s.experience ? "完成" : "缺失",
      s.done ? "完成" : "缺失",
      "不适用",
      exception,
      "",
      "",
    );
    for (let e of logs) {
      add(
        "交互日志",
        id,
        e.seq,
        e.t_ms,
        "S2",
        release ? "S2" : "demo",
        cfg.study_id,
        arm,
        s.build,
        cfg.config_version,
        e.event_id,
        e.activity_id,
        eventType(e, s),
        s.cards.find((c) => c.seq.includes(e.seq) || c.id === e.detail)?.id,
        e.budget_before,
        e.budget_after,
        e.outcome_id,
        e.state_version,
        e.executor,
        e.attempt_id,
        Number(e.result_displayed),
      );
      if (["fault", "help", "pause", "resume", "stop", "recover"].includes(e.event_type))
        add(
          "现场观察",
          id,
          e.time,
          e.seq,
          "S2",
          e.stage,
          e.event_type,
          e.detail,
          "",
          "",
          "",
          "",
        );
    }
    if (s.locked) {
      add(
        "反思索引",
        person,
        id,
        s.textId,
        rules.prompt,
        writingStatus(s),
        s.missing ? "" : s.textId,
        s.missing ? "" : textLength(s.text),
        s.locked,
        s.missing,
      );
      if (!s.missing) add("原文工作表", s.textId, s.text);
    }
    s.cards.forEach((c, i) => {
      add(
        "经历判断",
        id,
        c.id,
        i + 1,
        c.seq[0],
        c.seq.at(-1),
        c.actor,
        "card-4.2-P9",
        c.seq.join("|"),
        c.jShown,
        c.judged,
        judgments[c.value] || (c.jShown ? "空白" : "未呈现"),
        c.reason ? c.id : "",
      );
      add("卡片与理由", id, c.id, c.text, c.reason);
    });
    if (s.experience) {
      add("体验评价", id, ...s.experience.map((v, i) =>
        v === "跳过" && i !== 6 ? "NA" : v,
      ));
    }
    // Report event opportunities and confirmed choices separately. In an
    // active unfinished task the pending card is still absent. Do not score it.
    const decided=new Set(s.cards.map(c=>c.event_id));
    const atReview=logs.find(e=>e.event_type==="enter_review")?.time;
    const timing=[atReview,s.reviewStart?iso(s.reviewStart):"",s.reviewEnd?iso(s.reviewEnd):"",
      s.reflectionStart?iso(s.reflectionStart):"",s.locked];
    activityProfile(s).forEach(({code,offered,seen,opened,chosen,finished},d)=>{
      const eligible=offered.filter(k=>decided.has(eventFor.get(k)));
      const omitted=offered.filter(k=>!decided.has(eventFor.get(k)));
      check(chosen.every(k=>eligible.includes(k)));
      add("活动选择",id,s.build,s.config,guideVersion,code,v,rules.score,s.scores?.[d],
        offered.join("|"),seen.join("|"),opened.join("|"),chosen.join("|"),finished.join("|"),
        eligible.join("|"),omitted.join("|"),chosen.length,eligible.length,
        !offered.length?"未提供":!eligible.length?"无有效分母":"可统计",
        s.stage,...timing);
    });
    // Each point has a separate row. Unreached branch choices, absent signals
    // and repeated switches must not be conflated or counted as new choices.
    for(const c of s.cards)for(const point of Object.keys(decisionEvents)){
      const source=decisionSource(s,c,point);
      const events=logs.filter(e=>e.event_type==="branch_shown" && e.detail===c.id && e.point===point);
      check(events.every(e=>source && e.decisionSeq===source.seq));
      add("决策对照",id,s.build,s.config,guideVersion,c.id,c.event_id,c.activity_id,activityTags[c.activity_id],
        c.actor,c.work?"三步完成":"步骤未完",point,source?.seq,source?.time,source?.executor,
        point==="activity"?c.activity_id:source?.answer,point==="activity"?c.title:source?.detail,
        !source?"未作此决定":!atReview?"未进入回看":events.length?"有切换信号":"无切换信号",
        events.length,events.map(e=>e.seq).join("|"),events.map(e=>e.time).join("|"));
    }
    // One row per closed event, including events which never reached the offer.
    // Link only observed work to the role that acted. Never infer a teammate's
    // behavior from an assignment or a participant's intent from an empty pick.
    for(const [i,r] of s.rounds.entries()){
      const {event_id,activity_id,relay}=r, {L,R}=cfg.relay[i];
      const card=s.cards.find(c=>c.event_id===event_id);
      const actions=logs.filter(e=>e.stage==="task" && e.event_id===event_id);
      const offer=actions.find(e=>e.event_type==="display");
      const pick=actions.find(e=>e.event_type==="helpPick");
      const retries=actions.filter(e=>e.event_type==="helpRetry");
      const steps=actions.filter(e=>e.event_type==="helpStep");
      const shown=actions.find(e=>e.event_type==="helpDisplay");
      const switches=logs.filter(e=>e.event_type==="branch_shown" && e.point==="relay" && e.detail===card?.id);
      const key=pick?.answer, selected=key && cfg.relay[i][key], other=key && (key==="L"?R:L);
      const actor=arm==="GAME"?"participant":"system";
      check(cfg.tasks[i].event_id===event_id && !!offer===relay.offered && !!shown===relay.shown &&
        (key??null)===relay.pick && (!pick || (offer && pick.executor==="participant" && selected)) &&
        (!shown || steps.length===2) && steps.length===relay.answers.length &&
        steps.every((e,j)=>selected && e.executor===actor && e.helpStep===j &&
          e.answer===relay.answers[j] && e.answer===selected.steps[j].correct) &&
        switches.every(e=>pick && e.decisionSeq===pick.seq));
      const status=!offer?"未提供":!pick?"已提供未选":shown?"已显示结果":
        steps.length===2?"两步已做未显示结果":steps.length?"完成一步":retries.length?"尝试未通过":"已选未操作";
      add("接力决策",id,s.build,s.config,guideVersion,arm,event_id,activity_id,card?.id,
        status,r.reason,iso(r.end),offer?"是":"否",offer?.seq,offer?.time,
        L.title,L.code,R.title,R.code,key,selected?.title,selected?.code,other?.title,other?.code,
        pick?.seq,pick?.time,pick?.executor,pick?.relayMs,
        pick?steps.length:"",steps[0]?.executor??retries[0]?.executor,
        ...[0,1].flatMap(j=>[steps[j]?.seq,steps[j]?.time,steps[j]?.detail,steps[j]?.answer,steps[j]?.relayMs]),
        pick?retries.length:"",retries.map(e=>e.seq).join("|"),
        shown?"是":"否",shown?.seq,shown?.time,shown?.detail,shown?.relayMs,r.relayActiveMs,
        switches.length,switches.map(e=>e.seq).join("|"),switches.map(e=>e.time).join("|"));
    }
    // Roster assignment is a separate, prompted choice. A screen rendering
    // signal is not evidence of reading. Draft values never count as answers.
    const rosterState=!s.rosterEntered?"未进入":!s.rosterSubmitted?"未提交":"已提交";
    const submitted=logs.find(e=>e.event_type==="roster_submitted");
    check(submitted?.time===s.rosterSubmitted && !!submitted===!!s.rosterValues);
    const totals=submitted?rosterScores(s.rosterValues):null;
    let order=0;
    for(const [group,page] of roster.groups.entries()){
      const shown=logs.find(e=>e.event_type==="roster_shown" && e.group===group);
      for(const [pos,item] of page.items.entries()){
        const raw=s.rosterValues?.[item.id];
        add("排班选择",id,s.build,s.config,roster.version,arm,item.id,item.code,
          ++order,group+1,pos+1,page.title,item.title,cfg.tasks[group]?.event_id,item.ref,
          s.rosterEntered,shown?.seq,shown?.time,
          submitted?.seq,s.rosterSubmitted,raw==="skip"?"跳过":rosterState,raw);
      }
    }
    for(const [d,code] of Array.from("RIASEC").entries()){
      const ids=roster.groups.flatMap(g=>g.items.filter(x=>x.code===code).map(x=>x.id));
      const skipped=ids.filter(k=>s.rosterValues?.[k]==="skip");
      check(!totals || totals[d]===s.rosterScores[d]);
      add("排班计分",id,s.build,s.config,roster.version,arm,code,ids.join("|"),
        submitted?ids.length-skipped.length:"",skipped.join("|"),
        !submitted?rosterState:skipped.length?"有跳过未计分":"已计分",totals?.[d],
        s.rosterEntered,s.rosterSubmitted,atReview,s.stage);
    }
    // P9 prompts before the independent response. Only committed comparison
    // choices enter this table. Never add them to the blind scoring packet.
    s.comparison?.forEach((row,i)=>{
      const c=s.cards.find(card=>card.id===row.cardId);
      const ans=s.insights[i];
      check(c?.work && !!row.submittedAt===!!ans && (!ans || ans.cardId===row.cardId));
      const skipped=ans && !ans.link && !ans.aspect && !ans.next;
      add("兴趣对照",id,s.build,s.config,"compare",row.cardId,i+1,c.activity_id,c.actor,
        row.enteredAt,row.shownAt,row.submittedAt,
        !row.enteredAt?"未进入":!ans?"未提交":skipped?"跳过":"已提交",
        !ans?"":skipped?"是":"否",ans?.link,ans?.aspect,ans?.next,
        s.takeaway?.enteredAt,s.takeaway?.shownAt,s.takeaway?.submittedAt,guideVersion);
    });
    if (Date.parse(s.allocated) <= cutoff) {
      let a = (stats[arm] ??= { 分配: 0, 启动: 0, 完成: 0, 缺失: 0, 待写作: 0, 已交: 0, 锁分: null });
      a.分配++;
      if (s.tutorialStart <= cutoff) a.启动++;
      if (s.done && Date.parse(s.endTime) <= cutoff) a.完成++;
      if (!s.locked || Date.parse(s.locked) > cutoff) a.待写作++;
      else if (s.missing) a.缺失++;
      else a.已交++;
    }
  }
  for (const [name,key,h] of schema) csv(name,h,tables[key] || []);
  csv(
    "受限/同意记录.csv",
    "来源,人码,时间,版本,资格,既往接触," + (paperMode ? "本人确认已签纸质同意书" : "主同意") + ",引用,复联," +
      (release ? "电子凭据" : "演练凭据") + ",说明人,说明版本",
    tables.同意记录 || [],
  );
  csv(
    "受限/卡片与理由.csv",
    "来源,会话码,经历码,正文,理由",
    tables.卡片与理由 || [],
  );
  put(
    "受限/日志.json",
    JSON.stringify(list.map((s) => ({
      source: src, id: s.id, rounds: s.rounds, logs: s.logs,
      ...(paperMode ? {paperAcknowledged:s.paperAcknowledged,acknowledgedAt:s.consentTime} : {}),
    }))),
    list.length,
  );
  const manifest = {
    source: src,
    stage: "S2",
    time: iso(Date.now()),
    operator: "keeper",
    delivery: paperMode ? "PAPER" : "SCREEN",
    ...(paperMode ? {basis:release?.basis || "SYNTHETIC",consentNote:"仅记录本人在屏幕上确认已签纸质同意书。签名、复联、引用许可和结束说明的发放以现场记录为准。空白不代表许可或拒绝。"} : {}),
    range: release ? (paperMode ? "all site-confirmed sessions at export time" : "all authorized sessions at export time") : "all synthetic sessions at export time",
    statsCutoff: rules.snapshot || "export time",
    statsNote: "锁分由两名人工盲评者与裁决员另行登记。平台未接入评分表，锁分数未知。",
    build,
    config: cfg.config_version,
    tasks: cfg.tasks, relay:cfg.relay, roster,
    rosterDesign:{
      version:roster.version,stage:"roster",sources:["受限/排班选择.csv","受限/排班计分.csv"],
      order:"主任务与可选接力结束后，04 回看前，独立的排班环节不设倒计时。题号按配置 id 从 0 起，显示顺序、组次和组内位置从 1 起。展示信号指该组首次回报，不能推断已阅读。",
      references:"1–3 组按来源事件关联工作内容。K 编号指主活动，L、R 指该事件的左、右接力。4–5 组为新情境，参考码为 -。关联不表示参与者做过这项工作。",
      timing:"每个已分配场次列出所有题与六个分类。进入和提交按服务器时点记录。未进入、未提交、主动跳过与选择 0 分开。未提交的草稿不作答卷。",
      score:"每项保留原码 0、1、2、3、4 或 skip。按题目 code 在 RIASEC 各类中求和，每类 5 项。存在 skip 仅该类留空，不补值。五项均为 0 时计 0。",
      scope:"记录排班选择。不同于任务实际操作和先前问卷，不推断稳定兴趣或能力，不改写问卷、主活动、05 独立写作评分或盲评材料。"
    },
    relayDesign:{
      version:guideVersion,source:"受限/接力决策.csv",
      scope:"每个已结束事件一行。主活动结果展示信号表示两项接力可选，选项按配置列出，未提供时不可当作曝光。未选不代表拒绝。分给队友只说明分工，不能推定执行或结果。",
      traces:"主活动的展示、接力选择、两步通过和接力结果展示依次对应 display、helpPick、helpStep、helpDisplay。未通过的尝试见 helpRetry。选择由参与者作出，操作执行者以服务器日志为准。切换信号指回看中调出接力解释。",
      timing:"接力各时点的累计毫秒从主结果展示算起，扣除暂停。接力可用毫秒截至该事件结束，含结果阅读时间，超时按截止时点结算。接力包含在任务总时间内。未结束事件暂不入表，见受限日志。",
      interpretation:"仅供分开分析接力机会、分工和执行。两项代码描述工作内容。接力不进入原主任务选择计数、问卷得分、05 评分或盲包。卡片与理由表保留主任务正文，接力细目按经历码关联本表。"
    },
    activityBranches:labs,
    timingSeconds: times,
    releaseSha256: release?.hash,
    programSha256: release?.program,
    schemaSha256: schemaHash,
    screening,
    reviewDesign:{version:"P9",
      timeline:"04 同时列出三个地点，初次展开第一条已确认的经历。可切换、前后翻看或直接结束。操作步骤随图片查看。看到地点不代表展开记录，展开不代表阅读。",
      examples:everydayWork, timelineSummaries:workSummaries,
      exampleRule:"04、06 的现实例子为统一的类比材料。只在该活动三步均已确认时显示，不是参与者经历、职业推荐或类型分数。",
      judgmentOnly:{reasonCues,optional:true,notes:"05 写作锁定后，06 每段均展示同样的三个思考角度，共用原有的可选理由框。理由属于提示后回答，不能拆成三份独立测量，也不能与 05 合并计分。"},
      pictures:"工作台缩略图取自对应场景。仅按已确认步骤及保存的操作码还原静态示意，未保存屏幕、未还原尝试或全部路径。review_picture_N / compare_picture_N / judgment_picture_N 表示在事实回看、逐段对照或经历判断请求查看第 N 步。受限日志 stepSeq 指向原步骤。不得解释为已看懂或产生反思。",
      scoresVisible:["review","compare","takeaway","judgment"],order:"RIASEC",
      interpretation:"两组共同的工作内容与本人问卷自评。判断时再次展示自评，仅代表信息可用，不能推定学生已阅读、采纳或自发联想到问卷。"},
    guidedComparison:{
      version:"P9",promptVersion:guideVersion,stages:["compare","takeaway"],source:"受限/兴趣对照.csv",
      scope:"04 事实回看退出或计时结束后，05 独立写作计时前提供。每段已确认三步的经历占一行，按发生顺序排列。没有完整经历时跳过两页，日志记 comparison_unavailable。",
      timing:"可用时间表示服务端开放。展示信号来自页面绘制回报，不能推定阅读或理解。总结时点按场次重复，统计时按会话码去重。",
      codes:{link:["same","different","depends","unclear","unrelated"],aspect:["a","b","neither","unsure"],next:["yes","maybe","no"]},
      key:"按本版 forms.js 的 compareGuide 和主活动编号核对问卷题号。个人问卷选项按原 1–5 档显示，量表反应表沿用 0–4 编码。next 指本人是否愿意尝试 reviewDesign.examples 中对应主活动的现实例子。",
      aspect:"按经历码关联决策对照表。a 是本人最初采用的主任务方法，取 plan 代码 A 或 B。b 是本人随后选的调整，取 change 代码 X 或 Y。两者均与接力分工无关。neither 表示都没吸引，unsure 表示说不准，留空表示未选择。",
      aspectLookup:"forms.js / routeFocus[activity_id][1 + 'ABXY'.indexOf(code)]，只接受该决策位置的有效选项代码。",
      missing:"三项均为空且已提交统一标为跳过，包括不选直接继续，不能推断拒答意图。单项空白未选择。尚未提交的草稿不作回答。与问卷的关系为本人在提示后作出的判断，不是行为量表或人格得分。不得并入 05 评分或 06 判断。",
    },
    activityComparison:{
      mapping:activityTags,version:guideVersion,sources:["受限/活动选择.csv","受限/决策对照.csv"],
      scores:"问卷六维得分只来自每类五道问卷题，按原始 1–5 减 1 后相加。活动选择表沿用单一主活动分类，供后台追溯。同一次工作可涉及多类内容。学生页的线索不按次数累计兴趣分。",
      selection:"活动按编号去重。提供、可见、打开分别取 available、visible、open。选定按事件结束形成的确认卡计数，完成须三步有据。当前未结束的任务不纳入已结算选择。分母只含该类有提供且该事件有确认卡的机会。分母为零不算比例。",
      decisions:"每张确认卡列出活动、方案、应对三个位置，未作决定留空。方案和应对只描述做法，不计入选择次数。切换信号可重复，指向原决定日志，未切换不证明未读。",
      timing:"04 回看时长沿用图文回看计时，另见兴趣对照表的对照与总结时刻。05 计时和答卷单独保存，解释为共同提示后的独立写作。不得与 P6、P7、P8 合并或解释为自发发现。",
    },
    measurementNote: "任务秒是各事件有效时长之和，逐次开始至结束，扣除暂停。仅为已确认的活动生成事实卡。完成不代表结果已呈现，见受限日志 rounds.displayed。",
    rules,
    stats,
    files,
  };
  writeFileSync(staging + "/manifest.json", JSON.stringify(manifest, null, 2));
  renameSync(staging, out);
  return { out, stats };
}
