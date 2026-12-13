import { randomUUID as uid, randomInt } from "node:crypto";
import { readFileSync } from "node:fs";
export const read = (f) =>
  readFileSync(new URL(f, import.meta.url), "utf8").replace(/^\uFEFF/, "");
export const cfg = JSON.parse(read("config.json")),
  rules = JSON.parse(read("settings.json")),
  task = cfg.task,
  times = cfg.timing_demo_only_seconds;
export const iso = (t) => new Date(t).toISOString(),
  check = (x) => {
    if (!x) throw Error("当前状态不允许此操作，请刷新核对进度");
  };
check(
  cfg.source_status === "SYNTHETIC" &&
    !cfg.formal_mode_enabled &&
    cfg.candidate_only,
);
export const shuffle = (a) => {
  for (let i = a.length - 1; i; i--) {
    let j = randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
export const fresh = () => ({
  id: uid(),
  person: uid(),
  token: uid(),
  stage: "consent",
  start: Date.now(),
  budget: task.initial_budget,
  logs: [],
  cards: [],
  forms: {},
  practice: 0,
  step: 0,
  rev: 0,
});
export const option = (id) => task.options.find((o) => o.activity_id === id);
export const tools = {
  K17: [
    ["接口 B 空闲，接入 B", "接入占用的 A"],
    ["读取 B 表值 2V", "读取无关 A 表"],
    ["替换 B 的低压件", "替换正常 A 件"],
  ],
  K42: [
    ["将两条记录的 08:00 对齐", "将 08:00 对到 09:00"],
    ["标记 Ⅱ 段峰值", "标记 Ⅰ 段平线"],
    ["隔离同一时段报警的 B 支路", "隔离无报警的 A 支路"],
  ],
  K08: [
    ["在故障点上方放置弯管", "直穿故障点"],
    ["沿上方管线预览到出口", "沿断路预览"],
    ["旋转末端接入右侧出口", "保留朝下的断口"],
  ],
  K31: [
    ["先断开，再检查", "先检查，再断开"],
    ["划去重复检查，补上复位", "再加一次检查"],
    ["断开 → 检查 → 复位", "复位 → 断开 → 检查"],
  ],
};
export const diagrams = {
  K17: "A ● 已连接  5V　│　B ○ 待检  2V　│　标准 5V",
  K42: "时段　Ⅰ　Ⅱ　Ⅲ　　记录 A ▁▇▁　记录 B ▁▇▁　　Ⅱ 段 B 支路报警",
  K08: "入口 ─╮　╭→ 出口　　中央 × 故障　　上方通道可用",
  K31: "依赖　断开 → 检查 → 复位　　清单　断开、检查、检查",
};
export function log(
  s,
  type,
  actor = "system",
  id = s.chosen || s.open || "",
  detail = "",
  before = s.budget,
) {
  const t = Math.max(Date.now() - s.start, s.logs.at(-1)?.t_ms || 0);
  s.logs.push({
    seq: s.logs.length + 1,
    t_ms: t,
    time: iso(s.start + t),
    stage: s.stage,
    event_type: type,
    executor: actor,
    activity_id: id,
    detail,
    budget_before: before,
    budget_after: s.budget,
    result_displayed: !!s.displayed,
    outcome_id: s.step === 3 ? option(s.chosen)?.outcome_id : "",
  });
}
function enter(s, stage) {
  if (stage === "ended") s.endTime = iso(Date.now());
  s.stage = stage;
  s.clock = null;
  s.deadline = null;
  log(s, "enter_" + stage);
}
function finish(s, why) {
  s.taskStatus = why;
  for (const o of task.options) {
    let events = s.logs.filter(
      (e) =>
        e.activity_id === o.activity_id &&
        ["open", "confirm", "step", "complete", "display"].includes(
          e.event_type,
        ),
    );
    if (!events.length) continue;
    let steps = events.filter((e) => e.event_type === "step"),
      actor = steps[0]?.executor || "none";
    let text =
      s.chosen !== o.activity_id
        ? "你查看了「" + o.title + "」，未确认。"
        : "你选择了「" +
          o.title +
          "」。" +
          (steps.length
            ? (actor === "system" ? "系统展示了" : "你完成了") +
              steps.map((e) => e.detail).join("、") +
              "。"
            : "") +
          (steps.length < 3
            ? "活动未完成。"
            : s.displayed
              ? "系统显示：" + o.outcome_text
              : "结果未展示。");
    s.cards.push({
      id: uid(),
      text,
      actor,
      seq: events.map((e) => e.seq),
      order: events[0].seq,
    });
  }
  s.cards.sort((a, b) => a.order - b.order);
  s.index = 0;
  enter(s, "review");
}
function lock(s, text, missing) {
  s.text = text;
  s.missing = missing;
  s.locked = iso(Date.now());
  s.textId = uid();
  delete s.draft;
  log(s, "locked");
  enter(s, s.cards.length ? "judgment" : "experience");
  if (!s.cards.length) log(s, "no_cards");
}
export function tick(s) {
  if (!s.paused && s.deadline && Date.now() >= s.deadline) {
    s[s.stage + "End"] = s.deadline;
    log(s, "timeout");
    if (s.stage === "task") finish(s, "到时");
    else if (s.stage === "review") enter(s, "reflection");
    else lock(s, s.draft || "", s.draft?.trim() ? "" : "到时空白");
    s.rev++;
  }
}
export function change(s, p, db) {
  const a = p.action,
    n = Date.now(),
    stage = s.stage,
    game = s.arm === "GAME",
    o = option(s.chosen),
    who = "participant";
  if (
    (a === "allocate" && s.arm) ||
    (a === "submit" && s.locked) ||
    (a === "confirm" && s.chosen === p.id && s.chosen)
  )
    return;
  check(!s.paused && stage !== "ended" && p.rev === s.rev);
  const at = (x) => check(stage === x),
    record = () => log(s, a, who);
  if (a === "exit") {
    record();
    s.reason = "退出";
    s.exitStage = stage;
    if (s.clock) s[stage + "End"] = n;
    if (stage === "task") finish(s, "退出");
    if (stage === "reflection") lock(s, "", "退出");
    enter(s, "ended");
  } else if (a === "consent") {
    at("consent");
    check(
      ["yes", "no"].includes(p.eligible) && ["yes", "no"].includes(p.prior),
    );
    s.eligible = p.eligible === "yes" && p.prior === "no";
    s.prior = p.prior;
    check(
      typeof p.agree === "boolean" &&
        (!p.agree ||
          (p.credential === s.id.slice(0, 8) &&
            typeof p.quote === "boolean" &&
            typeof p.contact === "boolean")),
    );
    s.credential = p.agree ? p.credential : "";
    s.agree = p.agree === true;
    s.quote = !!p.quote;
    s.contact = !!p.contact;
    s.consentTime = iso(n);
    record();
    if (!s.agree || !s.eligible) s.reason = !s.agree ? "不同意" : "资格未通过";
    enter(s, s.reason ? "ended" : "baseline");
  } else if (a === "baseline") {
    at("baseline");
    check(
      Array.isArray(p.values) &&
        p.values.length === 30 &&
        p.values.every(
          (x) => typeof x === "string" && /^[1-5]$|^skip$/.test(x),
        ),
    );
    s.baseline = p.values;
    s.baseTime = iso(n);
    record();
    if (p.values.includes("skip")) s.reason = "前测缺失";
    enter(s, s.reason ? "ended" : "allocate");
  } else if (a === "allocate") {
    at("allocate");
    check(
      s.eligible &&
        s.agree &&
        s.baseline &&
        !s.reason &&
        (!rules.stop || n < Date.parse(rules.stop)),
    );
    const k = db
      .prepare("select count(*) as n from slots where person is not null")
      .get().n;
    check(k < rules.cap);
    if (k % 4 === 0)
      shuffle(["GAME", "GAME", "SCENARIO", "SCENARIO"]).forEach((arm, i) =>
        db.prepare("insert into slots values(?,?,null)").run(k + i, arm),
      );
    s.arm = db.prepare("select arm from slots where k=?").get(k).arm;
    db.prepare("update slots set person=? where k=?").run(s.person, k);
    s.slot = k + 1;
    s.allocated = iso(n);
    log(s, a);
    enter(s, "tutorial");
  } else if (a === "practice") {
    at("tutorial");
    if (p.arm !== s.arm) {
      s.actual = p.arm === "GAME" ? "GAME" : "SCENARIO";
      s.reason = "错组";
      log(s, "wrong_arm");
      enter(s, "ended");
    } else {
      check(p.part === s.practice);
      s.actual = s.arm;
      if (!s.practice) s.tutorialStart = n;
      if (s.practice === 4) s.tutorialEnd = n;
      record();
      if (++s.practice === 5) enter(s, "task");
    }
  } else if (a === "ready") {
    check(times[stage] && !s.clock);
    s.clock = s[stage + "Start"] = n;
    s.deadline = n + times[stage] * 1000;
    log(s, "ready");
    if (stage === "task")
      for (const x of task.options)
        log(s, "available", "system", x.activity_id);
    if (stage === "review") s.cards.forEach((c) => (c.shown = iso(n)));
  } else if (a === "draft") {
    at("reflection");
    check(s.clock && typeof p.text === "string");
    s.draft = p.text;
    record();
  } else if (a === "form") {
    check(["experience", "baseline", "judgment", "consent"].includes(stage));
    s.forms[stage] = p.values;
    record();
  } else if (a === "write") {
    at("review");
    check(s.clock);
    s.reviewEnd = n;
    record();
    enter(s, "reflection");
  } else if (a === "submit") {
    at("reflection");
    check(s.clock && typeof p.text === "string");
    s.reflectionEnd = n;
    record();
    lock(
      s,
      p.skip ? "" : p.text,
      p.skip ? "拒答" : p.text.trim() ? "" : "空白",
    );
  } else if (a === "cardShown") {
    at("judgment");
    let card = s.cards[s.index];
    check(card && !card.jShown);
    card.jShown = iso(n);
    log(s, "judgment_shown", "system", "", card.id);
  } else if (a === "judge") {
    at("judgment");
    check(
      [
        "比较符合我",
        "取决于情境",
        "仍不确定",
        "不代表我的兴趣",
        "不愿回答",
      ].includes(p.value),
    );
    Object.assign(s.cards[s.index++], {
      value: p.value,
      reason: p.reason,
      judged: iso(n),
    });
    s.forms.judgment = {};
    record();
    if (s.index === s.cards.length) enter(s, "experience");
  } else if (a === "experience") {
    at("experience");
    check(
      p.values.length === 10 &&
        p.values.slice(0, 6).every((x) => /^[1-7]$|^跳过$/.test(x)),
    );
    s.experience = p.values;
    record();
    enter(s, "debrief");
  } else if (a === "end") {
    at("debrief");
    s.done = true;
    record();
    enter(s, "ended");
  } else {
    at("task");
    check(s.clock);
    if (a === "visible") {
      check(option(p.id));
      log(s, a, "system", p.id);
    } else if (a === "open") {
      check(
        !o &&
          option(p.id) &&
          s.logs.some(
            (e) => e.event_type === "visible" && e.activity_id === p.id,
          ),
      );
      s.open = p.id;
      record();
    } else if (a === "back") {
      check(!o && s.open);
      record();
      s.open = null;
    } else if (a === "confirm") {
      check(
        !o && s.open === p.id && option(p.id) && s.budget >= option(p.id).cost,
      );
      s.chosen = p.id;
      s.attempt = uid();
      s.budget -= option(p.id).cost;
      log(s, a, who, p.id, "", s.budget + option(p.id).cost);
    } else if (a === "step") {
      check(o && s.step < 3 && p.step === s.step);
      if (game && p.answer !== tools[s.chosen][s.step][0]) {
        log(s, "retry", who, s.chosen, p.answer);
        s.rev++;
        return;
      }
      log(
        s,
        a,
        game ? who : "system",
        s.chosen,
        o.process_key_points[s.step++],
      );
      if (s.step === 3) log(s, "complete");
    } else if (a === "display") {
      check(s.step === 3 && !s.displayed);
      s.displayed = true;
      log(s, a);
    } else if (a === "finish") {
      s.taskEnd = n;
      record();
      finish(s, s.step === 3 ? "完成" : "中断");
    } else check(false);
  }
  s.rev++;
}
export function view(s) {
  const {
    id,
    stage,
    rev,
    arm,
    practice,
    budget,
    chosen,
    open,
    step,
    displayed,
    deadline,
    paused,
    reason,
  } = s;
  return {
    id,
    stage,
    rev,
    arm,
    practice,
    budget,
    chosen,
    open,
    step,
    displayed,
    deadline,
    paused,
    reason,
    form: s.forms[stage],
    materials: ["consent", "debrief"].includes(stage) ? s.materials : undefined,
    cardCount: s.cards.length,
    ...(stage === "review"
      ? { cards: s.cards, baseline: s.baseline }
      : stage === "reflection"
        ? { draft: s.draft }
        : stage === "judgment"
          ? { card: s.cards[s.index], index: s.index }
          : {}),
    ...(stage === "task"
      ? {
          seen: s.logs
            .filter((e) => e.event_type === "visible")
            .map((e) => e.activity_id),
        }
      : {}),
  };
}
