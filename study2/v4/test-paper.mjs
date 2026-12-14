// No server or disk database. Exercise paper consent only with synthetic sessions.
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';

if (process.env.S2_RELEASE !== undefined) throw Error('SYNTHETIC only. Unset S2_RELEASE.');
process.env.S2_TEST='1';
process.env.S2_PAPER_TEST='1';
const {fresh,change,cfg,release,paperMode}=await import('./engine.mjs');
assert(!release && paperMode && cfg.source_status==='SYNTHETIC');
const db=new DatabaseSync(':memory:');
try {
  db.exec('CREATE TABLE slots(k INTEGER PRIMARY KEY, arm TEXT, person TEXT UNIQUE)');
  const assigned=()=>db.prepare('SELECT count(*) AS n FROM slots WHERE person IS NOT NULL').get().n;
  const act=(s,action,p={})=>change(s,{action,rev:s.rev,...p},db);
  const valid={eligible:'yes',prior:'no',agree:true,paperAcknowledged:true};
  const values=Array.from({length:30},(_,i)=>String(1+i%5));
  function unassigned(s){
    assert(!s.person && !s.arm && !s.allocated);
    assert.throws(()=>act(s,'baseline',{values}));
    assert.throws(()=>act(s,'allocate'));
    assert.equal(assigned(),0);
  }

  const {paperAcknowledged,...missing}=valid;
  for(const payload of [
    missing,
    ...[false,null,1,'true'].map(v=>({...valid,paperAcknowledged:v})),
    ...['quote','contact'].flatMap(k=>[true,false,null].map(v=>({...valid,[k]:v}))),
    {...valid,credential:''}, {...valid,credential:null},
    {...valid,eligible:''}, {...valid,prior:''}, {...valid,agree:'yes'},
    {agree:true,paperAcknowledged:true,prior:'no'},
    {agree:true,paperAcknowledged:true,eligible:'yes'},
    s=>({...valid,credential:s.id.slice(0,8)}),
    s=>({...missing,credential:s.id.slice(0,8),quote:false,contact:false}),
  ]){
    const s=fresh();
    const p=typeof payload==='function'?payload(s):payload;
    assert.throws(()=>act(s,'consent',p));
    assert.equal(s.stage,'consent');
    assert(!s.agree && !s.consentTime && !s.paperAcknowledged);
    unassigned(s);
  }

  for(const [p,reason] of [
    [{agree:false},'不同意'],
    [{...valid,eligible:'no'},'资格未通过'],
    [{...valid,prior:'yes'},'资格未通过'],
  ]){
    const s=fresh();
    act(s,'consent',p);
    assert.equal(s.stage,'ended');
    assert.equal(s.reason,reason);
    if(!p.agree)assert.equal(s.paperAcknowledged,undefined);
    assert.throws(()=>act(s,'consent',valid));
    unassigned(s);
  }

  const s=fresh();
  act(s,'consent',valid);
  assert.equal(s.stage,'baseline');
  assert.equal(s.paperAcknowledged,true);
  assert(s.eligible && s.agree && s.person && !s.arm);
  for(const k of ['credential','quote','contact'])assert.equal(s[k],undefined);
  assert.throws(()=>act(s,'allocate'));
  act(s,'baseline',{values});
  assert.equal(s.stage,'allocate');
  assert.equal(assigned(),0);
  act(s,'allocate');
  assert.equal(s.stage,'tutorial');
  assert.throws(()=>act(s,'roster',{values:Array(30).fill('0')}));
  const arm=s.arm;
  assert(['GAME','SCENARIO'].includes(arm));
  act(s,'allocate');
  assert.equal(s.arm,arm);
  assert.equal(assigned(),1);
  console.log('SYNTHETIC PAPER PASS · consent, eligibility, allocation');
} finally {
  db.close();
}
