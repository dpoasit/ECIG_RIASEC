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
const legacy='67e228d90275e98f49ff2f0d990abbf8922ad7ff9a78baa1fef2f46f12f6a86b';
function fixture(type){
  const base=mkdtempSync(join(tmp,'中文 站点-')),storage=join(base,'Storage');
  const original=join(storage,'HCII1103-Study2-v4'),data=join(original,'data');
  const pointer=join(base,'release-v4.path'),dest=original+'-P5';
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
  config.config_version='S2-A-4.2-P1';config.tasks[0].options[0].clue='SYNTHETIC';
  if(type==='protocol')config.timing_seconds.review+=30;
  const configSha256=write('config.json',config),docsSha256=write('docs.json',paperDocuments());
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
  let live=type==='stopped'?null:{build,single:true,source:'SITE_CONFIRMED',active:type==='busy',available:true};
  if(type==='foreign')live.build='unknown';
  const api=async port=>port===4325?live:null;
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
for(const type of ['empty','stopped','trials','prior','active','halt','busy','foreign','protocol','tamper','collision','mismatch','race']){
  const {args,original,dbFile,oldHash}=fixture(type);
  if(['empty','stopped','trials'].includes(type)){
    await upgrade(args);
    assert.equal(readFileSync(args.pointer,'utf8'),args.dest);
    assert.equal(readFileSync(args.pointer+'.P1.keep','utf8'),original);
    const site=JSON.parse(readFileSync(join(args.dest,'site.json')));
    assert.equal(site.previousCounts.assigned,type==='trials'?1:0);
    assert.equal(site.reference,'SYNTHETIC-TEST-ONLY');
    assert(!existsSync(join(args.dest,'data')));
    assert.equal(validate(args.dest).program,program);
  }else{
    await assert.rejects(upgrade(args));
    assert.equal(readFileSync(args.pointer,'utf8'),original);
    assert(!existsSync(args.pointer+'.P1.keep'));
    if(type!=='collision')assert(!existsSync(args.dest));
  }
  if(type!=='race')assert.equal(digest(readFileSync(dbFile)),oldHash);
}
console.log('PASS SYNTHETIC · 13 upgrade cases, original stores retained, no launcher or session');
