// Matched scenes, previously opened opportunities and work handed to later decks.
// A visual preview is local to this document; it has no session or allocation.
let previewMode=false, deckKey='', facing=1, walkingTo=null, heldDir=0, priorTime=0;
const targetX=i=>12.5+25*i;
const clamp=(v,low,high)=>Math.min(high,Math.max(low,v));
const stationNear=i=>Math.abs(x-targetX(i))<=9;
const deckId=()=>s.id+'-'+s.eventIndex+'-'+s.stage;
const story=()=>c.tasks[s.eventIndex];
const course=['供能舱','物资码头','交接塔'];
const lantern='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 12h17m-6-6 6 6-6 6"/></svg>';
function homePage(status) {
  const startLabel=fieldMode?'开始':studentEntry?'开始演练':'开始完整演练';
  return `<div class="opening">
    <div class="poster" aria-hidden="true">${arkScene(0,'cover').replace('<svg ','<svg preserveAspectRatio="xMidYMid slice" ')}</div>
    <div class="titles">
      <div class="overline">TIDAL ARK　 /　潮港日志</div>
      <h1>潮汐方舟</h1>
      <p>今天傍晚，方舟要离开这座海港。<br>修好主灯，装上补给，告诉接班的人该怎么走。${c.delivery==='PAPER'?'<br>请先阅读并签署现场纸质同意书。':''}</p>
      ${status.available?'<button class="launch" onclick="startSession()">'+startLabel+' '+lantern+'</button>':'<p class="block-note">'+esc(status.reason)+'</p>'+btn("刷新状态","location.reload()","launch")}
    </div>
    <div class="routeLine">${course.map((p,i)=>'<span><i>0'+(i+1)+'</i>'+p+'</span>').join('<em></em>')}</div>
    </div>
    ${fieldMode || studentEntry ? "" : `<div class="shortcuts">
      <div><b>仅预览任务</b><p>跳过问卷和分组，不计时，不保存记录。</p></div>
      <div>${btn('预览情境组',"preview('SCENARIO')","quick")}${btn('预览游戏组',"preview('GAME')","quick")}</div>
    </div>`}`;
}
function preview(arm,index=0,voyage=[]) {
  if(fieldMode||key||navigating||role||c.source!=='SYNTHETIC')return;
  previewMode=true;
  s={id:'preview-'+arm,arm,stage:'task',voyage,eventIndex:index,step:0,answers:[],helpAnswers:[],helpPick:null,helpDisplayed:false,budget:1,visited:[],approached:[],seen:[],rev:0};
  deckKey='';
  render();
}
function previewTools(){
  return '<small>任务预览 v4.2 · 不保存</small><div class="peek">'+
    '<select id="previewCourse" aria-label="跳到任务" onchange="preview(s.arm,Number(this.value))">'+course.map((v,i)=>'<option value="'+i+'" '+(s.eventIndex===i?'selected':'')+'>0'+(i+1)+' · '+v+'</option>').join('')+'</select>'+
    btn('重看本段','preview(s.arm,s.eventIndex,s.voyage)')+
    btn(s.arm==='GAME'?'切到情境组':'切到游戏组',"preview(s.arm==='GAME'?'SCENARIO':'GAME',s.eventIndex,s.voyage)")+
    btn('回首页',"location.replace('/')")+'</div>';
}
function previewAct(action,p){
  if(!previewMode||key)return;
  if(action==='open') { s.open=p.id; if(!s.visited.includes(p.id)) s.visited.push(p.id); }
  else if(action==='back') s.open=null;
  else if(action==='confirm') { s.chosen=p.id;s.budget=0; }
  else if(action==='plan') s.plan=p.value;
  else if(action==='adapt') s.change=p.value;
  else if(action==='step'&&p.step===s.step&&s.step<3) { s.answers.push(p.answer);s.step++; }
  else if(action==='helpPick'&&s.step===3&&!s.helpPick){s.helpPick=p.value;}
  else if(action==='helpStep'&&s.helpPick&&s.helpAnswers.length===p.step){
    if(c.relay[s.eventIndex][s.helpPick].steps[p.step].correct!==p.answer)return;
    s.helpAnswers.push(p.answer);s.helpDisplayed=s.helpAnswers.length===2;
  }
  else if(action==='finish'){
    if(s.eventIndex<2){
      const v=[...s.voyage];
      if(s.chosen&&s.step===3)v.push({activity_id:s.chosen,plan:s.plan,change:s.change,answers:s.answers.slice(),relay:{offered:true,pick:s.helpPick,answers:s.helpAnswers.slice(),shown:s.helpDisplayed}});
      return preview(s.arm,s.eventIndex+1,v);
    }
    app.innerHTML='<div class="preview-end"><div class="overline">航程结束</div><h1>任务预览已结束</h1><p>预览不会生成问卷、分配或经历记录。</p>'+
      btn('回首页',"location.replace('/')","launch")+btn('查看另一组',"preview(s.arm==='GAME'?'SCENARIO':'GAME')","quick")+'</div>';
    $('foot').innerHTML='';return;
  }else return;
  render();
}
function onStageStart(){
  heldDir=0; walkingTo=null; priorTime=0;
  if(deckKey!==deckId()){
    deckKey=deckId();x=50;facing=1;
  }
}
function practice(){return act('practice',{arm:s.arm,part:s.practice})}
function training(g){
  const step=s.practice;
  const tasks=[
    ['熟悉一下操作',g?'沿甲板左右移动，到发光标记附近查看。可以点地面行走，也可以按住 ← → 或 A D。':'点场景中发光的标记，查看相应地点。各处都可以反复查看。'],
    ['找到练习台',g?'点地面或用方向键走到右侧练习台附近，再按 E 或点标记。':'点右侧练习台的标记，打开详情。'],
    ['试试返回场景','现在只是在看介绍，还没选定活动。点「返回场景」试试。'],
    ['选定练习任务','这次请确认放置杯子。航程中，每段先选一项主要工作。确认后就不能换了。'],
    ['把杯子放入托盘',g?'先点杯子，再点托盘。这次由你亲手操作。':'看系统将杯子放入托盘，然后继续。']
  ];
  const cup='<svg aria-hidden="true" width="84" height="78" viewBox="0 0 90 76"><path fill="none" stroke="#e3ab68" stroke-width="7" d="M64 17Q96 10 80 39Q77 45 63 44"/><path fill="#f3e4b9" d="M8 12H70L65 55Q63 65 54 65H22Q13 65 12 53Z"/><path fill="#47a79c" d="M10 30H68L66 45H11Z"/><ellipse fill="#975f3e" cx="39" cy="12" rx="31" ry="6" stroke="#fff3c9" stroke-width="4"/></svg>';
  let scene=step===0?'<div class="lesson-intro"><div>'+arkHero()+'</div><div><b>先在练习台试一次</b><p>练习不计时。每段最多 '+c.times.task/60+' 分钟。每段从四件事里选一件，遇到问题再调整。完成后还可以接手一件同伴的工作，沿用本段剩余时间。可提前结束某段或退出。</p>'+btn("开始练习","practice()","launch")+'</div></div>':
    step===1?`<div class="deck training-deck" id="map"><div id="track" class="track"><div class="art">${arkScene(0,'training')}</div><button class="poi" id="bench" style="left:62.5%" onclick="event.stopPropagation();visit(2)"><span>练习台</span><i></i></button>${g?robot():''}</div></div>`:
    step===4?`<div class="traydesk"><div class="cuparea">${g?'<button id="cup" aria-label="拿起杯子" onclick="liftCup()">'+cup+'</button>':'<span id="cup">'+cup+'</span>'}<button id="tray" ${g?'onclick="putCup()"':'disabled'}>托盘</button></div><span id="cupHint" role="status">${g?'先拿起杯子':'系统演示中…'}</span></div>`:
    '<div class="lesson-intro"><div>'+cup+'</div><div><b>练习台 · 放置杯子</b><p>把桌上的杯子移到托盘上。</p>'+btn(step===2?'返回场景':'确认活动','practice()','launch')+'</div></div>';
  return `<div class="lesson"><div class="overline">操作练习　 /　0${step+1}　共 5 步</div><h1>${tasks[step][0]}</h1><p>${tasks[step][1]}</p>${scene}</div>`;
}
function liftCup(){
  $('cup').setAttribute('aria-pressed','true');
  $('cupHint').textContent='现在点右边的托盘。';
}
function putCup(){
  if(!$('cup').getAttribute('aria-pressed')){ $('cupHint').textContent='请先点左边的杯子。'; return; }
  $('cup').disabled=$('tray').disabled=true;
  demoCup();
}
function demoCup(){
  const el=$('cup');
  el.classList.add('place');
  setTimeout(()=>{
    if(!el.isConnected)return;
    $('cupHint').innerHTML='已放入托盘。　'+btn('开始第一段','practice()','launch');
  },920);
}
function robot(){return '<div id="bot" aria-hidden="true"><div>'+arkHero()+'</div></div>'}
function quitLeg(){
  if(confirm(s.eventIndex===2?(previewMode?'提前结束这一段并结束预览吗？':'提前结束这一段并进入分工吗？未完成的步骤不会记为完成。'):'提前结束这一段并进入下一段吗？无法返回。'))act('finish');
}
function play(){
  const g=s.arm==='GAME';
  if(s.stage==='tutorial')return training(g);
  const t=story(),idx=s.eventIndex,chosen=s.chosen,done=s.step===3,o=t.options.find(a=>a.activity_id===(chosen||s.open));
  let intro='<div class="mission-head"><div class="mission-title"><div class="overline">0'+(idx+1)+' / 03　'+t.place+'　'+t.time+'</div><h1>'+t.title+'</h1></div><div class="sceneText">'+(s.previousStatus==='到时'?'<strong>上一段时间已到。</strong>':'')+(done?'主要工作已完成。你可以帮同伴，也可以直接继续。':t.shared_goal)+'</div><div class="energy" data-budget="'+s.budget+'">'+(s.budget?'先选 <b>'+s.budget+'</b> 项活动':done?'主要工作已完成':'已选定活动')+'</div></div>';
  const help=g?'点地面或按 ← → 移动，靠近按 E 或点标记。':'点发光标记查看，确认活动后再选方案。';
  let body;
  if(chosen){
    body=stationHTML(o);
  } else {
    const overlay=o?detailView(o,t):'';
    body=`<div class="deck ${g?'walk':'direct'}" id="map">
      <div id="track" class="track" ${o?'inert':''}>
        <div class="art">${arkScene(idx)}</div>
        ${t.options.map((a,i)=>`<button type="button" id="${a.activity_id}" class="poi" data-index="${i}" style="left:${targetX(i)}%" onclick="event.stopPropagation();visit(${i})"><span>${a.station}</span><i></i></button>`).join('')}
        ${g?robot():''}
      </div>
      ${g&&!o?'<button class="sail west" aria-label="向左走" onclick="event.stopPropagation();walkBy(-1)">‹</button><button class="sail east" aria-label="向右走" onclick="event.stopPropagation();walkBy(1)">›</button>':''}
      ${overlay}
    </div>`;
  }
  const deciding=chosen&&(!s.plan||(s.step===2&&!s.change));
  const strip=chosen?(deciding?'两种做法都能继续，选你想试的那一种。':g?'做完这一步，再点右边的按钮确认。':'看完演示，再点右边的按钮继续。'):o?'还没选定，可以返回看看其他做法。':help;
  const path=!chosen&&!o?`<div class="exploreCount" role="status">已查看 ${s.visited.length} / 4 <span>· 可反复查看</span></div>`:'';
  return intro+(chosen?"":logStrip(t))+body+(done?'':'<div class="ship-controls"><div id="helm">'+strip+'</div>'+path+btn('提前结束本段','quitLeg()','minor')+'</div>');
}
// The horizontal camera crops only the GAME deck. World and object coordinates
// stay identical. A hotspot is observed in the viewport separately from approach.
let sentNear = new Set();
function refreshMarkers(){
  if(!$('map')||s.open||s.chosen)return;
  const training=s.stage==='tutorial',g=s.arm==='GAME';
  const opts=training?[{activity_id:'bench',station:'练习台'}]:story().options;
  for(const [j,a] of opts.entries()){
    const i=training?2:j,el=$(a.activity_id);
    if(!el)continue;
    const near=stationNear(i);
    const known=!g||near||training||s.visited?.includes(a.activity_id);
    el.classList.toggle('near',g&&near);
    el.classList.toggle('known',known);
    el.classList.toggle('looked',!!s.visited?.includes(a.activity_id));
    el.setAttribute('aria-label',known?'查看'+a.station:'走向标记 '+(i+1));
    if(g&&near&&!training&&!previewMode&&s.deadline&&!document.hidden&&!sentNear.has(a.activity_id)&&!s.approached.includes(a.activity_id)){
      sentNear.add(a.activity_id);
      act('approached',{id:a.activity_id},true);
    }
  }
  if($('helm')&&g){
    const i=story().options.findIndex((_,i)=>stationNear(i));
    $('helm').textContent=i<0?'点地面或按 ← → 移动，靠近后按 E 或点标记。':'已到'+story().options[i].station+'附近。按 E 或点标记查看，也可继续走。';
  }
}
function locate(){
  const track=$('track'),bot=$('bot');
  if(!bot||!track)return;
  bot.style.left=x+'%';
  bot.style.setProperty('--f',facing);
  if(s.stage==='task' && !s.open){
    const scene=$('map');
    const offset=clamp(x*track.offsetWidth/100-scene.clientWidth/2,0,track.offsetWidth-scene.clientWidth);
    track.style.transform='translate3d('+-offset+'px,-64%,0)';
    scene.querySelector('.west').disabled=x<=4;
    scene.querySelector('.east').disabled=x>=96;
  }
  refreshMarkers();
}
function runFrame(now){
  const bot=$('bot');
  if(!bot||s.paused||s.open||document.hidden){heldDir=0;walkingTo=null;priorTime=0;moving=false;bot?.classList.remove('walking');return;}
  const dt=priorTime?Math.min(50,now-priorTime):16;
  priorTime=now;
  const dx=heldDir?heldDir*100:walkingTo==null?0:walkingTo-x;
  if(dx!==0)facing=Math.sign(dx);
  const next=clamp(x+Math.sign(dx)*Math.min(Math.abs(dx),.025*dt),4,96);
  if(Math.abs(x-next)<.001){
    bot.classList.remove('walking');moving=false;priorTime=0;walkingTo=null;return;
  }
  x=next;bot.classList.add('walking');locate();
  moving=requestAnimationFrame(runFrame);
}
function walkTo(value){
  if(!$('bot')||s.open||s.paused)return;
  walkingTo=clamp(value,4,96);
  if(!moving)moving=requestAnimationFrame(runFrame);
}
function walkBy(d){walkTo(x+d*20)}
function visit(i) {
  if(s.open||s.chosen||s.paused||navigating)return;
  if(s.arm==='GAME'&&!stationNear(i))return walkTo(targetX(i));
  if(s.stage==='tutorial')return practice();
  const id=story().options[i].activity_id;
  if(!previewMode){
    if(!s.deadline)act('ready',{},true);
    if(!s.seen.includes(id))act('visible',{id},true);
    if(s.arm==='GAME'&&!s.approached.includes(id))act('approached',{id},true);
  }
  return act('open',{id});
}
function bindGame(){
  moving=false;
  sentNear.clear();
  if(s.stage==='tutorial'&&s.practice===4&&s.arm!=='GAME')demoCup();
  if(s.stage==='task'&&s.chosen){
    bindStation();
    return;
  }
  if(s.open){
    app.querySelector('.detail button')?.focus({preventScroll:true});return;
  }
  if(!$('map'))return;
  if($('bot')){
    $('map').onclick=e=>{
      if(e.target.closest('button'))return;
      const rect=$('track').getBoundingClientRect();
      walkTo(100*(e.clientX-rect.left)/rect.width);
    };
    locate();
  } else refreshMarkers();
}
addEventListener('resize',()=>{if($('bot')&&!s.open)locate()});
addEventListener('keydown',e=>{
  if(document.querySelector("dialog[open]"))return;
  if(!s||s.paused||role||e.ctrlKey||e.metaKey||e.altKey||e.target.closest('input,textarea,select'))return;
  if(e.key==='Escape'&&s.stage==='task'&&s.open&&!s.chosen){e.preventDefault();act('back');return;}
  if(!$('bot')||s.open||s.chosen)return;
  const k=e.key.toLowerCase();
  if(k==='e'&&!e.repeat){e.preventDefault();document.querySelector('.poi.near')?.click();return;}
  const d=({arrowleft:-1,arrowright:1,a:-1,d:1})[k];
  if(!d)return;
  e.preventDefault();heldDir=d;walkTo(x+3*d);
});
addEventListener('keyup',e=>{
  if(['a','d','arrowleft','arrowright'].includes(e.key.toLowerCase())){
    if(heldDir&&moving)walkingTo=clamp(x+heldDir*2.4,4,96);heldDir=0;
  }
});
addEventListener('blur',()=>{heldDir=0;walkingTo=null});

