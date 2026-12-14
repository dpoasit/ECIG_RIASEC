import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {decide,solveStation} from './station-qa.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({channel:'chrome',headless:true});
const url=new URL('../../00_双击预览游戏_无需启动服务.html',import.meta.url).href;
const cfg=JSON.parse(readFileSync(new URL('config.json',import.meta.url),'utf8'));
async function play(game,short=false){
 const p=await browser.newPage({viewport:{width:1198,height:690}});
 p.setDefaultTimeout(6500);
 const errors=[];
 p.on("pageerror",e=>{console.log(e);errors.push(e.message)});
 p.on("request",req=>{if(!req.url().startsWith("file:"))errors.push(req.url())});
 const click=name=>p.getByRole("button",{name,exact:true}).click();
 try{
 await p.goto(url);await click(game?"预览游戏组":"预览情境组");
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
 await p.waitForSelector('.sideProfile');
 assert.deepEqual(await p.evaluate(()=>s.cards.map(k=>k.activity_id)),ids);
 assert(await p.locator('.trial-banner').isVisible());
 await p.locator('.branch-panel:visible button[data-point=relay]').click();
 assert(await p.locator('.fork-content:visible').innerText());
 await p.locator('.record:visible .rec-lens').click();await p.click('dialog .rec-close');
 await p.locator('button[onclick*="write"]').click();
 for(const id of ids){await p.click('[data-aspect=a]');await p.click('#saveCompare');}
 await p.waitForSelector('#endTakeaway');
 assert.equal(await p.locator('#takeaway .takeRow').count(),ids.length);
 if(process.env.QAOUT)await p.screenshot({path:process.env.QAOUT+'/'+(game?'GAME':'SCENARIO')+(short?'one':'three')+'.jpg',fullPage:true});
 await p.click('#endTakeaway');await p.waitForSelector('.opening');
 assert.deepEqual(errors,[]);
 console.log('PASS offline real path, no external requests',game,ids);
 }finally{await p.close()}
}
try{await Promise.all([play(true),play(false),play(true,true)])}finally{await browser.close()}
