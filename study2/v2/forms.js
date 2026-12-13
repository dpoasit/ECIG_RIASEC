let data = {},
  pageNo = 0;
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
function warn(t) {
  $("msg").textContent = t;
}
function consent() {
  if (!data.qual || !data.prior || !data.agree)
    return warn("请先完成资格核对并选择是否参加。");
  if (data.agree === "同意" && (!data.contact || !data.quote || !data.sign))
    return warn("请分别选择复联、引用意愿，并勾选演练凭据。");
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
  pageNo = n;
  data.page = n;
  act("form", { values: { ...data } });
}
function submitBase() {
  let values = c.docs.items.map((_, i) => data["v" + i] || "skip");
  if (
    values.includes("skip") &&
    !confirm(
      "还有题目未填写。按当前演练规则，跳过后本场将提前结束。确认提交吗？",
    )
  )
    return;
  act("baseline", { values });
}
function questionnaire() {
  const d = c.docs,
    a = d["02"],
    j = pageNo * 7;
  return (
    `<h1>${a[j].slice(2)}</h1><small>${a[j + 1]}</small>${para(a.slice(j + 2, j + 4))}<div class="matrix"><table><thead><tr><th>题号</th><th>工作活动</th>${d.choices.map((x) => "<th>" + x + "</th>").join("")}</tr></thead><tbody>` +
    d.items
      .map((t, i) =>
        Math.floor(i / 15) !== pageNo
          ? ""
          : `<tr><td>${i + 1}</td><td>${t}</td>` +
            d.choices
              .map(
                (l, k) =>
                  `<td><label><input type="checkbox" name="v${i}" aria-label="${i + 1} ${l}" value="${k + 1}" ${data["v" + i] === String(k + 1) ? "checked" : ""}></label></td>`,
              )
              .join("") +
            "</tr>",
      )
      .join("") +
    `</tbody></table></div><p>${a[j + 4]}</p><aside>${a[j + 5]}<br>${a[j + 6]}</aside><nav><b id="count"></b>` +
    (pageNo
      ? btn("上一页", "turn(0)") +
        btn("保存副本", "print()") +
        btn("提交问卷", "submitBase()")
      : btn("下一页", "turn(1)")) +
    "</nav>"
  );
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
    title = a ? `<h1>${a[0]}</h1>` : "";
  if (st === "consent") {
    let i = 0,
      b = a.map((t) => t.replace(/\[[^\]]+\]/g, () => m[i++]));
    return (
      title +
      `<details open><summary>主持人核对 · 演练资格</summary>已满 18 周岁且为在读学生${options("qual", ["是", "否"])}此前是否接触过本原型${options("prior", ["是", "否"])}</details>` +
      b
        .slice(1, 9)
        .map((t, j) => (j % 2 ? `<h2>${t}</h2>` : para([t])))
        .join("") +
      ["agree", "contact", "quote"]
        .map(
          (k, j) =>
            "<section>" +
            esc(b[9 + j].split("。")[0].replace(/^•\s*/, "") + "。") +
            options(k, j ? ["是", "否"] : ["同意", "不同意"]) +
            "</section>",
        )
        .join("") +
      para([a[12]]) +
      `<label><input type="checkbox" id="sign" ${data.sign ? "checked" : ""}>参与者签署或电子凭据　${s.id.slice(0, 8)}（仅供演练）</label><p>日期及时间　提交时自动记录<br>说明人　${esc(m[19])}　　说明版本　${esc(m[20])}</p>` +
      btn("打印或保存副本", "print()") +
      btn("确认并继续", "consent()")
    );
  }
  if (st === "baseline") return questionnaire();
  if (st === "allocate")
    return "<h1>问卷已保存</h1>" + go("进入下一环节", "allocate");
  if (st === "review")
    return (
      title +
      para([
        a[1],
        a[2]
          .replace("[统一回看时长]", c.times.review + " 秒")
          .replace("[核准结束方式]", "“结束回看”"),
      ]) +
      `<div class="columns"><section><h2>工作活动自评</h2><small>以下为问卷原始选择，六维计分规则待确认。</small><div class="responses">${s.baseline.map((x, i) => `<p>${i + 1}. ${d.items[i]} <b>${d.choices[Number(x) - 1]}</b></p>`).join("")}</div></section><section><h2>本次任务记录</h2>${s.cards.map((t, i) => `<p>记录 ${i + 1}<br>${esc(t.text)}</p>`).join("") || "本次未查看活动。"}</section></div>` +
      go("结束回看", "write")
    );
  if (st === "reflection")
    return (
      title +
      para(a.slice(1)) +
      `<textarea id="draft" aria-label="独立写作">${esc(s.draft)}</textarea>` +
      btn(
        "跳过本题",
        `if(confirm('跳过后无法返回修改，确认跳过吗？'))act('submit',{skip:true,text:''})`,
      ) +
      btn("提交并继续", `act('submit',{text:$('draft').value})`)
    );
  if (st === "judgment")
    return (
      title +
      `<section>${esc(a[1].replace("____", String(s.index + 1)).replace("[按本人的真实事实卡显示]", s.card.text))}</section>` +
      para(a.slice(2, 4)) +
      options("choice", a.slice(4, 9)) +
      `<label>${a[9]}<textarea id="why">${esc(data.why)}</textarea></label><p>${a[10]}　${s.index + 1} / ${s.cardCount}</p>` +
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
          `<section>${a[2 + i * 2]}${options("e" + i, ["1", "2", "3", "4", "5", "6", "7", "跳过"])}</section>`,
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
      "<p>下列补充题可不填。</p>" +
      field("e7", "年级大类") +
      field("e8", "专业大类") +
      "体验前对二维界面操作的熟悉程度（1 完全陌生至 5 非常熟悉）" +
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
      s.id +
      "</section>" +
      btn("打印或保存说明", "print()") +
      go("结束本场", "end")
    );
  }
  if (st === "ended") {
    sessionStorage.removeItem("v2");
    key = "";
    return (
      "<h1>本次演练已结束</h1>" +
      esc(s.reason) +
      btn("开始新的演练", "location.reload()")
    );
  }
}
function render() {
  const st = s.stage,
    game = ["task", "tutorial"].includes(st);
  data = { ...s.form };
  pageNo = data.page === 1 ? 1 : 0;
  document.body.classList.toggle("game", game);
  $("clock").textContent = s.deadline ? timeLeft() : "";
  $("foot").innerHTML =
    st === "ended"
      ? ""
      : `<small>研究编号　${s.id.slice(0, 8)}</small>` +
        btn("退出本场", `if(confirm('确认退出本场吗？'))act('exit')`);
  if (s.paused) {
    app.innerHTML = "已暂停，请等待主持人恢复。";
    return;
  }
  app.innerHTML = game ? play() : research(st);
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
              q +
              "　" +
              (c.docs.choices[Number(data["v" + i]) - 1] || "未答") +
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
      act("form", { values: { ...data } }, true);
    };
  }
  updateCount();
  window.scrollTo(0, 0);
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      if (s.stage !== st || s.paused) return;
      if (st === "judgment" && !s.card.jShown) act("cardShown", {}, true);
      if (c.times[st] && !s.deadline) act("ready", {}, true);
      if (st === "task" && $("map"))
        for (let t of c.task.options)
          if (!s.seen.includes(t.activity_id))
            act("visible", { id: t.activity_id }, true);
      if (st === "task" && s.step === 3 && !s.displayed)
        act("display", {}, true);
    }),
  );
}
