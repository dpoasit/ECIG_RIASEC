// Local-only test. No study database, no imported materials, no saved identities.
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {mkdtempSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {solveStation,decide} from './station-qa.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const ids=JSON.parse(readFileSync(new URL('config.json',import.meta.url))).tasks.map(t=>t.options.map(o=>o.activity_id));
const tmp=mkdtempSync(join(tmpdir(),'HCII-v4-UI-'));
const port=14734;
const env={...process.env,LOCALAPPDATA:tmp,S2_PORT:String(port),S2_TEST:'1',S2_SINGLE:'0'};
delete env.S2_RELEASE;
const child=spawn(process.execPath,[fileURLToPath(new URL('./server.mjs',import.meta.url))],{env,windowsHide:true,stdio:['ignore','pipe','inherit']});
let browser;
const errors=[];
try{
 const {dir,build}=JSON.parse((await Promise.race([once(child.stdout,"data"),once(child,"close").then(()=>{throw Error("test server failed")})]))[0].toString());
 assert(dir.startsWith(tmp)&&dir.includes('SYNTHETIC'));
 const base='http://127.0.0.1:'+port+'/';
 console.log('TEST',tmp,build);
 browser=await chromium.launch({headless:true,channel:'chrome'});
 let arms={GAME:0,SCENARIO:0};
 async function walkthrough(num){
 const page=await browser.newPage({viewport:{width:1366,height:768}});
 page.setDefaultTimeout(14000);
 page.on('pageerror',e=>{errors.push(e.message);console.warn('JS',num,e.message)});
 page.on('response',r=>{if(r.status()>=400)console.warn(num,r.status(),r.url())});
 const save=async name=>page.screenshot({path:join(process.env.QAOUT||tmp,name+'.jpg'),quality:85});
 const click=t=>page.getByRole('button',{name:t,exact:true}).click();
 const choose=(k,n)=>page.locator('input[name="'+k+'"]').nth(n).check();
 try{
 await page.goto(base);
 for(const k of ['qual','prior','agree','contact','quote'])await choose(k,['qual','agree'].includes(k)?0:1);
 await page.check('#sign');await click('确认并继续');
 for(let j=0;j<30;j++){if(j===15)await click('下一页');await choose('v'+j,j%5)}
 await click('提交问卷');await click('进入下一环节');await click('开始练习');
 await page.waitForSelector('#bench');
 const g=await page.locator('#bot').isVisible(),arm=g?'GAME':'SCENARIO',variant=arms[arm]++;console.log(num,arm,variant);
 if(g){await page.click('#bench');await page.waitForSelector('#bench.near')}
 await page.click('#bench');await click('返回场景');await click('确认活动');
 if(g){await page.click('#cup');await page.click('#tray')}
 await click('开始第一段');
 const visit=async id=>{
 if(g){
 const i=ids.flat().indexOf(id)%4;
 const el=page.locator('#'+id);
 // walk from the current position to each device, then use E
 if(i===0)await page.click('.west');
 if(i===3)await page.click('.east');
 await el.click({force:true}).catch(()=>{});
 if(!await page.locator('.detail').isVisible()){
   await page.waitForSelector('#'+id+'.near');await page.keyboard.press('e');
 }
 }else await page.click('#'+id);
 await page.waitForSelector('.detail');
 };
 for(let i=0;i<3;i++){
 const route=(num+i)%4,id=ids[i][route];
 await page.waitForSelector('#'+id);await page.waitForFunction(()=>s.deadline);
 if(i>0){
    await page.locator('button.log-btn').first().click();
    await page.waitForSelector('.archive');
    await click('返回现场');
    assert.equal(await page.locator('dialog[open]').count(),0);
 }
 await visit(ids[i][i===1?2:1]);await click('返回比较');await page.waitForSelector(".detail",{state:"detached"});
 // Relocate to center before walking outward with the arrow keys.
 if(!i){
  await page.locator('button.log-btn').last().click();
  await page.waitForSelector('.notes');await click("返回现场");
 }
 if(g) {
   const side=await page.evaluate(i=>targetX(i)>x?"Right":"Left",route);
   await page.keyboard.down("Arrow"+side);
   await page.waitForFunction(id=>document.getElementById(id)?.classList.contains("near"),id,{timeout:6000});
   await page.keyboard.up('Arrow'+side);
   await page.keyboard.press('e');
 }else await visit(id);
 await click("看看材料");
 await page.locator('button[data-peek=B]').click();
 await page.waitForSelector('.peek-sample[inert]');
 if(!variant&&i===0)await save(arm+"-sample");
 await click("返回详情");
 assert.equal(await page.locator('.energy b').innerText(),'1');
 await click('确认活动');
 await page.waitForSelector('.dispatch');
 if(!variant&&i===0)await save(arm+'-decision');
 await decide(page,variant?'B':'A');
 await page.waitForSelector('#workbench');
 if(!variant)await save(arm+'-work'+i);
 for(let j=0;j<3;j++){
   if(j===2){
     await page.waitForFunction(()=>s.feedbackShown);
     if(i===0){
        await page.reload(); await page.waitForSelector('#feedbackNote');
        assert.equal(await page.evaluate(()=>s.answers.length),2);
     }
     await decide(page,variant?'Y':'X');
   }
   await solveStation(page,id,j,g,variant);
 }
 await page.waitForFunction(()=>s.displayed);
 if(!variant&&i===2)await save(arm+'-result');
 await click(['前往物资码头','前往交接塔','结束任务并回看'][i]);
 }
 await page.waitForSelector('.scores');
 assert.equal(await page.locator('.record').count(),3);
 const facts=await page.locator('.record').allTextContents();assert(facts.every(f=>f.includes(g?'你完成了':'系统展示了')));
 if(!variant)await save(arm+'-review');
 await page.waitForFunction(()=>s.cards[0].shown);
 for(let j=0;j<3;j++){
    await page.locator('.record').nth(j).scrollIntoViewIfNeeded();
    await page.waitForFunction(j=>!!s.cards[j].shown,j);
 }
 await click('结束回看');await page.waitForSelector('#draft');
 assert.equal(await page.locator('.record').count(),0);
 const sample='SYNTHETIC '+num+' 仅作存储核查';
 await page.fill('#draft',sample);await page.waitForFunction(()=>document.querySelector('#msg').textContent.includes('已保存'));
 await page.reload();await page.waitForSelector('#draft');assert.equal(await page.inputValue('#draft'),sample);
 await click('提交并继续');
 for(let k=0;k<3;k++){await choose('choice',2);await click('保存并继续');await page.waitForFunction(k=>s.stage!=='judgment'||s.index!==k,k)}
 for(let j=0;j<6;j++)await choose('e'+j,3);
 await click('提交体验问卷');await click('结束本场');await page.getByText('本次演练已结束').waitFor();
 assert.equal(await page.locator('textarea').count(),0);
 assert.equal(await page.evaluate(()=>sessionStorage.v4),undefined);
 console.log('DONE',num,arm);
 }catch(e){await save('failure'+num);console.error('FAIL',num,(await page.locator('body').innerText()).slice(-290));throw e}
 finally{await page.close()}
 }
 const results=await Promise.allSettled([0,1,2,3].map(walkthrough));
 for(const r of results)if(r.status==='rejected')console.error(r.reason);
 assert(results.every(r=>r.status==='fulfilled'));
 assert.deepEqual(arms,{GAME:2,SCENARIO:2});assert.deepEqual(errors,[]);
 console.log('SYNTHETIC UI PASS',arms);
}finally{await browser?.close();child.kill()}
