// Self-contained SYNTHETIC walkthrough. Build cards in memory, never open a database.
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
assert(!process.env.S2_RELEASE && !process.env.S2_PREVIEW,'SYNTHETIC only');
const {fresh,change,cfg,labs,paperDocuments,rehearsalScores}=await import('./engine.mjs');
assert.equal(cfg.source_status,'SYNTHETIC');
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8').replace(/^\uFEFF/,'');
const json=o=>JSON.stringify(o).replaceAll('<','\\u003c');
const {items,choices}=paperDocuments();
const ratings='453342244343333154521444453235'.split('');
assert.equal(items[27],'给高中生上课');
ratings[27]=String(choices.indexOf('不喜欢')+1);
assert.equal(ratings[27],'2');
assert.equal(ratings.length,30);
const scores=rehearsalScores(ratings);
const book={GAME:{},SCENARIO:{}};
for(const [eventIndex,task] of cfg.tasks.entries()){
 for(const {activity_id:id} of task.options){
  for(const arm of Object.keys(book)){
   const state=Object.assign(fresh(),{stage:'task',arm,eventIndex});
   const act=(action,p={})=>change(state,{action,rev:state.rev,eventIndex,...p});
   act('ready');act('visible',{id});
   if(arm==='GAME')act('approached',{id});
   act('open',{id});act('confirm',{id});act('plan',{value:'A'});
   for(const [step,row] of labs[id].routes.AX.steps.entries()){
    if(step===2){act('feedback');act('adapt',{value:'X'})}
    act('step',{step,answer:row.valid[0]});
   }
   act('display');act('finish');
   const [card]=state.cards;
   assert.equal(card.activity_id,id);
   assert.equal(card.recap.frames.length,3);
   assert.equal(card.actor,arm==='GAME'?'participant':'system');
   book[arm][id]={...card,id:'SYNTHETIC-'+id};
  }
 }
}
assert.equal(Object.keys(book.GAME).length,12);
const index=read('index.html'), forms=read('forms.js');
function cut(src,start,end){
 const i=src.indexOf(start),j=src.indexOf(end,i+start.length);
 assert(i>=0&&j>i,'Missing section '+start);
 return src.slice(i,j);
}
const header=cut(index,'<header>','<div id="stage">')
 .replace(/<small class="synthetic">.*?<\/small>/,'<small class="synthetic">SYNTHETIC　P6 试看　虚构示例，不保存</small>');
const css=[...index.matchAll(/<link rel="stylesheet" href="\/([\w.-]+\.css)"\s*\/>/g)].map(m=>read(m[1])).join('\n');
assert(css.includes('.cmp-pair'));
const code=['scene','stations','craft','social','tech'].map(k=>read(k+'.js'));
code.push(cut(forms,'function recapPicture(','function journey(')
 +cut(forms,'const interests=','function review(')
 +cut(forms,'const compareGuide','function research('));
const config=json({source:'SYNTHETIC',tasks:cfg.tasks,labs,docs:{items,choices}});
const page=`<!doctype html><html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'">
<title>P6 兴趣对照　离线试看</title>
<style>${css}
#foot{flex-wrap:wrap;gap:8px}
#foot select{font:inherit;padding:5px;border:1px solid #91b3b4;border-radius:7px;background:white;color:#123740}
#foot button{font-size:14px;padding:7px 12px}
#foot small{margin-right:auto}
</style></head><body><main>${header}
<div id="stage"></div><article id="app" tabindex="-1"></article>
<footer id="foot"><small id="kind"></small>
<label>虚构经历 <select id="samples" aria-label="选择虚构经历"><option value="">两段示例</option></select></label>
<button id="switchArm" type="button">切换组别</button><button id="again" type="button">重新试看</button></footer>
</main>
${code.map(x=>'<script>\n'+x+'\n</script>').join('\n')}
<script>
const $=id=>document.getElementById(id),app=$('app');
const esc=t=>String(t??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const c=${config}, samples=${json(book)}, ratings=${json(ratings)}, scores=${json(scores)}, navigating=false;
let s,data={},arm='GAME';
for(const card of Object.values(samples.GAME))$('samples').add(new Option(card.title,card.activity_id));
function show(){
 data={};
 document.body.className=s.stage;
 $('stage').textContent=s.stage==='compare'?'兴趣对照':'我的总结';
 $('kind').textContent=(arm==='GAME'?'游戏组':'情境组')+'　仅供试看，刷新即清空';
 $('switchArm').textContent=arm==='GAME'?'切到情境组':'切到游戏组';
 app.innerHTML=s.stage==='compare'?comparePage():takeawayPage();
 if($('endTakeaway'))$('endTakeaway').textContent='重新试看';
 if($('saveCompare')&&s.index+1<s.cards.length)$('saveCompare').textContent='下一段 →';
 const note=app.querySelector('.cmp-nav small');
 if(note&&s.stage==='compare')note.textContent='选项可留空，再点一次可取消。离线试看不会保存。';
 window.scrollTo(0,0);
}
function reset(){
 const id=$('samples').value;
 s={stage:'compare',arm,index:0,cards:(id?[id]:['K25','K72']).map(k=>samples[arm][k]),ratings,scores,insights:[]};
 show();
}
function act(action,p={}){
 if(action==='takeaway')return reset();
 if(action!=='compare'||s.stage!=='compare'||p.cardId!==s.cards[s.index].id)return;
 s.insights.push({cardId:p.cardId,...p.values});
 if(++s.index===s.cards.length)s.stage='takeaway';
 show();
}
$('switchArm').onclick=()=>{arm=arm==='GAME'?'SCENARIO':'GAME';reset()};
$('samples').onchange=reset;$('again').onclick=reset;
reset();
</script></body></html>`;
assert.doesNotMatch(page,/\b(?:localStorage|sessionStorage|XMLHttpRequest|indexedDB|WebSocket|sendBeacon)\b|\bfetch\s*\(|<script[^>]+\bsrc=/i);
writeFileSync(new URL('../../01_P6兴趣对照_离线试看.html',import.meta.url),page.replace(/^[ \t]+$/gm,''));
console.log('SYNTHETIC offline interest preview · 12 activities × 2 conditions');
