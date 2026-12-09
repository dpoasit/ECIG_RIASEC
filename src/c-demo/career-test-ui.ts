import { currentSession } from '../exploration/store';
import { AssessmentPanel } from '../exploration/panel';
import {
  RoutineTestRun,
  anonymousSessionId,
  createAnonymousRecord,
  readAnonymousRecords,
  routineTestByDoor,
  saveAnonymousRecord,
  type RoutineTestDefinition,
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

function ledgerScene(test: RoutineTestDefinition, selectedId: string | null) {
  const focus =
    selectedId === "fix-date"
      ? "date"
      : selectedId === "fix-amount"
        ? "amount"
        : selectedId === "delete-supply"
          ? "supply"
          : "";
  return `<div class="routine-canvas ledger-board"><span>${escapeHtml(test.sceneLabel)}</span><div class="ledger-columns"><article><h4>原始凭证</h4><p><b>04/12</b><i>耗材</i><em>¥480</em></p><p><b>04/13</b><i>运输</i><em>¥260</em></p><p><b>04/14</b><i>维修</i><em>¥950</em></p></article><article class="review-target"><h4>需要核对：录入账目</h4><p class="${focus === "supply" ? "marked" : ""}"><b>04/12</b><i>耗材</i><em>¥480</em></p><p class="${focus === "date" ? "marked" : ""}"><b>04/18</b><i>运输</i><em>¥260</em></p><p class="${focus === "amount" ? "marked" : ""}"><b>04/14</b><i>维修</i><em>¥950</em></p></article></div><div class="routine-readout"><small>核对状态</small><b>${selectedId ? "已标记一项；确认前仍可改选" : "请对照右侧账目与左侧凭证"}</b></div></div>`;
}

function registryScene(test: RoutineTestDefinition, selectedId: string | null) {
  const target =
    selectedId === "a-2026-016"
      ? "A / 2026"
      : selectedId === "b-2026-016"
        ? "B / 2026"
        : selectedId === "a-2025-016"
          ? "A / 2025"
          : "待归档";
  return `<div class="routine-canvas registry-board"><span>${escapeHtml(test.sceneLabel)}</span><div class="registry-rule"><b>新记录</b><em>A 部门</em><em>2026 年</em><em>待编号</em></div><div class="registry-folders"><article class="${target === "A / 2026" ? "active" : ""}"><b>A / 2026</b><small>014　015　${target === "A / 2026" ? "016" : "—"}</small></article><article class="${target === "B / 2026" ? "active" : ""}"><b>B / 2026</b><small>021　022　${target === "B / 2026" ? "016" : "—"}</small></article><article class="${target === "A / 2025" ? "active" : ""}"><b>A / 2025</b><small>108　109　${target === "A / 2025" ? "016" : "—"}</small></article></div><div class="record-card ${selectedId ? "placed" : ""}"><b>016</b><small>${target}</small></div><div class="routine-readout"><small>登记位置</small><b>${selectedId ? target : "选择目录与流水号"}</b></div></div>`;
}

function archiveScene(test: RoutineTestDefinition, selectedId: string | null) {
  const path =
    selectedId === "register-project"
      ? ["负责人批准", "财务登记", "项目档案"]
      : selectedId === "archive-direct"
        ? ["负责人批准", "跳过登记", "项目档案"]
        : selectedId === "personnel-folder"
          ? ["负责人批准", "错误分类", "人事档案"]
          : ["负责人批准", "?", "?"];
  return `<div class="routine-canvas archive-board"><span>${escapeHtml(test.sceneLabel)}</span><div class="document-sheet"><b>采购申请 026</b><p>设备部件 / ¥2,400</p><i>负责人：已批准</i><em>财务登记：空</em></div><div class="archive-path">${path
    .map(
      (item, index) =>
        `<article class="${index === 0 || selectedId ? "active" : ""}"><small>0${index + 1}</small><b>${escapeHtml(item)}</b></article>${index < 2 ? "<i>→</i>" : ""}`,
    )
    .join(
      "",
    )}</div><div class="routine-readout"><small>流程预览</small><b>${selectedId ? "已生成所选路径；确认前仍可改选" : "选择下一步和最终目录"}</b></div></div>`;
}

function entryScene(test: RoutineTestDefinition, selectedId: string | null) {
  const values: Record<string, string[]> = {
    "exact-entry": ["C-042", "2026-09-18", "12"],
    "swapped-code": ["C-024", "2026-09-18", "12"],
    "wrong-date": ["C-042", "2026-08-19", "12"],
  };
  const selected = selectedId ? values[selectedId] : ["—", "—", "—"];
  return `<div class="routine-canvas entry-board"><span>${escapeHtml(test.sceneLabel)}</span><div class="source-slip"><small>纸面原始记录</small><p><b>设备编号</b><em>C-042</em></p><p><b>登记日期</b><em>2026-09-18</em></p><p><b>数量</b><em>12</em></p></div><div class="entry-terminal"><small>系统录入预览</small><p><b>编号</b><em>${selected[0]}</em></p><p><b>日期</b><em>${selected[1]}</em></p><p><b>数量</b><em>${selected[2]}</em></p></div><div class="routine-readout"><small>校对状态</small><b>${selectedId ? "已载入一组录入结果；确认前仍可改选" : "等待选择录入结果"}</b></div></div>`;
}

function renderScene(test: RoutineTestDefinition, selectedId: string | null) {
  if (test.board === "ledger") return ledgerScene(test, selectedId);
  if (test.board === "registry") return registryScene(test, selectedId);
  if (test.board === "archive") return archiveScene(test, selectedId);
  return entryScene(test, selectedId);
}

export class CareerTestPanel {
  private assessment!: AssessmentPanel;
  private readonly root: HTMLElement;
  private readonly onClose: () => void;
  private definition: RoutineTestDefinition | null = null;
  private run: RoutineTestRun | null = null;
  private phase: Phase = "intro";

  constructor(root: HTMLElement, onClose: () => void) {
    this.root = root;
    this.onClose = onClose;
    this.assessment = new AssessmentPanel(root, () => this.definition, () => this.run, () => this.phase, () => { this.phase = "interest"; this.render(); }, () => { this.abort(); this.onClose(); });
    this.root.addEventListener("click", (event) => this.handleClick(event));
  }

  open(doorIndex: number) {
    this.definition = routineTestByDoor.get(doorIndex) ?? null;
    this.run = this.definition ? new RoutineTestRun(this.definition) : null;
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
    return currentSession().ratings.filter(r => r.careerType === 'C' && r.value !== null).length;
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
      this.run = new RoutineTestRun(this.definition);
      this.phase = "testing";
      this.render();
      return;
    }
    if (button.dataset.routineChoice && this.run) {
      this.run.select(button.dataset.routineChoice);
      this.renderTest();
      return;
    }
    if (button.matches("[data-routine-hint]") && this.run) {
      this.run.useHint();
      this.renderTest();
      return;
    }
    if (button.matches("[data-routine-submit]") && this.run) {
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
      <div class="career-heading"><div><span class="career-tag">C 常规型 / ${escapeHtml(test.clusterName)}</span><h2>${escapeHtml(test.spaceName)}</h2><p>${test.roles.map(escapeHtml).join(" · ")}</p></div><span class="career-code">${test.itemId}</span></div>
      <div class="career-intro-grid"><div class="career-emblem" aria-hidden="true"><span>C</span><i></i><b>${escapeHtml(test.taskName)}</b></div><div><small>本次规范操作</small><h3>${escapeHtml(test.ability)}</h3><p>${escapeHtml(test.taskSummary)}</p><ul>${test.observationDimensions.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul></div></div>
      <p class="career-privacy">这是一个约 30 秒的常规型职业活动小游戏。只需核对信息并点选方案；任务表现与兴趣反馈会在后台分开匿名记录。</p>
      <div class="career-actions"><button class="primary" data-career-start>进入信息台</button><button data-room-close>返回职业平台</button></div>`;
  }

  private renderTest() {
    const test = this.definition!;
    const run = this.run!;
    this.root.innerHTML = `
      <div class="career-status"><span>${test.itemId} / ${escapeHtml(test.taskName)}</span><b id="career-time">${Math.ceil(run.remainingMs / 1000)}s</b></div>
      <div class="career-timer"><i id="career-time-bar" style="width:${(run.remainingMs / 30_000) * 100}%"></i></div>
      <div class="career-progress">信息处理台<span>${run.selectedId ? "方案已预览，可以确认" : "先核对，再选择一种处理"}</span></div>
      <div class="routine-game"><section class="routine-board">${renderScene(test, run.selectedId)}</section><section class="routine-tools"><span class="work-order">本次任务 / 核对并确认</span><h2>${escapeHtml(test.taskSummary)}</h2><p>${escapeHtml(test.instruction)}</p><div class="routine-choices">${presentedChoices(
        test.itemId,
        test.choices,
      )
        .map(
          (item, index) =>
            `<button data-routine-choice="${item.id}" class="${run.selectedId === item.id ? "selected" : ""}"><small>0${index + 1}</small><span><b>${escapeHtml(item.label)}</b><i>${escapeHtml(neutralChoiceNote(test.itemId, item.detail))}</i></span></button>`,
        )
        .join(
          "",
        )}</div><p class="routine-hint ${run.hintUsed ? "shown" : ""}">${run.hintUsed ? escapeHtml(test.hint) : "如果一时找不到差异，可以开启一次核对提示。"}</p></section></div>
      <div class="career-actions"><button data-routine-hint ${run.hintUsed ? "disabled" : ""}>核对提示</button><button class="primary" data-routine-submit ${run.selectedId ? "" : "disabled"}>确认处理</button><button data-room-close>退出测试</button></div>`;
  }

  private renderInterest() { this.assessment.feedback(); }

  private renderSaved() {
    const test = this.definition!;
    this.root.innerHTML = `
      <span class="career-tag">后台匿名记录完成 / ${test.itemId}</span><h2>${escapeHtml(test.spaceName)}体验完成</h2><p>本次选择、改选次数、提示使用、完成时间、正确度、质量分、策略分和兴趣反馈已经保存。六类关卡完成后再统一输出总数据表。</p>
      <div class="record-schema"><span>关卡 C</span><span>${test.itemId}</span><span>不含身份信息</span><span>标准分待样本校准</span></div>
      <div class="career-actions"><button class="primary" data-room-close>返回职业平台</button></div>`;
  }
}
