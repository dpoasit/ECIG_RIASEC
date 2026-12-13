function play() {
  const g = s.arm === "GAME",
    t = c.task,
    o = t.options.find((x) => x.activity_id === (s.chosen || s.open));
  if (s.stage === "tutorial") {
    const labels = [
      "开始练习",
      "查看练习杯",
      "返回",
      "确认放置练习杯",
      g ? "将练习杯放入托盘" : "查看系统放置练习杯",
    ];
    let i = 0,
      d = c.docs[g ? "03G" : "03S"],
      args = [
        t.shared_goal.replace(/。$/, ""),
        t.initial_budget + " 个行动点",
        "免费",
        "扣除 1 点，不能更换活动",
        c.times.task + " 秒",
        "完成所选活动、到时或退出",
        g ? "方向键、WASD 或鼠标" : "场景中的设备",
        "“查看详情”",
        "“返回”",
        "“确认活动”",
        g ? "拖动或点选" : "“继续查看”",
      ];
    return (
      "<h1>" +
      d[0] +
      "</h1>" +
      para(d.slice(1).map((l) => l.replace(/\[[^\]]+\]/g, () => args[i++]))) +
      "<section><b>操作练习　" +
      (s.practice + 1) +
      " / 5</b><p>" +
      [
        "请先熟悉操作。",
        "练习台上有一只杯子。",
        "请将杯子放到托盘上。",
        "练习台 · 查看并确认放置任务。",
        g ? "拖动杯子，或先选杯子、再点托盘。" : "系统将杯子放到托盘上。",
      ][s.practice] +
      "</p>" +
      (g && !s.practice
        ? '<div class="map" id="map"><button id="bench" style="left:77%;top:27%" onclick="event.stopPropagation();move(77,27)">练习台</button><img id="bot" src="/robot.svg"></div>点击练习台，靠近后开始。'
        : "") +
      (s.practice === 4
        ? '<div class="desk">' +
          piece("☕", "cup") +
          slot("托盘", "cup") +
          "</div>"
        : "") +
      (g && s.practice === 4
        ? ""
        : `<button id="nextPractice" onclick="practice()">${labels[s.practice]}</button>`) +
      "</section>"
    );
  }
  let h = `<div class="row"><h1>${t.title}</h1><b>行动点　${s.budget} / ${t.initial_budget}</b></div>${t.shared_goal}`;
  if (!o)
    return (
      h +
      `<p>${g ? "点击设备前往，靠近后按 E 或再次点击查看。也可用方向键或 WASD 移动。" : "点击设备查看详情。可以返回场景，比较不同的办法。"}</p><div id="map" class="map">${t.options.map((v, i) => `<button id="${v.activity_id}" style="left:${i % 2 ? 77 : 23}%;top:${i > 1 ? 73 : 27}%" onclick="visit(${i},event)"><i>${["⚙", "⌁", "⤴", "▤"][i]}</i>${["组件检测台", "运行监测台", "旁路设计台", "核查工作台"][i]}</button>`).join("")}${g ? '<img id="bot" src="/robot.svg">' : ""}</div>` +
      leave()
    );
  if (!s.chosen)
    return (
      h +
      `<section><small>查看详情　/　确认后消耗 ${o.cost} 个行动点</small><h2>${o.title}</h2><p>${o.goal_contribution}</p>${o.process_key_points.join(" → ")}<nav>${go("返回", "back") + go("确认活动", "confirm", { id: s.open })}</nav></section>` +
      leave()
    );
  const n = s.step;
  return (
    h +
    `<section><small>${o.title}　 /　${n === 3 ? "完成" : n + 1 + " / 3"}</small><h2>${n === 3 ? o.outcome_text : g ? instructions[s.chosen][n] : "系统演示 · " + o.process_key_points[n]}</h2>${workspace(s.chosen, n, g)}<p id="hint" role="status"></p>` +
    (n === 3
      ? go("结束任务并回看", "finish")
      : g
        ? "<small>请根据上方提示操作。拖放也可用依次点选代替。</small>"
        : `<p>${c.tools[s.chosen][n][0]}</p>` + btn("继续查看", "stepDone()")) +
    "</section>" +
    (n < 3 ? leave() : "")
  );
}
const instructions = {
  K42: [
    "移动下方时间轴，使两条记录的起点对齐",
    "在波形上点选波动最明显的时段",
    "核对报警记录，断开对应支路",
  ],
  K17: [
    "把待检组件接到空闲接口",
    "点选待检接口，读取电压",
    "将备用件装到电压偏低的接口",
  ],
  K08: [
    "把弯管放在可以绕开故障点的位置",
    "沿上方管线从左到右滑动，预览走向",
    "点击末端弯管，将它转向右侧出口",
  ],
  K31: [
    "依照先后关系，将前两张卡放进对应位置",
    "点选重复项，换成遗漏的检查项",
    "按核查顺序逐项点选，完成复核",
  ],
};
function practice() {
  act("practice", { arm: s.arm, part: s.practice });
}
function leave() {
  return btn(
    "提前结束任务",
    `if(confirm('确认结束当前任务并进入回看吗？'))act('finish')`,
  );
}
function piece(t, v) {
  return `<button class="piece" draggable="true" data-piece="${v}">${t}</button>`;
}
function slot(t, v) {
  return `<button class="slot" data-slot="${v}">${t}</button>`;
}
function target(t, v) {
  return `<button data-target="${v}">${t}</button>`;
}
function workspace(id, n, g) {
  const k = Math.min(3, n + (g ? 0 : 1)),
    active = g && n < 3;
  let inner = "";
  if (id === "K42") {
    const wave = `<svg viewBox="0 0 600 64"><path fill="none" stroke="currentColor" stroke-width="3" d="M0 35 L70 34 110 37 200 35 238 36 255 10 270 53 290 6 311 59 334 17 355 34 400 35 490 33 600 36"/></svg>`;
    inner =
      `<div class="trace ${k > 1 ? "marked" : ""}"><div>记录 A　08:00</div>${wave}<div id="strip" style="width:100%;margin-left:${k ? 0 : 19}%">记录 B　08:00${wave}</div>${active && !n ? '<input aria-label="移动记录 B" type="range" id="slider" min="-25" max="25" value="19">' : ""}<div class="segments">${["Ⅰ", "Ⅱ", "Ⅲ"].map((t, i) => (active && n === 1 ? target(t, i) : `<b>${t}</b>`)).join("")}</div></div>` +
      (k >= 2
        ? "报警记录　Ⅱ 时段 · B 支路　" +
          (active && n === 2
            ? target("A　接通", 0) + target("B　接通", 1)
            : k === 3
              ? "B 已断开"
              : "")
        : "");
  }
  if (id === "K17")
    inner =
      (active && n !== 1 ? piece(n ? "备用件 5V" : "待检组件", "B") : "") +
      "<p>标准电压　5 V</p>" +
      [
        "A　5 V",
        k === 3 ? "B　5 V" : k >= 2 ? "B　2 V" : k ? "B　已连接" : "B　空闲",
      ]
        .map((l, i) =>
          !active
            ? `<b>${l}</b>`
            : n === 1
              ? target(l, i)
              : slot(l, i ? "B" : "A"),
        )
        .join("");
  if (id === "K08")
    inner =
      (active && !n ? piece("╭ ─ ╮", "pipe") : "") +
      '<div class="pipes" id="pipes">' +
      (k
        ? `╭ ━━━━━━ ${active && n === 2 ? target("╮", 1) : k === 3 ? "┓" : "╮"}`
        : slot("上方通道", "pipe")) +
      "<br>入口 ┛　" +
      (active && !n ? slot("× 故障", "blocked") : "× 故障") +
      "　" +
      (k === 3 ? "┗" : "┃") +
      " 出口</div>" +
      (active && n === 1
        ? '<input id="slider" aria-label="预览走向" type="range" value="0">'
        : "");
  if (id === "K31")
    inner =
      "<p>依赖关系　检查前先断开，检查后复位。</p>" +
      (active && !n
        ? piece("检查", "2") +
          piece("断开", "1") +
          "<br>" +
          slot("第 1 项", "1") +
          slot("第 2 项", "2")
        : "") +
      (k
        ? ["断开", "检查", k > 1 ? "复位" : "检查"]
            .map((v, i) => (active ? target(v, i) : `<b>${v}</b>`))
            .join("")
        : "");
  return `<div class="desk ${g ? "" : "demo"}" data-id="${id}-${n}">${inner}</div>`;
}
function stepDone() {
  if (s.step < 3)
    act("step", { step: s.step, answer: c.tools[s.chosen][s.step][0] });
}
function bindGame() {
  if ($("map")) {
    $("map").onclick = (e) => {
      let r = $("map").getBoundingClientRect();
      move(
        (100 * (e.clientX - r.left)) / r.width,
        (100 * (e.clientY - r.top)) / r.height,
      );
    };
    position();
  }
  const desk = app.querySelector(".desk");
  if (!desk) return;
  if (s.arm !== "GAME" || s.step >= 3) {
    desk.inert = true;
    desk.classList.add("demo");
    return;
  }
  let held,
    ordered = 0;
  function retry() {
    if ($("hint")) $("hint").textContent = "请对照当前状态，再试一次。";
    else warn("请先选中杯子，再选择托盘。");
  }
  for (let el of desk.querySelectorAll("[data-piece]"))
    el.onclick = el.ondragstart = (e) => {
      e.dataTransfer?.setData("text/plain", el.dataset.piece);
      held = el;
      desk
        .querySelectorAll(".piece")
        .forEach((t) => t.classList.toggle("selected", t === el));
    };
  for (let el of desk.querySelectorAll("[data-slot]")) {
    el.ondragover = (e) => e.preventDefault();
    el.onclick = el.ondrop = (e) => {
      e.preventDefault();
      if (!held || held.dataset.piece !== el.dataset.slot) return retry();
      if (s.stage === "tutorial") return practice();
      el.textContent = held.textContent;
      el.disabled = held.disabled = true;
      held = null;
      if (s.chosen !== "K31" || ++ordered === 2) stepDone();
    };
  }
  for (let el of desk.querySelectorAll("[data-target]"))
    el.onclick = () => {
      let v = Number(el.dataset.target);
      if (s.chosen === "K31" && s.step === 2) {
        if (v !== ordered) return retry();
        el.disabled = true;
        el.textContent += " ✓";
        if (++ordered === 3) stepDone();
        return;
      }
      if (v !== (s.chosen === "K31" ? 2 : 1)) return retry();
      stepDone();
    };
  if ($("slider")) {
    let r = $("slider");
    r.oninput = () => {
      if ($("strip")) $("strip").style.marginLeft = r.value + "%";
      else
        $("pipes").style.background =
          "linear-gradient(90deg,#2e685e " + r.value + "%,transparent 0)";
    };
    r.onchange = () =>
      ($("strip") ? Math.abs(r.value) <= 3 : r.value >= 95)
        ? stepDone()
        : retry();
  }
}
