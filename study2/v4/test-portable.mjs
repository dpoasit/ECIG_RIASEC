import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {decide,solveStation} from './station-qa.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
assert(!process.env.S2_RELEASE&&!process.env.S2_PREVIEW,'Offline SYNTHETIC previews only');
const url=new URL('../../00_双击预览游戏_无需启动服务.html',import.meta.url).href;
const cfg=JSON.parse(readFileSync(new URL('config.json',import.meta.url),'utf8'));
const roster=JSON.parse(readFileSync(new URL('roster.json',import.meta.url),'utf8'));
assert.equal(cfg.source_status,'SYNTHETIC');
const browser=await chromium.launch({channel:'chrome',headless:true});
const offline={offline:true,serviceWorkers:'block',viewport:{width:1198,height:690}};
async function verifyOffline(p){
 assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0);
 assert(!/undefined|NaN|\[object Object\]/.test(await p.innerText('body')));
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
}
async function chooseRoster(p,game,short,ids){
 const board=p.locator('.roster-board');
 await board.waitFor();
 assert.deepEqual(await p.evaluate(()=>s.cards.map(card=>card.activity_id)),ids);
 const values=Array(30).fill('');
 for(const [group,g] of roster.groups.entries()){
   await board.locator('[data-job="'+g.items[0].id+'"]').waitFor();
   assert.equal(await board.locator('[data-job]:visible').count(),6);
   assert.equal(await p.locator('.profileRow').count(),0);
   for(const {id,code} of g.items){
     const d='RIASEC'.indexOf(code);
     const skip=short&&(!game||(group===0&&id===g.items[0].id));
     const value=skip?'skip':String((game?d:5-d)%5);
     await board.locator('[data-job="'+id+'"] button[data-value="'+value+'"]').click();
     values[id]=value;
   }
   if(!group)await verifyOffline(p);
   await p.locator('#rosterNext').click();
 }
 const items=roster.groups.flatMap(g=>g.items);
 const totals=[...'RIASEC'].map(code=>{
   const picked=items.filter(it=>it.code===code).map(it=>values[it.id]);
   assert.equal(picked.length,5);
   return picked.includes('skip')?null:picked.reduce((sum,v)=>sum+Number(v),0);
 });
 return {values,totals};
}
async function verifyProfile(p,{values,totals}){
 const rows=p.locator('.sideProfile .profileRow');
 assert.deepEqual(await rows.evaluateAll(nodes=>nodes.map(n=>n.dataset.code)),[...'RIASEC']);
 assert.deepEqual(await p.evaluate(()=>s.rosterValues),values);
 assert.deepEqual(await p.evaluate(()=>s.rosterScores),totals);
 assert.deepEqual((await rows.locator('.selfNum').allTextContents()).map(t=>Number(t.match(/\d+/)?.[0])),await p.evaluate(()=>s.scores));
 assert.deepEqual((await rows.locator('.taskNum').allTextContents()).map(t=>t.replace(/\s/g,'')),
   totals.map(t=>t===null?'未计分':t+'/20'));
 assert.equal(await p.locator('.roster-board').count(),0);
}
async function play(game,short=false){
 const p=await browser.newPage(offline);
 p.setDefaultTimeout(6500);
 const errors=[];
 p.on("pageerror",e=>{console.log(e);errors.push(e.message)});
 p.on("request",req=>{if(req.url()!==url&&!req.url().startsWith("data:"))errors.push(req.url().slice(0,110))});
 const click=name=>p.getByRole("button",{name,exact:true}).click();
 try{
 await p.goto(url);await verifyOffline(p);
 await click(game?"预览游戏组":"预览情境组");
 const ids=[];
 for(let i=0;i<(short?1:3);i++){
  const idx=game?[1,0,2][i]:[2,3,1][i],id=cfg.tasks[i].options[idx].activity_id;
  ids.push(id);
  if(game){let arrow=idx<2?'ArrowLeft':'ArrowRight';await p.keyboard.down(arrow);await p.waitForSelector('#'+id+'.near');await p.keyboard.up(arrow);await p.keyboard.press('e')}
  else await p.click('#'+id);
  await click("确认活动");await decide(p,'A');
  for(let n=0;n<3;n++){if(n===2)await decide(p,'X');await solveStation(p,id,n,game,0);}
  await p.waitForSelector(".finishRow");
  const pick=(game?['L','R','L']:['R','L','R'])[i];
  await p.click('[data-relay='+pick+']');
  for(const item of cfg.relay[i][pick].steps){
   if(game)await p.click('[data-answer='+item.correct+']');
   await p.click('.relay-go:enabled');
  }
  if(short)await click('回看已完成的工作');
  else await p.click('.finishRow button');
 }
 const chosen=await chooseRoster(p,game,short,ids);
 await p.waitForSelector('.sideProfile');
 await verifyProfile(p,chosen);
 assert.deepEqual(await p.evaluate(()=>s.cards.map(k=>k.activity_id)),ids);
 assert(await p.evaluate(game=>s.cards.every(card=>card.actor===(game?'participant':'system')&&card.recap.plan==='A'&&card.recap.change==='X'),game));
 assert.deepEqual(await p.evaluate(()=>s.cards.map(card=>card.relay.pick)),(game?['L','R','L']:['R','L','R']).slice(0,ids.length));
 await verifyOffline(p);
 assert(await p.locator('.trial-banner').isVisible());
 for(const point of ['activity','plan','change','relay']){
   await p.locator('.branch-panel:visible button[data-point="'+point+'"]').click();
   const explanation=await p.locator('.fork-content:visible').innerText();
   assert(explanation.trim()&&!/undefined|NaN|\[object Object\]/.test(explanation));
   if(point==='relay'){
     const job=cfg.relay[0][game?'L':'R'];
     assert(explanation.includes(job.title)&&explanation.includes(job.result));
   }
   await verifyProfile(p,chosen);
 }
 await p.locator('.record:visible .rec-lens').click();await p.click('dialog .rec-close');
 await p.locator('button[onclick*="write"]').click();
 for(const id of ids){
   await p.waitForSelector('#saveCompare');
   assert.equal(await p.evaluate(()=>s.cards[s.index].activity_id),id);
   if(short)await p.click('#skipCompare');
   else {await p.click('[data-aspect=a]');await p.click('#saveCompare');}
 }
 await p.waitForSelector('#endTakeaway');
 await verifyProfile(p,chosen);
 await verifyOffline(p);
 assert.equal(await p.locator('#takeaway .takeRow').count(),ids.length);
 if(process.env.QAOUT)await p.screenshot({path:process.env.QAOUT+'/'+(game?'GAME':'SCENARIO')+(short?'one':'three')+'.jpg',fullPage:true});
 await p.click('#endTakeaway');await p.waitForSelector('.opening');
 await verifyOffline(p);
 assert.equal(await p.locator('.record,.sideProfile,.takeRow').count(),0);
 assert.deepEqual(errors,[]);
 console.log('SYNTHETIC P9 offline PASS, no external requests',game?'GAME':'SCENARIO',ids,'skipped',chosen.values.filter(v=>v==='skip').length);
 }finally{await p.close()}
}
try{await Promise.all([play(true),play(false),play(true,true),play(false,true)])}finally{await browser.close()}
