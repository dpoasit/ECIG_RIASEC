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
  if(done)return relayResult(o,ctx);
  const stage=choosing?0:adjusting?3:n===2?4:done?5:n+1;
  const labels=['选个办法','第一步','第二步','接下来怎么做','最后一步','完成了'];
  const branch=[plan&&data.plans[plan].title,s.change&&data.changes[change].title].filter(Boolean);
  return '<div class="work-area" data-mode="'+(decision?'choice':done?'done':'work')+'">'+
   '<div class="rack"><span><b>'+esc(o.title)+'</b>　'+esc(branch.join('　›　'))+'</span>'+
   '<div class="progression">'+labels[stage]+'<span class="steps">'+
    [0,1,2,3,4].map(i=>'<i class="'+(i<stage?'filled':i===stage?'doing':'')+'"></i>').join('')+'</span></div></div>'+
   (decision?planOrChange(o,adjusting):
    '<div id="workbench" data-act="'+id+'" data-n="'+n+'">'+ArkLab[labKey(id)].html(ctx)+'</div>')+
   '<div class="actions-bar"><span id="modeStamp">'+(decision?'由你决定':game?'动手操作':'系统演示')+'</span>'+
     '<span class="st-note" id="worknote" aria-live="polite">'+(decision?'先点一种做法，再点右边的按钮确认。':game?'按提示操作，确认前可以改。':'先看演示，看完后点右边的按钮。')+'</span>'+
     '<button type="button" class="launch st-accept" disabled>'+(decision?(adjusting?'确认调整':'采用方案'):game?(n===2?'确认完成':'确认这一步'):'演示中…')+'</button></div>'+'</div>';
}
function bindStation(){
  if(s.step===3)return bindRelay();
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

// P8. The ship needs both jobs. Decisions are voluntary. A correctly placed
// component is a work step, never another reported interest.
function relayIcon(code,step,n){
  const colors=["#73e1ca","#f9da94","#a1ccea"];
  const ink=colors[n];
  const frame=art=>`<svg width="92" height="64" viewBox="0 0 100 68" aria-hidden="true" fill="none" stroke="${ink}" stroke-width="3.1" stroke-linejoin="round" stroke-linecap="round">${art}</svg>`;
  const light=['#4aefa8','#eff9ff','#ff9678'][n];
  if(code==='S')return frame(`<circle cx="50" cy="31" r="26" stroke="#68919e"/><circle cx="50" cy="31" r="19" fill="${light}" stroke="${light}"/><path d="M37 61h26M44 22l-4 5" stroke="${n===1?'#72b9be':'white'}"/>`);
  if(code==='E')return frame(`<path d="M23 60q4-17 27-17t27 17z" fill="#245166"/><circle cx="50" cy="28" r="14"/><path d="M31 24h38M33 21q2-16 17-16t17 16" fill="${ink}"/><path d="M46 30h1m6 0h1M44 44l6 8 6-8"/>`);
  if(code==='I')return frame(step?`<path d="M12 35h76M12 29v12M88 29v12"/><circle cx="${[15,85,50][n]}" cy="35" r="9" fill="${ink}"/><path d="M45 17l5 5 5-5"/>`:`<path d="M12 56h76"/><rect x="24" y="${[38,47,29][n]}" width="22" height="${[18,9,27][n]}" fill="#557581"/><rect x="54" y="${[38,11,29][n]}" width="22" height="${[18,45,27][n]}" fill="${ink}"/>`);
  if(code==='A')return frame(step?`<g transform="rotate(${[180,-90,0][n]} 50 34)"><path d="M18 27h39V15l25 19-25 19V41H18z" fill="${ink}"/></g>`:[
    '<path d="M26 20l24-11 24 11v28L50 59 26 48zM26 20l24 11 24-11M50 31v28M38 15l24 11v9"/>',
    '<path d="M32 37V13h35v24m-41 0h48v8H26zM31 45v14m38 0v14"/>',
    '<path d="M31 10v18q8 9 16 0V10m-8 0v48m24 0V38q-15-10 0-28v28"/>'][n]);
  if(code==='R')return frame(step?['<circle cx="50" cy="28" r="18"/>','<path d="M50 8L28 46h44z"/>','<rect x="31" y="9" width="38" height="37" rx="2"/>'][n]+'<path d="M50 46v15M42 51h16"/>':n===1?'<path d="M16 28l34-19 34 19M23 25v32h54V25M44 57V39h12v18"/>':`<g transform="${n===0?'translate(100 0) scale(-1 1)':''}"><path d="M60 57V15H36v8M49 57h22M25 31l5-8h12l5 8zM36 37v6M26 35l-4 6m24-6 4 6"/></g>`);
  return frame(step?`<rect x="19" y="9" width="62" height="50" rx="6"/><path d="M49 10v48M26 20h15m16 0h15"/>`+
    ['<circle cx="34" cy="38" r="5"/><path d="M57 39l6 6 10-13"/>','<path d="M26 39l6 6 10-13M57 39l6 6 10-13"/>','<path d="M26 39l6 6 10-13"/><circle cx="65" cy="38" r="5"/>'][n]:
    `<circle cx="50" cy="34" r="25"/><path d="M50 34l${['-16 -9','15 10','2 -18'][n]}M50 34v-14"/>`);
}
function relayResult(o,ctx){
  const r=c.relay[s.eventIndex],k=s.helpPick,job=k&&r[k],answers=s.helpAnswers||[],n=answers.length;
  const onward=s.eventIndex===2?(previewMode?"结束预览":"结束任务，去分工"):"前往"+course[s.eventIndex+1];
  const game=ctx.game;
  const bar=(caption,captionBtn)=>`<div class="finishRow"><div><b>${esc(ctx.route.result)}</b><p>${esc(caption)}</p></div>${btn(captionBtn,"act('finish')","launch")}</div>`;
  const intro=`<div class="relay-label"><span>已完成　${esc(o.title)}</span><b>${esc(ctx.route.reviewBenefit)}</b></div>`;
  if(!job)return `<div class="work-area relay-card" data-mode="done">
      ${intro}<div class="relay-intro"><div class="relay-scene">${closeup(s.eventIndex,story().options.indexOf(o))}</div>
        <div><div class="overline">下一班需要帮忙　·　可选</div><h2>${esc(r.prompt)}</h2>
        <div class="relay-choices">${["L","R"].map(key=>`<button type="button" data-relay="${key}"><b>${esc(r[key].title)}　→</b><span>${esc(r[key].brief)}</span></button>`).join("")}</div>
        <div class="relay-small">点一项就接手，另一项交给同伴。仍用本段剩余时间。</div></div></div>
      ${bar("以上是主要工作的结果。", "交给同伴，"+onward)}</div>`;
  const part=(step,idx,choice)=>{
    const t=choice&&step.tiles["abc".indexOf(choice)];
    return `<div class="relay-slot${choice?' full':''}" data-slot="${idx}">
      <span>0${idx+1}　${esc(step.title)}</span><div>${choice?relayIcon(job.code,idx,"abc".indexOf(choice)):""}</div>
      <b>${t?esc(t):idx===n?game?"点下方放到这里":"等待演示":"下一步"}</b></div>`;
  };
  const slots=`<div class="relay-slots">${part(job.steps[0],0,answers[0])}<span>→</span>${part(job.steps[1],1,answers[1])}</div>`;
  if(n===2)return `<div class="work-area relay-card relay-done" data-mode="done">${intro}
    <div class="relay-receipt"><div><div class="overline">${game?"你完成了":"你选择，系统演示了"} · ${esc(job.title)}</div>
    <h2>${esc(job.result)}</h2><p>同伴接手了「${esc(r[k==="L"?"R":"L"].title)}」。</p></div>${slots}</div>
    ${bar("本段主要工作已完成。",onward)}</div>`;
  const step=job.steps[n];
  return `<div class="work-area relay-card relay-work" data-mode="work">${intro}
    <div class="relay-board"><div><div class="overline">${game?"动手操作":"系统演示"}　·　${esc(job.title)}</div>
    <h2>${esc(step.instruction)}</h2><span class="relay-small">第 ${n+1} 步，共 2 步</span></div>${slots}</div>
    <div class="relay-parts">${step.tiles.map((name,i)=>`<button type="button" data-answer="${"abc"[i]}" aria-pressed="false" ${game?"":"disabled"}>${relayIcon(job.code,n,i)}<span>${esc(name)}</span></button>`).join("")}</div>
    <div class="relay-foot"><button type="button" class="minor" onclick="act('finish')">剩下的交给同伴</button>
    <span aria-live="polite" id="relay-status">${game?"点一个放入上方空位，确认前可以换。":"请看这一步怎样完成。"}</span>
    <button type="button" class="launch relay-go" disabled>${game?"确认这一步":"演示中…"}</button></div></div>`;
}
function bindRelay(){
  const area=app.querySelector(".relay-card");
  if(!area)return;
  const current=()=>area.isConnected&&s?.stage==="task"&&!s.paused;
  for(const b of area.querySelectorAll("[data-relay]"))b.onclick=()=>{
    if(current())act("helpPick",{value:b.dataset.relay});
  };
  if(!area.classList.contains('relay-work'))return;
  const k=s.helpPick,n=(s.helpAnswers||[]).length,job=c.relay[s.eventIndex][k],step=job.steps[n];
  const controls=[...area.querySelectorAll("[data-answer]")],go=area.querySelector('.relay-go');
  const slot=area.querySelector('[data-slot="'+n+'"]'),note=$("relay-status");
  const game=s.arm==="GAME";
  let answer;
  const place=key=>{
    if(!current())return;
    answer=key;
    const ix="abc".indexOf(key);
    controls.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.answer===key)));
    slot.querySelector("div").innerHTML=relayIcon(job.code,n,ix);
    slot.querySelector("b").textContent=step.tiles[ix];
    slot.classList.add("full");
    go.disabled=false;
    go.textContent=game?"确认这一步":"继续";
    note.textContent=(game?"已放好　":"系统放入了　")+step.tiles[ix];
  };
  if(game)controls.forEach(b=>b.onclick=()=>place(b.dataset.answer));
  else {
    let elapsed=0,prev=performance.now();
    const run=now=>{
      if(!current())return;
      if(!document.hidden)elapsed+=Math.min(now-prev,100);
      prev=now;
      if(elapsed<1350)requestAnimationFrame(run);
      else place(step.correct);
    };
    requestAnimationFrame(run);
  }
  go.onclick=()=>{
    if(!answer||!current()||go.disabled)return;
    if(answer!==step.correct){
      note.textContent=step.hint;
      if(!previewMode)act("helpStep",{step:n,answer},true);
      go.disabled=true;
      return;
    }
    go.disabled=true;
    act("helpStep",{step:n,answer});
  };
}