// The deck log only reveals material already inspected or actually shown.
// A prior work product is optional to revisit. It never locks a future route.
function detailView(o,t){
  const lab=c.labs[o.activity_id],j=t.options.indexOf(o);
  return '<div class="focus-layer"><div class="detail" role="group" aria-label="活动详情">'+
   '<div class="scope">'+closeup(s.eventIndex,j)+'</div><div class="details-text">'+
   '<div class="overline">'+esc(o.station)+'　/　这里需要你做什么</div><h2>'+esc(o.title)+'</h2>'+
   '<p>'+esc(lab.clue)+'</p><p>'+esc(lab.goal)+'</p>'+
   '<div class="paths">你可以　'+esc(lab.plans.A.title)+'　或　'+esc(lab.plans.B.title)+'</div>'+
   '<p class="cost">主要工作只能选一件，确认后不能换。做完还可以帮同伴。</p>'+
   '<div class="commit">'+btn('返回比较',"act('back')","quick")+btn('看看材料','inspectBench()','quick')+btn('确认活动',"act('confirm',{id:s.open})","launch")+'</div></div></div></div>';
}
function logStrip(t){
  const v=s.voyage||[];
  const now=v.find(a=>c.tasks[s.eventIndex-1]?.options.some(o=>o.activity_id===a.activity_id));
  const cue=now?.relay?.shown?c.relay[s.eventIndex-1][now.relay.pick].result:now?c.labs[now.activity_id].routes[now.plan+now.change].result:[
    "船长来电　“灯一直在闪，先把灯修好。”",
    "码头来电　“今天人手不够，怎么把货送上船？”",
    "驾驶台来电　“出港前，先查清哪条路能走。”"
  ][s.eventIndex];
  return '<div class="dock-log"><span class="pulse"></span><div>'+(now?'<b>上一段传来　</b>':'')+esc(cue)+'</div>'+
    (v.length?btn('查看结果 · '+v.length,'openLedger(true)','log-btn'):'')+
    (s.visited.length>0?btn('比较做法 · '+s.visited.length,'openLedger(false)','log-btn'):'<span class="muted-note">查看后可以比较</span>')+'</div>';
}
function openLedger(past){
  if(s.stage!=='task'||s.chosen||s.paused||app.querySelector('dialog'))return;
  heldDir=0;walkingTo=null;
  const d=document.createElement("dialog");
  d.className="ledger";
  d.setAttribute('aria-label',past?'之前的结果':'已查看的线索');
  d.innerHTML='<div class="bookhead"><div class="overline">航行日志　/　'+(past?'之前的结果':'已查看的线索')+'</div>'+
    btn('返回现场','this.closest("dialog").close()','quick')+'</div><div class="bookbody"></div>';
  d.onclose=()=>d.remove();
  app.appendChild(d);
  const body=d.querySelector('.bookbody');
  if(past){
    const show=i=>{
      const u=s.voyage[i],id=u.activity_id;
      const ctx=labContext(u,true), lib=ArkLab[labKey(id)];
      body.innerHTML='<div class="bookmarks">'+s.voyage.map((a,k)=>{
        const name=c.tasks.flatMap(t=>t.options).find(o=>o.activity_id===a.activity_id).title;
        return '<button class="quick" aria-pressed="'+(i===k)+'">'+esc(name)+'</button>';
      }).join('')+'</div><div class="archive">'+lib.html(ctx)+'</div><p>'+esc(ctx.route.result)+'</p>'+(u.relay?.shown?'<p>'+esc(c.relay[c.tasks.findIndex(t=>t.options.some(o=>o.activity_id===id))][u.relay.pick].result)+'</p>':'');
      body.querySelectorAll(".bookmarks button").forEach((el,k)=>el.onclick=()=>show(k));
      const root=body.querySelector('.archive');
      ctx.active=()=>root.isConnected&&!document.hidden;
      lib.mount(root,ctx);
      if(!previewMode)act("archive",{id},true);
    };
    show(s.voyage.length-1);
  }else {
    body.innerHTML='<div class="notes">'+story().options.filter(o=>s.visited.includes(o.activity_id)).map(o=>{
      const lab=c.labs[o.activity_id];
      return '<div><small>'+esc(o.station)+'</small><b>'+esc(o.title)+'</b><p>'+esc(lab.clue)+'</p><p>'+esc(lab.goal)+'</p><span>'+esc(lab.plans.A.title)+'　/　'+esc(lab.plans.B.title)+'</span></div>';
    }).join('')+'</div><small>回到现场，在相应地点确认你选定的活动。阅读期间计时继续。</small>';
    if(!previewMode)act("compare",{},true);
  }
  d.showModal();
}

