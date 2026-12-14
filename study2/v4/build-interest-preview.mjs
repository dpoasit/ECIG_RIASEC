// Self-contained SYNTHETIC walkthrough. Build cards in memory, never open a database.
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
assert(!process.env.S2_RELEASE && !process.env.S2_PREVIEW,'SYNTHETIC only');
const {fresh,change,cfg,labs,paperDocuments,rehearsalScores,activityProfile,roster,rosterScores}=await import('./engine.mjs');
assert.equal(cfg.source_status,'SYNTHETIC');
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8').replace(/^\uFEFF/,'');
const json=o=>JSON.stringify(o).replaceAll('<','\\u003c');
const {items,choices,'04':instructions}=paperDocuments();
const ratings='453342244343333154521444453235'.split('');
assert.equal(items[27],'给高中生上课');
ratings[27]=String(choices.indexOf('不喜欢')+1);
assert.equal(ratings[27],'2');
assert.equal(ratings.length,30);
const scores=rehearsalScores(ratings);
// Separate, deliberately fixed examples. Neither series uses the route, group,
// confirmed steps or any actual participant's answers.
const examples={R:'13211',I:'32243',A:'33313',S:'34334',E:'01231',C:'23212'};
const rosterValues=Array(30);
for(const [code,answers] of Object.entries(examples)){
 const choices=roster.groups.flatMap(g=>g.items).filter(it=>it.code===code);
 assert.equal(choices.length,5);
 choices.forEach(({id},i)=>rosterValues[id]=answers[i]);
}
const rosterTotals=rosterScores(rosterValues);
assert.deepEqual(rosterTotals,[8,14,13,17,7,10]);
const book={GAME:{},SCENARIO:{}};
const standard=['K42','K25','K49'];
const routes=cfg.tasks.map(t=>t.options.map(o=>o.activity_id));
assert.equal(new Set(routes.flat()).size,12);
assert.equal(cfg.relay.length,3);
// Rebuild each example through the same decisions and two help steps as the
// actual task. The chooser never splices a different ending onto a stored card.
for(const path of ['AX','AY','BX','BY'])for(const pattern of ['LRL','RLR','---'])for(const replacement of ['',...routes.flat()]){
 const ids=routes.map((group,i)=>group.includes(replacement)?replacement:standard[i]);
 for(const arm of Object.keys(book)){
  const state=Object.assign(fresh(),{stage:'task',arm,ratings,scores,baseline:ratings});
  for(const [eventIndex,id] of ids.entries()){
   assert.equal(state.eventIndex,eventIndex);
   const act=(action,p={})=>change(state,{action,rev:state.rev,eventIndex,...p});
   act('ready');
   for(const item of routes[eventIndex])act('visible',{id:item});
   const alternative=routes[eventIndex].find(k=>k!==id);
   if(arm==='GAME')act('approached',{id:alternative});
   act('open',{id:alternative});act('back');
   if(arm==='GAME')act('approached',{id});
   act('open',{id});act('confirm',{id});act('plan',{value:path[0]});
   for(const [step,row] of labs[id].routes[path].steps.entries()){
    if(step===2){act('feedback');act('adapt',{value:path[1]})}
    act('step',{step,answer:row.valid[0]});
   }
   act('display');
   const pick=pattern[eventIndex]==='-'?null:pattern[eventIndex];
   const answers=pick?cfg.relay[eventIndex][pick].steps.map(row=>row.correct):[];
   if(pick){
    assert.equal(answers.length,2);
    act('helpPick',{value:pick});
    for(const [step,answer] of answers.entries())act('helpStep',{step,answer});
    act('helpDisplay');
   }
   act('finish');
   const card=state.cards[eventIndex];
   assert.deepEqual(card.relay,{offered:true,pick,answers,shown:!!pick});
   assert.equal(card.activity_id,id);
   assert.equal(card.recap.plan+card.recap.change,path);
   assert.equal(card.recap.frames.length,3);
   assert.equal(card.actor,arm==='GAME'?'participant':'system');
   card.id='SYNTHETIC-'+id;
  }
  assert.equal(state.stage,'roster');
  const send=(action,p)=>change(state,{action,rev:state.rev,...p});
  for(const group of roster.groups.keys())send('rosterShown',{group});
  send('roster',{values:rosterValues});
  assert.equal(state.stage,'review');
  assert.deepEqual(state.rosterValues,rosterValues);
  assert.deepEqual(state.rosterScores,rosterTotals);
  const profile=activityProfile(state);
  assert.deepEqual(profile.map(row=>row.code),[...'RIASEC']);
  assert.deepEqual(profile.flatMap(row=>row.finished).sort(),ids.slice().sort());
  book[arm][path+pattern+replacement]={cards:state.cards,profile};
 }
}
const index=read('index.html'), forms=read('forms.js');
function cut(src,start,end){
 const i=src.indexOf(start),j=src.indexOf(end,i+start.length);
 assert(i>=0&&j>i,'Missing section '+start);
 return src.slice(i,j);
}
const header=cut(index,'<header>','<div id="stage">')
 .replace(/<small class="synthetic">.*?<\/small>/,'<small class="synthetic">SYNTHETIC　P9 问卷、分工和经历均为虚构示例，不计时、不保存</small>');
