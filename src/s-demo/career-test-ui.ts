import { currentSession } from '../exploration/store';
import { serviceAllocation } from './service-preview';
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

function guidanceScene(
  test: DecisionTestDefinition,
  selectedId: string | null,
) {
  const state = selectedId ? "反馈方式已放入预览" : "等待你的反馈";
  const progress = 2;
  return `<div class="decision-canvas guidance-board"><span>${escapeHtml(test.sceneLabel)}</span><div class="lesson-progress">${[
    1, 2, 3,
  ]
    .map(
      (step) =>
        `<i class="${step <= progress ? "done" : ""}"><b>0${step}</b><small>${step < 3 ? "已完成" : "方向连接"}</small></i>`,
    )
    .join(
      "",
    )}</div><div class="learner-scene"><div class="learner-bot"><b></b><i></i></div><div class="connector-piece"><i></i><b></b></div><div class="feedback-ray ${selectedId ? "active" : ""}"></div></div><div class="scene-readout"><small>反馈预览</small><b>${escapeHtml(state)}</b></div></div>`;
}

function supportScene(test: DecisionTestDefinition, selectedId: string | null) {
  const emotion = 82;
  return `<div class="decision-canvas support-board" style="--emotion:${emotion}%"><span>${escapeHtml(test.sceneLabel)}</span><div class="speech-bubble">${escapeHtml(test.sceneTitle)}</div><div class="support-person"><b><i></i><i></i></b><span></span></div><div class="emotion-meter"><small>当前紧张值</small><div><i></i></div><b>${emotion}</b></div><div class="scene-readout"><small>回应预览</small><b>${selectedId ? "已选择一句回应；确认前仍可改选" : "等待选择第一句回应"}</b></div></div>`;
}

function serviceScene(test: DecisionTestDefinition, selectedId: string | null) {
  const allocation = serviceAllocation(selectedId);
  const assigned = (person: 'A' | 'B') => [allocation.vehicle === person ? '车辆' : '', allocation.helper === person ? '志愿者' : ''].filter(Boolean).join(' + ') || (selectedId === 'vehicle-for-b' && person === 'A' ? '改天复诊' : '待安排');
  const link = (target: 'A' | 'B' | null, source: number) => target ? `<line x1="${source}" y1="0" x2="${target === 'A' ? 25 : 75}" y2="100"/>` : '';
  return `<div class="decision-canvas service-board"><span>${escapeHtml(test.sceneLabel)}</span><div class="resource-bank"><i><b>无障碍车</b><small>1 辆</small></i><i><b>代办志愿者</b><small>${selectedId === 'vehicle-for-b' ? '未分配' : '1 人'}</small></i></div><svg class="allocation-links" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${link(allocation.vehicle, 25)}${link(allocation.helper, 75)}</svg><div class="service-people"><article data-person="A"><b>A</b><span>轮椅复诊</span><small>必须本人到院</small><em>${assigned('A')}</em></article><article data-person="B"><b>B</b><span>今日取药</span><small>允许他人代办</small><em>${assigned('B')}</em></article></div><div class="scene-readout"><small>资源预览</small><b>${selectedId ? '分配已预览；确认前仍可改选' : '选择一个分配方案'}</b></div></div>`;
}

function communityScene(
  test: DecisionTestDefinition,
  selectedId: string | null,
) {
  const orders: Record<string, number[]> = {
    "safety-time-info": [1, 2, 3],
    "notice-first": [3, 2, 1],
    "transport-first": [2, 1, 3],
  };
  const order = selectedId ? orders[selectedId] : [0, 0, 0];
  const labels = ["电梯困人", "住户接送", "公告日期错误"];
  const levels = ["紧急 / 安全", "20 分钟后", "可稍后修正"];
  return `<div class="decision-canvas community-board"><span>${escapeHtml(test.sceneLabel)}</span><div class="dispatch-core"><b>S</b><i></i></div><div class="request-stack">${labels
    .map(
      (label, index) =>
        `<article class="priority-${order[index]}"><em>${order[index] || "?"}</em><div><b>${label}</b><small>${levels[index]}</small></div><i></i></article>`,
    )
    .join(
      "",
    )}</div><div class="scene-readout"><small>调度状态</small><b>${selectedId ? "顺序已预览，确认后发送" : "等待安排响应顺序"}</b></div></div>`;
}

