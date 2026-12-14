let data = {},
  pageNo = 0;
const stages = {
  consent: "01　说明与同意",
  baseline: "02　工作活动问卷",
  allocate: "02　问卷已提交",
  tutorial: "03　操作练习",
  task: "03　共同任务",
  roster: "03　下一趟分工",
  review: "04　问卷与任务选择",
  reflection: "05　独立写作",
  judgment: "06　经历判断",
  experience: "07　体验问卷",
  compare: "04　兴趣对照",
  takeaway: "04　我的总结",
  debrief: "08　结束说明",
  ended: "已结束",
};
function timeLeft() {
  let t = Math.max(0, Math.ceil((s.deadline - Date.now()) / 1000));
  return "剩余 " + Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0");
}
function updateCount() {
  if ($("count"))
    $("count").textContent =
      "已填写 " + c.docs.items.filter((_, i) => data["v" + i]).length + " / 30";
}
function options(k, labels, vals = labels) {
  return (
    '<div class="choices">' +
    labels
      .map(
        (t, i) =>
          `<label><input type="radio" name="${k}" value="${esc(vals[i])}" ${data[k] === vals[i] ? "checked" : ""}>${esc(t)}</label>`,
      )
      .join("") +
    "</div>"
  );
}
function para(a) {
  return a.map((t) => `<p>${esc(t)}</p>`).join("");
}
function field(k, label) {
  return `<label>${label}<input id="${k}" value="${esc(data[k])}"></label>`;
}
function warn(t, error = false) {
  $("msg").textContent = t;
  $("notice").classList.toggle("error", error);
}
function paperConsent(agree) {
  if (c.delivery !== "PAPER" || s.stage !== "consent") return;
  if (!agree) return act("consent", { agree:false });
  if (!data.qual || !data.prior) return warn("请先回答上面两个问题。");
  return act("consent", {
    agree:true,
    eligible:data.qual==="是"?"yes":"no",
    prior:data.prior==="是"?"yes":"no",
    paperAcknowledged:true,
  });
}
function consent() {
  if (c.delivery === "PAPER") return;
  if (!data.agree || (data.agree==="同意" && (!data.qual || !data.prior)))
    return warn("请先完成资格核对并选择是否参加。");
  if (data.agree === "同意" && (!data.contact || !data.quote || !data.sign))
    return warn("请分别选择复联、引用意愿，并勾选本场凭据。");
  act("consent", {
    eligible: data.qual === "是" ? "yes" : "no",
    prior: data.prior === "是" ? "yes" : "no",
    agree: data.agree === "同意",
    contact: data.contact === "是",
    quote: data.quote === "是",
    credential: data.sign ? s.id.slice(0, 8) : "",
  });
}
function turn(n) {
  act("form", { values: { ...data, page: n } });
}
function submitBase() {
  let values = c.docs.items.map((_, i) => data["v" + i] || "skip");
  const blanks = values.flatMap((v, i) => v === "skip" ? [i + 1] : []);
  if (
    blanks.length &&
    !confirm(
      "第 " + blanks.join("、") + " 题未填写。按当前规则，跳过后本场将提前结束。确认提交吗？",
    )
  )
    return;
  act("baseline", { values });
}
function license() {
  const a = c.docs["02"];
  return `<aside class="license"><strong>${esc(a[5])}</strong><br>${esc(a[6])}</aside>`;
}
function questionnaire() {
  const d = c.docs,
    a = d["02"],
    j = pageNo * 7;
  return (
    `<h1>${esc(a[j].slice(2).trim())}</h1><small>${esc(a[j + 1])}</small>${para(a.slice(j + 2, j + 4))}<div class="matrix"><table><thead><tr><th>题号</th><th>工作活动</th>${d.choices.map((x) => "<th>" + esc(x) + "</th>").join("")}</tr></thead><tbody>` +
    d.items
      .map((t, i) =>
        Math.floor(i / 15) !== pageNo
          ? ""
          : `<tr><td>${i + 1}</td><td>${esc(t)}</td>` +
            d.choices
              .map(
                (l, k) =>
                  `<td><label><input type="checkbox" name="v${i}" aria-label="${i + 1} ${esc(l)}" value="${k + 1}" ${data["v" + i] === String(k + 1) ? "checked" : ""}><span class="compact">${esc(l)}</span></label></td>`,
              )
              .join("") +
            "</tr>",
      )
      .join("") +
    `</tbody></table></div><p>${esc(a[j + 4])}</p>${license()}<nav><b id="count"></b><div>` +
    (pageNo
      ? btn("上一页", "turn(0)") +
        (c.delivery === "PAPER" ? "" : btn("保存副本", "print()")) +
        btn("提交问卷", "submitBase()", "primary")
      : btn("下一页", "turn(1)", "primary")) +
    "</div></nav>"
  );
}
// Read-only memory cues. Reuse the exact station illustration and rebuild
// individual confirmed boards, without mounting the live game or taking screenshots.
function recapPicture(card,n){
  const r=card?.recap, id=card?.activity_id, row=r?.frames?.[n], lab=c.labs[id];
  if(!lab||!row||!Number.isInteger(n)||n<0||n>2||!["A","B"].includes(r.plan))return "";
  // The original bench uses X while the adjustment has not been made.
  const change=n<2?"X":r.change;
  if(!["X","Y"].includes(change))return "";
  const route=lab.routes[r.plan+change],valid=route?.steps[n]?.valid;
  if(!valid?.includes(row.answer)||route.steps[n].title!==row.title)return "";
  const answers=r.frames.slice(0,n).map(f=>f.answer);
  if(!answers.every((x,i)=>route.steps[i]?.valid.includes(x)))return "";
  const ctx={id,n,plan:r.plan,change,data:lab,route,answers,valid,game:card.actor==="participant"};
  return ArkLab[labKey(id)].snapshot(ctx,row.answer);
}
function recapLens(card,index){
  const i=c.tasks.findIndex(t=>t.event_id===card.event_id);
  const j=c.tasks[i]?.options.findIndex(o=>o.activity_id===card.activity_id);
  if(i<0 || !(j>=0))return "";
  const o=c.tasks[i].options[j],count=card.recap?.frames.length||0;
  const scene=closeup(i,j).replace(/<style>[\s\S]*?<\/style>/g,"");
  const label=esc(c.tasks[i].place+" · "+o.station);
  const art='<span class="rec-art">'+scene+'</span>';
  if(!count)return '<div class="rec-lens">'+art+'<span class="rec-see">'+label+'</span></div>';
  return '<button type="button" class="rec-lens" aria-label="'+label+'，查看'+count+'步操作图" aria-haspopup="dialog" onclick="openRecap('+index+')">'+
    art+'<span class="rec-see"><span>回看 '+count+' 步</span><svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M3 8V3h5M12 3h5v5M17 12v5h-5M8 17H3v-5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg></span></button>';
}
function openRecap(index){
  if(s.paused || document.querySelector("dialog[open]"))return;
  const review=s.stage==="review";
  const card=review?s.cards[index]:index!==s.index?null:s.stage==="compare"?s.cards[index]:s.stage==="judgment"?s.card:null;
  if(!card?.recap?.frames?.length || (review && $("trip-"+index)?.hidden))return;
  const {frames,plan,change}=card.recap;
  const lab=c.labs[card.activity_id];
  const dialog=document.createElement("dialog");
  dialog.className="recap";
  dialog.setAttribute("aria-labelledby","rec-dialog-name");
  const steps=frames.map((f,i)=>
    '<button type="button" class="rec-jump" data-step="'+i+'" aria-pressed="false"><span>0'+(i+1)+'</span><b>'+esc(f.title)+'</b></button>').join("");
  dialog.innerHTML='<div class="rec-head"><div><strong id="rec-dialog-name">'+esc(card.title)+'</strong><span>'+esc(card.method)+'</span></div>'+
    '<span class="rec-clock"></span><button class="rec-close" type="button" autofocus>返回记录　×</button></div>'+
    '<div class="rec-context"></div><div class="rec-frame" role="img"></div>'+
    '<div class="rec-jumps" aria-label="已确认的操作">'+steps+'</div>'+
    '<div class="rec-hint">图片根据已确认的步骤还原。'+(frames.length>1?'点步骤或按左右方向键切换。':'')+'</div>';
  const clock=dialog.querySelector(".rec-clock"),frame=dialog.querySelector(".rec-frame");
  const buttons=[...dialog.querySelectorAll(".rec-jump")];
  const close=()=>{dialog.close();dialog.remove()};
  dialog.querySelector(".rec-close").onclick=close;
  dialog.addEventListener("close",()=>dialog.remove(),{once:true});
  dialog.onclick=e=>{if(e.target===dialog) {
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();
  }};
  let position=-1;
  const select=n=>{
    if(position===n || !frames[n] || !dialog.isConnected)return;
    position=n;
    buttons.forEach((b,i)=>b.setAttribute("aria-pressed",String(i===n)));
    const label=n===2?("你接着选了「"+lab.changes[change].title+"」"):("你先选了「"+lab.plans[plan].title+"」");
    dialog.querySelector(".rec-context").textContent=label;
    let image="";
    try{image=recapPicture(card,n)}catch{/* Text remains available when a board cannot be drawn. */}
    frame.innerHTML=image||'<span class="rec-fallback">这一步暂时没有可用的图。'+esc(frames[n].title)+'</span>';
    frame.setAttribute("aria-label","第"+(n+1)+"步，"+frames[n].title);
    if(image)act("picture",{id:card.id,step:n},true);
  };
  buttons.forEach((b,i)=>b.onclick=()=>select(i));
  dialog.onkeydown=e=>{
    if(e.key!=="ArrowRight"&&e.key!=="ArrowLeft")return;
    e.preventDefault();
    const n=Math.min(frames.length-1,Math.max(0,position+(e.key==="ArrowRight"?1:-1)));
    select(n);buttons[n].focus({preventScroll:true});
  };
  // Keep the dialog inside the current page. A pause, expiry or handoff
  // replaces the whole article, including the image and these event handlers.
  app.append(dialog);
  if(review){
    if(!s.deadline)act("ready",{},true);
    const syncClock=()=>{
      if(!dialog.isConnected||!dialog.open)return;
      clock.textContent=s.deadline?timeLeft():"";
      setTimeout(syncClock,400);
    };
    dialog.showModal();syncClock();
  }else{
    if(s.stage==="judgment"&&!card.jShown)act("cardShown",{},true);
    dialog.showModal();
  }
  select(0);
}
// Show the three places in event order even when a task was skipped.
// These short links are not full records and do not trigger reviewVisible.
function journey(){
  const stops=c.tasks.map((task,i)=>{
    const index=s.cards.findIndex(x=>x.event_id===task.event_id),card=s.cards[index];
    const name=card?.title||"没有选定活动";
    const action=card?.summary || (card ? "活动未完成" : "没有任务记录");
    const label=String(i+1).padStart(2,"0")+"　"+task.place;
    const sky=arkScene(i,"panorama").replace(/<style>[\s\S]*?<\/style>/g,"")
      .replace('viewBox="0 0 1600 600"', 'viewBox="0 0 1600 600" preserveAspectRatio="xMidYMid slice"');
    const inside='<span class="sail-sky" aria-hidden="true">'+sky+'</span>'+
      '<span class="sail-stamp">'+esc(label)+'</span><strong>'+esc(name)+'</strong>'+
      '<span class="sail-summary">'+esc(action)+'</span>';
    if(!card)return '<div class="journey-stop no-event">'+inside+'</div>';
    return '<button type="button" class="journey-stop" aria-pressed="'+(index===0)+'" aria-controls="trip-'+index+
      '" onclick="jumpToRecord('+index+')">'+inside+'<span class="sail-marker" aria-hidden="true"></span></button>';
  });
  return '<div class="journey" role="group" aria-label="选择要回看的经历">'+stops.join('')+'</div>';
}
function jumpToRecord(index,fromPager=false){
  const el=$("trip-"+index);
  if(s.stage!=="review"||s.paused||!el||el.dataset.episode!==s.cards[index]?.id)return;
  app.querySelectorAll(".record[data-episode]").forEach(other=>other.hidden=other!==el);
  app.querySelectorAll("button.journey-stop").forEach(b=>b.setAttribute("aria-pressed",String(b.getAttribute("aria-controls")===el.id)));
  const current=taskRow(s.cards[index].activity_id);
  app.querySelectorAll(".profileRow").forEach(row=>row.classList.toggle("here","RIASEC"[current]===row.dataset.code));
  const last=s.cards.length-1;
  if(last>0){
    $("trip-back").disabled=index===0;
    $("trip-next").disabled=index===last;
    $("trip-now").textContent=(index+1)+" / "+(last+1);
  }
  const box=el.getBoundingClientRect(),edge=document.querySelector("main > header")?.getBoundingClientRect().bottom||0;
  if(box.top<edge || box.bottom>innerHeight)el.scrollIntoView({block:"center",behavior:"instant"});
  if(fromPager && (document.activeElement===document.body || document.activeElement?.disabled))el.focus({preventScroll:true});
}
function turnRecord(by){
  const current=app.querySelector("button.journey-stop[aria-pressed=true]");
  if(current)jumpToRecord(Number(current.getAttribute("aria-controls").slice(5))+by,true);
}
function reviewCard(card,index,observe=false){
  // The original action titles are the steps on the picture viewer. Keep the
  // two decisions, the obstacle and the actual outcome visible without a click.
  const values=new Map(card.facts);
  const first=values.get("你先选了"),next=values.get("你接着选了");
  const row=(kind,k,v)=>'<div class="fact '+kind+'"><dt>'+k+'</dt><dd>'+v+'</dd></div>';
  const problem=values.get("遇到的问题"), outcome=values.get("帮上了什么忙"), status=values.get("进度");
  const parts=(first?row("decided","先选了",esc(first)):"")+
    (problem?row("issue","遇到的问题",esc(problem)):"")+
    (next?row("decided","接着选了",esc(next)):"")+
    (outcome?row("outcome","结果",esc(outcome)):"")+
    (status?row("progress","进度",esc(status)):"");
  const label=card.method;
  return '<div class="record"'+(observe?' id="trip-'+index+'" tabindex="-1" role="region" aria-label="'+esc(card.title)+'" data-episode="'+esc(card.id)+'"'+(index?' hidden':''):'')+'>'+
    recapLens(card,index)+'<div class="rec-body"><div class="rec-top"><strong>'+esc(card.title)+'</strong><span class="rec-mode">'+esc(label)+'</span></div>'+
    (card.work?'<p class="work-meaning">'+esc(card.work)+'</p>':'')+
    '<dl class="facts">'+parts+'</dl>'+
    (card.example?'<div class="real-example"><b>现实例子</b><span>'+esc(card.example)+'</span></div>':'')+
    '</div></div>';
}
// Fixed baseline order. Page 05 receives neither scores nor task records.
const interests=[
  ["实际型","制作、安装、维修"],
  ["研究型","做实验、找原因"],
  ["艺术型","写作、作曲、绘画"],
  ["社会型","教学、帮助和照顾他人"],
  ["企业型","带团队、谈合作、推销"],
  ["常规型","整理资料、核对数字"],
];
function validProfile(){
  return Array.isArray(s.scores) && s.scores.length===6 &&
    s.scores.every(v=>Number.isInteger(v)&&v>=0&&v<=20);
}
function interestPanel(){
  const rows=interests.map(([label,example],i)=>
    '<div><dt><b>'+esc(label)+'</b><span>'+esc(example)+'</span></dt>'+
    '<dd>'+s.scores[i]+'<small> / 20</small></dd></div>').join('');
  return '<section class="rec-self" aria-label="任务前的问卷自评">'+
    '<h2>任务前的兴趣自评</h2><p>分数越高，表示你越喜欢这类活动。</p>'+
    '<dl class="scores">'+rows+'</dl>'+
    '<small>这里显示任务前的问卷分数。每类 5 题，不含分工选择。</small></section>';
}
// Main activity, first method A/B and response X/Y. These describe work
// in the route, never a trait or a weight attached to a required click.
const routeFocus=Object.freeze({
  K17:["动手更换零件","在设备运行时找问题","把零件拆下来单独检查","直接换一块，留下小电池备用","把两块合起来用，留下大电池备用"],
  K42:["对照记录找原因","从灯闪的时间查起","从电机变速的时间查起","用仪表数据确认故障","用当班人的观察确认故障"],
  K08:["用图形说明线路","把线路画在窗边","沿现成的金属槽画线","用符号表示方向","用文字说明两端的用途"],
  K31:["安排检查顺序、整理记录","把一条线的记录一次做完","把两条线放在一起核对","让人一眼看出哪项已查完","保留原始读数，方便复查"],
  K25:["教别人核对箱号","先示范正确的做法","先用错误的例子提醒她","给她一张能随时查看的提示","带她再练习一次"],
  K53:["和别组商量怎么合作","协调人手","协调设备","约好何时还车或让人回去","找其他人一起分担"],
  K14:["按组分配、逐箱核对","把三箱货分给同一组","把货物平均分给两组","把去向标在每件货物上","让接收的人按清单核对"],
  K66:["安装和调试设备","拼接滚筒，让箱子向前滚","接上传送带，让皮带带着箱子走","调整设备，限制箱子偏移","调整装载方式，平衡两边重量"],
  K37:["查证相互矛盾的消息","看消息有没有过时","查几条消息是否出自同一处","标上查看时间，方便判断消息是否过时","注明出处，方便别人追查"],
  K72:["用图形指路","用整张图呈现两条路","把两个方向放在一起比较","突出能走的路","提醒别人避开暂时不能走的路"],
  K49:["教新人认路","教她看图找路","教她识别过时的通知","陪她实地走一次","留下她自己能看懂的提示"],
  K20:["协调不同人的用车安排","先运容易变质的货物","先让查路的人拿到设备","增加车次来应急","缩短每趟车的周转时间"],
});
const taskNames=["安装维修","查找原因","图形设计","教人做事","协调安排","分类核对"];
function taskRow(id){
  return s.profile.findIndex(row=>row.offered.includes(id));
}
// Each tuple names a required, confirmed operation in the selected route.
// These are illustrative links to work content, not additive weights.
// Two steps can reflect the same activity. Never turn retries into evidence.
const workParts={
  K17:[["R","接电量表","摆好测试电池"],["I","对比用电变化","对比两次测试"],["R","更换整块电池","组合两块电池"]],
  K42:[["C","对齐闪光时间","对齐启停时间"],["I","查变暗时的警报","查加速时的警报"],["R","断开故障线路","断开故障线路"]],
  K08:[["A","画窗边的线路","画槽里的线路"],["R","试线路能否通电","试线路能否通电"],["A","画出方向箭头","标明进出位置"]],
  K31:[["C","清理重复单据","清理重复单据"],["C","按线路排单","先放核对单"],["C","标明已查项目","附上原始读数"]],
  K25:[["C","核对相同信息","核对不符信息"],["S","示范核对箱号","示范核对箱号"],["S","提示易错数字","陪新人再练一次"]],
  K53:[["E","商量借人时间","商量借车时间"],["E","协调清点人手","安排车辆保养"],["E","约定返回时间","请另一组支援"]],
  K14:[["C","核对检查进度","核对检查进度"],["C","甲组三箱，乙组一箱","按两箱一组分货"],["C","按去向盖章","按组整理清单"]],
  K66:[["R","安装滚筒","连接传送带"],["R","调平试送","调平试送"],["R","调挡板再试送","调整装载再试送"]],
  K37:[["C","给消息排序","整理消息来源"],["I","查涨潮后的消息","核实两条消息"],["C","标明核对时间","附上信息出处"]],
  K72:[["A","规划路线图","安排路牌位置"],["A","设计路线标记","设计路牌标记"],["A","突出能走的路","突出要避开的路"]],
  K49:[["S","指出易错路口","教人辨认通知"],["S","带新人认路","带新人认路"],["S","陪新人走回程","留下认路提示"]],
  K20:[["E","分配准备工作","分配准备工作"],["E","安排鲜鱼先走","安排仪器先走"],["E","调度临时车次","安排加快装卸"]]
};
function helpFor(card){
  const event=c.tasks.findIndex(t=>t.event_id===card.event_id);
  return card.relay?.pick?c.relay[event][card.relay.pick]:null;
}
function episodeParts(card){
  const rows=[],id=card.activity_id,{plan,change,frames}=card.recap;
  const add=(code,tag,at,what)=>rows.push({code,tag,at,what,id});
  for(const [n,frame] of frames.entries()){
    const [code,a,b]=workParts[id][n];
    add(code,(n===2?change==="X":plan==="A")?a:b,card.title,frame.title);
    // The following links require their own concrete task content in that route.
    if(id==="K42"&&n===2)add("I",change==="X"?"查仪表读数":"查当班记录",card.title,frame.title);
    if(id==="K08"&&n===1)add("A","搭配线条和颜色",card.title,frame.title);
    if(id==="K49"&&n===0&&plan==="B")add("C","筛选有效通知",card.title,frame.title);
  }
  const job=helpFor(card);
  if(job)for(const [n,ans] of card.relay.answers.entries()){
    const step=job.steps[n];
    if(ans===step.correct)add(job.code,job.code==="S"&&n===1?"纠正灯号顺序":step.title,job.title,step.title+" · "+step.tiles["abc".indexOf(ans)]);
  }
  return rows;
}
function localParts(card){
  const list=episodeParts(card),byCode=new Map();
  for(const item of list)byCode.set(item.code,item.tag);
  return [...byCode.values()];
}
const dutyWords=["交给同伴","我帮一点","各做一半","我多做些","我全包","跳过"];
let dutyPage=0,dutyDraft=[];
function rosterPage(){
  dutyDraft=Array.from({length:30},(_,i)=>data[i]??"");
  dutyPage=c.roster.groups.findIndex(g=>g.items.some(j=>!dutyDraft[j.id]));
  if(dutyPage<0)dutyPage=c.roster.groups.length-1;
  return `<section id="duty" class="roster-board">${dutyMarkup()}</section>`;
}
function dutyMarkup(){
  const group=c.roster.groups[dutyPage],task=c.tasks[dutyPage];
  const card=task&&s.cards.find(r=>r.event_id===task.event_id);
  const context=card?`上次你选了「${esc(card.title)}」。`:"";
  const scene=arkScene([0,1,2,1,0][dutyPage],"panorama").replace(/<style>[\s\S]*?<\/style>/g,"")
    .replace('viewBox="0 0 1600 600"', 'viewBox="0 0 1600 600" preserveAspectRatio="xMidYMid slice"');
  const rows=group.items.map(({title,id})=>{
    const buttons=dutyWords.map((label,i)=>{
      const v=i===5?"skip":String(i);
      return `<button type="button" aria-pressed="${dutyDraft[id]===v}" data-value="${v}" onclick="chooseDuty(this,${id})">${label}</button>`;
    }).join("");
    return `<div data-job="${id}"><div id="job-${id}">${esc(title)}</div><div role="group" aria-labelledby="job-${id}" class="duty-buttons">${buttons}</div></div>`;
  }).join("");
  const last=dutyPage===c.roster.groups.length-1;
  return `<div class="duty-scene"><div><span>下一趟航行　/　分工 ${dutyPage+1} / 5</span>
    <h1 tabindex="-1">${esc(group.title)}</h1><p>${context}${esc(group.note)}</p></div><div aria-hidden="true">${scene}</div></div>
    <div class="duty-how"><h2>每件工作，你想接多少？</h2><p>假设时间够、两人都能做。每行单独选，想多接几件也可以。</p></div>
    <div class="duty-lines">${rows}</div>
    <nav class="duty-nav"><button type="button" id="rosterPrev" onclick="shiftDuty(-1)" ${dutyPage?"":"disabled"}>上一步</button>
      <span id="dutyLeft" aria-live="polite">${dutyStatus()}</span>
      <button type="button" class="primary" id="rosterNext" onclick="shiftDuty(1)">${last?"确认分工，看对照":"下一站　→"}</button></nav>
    <p class="duty-hint">想承担得越多，分工分数越高。跳过一项，该类工作就不算总分。${last?"确认后不能更改。":""}</p>`;
}
function dutyStatus(){
  const left=c.roster.groups[dutyPage].items.filter(j=>!dutyDraft[j.id]).length;
  return left?"还有 "+left+" 项没选":"这一页已选完";
}
function chooseDuty(button,id){
  if(s.stage!=="roster"||s.paused||navigating)return;
  dutyDraft[id]=button.dataset.value;
  for(const peer of button.parentElement.children)peer.setAttribute("aria-pressed",String(peer===button));
  $("dutyLeft").textContent=dutyStatus();
  act("form",{values:dutyDraft.slice()},true);
}
function markDuty(){
  if(s.stage==="roster"&&!s.paused&&!document.hidden&&!s.rosterSeen?.includes(dutyPage))act("rosterShown",{group:dutyPage},true);
}
function shiftDuty(delta){
  if(s.stage!=="roster"||s.paused||navigating)return;
  if(delta===1){
    const missing=c.roster.groups[dutyPage].items.find(j=>!dutyDraft[j.id]);
    if(missing){
      $("dutyLeft").textContent="每行选一项，也可以选「跳过」。";
      document.querySelector(`[data-job="${missing.id}"] button`).focus();
      return;
    }
    if(dutyPage===c.roster.groups.length-1)return act("roster",{values:dutyDraft.slice()});
  }
  dutyPage=Math.max(0,dutyPage+delta);
  $("duty").innerHTML=dutyMarkup();
  $("duty").querySelector("h1").focus({preventScroll:true});
  window.scrollTo(0,0);
  markDuty();
}
function jobChoice(item){
  const value=s.rosterValues[item.id];
  return {value,word:dutyWords[value==="skip"?5:Number(value)],dim:"RIASEC".indexOf(item.code)};
}
function linkedJob(card,ref=card.activity_id){
  return c.roster.groups[c.tasks.findIndex(t=>t.event_id===card.event_id)].items.find(j=>j.ref===ref);
}
function dutyImpact(item){
  const {value,word,dim}=jobChoice(item);
  return `<div class="duty-impact"><span>下趟 · ${word}</span><b>${interests[dim][0]} ${value==="skip"?"未计分":"+"+value}</b></div>`;
}
function dutyReason(item){
  const {value,word,dim}=jobChoice(item),type=interests[dim][0],sum=s.rosterScores[dim];
  const action=`下趟你选了「${word}」。`;
  if(value==="skip")return action+`${type}不算总分。`;
  if(sum==null)return action+`这项给${type}记 ${value} 分。同类还有跳过的工作，不算总分。`;
  const alt=value==="4"?2:4;
  return `下趟选「${word}」，${type}记 ${value} 分，另四项共 ${sum-Number(value)} 分。若改选「${dutyWords[alt]}」，这类分工就从 ${sum} 变成 ${sum-Number(value)+alt} 分。`;
}
function dutyRows(code){
  const items=c.roster.groups.map(g=>g.items.find(j=>j.code===code));
  const total=s.rosterScores["RIASEC".indexOf(code)];
  const math=total===null?"有项目跳过，保留每项选择，不算总分。":
    items.map(j=>s.rosterValues[j.id]).join(" + ")+" = "+total+" 分";
  return `<b>下一趟分工　${math}</b><ol>${items.map(j=>{
    const {value,word}=jobChoice(j);
    return `<li>${esc(j.title)}<strong>${word}${value==="skip"?"":" · "+value+" 分"}</strong></li>`;
  }).join("")}</ol>`;
}
function activityProfilePanel(activeId){
  const rows=interests.map(([label,eg],d)=>{
    const code="RIASEC"[d],a=s.scores[d],b=s.rosterScores[d];
    const why=s.cards.flatMap(card=>{
      const parts=episodeParts(card).filter(it=>it.code===code);
      if(!parts.length)return [];
      const actor=card.actor==="system"?"你选择，系统演示":"你亲手操作";
      return [`<div><b>${esc(card.title)} · ${actor}</b>${parts.map(it=>`<p>${it.at!==card.title?'帮同伴 · ':''}${esc(it.what)}</p>`).join("")}</div>`];
    }).join("");
    const cell=(n,title)=>n===null?'<small>未计分</small>':`${n}<small> / 20</small><meter min="0" max="20" value="${n}" aria-label="${title}"></meter>`;
    return `<details class="profileRow${activeId&&taskRow(activeId)===d?" here":""}" data-code="${code}">
      <summary><span class="typeCell"><b>${label}</b><small>${taskNames[d]}</small></span>
      <span class="selfNum">${cell(a,"问卷自评")}</span><span class="taskNum choiceNum">${cell(b,"下趟分工")}</span></summary>
      <div class="source-list">${dutyRows(code)}<div>问卷举例　${esc(eg)}</div>${why?'<b>当时涉及的步骤 · 不计分</b>'+why:""}</div></details>`;
  }).join("");
  return `<aside class="sideProfile" aria-label="问卷自评和分工选择">
    <div class="profileHead"><b>活动类型</b><b>问卷自评</b><b>下趟分工</b></div>${rows}
    <div class="profileNote"><b>点一行看 5 项分数。</b> 左边是你平时有多喜欢，右边是下趟想接多少。可比较各自靠前的工作，分差不代表兴趣变化。</div>
    <details class="calc-note"><summary>分工怎么算？</summary>每类有 5 件工作。从「交给同伴」到「我全包」依次记 0 到 4 分。实际操作、系统演示和用时都不加分。分工还可能受熟悉程度等影响。</details>
  </aside>`;
}
function forkContent(card,point){
  const id=card.activity_id, focus=routeFocus[id],lab=c.labs[id],{plan,change}=card.recap;
  const facts=new Map(card.facts);
  const box=(picked,title,meaning,result,item)=>`<div class="fork-option${picked?' actual':''}">
    <div><small>${picked?"当时选了":"另一种做法"}</small><strong>${esc(title)}</strong></div>
    <span>${esc(meaning)}</span>${result?`<p>${esc(result)}</p>`:""}${item?dutyImpact(item):""}</div>`;
  if(point==="relay"){
    const job=helpFor(card),r=c.relay[c.tasks.findIndex(t=>t.event_id===card.event_id)];
    const other=r[card.relay.pick==="L"?"R":"L"];
    const actual=card.relay.shown?job.result:card.relay.answers.length===2?"两步已结束，未记录结果画面。":"没有完成这项工作。";
    const how=card.relay.answers.map((ans,n)=>job.steps[n].tiles["abc".indexOf(ans)]).join(" → ");
    const tail=how?(card.actor==="system"?"系统演示　":"你的操作　")+esc(how):"记录中只有这次选择。";
    return `<div class="fork-grid">${box(true,job.title,job.focus,actual,linkedJob(card,card.relay.pick))}${box(false,other.title,other.focus,other.result,linkedJob(card,card.relay.pick==="L"?"R":"L"))}</div>
      <p class="fork-note">${tail}</p><p class="duty-reason">${dutyReason(linkedJob(card,card.relay.pick))}</p>`;
  }
  if(point==="activity"){
    const options=c.tasks.find(t=>t.event_id===card.event_id).options.filter(o=>taskRow(o.activity_id)>=0);
    const cells=options.map(o=>{
      const key=o.activity_id;
      return box(key===id,o.title,o.goal_contribution,"",linkedJob(card,key));
    });
    return `<div class="fork-grid all-paths">${cells.join("")}</div><p class="duty-reason"><b>这项工作要${esc(focus[0])}。</b>${dutyReason(linkedJob(card))}</p>`;
  }
  const first=point==="plan", key=first?plan:change, alt=({A:"B",B:"A",X:"Y",Y:"X"})[key];
  const options=first?lab.plans:lab.changes;
  const show=(which,picked)=>{
    const seen=facts.has(first?"遇到的问题":"帮上了什么忙");
    const effect=first?options[which].reviewProblem:lab.routes[plan+which].result;
    const outcome=picked&&!seen?(first?"记录停在问题出现之前。":"没有记录到结果画面。"):effect;
    return box(picked,options[which].title,focus[1+"ABXY".indexOf(which)],outcome);
  };
  const note=first?"两种做法都服务于同一个目标。":"两种调整都从「"+esc(lab.plans[plan].title)+"」开始。";
  const issue=!first&&facts.has("遇到的问题")?`<p class="route-issue">当时遇到的问题　${esc(facts.get("遇到的问题"))}</p>`:"";
  return `${issue}<div class="fork-grid">${show(key,true)}${show(alt,false)}</div><p class="fork-note">${note} 换个做法不会改变下趟的分工。</p>${dutyImpact(linkedJob(card))}`;
}
function openFork(i,point){
  const el=$("trip-"+i),card=s.cards[i];
  if(s.stage!=="review"||s.paused||!el||el.hidden||el.dataset.episode!==card?.id)return;
  const buttons=[...el.querySelectorAll("button[data-point]")];
  if(!buttons.some(b=>b.dataset.point===point))return;
  buttons.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.point===point)));
  el.querySelector(".fork-content").innerHTML=forkContent(card,point);
  act("branchShown",{cardId:card.id,point},true);
}
function routeRecord(card,i){
  const {plan}=card.recap;
  const facts=new Map(card.facts),summary=facts.get("帮上了什么忙")||facts.get("进度");
  const active="activity";
  const tabs=[["activity","选哪项工作"],["plan","先怎么做"],["change","怎么调整"],["relay","帮同伴"]]
    .filter(([key])=>key==="activity"||card.recap[key]||(key==="relay"&&card.relay?.pick)).map(([key,label],no)=>
      `<button type="button" data-point="${key}" aria-pressed="${active===key}" onclick="openFork(${i},'${key}')">${no+1}　${label}</button>`).join("");
  const crew=helpFor(card), labels=localParts(card);
  const real=card.example?`<p>现实中也有类似的工作。${esc(card.example)}</p>`:"";
  const decisions=Array.from(facts).filter(([k])=>["你先选了","你接着选了","遇到的问题","帮上了什么忙","进度"].includes(k)).map(([k,v])=>`<div class="fact${k==="帮上了什么忙"?" outcome":""}"><dt>${esc(({"帮上了什么忙":"结果","你先选了":"先选了","你接着选了":"接着选了"})[k]||k)}</dt><dd>${esc(v)}</dd></div>`).join("");
  return `<div class="record" id="trip-${i}" tabindex="-1" role="region" aria-label="${esc(card.title)}" data-episode="${esc(card.id)}"${i?' hidden':''}>
    <div class="route-overview">${recapLens(card,i)}<div class="route-overtext">
      <div class="route-label"><b>${esc(labels.length?labels.join(" · "):"已选定工作")}</b><span class="rec-mode">${esc(card.method)}</span></div>
      <h2>${esc(card.title)}${crew?'<span>　→　'+esc(crew.title)+'</span>':""}</h2><p>${esc(summary)}</p>
    </div></div>
    <div class="branch-panel"><div class="fork-tabs" role="group" aria-label="逐步对照不同选项">${tabs}</div>
      <div class="fork-content" aria-live="polite">${forkContent(card,active)}</div>
    </div>
    <details class="trip-facts"><summary>${real?"看完整经过和现实例子":"看已记录的选择"}</summary><dl class="facts">${decisions}</dl>${real}${crew?'<p>帮同伴　'+esc(crew.title)+'。 '+esc(card.relay.shown?crew.result:"没有记录到结果展示。")+'</p>':""}</details>
  </div>`;
}
function review(){
  if(!validProfile()||s.profile?.length!==6||s.cards.some(card=>taskRow(card.activity_id)<0))
    return "<h1>回看暂不可用</h1><p>记录不完整，请联系主持人核对。</p>";
  const max=c.times.review%60===0?c.times.review/60+" 分钟":c.times.review+" 秒";
  const cards=s.cards.map(routeRecord).join("")||'<p>这次没有选定主任务。你依然可以对照问卷和下趟分工，点开每行看具体选择。</p>';
  const pager=s.cards.length>1?`<div class="trip-pager"><button type="button" id="trip-back" disabled onclick="turnRecord(-1)">上一段</button>
    <span id="trip-now" aria-live="polite">1 / ${s.cards.length}</span>
    <button type="button" id="trip-next" onclick="turnRecord(1)">下一段</button></div>`:"";
  return `<div class="trip-head"><h1>平时喜欢的工作，下趟想接多少？</h1><p>看当时的选择怎样帮到方舟。橙色分数只来自下趟分工。</p></div>
    ${journey()}<div class="route-grid">${activityProfilePanel(s.cards[0]?.activity_id)}
      <section class="rec-tasks" aria-label="逐步对照">${cards}${pager}</section></div>
    <nav class="actions route-actions"><small>最多 ${max}，看图时继续计时。假设的选项不会改动记录。如有记录错误，请告诉实验员。</small>
    ${go(s.cards.some(card=>card.work)?"继续，比较感受":"进入独立写作","write")}</nav>${license()}`;
}
function profileComparison(){
  function lead(values){
    if(values.some(x=>x==null))return "有跳过的项目，点开左边各行看自己的选择。";
    const max=Math.max(...values),best=interests.filter((_,d)=>values[d]===max).map(([label])=>label);
    return best.length===6?"六类都是 "+max+" 分":best.join("、")+(best.length>1?" 并列最高":" 最高")+"（"+max+" 分）";
  }
  return `<div class="paired-lines"><div><b>问卷自评</b><span>${lead(s.scores)}</span></div><div><b>下趟分工</b><span>${lead(s.rosterScores)}</span></div></div>`;
}
function judgmentPage(a,title){
  if(!validProfile())return "<h1>暂时无法显示自评</h1><p>请联系主持人核对本场资料。</p>";
  return '<div class="rec-grid">'+interestPanel()+
    '<section class="rec-tasks"><div class="judgment-title">'+title+'<span>第 '+(s.index+1)+' 段，共 '+s.cardCount+' 段</span></div>'+
    reviewCard(s.card,s.index)+
    '<div class="judgment-prompt"><h2 id="j-question">'+esc(a[2])+'</h2></div>'+
    '<div class="judge-body" role="group" aria-labelledby="j-question">'+options("choice",a.slice(4,9))+'</div>'+
    '<div class="judge-reason"><label for="why">'+esc(a[9])+'</label>'+
    '<ul class="reason-cues" id="cue-list">'+s.reasonCues.map(q=>'<li>'+esc(q)+'</li>').join("")+'</ul>'+
    '<textarea id="why" aria-describedby="cue-list" placeholder="可以只写一点，也可以留空。" autocomplete="off" spellcheck="false"></textarea></div>'+
    '<nav class="actions"><small>按自己的感受选一项，不必和问卷一致。</small>'+
    btn("保存并继续",`data.choice?act('judge',{value:data.choice,reason:$('why').value}):warn('请选一项。')`,"primary")+
    '</nav></section></div>';
}