assert(header.includes('SYNTHETIC　P9'));
const css=[...index.matchAll(/<link rel="stylesheet" href="\/([\w.-]+\.css)"\s*\/>/g)].map(m=>read(m[1])).join('\n');
assert(css.includes('.cmp-pair'));
const code=['scene','stations','craft','social','tech'].map(k=>read(k+'.js'));
code.push(cut(forms,'function recapPicture(','function research('));
const config=json({source:'SYNTHETIC',tasks:cfg.tasks,relay:cfg.relay,labs,roster,docs:{items,choices,'04':instructions},times:{review:240}});
const page=`<!doctype html><html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'">
<title>P9 兴趣对照　离线试看</title>
<style>${css}
#foot{flex-wrap:wrap;gap:8px 14px;font-size:14px}
#foot label{white-space:nowrap}
#foot select{font:inherit;padding:5px;border:1px solid #91b3b4;border-radius:7px;background:white;color:#123740}
#foot button{font-size:14px;padding:7px 12px}
#foot small{margin-right:auto;font-size:14px}
</style></head><body><main>${header}
<div id="stage"></div><article id="app" tabindex="-1"></article>
<footer id="foot"><small id="kind"></small>
<label>示例 <select id="samples" aria-label="选择虚构经历"><option value="">三段默认经历</option></select></label>
<label>三段做法 <select id="routeSamples" aria-label="每段任务先选哪种做法、再选哪种调整">
<option value="AX">先选①，再选①</option><option value="AY">先选①，再选②</option>
<option value="BX">先选②，再选①</option><option value="BY">先选②，再选②</option></select></label>
<label>三次接力 <select id="relaySamples" aria-label="选择接力示例"><option value="LRL">左、右、左</option><option value="RLR">右、左、右</option><option value="---">都不接</option></select></label>
<button id="switchArm" type="button">切换组别</button><button id="again" type="button">重新试看</button></footer>
</main>
${code.map(x=>'<script>\n'+x+'\n</script>').join('\n')}
<script>
const $=id=>document.getElementById(id),app=$('app');
const esc=t=>String(t??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const c=${config}, samples=${json(book)}, ratings=${json(ratings)}, scores=${json(scores)}, navigating=false;
const trialRosterAnswers=${json(rosterValues)},trialRosterTotals=${json(rosterTotals)};
let s,data={},arm='GAME';
for(const task of c.tasks){
 const group=document.createElement('optgroup');
 group.label=task.place;
 for(const o of task.options)group.append(new Option(o.title,o.activity_id));
 $('samples').append(group);
}
const license=()=>'';
const btn=(text,fn,cls='')=>'<button type="button" class="'+esc(cls)+'" onclick="'+esc(fn)+'">'+esc(text)+'</button>';
const go=(text,action)=>btn(text,'act('+JSON.stringify(action)+')','primary');
function show(){
 data={};
 document.body.className=s.stage;
 $('stage').textContent={review:'04　回看经历',compare:'04　兴趣对照',takeaway:'04　我的总结',reflection:'05　下一步'}[s.stage];
 $('kind').textContent=(arm==='GAME'?'游戏组':'情境组')+' · 切换会重置';
 $('switchArm').textContent=arm==='GAME'?'切到情境组':'切到游戏组';
 app.innerHTML=s.stage==='review'?review():s.stage==='compare'?comparePage():s.stage==='takeaway'?takeawayPage():
  '<h1>试看结束</h1><p>正式流程接下来会收起对照和总结，进入第 05 步独立写作。离线示例到这里结束，没有创建场次或保存回答。</p>'+
  btn('从头再看','reset()','primary');
 const routeNote=app.querySelector('.route-actions small');
 if(routeNote)routeNote.textContent='点上方步骤查看另一种做法。要更换整段经历，请用下方菜单。';
 if($('endTakeaway'))$('endTakeaway').textContent='看看下一步 →';
 if($('saveCompare')&&s.index+1<s.cards.length)$('saveCompare').textContent='下一段 →';
 const note=app.querySelector('.cmp-nav small');
 if(note&&s.stage==='compare')note.textContent='选项可留空，再点一次可取消。离线试看不会保存。';
 if(note&&s.stage==='takeaway')note.textContent='正式流程接下来会收起这些内容，进入独立写作。这里仅演示，不会收集文字。';
 window.scrollTo(0,0);
}
function reset(point){
 const id=$('samples').value;
 const {cards,profile}=samples[arm][$('routeSamples').value+$('relaySamples').value+id];
 const current=app.querySelector('.record[data-episode]:not([hidden])');
 const keep=point&&current?cards.findIndex(card=>card.id===current.dataset.episode):-1;
 const target=keep>=0?keep:id?cards.findIndex(card=>card.activity_id===id):0;
 s={stage:'review',arm,index:0,cards,cardCount:cards.length,profile,ratings,scores,
    rosterValues:[...trialRosterAnswers],rosterScores:[...trialRosterTotals],insights:[]};
 show();
 if(id||point)jumpToRecord(target);
 if(point)openFork(target,point);
}
function act(action,p={}){
 if(action==='branchShown'||action==='picture'||action==='reviewVisible'||action==='ready')return;
 if(action==='write'&&s.stage==='review'){s.stage='compare';s.index=0;return show()}
 if(action==='takeaway'&&s.stage==='takeaway'){s={stage:'reflection'};return show()}
 if(action!=='compare'||s.stage!=='compare'||p.cardId!==s.cards[s.index].id)return;
 s.insights.push({cardId:p.cardId,...p.values});
 if(++s.index===s.cards.length)s.stage='takeaway';
 show();
}
$('switchArm').onclick=()=>{arm=arm==='GAME'?'SCENARIO':'GAME';reset()};
$('samples').onchange=()=>reset();
$('routeSamples').onchange=()=>{
 const first=s.cards?.[0]?.recap.plan;
 reset(first===$('routeSamples').value[0]?'change':'plan');
};
$('relaySamples').onchange=()=>reset($('relaySamples').value==='---'?'activity':'relay');
$('again').onclick=()=>reset();
reset();
</script></body></html>`;
assert.doesNotMatch(page,/\b(?:localStorage|sessionStorage|XMLHttpRequest|indexedDB|WebSocket|sendBeacon)\b|\bfetch\s*\(|<script[^>]+\bsrc=/i);
writeFileSync(new URL('../../01_P9兴趣对照_离线试看.html',import.meta.url),page.replace(/^[ \t]+$/gm,''));
console.log('SYNTHETIC P9 offline interest preview · fixed fictional roster · 12 activities × 2 conditions × 4 routes × 3 relay examples');
