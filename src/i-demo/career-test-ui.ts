import { currentSession } from '../exploration/store';
import { experimentPreview } from './experiment-preview';
import { AssessmentPanel } from '../exploration/panel';
import {
  AnalysisTestRun,
  analysisTestByDoor,
  anonymousSessionId,
  createAnonymousRecord,
  readAnonymousRecords,
  saveAnonymousRecord,
  type AnalysisTestDefinition,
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

function sampleGlyph(code: string, signal: boolean) {
  const seed = Number(code) || 1;
  return `<svg viewBox="0 0 92 58" aria-hidden="true"><defs><radialGradient id="cell-${code}"><stop stop-color="${signal ? "#79d9ff" : "#758393"}" stop-opacity=".72"/><stop offset="1" stop-color="#0a1724" stop-opacity=".15"/></radialGradient></defs><path d="M9 28C16 ${8 + seed} 34 5 49 12c17 7 31 3 35 18-5 17-24 23-41 17C27 42 13 48 9 28Z" fill="url(#cell-${code})" stroke="currentColor"/><circle cx="47" cy="29" r="${signal ? 12 : 6}" fill="none" stroke="currentColor"/><path d="M20 24c10-9 18 13 29 0s18 12 25 0" fill="none" stroke="currentColor" opacity=".55"/></svg>`;
}

function renderEvidence(test: AnalysisTestDefinition, selectedId: string | null) {
  if (test.board === "samples") {
    return `<div class="analysis-board samples-board">${test.evidence
      .map(
        (item) =>
          `<article class="evidence-card ${item.tone ?? ""}"><small>样本 ${escapeHtml(item.code)}</small>${sampleGlyph(item.code, item.tone === "signal")}<b>${escapeHtml(item.title)}</b><span>${escapeHtml(item.value)}</span></article>`,
      )
      .join("")}</div>`;
  }
  if (test.board === "sequence") {
    return `<div class="analysis-board sequence-board">${test.evidence
      .map(
        (item, index) =>
          `<article class="sequence-node ${item.tone ?? ""}"><small>${escapeHtml(item.code)}</small><b>${escapeHtml(item.value)}</b><span>${escapeHtml(item.title)}</span></article>${index < test.evidence.length - 1 ? '<i aria-hidden="true">→</i>' : ""}`,
      )
      .join("")}</div>`;
  }
  if (test.board === "experiment") {
    const current = test.evidence.slice(0, 2);
    const targets = test.evidence.slice(2);
    const preview = experimentPreview(selectedId);
    return `<div class="analysis-board experiment-board">${current
      .map(
        (item) =>
          `<article class="evidence-card ${item.tone ?? ""}"><small>${escapeHtml(item.code)}</small><span class="data-mark" aria-hidden="true"></span><b>${escapeHtml(item.title)}</b><strong>${escapeHtml(item.value)}</strong></article>`,
      )
      .join(
        "",
      )}<aside class="experiment-goal"><small>本次目标</small>${targets.map((item) => `<span><b>${escapeHtml(item.title)}</b><strong>${escapeHtml(item.value)}</strong></span>`).join("")}</aside><aside class="experiment-preview" aria-live="polite"><small>所选操作后 / 预计数据</small><span><b>酸碱值</b><strong>${preview?.ph ?? '—'}</strong></span><span><b>温度</b><strong>${preview ? preview.temperature + '°C' : '—'}</strong></span></aside></div>`;
  }
  const boardClass = "observation-board";
  return `<div class="analysis-board ${boardClass}">${test.evidence
    .map(
      (item) =>
        `<article class="evidence-card ${item.tone ?? ""}"><small>${escapeHtml(item.code)}</small><span class="data-mark" aria-hidden="true"></span><b>${escapeHtml(item.title)}</b><strong>${escapeHtml(item.value)}</strong></article>`,
    )
    .join("")}</div>`;
}

export class CareerTestPanel {
  private assessment!: AssessmentPanel;
  private readonly root: HTMLElement;
  private readonly onClose: () => void;
  private definition: AnalysisTestDefinition | null = null;
  private run: AnalysisTestRun | null = null;
  private phase: Phase = "intro";

  constructor(root: HTMLElement, onClose: () => void) {
    this.root = root;
    this.onClose = onClose;
    this.assessment = new AssessmentPanel(root, () => this.definition, () => this.run, () => this.phase, () => { this.phase = "interest"; this.render(); }, () => { this.abort(); this.onClose(); });
    this.root.addEventListener("click", (event) => this.handleClick(event));
  }

  open(doorId: string) {
    this.definition = analysisTestByDoor.get(doorId) ?? null;
    this.run = this.definition ? new AnalysisTestRun(this.definition) : null;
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
    return currentSession().ratings.filter(r => r.careerType === 'I' && r.value !== null).length;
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
      this.run = new AnalysisTestRun(this.definition);
      this.phase = "testing";
      this.render();
      return;
    }
    if (button.dataset.analysisChoice && this.run) {
      this.run.select(button.dataset.analysisChoice);
      this.renderTest();
      return;
    }
    if (button.matches("[data-analysis-hint]") && this.run) {
      this.run.useHint();
      this.renderTest();
      return;
    }
    if (button.matches("[data-analysis-submit]") && this.run) {
      const result = this.run.finish(false);
      if (result) {
        this.phase = "interest";
        this.render();
      }
      return;
    }
    if (button.dataset.interest && this.definition && this.run?.result) {
      const interestScore = Number(button.dataset.interest) as
        | 1
        | 2
        | 3
        | 4
        | 5;
      const record = createAnonymousRecord(
        this.definition,
        this.run.result,
        interestScore,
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
      this.root.innerHTML = `<h2>职业空间尚未连接</h2><button data-room-close>返回探测塔</button>`;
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
      <div class="career-heading"><div><span class="tag">I 研究型 / ${escapeHtml(test.clusterName)}</span><h2>${escapeHtml(test.spaceName)}</h2><p>${test.roles.map(escapeHtml).join(" · ")}</p></div><span class="career-code">${test.itemId}</span></div>
      <div class="career-intro-grid"><div class="career-emblem" aria-hidden="true"><span>I</span><i></i><b>${escapeHtml(test.taskName)}</b></div><div><small>本次体验</small><h3>${escapeHtml(test.ability)}</h3><p>${escapeHtml(test.taskSummary)}</p><ul>${test.observationDimensions.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul></div></div>
      <p class="career-privacy">这是一个约 30 秒的分析型小游戏。只需观察信息、找出规律并确认一个结论；操作表现与兴趣反馈会在后台分开匿名记录。</p>
      <div class="career-actions"><button class="primary" data-career-start>进入分析台</button><button data-room-close>返回探测塔</button></div>`;
  }

  private renderTest() {
    const test = this.definition!;
    const run = this.run!;
    this.root.innerHTML = `
      <div class="career-status"><span>${test.itemId} / ${escapeHtml(test.taskName)}</span><b id="career-time">${Math.ceil(run.remainingMs / 1000)}s</b></div>
      <div class="career-timer"><i id="career-time-bar" style="width:${(run.remainingMs / 30_000) * 100}%"></i></div>
      <div class="career-progress">信息分析台<span>${run.selectedId ? "已选择结论，等待确认" : "先观察，再选择"}</span></div>
      <div class="analysis-game">
        <section class="information-panel"><div class="panel-label">OBSERVATION / 观测信息</div>${renderEvidence(test, run.selectedId)}</section>
        <section class="conclusion-panel"><span class="work-order">本次任务 / 选择一个结论</span><h2>${escapeHtml(test.taskSummary)}</h2><p>${escapeHtml(test.instruction)}</p><div class="analysis-choices">${presentedChoices(
          test.itemId,
          test.choices,
        )
          .map(
            (item, index) =>
              `<button data-analysis-choice="${item.id}" class="${run.selectedId === item.id ? "selected" : ""}"><small>0${index + 1}</small><span><b>${escapeHtml(item.label)}</b><i>${escapeHtml(neutralChoiceNote(test.itemId, item.detail))}</i></span></button>`,
          )
          .join(
            "",
          )}</div><p class="analysis-hint ${run.hintUsed ? "shown" : ""}">${run.hintUsed ? escapeHtml(test.hint) : "如果线索不清楚，可以开启一次分析提示。"}</p></section>
      </div>
      <div class="career-actions"><button data-analysis-hint ${run.hintUsed ? "disabled" : ""}>分析提示</button><button class="primary" data-analysis-submit ${run.selectedId ? "" : "disabled"}>确认结论</button><button data-room-close>退出测试</button></div>`;
  }

  private renderInterest() { this.assessment.feedback(); }

  private renderSaved() {
    const test = this.definition!;
    this.root.innerHTML = `
      <span class="tag">后台匿名记录完成 / ${test.itemId}</span><h2>${escapeHtml(test.spaceName)}体验完成</h2><p>本次选择、操作次数、用时、正确度、结果质量、策略分和兴趣反馈已经保存。最终数据表会在六类关卡全部完成后统一输出。</p>
      <div class="record-schema"><span>关卡 I</span><span>${test.itemId}</span><span>不含身份信息</span><span>标准分待样本校准</span></div>
      <div class="career-actions"><button class="primary" data-room-close>返回探测塔</button></div>`;
  }
}