// A read-only look at the raw material of a job. Always start from the same
// untouched diagram, never from a solved step. This costs no action point.
function inspectBench(){
  if(!s.open||s.chosen||s.paused||s.stage!=='task'||app.querySelector('dialog'))return;
  const d=document.createElement('dialog'), id=s.open;
  const lab=c.labs[id],lib=ArkLab[labKey(id)];
  d.className='ledger inspection';
  d.setAttribute('aria-label','查看工作材料');
  d.innerHTML='<div class="bookhead"><div class="overline">'+esc(story().options.find(o=>o.activity_id===id).title)+'　/　查看材料</div>'+
    btn("返回详情",'this.closest("dialog").close()','quick')+'</div>'+
    '<div class="bookmarks">'+['A','B'].map(k=>'<button type="button" data-peek="'+k+'" class="quick">'+esc(lab.plans[k].title)+'</button>').join('')+'</div>'+
    '<div class="peek-detail"></div><div class="peek-sample" inert></div><div class="peek-warning">这里只是预览。点上面的选项，看看两种做法。'+(previewMode?'':'查看期间计时继续。')+'</div>';
  d.onclose=()=>d.remove();
  app.appendChild(d);
  const loadSample=plan=>{
    const ctx=labContext({chosen:id,step:0,plan,answers:[]});
    ctx.game=true; // show stationary raw material; do not start a demonstration
    const root=d.querySelector('.peek-sample');
    d.querySelector('.peek-detail').textContent=lab.plans[plan].desc;
    root.innerHTML=lib.html(ctx);
    lib.mount(root,ctx);
    for(const b of d.querySelectorAll('[data-peek]'))b.setAttribute('aria-pressed',String(b.dataset.peek===plan));
    if(!previewMode)act('inspect_material',{id,plan},true);
  };
  for(const b of d.querySelectorAll('[data-peek]'))b.onclick=()=>loadSample(b.dataset.peek);
  d.showModal();loadSample('A');
}
