// Local, researcher-operated deployment. No file is created just by viewing the form.
// The suggested local folder still needs operator confirmation before deployment.
import { readFileSync, writeFileSync, existsSync, mkdirSync, lstatSync, realpathSync, renameSync, mkdtempSync, unlinkSync, rmdirSync } from 'node:fs';
import { dirname, resolve, join, isAbsolute,relative,sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile, execFileSync } from 'node:child_process';
import { randomBytes, createHash } from 'node:crypto';
import http from 'node:http';
import { setTimeout as delay } from 'node:timers/promises';
const root=dirname(fileURLToPath(import.meta.url)), server=join(root,'server.mjs');
const programRoot=realpathSync(resolve(root,'../../..'));
const defaultStorage=join(process.env.LOCALAPPDATA,'HCII1103','Study2','Storage');
const deploymentName='HCII1103-Study2-v4-P9';
const oldDeploymentIn=dir=>['','-P2','-P3','-P4','-P5','-P6','-P7','-P8','-P9']
  .some(suffix=>existsSync(join(dir,'HCII1103-Study2-v4'+suffix)));
const databaseSuffix=join(deploymentName,'data','AUTHORIZED-S2.sqlite');
const managed=process.argv.includes('--managed');
const pointer=join(process.env.LOCALAPPDATA,'HCII1103','Study2','release-v4.path');
const oldPointer=join(process.env.LOCALAPPDATA,'HCII1103','Study2','release-v3.path');
if(!existsSync(pointer)&&existsSync(oldPointer))throw Error("已发现 v3 正式配置。请由研究负责人核查版本与已分配人数，不能另建随机序列。");
const nonce=managed&&typeof process.send==='function'&&/^[a-f0-9]{48}$/.test(process.env.S2_SETUP_NONCE||'')
  ?process.env.S2_SETUP_NONCE:null;
