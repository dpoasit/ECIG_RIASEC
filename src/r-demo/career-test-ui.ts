import {
  CareerTestRun,
  anonymousSessionId,
  createAnonymousRecord,
  readAnonymousRecords,
  saveAnonymousRecord,
  testByDoor,
  type AnonymousCareerRecord,
  type CareerTestDefinition,
} from "./career-tests";

type CloseHandler = () => void;
type RecordsChangedHandler = (count: number) => void;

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

function downloadJson(value: unknown, filename: string) {
  const blob = new Blob([JSON.stringify(value, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

export class CareerTestPanel {
  private readonly root: HTMLElement;
  private readonly onClose: CloseHandler;
  private readonly onRecordsChanged: RecordsChangedHandler;
  private definition: CareerTestDefinition | null = null;
  private run: CareerTestRun | null = null;
  private record: AnonymousCareerRecord | null = null;
  private phase: "intro" | "testing" | "interest" | "saved" | "exit" = "intro";

  constructor(
    root: HTMLElement,
    onClose: CloseHandler,
    onRecordsChanged: RecordsChangedHandler,
  ) {
    this.root = root;
    this.onClose = onClose;
    this.onRecordsChanged = onRecordsChanged;
    this.root.addEventListener("click", (event) => this.handleClick(event));
  }

  open(doorId: string) {
    this.definition = testByDoor.get(doorId) ?? null;
    this.run = null;
    this.record = null;
    this.phase = this.definition ? "intro" : "exit";
    this.render();
  }

  abort() {
    this.definition = null;
    this.run = null;
    this.record = null;
    this.phase = "intro";
  }

  tick(deltaMs: number, active: boolean) {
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
    return readAnonymousRecords(localStorage).length;
  }

  exportAll() {
    const records = readAnonymousRecords(localStorage);
    if (records.length) downloadJson(records, "R类职业空间匿名测试记录.json");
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
    if (button.matches("[data-career-start]")) {
      if (!this.definition) return;
      this.run = new CareerTestRun(this.definition);
      this.phase = "testing";
      this.render();
      return;
    }
    if (button.dataset.option && this.run) {
      const targetId = this.run.currentStep?.id;
      if (!targetId) return;
      const outcome = this.run.attempt(button.dataset.option, targetId);
      if (outcome.finished) this.phase = "interest";
      this.render();
      return;
    }
    if (button.matches("[data-career-hint]") && this.run) {
      this.run.useHint();
      this.renderTest();
      return;
    }
    if (button.matches("[data-career-submit]") && this.run) {
      return;
    }
    if (button.dataset.interest && this.definition && this.run?.result) {
      const interest = Number(button.dataset.interest) as 1 | 2 | 3 | 4 | 5;
      const sessionId = anonymousSessionId(sessionStorage);
      this.record = createAnonymousRecord(
        this.definition,
        this.run.result,
        interest,
        sessionId,
      );
      const records = saveAnonymousRecord(localStorage, this.record);
      this.onRecordsChanged(records.length);
      this.phase = "saved";
      this.render();
      return;
    }
    if (button.matches("[data-download-current]") && this.record) {
      downloadJson(
        this.record,
        `${this.record.testItemId}-${this.record.spaceId}-匿名记录.json`,
      );
    }
  }

  private render() {
    if (this.phase === "exit") {
      this.root.innerHTML = `<span class="tag">顶部路线验证</span><h2 id="room-title">已抵达下一关出口</h2><p id="room-subtitle">下一关将在后续设计中接入。</p><button data-room-close>返回吊车总地图</button>`;
      return;
    }
    if (!this.definition) return;
    if (this.phase === "intro") this.renderIntro();
    else if (this.phase === "testing") this.renderTest();
    else if (this.phase === "interest") this.renderInterest();
    else this.renderSaved();
  }

  private renderIntro() {
    const test = this.definition!;
    this.root.style.setProperty("--career-accent", test.accent);
    this.root.innerHTML = `
      <div class="career-heading"><div><span class="tag">R 实际型 / ${escapeHtml(test.clusterName)}</span><h2 id="room-title">${escapeHtml(test.spaceName)}</h2><p id="room-subtitle">${test.roles.map(escapeHtml).join(" · ")}</p></div><span class="career-code">${test.itemId}</span></div>
      <div class="career-intro-grid"><div class="career-emblem" aria-hidden="true"><span>R</span><i></i><b>${escapeHtml(test.taskName)}</b></div><div><small>核心活动能力</small><h3>${escapeHtml(test.ability)}</h3><p>${escapeHtml(test.taskSummary)}</p><ul>${test.observationDimensions.map((dimension) => `<li>${escapeHtml(dimension)}</li>`).join("")}</ul></div></div>
      <p class="career-privacy">本测试用于游戏化职业兴趣研究。限时 30 秒；仅记录游戏内操作与匿名分数，不记录姓名、账号或联系方式。</p>
      <div class="career-actions"><button class="primary" data-career-start>开始 30 秒测试</button><button data-room-close>返回吊车总地图</button></div>`;
  }

  private renderTest() {
    const run = this.run;
    const test = this.definition;
    const step = run?.currentStep;
    if (!run || !test || !step) return;
    this.root.style.setProperty("--career-accent", test.accent);
    this.root.innerHTML = `
      <div class="career-status"><span>${test.itemId} / ${escapeHtml(test.taskName)}</span><b id="career-time">${Math.ceil(run.remainingMs / 1000)}s</b></div>
      <div class="career-timer"><i id="career-time-bar" style="width:${(run.remainingMs / 30_000) * 100}%"></i></div>
      <div class="career-progress">任务 ${run.stepIndex + 1} / ${test.steps.length}<span>${escapeHtml(step.title)}</span></div>
      <div class="career-task"><div class="career-visual" aria-hidden="true">${escapeHtml(step.visual)}</div><div><h2 id="room-title">${escapeHtml(step.title)}</h2><p>${escapeHtml(step.prompt)}</p></div></div>
      <div class="career-options">${step.options
        .map(
          (choice, index) =>
            `<button data-option="${choice.id}"><small>0${index + 1}</small><b>${escapeHtml(choice.label)}</b><span>${escapeHtml(choice.detail)}</span></button>`,
        )
        .join("")}</div>
      <p class="career-hint ${run.hintUsed ? "shown" : ""}">${run.hintUsed ? escapeHtml(step.hint) : "需要线索时可启用扫描提示；使用提示会记入策略指标。"}</p>
      <div class="career-actions"><button data-career-hint ${run.hintUsed ? "disabled" : ""}>扫描提示</button><button data-room-close>退出测试</button></div>`;
  }

  private renderInterest() {
    const test = this.definition!;
    const result = this.run!.result!;
    this.root.innerHTML = `
      <span class="tag">${test.itemId} / 活动体验反馈</span><h2 id="room-title">任务已${result.timedOut ? "到时" : "完成"}</h2>
      <p id="room-subtitle">如果这类活动是你未来工作的一部分，你有多愿意继续从事？</p>
      <div class="interest-scale">${interestLabels.map((label, index) => `<button data-interest="${index + 1}"><b>${index + 1}</b><span>${label}</span></button>`).join("")}</div>
      <p class="career-privacy">兴趣反馈与任务表现分别记录；游戏分数不会直接决定你的职业兴趣类型。</p>`;
  }

  private renderSaved() {
    const test = this.definition!;
    this.root.innerHTML = `
      <span class="tag">匿名记录已保存 / ${test.itemId}</span><h2 id="room-title">${escapeHtml(test.spaceName)}测试完成</h2>
      <p id="room-subtitle">本条记录包含关卡编号、测试项目、游戏行为指标、原始分、待校准标准分状态和完成时长。当前不展示最终评分报告。</p>
      <div class="record-schema"><span>关卡 R</span><span>${test.itemId}</span><span>无身份信息</span><span>标准分待校准</span></div>
      <div class="career-actions"><button data-download-current>下载本条匿名记录 JSON</button><button class="primary" data-room-close>返回吊车总地图</button></div>`;
  }
}
