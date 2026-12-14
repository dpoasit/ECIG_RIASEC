// Synthetic-only tests. No access to participant or desktop rehearsal storage.
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { randomUUID, createHash } from "node:crypto";
import { readFileSync, mkdtempSync, copyFileSync, existsSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
assert.equal(process.env.S2_RELEASE, undefined, "测试不允许指定正式目录");
const paper=process.argv.includes("--paper");
if (paper) Object.assign(process.env,{S2_TEST:"1",S2_PAPER_TEST:"1"});
const { fresh, read, change, tick, view, cfg, rehearsalScores } = await import("./engine.mjs");

const {labs,roster,rosterScores,activityTags}=await import("./engine.mjs");
const assignedItems=roster.groups.flatMap(g=>g.items);
const allZero=Array(30).fill("0"),allSkipped=Array(30).fill("skip");
const shiftValues=assignedItems.reduce((a,{id,code})=>{
  a[id]=String(Math.min(4,"RIASEC".indexOf(code)));
  return a;
},[]);
const skipItem=assignedItems.find(i=>i.code==="S").id;
shiftValues[skipItem]="skip";
assert.deepEqual(rosterScores(shiftValues),[0,5,10,null,20,20]);
assert.deepEqual(rosterScores(allSkipped),Array(6).fill(null));
assert.deepEqual(rosterScores(allZero),Array(6).fill(0));
const answers=Object.fromEntries(Object.keys(labs).map(id=>[id,labs[id].routes.AX.steps.map(k=>k.valid)]));
const root = mkdtempSync(join(tmpdir(), "HCII1103-SYNTHETIC-"));
const sample = '=虚构，"比较"\n第二行,中文';
const baseline = Array.from({length: 30}, (_, i) => String(i % 5 + 1));
const consent = s => paper ? {eligible:"yes",prior:"no",agree:true,paperAcknowledged:true} : ({
  eligible: "yes", prior: "no", agree: true, quote: false, contact: false,
  credential: s.id.slice(0, 8),
});
const studyEvent = i => cfg.tasks[i];
const activity = (i, j) => studyEvent(i).options[j].activity_id;
const committed = (s, id) => s.logs.filter(e => e.event_type === "confirm" && e.activity_id === id);
const stats = { source: "SYNTHETIC", started: new Date().toISOString() };
// Check each origin against the actual activity and relay options. Perturb
// exactly one ID, then require all five other totals to remain unchanged.
function verifyRoster(){
  const dims=Array.from("RIASEC");
  const audit={version:roster.version,main:0,relay:0,new:0,perturbations:0,skips:0,mapping:[]};
  assert.equal(roster.groups.length,5);
  assert.deepEqual(assignedItems.map(x=>x.id).sort((a,b)=>a-b),Array.from({length:30},(_,i)=>i));
  for(const [group,{items}] of roster.groups.entries()){
    assert.deepEqual(items.map(i=>i.code).sort(),[...dims].sort());
    if(group<3)assert.deepEqual(items.map(i=>i.ref).sort(),
      [...cfg.tasks[group].options.map(o=>o.activity_id),"L","R"].sort());
    for(const {id,ref,code} of items){
      const trace=[group+1,id,ref,code].join(":");
      audit.mapping.push(trace);
      if(group>=3){assert.equal(ref,"-",trace);audit.new++;}
      else if(["L","R"].includes(ref)){assert.equal(code,cfg.relay[group][ref].code,trace);audit.relay++;}
      else {assert.equal(code,activityTags[ref],trace);audit.main++;}
      for(const value of [1,2,3,4]){
        const values=allZero.with(id,String(value));
        assert.deepEqual(rosterScores(values),dims.map(d=>d===code?value:0),trace+" "+value);
        audit.perturbations++;
      }
      const skipped=Array(30).fill("4").with(id,"skip");
      assert.deepEqual(rosterScores(skipped),dims.map(d=>d===code?null:20),trace+" skip");
      audit.skips++;
    }
  }
  assert.deepEqual([audit.main,audit.relay,audit.new,audit.perturbations,audit.skips],[12,6,12,120,30]);
  return audit;
}
stats.rosterAudit=verifyRoster();
assert.deepEqual(rehearsalScores(baseline), Array(6).fill(10));
assert.equal(rehearsalScores(Array(30).fill("1")), null);

function checkProjection(state,scores) {
  assert(!('baseline' in state),'问卷原始回答不应随状态返回');
  if(!state.paused && state.stage==="task"){
    assert([null,"L","R"].includes(state.helpPick));
    assert(Array.isArray(state.helpAnswers) && state.helpAnswers.length<=2);
    assert(!state.helpDisplayed || state.helpAnswers.length===2);
  } else assert(!("helpPick" in state || "helpAnswers" in state || "helpDisplayed" in state));
  if(!state.paused && state.stage==="roster"){
    assert.equal(state.deadline,null);
    assert.equal(state.form.length,30);
    assert(Array.isArray(state.rosterSeen));
    assert(state.cards.every(c=>c.work));
    assert(!state.scores && !state.ratings && !state.profile);
  } else assert(!("rosterSeen" in state));
  const guided=!state.paused && ['compare','takeaway'].includes(state.stage);
  if(guided||(!state.paused && state.stage==="review")) {
    assert.deepEqual(rosterScores(state.rosterValues),state.rosterScores);
    assert.deepEqual(rehearsalScores(state.ratings),scores);
    assert.equal(state.profile.map(row=>row.code).join(""),"RIASEC");
    for(const row of state.profile){
      for(const k of ["seen","opened","chosen","finished"])
        assert(row[k].every(id=>row.offered.includes(id)));
      assert(row.finished.every(id=>row.chosen.includes(id)));
    }
  } else assert(!("profile" in state) && !("ratings" in state) &&
    !("rosterValues" in state) && !("rosterScores" in state));
  if(guided) {
    assert(state.cards.length && state.cards.every(c=>c.work && !('reason' in c) && !('value' in c)));
    assert.equal(state.insights.length,state.index);
    assert(!state.text && !state.reasonCues);
  } else assert(!("insights" in state));
  if (guided || (!state.paused && ['review','judgment'].includes(state.stage))) {
    assert.deepEqual(state.scores,scores);
    if (state.stage==='judgment') assert(state.card && !state.cards);
  } else {
    assert(!('scores' in state),'问卷分数只在回看、判断和写作前对照区出现');
    if (state.stage==='reflection') assert(!state.card&&!state.cards&&!state.answers);
  }
}
function edgeCases() {
  // The engine is instantiated here in-memory. Advance the test clock only in
  // this test process. Production timing never accepts a client timestamp.
  const realNow = Date.now;
  let now = realNow();
  const db = new DatabaseSync(":memory:");
  db.exec("CREATE TABLE slots(k INTEGER PRIMARY KEY,arm TEXT,person TEXT UNIQUE)");
  Date.now = () => now;
  try {
    for (const action of ["consent","exit","ineligible"]) {
      const s=fresh();
      const act=(action,p={}) => change(s,{action,rev:s.rev,...p},db);
      act("form",{values:{agree:"unused",prior:"unused"}});
      assert(!s.forms.consent && !s.logs.length);
      if (action==="ineligible") act("consent",{...consent(s),prior:"yes"});
      else act(action,{agree:false,quote:true,contact:true});
      assert.equal(s.stage,"ended");
      for (const k of ["person","arm","credential","quote","contact","prior","baseline"])
        assert.equal(s[k], undefined);
    }
    const arrive = () => {
      let s = fresh();
      const act = (action,p={}) => {
        change(s,{action,rev:s.rev,...p},db);
        checkProjection(view(s),s.scores);
      };
      act("consent", consent(s));
      // A non-flat profile catches accidental sorting or relabeling in the two displays.
      const profile=Array.from({length:30},(_,i)=>["1","2","3","4","5",i===5?"4":"1"][i%6]);
      act("baseline", {values:profile});
      assert.deepEqual(s.scores,[0,5,10,15,20,3]);
      act("allocate");
      return {s,act};
    };
    const start = () => {
      const {s,act} = arrive();
      for (let part = 0; part < 5; part++) act("practice", {arm:s.arm, part});
      assert.equal(s.stage,"task");
      return {s,act};
    };
    const expire = s => { now = s.deadline + 300; tick(s); checkProjection(view(s),s.scores); };
    const select = (act, id) => {
      act("visible", {id}); act("open", {id}); act("confirm", {id}); act("plan",{value:"A"});
    };
    {
      const {s,act} = arrive();
      const original=s.arm;
      act("practice", {arm:s.arm === "GAME" ? "SCENARIO" : "GAME", part:0});
      assert.equal(s.reason,"错组");
      assert.equal(s.arm,original);
      assert.notEqual(s.actual,original);
      assert.equal(s.missing,"未呈现");
      assert.equal(s.stage,"ended");
      assert(s.locked);
    }
    {
      const {s,act} = start();
      act("ready");
      const a=activity(0,0);
      act("visible",{id:a}); act("open",{id:a});
      expire(s);
      assert.equal(s.eventIndex,1);
      assert.equal(view(s).previousStatus,"到时");
      assert.equal(s.cards.length,0);
      assert.equal(s.deadline,null);
      act("ready");
      assert.throws(() => act("finish", {eventIndex:0}));
      assert.throws(() => act("visible", {id:a}));
      const b=activity(1,2);
      select(act,b);
      act("step",{step:0, answer:answers[b][0][0]});
      expire(s);
      assert.equal(s.eventIndex,2);
      assert.equal(s.cards.length,1);
      assert(s.cards[0].text.includes("活动未完成"));
      assert(!s.cards[0].text.includes(studyEvent(1).options[2].outcome_text));
      act("ready");
      const c=activity(2,3);
      select(act,c);
      for (let step=0; step<3; step++){if(step===2){act("feedback");act("adapt",{value:"X"})}act("step",{step,answer:answers[c][step][0]});}
      expire(s);
      assert.equal(s.stage,"roster");
      assert.deepEqual(view(s).cards.map(card=>card.activity_id),[c]);
      assert.deepEqual(view(s).form,Array(30).fill(""));
      assert.throws(()=>act("ready"));
      assert.throws(()=>act("write"));
      assert.throws(()=>act("reviewVisible",{id:s.cards[0].id}));
      for(const group of [null,[],0.1,"0",-1,roster.groups.length])
        assert.throws(()=>act("rosterShown",{group}));
      act("rosterShown",{group:0});act("rosterShown",{group:0});
      assert.deepEqual(view(s).rosterSeen,[0]);
      assert.equal(s.logs.filter(e=>e.event_type==="roster_shown").length,1);
      const invalid=[undefined,null,{},[],Array(30),allZero.slice(1),[...allZero,"1"],
        ...[null,false,"00",0,"5"," 4","x","0.0",["0"],{}].map(x=>allZero.with(4,x))];
      for(const values of invalid)for(const name of ["form","roster"])
        assert.throws(()=>act(name,{values}));
      const draft=shiftValues.with(4,"");
      act("form",{values:draft});
      assert.deepEqual(view(s).form,draft);
      assert.throws(()=>act("roster",{values:draft}));
      now+=24*3600*1000;tick(s);
      assert.equal(s.stage,"roster");
      assert(!s.rosterValues && !s.rosterScores);
      checkProjection(view({...s,paused:true}),s.scores);
      act("roster",{values:shiftValues});
      assert.equal(s.stage,"review");
      assert.deepEqual(s.rosterValues,shiftValues);
      assert.deepEqual(view(s).rosterScores,[0,5,10,null,20,20]);
      assert(!s.forms.roster && !s.clock && !s.deadline);
      assert.throws(()=>act("form",{values:allZero}));
      assert.throws(()=>act("roster",{values:allZero}));
      assert.throws(()=>act("rosterShown",{group:0}));
      assert.equal(s.cards.length,2);
      assert(!s.cards[0].work && s.cards[1].work);
      assert.deepEqual(view(s).cards.map(c=>c.activity_id),[b,c]);
      checkProjection(view({...s,paused:true}),s.scores);
      assert(s.cards[1].text.includes("未记录结果展示"));
      assert(!s.cards[1].text.includes(labs[c].routes.AX.reviewBenefit));
      assert.equal(s.taskStatus,"中断");
      assert.equal(s.rounds[2].status,"完成");
      for(const row of [...s.rounds,...s.cards])
        assert.deepEqual(row.relay,{offered:false,pick:null,answers:[],shown:false});
      assert(s.rounds.every(r=>r.relayActiveMs===null));
      assert(s.rounds.every(r => r.activeMs === 1000*cfg.timing_demo_only_seconds.task));
      const profile=view(s).profile;
      assert.deepEqual(profile[0].offered,["K17","K66"]);
      assert.deepEqual(profile[0].seen,[a]);
      assert.deepEqual(profile[0].opened,[a]);
      assert.equal(profile.flatMap(x=>x.chosen).length,2);
      assert.deepEqual(profile.flatMap(x=>x.finished),[c]);
      const switchTo=point=>act("branchShown",{cardId:s.cards[0].id,point});
      assert.throws(()=>switchTo("activity"));
      act("ready");
      switchTo("activity");switchTo("plan");switchTo("activity");
      for(const bad of ["change","unknown","__proto__",["activity"],null])
        assert.throws(()=>switchTo(bad));
      assert.throws(()=>act("branchShown",{cardId:"bad",point:"plan"}));
      expire(s);
      assert.throws(()=>switchTo("activity"));
      assert.equal(s.stage,"compare");
      assert.deepEqual(view(s).profile,profile);
      assert(!s.reflectionStart && !s.deadline);
      const cardId=s.cards[1].id;
      assert.deepEqual(view(s).cards.map(c=>c.id),[cardId]);
      assert.equal(view(s).index,0);
      assert.equal(view(s).cardCount,1);
      checkProjection(view({...s,paused:true}),s.scores);
      for(const action of ["form","compare"]) {
        assert.throws(()=>act(action,{cardId:s.cards[0].id,values:{}}));
        for(const values of [null,[],{link:1},{link:null},{aspect:{}},{notes:"no"},{next:"YES"},
          JSON.parse('{"__proto__":"no"}')])assert.throws(()=>act(action,{cardId,values}));
      }
      assert.throws(()=>act("picture",{id:s.cards[0].id,step:0}));
      act("form",{cardId,values:{link:"different"}});
      assert.deepEqual(view(s).form,{link:"different",aspect:"",next:""});
      assert.throws(()=>act("takeaway"));
      assert.throws(()=>act("end"));
      act("compare",{cardId,values:{}});
      assert.equal(s.stage,"takeaway");
      assert.equal(s.comparison[0].shownAt,undefined);
      assert.equal(view(s).insights[0].link,"");
      assert(!s.forms.compare);
      assert(!s.reflectionStart && !s.deadline);
      assert.throws(()=>act("submit",{text:"不可提前"}));
      act("takeaway");
      assert(!s.reflectionStart && !s.deadline);
      assert.equal(s.stage,"reflection");
      assert(!view(s).cards && !view(s).answers);
      act("ready"); act("draft",{text:sample});
      assert.throws(() => act("judge",{value:"不愿回答"}));
      expire(s);
      assert.equal(s.stage,"judgment");
      assert.equal(s.text,sample);
      act("submit",{text:"不可覆盖"}); // idempotent after lock
      assert.equal(s.text,sample);
      assert.throws(() => act("draft",{text:"不可覆盖"}));
      assert.throws(() => act("judge",{value:"不愿回答"}));
      for (const card of s.cards) {
        assert.equal(view(s).card.id,card.id);
        checkProjection(view({...s,paused:true}),s.scores);
        act("cardShown"); act("judge",{value:"不愿回答"});
        assert(card.jShown && card.judged);
      }
      assert.equal(s.stage,"experience");
      assert.throws(()=>act("compareShown",{cardId:s.cards[1].id}));
      act("experience",{values:Array(10).fill("跳过")});
      assert.equal(s.stage,"debrief");
      act("end");
      assert.equal(s.text,sample);
    }
    {
      const {s,act}=start();
      for (let i=0; i<3; i++) { act("ready"); act("finish"); }
      assert.equal(s.cards.length,0);
      assert.equal(s.stage,"roster");
      act("roster",{values:allSkipped});
      assert.deepEqual(view(s).rosterScores,Array(6).fill(null));
      act("ready"); act("write"); act("ready"); expire(s);
      assert.equal(s.stage,"experience");
      assert.equal(s.missing,"到时空白");
      assert(s.logs.some(e => e.event_type === "no_cards"));
      act("experience",{values:Array(10).fill("跳过")});
      assert.equal(s.stage,"debrief");
      assert(!s.insights && !s.comparison && !s.takeaway);
      assert(s.logs.some(e=>e.event_type==="comparison_unavailable"));
      act("end");
    }
    for (let i=0; i<3; i++) {
      const {s,act}=start();
      for (let j=0; j<i; j++) { act("ready"); act("finish"); }
      act("ready");
      select(act,activity(i,0));
      act("exit");
      assert.equal(s.stage,"ended");
      assert.equal(s.missing,"退出");
      assert.equal(s.cards.length,1);
      assert.equal(s.cards[0].actor,"none");
      assert.equal(s.rounds.length,i+1);
    }
    {
      // Skip, expire midway, expire after both steps but before display.
      const {s,act}=start();
      for(let i=0;i<3;i++){
        assert.equal(view(s).helpPick,null);
        assert.deepEqual(view(s).helpAnswers,[]);
        assert(!view(s).helpDisplayed);
        const id=activity(i,1);
        act("ready");
        select(act,id);
        for(let step=0;step<3;step++){
          if(step===2){act("feedback");act("adapt",{value:"X"});}
          act("step",{step,answer:answers[id][step][0]});
        }
        assert.throws(()=>act("helpPick",{value:"L"}));
        act("display");
        assert.throws(()=>act("helpDisplay"));
        assert.throws(()=>act("helpStep",{step:0,answer:"a"}));
        for(const value of [null,["L"],"A","__proto__"])assert.throws(()=>act("helpPick",{value}));
        const expected=[];
        now+=100;
        if(!i) act("finish");
        else {
          act("helpPick",{value:"L"});
          assert.equal(s.logs.at(-1).relayMs,100);
          assert.throws(()=>act("helpPick",{value:"R"}));
          for(let step=0;step<i;step++){
            const answer=cfg.relay[i].L.steps[step].correct;
            assert.throws(()=>act("helpDisplay"));
            assert.throws(()=>act("helpStep",{step:step+1,answer}));
            assert.throws(()=>act("helpStep",{step,answer:"invalid"}));
            assert.throws(()=>act("helpStep",{step,answer:[answer]}));
            act("helpStep",{step,answer});
            expected.push(answer);
            assert.throws(()=>act("helpStep",{step,answer}));
          }
          expire(s);
        }
        assert.equal(s.rounds[i].reason,i?"到时":"完成");
        assert.equal(s.rounds[i].relayActiveMs,i?1000*cfg.timing_demo_only_seconds.task:100);
        const relay={offered:true,pick:i?"L":null,answers:expected,shown:false};
        assert.deepEqual(s.cards[i].relay,relay);
        assert.deepEqual(s.rounds[i].relay,relay);
        if(i<2)assert.deepEqual(view(s).voyage[i].relay,relay);
      }
      assert.equal(s.stage,"roster");
      act("roster",{values:allZero});
      assert.deepEqual(view(s).rosterScores,Array(6).fill(0));
      assert.equal(s.stage,"review");
      act("ready");
      assert.throws(()=>act("helpPick",{value:"L"}));
      assert.throws(()=>act("helpStep",{step:0,answer:"a"}));
      assert.throws(()=>act("helpDisplay"));
      assert.throws(()=>act("branchShown",{cardId:s.cards[0].id,point:"relay"}));
      act("branchShown",{cardId:s.cards[1].id,point:"relay"});
      assert.equal(s.logs[s.logs.at(-1).decisionSeq-1].event_type,"helpPick");
      assert.equal(view(s).profile.flatMap(x=>x.finished).length,3);
    }
    // Explicit refusal differs from an empty response.
    const {s,act}=start();
    for(let i=0;i<3;i++){act("ready");act("finish");}
    act("roster",{values:allZero});
    act("ready");act("write");act("ready");act("submit",{skip:true,text:""});
    assert.equal(s.missing,"拒答");
    assert.equal(s.stage,"experience");
    stats.edgeCases="PASS";
  } finally {
    Date.now = realNow;
    db.close();
  }
}

async function serve(single, run) {
  const port = 14736;
  const base = "http://127.0.0.1:" + port;
  const child = spawn(process.execPath, [fileURLToPath(new URL("server.mjs", import.meta.url))], {
    env: {...process.env, LOCALAPPDATA:root, S2_TEST:"1", S2_SINGLE:single?"1":"0", S2_PORT:String(port)},
    stdio:["ignore","pipe","inherit"], windowsHide:true,
  });
  const closed = once(child,"close");
  try {
    const line = await Promise.race([
      once(child.stdout,"data").then(([buf]) => String(buf)),
      closed.then(() => { throw Error("合成测试服务未启动"); }),
    ]);
    const {dir,build} = JSON.parse(line);
    assert(dir.startsWith(root) && dir.includes("test-v4-"));
    const keys = JSON.parse(readFileSync(join(dir,"keys.json")));
    const api = async (path, body={}, token="", fail=false) => {
      const response = await fetch(base + "/" + path, {
        method:"POST", headers:{"Content-Type":"application/json",authorization:token},
        body:JSON.stringify(body), signal:AbortSignal.timeout(8000),
      });
      assert.equal(response.ok,!fail, path+" "+body.action+" "+response.status);
      return response.json();
    };
    const session = async () => {
      let state = await api("new");
      const verify = () => checkProjection(state,rehearsalScores(baseline));
      verify();
      let token = state.token;
      return {
        get state(){return state;},
        get token(){return token;},
        async act(action,p={},fail=false) {
          const next = await api("in",{action,rev:state.rev,...p},token,fail);
          if (!fail) {state=next;verify();}
          return next;
        },
        async refresh(){ state=await api("state",{},token); verify(); },
        async recover(){
          const old=token;
          state=await api("recover",{id:state.id},keys.host);
          token=state.token;
          verify();
          assert.notEqual(old,token);
          await api("state",{},old,true);
        },
        async prepare(){
          await this.act("consent",consent(state));
          await this.act("baseline",{values:baseline});
        },
        async practice(){
          for (let part=0; part<5; part++) await this.act("practice",{part,arm:state.arm});
        },
      };
    };
    const info = await api("status");
    assert.equal(info.build,build);
    assert.equal(info.version,4);
    assert.equal(info.single,single);
    assert.equal(info.source,"SYNTHETIC");
    assert(info.available);
    const pub=await api("config");
    assert.deepEqual(pub.tasks,cfg.tasks);
    assert.deepEqual(pub.relay,cfg.relay);
    assert.deepEqual(pub.roster,roster);
    assert(!pub.answers && !pub.tools);
    for (const file of ["/","/scene.js","/stations.js","/stations.css","/ark.css"]) {
      const r = await fetch(base+file);
      assert(r.ok && (await r.text()).length);
    }
    assert.equal((await fetch(base+"/answers.json")).ok,false);
    await run({session,api,dir,keys,build});
  } finally {
    child.kill();
    await closed;
  }
}

async function kiosk({session,api,keys}) {
  const p=await session();
  await api("new",{},"",true);
  await api("recover",{},p.token,true);
  await p.prepare();
  await api("halt",{halt:true},keys.host,true);
  await api("halt",{halt:true},keys.coordinator);
  await p.act("allocate",{},true);
  await api("halt",{halt:false},keys.coordinator);
  await p.act("allocate");
  await p.practice();
  const control = op => api("control",{op,id:p.state.id,note:"SYNTHETIC 合成测试"},keys.host);
  await p.act("ready");
  await p.act("finish");
  await p.act("ready");
  const deadline=p.state.deadline;
  const id=activity(1,0);
  await p.act("visible",{id});await p.act("open",{id});await p.act("confirm",{id});
  await p.act("plan",{value:"A"});
  await p.act("step",{step:0,answer:answers[id][0][0]});
  await control("pause");await p.refresh();
  assert(p.state.paused && !p.state.answers);
  await p.act("finish",{},true);
  await control("resume");await control("fault");await control("help");
  await p.recover();
  assert(p.state.deadline>=deadline && p.state.budget===0 && p.state.eventIndex===1);
  assert.deepEqual(p.state.answers,[answers[id][0][0]]);
  await control("stop");await p.refresh();
  assert.equal(p.state.stage,"ended");
  assert.equal(p.state.reason,"主持人停止");
  const second=await session();
  assert.notEqual(second.state.id,p.state.id);
  assert.equal(second.state.cardCount,0);
  assert(!second.state.arm && !second.state.answers);
  await second.act("consent",{...consent(second.state),agree:false});
  assert.equal(second.state.reason,"不同意");
  const before=await session();
  await before.act("exit");
  const excluded=await session();
  await excluded.act("consent",{...consent(excluded.state),prior:"yes"});
  for(const answer of ["skip","1"]) {
    const third=await session();
    await third.act("consent",consent(third.state));
    await third.act("baseline",{values:Array(30).fill(answer)});
    assert.equal(third.state.stage,"ended");
    assert(!third.state.arm);
  }
  assert.equal((await api("overview",{},keys.host)).allocated,1);
  assert((await api("status")).available);
  const ex = await api("export",{},keys.keeper);
  const meta=JSON.parse(readFileSync(join(ex.out,"manifest.json")));
  assert.deepEqual(meta.screening,{declined:1,ineligible:1,exitedBeforeConsent:1});
  for (const file of meta.files) {
    const text=readFileSync(join(ex.out,file.name),"utf8");
    for (const q of [second,before,excluded]) assert(!text.includes(q.state.id));
  }
  const q=await session();
  await q.prepare();await q.act("allocate");await q.practice();
  const x=activity(0,0);
  await q.act("ready");await q.act("visible",{id:x});await q.act("open",{id:x});
  await q.act("confirm",{id:x});await q.act("plan",{value:"A"});
  for(let step=0;step<3;step++){
    if(step===2){await q.act("feedback");await q.act("adapt",{value:"X"});}
    await q.act("step",{step,answer:answers[x][step][0]});
  }
  await q.act("display");await q.act("helpPick",{value:"R"});
  const firstAnswer=cfg.relay[0].R.steps[0].correct;
  await q.act("helpStep",{step:0,answer:firstAnswer});
  const fault=op=>api("control",{op,id:q.state.id,note:"SYNTHETIC 接力恢复测试"},keys.host);
  await fault("pause");await q.refresh();
  await q.act("helpStep",{step:1,answer:cfg.relay[0].R.steps[1].correct},true);
  await fault("resume");await fault("fault");await q.recover();
  assert.equal(q.state.helpPick,"R");
  assert.deepEqual(q.state.helpAnswers,[firstAnswer]);
  assert.equal(q.state.helpDisplayed,false);
  await q.act("finish");
  for(let i=1;i<3;i++){await q.act("ready");await q.act("finish");}
  assert.equal(q.state.stage,"roster");
  const partialRoster=shiftValues.with(7,"");
  await q.act("rosterShown",{group:0});
  await q.act("form",{values:partialRoster});
  await fault("pause");await q.refresh();
  assert(q.state.paused && !q.state.form);
  await q.act("roster",{values:shiftValues},true);
  await fault("resume");await fault("fault");await q.recover();
  assert.deepEqual(q.state.form,partialRoster);
  assert.deepEqual(q.state.rosterSeen,[0]);
  const draftSnapshot=await api("export",{},keys.keeper);
  const pendingRows=readFileSync(join(draftSnapshot.out,"受限","排班选择.csv"),"utf8")
    .trim().split(/\r?\n/).filter(row=>row.includes(q.state.id));
  assert.equal(pendingRows.length,30);
  assert(pendingRows.every(row=>row.endsWith('"未提交",""')));
  await q.act("roster",{values:shiftValues});
  await q.recover();
  assert.deepEqual(q.state.rosterScores,[0,5,10,null,20,20]);
  assert.deepEqual(q.state.rosterValues,shiftValues);
  await q.act("ready");await q.act("write");
  const cardId=q.state.cards[0].id;
  await q.act("form",{cardId,values:{aspect:"a"}});
  await q.recover();
  assert.equal(q.state.stage,"compare");
  assert.equal(q.state.form.aspect,"a");
  await q.act("exit");
  const partial=await api("export",{},keys.keeper);
  const line=readFileSync(join(partial.out,"受限","兴趣对照.csv"),"utf8").trim().split(/\r?\n/)[1];
  assert(line.includes('"未提交","","","",""')&&!line.includes('"a"'));
  const selection=readFileSync(join(partial.out,"受限","活动选择.csv"),"utf8")
    .trim().split(/\r?\n/).filter(row=>row.includes(q.state.id));
  assert.equal(selection.length,6);
  assert.equal(selection.filter(row=>row.includes('"无有效分母"')).length,2);
  assert.equal(selection.filter(row=>row.includes('"1","可统计"')).length,4);
  const missingDecisions=readFileSync(join(partial.out,"受限","决策对照.csv"),"utf8")
    .trim().split(/\r?\n/).filter(row=>row.includes(p.state.id));
  assert.equal(missingDecisions.length,3);
  assert.equal(missingDecisions.filter(row=>row.includes('"未作此决定"')).length,1);
  const relayRows=readFileSync(join(partial.out,"受限","接力决策.csv"),"utf8")
    .trim().split(/\r?\n/).filter(row=>row.includes(q.state.id));
  assert.equal(relayRows.length,3);
  assert(relayRows[0].includes('"完成一步"') && !relayRows[0].includes(cfg.relay[0].R.result));
  assert(relayRows.slice(1).every(row=>row.includes('"未提供"')));
  const rosterRows=readFileSync(join(partial.out,"受限","排班选择.csv"),"utf8").trim().split(/\r?\n/).slice(1);
  assert.equal(rosterRows.length,60);
  assert.equal(rosterRows.filter(row=>row.endsWith('"未进入",""')).length,30);
  assert.equal(rosterRows.filter(row=>row.endsWith('"跳过","skip"')).length,1);
  assert.equal(rosterRows.filter(row=>row.endsWith('"已提交","0"')).length,5);
  const scoreRows=readFileSync(join(partial.out,"受限","排班计分.csv"),"utf8").trim().split(/\r?\n/).slice(1);
  assert.equal(scoreRows.length,12);
  assert.equal(scoreRows.filter(row=>row.includes('"已计分","0"')).length,1);
  assert.equal(scoreRows.filter(row=>row.includes('"有跳过未计分",""')).length,1);
  stats.kiosk="PASS";
}

async function cohort({session,api,keys,build,dir}) {
  const group = await Promise.all(Array.from({length:20},()=>session()));
  await Promise.all(group.map(async p=>{
    await p.prepare();
    await p.act("ready",{},true);
    await Promise.all([p.act("allocate"),p.act("allocate")]);
  }));
  const controls=group.filter(p=>p.state.arm==="SCENARIO");
  assert.equal(controls.length,10);
  const extra=await session();
  await extra.prepare();
  await extra.act("allocate",{},true);
  await extra.act("exit");
  const counts={GAME:0,SCENARIO:0};
  const byArm={GAME:new Set(),SCENARIO:new Set()};
  for (const p of group) {
    const arm=p.state.arm;
    const j=counts[arm]++;
    await p.practice();
    for(let i=0; i<3; i++) {
      const id=activity(i,(j+i)%4);
      const opts=studyEvent(i).options;
      byArm[arm].add(id);
      assert.equal(p.state.eventIndex,i);
      assert.equal(p.state.budget,1);
      assert.deepEqual(p.state.seen,[]);
      assert.deepEqual(p.state.answers,[]);
      assert(!p.state.deadline && !p.state.chosen && !p.state.open);
      await p.act("ready",{eventIndex:i});
      await p.act("open",{id},true);
      for (const o of opts) await p.act("visible",{id:o.activity_id});
      const preview=activity(i,(j+i+1)%4);
      await p.act("open",{id:preview}); await p.act("back");
      await p.act("approached",{id},arm!=="GAME");
      await p.act("open",{id});
      assert.deepEqual(p.state.visited,[preview,id]);
      await p.act("compare");
      for(const plan of ["A","B"]) await p.act("inspect_material",{id,plan});
      assert.equal(p.state.budget,1);assert(!p.state.plan&&!p.state.chosen);
      if(i>0){
        assert.equal(p.state.voyage.length,i);
        await p.act("archive",{id:p.state.voyage[0].activity_id});
      }
      await p.act("confirm",{id}); await p.act("confirm",{id});
      assert.equal(p.state.budget,0);
      await p.act("confirm",{id:preview},true);
      await p.act("inspect_material",{id,plan:"A"},true);
      await p.act("display",{},true);
      await p.act("step",{step:0,answer:"wrong"},true);
      await p.act("plan",{value:"M"},true);
      await p.act("adapt",{value:"X"},true);
      const plan=j%2?"B":"A",change=j%3?"Y":"X";
      await p.act("plan",{value:plan});
      await p.act("plan",{value:plan},true);
      await p.act("step",{step:0,answer:"wrong"},arm!=="GAME");
      assert.equal(p.state.step,0);
      assert.deepEqual(p.state.answers,[]);
      for(let step=0;step<3;step++){
        if(step===2){
          await p.act("adapt",{value:change},true);
          await p.act("feedback");
          await p.act("step",{step,answer:"x"},true);
          await p.act("adapt",{value:change});
        }
        const row=labs[id].routes[plan+change].steps[step].valid;
        const answer=arm==="GAME" && j>=4 ? row.at(-1) : row[0];
        if (arm==="SCENARIO" && row.length>1)
          await p.act("step",{step,answer:row[1]},true);
        await p.act("step",{step,answer});
        assert.equal(p.state.step,step+1);
        assert.equal(p.state.answers[step],answer);
        await p.act("step",{step,answer},true);
      }
      const key=(j+i)%2?"R":"L";
      const task=cfg.relay[i][key];
      await p.act("display");
      await p.act("helpPick",{value:key});
      await p.act("helpPick",{value:"R"},true);
      const incorrect=task.steps[0].correct==="a"?"b":"a";
      await p.act("helpStep",{step:0,answer:incorrect},arm!=="GAME");
      assert.deepEqual(p.state.helpAnswers,[]);
      for(const [step,item] of task.steps.entries()){
        await p.act("helpDisplay",{},true);
        await p.act("helpStep",{step,answer:item.correct});
        assert.equal(p.state.helpAnswers[step],item.correct);
      }
      assert(!p.state.helpDisplayed);
      await p.act("helpDisplay");
      assert(p.state.helpDisplayed);
      await p.act("helpDisplay",{},true);
      await p.act("helpStep",{step:2,answer:"a"},true);
      await p.act("finish",{eventIndex:i});
    }
    assert.equal(p.state.stage,"roster");
    assert.equal(p.state.cards.length,3);
    await p.act("ready",{},true);
    for(const group of roster.groups.keys())await p.act("rosterShown",{group});
    assert.deepEqual(p.state.rosterSeen,Array.from(roster.groups.keys()));
    const assignments=j===0?shiftValues:j===1?allSkipped:j===2?allZero:
      Array.from({length:30},(_,i)=>String((i+j)%5));
    await p.act("form",{values:assignments.with(2,"")});
    await p.act("roster",{values:assignments});
    await p.act("roster",{values:allSkipped},true);
    assert.equal(p.state.stage,"review");
    assert.deepEqual(p.state.rosterValues,assignments);
    assert.deepEqual(p.state.rosterScores,rosterScores(assignments));
    assert.equal(p.state.cards.length,3);
    assert(p.state.cards.every((card,i) =>
      card.event_id === studyEvent(i).event_id &&
      card.relay.offered && card.relay.shown && card.relay.pick===((j+i)%2?"R":"L") &&
      card.relay.answers.length===2 &&
      card.actor === (arm==="GAME"?"participant":"system") &&
      card.text.includes(arm==="GAME"?"你亲手完成":"你选择，系统演示") &&
      card.text.includes(labs[card.activity_id].routes[(j%2?"B":"A")+(j%3?"Y":"X")].reviewBenefit)));
    await p.act("ready");
    assert(p.state.cards.every(e=>!e.shown));
    await p.act("reviewVisible",{id:"wrong"},true);
    assert(!p.state.reasonCues && p.state.cards.every(e=>e.example && e.text.includes(e.example)));
    const reviewed=structuredClone(p.state.cards);
    const first=p.state.cards[0].id;
    const originalDeadline=p.state.deadline;
    await p.act("picture",{id:"missing",step:0},true);
    for (const step of [-1,3,0.1,"0"]) await p.act("picture",{id:first,step},true);
    for (const step of [0,1,2]) await p.act("picture",{id:first,step});
    assert.equal(p.state.deadline,originalDeadline);
    await p.act("reviewVisible",{id:first});
    assert(p.state.cards[0].shown&&!p.state.cards[1].shown);
    await p.act("reviewVisible",{id:first});
    for(const e of p.state.cards.slice(1))await p.act("reviewVisible",{id:e.id});
    const profile=p.state.profile;
    assert(profile.every(row=>row.offered.length===2 && row.seen.length===2));
    assert.equal(profile.flatMap(row=>row.opened).length,6);
    assert.equal(profile.flatMap(row=>row.chosen).length,3);
    for(const point of ["activity","plan","change","plan","relay"])
      await p.act("branchShown",{cardId:first,point});
    assert.deepEqual(p.state.profile,profile);
    await p.act("write");
    await p.act("branchShown",{cardId:first,point:"change"},true);
    await p.act("ready",{},true);
    const expected=[];
    for(let i=0;i<3;i++){
      const cardId=reviewed[i].id, other=reviewed[(i+1)%3].id;
      assert.equal(p.state.stage,"compare");
      assert.equal(p.state.index,i);
      assert(!p.state.presented && !p.state.form);
      assert.deepEqual(p.state.ratings,baseline);
      assert.deepEqual(p.state.insights,expected);
      await p.act("compareShown",{cardId});
      assert(p.state.presented);
      if(i===0){
        await p.act("compareShown",{cardId});
        await p.act("picture",{id:cardId,step:2});
        await p.act("form",{cardId,values:{aspect:"b"}});
        await p.refresh();
        if(j===0)await api("recover",{id:p.state.id},keys.host,true); // single-station only
        assert.deepEqual(p.state.form,{aspect:"b",link:"",next:""});
        await p.act("compare",{cardId:other,values:{}},true);
        await p.act("judge",{value:"不愿回答"},true);
        await p.act("experience",{values:Array(10).fill("1")},true);
      }
      const values=i===2?{link:"",aspect:"",next:""}:{
        link:["different","same","depends","unclear","unrelated"][j%5],
        aspect:["a","b","unsure","neither"][j%4],
        next:["yes","maybe","no"][j%3]};
      await p.act("compare",{cardId,values});
      expected.push({cardId,...values});
      if(j===0)await p.act("compare",{cardId,values:{}},true);
    }
    assert.equal(p.state.stage,"takeaway");
    await p.act("takeawayShown");await p.refresh();
    assert(p.state.presented);
    assert.deepEqual(p.state.insights,expected);
    assert.deepEqual(p.state.profile,profile);
    await p.act("takeaway");
    assert.equal(p.state.stage,"reflection");
    assert(!p.state.deadline);
    await p.act("compare",{cardId:first,values:{}},true);
    await p.act("picture",{id:first,step:0},true);
    assert(!p.state.cards && !p.state.answers && !p.state.reasonCues && !p.state.scores);
    await p.act("ready"); await p.act("draft",{text:sample}); await p.refresh();
    assert.equal(p.state.draft,sample);
    await p.act("submit",{text:sample});
    await p.act("submit",{text:"不应覆盖"});
    for(let i=0;i<3;i++){
      assert.equal(p.state.stage,"judgment");
      assert.equal(p.state.index,i);
      assert.equal(p.state.reasonCues.length,3);
      for(const k of ["id","work","example","method","facts","actor","text"])
        assert.deepEqual(p.state.card[k],reviewed[i][k]);
      await p.act("cardShown");
      await p.act("picture",{id:reviewed[(i+1)%3].id,step:0},true);
      await p.act("picture",{id:p.state.card.id,step:1});
      await p.act("judge",{value:"仍不确定",reason:"SYNTHETIC"});
    }
    await p.act("experience",{values:Array(10).fill("跳过")});
    assert.equal(p.state.stage,"debrief");
    await p.act("end");
    assert.equal(p.state.stage,"ended");
    assert(!p.state.card && !p.state.arm);
  }
  assert(byArm.GAME.size===12 && byArm.SCENARIO.size===12);
  const info=await api("overview",{},keys.host);
  assert(info.completed===20 && info.allocated===20 && info.locked===20);
  for(const token of [keys.host,keys.coordinator,group[0].token,""]) {
    await api("export",{},token,true);
    await api("texts",{},token,true);
    await api("backup",{},token,true);
  }
  const exp=await api("export",{},keys.keeper);
  const texts=await api("texts",{},keys.keeper);
  assert.equal(texts.length,20);
  assert(texts.every(t=>t.text===sample));
  await api("blind",{review:false,rows:texts},keys.keeper,true);
  const blind=await api("blind",{review:true,rows:texts},keys.keeper);
  const manifest=JSON.parse(readFileSync(join(exp.out,"manifest.json")));
  assert.equal(manifest.build,build);
  const design=manifest.reviewDesign;
  assert.equal(design.version,"P9");
  assert.equal(manifest.guidedComparison.promptVersion,"P9-guided-04");
  assert.match(manifest.guidedComparison.aspectLookup,/routeFocus.*ABXY/);
  assert.deepEqual(manifest.relay,cfg.relay);
  assert.equal(manifest.relayDesign.source,"受限/接力决策.csv");
  for(const [name,count] of [["活动选择",120],["决策对照",180],["接力决策",60]]){
    const record=manifest.files.find(f=>f.name==="受限/"+name+".csv");
    assert.equal(record.rows,count);
    assert(!existsSync(join(blind.out,record.name)));
    const lines=readFileSync(join(exp.out,record.name),"utf8").trim().split(/\r?\n/).slice(1);
    assert(lines.every(row=>row.includes('"P9-guided-04"')));
    if(name==="接力决策"){
      assert(lines.every(row=>row.includes('"已显示结果"')));
      assert.equal(lines.filter(row=>row.includes('"2","participant"')).length,30);
      assert.equal(lines.filter(row=>row.includes('"2","system"')).length,30);
      for(const pair of cfg.relay)for(const key of ["L","R"])
        assert.equal(lines.filter(row=>row.includes(pair[key].result)).length,10);
    }
    if(name==="活动选择")assert(lines.every(row=>row.includes('"2","可统计"')));
    if(name==="决策对照")assert.equal(lines.filter(row=>row.includes('"有切换信号","2"')).length,20);
  }
  assert.deepEqual(manifest.roster,roster);
  assert.equal(manifest.rosterDesign.stage,"roster");
  for(const [name,count] of [["排班选择",600],["排班计分",120]]){
    const record=manifest.files.find(f=>f.name==="受限/"+name+".csv");
    assert.equal(record.rows,count);
    assert(manifest.rosterDesign.sources.includes(record.name));
    assert(!existsSync(join(blind.out,record.name)));
    const rows=readFileSync(join(exp.out,record.name),"utf8").trim().split(/\r?\n/).slice(1);
    assert(rows.every(row=>row.startsWith('"SYNTHETIC"') && row.includes(roster.version)));
    if(name==="排班选择"){
      assert.equal(rows.filter(row=>row.endsWith('"跳过","skip"')).length,62);
      for(const [i,item] of assignedItems.entries()){
        const fragment='"'+item.id+'","'+item.code+'","'+(i+1)+'"';
        const linked=rows.filter(row=>row.includes(fragment));
        assert.equal(linked.length,20);
        const event=cfg.tasks[Math.floor(i/6)]?.event_id||"";
        assert(linked.every(row=>row.includes('"'+event+'","'+item.ref+'",')));
      }
    } else assert.equal(rows.filter(row=>row.includes('"有跳过未计分",""')).length,14);
  }
  const comparison=manifest.files.find(f=>f.name==="受限/兴趣对照.csv");
  assert.equal(manifest.guidedComparison.source,comparison.name);
  assert.equal(comparison.rows,60);
  const guidedRows=readFileSync(join(exp.out,comparison.name),"utf8").trim().split(/\r?\n/).slice(1);
  assert.equal(guidedRows.filter(row=>row.includes('"跳过","是","","",""')).length,20);
  assert.equal(guidedRows.filter(row=>row.includes('"已提交","否"')).length,40);
  assert(!existsSync(join(blind.out,comparison.name)));
  assert.equal(Object.keys(design.examples).length,12);
  assert.equal(Object.keys(design.timelineSummaries).length,12);
  assert.equal(design.judgmentOnly.reasonCues.length,3);
  const fullCards=manifest.files.find(f=>f.name.endsWith("卡片与理由.csv"));
  assert(fullCards);
  const content=readFileSync(join(exp.out,fullCards.name),"utf8");
  assert(content.includes("现实例子") && !content.includes(design.judgmentOnly.reasonCues[0]));
  for(const reader of ["甲","乙"]){
    const blindText=readFileSync(join(blind.out,reader,"盲评.csv"),"utf8");
    assert(blindText.includes("第二行,中文") && !blindText.includes("现实例子") && !blindText.includes(design.judgmentOnly.reasonCues[0]));
  }
  if (paper) {
    assert.equal(manifest.source,"SYNTHETIC");
    assert.equal(manifest.delivery,"PAPER");
    const logs=JSON.parse(readFileSync(join(exp.out,"受限","日志.json")));
    // The deliberate overflow case also completed screening, but never got a slot.
    assert.equal(logs.length,21);
    assert.equal(logs.filter(s=>s.rounds.length===3).length,20);
    assert(logs.every(s=>s.paperAcknowledged===true && Number.isFinite(Date.parse(s.acknowledgedAt))));
    const rows=readFileSync(join(exp.out,"受限","同意记录.csv"),"utf8").trim().split(/\r?\n/);
    assert.match(rows[0],/本人确认已签纸质同意书/);
    assert.equal(rows.length,22);
    assert(rows.slice(1).every(line=>line.endsWith('"true","","","","",""')));
  }
  assert.equal(manifest.files.filter(f=>f.name.endsWith(".csv")&&!f.name.startsWith("受限/")).length,16);
  for(const item of manifest.files) {
    const bytes=readFileSync(join(exp.out,item.name));
    assert.equal(createHash("sha256").update(bytes).digest("hex"),item.sha256);
  }
  const backup=await api("backup",{},keys.keeper);
  const restored=join(dir,"restored-"+randomUUID()+".sqlite");
  copyFileSync(backup.out,restored);
  const db=new DatabaseSync(restored,{readOnly:true});
  try {
    assert.equal(db.prepare("pragma integrity_check").get().integrity_check,"ok");
    const slots=db.prepare("SELECT arm, person FROM slots ORDER BY k").all();
    assert.equal(new Set(slots.map(x=>x.person)).size,20);
    for(let i=0;i<20;i+=4)
      assert.equal(slots.slice(i,i+4).filter(x=>x.arm==="GAME").length,2);
    const rows=db.prepare("SELECT data FROM sessions").all().map(r=>JSON.parse(r.data));
    for(const s of rows) {
      const audit=db.prepare("SELECT data FROM audit WHERE id=? ORDER BY seq").all(s.id);
      assert.deepEqual(audit.map(r=>JSON.parse(r.data)),s.logs);
      if(!s.arm) continue;
      if (paper) {
        assert.equal(s.paperAcknowledged,true);
        for(const k of ["credential","contact","quote","materials"]) assert(!(k in s));
      }
      const opens=s.logs.filter(e=>e.event_type==="picture_opened");
      assert.equal(opens.length,7);
      assert.equal(s.comparison.length,3);
      assert(s.takeaway.shownAt && s.takeaway.submittedAt);
      assert(Date.parse(s.takeaway.submittedAt)<=s.reflectionStart);
      assert(Date.parse(s.locked)<=Date.parse(s.experienceTime));
      const path=s.logs.filter(e=>e.event_type.startsWith("enter_")).map(e=>e.stage);
      assert.deepEqual(s.rosterScores,rosterScores(s.rosterValues));
      assert.equal(s.logs.filter(e=>e.event_type==="roster_submitted").length,1);
      assert.equal(s.logs.filter(e=>e.event_type==="roster_shown").length,roster.groups.length);
      assert(Date.parse(s.rosterSubmitted)<=s.reviewStart && !s.forms.roster);
      assert.deepEqual(path.slice(-9),["roster","review","compare","takeaway","reflection","judgment","experience","debrief","ended"]);
      const switches=s.logs.filter(e=>e.event_type==="branch_shown");
      assert.equal(switches.length,5);
      for(const e of switches){
        const src=s.logs[e.decisionSeq-1];
        assert.equal(src.event_type,({activity:"confirm",plan:"plan",change:"adapt",relay:"helpPick"})[e.point]);
        assert.equal(src.activity_id,e.activity_id);
        assert.equal(src.event_id,e.event_id);
      }
      assert.equal(s.logs.filter(e=>e.event_type==="comparison_shown").length,3);
      assert.equal(s.logs.filter(e=>e.event_type==="comparison_skipped").length,1);
      assert.equal(s.logs.filter(e=>e.event_type==="compare").length,3);
      assert.equal(s.insights.length,3);
      assert.equal(s.index,3);
      assert(s.cards.every(c=>c.reason==="SYNTHETIC"&&c.value==="仍不确定"));
      assert.deepEqual(s.experience,Array(10).fill("跳过"));
      for(const row of s.comparison)assert(row.enteredAt && row.shownAt && row.submittedAt);
      for(const e of opens){
        const src=s.logs[e.stepSeq-1];
        assert.equal(src.event_type,"step");
        assert.equal(src.activity_id,e.activity_id);
        assert.equal(src.event_id,e.event_id);
        assert.equal(s.cards.find(c=>c.id===e.detail).recap.frames[e.pictureStep-1].seq,src.seq);
      }
      assert.equal(s.taskStatus,"完成");
      assert(s.rounds.length===3 && s.rounds.every(r=>r.displayed && r.completedSteps===3));
      assert.equal(s.logs.filter(e=>e.event_type==="available").length,12);
      assert.equal(s.logs.filter(e=>e.event_type==="locked").length,1);
      for(const c of s.cards) {
        assert.equal(committed(s,c.activity_id).length,1);
        const facts=c.seq.map(seq=>s.logs[seq-1]);
        assert.deepEqual(facts.map(e=>e.event_type),["confirm","plan","step","step","feedback","adapt","step","complete","display",
          "helpPick",...(s.arm==="GAME"?["helpRetry"]:[]),"helpStep","helpStep","helpDisplay"]);
        const r=s.rounds.find(r=>r.event_id===c.event_id);
        assert.deepEqual(r.relay,c.relay);
        assert(r.relay.shown && r.relayActiveMs>=0);
        assert.deepEqual(facts.filter(e=>e.event_type==="helpStep").map(e=>e.answer),r.relay.answers);
        const follow=facts.slice(9);
        assert.equal(follow[0].executor,"participant");
        assert.equal(follow.at(-1).executor,"system");
        assert(follow.at(-1).result_displayed && follow.at(-1).outcome_id.endsWith("_relay_"+r.relay.pick));
        assert(follow.slice(0,-1).every(e=>!e.result_displayed && !e.outcome_id));
        assert(follow.every(e=>e.relayPick===r.relay.pick && e.relayMs>=0 && e.relayMs<=r.relayActiveMs));
        assert(follow.slice(1,-1).every(e=>e.executor===c.actor));
        assert(facts.every(e=>e.event_id===c.event_id&&e.activity_id===c.activity_id));
        assert(facts.filter(e=>["step","complete"].includes(e.event_type)).every(e=>e.executor===c.actor));
        assert(facts.filter(e=>["confirm","plan","adapt"].includes(e.event_type)).every(e=>e.executor==="participant"));
        assert(facts.every(e=>e.attempt_id===facts[0].attempt_id));
        assert.equal(facts[0].budget_before,1);
        assert.equal(facts[0].budget_after,0);
      }
    }
  } finally {db.close();}
  Object.assign(stats,{cohort:"PASS",build,counts,pathsPerArm:12,
    completeSessions:20,episodeCards:60,guidedRows:60,activityRows:120,decisionRows:180,relayRows:60,rosterRows:600,rosterScoreRows:120,full:exp.out,blind:blind.out});
}
function releaseRejection() {
  // Reject malformed or absent authorisations. No signed off fixture and no
  // call to the formal server. --check-release always exits before opening DB.
  const script = fileURLToPath(new URL("server.mjs", import.meta.url));
  const reject = (overrides, expected) => {
    const res = spawnSync(process.execPath,[script,"--check-release"],{
      env:{ ...process.env, S2_TEST:"0", S2_PORT:"4325",...overrides },
      windowsHide:true, encoding:"utf8", timeout:5000,
    });
    assert.equal(res.status,1);
    assert.match(res.stderr,expected);
    assert(!existsSync(join(root,"data")) && !existsSync(join(root,"deployment-lock.json")));
  };
  reject({},/4325/);
  reject({S2_RELEASE:root,S2_TEST:"1"},/禁止测试/);
  reject({S2_RELEASE:root,S2_PORT:"4324"},/4325/);
  reject({S2_RELEASE:fileURLToPath(new URL(".",import.meta.url))},/项目外/);
  reject({S2_RELEASE:root},/ENOENT/);
  writeFileSync(join(root,"release.json"),'{"source":"SYNTHETIC"}');
  reject({S2_RELEASE:root},/阶段与来源/);
  writeFileSync(join(root,"release.json"),JSON.stringify({
    source:"AUTHORIZED", study:"HCII1103", stage:"S2", teamAttestation:false,
  }));
  reject({S2_RELEASE:root},/teamAttestation/);
  writeFileSync(join(root,"release.json"),JSON.stringify({
    source:"SITE_CONFIRMED", study:"HCII1103", stage:"S2", delivery:"PAPER", cap:21,
  }));
  reject({S2_RELEASE:root},/本阶段分配上限/);
  stats.releaseRejection="PASS";
}
edgeCases();
releaseRejection();
if (!process.argv.includes("--unit")) {
  await serve(true,kiosk);
  await serve(false,cohort);
}
console.log(JSON.stringify(stats,null,2));
