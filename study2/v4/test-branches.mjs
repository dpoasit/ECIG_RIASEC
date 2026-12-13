// Synthetic transition tests for all work paths. Includes timeouts at every point.
import assert from 'node:assert/strict';
assert(!process.env.S2_RELEASE);
const {fresh,change,view,labs,tick,cfg}=await import('./engine.mjs');
assert.equal(cfg.source_status,'SYNTHETIC');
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
   assert(p.cards[0].text.includes(route.reviewBenefit));
   assert.equal(p.cards[0].title,lab.plainTitle);
   assert.equal(p.cards[0].method,arm==='GAME'?'你亲手完成':'你选择，系统演示');
   messages.push(p.cards[0].text.replaceAll('你亲手完成','你选择，系统演示'));
   complete++;
  }
  assert.equal(messages[0],messages[1]);
 }
}
console.log("SYNTHETIC · PASS",complete,"completed transitions and",cases,"timeout snapshots in memory");
