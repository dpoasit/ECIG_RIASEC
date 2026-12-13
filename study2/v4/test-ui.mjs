// Local-only test. No study database, no imported materials, no saved identities.
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createRequire} from 'node:module';
import {createServer} from 'node:net';
import {join,sep} from 'node:path';
import {mkdtempSync,readFileSync,realpathSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {solveStation,decide} from './station-qa.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const ids=JSON.parse(readFileSync(new URL('config.json',import.meta.url))).tasks.map(t=>t.options.map(o=>o.activity_id));
const paper=process.argv.includes('--paper');
const tmp=mkdtempSync(join(tmpdir(),paper?'HCII-SYNTHETIC-paper-':'HCII-v4-UI-'));
async function privatePort(){
 const probe=createServer();
 probe.listen(0,'127.0.0.1');await once(probe,'listening');
 const port=probe.address().port;
 probe.close();await once(probe,'close');
 assert(port>4326);
 return port;
}
const port=paper?await privatePort():14734;
const env={...process.env,LOCALAPPDATA:tmp,S2_PORT:String(port),S2_TEST:'1',S2_SINGLE:'0'};
for(const k of ['S2_RELEASE','S2_PREVIEW','S2_PAPER_TEST'])delete env[k];
if(paper)env.S2_PAPER_TEST='1';
const child=spawn(process.execPath,[fileURLToPath(new URL('./server.mjs',import.meta.url))],{env,windowsHide:true,stdio:['ignore','pipe','inherit']});
let browser;
const errors=[];
const paperReceipts=new Map();
const brief=e=>String(e?.message??e).replace(/[a-f\d-]{30,}/gi,'[redacted]').split('\n')[0].slice(0,180);
// A second, read-only connection checks persisted records, independent of DOM and sessionStorage.
async function verifyPaperDatabase(dir,build){
 const {DatabaseSync}=await import('node:sqlite');
 const file=join(dir,'SYNTHETIC-'+build+'.sqlite');
 assert(realpathSync(file).startsWith(realpathSync(tmp)+sep));
 const db=new DatabaseSync(file,{readOnly:true});
 try{
   const rows=db.prepare('SELECT data FROM sessions').all().map(row=>JSON.parse(row.data));
   assert.equal(rows.length,4);
   assert.equal(paperReceipts.size,4);
   assert.equal(new Set(rows.map(r=>r.person)).size,4);
   assert.equal(new Set(rows.map(r=>r.id)).size,4);
   const slots=db.prepare('SELECT person,arm FROM slots WHERE person IS NOT NULL').all();
   assert.equal(slots.length,4);
   for(const r of rows){
     const receipt=paperReceipts.get(r.id);
     assert(receipt && r.arm===receipt.arm && r.text===receipt.sample);
     assert(r.build===build && r.source==='SYNTHETIC' && r.done && r.stage==='ended');
     assert(r.agree && r.eligible && r.consentTime);
     assert.equal(r.paperAcknowledged,true);
     for(const field of ['credential','quote','contact'])assert.equal(r[field],undefined);
     assert(slots.some(slot=>slot.person===r.person && slot.arm===r.arm));
     assert.deepEqual(r.baseline,Array.from({length:30},(_,i)=>String(1+i%5)));
     assert.deepEqual(r.scores,[10,10,10,10,10,10]);
     assert.equal(r.rounds.filter(t=>t.displayed).length,3);
     assert.equal(r.cards.filter(c=>c.shown&&c.judged&&c.value==='仍不确定').length,3);
     assert(r.locked && r.textId && !r.missing && r.experienceTime && r.endTime);
     assert.deepEqual(r.experience.slice(0,6),Array(6).fill('4'));
     assert.equal(db.prepare('SELECT count(*) AS n FROM audit WHERE id=?').get(r.id).n,r.logs.length);
   }
 }finally{db.close()}
}
try{
 const {dir,build}=JSON.parse((await Promise.race([once(child.stdout,"data"),once(child,"close").then(()=>{throw Error("test server failed")})]))[0].toString());
 assert(dir.startsWith(tmp)&&dir.includes('SYNTHETIC'));
 const base='http://127.0.0.1:'+port+'/';
 if(paper){
   const res=await fetch(base+'config',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}',redirect:'error'});
   assert.equal(res.status,200);
   const config=await res.json();
   assert.equal(config.source,'SYNTHETIC');
   assert.equal(config.delivery,'PAPER');
   assert(Array.isArray(config.docs.items));
   for(const key of ['01','08'])assert(!Object.hasOwn(config.docs,key));
 }
 if(!paper)console.log('TEST',tmp,build);
 browser=await chromium.launch({headless:true,channel:'chrome'});
 let arms={GAME:0,SCENARIO:0};
 async function walkthrough(num){
 const page=await browser.newPage({viewport:{width:1366,height:768}});
 page.setDefaultTimeout(14000);
 page.on('pageerror',e=>{errors.push(brief(e));console.warn('JS',num,brief(e))});
 page.on('response',r=>{if(r.status()>=400)console.warn(num,r.status(),brief(new URL(r.url()).pathname))});
 const save=async name=>page.screenshot({path:join(process.env.QAOUT||tmp,name+'.jpg'),quality:85});
 const click=t=>page.getByRole('button',{name:t,exact:true}).click();
 const choose=(k,n)=>page.locator('input[name="'+k+'"]').nth(n).check();
 try{
 await page.goto(base+(paper?'#student':''));
 if(paper){
   await page.getByRole('button',{name:'开始演练',exact:true}).waitFor();
   assert.doesNotMatch(await page.innerText('body'),/设置正式实验|负责人只填|去填这一项|预览游戏组|预览情境组/);
   assert.equal(await page.locator('#setupPanel, [name=f1], [name=instrument], [name=folder]').count(),0);
   await click('开始演练');
   await choose('qual',0);await choose('prior',1);
   assert.equal(await page.locator('#sign, [name=quote], [name=contact]').count(),0);
   await click('已签纸质同意书，继续');
 }else{
   for(const k of ['qual','prior','agree','contact','quote'])await choose(k,['qual','agree'].includes(k)?0:1);
   await page.check('#sign');await click('确认并继续');
 }
 for(let j=0;j<30;j++){if(j===15)await click('下一页');await choose('v'+j,j%5)}
 await click('提交问卷');await click('进入下一环节');await click('开始练习');
 await page.waitForSelector('#bench');
 const g=await page.locator('#bot').isVisible(),arm=g?'GAME':'SCENARIO',variant=arms[arm]++;
 if(!paper)console.log(num,arm,variant);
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
 const facts=await page.locator('.record').allTextContents();assert(facts.every(f=>f.includes(g?'你亲手完成':'你选择，系统演示')));
 if(!variant){
   await save(arm+'-review');
   await page.setViewportSize({width:1198,height:690});
   await save(arm+'-review-small');
   assert.equal(await page.locator('.record .outcome').count(),3);
   assert.equal(await page.locator('.scores dt span').count(),6);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await page.setViewportSize({width:1366,height:768});
 }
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
 await click('提交体验问卷');
 if(paper){
   const receipt=page.locator('#paperStudyId');
   await receipt.waitFor();
   const id=(await receipt.innerText()).trim();
   assert(/^S[0-9a-f-]{36}$/i.test(id));
   assert.match(await page.innerText('body'),/纸质/);
   assert.doesNotMatch(await page.innerText('body'),/\[填写\]|\[待核\]|\[渠道\]|演练暂未设置/);
   paperReceipts.set(id,{sample,arm});
 }
 await click('结束本场');await page.getByText('本次演练已结束').waitFor();
 assert.equal(await page.locator('textarea').count(),0);
 assert.equal(await page.evaluate(()=>sessionStorage.v4),undefined);
 if(!paper)console.log('DONE',num,arm);
 }catch(e){await save('failure'+num);if(!paper)console.error('FAIL',num,(await page.locator('body').innerText()).slice(-290));throw e}
 finally{await page.close()}
 }
 const results=await Promise.allSettled([0,1,2,3].map(walkthrough));
 for(const r of results)if(r.status==='rejected')console.error(paper?brief(r.reason):r.reason);
 assert(results.every(r=>r.status==='fulfilled'));
 assert.deepEqual(arms,{GAME:2,SCENARIO:2});assert.deepEqual(errors,[]);
 if(paper){
   await verifyPaperDatabase(dir,build);
   console.log('SYNTHETIC PAPER UI PASS · SQLite 4 sessions, 2+2, 120 answers, 12 cards, 4 locked texts, 4 evaluations');
 }else console.log('SYNTHETIC UI PASS',arms);
}finally{await browser?.close();child.kill()}
