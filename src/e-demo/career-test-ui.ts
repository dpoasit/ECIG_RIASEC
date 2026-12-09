import { currentSession } from '../exploration/store';
import { AssessmentPanel } from '../exploration/panel';
import {
  DecisionTestRun,
  anonymousSessionId,
  createAnonymousRecord,
  decisionTestByDoor,
  readAnonymousRecords,
  saveAnonymousRecord,
  type DecisionTestDefinition,
} from "./career-tests";
import {
  neutralChoiceNote,
  neutralCompletionFeedback,
  presentedChoices,
} from "../career-presentation";

type Phase = "intro" | "testing" | "interest" | "saved";
const interestLabels = ["非常不愿意", "不愿意", "一般", "愿意", "非常愿意"];

function escapeHtml(value: string) {
  return value.replace(
    /[&<>'"]/g,
    (character) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[
        character
      ]!,
  );
}

function operationsScene(
  test: DecisionTestDefinition,
  selectedId: string | null,
) {
  const values: Record<string, [number, number, number, string]> = {
    "balanced-plan": [5, 4, 6, "可控"],
    "all-in-plan": [5, 6, 8, "偏高"],
    "meeting-plan": [2, 2, 8, "延期"],
  };
  const selected: [number, number, number, string] = selectedId
    ? values[selectedId]
    : [0, 0, 0, "待评估"];
  const bars = [
    ["人员", selected[0], 5, `${selected[0]} / 5 人`],
    ["预算", selected[1], 6, `${selected[1]} / 6 万`],
    ["时间", selected[2], 8, `${selected[2]} / 8 小时`],
  ] as const;
  return `<div class="decision-canvas operations-board"><span>${escapeHtml(test.sceneLabel)}</span><div class="objective-card"><small>PROJECT TARGET</small><b>明日 09:00 完成演示</b><em>完成制作 · 留出检查 · 控制风险</em></div><div class="resource-bars">${bars
    .map(
      ([label, value, max, display]) =>
        `<article><div><b>${label}</b><small>${display}</small></div><i><em style="width:${(value / max) * 100}%"></em></i></article>`,
    )
    .join(
      "",
    )}</div><div class="decision-readout"><small>方案预览</small><b>${selectedId ? "人员、预算与时间安排已展开" : "等待方案"}</b></div></div>`;
}

function salesScene(test: DecisionTestDefinition, selectedId: string | null) {
  const offers: Record<string, [string, string, string]> = {
    "fit-offer": ["¥23,000", "14 天", "一年维护"],
    "premium-offer": ["¥36,000", "10 天", "两年维护"],
    "cheap-offer": ["¥18,000", "7 天", "无维护"],
  };
  const selected = selectedId ? offers[selectedId] : ["—", "—", "—"];
  return `<div class="decision-canvas sales-board"><span>${escapeHtml(test.sceneLabel)}</span><div class="client-profile"><i aria-hidden="true"></i><div><small>客户原话</small><p>“预算最多 2.5 万，两周内要用，之后出问题也希望有人处理。”</p></div></div><div class="need-tags"><b>预算 ≤ 2.5 万</b><b>交付 ≤ 14 天</b><b>需要维护</b></div><div class="offer-preview ${selectedId ? "active" : ""}"><small>当前提案</small><div><b>${selected[0]}</b><b>${selected[1]}</b><b>${selected[2]}</b></div></div><div class="decision-readout"><small>条件预览</small><b>${selectedId ? "三项方案参数已展开；确认前仍可改选" : "等待方案"}</b></div></div>`;
}

function marketingScene(
  test: DecisionTestDefinition,
  selectedId: string | null,
) {
  const paths: Record<string, [string, string, string]> = {
    "campus-campaign": ["大学新生", "宿舍夜读", "校园短视频"],
    "business-campaign": ["大学新生", "产品参数", "商务报刊"],
    "luxury-campaign": ["大学新生", "高端礼品", "商场大屏"],
  };
  const selected = selectedId
    ? paths[selectedId]
    : ["大学新生", "选择卖点", "选择媒介"];
  return `<div class="decision-canvas marketing-board"><span>${escapeHtml(test.sceneLabel)}</span><div class="campaign-path"><article><small>受众</small><b>${selected[0]}</b></article><i>→</i><article class="${selectedId ? "active" : ""}"><small>表达</small><b>${selected[1]}</b></article><i>→</i><article class="${selectedId ? "active" : ""}"><small>媒介</small><b>${selected[2]}</b></article></div><div class="product-beacon"><i></i><b>便携学习灯</b><small>价格友好 · 宿舍便携</small></div><div class="conversion-line"><span>看见</span><span>理解</span><span>扫码试用</span></div><div class="decision-readout"><small>传播路径</small><b>${selectedId ? "所选组合已连成路径；确认前仍可改选" : "等待组合"}</b></div></div>`;
}

function ventureScene(test: DecisionTestDefinition, selectedId: string | null) {
  const plans: Record<string, [string, string, string]> = {
    "backup-runbook": ["15:20 转场", "16:00 产品演示", "16:20 主讲分享"],
    "wait-runbook": ["15:20 原地等待", "16:00 延迟", "16:20 尚未开始"],
    "cancel-runbook": ["15:20 发布取消", "16:00 场地关闭", "之后重新安排"],
  };
  const selected = selectedId
    ? plans[selectedId]
    : ["15:20 待安排", "16:00 开场目标", "16:20 主讲到场"];
  return `<div class="decision-canvas venture-board"><span>${escapeHtml(test.sceneLabel)}</span><div class="incident-strip"><b>天气预警</b><span>户外场地风险上升</span><b>人员延迟</b><span>主讲人晚到 20 分钟</span></div><div class="runbook">${selected
    .map(
      (item, index) =>
        `<article class="${selectedId ? "active" : ""}"><small>0${index + 1}</small><b>${escapeHtml(item)}</b></article>${index < 2 ? "<i>→</i>" : ""}`,
    )
    .join(
      "",
    )}</div><div class="notice-grid"><span>场地</span><span>流程</span><span>来宾通知</span></div><div class="decision-readout"><small>流程预览</small><b>${selectedId ? "所选安排已排入时间线；确认前仍可改选" : "等待应变方案"}</b></div></div>`;
}

function renderScene(test: DecisionTestDefinition, selectedId: string | null) {
  if (test.board === "operations") return operationsScene(test, selectedId);
  if (test.board === "sales") return salesScene(test, selectedId);
  if (test.board === "marketing") return marketingScene(test, selectedId);
  return ventureScene(test, selectedId);
}

export class CareerTestPanel {
  private assessment!: AssessmentPanel;
  private readonly root: HTMLElement;
  private readonly onClose: () => void;
  private definition: DecisionTestDefinition | null = null;
  private run: DecisionTestRun | null = null;
  private phase: Phase = "intro";

  constructor(root: HTMLElement, onClose: () => void) {
    this.root = root;
    this.onClose = onClose;
    this.assessment = new AssessmentPanel(root, () => this.definition, () => this.run, () => this.phase, () => { this.phase = "interest"; this.render(); }, () => { this.abort(); this.onClose(); });
    this.root.addEventListener("click", (event) => this.handleClick(event));
  }

  open(doorIndex: number) {
    this.definition = decisionTestByDoor.get(doorIndex) ?? null;
    this.run = this.definition ? new DecisionTestRun(this.definition) : null;
    this.phase = "intro";
    if (this.assessment.opened()) this.phase = "interest";
    this.render();
  }

  abort() {
    this.assessment.abandon();
    this.definition = null;
    this.run = null;
    this.phase = "intro";
  }

  tick(deltaMs: number, active: boolean) {
    this.assessment.active(active);
    if (!active || this.phase !== "testing" || !this.run) return;
    const wasFinished = this.run.finished;
    this.run.tick(deltaMs);
    const timer = this.root.querySelector<HTMLElement>("#career-time");
    if (timer) timer.textContent = `${Math.ceil(this.run.remainingMs / 1000)}s`;
    const bar = this.root.querySelector<HTMLElement>("#career-time-bar");
    if (bar) bar.style.width = `${(this.run.remainingMs / 30_000) * 100}%`;
    if (!wasFinished && this.run.finished) {
      this.phase = "interest";
      this.render();
    }
  }

  get recordCount() {
    return currentSession().ratings.filter(r => r.careerType === 'E' && r.value !== null).length;
  }

  private handleClick(event: Event) {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>(
      "button",
    );
    if (!button) return;
    if (button.matches("[data-room-close]")) {
      this.abort();
      this.onClose();
      return;
    }
    if (button.matches("[data-career-start]") && this.definition) {
      this.run = new DecisionTestRun(this.definition);
      this.phase = "testing";
      this.render();
      return;
    }
    if (button.dataset.decisionChoice && this.run) {
      this.run.select(button.dataset.decisionChoice);
      this.renderTest();
      return;
    }
    if (button.matches("[data-decision-hint]") && this.run) {
      this.run.useHint();
      this.renderTest();
      return;
    }
    if (button.matches("[data-decision-submit]") && this.run) {
      const result = this.run.finish(false);
      if (result) {
        this.phase = "interest";
        this.render();
      }
      return;
    }
    if (button.dataset.interest && this.definition && this.run?.result) {
      const interest = Number(button.dataset.interest) as 1 | 2 | 3 | 4 | 5;
      saveAnonymousRecord(
        localStorage,
        createAnonymousRecord(
          this.definition,
          this.run.result,
          interest,
          anonymousSessionId(sessionStorage),
        ),
      );
      this.phase = "saved";
      this.render();
    }
  }

  private render() {
    this.assessment.sync();
    if (!this.definition || !this.run) {
      this.root.innerHTML = `<h2>职业空间尚未连接</h2><button data-room-close>返回职业平台</button>`;
      return;
    }
    this.root.style.setProperty("--career-accent", this.definition.accent);
    if (this.phase === "intro") this.renderIntro();
    else if (this.phase === "testing") this.renderTest();
    else if (this.phase === "interest") this.renderInterest();
    else this.renderSaved();
  }

  private renderIntro() {
    const test = this.definition!;
    this.root.innerHTML = `
      <div class="career-heading"><div><span class="career-tag">E 企业型 / ${escapeHtml(test.clusterName)}</span><h2>${escapeHtml(test.spaceName)}</h2><p>${test.roles.map(escapeHtml).join(" · ")}</p></div><span class="career-code">${test.itemId}</span></div>
      <div class="career-intro-grid"><div class="career-emblem" aria-hidden="true"><span>E</span><i></i><b>${escapeHtml(test.taskName)}</b></div><div><small>本次决策任务</small><h3>${escapeHtml(test.ability)}</h3><p>${escapeHtml(test.taskSummary)}</p><ul>${test.observationDimensions.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul></div></div>
      <p class="career-privacy">这是一个约 30 秒的企业型职业活动小游戏。只需看清条件并选择方案；任务表现与兴趣反馈会在后台分开匿名记录。</p>
      <div class="career-actions"><button class="primary" data-career-start>进入决策台</button><button data-room-close>返回职业平台</button></div>`;
  }

  private renderTest() {
    const test = this.definition!;
    const run = this.run!;
    this.root.innerHTML = `
      <div class="career-status"><span>${test.itemId} / ${escapeHtml(test.taskName)}</span><b id="career-time">${Math.ceil(run.remainingMs / 1000)}s</b></div>
      <div class="career-timer"><i id="career-time-bar" style="width:${(run.remainingMs / 30_000) * 100}%"></i></div>
      <div class="career-progress">决策工作台<span>${run.selectedId ? "方案已预览，可以确认" : "先看目标，再选择一种方案"}</span></div>
      <div class="decision-game"><section class="decision-board">${renderScene(test, run.selectedId)}</section><section class="decision-tools"><span class="work-order">本次任务 / 选择并确认</span><h2>${escapeHtml(test.taskSummary)}</h2><p>${escapeHtml(test.instruction)}</p><div class="decision-choices">${presentedChoices(
        test.itemId,
        test.choices,
      )
        .map(
          (item, index) =>
            `<button data-decision-choice="${item.id}" class="${run.selectedId === item.id ? "selected" : ""}"><small>0${index + 1}</small><span><b>${escapeHtml(item.label)}</b><i>${escapeHtml(neutralChoiceNote(test.itemId, item.detail))}</i></span></button>`,
        )
        .join(
          "",
        )}</div><p class="decision-hint ${run.hintUsed ? "shown" : ""}">${run.hintUsed ? escapeHtml(test.hint) : "如果条件一时看不清，可以开启一次决策提示。"}</p></section></div>
      <div class="career-actions"><button data-decision-hint ${run.hintUsed ? "disabled" : ""}>决策提示</button><button class="primary" data-decision-submit ${run.selectedId ? "" : "disabled"}>确认方案</button><button data-room-close>退出测试</button></div>`;
  }

  private renderInterest() { this.assessment.feedback(); }

  private renderSaved() {
    const test = this.definition!;
    this.root.innerHTML = `
      <span class="career-tag">后台匿名记录完成 / ${test.itemId}</span><h2>${escapeHtml(test.spaceName)}体验完成</h2><p>本次方案、改选次数、提示使用、完成时间、正确度、质量分、策略分和兴趣反馈已经保存。六类关卡完成后再统一输出总数据表。</p>
      <div class="record-schema"><span>关卡 E</span><span>${test.itemId}</span><span>不含身份信息</span><span>标准分待样本校准</span></div>
      <div class="career-actions"><button class="primary" data-room-close>返回职业平台</button></div>`;
  }
}