delete process.env.S2_SETUP_NONCE;
const env={...process.env,S2_TEST:'0',S2_PORT:'4325'};
delete env.S2_RELEASE;delete env.S2_PREVIEW;
const run=(arg,folder)=>execFileSync(process.execPath,[server,arg],{windowsHide:true,stdio:['ignore','pipe','pipe'],encoding:'utf8',env:folder?{...env,S2_RELEASE:folder}:{...env,S2_PORT:'4324'}}).trim();
const fingerprint=run('--fingerprint');
const read=name=>JSON.parse(readFileSync(join(root,name),'utf8'));
const base=read('config.json'),draft=read('docs.json');
const sha=x=>createHash('sha256').update(x).digest('hex');
const url='http://127.0.0.1:4325/';
const token=nonce||randomBytes(24).toString('hex');
const open=(u,details={})=>{
  if(managed){
    if(process.connected && typeof process.send==='function')process.send({type:'ready',url:u,...details});
    return;
  }
  console.log('浏览器地址  '+u);
  if(process.env.S2_SKIP_OPEN!=='1')execFile('cmd.exe',['/d','/c','start','',u],{windowsHide:true},()=>{});
};
function check(ok,msg){if(!ok)throw Error(msg)}
function validate(folder){
  try{return JSON.parse(run('--check-release',folder));}
  catch(e){const err=String(e.stderr||'').match(/^Error: (.+)$/m)?.[1];throw Error(err?.startsWith('正式')?err:'材料与程序不匹配或目录不可用，请检查核准版本、存储位置和冻结文件。')}
}
async function online(){
  try{
    const r=await fetch(url+'status',{method:'POST',headers:{'content-type':'application/json'},body:'{}',redirect:'error',signal:AbortSignal.timeout(2000)});
    const v=await r.json();
    check(['AUTHORIZED','SITE_CONFIRMED'].includes(v.source)&&v.single&&v.version===4,'4325 已被其他程序占用。');
    return v;
  }catch(e){if(e.cause?.code==='ECONNREFUSED')return null;throw e}
}
async function start(folder,openPage=true){
  const validated=validate(folder);
  let v=await online();
  const reuse=!!v;
  if(!v){
    Object.assign(process.env,env,{S2_RELEASE:folder});delete process.env.S2_PREVIEW;
    await import('./server.mjs');
    for(let attempt=0;attempt<24&&!v;attempt++){await delay(120);v=await online()}
  }
  check(v?.build===validated.build,'本机服务与正式配置不匹配。');
  if(!managed)console.log('正式场次已就绪。保留启动窗口。角色密钥与数据库位于 '+join(folder,'data'));
  if(openPage||managed)open(url,{build:validated.build,reuse});
}
const fields=["研究单位","项目负责人姓名和联系方式","学生想投诉，可以联系哪个独立部门？","谁批准或豁免了研究？依据和日期是什么？","获准使用的材料版本","学生感到不适时可以找谁？","补偿金额、发放时间和中途退出的处理办法","哪些人可以查看研究数据？","数据存在哪里、保留多久、何时删除？","是否交给第三方处理或共享？怎么做？","学生最晚何时能撤回数据？","学生通过什么方式撤回数据？","最晚哪天可以联系学生约访谈？","可以用什么方式联系学生约访谈？","撤回数据的方式和截止时间","补偿办法","项目咨询","独立投诉或伦理咨询","进一步支持","向学生说明研究的工作人员代号","参加说明版本"];
const versions={protocol:"研究方案版本",instrument:"获准的中文问卷版本",score:"计分规则版本",prompt:"独立写作提示版本",freezeRef:"团队最终确定方案的记录编号或日期",allocationRef:"随机分组和停止招募规则的版本"};
const tips={
 f0:'按学校文件核对单位全名。', f1:'照同意书填写负责人姓名及学生可用的电话或邮箱。',
 f2:'照同意书填写独立于研究团队的受理部门及电话或邮箱。',
 f3:'照书面审批或豁免文件填写机构、决定及日期。有文号请一并填写。',
 f4:'照批件或附件填写获准文件的名称和版本。', f19:'查本场分工表，用说明人的工作代号，不填学生编号。',
 freezeRef:'查团队在开场前确定方案的那份记录，填它的编号或日期。',
 allocationRef:'查实验方案中规定如何随机分组、何时停止招募的文件版本。',
 cap:'按最终方案填写两组合计的分配名额。已分组后退出的人也占一个名额。',
 stop:'按方案填写停止分组的本机日期和时间。没有固定时间就留空。',
 instrument:'从获准的中文问卷封面或附件抄录版本。不要把工作稿改名使用。',
 f5:'按同意书填写支持服务名称及联系方式。', f6:'照同意书填写完整办法，包括退出后能否领取。',
 f7:'按数据管理方案列出可访问的人员或岗位。', f8:'照同意书写给学生看，不要贴个人电脑的完整路径。',
 f9:'按同意书说明是否有第三方，以及共享的内容和用途。',
 f10:'照同意书填写日期或截止事件。', f11:'照同意书填写受理人或部门及联系办法。',
 f12:'按同意书中另约访谈的期限填写。', f13:'填获准使用的联系方法，不填任何学生的联系方式。'
};
const requiredChecks={
  approvalCoversStudy2:"我已核对书面审批或正式豁免覆盖本次 Study 2，团队已授权实施。",
  instrumentApproved:"我已逐题比对获准的中文问卷，确认改译与使用许可、参加人群、电子施测、题序、计分及跳答规则均适用。",
  storageApproved:"我已核对保存位置、访问权限、保留和备份安排，学生不能查看其他人的研究记录。",
  teamAttestation:"我已核准三段任务、分支、时限、同意及结束说明、退出和分析规则，完成演练和版本冻结，同意启用本版本。"
};
// Technical labels for this build only. None identifies an approval, a validated
// translation, an authorised questionnaire, or the team's actual freeze record.
const defaults={f0:'湖南大学',protocol:'S2-A-4.2-P9',score:'M30-0-4-HOLD',prompt:'S2-W8-01',f20:'S2-Consent-4.2b'};
const sourceInstrument=base.interest_measure.instrument_version;
function storageRoot(folder){
  const requested=typeof folder==='string'?folder.trim():'';
  check(isAbsolute(requested)&&!requested.startsWith('\\\\'),'请指定本机受控文件夹的完整路径。');
  function checked(path){
    check(lstatSync(path).isDirectory(),'请使用本机目录，不能使用目录链接。');
    const dir=realpathSync(path),rel=relative(programRoot,dir);
    check(!dir.startsWith('\\\\')&&(isAbsolute(rel)||rel.startsWith('..'+sep)),'请使用研究工作区之外的本机受控文件夹。');
    return dir;
  }
  // Never create an arbitrary path from the form. Only the per-user default
  // can be created, and only after the operator has confirmed the deployment.
  if(requested===defaultStorage && !existsSync(requested)){
    let parent=dirname(requested);
    while(!existsSync(parent)&&parent!==dirname(parent))parent=dirname(parent);
    checked(parent);
    mkdirSync(requested,{recursive:true,mode:0o700});
  }
  check(existsSync(requested),'请先建好自选文件夹，或使用默认目录。');
  return checked(requested);
}
function prepare(p){
  check(p.build===fingerprint&&run('--fingerprint')===fingerprint,'程序发生变化，请关闭设置页并重开。');
  for(const k in requiredChecks)check(p[k]===true,'必须由负责人逐条核对，缺少 '+k);
  const get=k=>{const z=p[k];check(typeof z==='string'&&z.trim(),'请补全 '+(versions[k]||k));return z.trim()};
  const docs=structuredClone(draft);
  docs.items=get('items').split(/\r?\n/).map(v=>v.trim()).filter(Boolean);
  check(docs.items.length===30&&new Set(docs.items).size===30,'请核对 30 道题，每行一题，不能重复。');
  for(const key of ['01','08','02','05'])for(const i in docs[key]){
    if(p[key+'_'+i]!==undefined)docs[key][i]=get(key+'_'+i);
  }
  const materials=fields.map((_,i)=>get('f'+i));
  const v=Object.fromEntries(Object.keys(versions).map(k=>[k,get(k)]));
  check(v.instrument!==sourceInstrument&&!/(?:^|[-_. ])(?:SYN|DEMO|REVIEW)(?:$|[-_. ])/i.test(v.instrument),
    '请按获准题本填写真实的中文问卷版本。');
  docs["02"][1]="第 1 页，共 2 页　｜　"+v.instrument;
  docs["02"][8]="第 2 页，共 2 页　｜　"+v.instrument;
  const cap=Number(p.cap);
  check(Number.isSafeInteger(cap)&&cap>0,'请填写冻结的累计分配上限。');
  check(base.relay&&typeof base.relay==='object'&&Object.keys(base.relay).length>0,'缺少 P9 后续工作配置。');
  const config={source_status:'AUTHORIZED',study_id:'HCII1103',stage:'S2',config_version:v.protocol,formal_mode_enabled:true,candidate_only:false,tasks:base.tasks,relay:base.relay,timing_seconds:base.timing_demo_only_seconds,allocation:{method:'randomized_permuted_blocks',block_size:4,ratio:{GAME:1,SCENARIO:1}},interest_measure:{instrument_version:v.instrument,fixed_dimension_order:['R','I','A','S','E','C']}};
  const stop=p.stop?new Date(p.stop).toISOString():null;
  check(!stop||Date.parse(stop)>Date.now(),'分配截止时间须晚于当前时间。');
  check(!existsSync(pointer)&&!existsSync(oldPointer),'已存在正式配置。请先核对原来的场次和分配进度。');
  check(!oldDeploymentIn(defaultStorage),'发现既有实验目录，请联系保管人核对原部署。');
  const dir=storageRoot(p.folder);
  check(!oldDeploymentIn(dir),'目标目录已有实验资料，不能重新开始分配。');
  const folder=join(dir,deploymentName);
  check(!existsSync(folder)&&!existsSync(pointer),'已存在正式配置。为避免重新分配，不会覆盖旧库。');
  const pack={docs,config,materials};
  const r={study:'HCII1103',stage:'S2',source:'AUTHORIZED',...v,build:fingerprint,ethicsRef:materials[3],consent:materials[20],scoring:'M30-RIASEC-0-4-HOLD',cap,stop,snapshot:null};
  for(const k in requiredChecks) r[k]=p[k];
  const temp=mkdtempSync(join(dir,'HCII1103-核对-'));
  for(const [name,val] of Object.entries(pack)){
    const bytes=JSON.stringify(val,null,2);
    writeFileSync(join(temp,name+'.json'),bytes,{flag:'wx',mode:0o600});
    r[name+'Sha256']=sha(bytes);
  }
  writeFileSync(join(temp,'release.json'),JSON.stringify(r,null,2),{flag:'wx',mode:0o600});
  try{validate(temp)}catch(e){
    // Only delete the four newly staged files. Never touch an existing deployment.
    for(const name of ['docs','config','materials','release'])unlinkSync(join(temp,name+'.json'));
    rmdirSync(temp);throw e;
  }
  renameSync(temp,folder);
  mkdirSync(dirname(pointer),{recursive:true});
  writeFileSync(pointer,folder,{flag:'wx',mode:0o600});
  return folder;
}
const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const input=(k,l,type="text")=>{
 const help=tips[k]?'<small id="help-'+k+'">'+esc(tips[k])+'</small>':'';
 return '<div class="field"><label>'+esc(l)+'<input type="'+type+'" name="'+k+'" value="'+esc(defaults[k]||'')+'" '+(type==='datetime-local'?'':'required')+(type==='number'?' min="1" step="1"':'')+(help?' aria-describedby="help-'+k+'"':'')+'></label>'+help+'</div>';
};
function editor(){
 const d=structuredClone(draft);
 d['01'][0]='研究说明与知情同意';
 const lines=(k,ix,names)=>ix.map((i,j)=>'<label>'+names[j]+'<textarea name="'+k+'_'+i+'" rows="'+Math.max(2,Math.ceil(d[k][i].length/48))+'" required>'+esc(d[k][i])+'</textarea></label>').join('');
 const materials=(...ix)=>ix.map(i=>input('f'+i,fields[i])).join('');
 const version=k=>input(k,versions[k]);
 return `<!doctype html><html lang="zh-CN"><meta charset="UTF-8"><title>Study 2 · 首次配置</title><style>
 *{box-sizing:border-box}body{margin:30px auto 70px;max-width:960px;width:94%;color:#163840;background:#eff5f3;font:16px/1.65 "Microsoft Yahei",sans-serif}
 section,header{background:white;padding:22px 28px;border-radius:14px;margin:15px 0;border:1px solid #dbe8e5}
 header{position:sticky;top:0;background:#123f46;color:white;padding:14px 22px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;z-index:1}
 h1{margin-bottom:4px;font-size:29px}h2{font-size:20px;margin:0 0 12px;color:#12645d}p{margin:6px 0 12px}
 label{display:block;font-weight:600;font-size:15px;margin:10px 0}
 input,textarea,button{background:white;border:1px solid #adc3c2;border-radius:7px;font:inherit;font-weight:400;color:inherit;padding:9px;margin-top:4px;width:100%}
 input,textarea{scroll-margin-top:175px}textarea{resize:vertical}input[type=checkbox]{width:18px;height:18px;accent-color:#12645d;vertical-align:middle;margin-right:9px}
 .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,330px),1fr));column-gap:20px}
 .field{min-width:0;align-self:start}.field small{display:none}.field:focus-within small{display:block;margin:-4px 0 6px;font-size:14px;color:#10504c}
 input:focus,textarea:focus{outline:3px solid #127665;outline-offset:1px;background:#f2fff9}
 button{cursor:pointer;background:#12645d;color:white;font-weight:bold;padding:14px}button:disabled{opacity:.7}header button{width:auto;background:white;color:#124f4c;padding:8px 16px;margin:0}
 #result,.note{color:#774123;background:#fff5de;padding:12px;border-radius:8px}#result:empty{display:none}#result{margin-top:12px}
 details{margin:12px 0;padding:12px 16px;background:#f3f8f7;border-radius:8px}summary{cursor:pointer;color:#12645d;font-weight:600}small{color:#39646a}
 code{overflow-wrap:anywhere}#materialsPreview{white-space:pre-wrap}#count{margin-left:8px}
 </style><meta name="viewport" content="width=device-width,initial-scale=1"><style>
 [hidden]{display:none!important}
 body.atHome{max-width:none;width:100%;margin:0;min-height:100vh;background:#0b2530;color:#fff9eb}
 #home{width:min(1240px,94%);margin:auto;padding:clamp(15px,4vh,50px) 0 28px}
 #home .nav,#home .row{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
 #home .nav{font-size:15px;color:#d0eae9;margin:0 0 22px;letter-spacing:.06em}
 #home .nav b{display:flex;align-items:center;gap:12px;color:white;font-size:18px}
 #home .nav i{display:inline-block;width:12px;height:12px;border-radius:50%;background:#83dbcc;box-shadow:0 0 0 5px #153e46;margin:0 5px}
 #cover{position:relative;isolation:isolate;display:flex;align-items:center;padding:5% 6%;min-height:clamp(385px,55vh,650px);border-radius:22px;border:1px solid #39626c;overflow:hidden;background:#113744}
 #art,#art svg,#cover:after{width:100%;height:100%;position:absolute;inset:0;z-index:-1}
 #cover:after{content:'';background:linear-gradient(90deg,#091f2caa,transparent 80%)}
 #home .label{font:600 14px/1.6 Consolas,monospace;letter-spacing:.18em;color:#a3ece3}
 #home h1{font-size:clamp(48px,6.5vw,84px);line-height:1.25;margin:10px 0;font-weight:800;letter-spacing:.04em}
 #home p{color:#e7f2ed;font-size:17px;line-height:1.8;margin:14px 0 24px}
 #home button,#home a{display:inline-block;text-decoration:none;color:#e9f7f0;border:1px solid #67969e;background:#113541cf;font:600 16px/1.5 "Microsoft Yahei",sans-serif;cursor:pointer;width:auto;margin:0;border-radius:9px;padding:11px 22px}
 #home .primary{color:#102f38;background:#ffda94;border-color:#ffda94}
 #home .buttons{display:flex;flex-wrap:wrap;gap:12px}
 #home button:hover,#home a:hover{filter:brightness(1.1);border-color:#ffdc9f}
 #home .row{padding:20px 4px;border-bottom:1px solid #36535a}
 #home .row span{color:#c0d8d9;font-size:15px;display:block;margin-top:3px}
 #home .row button{padding:8px 17px;font-size:15px;background:transparent}
 #home #startupNote{color:#ffda94;margin-top:14px}
 #backHome{color:#12645d;text-decoration:underline}
 @media(max-width:700px){#cover:after{background:#061a299c} #home .nav{margin-bottom:12px} #home .nav b{font-size:16px} #home p{font-size:15px}}
 </style><body>
 <main id="home" hidden>
 <div class="nav"><b><i></i>工作活动兴趣研究</b><span>Study 2　/　v4.2</span></div>
 <div id="cover"><div id="art" aria-hidden="true"></div>
 <div><div class="label">TIDAL ARK</div><h1>潮汐方舟</h1>
 <p>这台电脑还没启用正式场次。<br>负责人只需设置一次，以后双击就能开始。</p>
 <div class="buttons"><a class="primary" href="#setup">设置正式实验</a><button type="button" data-mode="">进入演练</button></div>
 </div></div>
 <div class="row"><div><b>只玩游戏</b><span>跳过问卷，不计时，不保存。</span></div>
 <div class="buttons"><button type="button" data-mode="#scenario">预览情境组</button><button type="button" data-mode="#game">预览游戏组</button></div></div>
 <div id="startupNote" role="status">演练只用虚构资料，不会占用正式名额。</div>
 </main><div id="setupPanel" hidden><h1>Study 2　正式实验前，负责人只填一次</h1>
 <a href="#home" id="backHome">返回平台首页</a>
 <p>点「去填这一项」，看绿色框下的提示。填好后再点同一按钮。找不到原件请先问负责人，别猜填。关闭前未提交的内容不会保存。</p>
 <header><strong id="progress" role="status"></strong><button type="button" id="next">去填这一项</button></header>
 <form autocomplete="off"><section><h2>1　对照学校批件和同意书填写</h2>
 <p>这里只填研究团队的信息。湖南大学取自投稿署名，请按实际文件核对。</p>
 <div class="grid">${materials(0,1,2,3,4,19)}</div>
 </section><section><h2>2　确认招募安排和存储位置</h2>
 <div class="grid">${version('freezeRef')}${version('allocationRef')}${input('cap','这个版本两组合计最多分配多少人？','number')}${input('stop','停止分组时间（没有固定时间就留空）','datetime-local')}</div>
 <p>每 4 人随机分到两组，各 2 人。如果 20 人只是近期目标，请按方案填整个实验版本的总名额。</p>
 <label>本机存储目录<input name="folder" type="text" value="${esc(defaultStorage)}" required aria-describedby="folderNote"></label>
 <div id="folderNote"><strong>数据库位置</strong><br><code id="databasePath"></code>
 <p>已选好本机默认位置。请按研究约定保管数据，避免让学生接触其他人的记录。</p></div>
 <details><summary>程序已带入的版本号和任务规则</summary>
 <p>这些是本机程序和文案的工作版标识，不代表批件编号。请与冻结记录核对，必要时改为团队版本号。</p>
 <div class="grid">${version('protocol')}${version('score')}${version('prompt')}${materials(20)}</div>
 <p>每段最多 6 分钟，完成后可自愿再做一次后续工作。三段结束后先单独选择工作，再回看，回看最多 4 分钟。有完整经历时，先做兴趣对照、看个人总结，再独立写作 8 分钟，到时锁定已保存的文字。</p>
 ${base.tasks.map(t=>'<p>'+esc(t.title)+' · '+t.options.map(o=>esc(o.title)).join('、')+'</p>').join('')}<p>${esc(d['05'][1])}</p><small>程序 SHA-256　<code>${fingerprint}</code></small></details>
 </section><section><h2>3　逐题核对中文问卷</h2>
 <p class="note">下方 30 题是中文工作稿 ${esc(sourceInstrument)}。请和获准问卷逐题比对，确认允许改译、供本研究的学生使用和在电脑上作答。</p>
 <p>固定按 R、I、A、S、E、C 循环排列，五档依次计 0–4 分。跳答或全部选最低档会在分组前结束。获准题序、计分或缺失处理规则不同，请停止配置。</p>
 <p>${d.choices.map(esc).join('　/　')}</p>
 <label>核对题目与顺序，每行一题，不带题号<small id="count"></small>
 <textarea name="items" rows="9" wrap="off" required>${esc(d.items.join('\n'))}</textarea></label>
 <details><summary>核对题本说明和改译许可文字</summary>${lines('02',[0,2,3,5,6],['标题','说明','操作提示','许可名称','改译说明与免责声明'])}</details>
 ${input('instrument','填入获准的中文问卷版本')}
 </section><section><h2>4　照同意书填写，学生会看到这些内容</h2>
 <div class="grid">${materials(5,6,7,8,9,10,11,12,13)}</div>
 <details><summary>结束说明会自动沿用以上信息，点此查看或单独修改</summary><div class="grid">${materials(14,15,16,17,18)}</div></details>
 <details><summary>预览学生看到的同意书和结束说明</summary><p id="materialsPreview"></p></details>
 <details><summary>对照获准原文修改本机工作稿</summary>
 <p>保留原有方括号和顺序，以便带入上述字段。若使用完整的获准原文，可整份去掉方括号并填写完整内容。</p>
 ${lines('01',[0,1,3,5,7,9,10,11,12],['参加说明标题','单位与审查信息','参加内容','风险与补偿','资料保护与撤回','主同意','复联意愿','引用许可','签署提示'])}
 ${lines('08',[0,1,2],['结束说明标题','研究目的与撤回','支持与联系渠道'])}</details>
 </section><section><h2>5　负责人逐项确认</h2>
 ${Object.entries(requiredChecks).map(([k,v])=>'<label><input type="checkbox" name="'+k+'" required>'+esc(v)+'</label>').join('')}
 <p>确认后将锁定材料及程序，自动打开学生首页。下次双击桌面快捷方式就会进入正式首页，不用每人重填。</p>
 <button type="submit">核验并启动正式入口</button><div id="result" role="alert"></div></section>
 </form></div><script>
 ${readFileSync(join(root,'scene.js'),'utf8')}
 </script><script>
 const home=document.getElementById('home'), panel=document.getElementById('setupPanel');
 const choosePage=()=>{
   const atHome=location.hash==='#home';
   if(atHome&&!document.getElementById('art').firstChild)document.getElementById('art').innerHTML=arkScene(0,'cover').replace('<svg ','<svg preserveAspectRatio="xMidYMid slice" ');
   document.body.classList.toggle('atHome',atHome);home.hidden=!atHome;panel.hidden=atHome;
   document.title=atHome?'潮汐方舟 · Study 2 实验平台':'Study 2 · 首次配置';window.scrollTo(0,0);
 };
 window.addEventListener('hashchange',choosePage);choosePage();
 const demos=home.querySelectorAll('button[data-mode]');
 for(const button of demos)button.onclick=async()=>{
   demos.forEach(b=>b.disabled=true);
   const note=document.querySelector('#startupNote');note.textContent='正在打开本机演练…';
   try{
     const r=await fetch('/rehearse',{method:'POST',headers:{'x-local-key':'${token}'}});
     if(!r.ok)throw Error();
     location.replace('http://127.0.0.1:4324/'+button.dataset.mode);
   }catch{
     note.textContent='演练暂时没打开，请重新双击桌面快捷方式。';
     demos.forEach(b=>b.disabled=false);
   }
 };
 const form=document.forms[0],output=document.querySelector('#result');
 const folder=form.elements.folder;
 function showDatabase(){
   const base=folder.value.trim().replace(/[\\\\/]+$/,'');
   document.querySelector('#databasePath').textContent=base?base+${JSON.stringify(sep+databaseSuffix)}:'请填写存储目录。';
 }
 const field=i=>form.elements['f'+i];
 const autofill=(to,from)=>{const el=field(to); const set=()=>{if(!el.dataset.edited)el.value=from.map(i=>field(i).value.trim()).filter(Boolean).join('　')};
 el.addEventListener('input',()=>{el.dataset.edited='yes'});
 from.forEach(i=>field(i).addEventListener('input',set))};
 autofill(14,[11,10]);autofill(15,[6]);autofill(16,[1]);autofill(17,[2]);autofill(18,[5]);
 const required=Array.from(form.querySelectorAll('[required]'));
 const next=document.querySelector('#next'),progress=document.querySelector('#progress');
 function refresh(){
   showDatabase();
   const list=form.items.value.split(/\\r?\\n/).map(x=>x.trim()).filter(Boolean);
   const ok=list.length===30&&new Set(list).size===30;
   document.querySelector('#count').textContent=list.length+' / 30'+(ok?'':'　请检查缺项或重复');
   const blocked=/SYNTHETIC|演练|试填|虚构答案|未验证|M30-ZH-REVIEW|待审稿|[<>]/i;
   const placeholder=/待核|待定|未定|未填|请填写|待填|待确认|待批准|未批准|未知|未获批|未审批|待审|未设置|未核准|^[_?？— -]+$|^(TBD|TODO|NULL|UNKNOWN|N\\/A|NA|填写)$/i;
   const texts=[];
   for(const el of required){
     if(el.type==='checkbox')continue;
     const v=el.value.trim();
     const raw=/^(01|08|02)_/.test(el.name);
     const badVersion=/^(protocol|instrument|score|prompt|f20)$/.test(el.name)&&/(?:^|[-_. ])(?:SYN|DEMO|REVIEW)(?:$|[-_. ])/i.test(v);
     const invalid=!v||blocked.test(v)||badVersion||(!raw&&el!==folder&&placeholder.test(v));
     el.setCustomValidity(invalid?'请用核准材料补全此项。':'');
   }
   if(!ok)form.items.setCustomValidity('请核对 30 道题，每行一题，不能重复。');
   for(const [key,offset,total] of [['01',0,14],['08',14,5]]){
     let n=0;
     const lines=required.filter(el=>el.name.startsWith(key+'_'));
     for(const el of lines)texts.push(el.value.replace(/\\[[^\\]]+\\]/g,marker=>field(offset+n++)?.value.trim()||marker));
     if(n!==0&&n!==total)lines[0].setCustomValidity('这份说明应保留全部 '+total+' 个替换位置，或改为完整原文。');
   }
   document.querySelector('#materialsPreview').textContent=texts.join('\\n\\n');
   const gaps=required.filter(el=>!el.validity.valid&&(el.dataset.edited||!/^f1[4-8]$/.test(el.name)||el.value.trim()));
   const first=gaps[0];
   const checks=first?.type==='checkbox';
   progress.textContent=first?(checks?'还需负责人核对 '+gaps.length+' 项':'还剩 '+gaps.length+' 项　'+first.closest('label').firstChild.textContent.trim()):'已填齐，请核对后提交';
   next.textContent=first?(checks?'去核对':'去填这一项'):'前往确认';
   return first;
 }
 const gotoField=el=>{
   const d=el.closest('details');if(d)d.open=true;
   el.scrollIntoView({block:'center'});el.focus({preventScroll:true});
 };
 next.onclick=()=>gotoField(refresh()||form.querySelector('[type=submit]'));
 form.oninput=e=>{
   if(e.target.type!=='checkbox'){
     form.elements.teamAttestation.checked=false;
     if(e.target===folder)form.elements.storageApproved.checked=false;
     if(/^(items|instrument|02_|score)/.test(e.target.name))form.elements.instrumentApproved.checked=false;
   }
   refresh();
 };
 form.addEventListener('invalid',e=>{const d=e.target.closest('details');if(d)d.open=true},true);
 refresh();
 form.onsubmit=async e=>{
 e.preventDefault();const missing=refresh();if(missing){gotoField(missing);return}
 if(!confirm('请确认核准材料、上限和存储位置无误。是否锁定此版本并打开正式入口？'))return;
 const payload=Object.fromEntries(new FormData(form));payload.build='${fingerprint}';
 for(const el of form.querySelectorAll('input[type=checkbox]'))payload[el.name]=el.checked;
 const submit=form.querySelector('[type=submit]');submit.disabled=true;
 try{
 const r=await fetch('/prepare',{method:'POST',headers:{'x-local-key':'${token}','content-type':'application/json'},body:JSON.stringify(payload)});
 const a=await r.json();if(a.ok){form.reset();location.replace('${url}');return}
 output.textContent=a.error;
 }catch{output.textContent='请保留此页，重新双击桌面快捷方式，确认平台可用后回到这里重试。'}
 submit.disabled=false;
 };
 </script></body></html>`;
}

