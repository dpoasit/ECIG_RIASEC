// Synthetic transition tests for all work paths. Includes timeouts at every point.
import assert from 'node:assert/strict';
assert(!process.env.S2_RELEASE);
const {fresh,change,view,labs,tick,cfg}=await import('./engine.mjs');
assert.equal(cfg.source_status,'SYNTHETIC');
const workByActivity=new Map(),examples=new Map();
const activityFacts=(s,card,arm,route,n)=>{
 const steps=card.seq.map(j=>s.logs[j-1]).filter(e=>e.event_type==='step');
 assert.deepEqual(card.recap.frames,steps.map(({seq,detail,answer})=>({seq,title:detail,answer})));
 assert.equal(card.recap.plan,s.rounds.at(-1).plan??null);
 assert.equal(card.recap.change,s.rounds.at(-1).change??null);
 assert.equal(card.recap.frames.length,n);
 const done=n===3,actor=arm==='GAME'?'participant':'system';
 assert.equal(card.actor,n?actor:'none');
 assert.deepEqual(steps.map(e=>e.detail),route.steps.slice(0,n).map(r=>r.title));
 assert(steps.every(e=>e.executor===actor&&e.activity_id===card.activity_id));
 const execution=card.facts.filter(([k])=>['你动手做了','你做了','系统演示了'].includes(k));
 const verb=arm==='SCENARIO'?'系统演示了':done?'你动手做了':'你做了';
 const detail=steps.map(e=>e.detail).join('、');
 assert.deepEqual(execution,n?[[verb,detail]]:[]);
 if(n)assert(card.text.includes(detail));
 if(arm==='SCENARIO')assert.doesNotMatch(card.text,/你动手做了|你完成了|你亲手|你做了/);
 if(done){
    assert(typeof card.work==='string'&&card.work.trim().length>0);
    assert.doesNotMatch(card.work,/人格|实际型|现实型|研究型|艺术型|社会型|企业型|常规型|RIASEC|职业倾向|兴趣分数/i);
    assert(card.text.includes(card.work));
    assert(card.summary && card.example && card.text.endsWith("现实例子　"+card.example));
    assert(!card.facts.flat().includes(card.example));
    assert.doesNotMatch(card.example,/人格|实际型|现实型|研究型|艺术型|社会型|企业型|常规型|RIASEC|职业倾向|兴趣分数/i);
    if(examples.has(card.activity_id))assert.equal(examples.get(card.activity_id),card.example);
    examples.set(card.activity_id,card.example);
    if(workByActivity.has(card.activity_id))assert.equal(card.work,workByActivity.get(card.activity_id));
    workByActivity.set(card.activity_id,card.work);
 }else{
    assert(!card.summary && !card.example && !card.text.includes('现实例子'));
    assert(!card.work,'未完成记录不应出现完整工作概述');
    assert(card.text.includes('活动未完成'));
 }
};
let cases=0,complete=0;
for (const [eventIndex,t] of cfg.tasks.entries())for(const o of t.options){
 const id=o.activity_id,lab=labs[id];
 for(const branch of ['AX','AY','BX','BY']){
  const [plan,adjust]=branch,route=lab.routes[branch];
  const messages=[];
  for(const arm of ['SCENARIO','GAME']){
   const p=Object.assign(fresh(),{stage:'task',arm,eventIndex});
   const act=(action,params={})=>change(p,{action,rev:p.rev,eventIndex,...params});
   act("ready");assert.equal(p.deadline-p.clock,360000);
   act('visible',{id});
   if(arm==='GAME')act('approached',{id});
   act('open',{id});
   act('inspect_material',{id,plan:'B'});
   act('compare');
   const timeout=()=>{
     const z=structuredClone(p);
     z.deadline=Date.now()-2;
     tick(z);
     assert.equal(z.cards.length,p.chosen?1:0);
     if(z.cards.length){
       const [card]=z.cards;
       activityFacts(z,card,arm,route,p.step);
       assert.equal(card.text.includes(route.reviewBenefit),!!p.displayed);
       assert.equal(card.text.includes(lab.plans[plan].reviewProblem),!!p.feedbackShown);
       if(arm==='SCENARIO')assert(!/你完成了|你亲手|你做了/.test(card.text));
       assert.equal(card.facts.some(([k])=>k==='帮上了什么忙'),!!p.displayed);
       assert.equal(card.facts.some(([k])=>k==='你接着选了'),!!p.change);
       assert(!/人格|型活动|兴趣分数|职业倾向/.test(card.text));
       if(!p.step) assert.equal(card.actor,'none');
       assert.equal(card.seq.filter(j=>p.logs[j-1].event_type==='step').length,p.step);
       assert(!card.seq.some(j=>['compare','inspect_material','visible','open'].includes(p.logs[j-1].event_type)));
     }
     if(z.stage==='task'){
        assert(!z.plan&&!z.change&&z.answers.length===0&&z.budget===1);
        assert.equal(view(z).voyage.length,p.displayed?1:0);
     }
     if(eventIndex===cfg.tasks.length-1){
       assert.equal(z.stage,'roster');
       assert(!z.clock && !z.deadline && !view(z).scores);
       assert.equal(view(z).cards.length,p.step===3?1:0);
     }
     cases++;
   };
   timeout();
   act("confirm",{id});timeout();
   act("plan",{value:plan});timeout();
   for(let step=0;step<3;step++){
     if(step===2){
        assert.throws(()=>act("adapt",{value:adjust}));
        act("feedback");timeout();act("adapt",{value:adjust});timeout();
     }
     const row=route.steps[step];
     act("step",{step,answer:arm==="GAME"?row.valid.at(-1):row.valid[0]});timeout();
   }
   act('display');timeout();act('finish');
   if(eventIndex===cfg.tasks.length-1){
     assert.equal(p.stage,'roster');
     assert.equal(view(p).cards.length,1);
     act('roster',{values:Array(30).fill('0')});
     assert.equal(p.stage,'review');
     assert.deepEqual(view(p).rosterScores,Array(6).fill(0));
   }
   assert.equal(p.cards.length,1);
   activityFacts(p,p.cards[0],arm,route,3);
   assert(p.cards[0].text.includes(route.reviewBenefit));
   assert.equal(p.cards[0].title,lab.plainTitle);
   assert.equal(p.cards[0].method,arm==='GAME'?'你亲手完成':'你选择，系统演示');
   messages.push(p.cards[0].text.replaceAll('你亲手完成','你选择，系统演示').replaceAll('你动手做了','系统演示了'));
   complete++;
  }
  assert.equal(messages[0],messages[1]);
 }
}
assert.equal(workByActivity.size,12);
assert.equal(new Set(examples.values()).size,12);
assert.equal(complete,96);assert.equal(cases,864);
console.log("SYNTHETIC · PASS",complete,"completed transitions and",cases,"timeout snapshots in memory");
