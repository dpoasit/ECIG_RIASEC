import { currentSession } from '../exploration/store';
import { AssessmentPanel } from '../exploration/panel';
import {
  CareerTestRun,
  anonymousSessionId,
  createAnonymousRecord,
  readAnonymousRecords,
  saveAnonymousRecord,
  testByDoor,
  type CareerTestDefinition,
} from "./career-tests";

type CloseHandler = () => void;

const interestLabels = ["非常不愿意", "不愿意", "一般", "愿意", "非常愿意"];
const boardLabels = {
  repair: "设备维修区",
  build: "工程搭建区",
  ecology: "环境作业区",
  dispatch: "线路调度台",
};

function escapeHtml(value: string) {
  return value.replace(
    /[&<>'"]/g,
    (character) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[
        character
      ]!,
  );
}

function boardKind(test: CareerTestDefinition) {
  if (test.itemId === "R-01") return "repair";
  if (test.itemId === "R-02") return "build";
  if (test.itemId === "R-03") return "ecology";
  return "dispatch";
}

function sceneArtwork(kind: keyof typeof boardLabels) {
  if (kind === "repair")
    return `<div class="repair-art"><div class="repair-cabinet"><i class="repair-screen"></i><i class="repair-meter"></i><i class="repair-gear gear-one"></i><i class="repair-gear gear-two"></i><i class="repair-pipe"></i><i class="repair-base"></i></div></div>`;
  if (kind === "build")
    return `<div class="build-art"><i class="build-ground"></i><i class="build-column column-left"></i><i class="build-column column-right"></i><i class="build-deck"></i><i class="build-truss truss-left"></i><i class="build-truss truss-right"></i><i class="build-tower"></i><i class="build-measure measure-x">6M</i><i class="build-measure measure-y">4M</i></div>`;
  if (kind === "ecology")
    return `<div class="ecology-art"><i class="eco-ground"></i><i class="eco-plant plant-one"></i><i class="eco-plant plant-two"></i><i class="eco-tree"></i><i class="eco-branch"></i><i class="eco-path"></i><i class="eco-tracks">···</i><i class="eco-moon"></i></div>`;
  return `<div class="dispatch-art"><i class="dispatch-road road-a"></i><i class="dispatch-road road-b"></i><i class="dispatch-signal signal-a"></i><i class="dispatch-signal signal-b"></i><i class="dispatch-radio"></i><i class="dispatch-vehicle"></i><i class="dispatch-console"></i></div>`;
}

function pieceIcon(id: string) {
  const paths: Record<string, string> = {
    power: '<path d="M8 23h11v-9h14v9h11M17 9v8m18-8v8"/>',
    drive:
      '<circle cx="26" cy="18" r="10"/><circle cx="26" cy="18" r="3"/><path d="M26 3v5m0 20v5M11 18h5m20 0h5M15 7l4 4m14 14 4 4M37 7l-4 4M19 25l-4 4"/>',
    cooling:
      '<path d="M9 7v17q0 7 7 7h20q7 0 7-7V7M5 7h8m26 0h8"/><path d="M18 13h16"/>',
    span: '<path d="M4 27h44M8 27 18 9l9 18 10-18 11 18M18 9h19"/>',
    height: '<path d="M17 31V5h8v26m5 0V12h8v19M12 31h31"/>',
    brace: '<path d="M8 31V5h36v26H8Zm2-2L42 7M10 7l32 22"/>',
    seedling:
      '<path d="M26 31V15m0 5c-8 0-12-4-12-10 8 0 12 4 12 10Zm0-4c7 0 11-4 11-10-7 0-11 4-11 10Z"/><path d="M7 31h38"/>',
    branch:
      '<circle cx="17" cy="12" r="6"/><circle cx="17" cy="25" r="6"/><path d="m21 16 25 15M21 21 46 6"/>',
    animal:
      '<path d="M6 29h40M10 29V8m10 21V8m12 21V8m10 21V8M10 13h32m-32 9h32"/>',
    signal:
      '<path d="M19 4h14v25H19z"/><circle cx="26" cy="11" r="3"/><circle cx="26" cy="21" r="3"/><path d="M14 33h24"/>',
    radio:
      '<path d="M26 30V14m-7 16h14M20 13a8 8 0 0 1 12 0M14 9a16 16 0 0 1 24 0"/><circle cx="26" cy="14" r="2"/>',
    obstacle: '<path d="M6 25h21v7L46 18 27 4v7H13q-7 0-7 7v7Z"/>',
  };
  return `<svg class="piece-icon" viewBox="0 0 52 36" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2">${paths[id] ?? paths.span}</svg>`;
}

const pieceOrder: Record<string, string[]> = {
  "R-01": ["drive", "cooling", "power"],
  "R-02": ["brace", "span", "height"],
  "R-03": ["branch", "animal", "seedling"],
  "R-04": ["radio", "obstacle", "signal"],
};

function orderedSteps(test: CareerTestDefinition) {
  const order = pieceOrder[test.itemId] ?? test.steps.map((step) => step.id);
  const byId = new Map(test.steps.map((step) => [step.id, step]));
  return order.flatMap((id) => {
    const step = byId.get(id);
    return step ? [step] : [];
  });
}

export class CareerTestPanel {
  private assessment!: AssessmentPanel;
  private readonly root: HTMLElement;
  private readonly onClose: CloseHandler;
  private definition: CareerTestDefinition | null = null;
  private run: CareerTestRun | null = null;
  private phase: "intro" | "testing" | "interest" | "saved" | "exit" = "intro";
  private armedItem: string | null = null;
  private feedback = "";
  private drag:
    | {
        id: string;
        pointerId: number;
        element: HTMLElement;
        startX: number;
        startY: number;
        moved: boolean;
        originTarget: string | null;
      }
    | undefined;

  constructor(root: HTMLElement, onClose: CloseHandler) {
    this.root = root;
    this.onClose = onClose;
    this.assessment = new AssessmentPanel(root, () => this.definition, () => this.run, () => this.phase, () => { this.phase = "interest"; this.render(); }, () => { this.abort(); this.onClose(); });
    this.root.addEventListener("click", (event) => this.handleClick(event));
    this.root.addEventListener("pointerdown", (event) => this.startDrag(event));
    window.addEventListener("pointermove", (event) => this.moveDrag(event));
    window.addEventListener("pointerup", (event) => this.endDrag(event));
    window.addEventListener("pointercancel", (event) => this.endDrag(event));
  }

  open(doorId: string) {
    this.definition = testByDoor.get(doorId) ?? null;
    this.run = null;
    this.armedItem = null;
    this.feedback = "";
    this.phase = this.definition ? "intro" : "exit";
    if (this.assessment.opened()) this.phase = "interest";
    this.render();
  }

  abort() {
    this.assessment.abandon();
    this.definition = null;
    this.run = null;
    this.armedItem = null;
    this.drag = undefined;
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
    return currentSession().ratings.filter(r => r.careerType === 'R' && r.value !== null).length;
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
    if (button.matches("[data-career-hint]") && this.run) {
      this.run.useHint();
      this.feedback =
        "发光位置和部件名称会提示对应关系，先完成你最确定的一组。";
      this.renderTest();
      return;
    }
    if (button.matches("[data-game-submit]") && this.run) {
      const result = this.run.submit();
      if (result) {
        this.phase = "interest";
        this.render();
      }
      return;
    }
    if (button.dataset.gameTarget && this.armedItem && this.run) {
      if (
        button.dataset.gameItem === this.armedItem &&
        button.dataset.originTarget
      ) {
        this.run.remove(button.dataset.originTarget);
        this.armedItem = null;
        this.feedback = "部件已取回，可以重新安排。";
        this.renderTest();
      } else {
        this.applyPlacement(this.armedItem, button.dataset.gameTarget, 92);
      }
      return;
    }
    if (button.dataset.gameItem && this.run && this.definition) {
      if (this.definition.interaction === "control") {
        const targetId = button.dataset.pieceTarget;
        if (targetId)
          this.applyPlacement(button.dataset.gameItem, targetId, 100);
      } else {
        this.armedItem = button.dataset.gameItem;
        this.feedback = "部件已选中，可以放到任意空位或替换已有部件。";
        this.renderTest();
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

  private startDrag(event: PointerEvent) {
    if (this.definition?.interaction !== "drag" || this.phase !== "testing")
      return;
    if ((event.target as HTMLElement).closest("[data-pick]")) return;
    const element = (event.target as HTMLElement).closest<HTMLElement>(
      "[data-game-item]",
    );
    if (!element?.dataset.gameItem) return;
    this.drag = {
      id: element.dataset.gameItem,
      pointerId: event.pointerId,
      element,
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
      originTarget: element.dataset.originTarget ?? null,
    };
    element.classList.add("dragging");
  }

  private moveDrag(event: PointerEvent) {
    if (!this.drag || event.pointerId !== this.drag.pointerId) return;
    const x = event.clientX - this.drag.startX;
    const y = event.clientY - this.drag.startY;
    if (Math.hypot(x, y) > 8) this.drag.moved = true;
    this.drag.element.style.transform = `translate(${x}px, ${y}px) rotate(-2deg)`;
  }

  private endDrag(event: PointerEvent) {
    if (!this.drag || event.pointerId !== this.drag.pointerId) return;
    const drag = this.drag;
    this.drag = undefined;
    drag.element.classList.remove("dragging");
    drag.element.style.transform = "";
    if (!drag.moved) return;
    const targets = [
      ...this.root.querySelectorAll<HTMLElement>("[data-game-target]"),
    ]
      .map((candidate) => {
        const bounds = candidate.getBoundingClientRect();
        const distance = Math.hypot(
          event.clientX - (bounds.left + bounds.width / 2),
          event.clientY - (bounds.top + bounds.height / 2),
        );
        return { candidate, bounds, distance };
      })
      .filter(({ bounds }) => {
        const magnet = 48;
        return (
          event.clientX >= bounds.left - magnet &&
          event.clientX <= bounds.right + magnet &&
          event.clientY >= bounds.top - magnet &&
          event.clientY <= bounds.bottom + magnet
        );
      })
      .sort((a, b) => a.distance - b.distance);
    const target = targets[0]?.candidate;
    if (!target?.dataset.gameTarget) {
      if (drag.originTarget) this.run?.remove(drag.originTarget);
      this.feedback = drag.originTarget
        ? "部件已取回，可以重新安排。"
        : "未放入槽位，部件仍留在下方。";
      this.renderTest();
      return;
    }
    const rect = target.getBoundingClientRect();
    const distance = Math.hypot(
      event.clientX - (rect.left + rect.width / 2),
      event.clientY - (rect.top + rect.height / 2),
    );
    const radius = Math.max(1, Math.hypot(rect.width, rect.height) / 2);
    const precision = Math.max(55, 100 - (distance / radius) * 35);
    this.applyPlacement(drag.id, target.dataset.gameTarget, precision);
  }

  private applyPlacement(
    itemId: string,
    targetStepId: string,
    quality: number,
  ) {
    if (!this.run) return;
    const outcome = this.run.place(itemId, targetStepId, quality);
    this.armedItem = null;
    this.feedback = outcome.accepted
      ? "部件已放入；确认前可以继续交换或取回。"
      : "当前无法放置，请换一个槽位再试。";
    this.renderTest();
  }

  private render() {
    this.assessment.sync();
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
      <p class="career-privacy">这是 30 秒操作型小游戏，不是问答题。过程数据会在后台自动匿名记录，六类关卡完成后再统一生成总表。</p>
      <div class="career-actions"><button class="primary" data-career-start>进入作业台</button><button data-room-close>返回吊车总地图</button></div>`;
  }

  private renderTest() {
    const run = this.run;
    const test = this.definition;
    if (!run || !test) return;
    const kind = boardKind(test);
    this.root.style.setProperty("--career-accent", test.accent);
    this.root.innerHTML = `
      <div class="career-status"><span>${test.itemId} / ${escapeHtml(test.taskName)}</span><b id="career-time">${Math.ceil(run.remainingMs / 1000)}s</b></div>
      <div class="career-timer"><i id="career-time-bar" style="width:${(run.remainingMs / 30_000) * 100}%"></i></div>
      <div class="career-progress">${escapeHtml(boardLabels[kind])}<span>已放置 ${run.placements.size} / ${test.steps.length}</span></div>
      <div class="mini-game ${kind} ${this.armedItem ? "piece-armed" : ""}">
        <div class="game-scene" aria-label="${escapeHtml(boardLabels[kind])}">
          <div class="scene-grid"></div>${sceneArtwork(kind)}
          ${test.steps
            .map((node, index) => {
              const placement = run.placementAt(node.id);
              const sourceNode = placement
                ? test.steps.find((step) =>
                    step.options.some(
                      (option) =>
                        option.correct && option.id === placement.optionId,
                    ),
                  )
                : null;
              const state = placement ? "filled" : "active";
              const content = `<small>槽位 0${index + 1}</small><b>${escapeHtml(node.title)}</b><span>${placement ? "已放入 · 点击两次或拖出可取回" : node.visual}</span>`;
              return `<button class="game-node node-${index} ${state} ${this.armedItem === placement?.optionId ? "armed" : ""}" data-game-target="${node.id}" ${placement ? `data-game-item="${placement.optionId}" data-origin-target="${node.id}"` : ""} aria-label="${escapeHtml(node.title)}目标位置">${placement && sourceNode ? pieceIcon(sourceNode.id) : ""}${content}</button>`;
            })
            .join("")}
          <div class="game-avatar" aria-hidden="true">▣</div>
        </div>
        <div class="game-workbench">
          <span class="work-order">完成任务 / 拖动或点选</span>
          <h2 id="room-title">${escapeHtml(test.taskSummary)}</h2>
          <p>三张部件可以放入任意槽位。放错也不会被退回；确认前可以交换、拖出或点击两次取回。</p>
          <div class="game-parts ${test.interaction}">${orderedSteps(test)
            .filter((node) => {
              const piece = node.options.find((choice) => choice.correct)!;
              return !run.targetForPiece(piece.id);
            })
            .map((node) => {
              const piece = node.options.find((choice) => choice.correct)!;
              return `<button data-game-item="${piece.id}" data-piece-target="${node.id}" class="game-piece ${this.armedItem === piece.id ? "armed" : ""}">${pieceIcon(node.id)}<span><small>拖动这张卡片</small><b>${escapeHtml(node.pieceLabel)}</b></span><i data-pick>点选</i></button>`;
            })
            .join("")}</div>
          <p class="game-feedback" aria-live="polite">${escapeHtml(this.feedback || "先自由摆放三个部件，最后再统一确认。")}</p>
        </div>
      </div>
      <div class="career-actions"><button data-career-hint ${run.hintUsed ? "disabled" : ""}>启用一次扫描提示</button><button class="primary" data-game-submit ${run.placements.size === test.steps.length ? "" : "disabled"}>确认全部放置</button><button data-room-close>退出作业台</button></div>`;
  }

  private renderInterest() { this.assessment.feedback(); }

  private renderSaved() {
    const test = this.definition!;
    this.root.innerHTML = `
      <span class="tag">后台记录完成 / ${test.itemId}</span><h2 id="room-title">${escapeHtml(test.spaceName)}体验完成</h2>
      <p id="room-subtitle">本次操作数据已自动写入匿名研究记录。这里不显示单独记录按钮或分数，待六类关卡完成后统一输出总数据表。</p>
      <div class="career-actions"><button class="primary" data-room-close>返回吊车总地图</button></div>`;
  }
}
