// User-started local launcher. No Windows service, login task or public HTTP listener.
// The small parent process survives closing the menu. It only supervises its own child.
import {execFile, execFileSync, fork, spawn} from 'node:child_process';
import {createHash, randomBytes} from 'node:crypto';
import {existsSync, lstatSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {createConnection, createServer} from 'node:net';
import {dirname, isAbsolute, join, relative, sep} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {fileURLToPath} from 'node:url';

const self = fileURLToPath(import.meta.url), root = dirname(self);
const base = join(process.env.LOCALAPPDATA, 'HCII1103', 'Study2');
const pointer = join(base,'release-v4.path'), defaultRoot = join(base,'Storage');
const study = 'http://127.0.0.1:4325/', demo = 'http://127.0.0.1:4324/';
const config = 'http://127.0.0.1:4326/';
const noOpen = process.env.S2_SKIP_OPEN === '1';
const check = (ok, message) => {if (!ok) throw Error(message)};
const random = () => randomBytes(24).toString('hex');
const hex = v => /^[0-9a-f]{48}$/.test(v);
const digest = s => createHash('sha256').update(s).digest('hex');
function makeDir(path) {
  mkdirSync(path,{recursive:true,mode:0o700});
  check(lstatSync(path).isDirectory(), '本机文件夹不可用，请检查路径。');
}
function releaseFolder() {
  if(!existsSync(pointer)) return '';
  const path=readFileSync(pointer,'utf8').trim();
  check(isAbsolute(path) && !path.startsWith('\\\\') && existsSync(path) &&
    lstatSync(path).isDirectory() && existsSync(join(path,'release.json')),
    '原正式目录不可用。请先恢复原路径，不能新建另一批分配。');
  return path;
}
function openFolder() {
  const folder=releaseFolder();
  const path=folder ? join(folder,'data') : defaultRoot;
  if (!folder) makeDir(defaultRoot);
  check(existsSync(path) && lstatSync(path).isDirectory(),'数据目录不可用，请联系保管人。');
  console.log(folder?'正式数据目录':'已预设存储根目录。首次配置完成后才能保存正式数据。',path);
  if (!noOpen) execFile('explorer.exe',[path],{windowsHide:true},()=>{});
}
function identity(mode) {
  // The pipe name is a digest. The unguessable client credential stays in the Windows profile.
  makeDir(base);
  const file=join(base,'launcher-v4.id');
  if(!existsSync(file)){
    try { writeFileSync(file,random(),{flag:'wx',mode:0o600}) }
    catch(e){ if(e.code!=='EEXIST') throw e }
  }
  const key=readFileSync(file,'utf8').trim();
  check(hex(key),'工作台本机标识不可用。请联系管理员。');
  const pipe='\\\\.\\pipe\\HCII1103-v4-'+mode+'-'+digest(key).slice(0,30);
  return {pipe,key};
}
function build(){
  return execFileSync(process.execPath,[join(root,'server.mjs'),'--fingerprint'],{
    encoding:'utf8',windowsHide:true,stdio:['ignore','pipe','pipe'],timeout:10000
  }).trim();
}
async function status(url) {
  try {
    const r=await fetch(url+'status',{method:'POST',headers:{'content-type':'application/json'},
      body:'{}',redirect:'error',signal:AbortSignal.timeout(2500)});
    const info=await r.json();
    check(r.ok && info.single===true && info.version===4 &&
      (url===demo?info.source==='SYNTHETIC':['AUTHORIZED','SITE_CONFIRMED'].includes(info.source)) &&
      /^[a-f0-9]{64}$/.test(info.build),'本机端口或运行版本冲突。');
    return info;
  } catch(e) {
    if(e.cause?.code==='ECONNREFUSED') return null;
    throw Error('本机服务响应异常。请检查端口，保留尚未保存的页面。');
  }
}
async function verify(url,expected) {
  if(url.startsWith(config)) {
    check(hex(url.slice(config.length)), '首次配置链接已失效。');
    const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(3000)});
    check(r.ok && (await r.text()).includes('Study 2 · 首次配置'),'配置页未就绪。请重新打开工作台。');
    return {};
  }
  const state=await status(url);
  check(state && state.build===expected,'服务或程序版本发生变化，请保留原页面，重新打开工作台。');
  return state;
}

