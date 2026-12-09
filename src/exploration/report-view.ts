import { spaces, rules, type RIASEC } from "./config";
import {
  summarize,
  generateBehaviorNarrative,
  explorationRecommendations,
  type Session,
} from "./model";
const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
export const typeNames: Record<RIASEC, string> = {
  R: "实际型",
  I: "研究型",
  C: "常规型",
  A: "艺术型",
  S: "社会型",
  E: "企业型",
};
const accent = (type: RIASEC) =>
  spaces.find((c) => c.careerType === type)!.accent;
const actions = `<button data-action="report-basis">这些结果是怎样得到的？</button><button data-action="export-assessment">导出匿名 JSON</button><button data-action="export-assessment-csv">导出汇总 CSV</button><button data-action="delete-assessment">删除本地测评记录</button>`;
function mapReading(s: Session) {
  const result = summarize(s);
  const ranked = result.scales.filter((c) => c.mean !== null).sort((a, b) => b.mean! - a.mean!);
  if (!ranked.length) return { title: "你的兴趣地图还在等待第一束光", text: "目前没有可计入的活动兴趣评价。进入职业空间，试着操作核心任务，再留下反馈，就能从真实体验开始绘制地图。" };
  const top = ranked[0];
  const nearby = ranked.filter((c) => c !== top && top.mean! - c.mean! <= rules.tieThreshold);
  const lead = nearby.length ? `你对${[top, ...nearby].map((c) => typeNames[c.type]).join("、")}活动表达了相近的兴趣` : `你目前对${typeNames[top.type]}活动表达的兴趣相对更高`;
  const rated = [...top.rated].sort((a, b) => b.value! - a.value!);
  const example = rated[0] && spaces.find((x) => x.spaceId === rated[0].spaceId);
  const evidence = example ? `例如，你给「${example.displayName}」的继续从事意愿打了 ${rated[0].value} 分。` : "";
  const missing = result.scales.filter((c) => c.n === 0).map((c) => typeNames[c.type]);
  const gap = missing.length ? `「${missing.join("、")}」尚未得到评价，地图仍有空白。` : "";
  return { title: nearby.length ? "你的兴趣不只朝向一处" : `${typeNames[top.type]}，是本次较亮的一束光`, text: `${lead}。${evidence}${gap}这些线索描述的是你对游戏中活动的意愿，不是职业能力或适配率。` };
}
export function reportHTML(s: Session, page: "map" | "story" = "map") {
  const result = summarize(s);
  const reading = mapReading(s);
  const combination = result.groups.length
    ? result.groups
        .slice(0, 3)
        .map((g) => (g.length > 1 ? `（${g.join(" = ")} 相近／并列）` : g[0]))
        .join(" · ")
    : "暂不生成兴趣组合";
  const header = `<header class="report-heading"><div><span class="eyebrow">CAREER EXPLORATION / ${page === "map" ? "INTEREST MAP" : "YOUR JOURNEY"}</span><h1>${page === "map" ? "你的职业兴趣地图" : "你的探索故事"}</h1><p>${page === "map" ? "来自你对本次已体验活动的评价，不是职业匹配率。" : "回望真实的选择，也为下一次探索留下空间。"}</p></div><span class="report-page">${page === "map" ? "01" : "02"} / 02</span></header>`;
  const content =
    page === "map"
      ? `<aside class="report-combination"><small>本次兴趣画像</small><strong>${esc(reading.title)}</strong><p class="report-reading">${esc(reading.text)}</p><p class="report-combination-detail">暂定兴趣组合：${combination}。${result.groups.length ? "相近方向保留并列，不强制排出三字母。" : "目前参与排序的评价还不够；这不影响查看已有线索。"}${result.lowOverall ? " 本次各方向的意愿整体较低，排列只表示相对顺序。" : ""}</p></aside>
  <div class="report-map-grid"><section class="report-interest"><h2>你的六色兴趣条</h2><p>已实际操作并提交的继续从事意愿 · 1—5 分，同类活动取平均；未操作不计分</p><div class="interest-axis" aria-hidden="true"><span>活动方向</span><span>1　　　　 2　　　　 3　　　　 4　　　　 5</span><span>评价数</span></div>${result.scales.map((c) => `<article class="interest-row" data-type="${c.type}" style="--type-color:${accent(c.type)};--interest-fill:${c.mean === null ? 0 : (c.mean / 5) * 100}%"><div><b>${c.type}</b><span>${typeNames[c.type]}</span></div><div class="interest-track" ${c.mean !== null ? `role="meter" aria-label="${typeNames[c.type]}兴趣均分" aria-valuemin="1" aria-valuemax="5" aria-valuenow="${c.mean}"` : ""}>${c.mean === null ? '<span class="unrated">尚未评价</span>' : `<i></i><strong>${c.mean.toFixed(2)} / 5</strong>`}</div><span class="interest-n">${c.n} 项${c.n === 1 ? "<small>单次反馈 · 暂不排序</small>" : ""}</span></article>`).join("")}</section>
  <section class="report-tasks"><h2>六类游戏任务表现</h2><p>按不同空间的最新有效评估计数；中断与缺少可靠配置不计入。</p><div class="task-count-table"><div class="task-count-row task-count-head"><span>类型</span><span>独立完成</span><span>提示后完成</span><span>未完成</span><span>有效评估</span></div>${result.scales.map((c) => `<div class="task-count-row" data-performance-type="${c.type}" style="--type-color:${accent(c.type)}"><b>${c.type}</b><span>${c.performance.independent}</span><span>${c.performance.assisted}</span><span>${c.performance.unfinished}</span><strong>${c.performance.evaluated}</strong></div>`).join("")}</div><p class="report-note">完成、超时、主动退出及异常中断的原始记录保留在导出数据中。游戏表现不参与兴趣均分，也不代表现实职业能力。</p></section></div><p class="report-limit">跳过不记为 0 或 3 分；未评价不等于低兴趣。探索性原型尚未经过心理测量验证，不构成职业能力或适配诊断。</p><nav class="report-navigation">${actions}<button class="report-primary" data-action="report-story">阅读探索故事 →</button></nav>`
      : storyHTML(s);
  const coverage = `<p class="report-limit" data-report-coverage><strong>实际体验：${result.experiencedSpaceCount} / ${result.totalSpaceCount} 项</strong>　·　<strong>兴趣反馈有效：${result.effectiveInterestCount} / ${result.totalSpaceCount} 项</strong><br>体验按启动过核心任务的不同空间计数；有效反馈只统计实际操作过核心任务并提交 1—5 分评价的空间。未操作或跳过不计入，重复试玩不累加。</p>`;
  return `<section class="assessment-report report-${page}">${header}${coverage}${content}<p class="assessment-privacy">仅使用本次真实记录 · 数据保存在本机 · 可以不完成全部职业空间</p><dialog id="report-basis" aria-labelledby="basis-title">${basisHTML(s)}</dialog></section>`;
}
function storyHTML(s: Session) {
  const stories = generateBehaviorNarrative(s);
  const recommendations = explorationRecommendations(s);
  const result = summarize(s);
  const skipped = s.events.filter((e) => e.name === "interest_rating_skipped" && e.spaceId && !result.scales.some((c) => c.rated.some((r) => r.spaceId === e.spaceId)));
  const unexplored = result.scales.filter((c) => c.n === 0).map((c) => typeNames[c.type]);
  const gaps = [skipped.length ? `你跳过了 ${new Set(skipped.map((e) => e.spaceId)).size} 个空间的兴趣评价，这些体验没有被当作低兴趣。` : "", unexplored.length ? `${unexplored.join("、")}还没有有效评价，暂时看不出你对这些活动的意愿。` : ""].filter(Boolean);
  return `<div class="story-layout"><aside class="story-emblem" aria-hidden="true"><div class="story-orbit">R · I · C<br>A · S · E</div><h2>每一次尝试，<br>都是新的线索。</h2><p>兴趣可以变化，方向也可以继续生长。</p></aside><section class="story-cards">${stories.length ? stories.map((n, i) => `<article data-story-rule="${n.ruleId}"><small>0${i + 1} / ${n.ruleId === "explicit-interest-v1" ? "兴趣反馈线索" : "本次行为线索"}</small><h2>${esc(n.title)}</h2><p>${esc(n.text)}</p></article>`).join("") : '<article class="story-empty"><h2>还没有足够的故事线索</h2><p>目前的可靠记录不足以生成个人描述。你可以继续探索，也可以结束这次体验；不会为你补造行为故事。</p></article>'}</section></div>${gaps.length ? `<aside class="story-gaps"><small>地图上尚未点亮的地方</small><p>${esc(gaps.join(" "))}</p></aside>` : ""}<section class="report-recommendations"><h2>接下来，可以这样探索</h2><div>${recommendations.length ? recommendations.map((r) => `<article data-recommend-space="${r.spaceId}"><h3>${esc(r.text)}</h3><p>${esc(r.reason)}</p></article>`).join("") : "<p>你可以自由回访、体验尚未评价的空间，或结束本次旅程。目前没有足够依据推荐特定方向。</p>"}</div><p>由你决定下一步，不需要完成全部职业空间。</p></section><nav class="report-navigation"><button data-action="report-map">← 兴趣地图</button>${actions}<button class="report-primary" data-action="resume-exploration">返回探索 ↗</button><button data-action="end-report-game">结束游戏</button></nav>`;
}
function basisHTML(s: Session) {
  const result = summarize(s);
  return `<div class="basis-heading"><span class="eyebrow">ABOUT THIS REPORT</span><button data-action="close-report-basis" aria-label="关闭结果依据">Esc / 关闭</button></div><h2 id="basis-title">这些结果是怎样得到的？</h2><div class="basis-columns"><section><h3>01 / 职业活动兴趣</h3><p>来自你实际操作核心任务后明确提交的五阶评价。类别均分 = 不同空间的最新有效评分之和 ÷ 有效评价数量。未操作或跳过不计入分母；原始反馈仍保留在匿名记录中。</p><div class="basis-ratings">${result.scales
    .map(
      (c) =>
        `<article><h4 style="color:${accent(c.type)}">${c.type} / ${typeNames[c.type]} · ${c.mean === null ? "尚未评价" : c.mean.toFixed(2) + " 分"} · ${c.n} 项</h4>${spaces
          .filter((x) => x.careerType === c.type)
          .map((x) => {
            const r = c.rated.find((r) => r.spaceId === x.spaceId);
            const raw = s.ratings.find((rating) => rating.spaceId === x.spaceId && rating.value !== null);
            return `<p><span>${esc(x.displayName)}</span><b>${r ? r.value + " 分" : raw ? "未操作 · 不计分" : "尚未评价 · 不计入"}</b></p>`;
          })
          .join("")}</article>`,
    )
    .join(
      "",
    )}</div></section><section><h3>02 / 游戏任务表现</h3><p>独立完成：未使用提示，确认完成核心目标。提示后完成：使用提示后确认完成。未完成：错误确认、超时或主动退出。异常中断、缺少可靠配置为 null，不记为未完成。</p><p>按每个空间的最新有效评估计数，不使用百分制或尚未启用的 3 分档。保留各次尝试的真实结束原因，不以重复试玩增加已评估空间数量。</p><h3>03 / 探索故事</h3><p>仅依据明确兴趣反馈、已呈现的自由入口与自主进入、主动回访、真实任务完成及提示记录。每条故事有规则编号与证据引用，可在 JSON 中核查。</p><p>没有证据时不生成；不根据用时推断耐心或能力，不使用尚未实现的策略切换数据，不以行为改变兴趣分值。</p><h3>兴趣组合与推荐</h3><p>每类至少 ${rules.minimumSpaces} 个不同空间有效评价，至少 ${rules.minimumTypes} 类达标才生成暂定组合。相近差值 ${rules.tieThreshold} 内按组内最高均分锚定；并列保留，不强制三字母。建议优先考虑你表达过兴趣但尚未体验的同类活动，也允许探索证据不足的类型。</p></section></div><p class="report-limit">仅描述本次已体验活动；尚待心理测量验证。没有职业匹配率、成功率或测评准确率。</p><button class="report-primary" data-action="close-report-basis">明白了，返回</button>`;
}
