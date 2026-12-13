// Local, researcher-operated deployment. No file is created just by viewing the form.
// An approved, existing storage folder must be supplied explicitly. Data never lives in this repo.
import { readFileSync, writeFileSync, existsSync, mkdirSync, lstatSync, realpathSync, renameSync, mkdtempSync, unlinkSync, rmdirSync } from 'node:fs';
import { dirname, resolve, join, isAbsolute,relative,sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile, execFileSync } from 'node:child_process';
import { randomBytes, createHash } from 'node:crypto';
import http from 'node:http';
import { setTimeout as delay } from 'node:timers/promises';
const root=dirname(fileURLToPath(import.meta.url)), server=join(root,'server.mjs');
const programRoot=realpathSync(resolve(root,'../../..'));
const pointer=join(process.env.LOCALAPPDATA,'HCII1103','Study2','release-v4.path');
const oldPointer=join(process.env.LOCALAPPDATA,'HCII1103','Study2','release-v3.path');
if(!existsSync(pointer)&&existsSync(oldPointer))throw Error("已发现 v3 正式配置。请由研究负责人核查版本与已分配人数，不能另建随机序列。");
const env={...process.env,S2_TEST:'0',S2_PORT:'4325'};
delete env.S2_RELEASE;delete env.S2_PREVIEW;
const run=(arg,folder)=>execFileSync(process.execPath,[server,arg],{windowsHide:true,stdio:['ignore','pipe','pipe'],encoding:'utf8',env:folder?{...env,S2_RELEASE:folder}:{...env,S2_PORT:'4324'}}).trim();
const fingerprint=run('--fingerprint');
const read=name=>JSON.parse(readFileSync(join(root,name),'utf8'));
const base=read('config.json'),draft=read('docs.json');
const sha=x=>createHash('sha256').update(x).digest('hex');
const url='http://127.0.0.1:4325/';
const token=randomBytes(24).toString('hex');
const open=u=>{console.log('浏览器地址  '+u);if(process.env.S2_SKIP_OPEN!=='1')execFile('cmd.exe',['/d','/c','start','',u],{windowsHide:true},()=>{})};
function check(ok,msg){if(!ok)throw Error(msg)}
function validate(folder){
  try{return JSON.parse(run('--check-release',folder));}
  catch(e){const err=String(e.stderr||'').match(/^Error: (.+)$/m)?.[1];throw Error(err?.startsWith('正式')?err:'材料与程序不匹配或目录不可用，请检查核准版本、存储位置和冻结文件。')}
}
async function online(){
  try{
    const r=await fetch(url+'status',{method:'POST',headers:{'content-type':'application/json'},body:'{}',redirect:'error',signal:AbortSignal.timeout(2000)});
    const v=await r.json();
    check(v.source==='AUTHORIZED'&&v.single&&v.version===4,'4325 已被其他程序占用。');
    return v;
  }catch(e){if(e.cause?.code==='ECONNREFUSED')return null;throw e}
}
async function start(folder,openPage=true){
  const validated=validate(folder);
  let v=await online();
  if(!v){
    Object.assign(process.env,env,{S2_RELEASE:folder});delete process.env.S2_PREVIEW;
    await import('./server.mjs');
    for(let attempt=0;attempt<24&&!v;attempt++){await delay(120);v=await online()}
  }
  check(v?.build===validated.build,'本机服务与正式配置不匹配。');
  console.log('正式场次已就绪。保留启动窗口。角色密钥与数据库位于 '+join(folder,'data'));
  if(openPage)open(url);
}
const fields=["研究单位","负责人及联系方式","独立申诉渠道","审查机构、审批或豁免依据及日期","批准材料版本","支持渠道","补偿与退出规则","获准访问者","保存位置及期限","第三方处理与共享","撤回截止日期","撤回渠道","复联截止日","复联渠道","撤回渠道及截止规则","补偿办法","项目咨询","独立投诉或伦理咨询","进一步支持","说明人代号","说明版本"];
const versions={protocol:"研究协议版本",instrument:"获准的中文问卷版本",score:"计分规则版本",prompt:"独立写作提示版本",freezeRef:"冻结记录编号或日期",allocationRef:"分配与停样规则版本"};
const requiredChecks={approvalCoversStudy2:"已核对书面审批或正式豁免覆盖本次 Study 2，团队已授权实施。",instrumentApproved:"下列 30 题、题序、语言和电子施测均已核准。依次按 R、I、A、S、E、C 循环，原选项按 0–4 计分。缺项或全部最低分时在分配前结束。",storageApproved:"下方本机文件夹是获准且受控的加密存储。已隔离数据和学生访问权限，已核对保留与备份安排。",teamAttestation:"已核对并批准本版本 v4 的三段任务、策略和修订分支、时限、说明文本、退出处理和分析方案。已完成演练和版本冻结，允许启动正式入口。"};
function prepare(p){
  check(p.build===fingerprint&&run('--fingerprint')===fingerprint,'程序发生变化，请关闭设置页并重开。');
  for(const k in requiredChecks)check(p[k]===true,'必须由负责人逐条核对，缺少 '+k);
  const get=k=>{const z=p[k];check(typeof z==='string'&&z.trim(),'请补全 '+(versions[k]||k));return z.trim()};
  const docs=structuredClone(draft);
  docs.items=get('items').split(/\r?\n/).map(v=>v.trim()).filter(Boolean);
  check(docs.items.length===30&&new Set(docs.items).size===30,'请粘贴 30 条不重复的题目，每题一行。');
  for(const key of ['01','08','02','05'])for(const i in docs[key]){
    if(p[key+'_'+i]!==undefined)docs[key][i]=get(key+'_'+i);
  }
  const materials=fields.map((_,i)=>get('f'+i));
  const v=Object.fromEntries(Object.keys(versions).map(k=>[k,get(k)]));
  docs["02"][1]="第 1 页，共 2 页　｜　"+v.instrument;
  docs["02"][8]="第 2 页，共 2 页　｜　"+v.instrument;
  const cap=Number(p.cap);
  check(Number.isSafeInteger(cap)&&cap>0,'请填写冻结的累计分配上限。');
  check(p.folder&&isAbsolute(p.folder)&&existsSync(p.folder)&&lstatSync(p.folder).isDirectory(),'请指定已存在的本机受控文件夹。');
  const dir=realpathSync(p.folder),rel=relative(programRoot,dir);
  check(!dir.startsWith('\\\\')&&(isAbsolute(rel)||rel.startsWith('..'+sep)),'请使用研究工作区之外的本机受控文件夹。');
  const folder=join(dir,'HCII1103-Study2-v4');
  check(!existsSync(folder)&&!existsSync(pointer),'已存在正式配置。为避免重新分配，不会覆盖旧库。');
  const config={source_status:'AUTHORIZED',study_id:'HCII1103',stage:'S2',config_version:v.protocol,formal_mode_enabled:true,candidate_only:false,tasks:base.tasks,timing_seconds:base.timing_demo_only_seconds,allocation:{method:'randomized_permuted_blocks',block_size:4,ratio:{GAME:1,SCENARIO:1}},interest_measure:{instrument_version:v.instrument,fixed_dimension_order:['R','I','A','S','E','C']}};
  const stop=p.stop?new Date(p.stop).toISOString():null;
  check(!stop||Date.parse(stop)>Date.now(),'分配截止时间须晚于当前时间。');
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
const input=(k,l,type="text")=>'<label>'+esc(l)+'<input type="'+type+'" name="'+k+'" '+(type==='datetime-local'?'':'required')+(type==='number'?' min="1"':'')+'></label>';
function editor(){
 const d=structuredClone(draft);
 d['01'][0]='研究说明与知情同意';
 d['02'][1]='第 1 页，共 2 页'; d['02'][8]='第 2 页，共 2 页';
 const lines=(k,ix)=>ix.map(i=>'<label>'+k+' · 第 '+(i+1)+' 行<textarea name="'+k+'_'+i+'" rows="'+(d[k][i].length>75?5:2)+'" required>'+esc(d[k][i])+'</textarea></label>').join('');
 return `<!doctype html><html lang="zh-CN"><meta charset="UTF-8"><title>Study 2 · 首次配置</title><style>
 *{box-sizing:border-box}body{margin:30px auto;max-width:950px;width:94%;color:#143641;background:#eff5f3;font:16px/1.7 "Microsoft Yahei",sans-serif}section{background:#fff;padding:22px 30px;border-radius:12px;margin:18px 0}h2{font-size:20px;margin:0 0 12px;color:#12645d}p{margin:6px 0 12px}label{display:block;font-weight:600;font-size:15px;margin:10px 0}input,textarea,button{background:white;border:1px solid #adc3c2;border-radius:6px;font:inherit;font-weight:400;color:inherit;padding:9px;margin-top:4px;width:100%}textarea{resize:vertical}input[type=checkbox]{width:18px;height:18px;accent-color:#12645d;vertical-align:middle;margin-right:9px}.grid{display:grid;grid-template-columns:1fr 1fr;column-gap:20px}button{cursor:pointer;background:#12645d;color:white;font-weight:bold;padding:14px}#result{position:sticky;bottom:0;color:#973e2c;background:#fff3de;padding:12px}#result:empty{display:none}details,summary{cursor:pointer;color:#12645d}small{color:#39646a}
 </style><body><h1>Study 2　首次配置</h1>
 <p>仅研究负责人使用。所有内容保存在本机。按已核准版本填写，勿在此处录入学生资料。只想看游戏，请关闭此页并双击演练入口。</p>
 <form autocomplete="off"><section><h2>1　核对本机版本</h2>
 <p>两组随机分配，每四人中各两人。与旧版的场次、记录分开，不能合并。每人经历三段任务，每段最多 6 分钟，选 1 项活动并决定策略和调整。回看最多 4 分钟，独立写作 8 分钟。到时锁定已保存原文。</p>
 <details><summary>查看共用任务、问卷选项及反思提示</summary>${base.tasks.map(t=>'<p>'+esc(t.title)+' · '+t.options.map(o=>esc(o.title)).join('、')+'</p>').join('')}<p>${d.choices.map(esc).join(' / ')}</p><p>${esc(d['05'][1])}</p><small>程序 SHA-256　${fingerprint}</small></details>
 <div class="grid">${Object.entries(versions).map(([k,v])=>input(k,v)).join('')}${input('cap','本版本累计分配上限（按冻结方案填写）','number')}${input('stop','截止时间（本机时区，无日历截止可留空）','datetime-local')}</div>
 <p>若 20 人只是阶段进度，请填写整个版本的分配上限。达到上限后不补位。</p>
 ${input('folder','本机受控目录的完整路径（请先建好，程序将在其中新建 HCII1103-Study2-v4）')}</section>
 <section><h2>2　核准版工作活动问卷</h2>
 <label>按原顺序粘贴 30 个题目，每行一题，不带题号。<textarea name="items" rows="8" required></textarea></label><small id="count">已录入 0 / 30</small>
 <details><summary>核对题本说明和许可文字</summary>${lines('02',[0,2,3,5,6])}</details></section>
 <section><h2>3　参加说明与结束说明</h2><p>沿用下方结构的项目请填写说明内容，核对每段原文。方括号会按顺序替换成下列字段。若获准版本与本程序的题序、计分或任务不同，请停止配置。</p>
 <div class="grid">${fields.map((f,i)=>input('f'+i,f)).join('')}</div>
 <details><summary>对照批准稿逐项核对或调整原文，保留替换位置</summary>${lines('01',[0,1,3,5,7,9,10,11,12])}${lines('08',[0,1,2])}</details></section>
 <section><h2>4　负责人确认</h2>
 ${Object.entries(requiredChecks).map(([k,v])=>'<label><input type="checkbox" name="'+k+'" required>'+esc(v)+'</label>').join('')}
 <p>确认后材料和程序将锁定。后续双击同一入口即可打开。页面不会代替批准文件。</p>
 <button>核验并启动正式入口</button><div id="result" role="alert"></div></section>
 </form><script>
 const form=document.forms[0],output=document.querySelector('#result');
 // Reuse corresponding contact details in the debrief unless overridden.
 const autofill=(to,from)=>{const el=form.elements['f'+to]; const set=()=>{if(!el.dataset.edited)el.value=from.map(i=>form.elements['f'+i].value.trim()).filter(Boolean).join('　')};
 el.addEventListener('input',()=>{el.dataset.edited='yes'});
 from.forEach(i=>form.elements['f'+i].addEventListener('input',set))};
 autofill(14,[11,10]);autofill(15,[6]);autofill(16,[1]);autofill(17,[2]);autofill(18,[5]);autofill(20,[4]);
 form.items.oninput=()=>document.querySelector('#count').textContent='已录入 '+form.items.value.split(/\\r?\\n/).filter(x=>x.trim()).length+' / 30';
 form.addEventListener('invalid',e=>{const d=e.target.closest('details');if(d)d.open=true},true);
 form.onsubmit=async e=>{
 e.preventDefault();if(!confirm('请确认核准材料、上限和存储位置无误。是否锁定此版本并打开正式入口？'))return;
 const payload=Object.fromEntries(new FormData(form));payload.build='${fingerprint}';
 for(const el of form.querySelectorAll('input[type=checkbox]'))payload[el.name]=el.checked;
 form.querySelector('button').disabled=true;
 try{
 const r=await fetch('/prepare',{method:'POST',headers:{'x-local-key':'${token}','content-type':'application/json'},body:JSON.stringify(payload)});
 const a=await r.json();if(a.ok){form.reset();location.replace('${url}');return}
 output.textContent=a.error;
 }catch{output.textContent='请检查启动窗口，核对程序是否仍在运行。'}
 form.querySelector('button').disabled=false;
 };
 </script></body></html>`;
}
if(existsSync(pointer)){
 await start(readFileSync(pointer,'utf8').trim());
}else{
 const host='127.0.0.1:4326';
 let submitting=false;
 const app=http.createServer(async(req,res)=>{
   res.setHeader('Cache-Control','no-store');
   res.setHeader('Referrer-Policy','no-referrer');
   res.setHeader('Content-Security-Policy',"default-src 'none';connect-src 'self';style-src 'unsafe-inline';script-src 'unsafe-inline';base-uri 'none';frame-ancestors 'none';form-action 'none'");
   if(req.headers.host!==host){res.writeHead(403);return res.end()}
   if(req.method==='GET'&&req.url==='/'+token){res.setHeader('Content-Type','text/html;charset=utf-8');return res.end(editor())}
   if(req.method!=='POST'||req.url!=='/prepare'||req.headers.origin!=='http://'+host||req.headers['x-local-key']!==token||submitting){res.writeHead(403);return res.end()}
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
