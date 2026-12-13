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
function consent() {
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
        btn("保存副本", "print()") +
        btn("提交问卷", "submitBase()", "primary")
      : btn("下一页", "turn(1)", "primary")) +
    "</div></nav>"
  );
}
function review() {
  const a = c.docs["04"];
  // Order and wording follow 兴趣前测.py and the six-item review sheet.
  const labels = ["实际型活动", "研究型活动", "艺术型活动", "社会型活动", "企业型活动", "常规型活动"];
  if (!Array.isArray(s.scores) || s.scores.length !== labels.length ||
      s.scores.some((v) => !Number.isInteger(v) || v < 0 || v > 20)) {
    return "<h1>回看暂不可用</h1><p>本场自评记录不完整，请联系主持人核对。</p>";
  }
  return `<h1>${esc(a[0])}</h1>${para([
    a[1],
    a[2].replace("[统一回看时长]", c.times.review + " 秒").replace("[核准结束方式]", "“结束回看”"),
  ])}
    <div class="columns">
      <section><h2>工作活动自评</h2>
        <p>以下六项来自任务前的问卷。每项合计五道题，范围为 0–20 分，按固定顺序列出。</p>
        <dl class="scores">${labels.map((label, i) =>
          `<div><dt>${label}</dt><dd>${s.scores[i]}</dd></div>`).join("")}</dl>
        <small>分数越高，表示你在这次问卷里越喜欢做这类活动。任务中的选择没有计入这些分数。</small>
      </section>
      <section><h2>本次任务记录</h2>
        ${s.cards.map((card, i) => `<div class="record" data-episode="${esc(card.id)}"><small>记录 ${i + 1}</small><p>${esc(card.text)}</p></div>`).join("") ||
          "<p>本次没有确认活动。</p>"}
      </section>
    </div><nav class="actions">${go("结束回看", "write")}</nav>${license()}`;
}
function research(st) {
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
    return "<h1>问卷已保存</h1><p>继续后，系统会随机分配交互方式并进入操作练习。</p>" + go("进入下一环节", "allocate");
  if (st === "review") return review();
  if (st === "reflection")
    return (
      title +
      para(a.slice(1)) +
      `<textarea id="draft" spellcheck="false" autocomplete="off" aria-label="独立写作"></textarea>
       <small>草稿自动保存。到时将锁定本机服务已保存的内容。</small><nav class="actions">` +
      btn(
        "跳过本题",
        `if(confirm('跳过后无法返回修改，确认跳过吗？'))act('submit',{skip:true,text:''})`,
      ) +
      btn("提交并继续", `act('submit',{text:$('draft').value})`, "primary") + "</nav>"
    );
  if (st === "judgment")
    return (
      title +
      `<section>${esc(a[1].replace("____", String(s.index + 1)).replace("[按本人的真实事实卡显示]", () => s.card.text))}</section>` +
      para(a.slice(2, 4)) +
      options("choice", a.slice(4, 9)) +
      `<label>${esc(a[9])}<textarea id="why"></textarea></label><p>${esc(a[10])}　${s.index + 1} / ${s.cardCount}</p>` +
      btn(
        "保存并继续",
        `data.choice?act('judge',{value:data.choice,reason:$('why').value}):warn('请选一项。')`,
      )
    );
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
  $("stage").innerHTML = st === "ended" ? "" :
    `<span>${stages[st]}</span><progress value="${parseInt(stages[st], 10)}" max="8" aria-label="当前步骤"></progress>`;
  $("foot").innerHTML = previewMode ? previewTools() :
    st === "ended"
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
        if(!isIntersecting||intersectionRatio<.5||!target.isConnected)continue;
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
