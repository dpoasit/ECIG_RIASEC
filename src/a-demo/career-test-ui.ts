import { currentSession } from '../exploration/store';
import { AssessmentPanel } from '../exploration/panel';
import {
  CreativeTestRun,
  anonymousSessionId,
  createAnonymousRecord,
  creativeTestByDoor,
  readAnonymousRecords,
  saveAnonymousRecord,
  type CreativeTestDefinition,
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

function selectedIndex(
  test: CreativeTestDefinition,
  selectedId: string | null,
) {
  return Math.max(
    0,
    test.choices.findIndex((item) => item.id === selectedId),
  );
}

function melodyScene(test: CreativeTestDefinition, selectedId: string | null) {
  const symbols = ["𝅗𝅥", "♪", "𝄽"];
  const selected = selectedId ? symbols[selectedIndex(test, selectedId)] : "?";
  return `<div class="creative-canvas melody-canvas"><div class="staff-lines"></div><div class="measure first"><i>♪</i><i>♪</i><i>𝅗𝅥</i></div><div class="bar-line"></div><div class="measure second"><i>♪</i><i>♪</i><i class="missing ${selectedId ? "filled" : ""}">${selected}</i></div><p>短　短　长　｜　短　短　？</p><button type="button" class="rhythm-main-play" data-rhythm-main aria-label="播放题目节奏"><b>▶</b><span data-audio-label data-default="播放题目节奏">播放题目节奏</span></button></div>`;
}

function paintingScene(
  test: CreativeTestDefinition,
  selectedId: string | null,
) {
  const positions = [72, 50, 24];
  const x = selectedId ? positions[selectedIndex(test, selectedId)] : 50;
  return `<div class="creative-canvas painting-canvas" style="--subject-x:${x}%"><div class="paint-sun"></div><div class="paint-mountain one"></div><div class="paint-mountain two"></div><div class="paint-path"></div><div class="paint-subject" aria-label="面向左侧的机器人"><b></b><i></i></div><div class="thirds" aria-hidden="true"></div><span>主题 / 向光而行</span></div>`;
}

function storyScene(test: CreativeTestDefinition, selectedId: string | null) {
  const inserted = selectedId
    ? test.choices[selectedIndex(test, selectedId)].label
    : "选择一张段落卡放在这里";
  return `<div class="creative-canvas story-canvas"><article><small>01</small><p>车站突然停电，所有人停下脚步。</p></article><i>↓</i><article><small>02</small><p>女孩点亮手电，为身边的人照路。</p></article><i>↓</i><article class="story-gap ${selectedId ? "filled" : ""}"><small>03</small><p>${escapeHtml(inserted)}</p></article><i>↓</i><article><small>04</small><p>第一班列车终于驶入站台。</p></article></div>`;
}

function photographyScene(
  test: CreativeTestDefinition,
  selectedId: string | null,
) {
  const positions = [72, 50, 14];
  const x = selectedId ? positions[selectedIndex(test, selectedId)] : 50;
  return `<div class="creative-canvas photo-canvas" style="--subject-x:${x}%"><div class="photo-sky"></div><div class="photo-station"><b>出口</b></div><div class="photo-platform"></div><div class="photo-subject" aria-label="面向左侧的人物"><b></b><i></i></div><div class="viewfinder"><i></i><i></i><i></i><i></i></div><div class="thirds" aria-hidden="true"></div><span>取景主题 / 离开</span></div>`;
}

function renderScene(test: CreativeTestDefinition, selectedId: string | null) {
  if (test.board === "melody") return melodyScene(test, selectedId);
  if (test.board === "painting") return paintingScene(test, selectedId);
  if (test.board === "story") return storyScene(test, selectedId);
  return photographyScene(test, selectedId);
}

export class CareerTestPanel {
  private assessment!: AssessmentPanel;
  private readonly root: HTMLElement;
  private readonly onClose: () => void;
  private definition: CreativeTestDefinition | null = null;
  private run: CreativeTestRun | null = null;
  private phase: Phase = "intro";
  private audioContext: AudioContext | null = null;
  private audioNodes: OscillatorNode[] = [];
  private audioResetTimer: number | undefined;

  constructor(root: HTMLElement, onClose: () => void) {
    this.root = root;
    this.onClose = onClose;
    this.assessment = new AssessmentPanel(root, () => this.definition, () => this.run, () => this.phase, () => { this.phase = "interest"; this.render(); }, () => { this.abort(); this.onClose(); });
    this.root.addEventListener("click", (event) => this.handleClick(event));
  }

  open(doorIndex: number) {
    this.definition = creativeTestByDoor.get(doorIndex) ?? null;
    this.run = this.definition ? new CreativeTestRun(this.definition) : null;
    this.phase = "intro";
    if (this.assessment.opened()) this.phase = "interest";
    this.render();
  }

  abort() {
    this.assessment.abandon();
    this.stopAudio();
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
    return currentSession().ratings.filter(r => r.careerType === 'A' && r.value !== null).length;
  }

  stopAudio() {
    if (this.audioResetTimer !== undefined) {
      window.clearTimeout(this.audioResetTimer);
      this.audioResetTimer = undefined;
    }
    for (const node of this.audioNodes) {
      try {
        node.stop();
      } catch {
        // The oscillator may already have ended naturally.
      }
      node.disconnect();
    }
    this.audioNodes = [];
    for (const button of this.root.querySelectorAll<HTMLButtonElement>(
      "[data-rhythm-main], [data-rhythm-choice]",
    )) {
      button.classList.remove("playing");
      const label = button.querySelector<HTMLElement>("[data-audio-label]");
      if (label) label.textContent = label.dataset.default ?? "播放";
    }
  }

  private async playRhythm(choiceId: string | null, button: HTMLButtonElement) {
    if (this.definition?.board !== "melody" || !this.run) return;
    this.run.previewAudio();
    this.stopAudio();
    this.audioContext ??= new AudioContext();
    if (this.audioContext.state === "suspended")
      await this.audioContext.resume();
    const context = this.audioContext;
    const selected = this.definition.choices.find(
      (item) => item.id === choiceId,
    );
    const finalBeat =
      selected?.id === "long-note"
        ? "long"
        : selected?.id === "short-note"
          ? "short"
          : "rest";
    const pattern = [
      "short",
      "short",
      "long",
      "short",
      "short",
      finalBeat,
    ] as const;
    const pitches = [523.25, 587.33, 659.25, 523.25, 587.33, 659.25];
    let cursor = context.currentTime + 0.05;
    for (let index = 0; index < pattern.length; index++) {
      const beat = pattern[index];
      const duration = beat === "short" ? 0.22 : 0.54;
      if (beat !== "rest") {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = index === 2 || index === 5 ? "triangle" : "sine";
        oscillator.frequency.setValueAtTime(pitches[index], cursor);
        gain.gain.setValueAtTime(0.0001, cursor);
        gain.gain.exponentialRampToValueAtTime(0.16, cursor + 0.018);
        gain.gain.exponentialRampToValueAtTime(0.0001, cursor + duration);
        oscillator.connect(gain).connect(context.destination);
        oscillator.start(cursor);
        oscillator.stop(cursor + duration + 0.025);
        this.audioNodes.push(oscillator);
      }
      cursor += duration + 0.11;
    }
    button.classList.add("playing");
    const label = button.querySelector<HTMLElement>("[data-audio-label]");
    if (label) label.textContent = "播放中…";
    this.audioResetTimer = window.setTimeout(
      () => this.stopAudio(),
      Math.max(0, (cursor - context.currentTime) * 1000 + 80),
    );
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
      this.stopAudio();
      this.run = new CreativeTestRun(this.definition);
      this.phase = "testing";
      this.render();
      return;
    }
    if (button.matches("[data-rhythm-main]")) {
      void this.playRhythm(null, button);
      return;
    }
    if (button.dataset.rhythmChoice) {
      void this.playRhythm(button.dataset.rhythmChoice, button);
      return;
    }
    if (button.dataset.creativeChoice && this.run) {
      this.run.select(button.dataset.creativeChoice);
      this.renderTest();
      return;
    }
    if (button.matches("[data-creative-hint]") && this.run) {
      this.run.useHint();
      this.renderTest();
      return;
    }
    if (button.matches("[data-creative-submit]") && this.run) {
      const result = this.run.finish(false);
      if (result) {
        this.stopAudio();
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
      this.stopAudio();
      this.phase = "saved";
      this.render();
    }
  }

  private render() {
    this.assessment.sync();
    if (!this.definition || !this.run) {
      this.root.innerHTML = `<h2>职业空间尚未连接</h2><button data-room-close>返回圆环</button>`;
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
      <div class="career-heading"><div><span class="career-tag">A 艺术型 / ${escapeHtml(test.clusterName)}</span><h2>${escapeHtml(test.spaceName)}</h2><p>${test.roles.map(escapeHtml).join(" · ")}</p></div><span class="career-code">${test.itemId}</span></div>
      <div class="career-intro-grid"><div class="career-emblem" aria-hidden="true"><span>A</span><i></i><b>${escapeHtml(test.taskName)}</b></div><div><small>本次创作体验</small><h3>${escapeHtml(test.ability)}</h3><p>${escapeHtml(test.taskSummary)}</p><ul>${test.observationDimensions.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul></div></div>
      <p class="career-privacy">这是一个约 30 秒的创作型小游戏。点选工具即可立即预览，不需要精细拖拽；活动表现与兴趣反馈会在后台分开匿名记录。</p>
      <div class="career-actions"><button class="primary" data-career-start>进入创作台</button><button data-room-close>返回职业圆环</button></div>`;
  }

  private renderTest() {
    const test = this.definition!;
    const run = this.run!;
    this.root.innerHTML = `
      <div class="career-status"><span>${test.itemId} / ${escapeHtml(test.taskName)}</span><b id="career-time">${Math.ceil(run.remainingMs / 1000)}s</b></div>
      <div class="career-timer"><i id="career-time-bar" style="width:${(run.remainingMs / 30_000) * 100}%"></i></div>
      <div class="career-progress">创作预览区<span>${run.selectedId ? "方案已预览，可以确认" : "选择一个工具开始调整"}</span></div>
      <div class="creative-game"><section class="artboard">${renderScene(test, run.selectedId)}</section><section class="creative-tools"><span class="work-order">本次任务 / 调整并确认</span><h2>${escapeHtml(test.taskSummary)}</h2><p>${escapeHtml(test.instruction)}</p><div class="tool-choices ${test.board === "melody" ? "has-audio" : ""}">${presentedChoices(
        test.itemId,
        test.choices,
      )
        .map(
          (item, index) =>
            `<div class="tool-choice-row"><button data-creative-choice="${item.id}" class="${run.selectedId === item.id ? "selected" : ""}"><small>0${index + 1}</small><span><b>${escapeHtml(item.label)}</b><i>${escapeHtml(neutralChoiceNote(test.itemId, item.detail))}</i></span></button>${test.board === "melody" ? `<button type="button" class="choice-audio" data-rhythm-choice="${item.id}" aria-label="试听${escapeHtml(item.label)}"><b>▶</b><span data-audio-label data-default="试听">试听</span></button>` : ""}</div>`,
        )
        .join(
          "",
        )}</div><p class="creative-hint ${run.hintUsed ? "shown" : ""}">${run.hintUsed ? escapeHtml(test.hint) : "如果不确定，可以开启一次创作提示。"}</p></section></div>
      <div class="career-actions"><button data-creative-hint ${run.hintUsed ? "disabled" : ""}>创作提示</button><button class="primary" data-creative-submit ${run.selectedId ? "" : "disabled"}>确认作品</button><button data-room-close>退出测试</button></div>`;
  }

  private renderInterest() { this.assessment.feedback(); }

  private renderSaved() {
    const test = this.definition!;
    this.root.innerHTML = `
      <span class="career-tag">后台匿名记录完成 / ${test.itemId}</span><h2>${escapeHtml(test.spaceName)}体验完成</h2><p>本次方案、改选次数、提示使用、完成时间、正确度、质量分、策略分和兴趣反馈已经保存。六类关卡完成后再统一输出总数据表。</p>
      <div class="record-schema"><span>关卡 A</span><span>${test.itemId}</span><span>不含身份信息</span><span>标准分待样本校准</span></div>
      <div class="career-actions"><button class="primary" data-room-close>返回职业圆环</button></div>`;
  }
}