// One worker per Windows user and mode. A new click reuses the server, never starts a session.
async function worker(mode) {
  const {pipe,key}=identity(mode);
  const isDemo=mode==='demo', program=build(), nonce=random();
  const url=isDemo?demo:study;
  let child=null,ready='',expected='',stopping=false,starting=false,foreign=false;
  let pinned=isDemo?'':releaseFolder(), failures=[], problem='', timer;
  const errMsg='启动失败。请检查本机端口、程序版本和已有的数据目录。';
  function fail(text) {
    problem=text; ready=''; starting=false;
    timer=setTimeout(()=>process.exit(1),12000);
  }
  async function start() {
    if(stopping || child || starting) return;
    starting=true;
    try {
      check(program===build(),'程序已更改，请核对版本后重开。');
      if(!isDemo) {
        const existing=releaseFolder();
        check(!pinned || pinned===existing,'原正式目录已改变，已停止自动重启。');
        if(existing) pinned=existing;
        if(!pinned) check(!await status(study),'4325 已有服务，请核对原正式配置。');
      }
      const env={...process.env,S2_SKIP_OPEN:'1',S2_SETUP_NONCE:nonce};
      for(const k of ['S2_TEST','S2_SINGLE','S2_RELEASE','S2_PREVIEW','S2_PORT'])delete env[k];
      const proc=fork(join(root,isDemo?'launch.mjs':'setup.mjs'),['--managed'],
        {cwd:root,env,windowsHide:true,stdio:['ignore','ignore','pipe','ipc'],execArgv:[]});
      child=proc;
      let errors='', announced=false;
      proc.stderr.on('data',b=>{errors=(errors+b.toString()).slice(-3000)});
      proc.on('error',()=>{errors=errMsg});
      proc.on('message',msg=>{
        if(stopping || child!==proc || msg?.type!=='ready')return;
        try {
          const setup=!isDemo && msg.url===config+nonce;
          check(setup || msg.url===url,errMsg);
          if(!isDemo && !setup) {
            const path=releaseFolder();
            check(path && (!pinned||path===pinned),'请核对正式配置路径。');
            pinned=path;
          }
          check(setup ? !pinned : true,errMsg);
          expected=setup?'':isDemo?program:msg.build;
          check(setup || /^[a-f0-9]{64}$/.test(expected),errMsg);
          ready=msg.url; announced=true; starting=false; foreign=!!msg.reuse;
        } catch { fail(errMsg); }
      });
      proc.once('close',code=>{
        if(child!==proc)return;
        child=null;starting=false;
        if(stopping || problem)return;
        if(announced && foreign && code===0)return; // The existing service is owned by another window.
        ready='';
        if(!announced) {
          const msg=errors.match(/(?:启动失败。 |^Error: )([^\r\n]{1,175})/m)?.[1];
          return fail(msg && !/[a-f0-9]{32}/.test(msg)?msg:errMsg);
        }
        retry();
      });
    }catch(e){fail(e.code?errMsg:e.message)}
  }
  function retry(){
    failures=failures.filter(t=>Date.now()-t<60000);
    if(failures.length>=3)return fail('服务多次意外停止。请先检查存储空间和程序，再重开工作台。');
    failures.push(Date.now());timer=setTimeout(start,500*failures.length);
  }
  async function handle(q){
    check(q.key===key,'本机工作台验证失败。');
    if(q.stop){
      check(!starting,'平台正在启动，请稍后再试。');
      if (!problem && (!ready || ready===url)) {
        const state=await status(url);
        check(!state?.active,'还有未结束的场次。请先完成或由主持人处理，再关闭。');
      }
      if(!isDemo && ready?.startsWith(config)) check(!releaseFolder(),'配置正在提交，请稍后再试。');
      stopping=true;clearTimeout(timer);
      if(child && !foreign)child.kill();
      return {stopped:true,foreign};
    }
    check(q.program===program,'运行中的平台版本不同。请先结束原场次并在原工作台关闭服务。');
    if(problem)throw Error(problem);
    check(!stopping,'服务正在关闭，请稍后重开。');
    if(!ready)return {waiting:true};
    if(!isDemo && pinned)check(releaseFolder()===pinned,'请先恢复原正式目录。');
    const link=ready;
    const info=await verify(link,expected);
    if(!ready || link!==ready)return {waiting:true};
    return {url:link,active:!!info.active};
  }
  const ipc=createServer(socket=>{
    let text='';
    socket.on('error',()=>{});
    socket.setTimeout(7000,()=>socket.destroy());
    socket.on('data',async b=>{
      text+=b.toString();
      if(text.length>1024)return socket.destroy();
      if(!text.includes('\n'))return;
      socket.pause();
      try{
        const out=await handle(JSON.parse(text));
        socket.end(JSON.stringify(out)+'\n',()=>{if(out.stopped)process.exit(0)});
      }catch(e){
        socket.end(JSON.stringify({error:e.message})+'\n',()=>{if(problem)process.exit(1)});
      }
    });
  });
  ipc.on('error',()=>process.exit(1)); // A simultaneous click may have won the race.
  ipc.listen(pipe,()=>{start()});
  setInterval(async()=>{
    if(!foreign || child || starting || stopping || problem)return;
    try{
      const found=await status(url);
      if(!found && !stopping && !child && !starting && foreign){foreign=false;ready='';retry()}
    }catch{/* Never terminate or replace an unrecognised service. */}
  },3000).unref();
}
function ask(id,request){
  return new Promise((resolve,reject)=>{
    const socket=createConnection(id.pipe);
    socket.setTimeout(6500,()=>socket.destroy(Error('等待本机响应超时，请保留原页面。')));
    let text='';
    socket.setEncoding('utf8');
    socket.once('connect',()=>socket.write(JSON.stringify({key:id.key,...request})+'\n'));
    socket.on('data',s=>{text+=s});
    socket.on('error',e=>['ENOENT','ECONNREFUSED'].includes(e.code)?resolve(null):reject(Error('本机工作台暂时无法连接，请重新打开。')));
    socket.once('end',()=>{
      try{resolve(JSON.parse(text))}catch{reject(Error('本机工作台未响应，请重开。'))}
    });
  });
}
async function launch(mode,stop=false) {
  const id=identity(mode),request=stop?{stop:true}:{program:build()};
  let started=false;
  for(let i=0;i<125;i++){
    const answer=await ask(id,request);
    if(answer?.error)throw Error(answer.error);
    if(stop)return answer;
    if(answer?.url)return answer;
    if(!answer && !started){
      const proc=spawn(process.execPath,[self,'--worker',mode],{
        cwd:root,windowsHide:true,detached:true,stdio:'ignore'
      });
      proc.once('error',()=>{});proc.unref();started=true;
    }
    await delay(120);
  }
  throw Error('未能启动工作台。请核对 Node.js 24 和本机目录权限。');
}
async function main(cmd,mode) {
  if(cmd==='--worker' && ['study','demo'].includes(mode))return worker(mode);
  if(cmd==='folder')return openFolder();

  if(cmd==='stop'||cmd==='stop-study'){
    for(const type of (cmd==='stop-study'?['study']:['study','demo'])){
      try {
        const result=await launch(type,true);
        console.log(type==='study'?'正式与配置':'演练',result?.foreign?'由旧窗口启动，请在原窗口关闭。':result?'已关闭。':'未由工作台启动。');
      }catch(e){console.error(e.message);process.exitCode=1}
    }
    return;
  }
  check(['study','host','keeper','demo','desktop'].includes(cmd),'请从工作台选择入口。');
  const student=cmd==='desktop';
  const rehearsal=cmd==='demo'||(student&&!releaseFolder());
  if(student&&rehearsal){
    check(!existsSync(join(base,'release-v3.path')) &&
      !existsSync(join(defaultRoot,'HCII1103-Study2-v4')) && !existsSync(join(defaultRoot,'HCII1103-Study2-v4-P2')) && !existsSync(join(defaultRoot,'HCII1103-Study2-v4-P3')) && !existsSync(join(defaultRoot,'HCII1103-Study2-v4-P4')) && !existsSync(join(defaultRoot,'HCII1103-Study2-v4-P5')) && !await status(study),
      '检测到既有正式目录或服务。请让负责人核对当前版本及保存位置。');
  }
  const result=await launch(rehearsal?'demo':'study');
  const setup=result.url.startsWith(config)&&hex(result.url.slice(config.length));
  check(rehearsal?result.url===demo:result.url===study||(!student&&setup),'入口与本机配置不符，请联系负责人。');
  if(student&&rehearsal)check(!existsSync(pointer),'正式设置刚刚完成，请重新打开。');
  const target=student?(rehearsal?demo+'#student':study):setup?result.url:result.url+(['host','keeper'].includes(cmd)?cmd:'');
  if(setup)console.log('首次配置仅供负责人使用，不要把此页交给学生。');
  else console.log('服务已就绪。',target);
  if(result.active && (student||['study','demo'].includes(cmd)))console.log('有未结束的场次。请回到原页面，误关时联系主持人接回。');
  if(!noOpen)execFile('cmd.exe',['/d','/c','start','',target],{windowsHide:true},e=>{
    if(e){process.exitCode=1;console.error('浏览器没有打开，请检查默认浏览器后重试。')}
  });
}

try {await main(process.argv[2],process.argv[3])}
catch(e){console.error(e.code?'请检查本机存储路径、Node.js 版本和访问权限。':e.message);process.exitCode=1}