// P9. Shared prompts before writing. Keep both the task comparison and its source separate from the writing screen.
// Each reference is a fixed one-based questionnaire item, chosen for its
// activity content, never selected by a participant's rating or an outcome.
// The questionnaire key is unchanged. Activity counts never modify the self-rating.
// [reference, shared activity, concrete difference]. Parts come from the selected route.
const compareGuide = Object.freeze({
  K17:[7, "动手修好设备", "修家电可能要拆开机器。这次只需找出哪边电量不够，再换电池。"],
  K42:[26, "分析记录，寻找线索", "预报天气要推测接下来会发生什么。这次要查清已经发生的故障。"],
  K08:[21, "把想法画出来", "舞台布景要营造气氛。这次画线和做标记，是为了让别人看懂怎么接线。"],
  K31:[30, "整理资料，方便别人接手", "分邮件要把东西送对地方。这次整理检查单，是为了让同事知道先查哪一项。"],
  K25:[28, "把方法教给别人", "给一班学生上课，和单独带一位新人核对箱号，面对的人数和要教的内容都不同。"],
  K53:[17, "和别人商量合作条件", "谈合同要商定双方的条件。这次要商量谁能腾出人手或推车。"],
  K14:[24, "逐项核对物资", "盘点要查清还有多少物资。这次要核对检查结果，把箱子分给两组人。"],
  K66:[13, "把零件装到合适的位置", "组装电子零件重在把零件接好。这次还要试送箱子，想办法让箱子不再跑偏。"],
  K37:[8, "对照信息，判断原因或现状", "研究水污染可能要长期调查。这次要从互相矛盾的消息里判断哪条路能走。"],
  K72:[21, "用画面传达信息", "舞台布景用画面讲故事。这次画图，是为了让接班的人一眼看懂路线。"],
  K49:[28, "帮助别人学会一件事", "给一班学生上课，和陪一个人认路，交流的方式和场合不同。"],
  K20:[5, "协调人手和工作安排", "管理部门涉及许多长期安排。这次要排好四班车，还要想办法腾出车来应急。"],
});
const compareLinks={same:"感觉相近",different:"感觉不同",depends:"要看情况",unrelated:"没什么关系",unclear:"还说不准"};
const compareNext={yes:"愿意试试",maybe:"还没想好",no:"暂时不想"};
function compareInfo(card){
  const guide=compareGuide[card.activity_id];
  if(!guide || !card.work || !validProfile())return null;
  const [num,common,contrast]=guide, i=num-1,dim=i%6;
  const focus=routeFocus[card.activity_id],a=focus[1+"ABXY".indexOf(card.recap.plan)],b=focus[1+"ABXY".indexOf(card.recap.change)];
  const raw=Number(s.ratings?.[i]);
  if(!Number.isInteger(raw)||raw<1||raw>5||!c.docs.items[i]||!c.docs.choices[raw-1])return null;
  return {num,common,contrast,a,b,dim,score:s.scores[dim],category:interests[dim][0],
    item:c.docs.items[i],rating:c.docs.choices[raw-1]};
}
function compareValues(){
  return Object.fromEntries(["link","aspect","next"].map(k=>[k,data[k]||""]));
}
function pickCompare(el,field,value){
  if(s.stage!=="compare" || s.paused || navigating)return;
  data[field]=data[field]===value?"":value;
  const controls=el.parentElement.querySelectorAll("button");
  for(const b of controls)b.setAttribute("aria-pressed",String(data[field]===b.dataset[field]));
  act("form",{cardId:s.cards[s.index].id,values:compareValues()},true);
}
function saveComparison(skip){
  if(s.stage!=="compare"||s.paused||navigating)return;
  if(skip && Object.values(compareValues()).some(Boolean) && !confirm("跳过这段会清除刚选的回答，继续吗？"))return;
  act("compare",{cardId:s.cards[s.index].id,values:skip?{link:"",aspect:"",next:""}:compareValues()});
}
function compareSet(field,label,opts,example=''){
  const group="cmp-"+field;
  const items=Object.entries(opts).map(([code,txt])=>
    `<button type="button" data-${field}="${code}" aria-pressed="${data[field]===code}" onclick="pickCompare(this,'${field}','${code}')">${esc(txt)}</button>`).join("");
  return `<div class="cmp-pick"><h2 id="${group}">${esc(label)}</h2>${example?'<p class="cmp-example">'+esc(example)+'</p>':''}<div class="cmp-options" role="group" aria-labelledby="${group}">${items}</div></div>`;
}
function comparePage(){
  const card=s.cards[s.index],g=compareInfo(card),n=s.index+1,total=s.cards.length;
  if(!g)return '<h1>这段记录暂时无法对照</h1><p>请告诉实验员。你可以跳过这段。</p><button id="skipCompare" onclick="saveComparison(true)">跳过这段</button>';
  const refClass=interests[g.dim][1],crew=helpFor(card);
  const others=c.docs.items.map((item,i)=>i%6===g.dim?
    `<li${i===g.num-1?' class="cmp-current"':''}><span>${esc(item)}</span><b>${esc(c.docs.choices[Number(s.ratings[i])-1])}</b></li>`:"").join("");
  const choices=compareSet("aspect","只看主要工作，哪一部分更吸引你？",{a:g.a,b:g.b,neither:"两项都没吸引我",unsure:"说不准"})+
    compareSet("link","和问卷里这件事相比，你的感受怎样？",compareLinks)+
    compareSet("next","平时有机会，你愿意试试这样的事吗？",compareNext,card.example);
  return `<div class="cmp-title"><h1>这两件事给你的感受一样吗？</h1><strong>第 ${n} 段，共 ${total} 段</strong></div>
    <div class="cmp-pair">
      <div class="cmp-side cmp-survey">
        <div class="cmp-label">问卷里的活动<span>第 ${g.num} 题</span></div>
        <h2>${esc(g.item)}</h2>
        <div class="cmp-vote">当时你选了 <strong>${esc(g.rating)}</strong></div>
        <details><summary>${esc(g.category)}活动　${g.score} / 20　<span>查看这类题</span></summary>
        <p>这类题涉及${esc(refClass)}。这列只加总问卷里的 5 道题。分工另算。</p><ul>${others}</ul></details>
      </div>
      <div class="cmp-side cmp-task">
        <div><div class="cmp-label">这次的经历<span>${esc(card.method)}</span></div>
          <h2>${esc(card.title)}</h2>${dutyImpact(linkedJob(card))}<p>${esc(card.work)}</p>${crew?'<div class="cmp-count">另外选了「'+esc(crew.title)+'」</div>':""}
        </div>${recapLens(card,s.index)}
      </div>
    </div>
    <div class="cmp-bridge"><b>都可能要${esc(g.common)}</b><span>${esc(g.contrast)}</span></div>
    <div class="cmp-fields">${choices}</div>
    <nav class="cmp-nav"><small>可以不答。再点一次可取消。回答不会改变问卷分数。</small>
      <div><button id="skipCompare" type="button" onclick="saveComparison(true)">跳过这段</button>
      <button id="saveCompare" class="primary" type="button" onclick="saveComparison(false)">${n===total?"查看我的总结":"保存，下一段"} <span aria-hidden="true">→</span></button></div></nav>`;
}

