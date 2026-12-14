// All fixtures are isolated and SYNTHETIC. No actual launcher, ports, users
// or station paths are used. Only --check-release runs on the generated files.
import {mkdtempSync, mkdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {paperItemsHash,paperDocuments,paperConfig,digest,cfg} from './engine.mjs';
import {upgrade} from './upgrade.mjs';
assert(!process.env.S2_RELEASE && cfg.source_status==='SYNTHETIC');
const tmp=mkdtempSync(join(tmpdir(),'HCII-SYNTHETIC-upgrade-'));
const server=fileURLToPath(new URL('./server.mjs',import.meta.url));
const run=(arg,folder)=>execFileSync(process.execPath,[server,arg],{encoding:'utf8',windowsHide:true,
  env:{...process.env,LOCALAPPDATA:tmp,...(folder?{S2_RELEASE:folder,S2_PORT:'4325'}:{})}}).trim();
const program=run('--fingerprint');
const validate=dir=>JSON.parse(run('--check-release',dir));
const legacyBuilds={
  P1:'67e228d90275e98f49ff2f0d990abbf8922ad7ff9a78baa1fef2f46f12f6a86b',
  P2:'57ce3631652d6e89d7c291538eac465a42f91850bae3476e350873c61d5b8247',
  P3:'a0e3e534a1d1363b2cfff4852f6362a1fa4e78d1ea5584043107d6add47e97cf',
  P4:'caf40425f8ac7235d41cb071890b2ee0ec1ed346b671e5015a0dd00e63faa7b3',
  P5:'126f9d3df3ca1060bbf6dcdff92ad2fbd5b901807b1be2fdecbfdc6a73d51d93',
  P6:'15119cbc0ef502a489ca165c149ea260ee26c07e1639aa42cd373fb9d750ee1f',
  P7:'be3a415f5147d344a106c771c68226118d5d5bece4f3184394dfdaf5ed225b2e'
};
assert.equal(paperConfig().config_version,'S2-A-4.2-P8');
assert.equal(cfg.config_version,'S2-SYN-v4.2-P8');
assert.deepEqual(cfg.workflow.slice(-8),['TASK','04_REVIEW','04_COMPARE','04_TAKEAWAY','05_REFLECTION',
  '06_EPISODE_JUDGMENT','07_EXPERIENCE','08_DEBRIEF']);
const legacyTutorial='每段最多 6 分钟，有 4 件事可选。可以反复查看，确认后只能做这一件。提前结束或到时会进入下一段，最后统一回看。';
const p8Tutorial='每段最多 6 分钟。先从 4 项工作里选 1 项，可以反复查看。做完还可以帮同伴，时间照常走。提前结束或到时会进入下一段，最后统一回看。';
const legacyDocs=paperDocuments();
for(const k of ['03S','03G']){
  assert.equal(legacyDocs[k][2],p8Tutorial);
  legacyDocs[k][2]=legacyTutorial;
}
// Exact P7 digest after undoing those two lines verifies every other field.
assert.equal(digest(JSON.stringify(legacyDocs)),'ccea43a97b78af657a6994e592e5c66a4b8a48b44809cf97c04b63732ba45cd9');
function fixture(type,rev){
  const legacy=legacyBuilds[rev];
  const base=mkdtempSync(join(tmp,'中文 站点-')),storage=join(base,'Storage');
  const v4=join(storage,'HCII1103-Study2-v4');
  const original=v4+(rev==='P1'?'':'-'+rev),data=join(original,'data');
  const pointer=join(base,'release-v4.path'),dest=v4+'-P8';
  mkdirSync(data,{recursive:true});
  writeFileSync(pointer,original);
  const write=(name,obj)=>{
    const buf=Buffer.from(JSON.stringify(obj));
    writeFileSync(join(original,name),buf);
    return digest(buf);
  };
  const siteSha256=write('site.json',{basis:'USER_REPORTED',reference:'SYNTHETIC-TEST-ONLY',
    recordedAt:new Date(0).toISOString(),writtenApprovalOrExemptionReported:true,
    questionnaireAndScoringMatchReported:true,paperConsentAndDebriefReported:true,
    onlyStationReported:true,questionnaireSha256:paperItemsHash});
  const config=structuredClone(paperConfig());
  assert(config.relay&&Object.keys(config.relay).length>0);
  if(type!=='mislabelledRelay')delete config.relay;
  config.config_version='S2-A-4.2-'+rev;
  if(rev==='P7'&&type==='empty'){
    // Reconstructed prior release must match the actual archived P7 configuration.
    assert.equal(digest(JSON.stringify(config)),'062b033bacf51a344810d01af3266f229abca3394e322fd5bf2097a722389d58');
  }
  if(!['P5','P6','P7'].includes(rev)||type==='clue')config.tasks[0].options[0].clue='SYNTHETIC';
  if(type==='wrongVersion')config.config_version='S2-A-4.2-P4';
  if(type==='protocol')config.timing_seconds.review+=30;
  const docs=type==='newPackInOld'?paperDocuments():structuredClone(legacyDocs);
  if(type==='wrongTutorial')docs['03G'][2]=p8Tutorial;
  if(type==='wrongQuestion')docs.items[1]='SYNTHETIC';
  if(type==='wrongEvaluation')docs['07'][0]='SYNTHETIC';
  const configSha256=write('config.json',config),docsSha256=write('docs.json',docs);
  const release=write('release.json',{study:'HCII1103',stage:'S2',source:'SITE_CONFIRMED',delivery:'PAPER',
    cap:20,limitType:'STAGE_ASSIGNMENTS',scoring:'M30-RIASEC-0-4-HOLD',build:legacy,siteSha256,configSha256,docsSha256});
  const build=digest(legacy+'\0'+release);
  write('deployment-lock.json',{program:legacy,build,release});
  if(type==='tamper')write('site.json',{reference:'SYNTHETIC'});
  write('data/keys.json',{test:'SYNTHETIC'});
  const dbFile=join(data,'SITE_CONFIRMED-S2.sqlite');
  const db=new DatabaseSync(dbFile);
  db.exec('CREATE TABLE deployment(build TEXT); CREATE TABLE sessions(data TEXT); CREATE TABLE audit(id TEXT); CREATE TABLE slots(person TEXT); CREATE TABLE gate(halt INTEGER)');
  db.prepare('INSERT INTO deployment VALUES(?)').run(type==='mismatch'?'unknown':build);
  if(type==='halt')db.exec('INSERT INTO gate VALUES(1)');
  if(['active','trials','prior'].includes(type)){
    db.prepare('INSERT INTO sessions VALUES(?)').run(JSON.stringify({stage:type==='active'?'task':'ended'}));
    db.exec("INSERT INTO slots VALUES('SYNTHETIC'); INSERT INTO audit VALUES('SYNTHETIC')");
  }
  db.close();
  if(type==='collision')mkdirSync(dest);
  if(type==='pending')writeFileSync(pointer+'.P8.tmp','SYNTHETIC');
  if(type.startsWith('pendingP'))writeFileSync(pointer+'.'+type.slice(7)+'.tmp','SYNTHETIC');
  if(type==='backup')writeFileSync(pointer+'.'+rev+'.keep','SYNTHETIC');
  let live=type==='stopped'?null:{build,single:true,source:'SITE_CONFIRMED',active:type==='busy',available:true};
  if(type==='foreign')live.build='unknown';
  const api=async port=>port===4325?live:(type==='otherPort'?{}:null);
  function stop(){
    if(type!=='running')live=null;
    if(type==='race'){
      const d=new DatabaseSync(dbFile);
      d.prepare('INSERT INTO sessions VALUES(?)').run('{"stage":"ended"}');
      d.close();
    }
  }
  return {args:{pointer,dest,program,validate,api,stop,trialsOnly:['trials','active','halt'].includes(type)},
    original,dbFile,oldHash:digest(readFileSync(dbFile))};
}
const scenarios=['empty','stopped','trials','prior','active','halt','busy','foreign',
  'newPackInOld','wrongTutorial','wrongQuestion','wrongEvaluation',
  'protocol','mislabelledRelay','tamper','collision','mismatch','race','pending','pendingP5','pendingP6','pendingP7','backup','otherPort','clue','wrongVersion'];
const cases=[...['P5','P6','P7'].flatMap(v=>scenarios.map(t=>[v,t])),...['P1','P2','P3','P4'].flatMap(v=>['empty','prior'].map(t=>[v,t]))];
for(const [rev,type] of cases){
  const {args,original,dbFile,oldHash}=fixture(type,rev);
  const backup=args.pointer+'.'+rev+'.keep';
  if(['empty','stopped','trials'].includes(type)){
    await upgrade(args);
    assert.equal(readFileSync(args.pointer,'utf8'),args.dest);
    assert.equal(readFileSync(backup,'utf8'),original);
    const updated=JSON.parse(readFileSync(join(args.dest,'config.json')));
    assert.equal(updated.config_version,'S2-A-4.2-P8');
    assert.deepEqual(updated.relay,cfg.relay);
    assert.deepEqual(JSON.parse(readFileSync(join(original,'docs.json'))),legacyDocs);
    assert.deepEqual(JSON.parse(readFileSync(join(args.dest,'docs.json'))),paperDocuments());
    assert(!Object.hasOwn(JSON.parse(readFileSync(join(original,'config.json'))),'relay'));
    const site=JSON.parse(readFileSync(join(args.dest,'site.json')));
    assert.equal(site.previousCounts.assigned,type==='trials'?1:0);
    assert.equal(site.reference,'SYNTHETIC-TEST-ONLY');
    assert.equal(site.revision,'P8');
    assert.match(site.revisionScope,/one optional follow-up per completed event/);
    assert.match(site.revisionScope,/before writing/);
    assert.equal(site.priorRecords,type==='trials'?'OPERATOR_CONFIRMED_TRIALS_ONLY':'EMPTY');
    assert.equal(site.documentsIndependentlyReviewed,false);
    assert(!existsSync(join(args.dest,'data')));
    assert.equal(validate(args.dest).program,program);
  }else{
    await assert.rejects(upgrade(args));
    assert.equal(readFileSync(args.pointer,'utf8'),original);
    if(type==='backup')assert.equal(readFileSync(backup,'utf8'),'SYNTHETIC');
    else assert(!existsSync(backup));
    if(type==='pending')assert.equal(readFileSync(args.pointer+'.P8.tmp','utf8'),'SYNTHETIC');
    if(type.startsWith('pendingP'))assert.equal(readFileSync(args.pointer+'.'+type.slice(7)+'.tmp','utf8'),'SYNTHETIC');
    if(type!=='collision')assert(!existsSync(args.dest));
  }
  if(type!=='race')assert.equal(digest(readFileSync(dbFile)),oldHash);
}
console.log('PASS SYNTHETIC · '+cases.length+' P1–P7 upgrade cases, original stores retained, no launcher or session');
