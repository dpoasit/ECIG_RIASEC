// Exhaustive structural check. Counts are possible routes, not people or observations.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {cfg,activityTags,labs} from './engine.mjs';
assert.equal(cfg.source_status,'SYNTHETIC');
const forms=readFileSync(new URL('forms.js',import.meta.url),'utf8');
const start=forms.indexOf('const workParts='), end=forms.indexOf('function localParts(');
assert(start>0&&end>start);
const parts=runInNewContext(forms.slice(start,end)+'\nepisodeParts',{c:cfg});
const ids=cfg.tasks.map(t=>t.options.map(o=>o.activity_id));
const alternatives=['AX','AY','BX','BY'], all=[...'RIASEC'].sort();
const runs=ids.map((list,i)=>{
 const job=cfg.relay[i];
 // Coverage of the intended work opportunities, not a claim of construct validity.
 assert.deepEqual([...list.map(x=>activityTags[x]),job.L.code,job.R.code].sort(),all);
 const paths=[];
 for(const id of list)for(const key of alternatives)for(const pick of [null,'L','R']){
  const frames=labs[id].routes[key].steps.map(o=>({title:o.title,answer:o.valid[0]}));
  const relay={pick,offered:true,answers:pick?job[pick].steps.map(st=>st.correct):[],shown:!!pick};
  const card={title:id,event_id:cfg.tasks[i].event_id,activity_id:id,recap:{plan:key[0],change:key[1],frames},relay};
  const actual=parts(card);
  assert(actual.every(row=>all.includes(row.code)&&row.tag&&row.what));
  for(const frame of frames)assert(actual.some(row=>row.what===frame.title));
  const empty={...card,recap:{...card.recap,frames:[]},relay:{...relay,answers:[]}};
  assert.equal(parts(empty).length,0);
  paths.push({id,key,pick,codes:[...new Set(actual.map(x=>x.code))]});
 }
 return paths;
});
function counts(lists,f){
 const hist={};let total=0;
 for(const a of lists[0])for(const b of lists[1])for(const c of lists[2]){
  const n=new Set([a,b,c].flatMap(f)).size;
  hist[n]=(hist[n]||0)+1;total++;
 }
 return {total,hist};
}
const main=counts(ids,id=>activityTags[id]);
assert(main.total===64&&!Object.keys(main.hist).some(n=>n>3));
const include=(pick)=>counts(runs.map(a=>a.filter(row=>pick(row.pick))),r=>r.codes);
const cases={mainP7:main,mainOnly:include(p=>p===null),threeExtra:include(p=>!!p),any:include(()=>true)};
assert.equal(cases.any.total,110592);
assert(Object.hasOwn(cases.threeExtra.hist,6)&&Object.keys(cases.threeExtra.hist).some(n=>n<6));
console.log('SYNTHETIC structural route counts (NOT participants). hist key = distinct work categories represented by confirmed steps; P7 counts only main tags.');
console.log(JSON.stringify(cases));