// This is a reflection of explicit answers. Neither task frequency nor
// questionnaire scores determine the participant's interest or next step.
// One optional question, anchored to the first difference the student
// reported, otherwise to the first conditional/uncertain or similar pair.
// No algorithmic mismatch, no response required, no inferred personal trait.
const considerAgain={
  K17:"如果不用找故障，只要按说明换好零件，你的感受会一样吗？",
  K42:"假如只需要查明原因，不用负责修好设备，你还想接着查吗？",
  K08:"如果线路已经定好，只需要把它画得更容易看懂，你还想试吗？",
  K31:"如果整理好的单据只给自己用，你的感受会一样吗？",
  K25:"如果把给一班学生上课换成单独教一位同学，你的感受会变吗？",
  K53:"如果人手和时间都已定好，不需要再跟别人商量，你的感受会变吗？",
  K14:"如果只需要核对箱子的记录，不用决定怎么分，你还想试吗？",
  K66:"如果零件已经装好，只需要反复试送、找出问题，你还想试吗？",
  K37:"如果两边消息完全一致，不用判断哪条更可靠，你的感受会变吗？",
  K72:"如果换成给新生画校园路线图，你对画图这件事的感觉会变吗？",
  K49:"如果不用带人走一遍，只要写一份路线说明，你的感受会变吗？",
  K20:"如果不用赶时间，仍要协调两边的安排，你还想试吗？",
};
function takeawayPage(){
  const rows=s.cards.map(card=>({card,g:compareInfo(card),v:s.insights.find(v=>v.cardId===card.id)}));
  const picked=rows.filter(({v,g})=>g&&v&&(v.link||v.aspect||v.next));
  const trials=picked.filter(({v})=>v.next==="yes");
  const selected=picked.filter(({v})=>v.aspect==="a"||v.aspect==="b");
  const focus=picked.find(r=>r.v.link==="different")||picked.find(r=>["depends","unclear"].includes(r.v.link))||picked.find(r=>r.v.link==="same");
  const prompt=focus?`<div class="take-prompt"><b>换个情况想一想</b><span>${esc(considerAgain[focus.card.activity_id])}</span></div>`:"";
  const description=focus?.v.link==="different" ? "你觉得「"+esc(focus.g.item)+"」和「"+esc(focus.card.title)+"」带给你的感受不同。":selected.length
    ?"你觉得"+selected.map(({v,g})=>"「"+esc(g[v.aspect])+"」").join("、")+"更吸引你。"
    :picked.length?"下面是你刚刚对这些经历的看法。":"你没有填写对照问题。下面是问卷、分工和任务记录。";
  const lines=rows.map(({card,g,v})=>{
    if(!g || !v)return "";
    const result=v.link?compareLinks[v.link]:"未作比较";
    const aspect=v.aspect==="neither"?"两部分都没吸引我":v.aspect==="unsure"?"还说不准哪部分更吸引我":
      v.aspect?"吸引我的是「"+g[v.aspect]+"」":"";
    const next=v.next?({yes:"愿意试试",maybe:"还没决定要不要试",no:"暂时不想试"})[v.next]:"";
    const answer=[aspect,next].filter(Boolean).map(esc).join("，");
    const gLabel=esc(g.category)+"活动";
    const status=(!v.link&&!v.aspect&&!v.next)?"未填写":result;
    return `<div class="takeRow">
      <div class="take-q"><small>${gLabel}　${g.score} / 20</small>
        <strong>${esc(g.item)}</strong><span>问卷回答　${esc(g.rating)}</span></div>
      <div class="take-work"><small>${esc(card.method)}</small><strong>${esc(card.title)}</strong>${helpFor(card)?"":"<span>"+esc(card.summary)+"</span>"}${helpFor(card)?'<span class="crew-summary">另选了「'+esc(helpFor(card).title)+'」</span>':""}</div>
      <div class="take-say"><small>我的对照</small><strong>${esc(status)}</strong>${answer?"<span>"+answer+"</span>":""}</div>
    </div>`;
  }).join("");
  const goal=trials.length?
    `<div class="take-ideas"><b>你愿意尝试的事</b><ul>${trials.map(({card})=>"<li>"+esc(card.example)+"</li>").join("")}</ul></div>`:"";
  return `<div id="takeaway"><div class="cmp-title"><h1>我的兴趣和这次的选择</h1></div>
    <div class="route-grid">${activityProfilePanel()}
      <div class="take-overview">${profileComparison()}<p class="take-intro">${description}</p>
      <div class="take-list">${lines}</div>${goal}${prompt}</div></div>
    <nav class="cmp-nav"><small>问卷和分工分别计分。下一页独立写作，这些内容将收起。</small>
      <button class="primary" type="button" id="endTakeaway" onclick="act('takeaway')">进入独立写作 <span aria-hidden="true">→</span></button></nav></div>`;
}

