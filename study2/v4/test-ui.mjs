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
const roster=JSON.parse(readFileSync(new URL('roster.json',import.meta.url),'utf8'));
const jobs=roster.groups.flatMap(g=>g.items);
const dutyLabels=['交给同伴','我帮一点','各做一半','我多做些','我全包','跳过'];
assert.deepEqual(jobs.map(it=>it.id).sort((a,b)=>a-b),Array.from({length:30},(_,i)=>i));
assert.deepEqual(roster.groups.map(g=>g.items.length),[6,6,6,6,6]);
// The totals are independent test oracles. Include a valid zero and skipped
// answers so null, zero, scaled scores and swapped dimensions cannot pass.
function rosterCase(num){
 const totals=[
   [0,4,8,12,16,20], [17,null,1,11,12,7], Array(6).fill(null),
   [6,18,11,14,2,16], Array(6).fill(0), [13,4,15,null,10,1]
 ][num];
 const values=Array(30);
 for(const [d,code] of [...'RIASEC'].entries()){
   const rows=jobs.filter(it=>it.code===code);
   assert.equal(rows.length,5);
   rows.forEach(({id},k)=>{
     const missing=totals[d]===null&&(num===2||k===2);
     values[id]=missing?'skip':String(Math.floor(((totals[d]??13)+k)/5));
   });
 }
 return {values,totals};
}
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
const formText=JSON.parse(readFileSync(new URL('docs.json',import.meta.url)));
// Keep three original fixtures. The K31 walk uses six distinct totals so a
// swapped column, reordering or another session's profile cannot pass unnoticed.
const expectedScores=n=>n===3?[11,7,16,13,9,18]:[10,10,10,10,10,10];
const responses=n=>Array.from({length:30},(_,i)=>String(1+(n===3
  ? Math.floor((expectedScores(n)[i%6]+Math.floor(i/6))/5) : i%5)));
