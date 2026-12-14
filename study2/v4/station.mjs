// Windows handoff for S2-A-4.2-P9. --check is safe on a development machine.
// No authority, release, role secrets or participant files come from Git.
import {execFileSync} from 'node:child_process';
import {existsSync, lstatSync, realpathSync, readFileSync, readdirSync, mkdirSync,
  mkdtempSync, writeFileSync, renameSync} from 'node:fs';
import {dirname, isAbsolute, join, relative, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs,isDeepStrictEqual as equal} from 'node:util';

const root=dirname(fileURLToPath(import.meta.url));
const program='c4f80c795d1394ebebf11f77052a7b30543d301942cdfe374cfe9febaae1f38a';
const questionnaire='08155eda0373e8fda173f6d24b64b7e25492adecd90749eda522be0dd904f620';
const verify=(ok,message)=>{if(!ok) throw Error(message)};
const env={...process.env,S2_SKIP_OPEN:'1'};
for(const k of Object.keys(env))if(/^S2_/i.test(k)&&k!=='S2_SKIP_OPEN')delete env[k];
function run(script,args=[],opts={}) {
  return execFileSync(process.execPath,[join(root,script),...args],{
    cwd:root,env,encoding:'utf8',windowsHide:true,timeout:90000,stdio:['ignore','pipe','pipe'],...opts
  }).trim();
}
function validate(folder) {
  try{
    const v=JSON.parse(run('server.mjs',['--check-release'],{env:{...env,S2_RELEASE:folder,S2_PORT:'4325'}}));
    verify(v.validated && v.program===program && v.source==='SITE_CONFIRMED','来源或版本不同');
    return v;
  }catch{throw Error('现场配置与本版不符或文件不完整。保留旧库和原始配置，请核对原实验电脑。')}
}
async function api(port,path){
  try{
    const r=await fetch('http://127.0.0.1:'+port+'/'+path,{method:'POST',body:'{}',
      headers:{'content-type':'application/json'},redirect:'error',signal:AbortSignal.timeout(3000)});
    if(r.ok)return await r.json();
  }catch(e){if(e.cause?.code==='ECONNREFUSED')return null}
  throw Error('本机端口 '+port+' 存在其他服务，请核对原窗口。');
}
function outsideProject(store) {
  const rel=relative(realpathSync(resolve(root,'../../..')),store);
  return (isAbsolute(rel)||rel.startsWith('..'+sep))&&!store.startsWith('\\\\');
}
function cleanFolder(dir){
  verify(!existsSync(dir) || (lstatSync(dir).isDirectory() &&
    realpathSync(dir).toLowerCase()===resolve(dir).toLowerCase()),'存储路径含重定向或链接，停止配置。');
}
function opts(){
  const {values:p}=parseArgs({options:{
    upgrade:{type:'boolean'},'trials-only':{type:'boolean'},check:{type:'boolean'},practice:{type:'boolean'},install:{type:'boolean'},inspect:{type:'boolean'},
    'confirmed-paper':{type:'boolean'},'only-station':{type:'boolean'},reference:{type:'string'}
  }});
  verify([p.check,p.practice,p.install,p.inspect,p.upgrade].filter(Boolean).length===1,'请选择 --check、--practice、--inspect、--upgrade 或 --install。');
  verify(!p['trials-only']||p.upgrade,'仅升级旧试用版时可使用 --trials-only。');
  if(p.upgrade){
    verify(p['only-station'] && !p.reference && !p['confirmed-paper'],
      '升级须指定 --only-station，复用本机原纸质流程。多台电脑不要同时分配本批名额。');
    p.install=true;
  }else if(p.install){
    verify(p['confirmed-paper']&&p['only-station']&&/^[A-Za-z0-9._-]{2,64}$/.test(p.reference||''),
      '未提供现场确认依据或唯一采集电脑确认。请先看 README 的换机说明。');
  } else verify(!p.reference&&!p['confirmed-paper']&&!p['only-station'],'测试或核对时不需要现场确认参数。');
  return p;
}
async function main(){
  const p=opts();
  verify(Number(process.versions.node.split('.')[0])>=24,'需要 Node.js 24 或更新版本。');
  verify(!process.env.S2_RELEASE && process.env.S2_TEST!=='1' && process.env.S2_PREVIEW!=='1',
    '请在普通终端执行，不要设置 S2_RELEASE、S2_TEST 或 S2_PREVIEW。');
  verify(run('server.mjs',['--fingerprint'])===program,'程序指纹不符。请核对 P9 版本和文件，保留仓库原换行。');
  if(p.practice){
    // Temporary, single-user rehearsal. Never touch a release, pointer or desktop shortcut.
    verify(!await api(4327,'status'),'4327 已在使用。如需新演练，请先结束原演练服务。');
    const {tmpdir}=await import('node:os');
    Object.assign(process.env,{LOCALAPPDATA:mkdtempSync(join(tmpdir(),'HCII-SYNTHETIC-paper-')),
      S2_TEST:'1',S2_PAPER_TEST:'1',S2_SINGLE:'1',S2_PORT:'4327'});
    console.log('SYNTHETIC · 只用虚构答案。服务运行期间打开 http://127.0.0.1:4327/#student ，结束此进程即停。');
    await import('./server.mjs');
    return;
  }
  const {paperConfig,paperDocuments,paperItemsHash,digest,roster}=await import('./engine.mjs');
  const docs=paperDocuments(),relay=paperConfig().relay;
  verify(roster?.groups?.flatMap(g=>g.items).length===30,'P9 工作选择内容不完整。');
  verify(digest(JSON.stringify(docs))==='d8b6298e334989bd2583973a7de78db27e73f68568194df8c497eef5f42e45a3',
    '原题本或教程与已核对的版本不一致。');
  verify(relay&&typeof relay==='object'&&Object.keys(relay).length>0,'缺少 P9 后续工作配置。');
  verify(paperConfig().config_version==='S2-A-4.2-P9' && paperItemsHash===questionnaire && docs.items.length===30 && !docs['01'] && !docs['08'],'问卷或纸质流程不符。');
  console.log('Study 2 v4.2 P9 / '+program);
  if(!p.inspect){
    run('test-paper.mjs');
    const smoke=JSON.parse(run('test-engine.mjs',['--paper']));
    verify(smoke.source==='SYNTHETIC' && smoke.build===program && smoke.kiosk==='PASS' &&
      smoke.cohort==='PASS' && smoke.completeSessions===20 && smoke.counts.GAME===10 &&
      smoke.counts.SCENARIO===10 && smoke.episodeCards===60 && smoke.guidedRows===60 &&
      smoke.rosterRows===600 && smoke.rosterScoreRows===120,'合成保存检查失败。');
    console.log('SYNTHETIC PASS · 20 场，10 + 10，60 条任务经历、600 条工作选择明细、120 条汇总和 60 条兴趣对照，导出和恢复通过。');
  }
  if(p.check) return;
  verify(process.platform==='win32' && isAbsolute(process.env.LOCALAPPDATA||''),'安装仅支持 Windows 当前账户。');
  const base=join(process.env.LOCALAPPDATA,'HCII1103','Study2');
  const pointer=join(base,'release-v4.path'),storage=join(base,'Storage');
  const dest=join(storage,'HCII1103-Study2-v4-P9');
  let switched=false,live=await api(4325,'status');
  verify(!await api(4326,'status'),'请先关闭旧设置窗口和配置服务。');
  cleanFolder(base);cleanFolder(storage);
  const old=existsSync(base)?readdirSync(base).filter(s=>/^release-.*\.path$/i.test(s)&&s!=='release-v4.path'):[];
  verify(!old.length,'已发现其他版本的正式指针，不能在这里新建一批分配。');
  verify(outsideProject(storage),'请将仓库克隆到 Documents\\HCII1103\\ECIG_RIASEC 等独立子目录。');
  if(p.upgrade){
    verify(existsSync(pointer)&&lstatSync(pointer).isFile(),'未找到旧版正式配置。请核对 Windows 账户和原目录。仅首次安装才可新建。');
    if(readFileSync(pointer,'utf8').trim().toLowerCase()!==dest.toLowerCase()){
      const {upgrade}=await import('./upgrade.mjs');
      await upgrade({pointer,dest,program,validate,api,trialsOnly:!!p['trials-only'],
        stop:()=>run('desk.mjs',['stop-study'])});
      switched=true;live=await api(4325,'status');
    }
  }
  let v;
  if(existsSync(pointer)){
    verify(lstatSync(pointer).isFile() && readFileSync(pointer,'utf8').trim().toLowerCase()===dest.toLowerCase(),
      '已有另一存储位置。未改变原指针，请使用原始部署。');
    cleanFolder(dest);
    v=validate(dest);
    verify(!live || (live.single && live.source===v.source && live.build===v.build),
      '本机已运行其他版本，未覆盖。');
    verify(!p.install||!live?.active,'当前还有未结束的场次，请先由主持人处理。');
    if(!switched)console.log('沿用原部署，保留数据库、角色密钥和分配进度。');
  }else{
    verify(p.install,'没有正式部署。未写入配置。');
    verify(!live && (!existsSync(storage)||!readdirSync(storage).length),
      '发现服务或旧文件，不能另建分配。请保留文件并核对原部署。');
    mkdirSync(storage,{recursive:true,mode:0o700});
    cleanFolder(storage);
    verify(!readdirSync(storage).length && !existsSync(pointer),'检测到另一安装，请先核对。');
    const tmp=mkdtempSync(join(storage,'site-prep-'));
    const write=(name,obj)=>{
      const bytes=Buffer.from(JSON.stringify(obj,null,2)+'\n');
      writeFileSync(join(tmp,name),bytes,{flag:'wx',mode:0o600});
      return digest(bytes);
    };
    // Only report the team's explicit statement. Never create a signature or an approval number.
    const siteSha256=write('site.json',{
      basis:'USER_REPORTED',reference:p.reference,recordedAt:new Date().toISOString(),
      writtenApprovalOrExemptionReported:p['confirmed-paper'],
      questionnaireAndScoringMatchReported:p['confirmed-paper'],
      paperConsentAndDebriefReported:p['confirmed-paper'],
      onlyStationReported:p['only-station'],documentsIndependentlyReviewed:false,
      questionnaireSha256:paperItemsHash,questionnaireSource:'M30-ZH-REVIEW-01'
    });
    const configSha256=write('config.json',paperConfig()), docsSha256=write('docs.json',docs);
    write('release.json',{study:'HCII1103',stage:'S2',source:'SITE_CONFIRMED',delivery:'PAPER',
      cap:20,limitType:'STAGE_ASSIGNMENTS',scoring:'M30-RIASEC-0-4-HOLD',build:program,
      siteSha256,configSha256,docsSha256});
    v=validate(tmp);
    verify(dirname(tmp)===storage && dirname(dest)===storage && !existsSync(dest) && !existsSync(pointer),
      '已有部署，请停止重复安装。');
    renameSync(tmp,dest);
    verify(validate(dest).build===v.build,'部署核对失败。');
    writeFileSync(pointer,dest,{flag:'wx',mode:0o600});
    console.log('已建立本机独立配置。没有导入任何历史数据。');
  }
  if(p.install){
    try{run('desk.mjs',['desktop']);run('desk.mjs',['desktop'])}
    catch{throw Error('启动失败。配置已保留，检查桌面服务和端口后重试，不要删除配置。')}
  }
  const state=await api(4325,'status'),c=state&&await api(4325,'config');
  verify(state?.single && state.source===v.source && state.build===v.build &&
    c?.source===v.source && c.build===v.build && c.delivery==='PAPER' && equal(c.relay,relay) && equal(c.roster,roster) &&
    digest(JSON.stringify(c.docs))===digest(JSON.stringify(docs)),'未连接到本机正确的现场服务。');
  verify(state.available && !state.active,'已有场次、暂停中或达到上限。未重置进度，请由主持人核对。');
  if(p.install){
    try{
      execFileSync(join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe'),
        ['-NoProfile','-NonInteractive','-ExecutionPolicy','RemoteSigned','-File',join(root,'install-shortcut.ps1'),'-NodePath',process.execPath],
        {cwd:root,windowsHide:true,stdio:['ignore','pipe','pipe'],timeout:45000});
    }catch{throw Error('本机服务已就绪。快捷方式未通过安装检查，请核对 PowerShell 和 .NET Framework 后重试。')}
    console.log('桌面快捷方式已核对。');
  }
  console.log('SITE_CONFIRMED / PAPER / 30 题 / http://127.0.0.1:4325/  已就绪，未创建场次。');
  console.log('本机数据目录 '+join(dest,'data'));
}
main().catch(e=>{
  console.error(e.code?'环境检查失败，未重置数据。请核对 Node、测试端口 14736 和本地目录。':e.message);
  process.exitCode=1;
});