function research(st) {
  if(st==="roster")return rosterPage();
  if(st==="compare")return comparePage();
  if(st==="takeaway")return takeawayPage();
  if (c.delivery === "PAPER" && st === "consent") {
    return "<h1>请确认参加条件</h1>" +
      '<section role="group" aria-labelledby="qualPrompt"><p id="qualPrompt">你已满 18 周岁，并且是在读大学生吗？</p>' +
      options("qual",["是","否"]) + "</section>" +
      '<section role="group" aria-labelledby="priorPrompt"><p id="priorPrompt">在今天这次实验之前，你看过或玩过这个游戏吗？</p>' +
      options("prior",["是","否"]) + "</section>" +
      '<nav class="actions">' + btn("不参加","paperConsent(false)") +
      btn("已签纸质同意书，继续","paperConsent(true)","primary") + "</nav>";
  }
  if (c.delivery === "PAPER" && st === "debrief") {
    return '<h1>已保存</h1><section>研究编号　<strong id="paperStudyId" style="overflow-wrap:anywhere">' +
      esc(s.id) + '</strong></section><p>请向实验员领取纸质结束说明，记下研究编号后再结束本场。</p>' +
      go("结束本场","end");
  }
  const d = c.docs,
    m = s.materials || [],
    num = {
      consent: "01",
      baseline: "02",
      review: "04",
      reflection: "05",
      judgment: "06",
      experience: "07",
      debrief: "08",
    }[st],
    a = d[num],
    title = a ? `<h1>${esc(a[0])}</h1>` : "";
  if (st === "consent") {
    let i = 0,
      b = a.map((t) => t.replace(/\[[^\]]+\]/g, () => m[i++]));
    return (
      title +
      `<details open><summary>请核对参加条件</summary>已满 18 周岁且为在读学生${options("qual", ["是", "否"])}此前是否接触过本原型${options("prior", ["是", "否"])}</details>` +
      b
        .slice(1, 9)
        .map((t, j) => (j % 2 ? `<h2>${esc(t)}</h2>` : para([t])))
        .join("") +
      ["agree", "contact", "quote"]
        .map(
          (k, j) =>
            "<section>" +
            esc(b[9 + j].replace(/^•\s*/, "").split("　")[0]) +
            options(k, j ? ["是", "否"] : ["同意", "不同意"]) +
            "</section>",
        )
        .join("") +
      para([a[12]]) +
      `<label><input type="checkbox" id="sign" ${data.sign ? "checked" : ""}>参与者签署或电子凭据　${s.id.slice(0, 8)}${fieldMode?"":"（仅供演练）"}</label><p>日期及时间　提交时自动记录<br>说明人　${esc(m[19])}　　说明版本　${esc(m[20])}</p>` +
      '<nav class="actions">' + btn("打印或保存副本", "print()") +
      btn("确认并继续", "consent()", "primary") + "</nav>"
    );
  }
  if (st === "baseline") return questionnaire();
  if (st === "allocate")
    return "<h1>问卷已保存</h1><p>系统会随机分组。下一步先练习怎么操作。</p>" + go("进入下一环节", "allocate");
  if (st === "review") return review();
  if (st === "reflection")
    return (
      title +
      para(a.slice(1)) +
      `<textarea id="draft" spellcheck="false" autocomplete="off" aria-label="独立写作"></textarea>
       <small>草稿会自动保存。时间到后，系统会提交已保存的文字。</small><nav class="actions">` +
      btn(
        "跳过本题",
        `if(confirm('跳过后无法返回修改，确认跳过吗？'))act('submit',{skip:true,text:''})`,
      ) +
      btn("提交并继续", `act('submit',{text:$('draft').value})`, "primary") + "</nav>"
    );
  if (st === "judgment") return judgmentPage(a,title);
  if (st === "experience")
    return (
      title +
      para([a[1]]) +
      Array.from(
        { length: 6 },
        (_, i) =>
          `<section>${esc(a[2 + i * 2])}${options("e" + i, ["1", "2", "3", "4", "5", "6", "7", "跳过"])}</section>`,
      ).join("") +
      `<h2>${a[14]}</h2>${a[15].split("？")[0]}？` +
      options("e6", [
        "从不",
        "少于每月一次",
        "每月",
        "每周",
        "大部分日子",
        "跳过",
      ]) +
      '<p>下列补充题可不填。</p><div class="fields">' +
      field("e7", "年级大类") +
      field("e8", "专业大类") +
      "</div>体验前对二维界面操作的熟悉程度（1 完全陌生至 5 非常熟悉）" +
      options("e9", ["1", "2", "3", "4", "5", "跳过"]) +
      btn(
        "提交体验问卷",
        `act('experience',{values:Array.from({length:10},(_,i)=>data['e'+i]||'跳过')})`,
      )
    );
  if (st === "debrief") {
    let j = 14;
    return (
      title +
      para(a.slice(1).map((t) => t.replace(/\[[^\]]+\]/g, () => m[j++]))) +
      "<section>研究编号　" +
      esc(s.id) +
      "</section>" +
      btn("打印或保存说明", "print()") +
      go("结束本场", "end")
    );
  }
  if (st === "ended") {
    sessionStorage.removeItem("v4");
    key = "";
    pending = null;
    data = {};
    if (c.delivery === "PAPER") {
      const message=s.done?"谢谢参与。请把电脑交还给实验员。":
        s.reason==="不同意"?"你已选择不参加。请把电脑交还给实验员。":
        s.reason==="资格未通过"?"本次不符合参加条件。请把电脑交还给实验员。":
        "本场已提前结束。请把电脑交还给实验员，并向实验员领取纸质结束说明。";
      return (fieldMode?"<h1>本场已结束</h1>":"<h1>本次演练已结束</h1>") +
        para([message]) + btn("返回首页","location.reload()");
    }
    return (
      (fieldMode?"<h1>本场已结束</h1>":"<h1>本次演练已结束</h1>") +
      para([s.reason || "已完成全部步骤。本页已清除当前场次的访问凭据。"]) +
      (fieldMode?"":btn("开始新的演练", "startSession()", "primary")) +
      btn("返回首页", "location.reload()")
    );
  }
}
let exposure, renderNumber = 0;
function render() {
  const currentRender = ++renderNumber;
  exposure?.disconnect();
  cancelAnimationFrame(moving);
  warn("");
  $("retry").hidden = true;
  const st = s.stage,
    game = ["task", "tutorial"].includes(st);
  if (game) onStageStart();
  const unsaved = pending?.at === screen(s) ? pending.p : null;
  data = { ...(unsaved?.values || s.form) };
  pageNo = data.page === 1 ? 1 : 0;
  document.body.className = game ? "game" : st;
  $("clock").textContent = s.paused ? "已暂停" : s.deadline ? timeLeft() : "";
  const paper=c.delivery==="PAPER";
  const stageLabel=paper&&st==="consent"?"01　参加条件":stages[st];
  $("stage").innerHTML = st === "ended" ? "" :
    `<span>${stageLabel}</span><progress value="${parseInt(stageLabel, 10)}" max="8" aria-label="当前步骤"></progress>`;
  $("foot").innerHTML = previewMode ? previewTools() :
    st === "ended" || (paper && (st==="consent"||st==="debrief"))
      ? ""
      : `<small>研究编号　${s.id.slice(0, 8)}</small>` +
        btn("退出本场", `if(confirm('确认退出本场吗？退出后无法继续。'))act('exit')`, "danger");
  if (s.paused) {
    app.innerHTML = "<h1>本场已暂停</h1><p>请保留页面，等待主持人恢复。</p>";
    return;
  }
  app.innerHTML = game ? play() : research(st);
  if ($("draft")) $("draft").value = unsaved?.text ?? s.draft ?? "";
  if ($("why")) $("why").value = data.why || "";
  if (st === "baseline")
    app.insertAdjacentHTML(
      "beforeend",
      '<div class="printOnly">' +
        c.docs.items
          .map(
            (q, i) =>
              "<p>" +
              (i + 1) +
              ". " +
              esc(q) +
              "　" +
              esc(c.docs.choices[Number(data["v" + i]) - 1] || "未答") +
              "</p>",
          )
          .join("") +
        "</div>",
    );
  if (game) bindGame();
  for (const el of app.querySelectorAll("input,textarea")) {
    if (game) continue;
    el.oninput = () => {
      if (el.id === "draft") return act("draft", { text: el.value }, true);
      if (el.type === "checkbox" && el.name) {
        for (let q of app.querySelectorAll('input[name="' + el.name + '"]'))
          if (q !== el) q.checked = false;
        data[el.name] = el.checked ? el.value : "";
      } else
        data[el.name || el.id] = el.type === "checkbox" ? el.checked : el.value;
      if (st === "baseline")
        app
          .querySelectorAll(".printOnly p")
          .forEach(
            (p, i) =>
              (p.textContent =
                i +
                1 +
                ". " +
                c.docs.items[i] +
                "　" +
                (c.docs.choices[Number(data["v" + i]) - 1] || "未答")),
          );
      updateCount();
      if(st!=="consent")act("form", { values: { ...data } }, true);
    };
  }
  updateCount();
  app.focus({preventScroll: true});
  window.scrollTo(0, 0);
  // A rendered screen starts its own timer once. Restoring the page keeps the
  // existing server deadline. A covered tab must not report new presentations.
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      if (currentRender === renderNumber && !document.hidden) afterPaint();
    }),
  );
}
function afterPaint() {
  if (previewMode || !s || s.paused || document.hidden) return;
  const st = s.stage;
  if(st==="roster")markDuty();
  if(st==="compare"&&!s.presented)act("compareShown",{cardId:s.cards[s.index].id},true);
  if(st==="takeaway"&&!s.presented)act("takeawayShown",{},true);
  if (st === "judgment" && !s.card.jShown) act("cardShown", {}, true);
  if (c.times[st] && !s.deadline && (st !== "review" || app.querySelector(".sideProfile")))
    act("ready", {}, true);
  if(st==="review"){
    exposure?.disconnect();
    // One event per episode, only when at least half of its box reaches
    // the unobscured viewport. Never interpret that event as attention.
    const header=document.querySelector("main > header");
    const shift=Math.max(0,header?.getBoundingClientRect().height||0);
    exposure=new IntersectionObserver((entries,ob)=>{
      if(document.hidden||s.stage!=="review"||s.paused)return;
      for(const {target,intersectionRatio,isIntersecting} of entries){
        if(!isIntersecting||intersectionRatio<.5||target.hidden||!target.isConnected)continue;
        ob.unobserve(target);
        const id=target.dataset.episode;
        if(s.cards.some(e=>e.id===id&&!e.shown))act("reviewVisible",{id},true);
      }
    },{threshold:[0.5],rootMargin:"-"+Math.ceil(shift)+"px 0px 0px 0px"});
    for(const el of app.querySelectorAll(".record[data-episode]"))exposure.observe(el);
    return;
  }
  if (st !== "task") return;
  if (s.step === 2 && !s.change && !s.feedbackShown && $("feedbackNote")) act("feedback", {}, true);
  if (s.step === 3 && !s.displayed && app.querySelector(".finishRow")) act("display", {}, true);
  if(s.helpAnswers?.length===2 && !s.helpDisplayed && app.querySelector(".relay-done")) act("helpDisplay",{},true);
  if (!$("map") || s.open || s.chosen) return;
  exposure?.disconnect();
  exposure = new IntersectionObserver((entries, observer) => {
    for (const {isIntersecting, intersectionRatio, target} of entries) {
      if (!isIntersecting || intersectionRatio < 0.5 || !target.isConnected || document.hidden || s.open || s.chosen) continue;
      observer.unobserve(target);
      if (!s.seen.includes(target.id)) act("visible", {id: target.id}, true);
    }
  },{threshold:[0.5]});
  for (const {activity_id} of c.tasks[s.eventIndex].options) exposure.observe($(activity_id));
}
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) requestAnimationFrame(afterPaint);
});
