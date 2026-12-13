// Two shared choices bracket three work operations. Preview and timed
// sessions share the same views. Only the server builds a factual episode.
window.ArkLab = Object.create(null);
function labKey(id){
  if(["K17","K42","K66","K37"].includes(id))return "tech";
  if(["K08","K31","K14","K72"].includes(id))return "craft";
  return "social";
}
function labContext(u=s,finished=false){
  const id=u.chosen||u.activity_id, n=finished?3:u.step, plan=u.plan, change=u.change||"X";
  const data=c.labs[id], route=data.routes[plan+change];
  return {id,n,game:s.arm==="GAME",plan,change,data,route,answers:[...u.answers],
    valid:route?.steps[n]?.valid||[],active:()=>false,set:()=>{}};
}
function closeup(i,j){
  const left=400*j;
  return arkScene(i).replace('viewBox="0 0 1600 600"','viewBox="'+left+' 140 400 395" preserveAspectRatio="xMidYMid slice"');
}
function planOrChange(o,adjusting){
  const data=c.labs[o.activity_id], options=adjusting?data.changes:data.plans;
  const question=data.question;
  const split=question.lastIndexOf('。')+1;
  const separate=split>0&&split<question.length&&question.endsWith('？');
  const detail=adjusting?data.plans[s.plan].feedback:separate?question.slice(0,split):question;
  const q=adjusting?data.adjust:separate?question.slice(split):'';
  const index=story().options.indexOf(o);
  return '<div class="dispatch"><div class="lens">'+closeup(s.eventIndex,index)+
   '<div><span>'+esc(story().place)+'</span>　/　'+esc(o.station)+'</div></div>'+
   '<div class="signal-box"><div class="overline">'+(adjusting?'刚才发生了什么 · '+esc(data.plans[s.plan].title):'怎么做 · '+esc(o.title))+'</div>'+
   '<p id="'+(adjusting?'feedbackNote':'briefNote')+'">'+esc(detail)+'</p>'+(q?'<div class="dispatch-q">'+esc(q)+'</div>':'')+
   '<div class="choices-pair">'+Object.entries(options).map(([key,item],j)=>
     '<button type="button" class="option-tile" data-branch="'+key+'" aria-pressed="false">'+
     '<span><i>'+(j?'02':'01')+'</i>'+esc(item.title)+'</span><span>'+esc(item.desc)+'</span></button>').join('')+
    '</div></div></div>';
}
function stationHTML(o){
  const ctx=labContext(), {id,n,game,plan,change,data,route}=ctx;
  const choosing=!plan,adjusting=n===2&&!s.change;
  const decision=choosing||adjusting,done=n===3;
  const stage=choosing?0:adjusting?3:n===2?4:done?5:n+1;
  const labels=['选个办法','第一步','第二步','接下来怎么做','最后一步','完成了'];
  const branch=[plan&&data.plans[plan].title,s.change&&data.changes[change].title].filter(Boolean);
  return '<div class="work-area" data-mode="'+(decision?'choice':done?'done':'work')+'">'+
   '<div class="rack"><span><b>'+esc(o.title)+'</b>　'+esc(branch.join('　›　'))+'</span>'+
   '<div class="progression">'+labels[stage]+'<span class="steps">'+
    [0,1,2,3,4].map(i=>'<i class="'+(i<stage?'filled':i===stage?'doing':'')+'"></i>').join('')+'</span></div></div>'+
   (decision?planOrChange(o,adjusting):
    '<div id="workbench" data-act="'+id+'" data-n="'+n+'">'+ArkLab[labKey(id)].html(ctx)+'</div>')+
   (done?'<div class="finishRow"><div><b>'+esc(route.result)+'</b><p>'+esc(route.reviewBenefit)+'</p></div>'+
     btn(s.eventIndex===2?(previewMode?'结束预览':'结束任务并回看'):'前往'+course[s.eventIndex+1],"act('finish')","launch")+'</div>':
     '<div class="actions-bar"><span id="modeStamp">'+(decision?'由你决定':game?'动手操作':'系统演示')+'</span>'+
     '<span class="st-note" id="worknote" aria-live="polite">'+(decision?'先点一种做法，再点右边的按钮确认。':game?'按工作台上的说明操作，可在确认前调整。':'请观察过程，演示结束后可继续。')+'</span>'+
     '<button type="button" class="launch st-accept" disabled>'+(decision?(adjusting?'确认调整':'采用方案'):game?(n===2?'确认完成':'确认这一步'):'演示中…')+'</button></div>')+'</div>';
}
function bindStation(){
  const accept=app.querySelector(".st-accept"), note=$("worknote"), root=$("workbench");
  const ctx=labContext(),controls=app.querySelectorAll(".option-tile");
  const {id,n,game}=ctx;
  const owner=app.querySelector(".work-area");
  let code="",busy=false;
  const current=()=>owner.isConnected&&s?.chosen===id&&s?.step===n&&!s.paused;
  ctx.active=()=>current()&&!document.hidden;
  ctx.set=(answer,msg)=>{
    if(!current()||busy||!accept)return;
    code=ctx.valid.includes(answer)?answer:"";
    note.textContent=msg||(code?"可以确认。":"请继续操作。");
    accept.disabled=!code;
    if(!game&&code)accept.textContent=n===2?"查看结果":"继续查看";
  };
  if(root)ArkLab[labKey(id)].mount(root,ctx);
  if(!accept)return;
  for(const el of controls)el.onclick=()=>{
    if(!ctx.active()||busy)return;
    code=el.dataset.branch;
    for(const other of controls)other.setAttribute('aria-pressed',String(el===other));
    const item=(s.plan?ctx.data.changes:ctx.data.plans)[code];
    note.textContent='已选「'+item.title+'」，确认前还可以换。';
    accept.disabled=false;
  };
  accept.onclick=async()=>{
    if(!ctx.active()||busy||!code||accept.disabled)return;
    busy=true;accept.disabled=true;
    try{
      if(controls.length){
        if(n===2&&!s.feedbackShown&&!previewMode)await act("feedback",{},true);
        if(!current())return;
        await act(n===2?"adapt":"plan",{value:code});
      }else await act('step',{step:n,answer:code});
    }finally{busy=false;if(current())accept.disabled=!code}
  };
}