function renderScene(test: DecisionTestDefinition, selectedId: string | null) {
  if (test.board === "guidance") return guidanceScene(test, selectedId);
  if (test.board === "support") return supportScene(test, selectedId);
  if (test.board === "service") return serviceScene(test, selectedId);
  return communityScene(test, selectedId);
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
    return currentSession().ratings.filter(r => r.careerType === 'S' && r.value !== null).length;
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
      const record = createAnonymousRecord(
        this.definition,
        this.run.result,
        interest,
        anonymousSessionId(sessionStorage),
      );
      saveAnonymousRecord(localStorage, record);
      this.phase = "saved";
      this.render();
    }
  }

  private render() {
    this.assessment.sync();
    if (!this.definition || !this.run) {
      this.root.innerHTML = `<h2>职业空间尚未连接</h2><button data-room-close>返回协作圆环</button>`;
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
      <div class="career-heading"><div><span class="career-tag">S 社会型 / ${escapeHtml(test.clusterName)}</span><h2>${escapeHtml(test.spaceName)}</h2><p>${test.roles.map(escapeHtml).join(" · ")}</p></div><span class="career-code">${test.itemId}</span></div>
      <div class="career-intro-grid"><div class="career-emblem" aria-hidden="true"><span>S</span><i></i><b>${escapeHtml(test.taskName)}</b></div><div><small>本次协作体验</small><h3>${escapeHtml(test.ability)}</h3><p>${escapeHtml(test.taskSummary)}</p><ul>${test.observationDimensions.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul></div></div>
      <p class="career-privacy">这是一个约 30 秒的社会型职业活动小游戏。只需观察人物状态并点选方案；任务表现与兴趣反馈会在后台分开匿名记录。</p>
      <div class="career-actions"><button class="primary" data-career-start>进入协作站</button><button data-room-close>返回协作圆环</button></div>`;
  }

  private renderTest() {
    const test = this.definition!;
    const run = this.run!;
    this.root.innerHTML = `
      <div class="career-status"><span>${test.itemId} / ${escapeHtml(test.taskName)}</span><b id="career-time">${Math.ceil(run.remainingMs / 1000)}s</b></div>
      <div class="career-timer"><i id="career-time-bar" style="width:${(run.remainingMs / 30_000) * 100}%"></i></div>
      <div class="career-progress">协作决策台<span>${run.selectedId ? "方案已预览，可以确认" : "先观察，再选择一种行动"}</span></div>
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
        )}</div><p class="decision-hint ${run.hintUsed ? "shown" : ""}">${run.hintUsed ? escapeHtml(test.hint) : "如果线索不清楚，可以开启一次协作提示。"}</p></section></div>
      <div class="career-actions"><button data-decision-hint ${run.hintUsed ? "disabled" : ""}>协作提示</button><button class="primary" data-decision-submit ${run.selectedId ? "" : "disabled"}>确认方案</button><button data-room-close>退出测试</button></div>`;
  }

  private renderInterest() { this.assessment.feedback(); }

  private renderSaved() {
    const test = this.definition!;
    this.root.innerHTML = `
      <span class="career-tag">后台匿名记录完成 / ${test.itemId}</span><h2>${escapeHtml(test.spaceName)}体验完成</h2><p>本次选择、改选次数、提示使用、完成时间、正确度、质量分、策略分和兴趣反馈已经保存。六类关卡完成后再统一输出总数据表。</p>
      <div class="record-schema"><span>关卡 S</span><span>${test.itemId}</span><span>不含身份信息</span><span>标准分待样本校准</span></div>
      <div class="career-actions"><button class="primary" data-room-close>返回协作圆环</button></div>`;
  }
}
