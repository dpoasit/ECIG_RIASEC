// Windows P1–P8 paper stations only. Never copy a database, credentials or
// assignments across builds. All prior artifacts stay under their original path.
import {DatabaseSync} from 'node:sqlite';
import {existsSync, lstatSync, readFileSync, realpathSync, writeFileSync, renameSync,
  mkdtempSync, copyFileSync, constants} from 'node:fs';
import {join,dirname,resolve,isAbsolute} from 'node:path';
import {setTimeout as wait} from 'node:timers/promises';
import {isDeepStrictEqual as equal} from 'node:util';
import {paperConfig,paperDocuments,paperItemsHash,digest} from './engine.mjs';

const earlier={
  P1:'67e228d90275e98f49ff2f0d990abbf8922ad7ff9a78baa1fef2f46f12f6a86b',
  P2:'57ce3631652d6e89d7c291538eac465a42f91850bae3476e350873c61d5b8247',
  P3:'a0e3e534a1d1363b2cfff4852f6362a1fa4e78d1ea5584043107d6add47e97cf',
  P4:'caf40425f8ac7235d41cb071890b2ee0ec1ed346b671e5015a0dd00e63faa7b3',
  P5:'126f9d3df3ca1060bbf6dcdff92ad2fbd5b901807b1be2fdecbfdc6a73d51d93',
  P6:'15119cbc0ef502a489ca165c149ea260ee26c07e1639aa42cd373fb9d750ee1f',
  P7:'be3a415f5147d344a106c771c68226118d5d5bece4f3184394dfdaf5ed225b2e',
  P8:'d8451a7a23095224f13ca94c36cae2bb23df31adb1bb1bbb5b309205717e5822'
};
const same=(a,b)=>resolve(a).toLowerCase()===resolve(b).toLowerCase();
const requireOk=(v,msg)=>{if(!v)throw Error(msg)};
const invalid='旧版资料、数据库或版本记录不一致。请保留原目录，联系保管人。';
const inUse='仍有未结束的场次，请先回旧版处理。未切换数据库。';
function local(path,folder=false){
  requireOk(existsSync(path)&&same(path,realpathSync(path))&&
    (folder?lstatSync(path).isDirectory():lstatSync(path).isFile()),invalid);
  return path;
}
function readOld(dir) {
  const read=(name,expected)=>{
    const bytes=readFileSync(local(join(dir,name)));
    if(expected!==undefined)requireOk(expected===digest(bytes),invalid);
    try{return JSON.parse(bytes.toString('utf8'))}catch{throw Error(invalid)}
  };
  const pin=read('deployment-lock.json');
  requireOk(typeof pin.release==='string'&&pin.build===digest(pin.program+'\0'+pin.release),invalid);
  const r=read('release.json',pin.release);
  requireOk(r.study==='HCII1103' && r.stage==='S2' && r.source==='SITE_CONFIRMED' &&
    r.delivery==='PAPER' && r.build===pin.program && r.cap===20 &&
    r.limitType==='STAGE_ASSIGNMENTS' && r.scoring==='M30-RIASEC-0-4-HOLD' &&
    [r.siteSha256,r.configSha256,r.docsSha256].every(x=>/^[a-f0-9]{64}$/.test(x)),invalid);
  const site=read('site.json',r.siteSha256);
  const config=read('config.json',r.configSha256);
  const rev=Object.keys(earlier).find(k=>earlier[k]===pin.program);
  const expected=join(dirname(dir),'HCII1103-Study2-v4'+(rev==='P1'?'':'-'+rev));
  requireOk(rev&&same(dir,expected)&&config.config_version==='S2-A-4.2-'+rev,invalid);
  // Both P8 and P9 use the exact same paper materials. The earlier
  // versions have their own verified pair of tutorial lines.
  const latestDocs='d8b6298e334989bd2583973a7de78db27e73f68568194df8c497eef5f42e45a3';
  const legacyDocs='ccea43a97b78af657a6994e592e5c66a4b8a48b44809cf97c04b63732ba45cd9';
  requireOk(site.basis==='USER_REPORTED'&&site.writtenApprovalOrExemptionReported===true&&
    site.questionnaireAndScoringMatchReported===true&&site.paperConsentAndDebriefReported===true&&
    site.onlyStationReported===true&&site.questionnaireSha256===paperItemsHash&&
    digest(JSON.stringify(read('docs.json',r.docsSha256)))===(rev==='P8'?latestDocs:legacyDocs),invalid);
  requireOk(digest(JSON.stringify(paperDocuments()))===latestDocs,invalid);
  const now=paperConfig();
  // Only P8 contained the relay. No prior deployment included the roster.
  requireOk(!Object.hasOwn(config,'roster') && Array.isArray(now.relay) && now.relay.length===3,invalid);
  if(rev==='P8')requireOk(digest(JSON.stringify(config))===
    '81bcbcd4c7c14eb08cfddb9cc2db046119937b64b7816dad7483ea30ea0545b8' &&
    equal(config.relay,now.relay),invalid);
  else requireOk(!Object.hasOwn(config,'relay'),invalid);
  if(rev==='P7')requireOk(digest(JSON.stringify(config))===
    '062b033bacf51a344810d01af3266f229abca3394e322fd5bf2097a722389d58',invalid);
  // Prior editions moved directly to review. Validate the exact old rule before comparing the shared task data.
  for(const task of config.tasks){
    requireOk(task.finish_rule==='完成、提前结束本段或本段到时进入下一段，第三段结束后统一回看。',invalid);
    task.finish_rule='完成、提前结束本段或本段到时进入下一段，第三段结束后先分工，再统一回看。';
  }
  // P1–P4 used older clues and goals.
  for(const [i,t] of now.tasks.entries())for(const [j,o] of t.options.entries()){
    const prev=config.tasks?.[i]?.options?.[j];
    requireOk(prev?.activity_id===o.activity_id,invalid);
    if(!['P5','P6','P7','P8'].includes(rev)){prev.clue=o.clue;prev.goal_contribution=o.goal_contribution;}
  }
  requireOk(equal({...config,config_version:now.config_version,relay:now.relay},now),invalid);
  const data=local(join(dir,'data'),true);
  requireOk(lstatSync(local(join(data,'keys.json'))).size>0,invalid);
  const db=new DatabaseSync(local(join(data,'SITE_CONFIRMED-S2.sqlite')),{readOnly:true});
  try {
    const scalar=sql=>db.prepare(sql).get().v;
    requireOk(db.prepare('PRAGMA quick_check').get().quick_check==='ok'&&
      scalar('SELECT build AS v FROM deployment')===pin.build,invalid);
    requireOk(!scalar("SELECT count(*) AS v FROM sessions WHERE json_extract(data,'$.stage') IS NOT 'ended'"),inUse);
    requireOk(!db.prepare('SELECT halt FROM gate ORDER BY rowid DESC LIMIT 1').get()?.halt,
      '旧版已暂停分配，不能通过换版本重新开始。请联系协调员。');
    const counts=db.prepare('SELECT (SELECT count(*) FROM sessions) AS sessions,'+
      '(SELECT count(*) FROM slots WHERE person IS NOT NULL) AS assigned,'+
      '(SELECT count(*) FROM audit) AS events').get();
    requireOk(counts.assigned<=counts.sessions&&(!counts.events||counts.sessions),invalid);
    return {site,rev,build:pin.build,counts};
  }finally{db.close()}
}