if(existsSync(pointer)){
 await start(readFileSync(pointer,'utf8').trim());
}else{
 const host='127.0.0.1:4326';
 let submitting=false;
 if(managed)process.once('disconnect',()=>{if(!submitting)app.close()});
 const app=http.createServer(async(req,res)=>{
   res.setHeader('Cache-Control','no-store');
   res.setHeader('Referrer-Policy','no-referrer');
   res.setHeader('Content-Security-Policy',"default-src 'none';connect-src 'self';style-src 'unsafe-inline';script-src 'unsafe-inline';base-uri 'none';frame-ancestors 'none';form-action 'none'");
   if(req.headers.host!==host){res.writeHead(403);return res.end()}
   if(req.method==='GET'&&req.url==='/'+token){res.setHeader('Content-Type','text/html;charset=utf-8');return res.end(editor())}
   if(req.method!=='POST'||!['/prepare','/rehearse'].includes(req.url)||req.headers.origin!=='http://'+host||req.headers['x-local-key']!==token||submitting){res.writeHead(403);return res.end()}
   if(req.url==='/rehearse'){
     if(existsSync(pointer)){res.writeHead(409);return res.end()}
     execFile(process.execPath,[join(root,'desk.mjs'),'demo'],{windowsHide:true,env:{...process.env,S2_SKIP_OPEN:'1'},timeout:22000},error=>{
       res.writeHead(error?503:204);res.end();
     });
     return;
   }
   res.setHeader('Content-Type','application/json;charset=utf-8');submitting=true;
   try{
     let body='';req.setEncoding('utf8');
     for await(const chunk of req){body+=chunk;check(body.length<120000,'材料过长。')}
     const p=JSON.parse(body);
     for(const i of [0,2,3,5,6])p['02_'+(i+7)]=p['02_'+i];
     check(!await online(),'已有正式服务正在运行。请由保管人核对。');
     const folder=prepare(p);
     await start(folder,false);res.end(JSON.stringify({ok:true}));app.close();
   }catch(e){submitting=false;res.end(JSON.stringify({error:e.code?'存储或服务不可用，请检查本机路径和权限。':e.message}))}
 });
 app.on('error',()=>{console.error('配置页面无法启动。请先检查是否已打开首次配置窗口。');process.exitCode=1});
 app.listen(4326,'127.0.0.1',()=>open('http://'+host+'/'+token));
}
