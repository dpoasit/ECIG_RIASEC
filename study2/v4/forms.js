let data = {},
  pageNo = 0;
const stages = {
  consent: "01　说明与同意",
  baseline: "02　工作活动问卷",
  allocate: "02　问卷已提交",
  tutorial: "03　操作练习",
  task: "03　共同任务",
  review: "04　事实回看",
  reflection: "05　独立写作",
  judgment: "06　经历判断",
  experience: "07　体验问卷",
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
  const card=review?s.cards[index]:s.stage==="judgment"&&index===s.index?s.card:null;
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
    if(!card.jShown)act("cardShown",{},true);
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
// Fixed order and the same baseline on both pages. Never recommend a row
// for an episode. Page 05 receives neither scores nor task records.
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
    '<small>每类 5 题，只有问卷计分。一次选择不能决定你适合哪种职业。</small></section>';
}
function review() {
  const a=c.docs["04"];
  if(!validProfile())return "<h1>回看暂不可用</h1><p>自评记录不完整，请联系主持人核对。</p>";
  const max=c.times.review%60===0?c.times.review/60+" 分钟":c.times.review+" 秒";
  const note="最多可看 "+max+"，看图时继续计时。记录不全或出现别人的记录，请告诉实验员。";
  const cards=s.cards.map((card,i)=>reviewCard(card,i,true)).join('')||
    '<p>这次没有选定活动，你可以回看自己的问卷。</p>';
  const pager=s.cards.length>1?'<div class="trip-pager"><button type="button" id="trip-back" disabled onclick="turnRecord(-1)">上一段</button>'+
    '<span id="trip-now" aria-live="polite">1 / '+s.cards.length+'</span>'+
    '<button type="button" id="trip-next" onclick="turnRecord(1)">下一段</button></div>':"";
  return '<div class="trip-head"><h1>'+esc(a[0])+'</h1>'+
    (s.cards.length?'<p>选择一段经历，点图片看具体步骤。</p>':'')+'</div>'+
    journey()+'<div class="rec-grid">'+interestPanel()+
    '<section class="rec-tasks" aria-label="这次的任务经历">'+cards+pager+
    '<nav class="actions"><small>'+esc(note)+'</small>'+go("结束回看","write")+'</nav></section></div>'+license();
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
function research(st) {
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
  if (st === "judgment" && !s.card.jShown) act("cardShown", {}, true);
  if (c.times[st] && !s.deadline && (st !== "review" || app.querySelector(".scores")))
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
