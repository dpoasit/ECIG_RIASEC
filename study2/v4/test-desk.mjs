// Exercise only a disposable synthetic installation, with no participant data or real ports.
import {mkdtempSync,copyFileSync,readFileSync,writeFileSync,mkdirSync,readdirSync,existsSync} from 'node:fs';
import {createServer} from 'node:net';
import {join,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';
import {execFile} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import {once} from 'node:events';
import assert from 'node:assert/strict';

const run=promisify(execFile);
const root=dirname(fileURLToPath(import.meta.url));
const temp=mkdtempSync(join(tmpdir(),'HCII-SYNTHETIC-desk-'));
const copy=join(temp,'repo parent','中文 测试','study2','v4');
const local=join(temp,'local');
const env={...process.env, LOCALAPPDATA:local,S2_SKIP_OPEN:'1'};
for(const k of ['S2_RELEASE','S2_PORT','S2_TEST','S2_PREVIEW','S2_SETUP_NONCE'])delete env[k];
const slots={};
const sockets=[];
for (const port of [4324,4325,4326]) {
  const sock=createServer();sock.listen(0,'127.0.0.1');await once(sock,'listening');
  slots[port]=sock.address().port;sockets.push(sock);
}
const base='http://127.0.0.1:'+slots[4324]+'/';
mkdirSync(copy,{recursive:true});mkdirSync(join(copy,'../../public'),{recursive:true});
for(const name of ['robot.svg','world.svg'])copyFileSync(join(root,'../../public',name),join(copy,'../../public',name));
const sources=['desk.mjs','launch.mjs','setup.mjs','server.mjs','engine.mjs','export.mjs','index.html','forms.js','scene.js','stations.js','play.js','config.json','docs.json','roster.json','settings.json','style.css','ark.css','stations.css',...['tech','social','craft'].flatMap(s=>['.js','.css','.json'].map(e=>s+e))];
for(const name of sources){
  let src=readFileSync(join(root,name),'utf8');
  if(name.endsWith('.mjs'))src=src.replace(/\b432[456]\b/g,n=>String(slots[n]));
  if(name==='launch.mjs'||name==='setup.mjs'){
    // This instrumentation lives only in the temporary copy. The child exits itself.
    src="import * as fsDesk from 'node:fs';import * as cryptoDesk from 'node:crypto';\n"+
      "const marker="+JSON.stringify(join(temp,name))+";\n"+
      "fsDesk.appendFileSync(marker+'.seen',cryptoDesk.createHash('sha256').update(process.env.S2_SETUP_NONCE||'').digest('hex')+'\\n');\n"+
      "setInterval(()=>{if(fsDesk.existsSync(marker+'.drop')){fsDesk.unlinkSync(marker+'.drop');process.exit(77)}},90).unref();\n"+src;
  }
  writeFileSync(join(copy,name),src);
}
for(const name of readdirSync(join(root,'headers'),{recursive:true}).filter(s=>s.endsWith('.csv'))){
  const csv=readFileSync(join(root,'headers',name),'utf8');
  assert.equal(csv.trim().split('\n').length,1);
  const to=join(copy,'headers',name);mkdirSync(dirname(to),{recursive:true});writeFileSync(to,csv);
}
for(const sock of sockets)sock.close();
const cli=async cmd=>(await run(process.execPath,[join(copy,'desk.mjs'),cmd],{env,windowsHide:true,timeout:25000})).stdout;
const seen=name=>readFileSync(join(temp,name+'.mjs.seen'),'utf8').trim().split('\n');
const drop=name=>writeFileSync(join(temp,name+'.mjs.drop'),'SYNTHETIC');
async function eventually(fn){
  for(let i=0;i<110;i++) {if(await fn())return;await delay(125)}
  throw Error('SYNTHETIC service did not recover');
}
const post=async(path,data={},auth='')=>{
  const res=await fetch(base+path,{method:'POST',headers:{authorization:auth,'content-type':'application/json'},body:JSON.stringify(data)});
  assert.equal(res.status,200);return res.json()
};
let session;
try{
  await cli('folder');
  assert(existsSync(join(local,'HCII1103','Study2','Storage')));
  const launches=await Promise.all([cli('desktop'),cli('desktop')]);
  for(const out of launches){
    assert(out.includes(base+'#student'));assert.doesNotMatch(out,/设置|首次配置|[0-9a-f]{48}/);
  }
  assert(!existsSync(join(temp,'setup.mjs.seen')));
  assert.equal((await post('status')).active,false);
  const first=await Promise.all([cli('keeper'),cli('host'),cli('study')]);
  for(const s of first){assert.match(s,/首次配置/);assert.doesNotMatch(s,/[0-9a-f]{48}/)}
  assert.equal(seen('setup').length,1);
  drop('setup');
  await eventually(()=>seen('setup').length===2);
  assert.equal(seen('setup')[0],seen('setup')[1]);
  await cli('keeper');
  assert(!existsSync(join(local,'HCII1103','Study2','release-v4.path')));
  assert.deepEqual(readdirSync(join(local,'HCII1103','Study2','Storage')),[]);
  console.log('PASS SYNTHETIC: setup reuse, same private URL after crash, no release created');
  await Promise.all([cli('demo'),cli('demo')]);
  assert.equal(seen('launch').length,1);
  const before=await post('status');
  assert.equal(before.source,'SYNTHETIC');assert.equal(before.active,false);
  const settings=await post('config');
  assert.deepEqual(settings.roster,JSON.parse(readFileSync(join(copy,'roster.json'),'utf8').replace(/^\uFEFF/,'')));
  assert.deepEqual(settings.relay,JSON.parse(readFileSync(join(copy,'config.json'),'utf8')).relay);
  session=await post('new',{build:before.build});
  assert.equal((await post('status')).active,true);
  await assert.rejects(cli('stop'),e=>e.stderr.includes('未结束'));
  drop('launch');
  await eventually(()=>seen('launch').length===2);
  await cli('demo');
  const saved=await post('state',{},session.token);
  assert.equal(saved.id,session.id);assert.equal(saved.rev,session.rev);
  assert.equal((await post('status')).build,before.build);
  console.log('PASS SYNTHETIC: launcher returned, duplicate click reused, active stop rejected, same session after crash');
  await post('in',{action:'exit',rev:saved.rev},session.token);
  session=null;
  assert.equal((await post('status')).active,false);
  await cli('stop');
  await eventually(async()=>{try{await post('status');return false}catch{return true}});
  await cli('demo');assert.equal((await post('status')).active,false);
  console.log('PASS SYNTHETIC: intentional stop, cold restart, no accidental session');
}finally{
  if(session)try{await post('in',{action:'exit',rev:session.rev},session.token)}catch{}
  await cli('stop').catch(()=>{});
}
