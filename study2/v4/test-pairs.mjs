// Browser regression for an already running rehearsal. No session is opened.
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {solveStation,decide} from './station-qa.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const {tasks}=JSON.parse(readFileSync(new URL('./config.json',import.meta.url),'utf8'));
import {once} from 'node:events';
import {spawn} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {mkdtempSync} from 'node:fs';
const port=14738;
const env={...process.env,LOCALAPPDATA:mkdtempSync(join(tmpdir(),'HCII-v4-pairs-')),S2_TEST:'1',S2_SINGLE:'1',S2_PORT:String(port)};
delete env.S2_RELEASE;
const child=spawn(process.execPath,[fileURLToPath(new URL('./server.mjs',import.meta.url))],{env,windowsHide:true,stdio:['ignore','pipe','inherit']});
await Promise.race([once(child.stdout,"data"),once(child,"close").then(()=>{throw Error("test server failed")})]);
const base='http://127.0.0.1:'+port+'/';
const status=async()=>await (await fetch(base+'status',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})).json();
const first=await status();
assert.equal(first.source,'SYNTHETIC');
assert.equal(first.version,4);
const browser=await chromium.launch({channel:'chrome',headless:true});
const errors=[];
async function path(route,game,variant){
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 page.setDefaultTimeout(13000);
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{
   const q=r.request();
   if(q.url().startsWith(base)&&(q.method()==='GET'||['status','config'].includes(q.url().slice(base.length))))return r.continue();
   errors.push(new URL(q.url()).pathname);return r.abort();
 });
 try{
  await page.goto(base);
  const click=t=>page.getByRole('button',{name:t,exact:true}).click();
  await click(game?'预览游戏组':'预览情境组');
  const summary=[];
  const shot=async id=>{if(process.env.QAOUT)await page.screenshot({path:join(process.env.QAOUT,id+'.jpg'),quality:85})};
  for(const [j,t] of tasks.entries()){
   const opt=t.options[route],id=opt.activity_id;
   await page.waitForSelector('#'+id);
   if(!j&&!variant)await shot(game?'game-deck':'scenario-deck');
   const title=await page.innerText('.mission-head');
   assert(title.includes(t.title)&&title.includes(t.shared_goal));
   assert.equal(await page.locator('.poi').count(),4);
   if(game){
    const arrow=route<2?'ArrowLeft':'ArrowRight';
    await page.keyboard.down(arrow);
    await page.waitForSelector('#'+id+'.near');
    await page.keyboard.up(arrow); await page.keyboard.press('e');
   }else await page.click('#'+id);
   const info=await page.innerText('.detail');
   if(!variant){
     await page.locator(".detail").evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)));
     if(game&&j===0&&route===2)await shot('inspect');
     await click('看看材料');
     const sample=page.locator('.peek-sample');
     await sample.waitFor({state:'visible'});
     assert.equal(await sample.getAttribute("inert"),"");
     await page.locator('button[data-peek=B]').click();
     assert.equal(await page.locator('.energy b').innerText(),'1');
     await click('返回详情');
   }
   assert(info.includes(opt.clue)&&info.includes(opt.goal_contribution));
   await click('确认活动');
   assert.equal(await page.locator('.energy').getAttribute('data-budget'),'0');
   assert.equal(await page.innerText('.energy'),'已选定活动');
   assert(!/演示/.test(await page.innerText('#helm')));
   assert(!/待核|保冷|探头|协商优先级/.test(await page.innerText('body')));
   const branch=['AX','BY','AY','BX'][variant];
   const before=await page.innerText('.dispatch');
   await decide(page,branch[0]);
   let feedback='';
   for(let n=0;n<3;n++){
     if(n===2){
       feedback=await page.innerText('#feedbackNote');
       if(!variant&&game&&route===1&&j===1)await shot('adjust');
       await decide(page,branch[1]);
     }
     if(!variant&&game&&n===0)await shot(id);
     await solveStation(page,id,n,game,variant%2);
   }
   const result=await page.innerText('.finishRow');
   const selected=await page.evaluate(()=>labContext().route.result);
   assert(result.includes(selected));
   summary.push({id,title,info,before,feedback,result});
   await page.click('.finishRow button');
  }
  await page.waitForSelector('.preview-end');
  assert.equal(await page.evaluate(()=>sessionStorage.getItem('v4')),null);
  return summary;
 }catch(e){console.error("FAIL",route,game,variant,(await page.innerText("body")).slice(-280));throw e}finally{await page.close()}
}
try{
 const variants=process.argv.includes('--full')?[0,1,2,3]:[0];
 for(const variant of variants){
 const runs=await Promise.allSettled([0,1,2,3].map(async route=>{
  const results=await Promise.allSettled([path(route,true,variant),path(route,false,variant)]);
  for(const r of results) if(r.status==='rejected') throw r.reason;
  const [g,s]=results.map(v=>v.value);
  assert.deepEqual(g,s);console.log('MATCH',variant,g.map(e=>e.id).join(' '));
 }));
 for(const r of runs)if(r.status==='rejected')console.error(r.reason.message.slice(0,490));
 assert(runs.every(r=>r.status==='fulfilled'));
 }
 assert.deepEqual(errors,[]);
 const last=await status();
 assert.equal(last.build,first.build);
 console.log('PASS SYNTHETIC ·',variants.length*12,'paired branches',variants.length*72,'operations, no sessions ·',last.build);
}finally{await browser.close();child.kill()}