const typeLabels=['实际型','研究型','艺术型','社会型','企业型','常规型'];
const reasonFor=(num,k)=>'SYNTHETIC 回看保留测试 '+num+'-'+k;
const p4Elements='.journey,.journey-stop,.real-example,.reason-cues';
const p6Elements='#saveCompare,#skipCompare,#takeaway,#endTakeaway,button[data-link],button[data-aspect],button[data-next]';
const p7Elements='.sideProfile,.branch-panel,.fork-content,.roster-board,#rosterPrev,#rosterNext';
const relayControls='.relay-work,button[data-relay],button.relay-go';
const patternFor=variant=>variant?['R','L',null]:['L','R','L'];
function plainActivityText(text){
 // A decision may add one point to the roster. A game action must never
 // increment the score and a real zero out of twenty is not missing.
 assert.doesNotMatch(text,/[+＋]\s*1\s*次|(?<!\d)0\s*(?:次|[/／]\s*[12](?!\d))/);
}
async function noGuidance(page){
 assert.equal(await page.locator(p6Elements).count(),0);
 assert.equal(await page.locator(p7Elements).count(),0);
 assert.equal(await page.locator(relayControls).count(),0);
 assert(await page.evaluate(()=>['ratings','insights','profile','rosterValues','rosterScores'].every(k=>s[k]===undefined)));
}
async function runRoster(page,num,save){
 const {values}=rosterCase(num);
 const draft=Array(30).fill('');
 const board=page.locator('.roster-board');
 const button=(id,value)=>board.locator('[data-job="'+id+'"] button[data-value="'+value+'"]');
 const jobIds=async()=>board.locator('[data-job]:visible').evaluateAll(rows=>rows.map(row=>Number(row.dataset.job)));
 const groupReady=async group=>{
   await board.locator('[data-job="'+roster.groups[group].items[0].id+'"]').waitFor();
   await page.waitForFunction(group=>s.stage==='roster'&&s.rosterSeen.includes(group),group);
   assert.deepEqual(await jobIds(),roster.groups[group].items.map(it=>it.id));
   assert.equal(await page.locator('.sideProfile,.profileRow,#draft').count(),0);
   assert(await page.evaluate(()=>!s.scores&&!s.ratings&&!s.rosterScores&&!s.rosterValues));
 };
 await board.waitFor();
 assert.deepEqual(await page.evaluate(()=>c.roster),roster);
 assert.deepEqual(await page.evaluate(()=>s.form),draft);
 assert.equal(await page.evaluate(()=>s.cards.length),num>=4?0:3);
 assert(await page.evaluate(()=>s.cards.every(card=>card.work)));
 for(const [group,{items}] of roster.groups.entries()){
   await groupReady(group);
   if(group===0&&num===0){
     await page.locator('#rosterNext').click();
     assert.deepEqual(await jobIds(),items.map(it=>it.id));
     assert((await page.locator('#dutyLeft').innerText()).includes('跳过'));
   }
   if(group===1&&num===0){
     await page.locator('#rosterPrev').click();
     await groupReady(0);
     assert.deepEqual(await page.evaluate(()=>s.form),draft);
     await page.locator('#rosterNext').click();
     await groupReady(1);
   }
   const shown=await board.innerText();
   for(const [k,{id,title}] of items.entries()){
     assert(shown.includes(title));
     assert.equal(await board.locator('[data-job="'+id+'"] button[data-value]').count(),6);
     const value=values[id];
     await button(id,value).click();
     assert.equal(await button(id,value).getAttribute('aria-pressed'),'true');
     draft[id]=value;
     await page.waitForFunction(({id,value})=>s.form?.[id]===value,{id,value});
     if(group===1&&k===0&&num<4){
       // Reopening must restore the first incomplete page, and keep both
       // the previous group's answers and the one just selected here.
       await page.reload();
       await groupReady(group);
       assert.deepEqual(await page.evaluate(()=>s.form),draft);
       assert.equal(await button(id,value).getAttribute('aria-pressed'),'true');
       if(num===0){
         await page.setViewportSize({width:1198,height:690});
         await save('roster-small');
         assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
         await page.setViewportSize({width:1366,height:768});
       }
     }
   }
   assert.deepEqual(await page.evaluate(()=>s.form),draft);
   if(!group&&num<2)await save('roster-'+num);
   await page.locator('#rosterNext').click();
 }
 await page.waitForFunction(()=>s.stage==='review'&&s.deadline);
 assert.equal(await board.count(),0);
}
async function checkSideProfile(page,num){
 plainActivityText(await page.locator('#app').innerText());
 assert.equal(await page.locator(relayControls).count(),0);
 const rows=page.locator('.sideProfile .profileRow');
 assert.equal(await rows.count(),6);
 assert.deepEqual(await rows.evaluateAll(nodes=>nodes.map(n=>n.dataset.code)),[...'RIASEC']);
 const shown=await rows.locator('.selfNum').allTextContents();
 assert.deepEqual(shown.map(v=>Number(v.match(/\d+/)?.[0])),expectedScores(num));
 const {values,totals}=rosterCase(num);
 const secondary=await rows.locator('.taskNum').allTextContents();
 assert.deepEqual(secondary.map(v=>v.replace(/\s/g,'')),totals.map(n=>n===null?'未计分':n+'/20'));
 assert.deepEqual(await page.evaluate(()=>s.rosterValues),values);
 assert.deepEqual(await page.evaluate(()=>s.rosterScores),totals);
 const lines=await rows.evaluateAll(nodes=>nodes.map(row=>[...row.querySelectorAll('.source-list li')].map(li=>li.textContent.trim())));
 for(const [d,code] of [...'RIASEC'].entries()){
   const expected=jobs.filter(it=>it.code===code).map(({title,id})=>{
     const value=values[id];
     return title+dutyLabels[value==='skip'?5:Number(value)]+(value==='skip'?'':' · '+value+' 分');
   });
   assert.deepEqual(lines[d],expected);
 }
 const snap=await page.evaluate(()=>({
   profile:s.profile,ratings:s.ratings,
   chosen:s.cards.map(c=>c.activity_id).sort(),finished:s.cards.filter(c=>c.work).map(c=>c.activity_id).sort()
 }));
 assert.deepEqual(snap.ratings,responses(num));
 assert.deepEqual(snap.profile.map(r=>r.code),[...'RIASEC']);
 assert.deepEqual(snap.profile.flatMap(r=>r.offered).sort(),ids.flat().sort());
 assert.deepEqual(snap.profile.flatMap(r=>r.chosen).sort(),snap.chosen);
 assert.deepEqual(snap.profile.flatMap(r=>r.finished).sort(),snap.finished);
 return snap.profile;
}
async function inspectBranches(page,relay,shot){
 const original=()=>page.evaluate(()=>[s.stage,s.deadline,s.profile,s.rosterValues,s.rosterScores,s.cards.map(c=>[c.facts,c.relay])]);
 const before=await original();
 const points=['plan','change','activity'];
 if(relay.pick)points.push('relay');
 assert.equal(await page.locator('.branch-panel button[data-point="relay"]:visible').count(),Number(!!relay.pick));
 const contents=new Set();
 for(const point of points){
   await page.locator('.branch-panel button[data-point="'+point+'"]:visible').click();
   const content=page.locator('.fork-content:visible');
   await content.waitFor();
   const text=(await content.innerText()).trim();
   assert(text&&!/undefined|NaN|\[object Object\]/.test(text));
   assert.equal(await content.locator('.fork-option.actual small').innerText(),'当时选了');
   assert.deepEqual(await content.locator('.fork-option:not(.actual) small').allInnerTexts(),Array(point==='activity'?3:1).fill('另一种做法'));
   plainActivityText(text);
   const impact=await content.evaluate((el,point)=>{
     const card=s.cards.find(row=>row.id===el.closest('[data-episode]').dataset.episode);
     const index=c.tasks.findIndex(t=>t.event_id===card.event_id);
     return [...el.querySelectorAll('.duty-impact')].map(node=>{
       const option=node.closest('.fork-option');
       const title=option?.querySelector('strong').textContent;
       const ref=point==='activity'?c.tasks[index].options.find(o=>o.title===title).activity_id
         :point==='relay'?['L','R'].find(key=>c.relay[index][key].title===title):card.activity_id;
       return {index,ref,label:node.querySelector('span').textContent,score:node.querySelector('b').textContent};
     });
   },point);
   assert.equal(impact.length,point==='activity'?4:point==='relay'?2:1);
   for(const {index,ref,label,score} of impact){
     const item=roster.groups[index].items.find(job=>job.ref===ref);
     assert(item);
     const v=before[3][item.id];
     assert.equal(label,'下趟 · '+dutyLabels[v==='skip'?5:Number(v)]);
     assert.equal(score,typeLabels['RIASEC'.indexOf(item.code)]+' '+(v==='skip'?'未计分':'+'+v));
   }
   contents.add(text);
   if(shot)await shot(point);
   assert.deepEqual(await original(),before);
 }
 assert.equal(contents.size,points.length);
}
async function runRelay(page,{arm,variant,i,save}){
 const pick=patternFor(variant)[i],game=arm==='GAME';
 const proceed=page.locator('.finishRow .launch');
 await proceed.waitFor();
 const spec=await page.evaluate(i=>c.relay[i],i);
 assert((await page.locator('.relay-card').innerText()).includes(spec.prompt));
 for(const label of ['L','R']){
   const option=page.locator('button[data-relay="'+label+'"]');
   assert(await option.isVisible());
   assert((await option.innerText()).includes(spec[label].title));
 }
 if(!variant&&i===0)await save(arm+'-relay-options');
 let answers=[];
 if(pick){
   answers=spec[pick].steps.map(row=>row.correct);
   assert.equal(answers.length,2);
   await page.locator('button[data-relay="'+pick+'"]').click();
   await page.waitForFunction(pick=>s.helpPick===pick,pick);
   const deadline=await page.evaluate(()=>s.deadline);
   for(const [step,answer] of answers.entries()){
     await page.locator('.relay-work').waitFor();
     assert.equal(await page.locator('.relay-work button[data-answer]').count(),3);
     const text=await page.locator('.relay-work').innerText();
     assert(text.includes(spec[pick].steps[step].instruction)&&text.includes(game?'动手操作':'系统演示'));
     assert(!text.includes(spec[pick].result));
     const choice=page.locator('.relay-work button[data-answer="'+answer+'"]');
     if(game)await choice.click();
     else assert.equal(await page.locator('.relay-work button[data-answer]:enabled').count(),0);
     await page.locator('.relay-go:enabled').waitFor();
     assert.equal(await choice.getAttribute('aria-pressed'),'true');
     if(!variant&&i===0)await save(arm+'-relay-'+step);
     await page.locator('.relay-go').click();
     await page.waitForFunction(step=>s.helpAnswers?.length===step+1,step);
     if(step===0&&i===0){
       await page.reload();
       await page.locator('.relay-work').waitFor();
       assert.deepEqual(await page.evaluate(()=>[s.helpPick,s.helpAnswers,s.deadline]),[pick,[answer],deadline]);
     }
   }
   await page.locator('.relay-done').waitFor();
   await page.waitForFunction(()=>s.helpDisplayed);
   const receipt=await page.locator('.relay-done').innerText();
   assert(receipt.includes(spec[pick].title)&&receipt.includes(spec[pick].result));
   assert(receipt.includes(game?'你完成了':'你选择，系统演示了'));
   assert(!receipt.includes(spec[pick==='L'?'R':'L'].result));
   if(!variant&&i===0)await save(arm+'-relay-done');
 }
 assert.deepEqual(await page.evaluate(()=>[s.helpPick,s.helpAnswers,s.helpDisplayed]),[pick,answers,!!pick]);
 await proceed.click();
 return {offered:true,pick,answers,shown:!!pick};
}
const leaveReview=page=>page.locator('button[onclick*="write"]').click();
async function compareAndSummarize(page,{num,variant,arm,reviewed,save,profile}){
 // Exercise a complete answer, a deliberate skip and a partial response in
 // each arm. The second user in that arm leaves all three comparisons blank.
 const expected=[];
 const field=(name,value)=>page.locator('button[data-'+name+'="'+value+'"]');
 const pressed=async(name,value)=>{
   assert.equal(await field(name,value).getAttribute('aria-pressed'),'true');
   assert.equal(await page.locator('button[data-'+name+'][aria-pressed="true"]').count(),1);
 };
 const fit=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 const checkState=async()=>{
   const snapshot=await page.evaluate(()=>({
     ids:s.cards.map(c=>c.id),scores:s.scores,ratings:s.ratings,
     answers:s.insights.map(({cardId,link,aspect,next})=>({cardId,link,aspect,next})),
     privateText:s.draft!==undefined||s.text!==undefined||s.cards.some(c=>'value' in c||'reason' in c)
   }));
   assert.deepEqual(snapshot.ids,reviewed.map(c=>c.id));
   assert.deepEqual(snapshot.scores,expectedScores(num));
   assert.deepEqual(snapshot.ratings,responses(num));
   assert.deepEqual(await page.evaluate(()=>s.rosterValues),rosterCase(num).values);
   assert.deepEqual(await page.evaluate(()=>s.rosterScores),rosterCase(num).totals);
   assert.deepEqual(await page.evaluate(()=>s.profile),profile);
   assert.deepEqual(snapshot.answers,expected);
   assert(!snapshot.privateText);
   assert.equal(await page.locator('#draft,#why').count(),0);
   assert(!(await page.innerText('body')).includes('SYNTHETIC 回看保留测试'));
   await fit();
 };
 for(const [i,card] of reviewed.entries()){
   await page.waitForFunction(i=>s.stage==='compare'&&s.index===i&&s.presented,i);
   await page.waitForSelector('#saveCompare');
   await checkState();
   assert.equal(await page.locator('#takeaway').count(),0);
   assert.equal(await page.locator('button[data-link][aria-pressed="true"],button[data-aspect][aria-pressed="true"],button[data-next][aria-pressed="true"]').count(),0);
   const answer={cardId:card.id,link:'',aspect:'',next:''};
   if(!variant&&i!==1){
     Object.assign(answer,i===0?{link:'same',aspect:'a',next:'yes'}:{link:'different'});
     for(const name of ['aspect','link','next']){
       if(!answer[name])continue;
       await field(name,answer[name]).click();
       await pressed(name,answer[name]);
     }
     if(i===0){
       // Wait for an acknowledged, durable server draft before refreshing.
       await page.waitForFunction(()=>s.form?.link==='same'&&s.form?.aspect==='a'&&s.form?.next==='yes');
       await page.reload();
       await page.waitForSelector('#saveCompare');
       assert.equal(await page.evaluate(()=>s.index),0);
       for(const name of ['aspect','link','next'])await pressed(name,answer[name]);
       await save(arm+'-compare');
       await page.setViewportSize({width:1198,height:690});
       await fit();await save(arm+'-compare-small');
       await page.setViewportSize({width:1366,height:768});
     }
     await page.click('#saveCompare');
   }else await page.click('#skipCompare');
   expected.push(answer);
 }
 await page.waitForFunction(()=>s.stage==='takeaway'&&s.presented);
 await page.waitForSelector('#takeaway');await checkState();
 assert.deepEqual(await checkSideProfile(page,num),profile);
 const rows=page.locator('#takeaway .takeRow');
 assert.equal(await rows.count(),reviewed.length);
 const text=await rows.allInnerTexts();
 assert(text.every(t=>t.trim()));
 if(!variant){
   await save(arm+'-takeaway');
   await page.setViewportSize({width:1198,height:690});await fit();
   await save(arm+'-takeaway-small');
   await page.setViewportSize({width:1366,height:768});
 }
 await page.reload();
 await page.waitForSelector('#takeaway');await checkState();
 assert.deepEqual(await rows.allInnerTexts(),text);
 await page.click('#endTakeaway');
 await page.waitForFunction(()=>s.stage==='reflection'&&s.deadline);await noGuidance(page);
 return expected;
}
let sharedCues;
async function checkJourney(page){
 assert.equal(await page.locator(p6Elements).count(),0);
 const stops=page.locator('.journey button.journey-stop');
 assert.equal(await stops.count(),3);
 assert.equal(await page.locator('.reason-cues').count(),0);
 const cards=await page.evaluate(()=>s.cards.map(({id,title,event_id,example})=>({id,title,event_id,example})));
 assert.equal(cards.length,3);
 assert.deepEqual(cards.map(card=>card.event_id),await page.evaluate(()=>c.tasks.map(t=>t.event_id)));
 assert.equal(new Set(cards.map(card=>card.example)).size,3);
 const before=await page.evaluate(()=>[s.stage,s.deadline]);
 assert.equal(before[0],'review');
 assert(Number.isFinite(before[1]));
 const original=await page.locator('.record[data-episode]').elementHandles();
 assert.equal(original.length,3);
 // Visit the last event first so a no-op cannot pass on the initial viewport.
 for(const k of [2,0,1]){
   const stop=stops.nth(k);
   assert(await stop.isEnabled());
   const text=await stop.innerText();
   assert(text.includes(cards[k].title));
   await stop.click();
   assert.equal(await page.locator(".record:visible").count(),1);
   assert.equal(await stop.getAttribute("aria-pressed"),"true");
   assert.equal(await page.locator(".record:visible").getAttribute("data-episode"),cards[k].id);
   await page.waitForFunction(id=>{
     const card=Array.from(document.querySelectorAll('.record[data-episode]')).find(el=>el.dataset.episode===id);
     if(!card)return false;
     const r=card.getBoundingClientRect();
     const header=document.querySelector('main > header')?.getBoundingClientRect();
     return Math.min(r.bottom,innerHeight)-Math.max(r.top,header?.bottom||0,0)>=r.height/2;
   },cards[k].id);
   assert(await original[k].evaluate((el,id)=>el.isConnected&&el.dataset.episode===id,cards[k].id));
   assert.deepEqual(await page.evaluate(()=>[s.stage,s.deadline]),before);
   assert.equal(await page.locator('dialog[open]').count(),0);
 }
 for(const h of original)await h.dispose();
 return cards;
}
async function checkCues(page){
 await noGuidance(page);
 assert.equal(await page.locator('.journey,.journey-stop').count(),0);
 assert.equal(await page.locator('.reason-cues').count(),1);
 const cues=(await page.locator('.reason-cues li').allTextContents()).map(t=>t.trim());
 assert.equal(cues.length,3);
 assert(cues.every(Boolean));
 assert.equal(new Set(cues).size,3);
 assert.match(cues.join(' '),/问卷|自评/);
 if(!sharedCues)sharedCues=cues;
 assert.deepEqual(cues,sharedCues,'Both arms and all judgments must receive the same prompts');
}
async function checkRecap(page,card,shot){
 const lens=card.locator('button.rec-lens');
 assert.equal(await lens.count(),1);
 assert(await lens.locator('svg').first().isVisible());
 const before=await page.evaluate(()=>[s.stage,s.deadline,s.index]);
 if(before[0]==='review')assert(Number.isFinite(before[1]));
 await lens.click();
 const dialog=page.locator('dialog.recap[open]');
 await dialog.waitFor({state:'visible'});
 const expected=await card.evaluate(t=>(s.stage==="review"?s.cards.find(c=>c.id===t.dataset.episode):s.card).recap.frames.map(f=>f.title));
 assert.deepEqual(await dialog.locator(".rec-jump b").allTextContents(),expected);
 const frames=new Set();
 for(let n=0;n<3;n++){
   const jump=dialog.locator('button.rec-jump[data-step="'+n+'"]');
   if(await jump.getAttribute('aria-pressed')!=='true')await jump.click();
   await dialog.locator('.rec-jump[data-step="'+n+'"][aria-pressed="true"]').waitFor();
   assert.equal(await dialog.locator('.rec-jump[aria-pressed="true"]').count(),1);
   const frame=dialog.locator('.rec-frame');
   await frame.locator('svg, .rec-social-shot').first().waitFor({state:'visible'});
   frames.add(await frame.innerHTML());
   if(shot)await shot(n);
 }
 assert.equal(frames.size,3,'All three confirmed steps should have distinct drawings');
 await page.keyboard.press('Escape');
 await dialog.waitFor({state:'detached'});
 assert.deepEqual(await page.evaluate(()=>[s.stage,s.deadline,s.index]),before);
}
async function readProfile(page,num){
 const profile=page.locator('.rec-self .scores > div');
 assert.equal(await profile.count(),6);
 const rows=await profile.evaluateAll(els=>els.map(el=>({
   label:el.querySelector('dt').textContent.trim(),
   value:el.querySelector('dd').textContent.replace(/\s/g,''),
 })));
 for(const [i,row] of rows.entries()){
   assert(row.label.includes(typeLabels[i]));
   assert.equal(row.value,expectedScores(num)[i]+'/20');
 }
 return rows;
}
async function readEpisode(el,g,judgment=false){
 const detail=el.locator('details.trip-facts');
 const expand=await detail.count()&&!await detail.evaluate(node=>node.open);
 if(expand)await detail.locator('summary').click();
 if(judgment){
   const meaning=el.locator('.work-meaning');
   assert.equal(await meaning.count(),1);
   assert((await meaning.innerText()).trim());
   const sample=el.locator('.real-example');
   assert.equal(await sample.count(),1);
   assert(await sample.isVisible());
   const example=await el.evaluate(()=>s.card.example);
   assert(typeof example==='string'&&example.trim());
   assert((await sample.innerText()).replace(/\s/g,'').includes(example.replace(/\s/g,'')));
 }
 const fields=await el.locator('.facts .fact').evaluateAll(items=>items.map(item=>[
   item.querySelector('dt').textContent.trim(),item.querySelector('dd').textContent.trim()
 ]));
 assert(fields.some(([label,v])=>label==="结果"&&v));
 assert(fields.some(([label,v])=>label==="先选了"&&v));
 assert(fields.some(([label,v])=>label==="接着选了"&&v));
 assert(fields.some(([label,v])=>label==="遇到的问题"&&v));
 assert.equal(await el.locator(".rec-mode").innerText(),g?"你亲手完成":"你选择，系统演示");
 if(judgment){
   const text=await el.innerText();
   assert(!typeLabels.some(type=>text.includes(type)));
 }
 if(expand)await detail.locator('summary').click();
 return fields;
}
async function privateScreen(page,stage){
 await noGuidance(page);
 assert.equal(await page.locator(p4Elements).count(),0);
 assert.equal(await page.locator('.record,.scores,.rec-self,.work-meaning,.fact').count(),0);
 assert.equal(await page.locator('button.rec-lens,dialog.recap,.rec-frame,.rec-jump,.rec-social-shot').count(),0);
 const text=await page.innerText('body');
 assert(!typeLabels.some(type=>text.includes(type)));
 assert.doesNotMatch(text,/\d\s*\/\s*20|你动手做了|系统演示了/);
 const blocked=['scores','baseline','cards','card'];
 if(stage!=='reflection')blocked.push('draft','answers','text');
 assert(await page.evaluate(({stage,blocked})=>
   s.stage===stage && blocked.every(k=>s[k]===undefined),{stage,blocked}));
}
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
     assert.deepEqual(r.baseline,responses(receipt.num));
     assert.deepEqual(r.scores,expectedScores(receipt.num));
     const {values,totals}=rosterCase(receipt.num);
     assert.deepEqual(r.rosterValues,values);
     assert.deepEqual(r.rosterScores,totals);
     assert.deepEqual(r.rosterSeen.slice().sort((a,b)=>a-b),[...roster.groups.keys()]);
     const order=['enter_roster','roster_submitted','enter_review'].map(type=>{
       const matched=r.logs.filter(e=>e.event_type===type);
       assert.equal(matched.length,1);return matched[0];
     });
     assert(order[0].seq<order[1].seq&&order[1].seq<order[2].seq);
     assert.equal(r.rosterEntered,order[0].time);
     assert.equal(r.rosterSubmitted,order[1].time);
     assert(Date.parse(r.rosterSubmitted)>=Date.parse(r.rosterEntered));
     assert(Date.parse(r.rosterSubmitted)<=r.reviewStart);
     const exposure=r.logs.filter(e=>e.event_type==='roster_shown');
     assert.deepEqual(exposure.map(e=>e.group),r.rosterSeen);
     assert(exposure.every(e=>e.stage==='roster'&&e.seq>order[0].seq&&e.seq<order[1].seq));
     assert.equal(r.rounds.filter(t=>t.displayed).length,3);
     assert.equal(r.cards.filter(c=>c.shown&&c.judged&&c.value==='仍不确定').length,3);
     assert.deepEqual(r.cards.map(c=>c.example),receipt.examples);
     assert.deepEqual(r.cards.map(c=>c.reason),[0,1,2].map(k=>reasonFor(receipt.num,k)));
     assert.deepEqual(r.cards.map(c=>c.relay),receipt.relays);
     assert.deepEqual(r.rounds.map(t=>t.relay),receipt.relays);
     const accepted=receipt.relays.filter(row=>row.pick);
     assert.equal(r.logs.filter(e=>e.event_type==='helpPick').length,accepted.length);
     assert.equal(r.logs.filter(e=>e.event_type==='helpDisplay').length,accepted.length);
     const helpSteps=r.logs.filter(e=>e.event_type==='helpStep');
     assert.equal(helpSteps.length,2*accepted.length);
     assert(helpSteps.every(e=>e.executor===(r.arm==='GAME'?'participant':'system')));
     assert(r.locked && r.textId && !r.missing && r.experienceTime && r.endTime);
     assert.deepEqual(r.experience.slice(0,6),Array(6).fill('4'));
     assert.deepEqual(r.insights.map(({cardId,link,aspect,next})=>({cardId,link,aspect,next})),receipt.insights);
     assert.deepEqual(r.comparison.map(x=>x.cardId),r.cards.map(c=>c.id));
     let previous=r.reviewEnd;
     for(const entry of [...r.comparison,r.takeaway]){
       assert(Date.parse(entry.enteredAt)>=previous);
       assert(Date.parse(entry.shownAt)>=Date.parse(entry.enteredAt));
       assert(Date.parse(entry.submittedAt)>=Date.parse(entry.shownAt));
       previous=Date.parse(entry.submittedAt);
     }
     assert(previous<=r.reflectionStart && r.reflectionStart<=Date.parse(r.locked));
     assert(Date.parse(r.experienceTime)>=Date.parse(r.locked));
     const branches=r.logs.filter(e=>e.event_type==='branch_shown');
     for(const card of r.cards){
       const related=branches.filter(e=>e.detail===card.id);
       const points=['activity','change','plan'];
       if(card.relay.pick)points.push('relay');
       assert.deepEqual([...new Set(related.map(e=>e.point))].sort(),points);
       for(const e of related){
         assert.equal(e.stage,'review');
         assert(card.seq.includes(e.decisionSeq) && e.decisionSeq<e.seq);
         assert.equal(r.logs[e.decisionSeq-1].event_type,{activity:'confirm',plan:'plan',change:'adapt',relay:'helpPick'}[e.point]);
       }
     }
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
 console.log('SYNTHETIC · screenshots',process.env.QAOUT||tmp);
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
 const ratings=responses(num);
 for(let j=0;j<30;j++){if(j===15)await click('下一页');await choose('v'+j,Number(ratings[j])-1)}
 await click('提交问卷');await click('进入下一环节');await click('开始练习');
 await page.waitForSelector('#bench');
 const g=await page.locator('#bot').isVisible(),arm=g?'GAME':'SCENARIO',variant=num<4?arms[arm]++:0;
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
 if(num>=4){
   // A fifth and sixth SYNTHETIC session, after the four complete receipts
   // have been checked. Zero cards and a confirmed but unfinished choice
   // must both proceed directly from review to writing.
   const partial=num===5;
   for(let i=0;i<3;i++){
     await page.waitForFunction(i=>s.stage==='task'&&s.eventIndex===i&&s.deadline,i);
     if(partial&&i===0){
       await visit(ids[0][1]);await click('确认活动');
       await page.waitForSelector('.dispatch');
     }
     page.once('dialog',d=>d.accept());
     await click('提前结束本段');
   }
   await runRoster(page,num,save);
   assert.equal(await page.evaluate(()=>s.cards.length),partial?1:0);
   assert(await page.evaluate(()=>s.cards.every(c=>!c.work)));
   await checkSideProfile(page,num);
   await leaveReview(page);
   await page.waitForFunction(()=>s.stage==='reflection'&&s.deadline);
   await privateScreen(page,'reflection');
   page.once('dialog',d=>d.accept());
   await click('跳过本题');
   if(partial){
     await page.waitForFunction(()=>s.stage==='judgment'&&s.card.jShown);
     await noGuidance(page);await choose('choice',2);await click('保存并继续');
   }
   await page.waitForFunction(()=>s.stage==='experience');
   await privateScreen(page,'experience');
   await click('提交体验问卷');
   await page.waitForFunction(()=>s.stage==='debrief');
   await noGuidance(page);
   await click('结束本场');
   await page.getByText('本次演练已结束').waitFor();
   await privateScreen(page,'ended');
   assert.equal(await page.evaluate(()=>sessionStorage.v4),undefined);
   return;
 }
 const relays=[];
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
 relays.push(await runRelay(page,{arm,variant,i,save}));
 }
 await runRoster(page,num,save);
 await page.waitForSelector('.sideProfile');
 assert.deepEqual(await page.evaluate(()=>s.cards.map(card=>card.relay)),relays);
 assert.equal(await page.locator('.record').count(),3);
 const facts=await page.locator('.record').allTextContents();assert(facts.every(f=>f.includes(g?'你亲手完成':'你选择，系统演示')));
 const profile=await checkSideProfile(page,num);
 assert.equal(await page.locator('.rec-self,.scores').count(),0);
 const episodes=[];
 assert.equal(await page.locator(".record:visible").count(),1);
 await page.locator('.record:visible').scrollIntoViewIfNeeded();
 await page.waitForFunction(()=>s.cards[0].shown);
 assert(await page.evaluate(()=>s.cards.slice(1).every(x=>!x.shown)));
 assert(await page.locator("#trip-back").isDisabled());
 await page.click("#trip-next");
 assert(await page.locator("#trip-1").isVisible());
 await page.click("#trip-back");
 assert(await page.locator("#trip-0").isVisible());
 if(num===3)await save(arm+'-K31-review');
 if(!variant){
   await save(arm+'-review');
   await page.setViewportSize({width:1198,height:690});
   await save(arm+'-review-small');
   assert.equal(await page.locator('.record .outcome').count(),3);
   assert.equal(await page.locator('.sideProfile .profileRow').count(),6);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await page.setViewportSize({width:1366,height:768});
 }
 await page.waitForFunction(()=>s.cards[0].shown);
 const reviewed=await checkJourney(page);
 for(let j=0;j<3;j++){
    await page.locator('.journey button.journey-stop').nth(j).click();
    episodes.push(await readEpisode(page.locator('.record').nth(j),g));
    await page.locator('.record').nth(j).scrollIntoViewIfNeeded();
    await page.waitForFunction(j=>!!s.cards[j].shown,j);
    await inspectBranches(page,relays[j],!variant&&j===0?point=>save(arm+'-branch-'+point):null);
    if(paper)await checkRecap(page,page.locator('.record').nth(j),
      variant?null:n=>save(arm+'-review-'+(j+1)+'-step-'+(n+1)));
 }
 await leaveReview(page);
 const insights=await compareAndSummarize(page,{num,variant,arm,reviewed,save,profile});
 await page.waitForSelector('#draft');
 assert.equal(await page.locator('.record').count(),0);
 await privateScreen(page,'reflection');
 if(!variant)await save(arm+'-reflection');
 const sample='SYNTHETIC '+num+' 仅作存储核查';
 await page.fill('#draft',sample);await page.waitForFunction(()=>document.querySelector('#msg').textContent.includes('已保存'));
 await page.reload();await page.waitForSelector('#draft');assert.equal(await page.inputValue('#draft'),sample);
 await privateScreen(page,'reflection');
 await click('提交并继续');
 for(let k=0;k<3;k++){
   await page.waitForFunction(k=>s.stage==='judgment'&&s.index===k&&!!s.card?.jShown,k);
   await checkCues(page);
   assert.equal(await page.evaluate(()=>s.card.id),reviewed[k].id);
   await readProfile(page,num);
   assert.equal(await page.locator('.record').count(),1);
   assert.deepEqual(await readEpisode(page.locator('.record'),g,true),episodes[k]);
   assert.equal(await page.locator('#draft').count(),0);
   const choices=page.locator('input[name=choice]');
   assert.deepEqual(await choices.evaluateAll(els=>els.map(x=>x.value)),formText['06'].slice(4,9));
   assert.equal(await page.locator('input[name=choice]:checked').count(),0);
   assert.equal(await page.inputValue('#why'),'');
   const text=await page.innerText('body');
   assert(text.includes(formText['06'][2])&&text.includes(formText['06'][9]));
   assert(!text.includes(sample));
   if(k===0){
     if(num===3)await save(arm+'-K31-judgment');
     if(!variant){
       await save(arm+'-judgment');
       await page.setViewportSize({width:1198,height:690});
       await save(arm+'-judgment-small');
       assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
       await page.setViewportSize({width:1366,height:768});
     }
   }
   await choose('choice',2);
   if(paper){
     const why=reasonFor(num,k);
     await page.fill('#why',why);
     await checkRecap(page,page.locator('.record'));
     assert(await choices.nth(2).isChecked());
     assert.equal(await page.inputValue('#why'),why);
   }
   await click('保存并继续');
   await page.waitForFunction(k=>s.stage!=='judgment'||s.index!==k,k);
 }
 await privateScreen(page,'experience');
 for(let j=0;j<6;j++)await choose('e'+j,3);
 await click('提交体验问卷');
 await page.waitForFunction(()=>s.stage==='debrief');
 await noGuidance(page);
 if(paper){
   const receipt=page.locator('#paperStudyId');
   await receipt.waitFor();
   const id=(await receipt.innerText()).trim();
   assert(/^S[0-9a-f-]{36}$/i.test(id));
   assert.match(await page.innerText('body'),/纸质/);
   assert.doesNotMatch(await page.innerText('body'),/\[填写\]|\[待核\]|\[渠道\]|演练暂未设置/);
   paperReceipts.set(id,{sample,arm,num,examples:reviewed.map(c=>c.example),insights,relays});
 }
 await click('结束本场');await page.getByText('本次演练已结束').waitFor();
 assert.equal(await page.locator('textarea').count(),0);
 assert.equal(await page.evaluate(()=>sessionStorage.v4),undefined);
 await privateScreen(page,'ended');
 assert(!((await page.innerText('body')).includes(sample)));
 if(paper){
   await click('返回首页');await page.getByRole('button',{name:'开始演练',exact:true}).waitFor();
   assert.equal(await page.locator(p4Elements).count(),0);
   assert.equal(await page.locator(p6Elements).count(),0);
   assert.equal(await page.locator(p7Elements).count(),0);
   assert.equal(await page.locator('.record,.scores,.rec-self,#paperStudyId,textarea,button.rec-lens,dialog.recap,.rec-frame,.rec-jump,.rec-social-shot').count(),0);
   assert.equal(await page.evaluate(()=>sessionStorage.v4),undefined);
 }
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
   console.log('SYNTHETIC PAPER UI PASS · SQLite 4 complete sessions, 2+2, 120 ratings, 120 roster entries including skips, 12 cards, 10 relays, 2 direct advances, 4 locked texts, 4 evaluations, 12 comparisons, 4 summaries');
 }else console.log('SYNTHETIC UI PASS',arms);
 const edges=await Promise.allSettled([4,5].map(walkthrough));
 for(const r of edges)if(r.status==='rejected')console.error(paper?brief(r.reason):r.reason);
 assert(edges.every(r=>r.status==='fulfilled'));
 assert.deepEqual(errors,[]);
 console.log('SYNTHETIC UI PASS · 2 additional sessions, no activity and interrupted activity, both completed roster then bypassed comparison');
}finally{await browser?.close();child.kill()}