export async function upgrade({pointer,dest,program,validate,api,stop,trialsOnly}){
  const storage=dirname(dest),next=pointer+'.P9.tmp';
  requireOk(same(dest,join(storage,'HCII1103-Study2-v4-P9')) && paperConfig().config_version==='S2-A-4.2-P9',invalid);
  requireOk(!existsSync(next)&&!['P5','P6','P7','P8'].some(rev=>existsSync(pointer+'.'+rev+'.tmp')),'发现中断的升级，请联系保管人核对。未覆盖现有文件。');
  const original=readFileSync(local(pointer),'utf8').trim();
  requireOk(isAbsolute(original)&&same(dirname(original),storage),invalid);
  const dir=local(original,true);
  requireOk(!existsSync(dest),'P9 目录已存在但未被选中。请联系保管人核对，不要删除任何目录。');
  const prior=readOld(dir);
  const backup=pointer+'.'+prior.rev+'.keep';
  requireOk(!existsSync(backup),'已存在此前的升级记录。请保留原件，联系保管人。');
  const hasRows=Object.values(prior.counts).some(Boolean);
  requireOk(!hasRows||trialsOnly===true,'旧库有 '+prior.counts.sessions+' 场记录，未切换。已有正式或不明记录时请继续使用原版本。只有负责人核实全为已结束的内部试用后，才可追加 --trials-only。');
  const live=await api(4325,'status');
  if(live){
    requireOk(live.single&&live.source==='SITE_CONFIRMED'&&live.build===prior.build,invalid);
    requireOk(!live.active,inUse);
    requireOk(live.available||hasRows&&trialsOnly,'旧版已停止分配。');
    stop();
    for(let i=0;i<30 && await api(4325,'status');i++)await wait(100);
  }
  const unchanged=async()=>{
    requireOk(!await api(4325,'status')&&!await api(4326,'status'),'原服务还在运行，请先关闭原工作台。');
    requireOk(readFileSync(local(pointer),'utf8').trim()===original&&equal(readOld(dir),prior),
      '准备期间旧库发生了变化。请先核对旧版状态。');
  };
  await unchanged();
  const tmp=mkdtempSync(join(storage,'site-prep-'));
  const write=(name,value)=>{
    const bytes=Buffer.from(JSON.stringify(value,null,2)+'\n');
    writeFileSync(join(tmp,name),bytes,{flag:'wx',mode:0o600});
    return digest(bytes);
  };
  const siteSha256=write('site.json',{...prior.site,revision:'P9',revisionAt:new Date().toISOString(),
    revisionBasis:'USER_DIRECTIVE',revisionScope:'P9 adds a separate work selection after all three events, before review. Activity comparison and personal summary stay before writing. Prior versions are kept separate.',
    previousBuild:prior.build,priorRecords:hasRows?'OPERATOR_CONFIRMED_TRIALS_ONLY':'EMPTY',
    previousCounts:prior.counts,documentsIndependentlyReviewed:false});
  const configSha256=write('config.json',paperConfig()),docsSha256=write('docs.json',paperDocuments());
  write('release.json',{study:'HCII1103',stage:'S2',source:'SITE_CONFIRMED',delivery:'PAPER',
    cap:20,limitType:'STAGE_ASSIGNMENTS',scoring:'M30-RIASEC-0-4-HOLD',build:program,
    siteSha256,configSha256,docsSha256});
  const checked=validate(tmp);
  requireOk(checked.validated && checked.program===program && checked.source==='SITE_CONFIRMED',invalid);
  await unchanged();
  requireOk(!existsSync(dest)&&!existsSync(backup),invalid);
  renameSync(tmp,dest);
  requireOk(validate(dest).build===checked.build,invalid);
  await unchanged();
  writeFileSync(next,dest,{flag:'wx',mode:0o600});
  copyFileSync(pointer,backup,constants.COPYFILE_EXCL);
  renameSync(next,pointer);
  console.log(prior.rev+' 已单独保留，原有场次不会计入 P9。P9 使用本机新密钥。');
}
