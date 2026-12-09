import "./panel.css";
import { spaces } from "./config";
import { currentSession, saveSession } from "./store";
import {
  emitAssessmentEvent,
  id,
  objectiveScore,
  stamp,
  submitRating,
  type EndReason,
} from "./model";
type Definition = { itemId: string; levelId: string };
type Run = {
  elapsedMs: number;
  finished: boolean;
  result: unknown;
  totalActions?: number;
  hintUsed?: boolean;
  selectedId?: string | null;
  placements?: Map<string, unknown>;
  finish: (timeout: boolean) => unknown;
  [key: string]: unknown;
};
const labels = [
  "非常不愿意",
  "比较不愿意",
  "不确定／一般",
  "比较愿意",
  "非常愿意",
];
export class AssessmentPanel {
  private attemptId: string | undefined;
  private wrapped: unknown;
  private paused = false;
  private selected: number | null = null;
  private submitted = false;
  private overrideReason: EndReason | undefined;
  constructor(
    private root: HTMLElement,
    private definition: () => Definition | null,
    private getRun: () => unknown,
    private phase: () => string,
    private showInterest: () => void,
    private close: () => void,
  ) {
    document.addEventListener(
      "keydown",
      (event) => {
        if (event.key === "Escape" && this.phase() === "testing") {
          event.stopImmediatePropagation();
          event.preventDefault();
          this.abandon();
          this.showInterest();
        }
      },
      true,
    );
    root.addEventListener(
      "click",
      (event) => {
        const b = (event.target as HTMLElement).closest<HTMLButtonElement>(
          "button",
        );
        if (!b || b.disabled) return;
        if (
          b.hasAttribute("data-interest") ||
          b.hasAttribute("data-rating-confirm") ||
          b.hasAttribute("data-rating-skip")
        ) {
          event.stopImmediatePropagation();
          event.preventDefault();
          if (b.dataset.interest) {
            this.selected = Number(b.dataset.interest);
            this.feedback();
          } else if (!this.submitted) {
            const d = this.definition();
            if (!d) return;
            const s = currentSession();
            submitRating(
              s,
              d.itemId,
              b.hasAttribute("data-rating-skip") ? null : this.selected,
              this.attemptId,
            );
            const operated = s.events.some((e) =>
              e.attemptId === this.attemptId && e.name === "task_action" && e.source.startsWith("task."),
            );
            saveSession(s);
            this.submitted = true;
            const back: Record<string, string> = {
              R: "返回吊车总地图",
              I: "返回探测塔",
              C: "返回职业平台",
              A: "返回职业圆环",
              S: "返回协作圆环",
              E: "返回职业平台",
            };
            this.root.innerHTML = `<span class="tag career-tag">${d.itemId} / 职业体验反馈</span><h2>体验反馈已保存</h2><p>${!operated && !b.hasAttribute("data-rating-skip") ? "这次没有记录到核心任务操作，因此本次反馈保留在原始记录中，不计入六色兴趣条。" : "你可以继续自由探索，也可以在旅程中查看本次活动偏好。"}</p><div class="career-actions"><button data-room-close>${back[d.levelId]}</button></div>`;
          }
        } else if (
          b.hasAttribute("data-room-close") &&
          this.phase() === "testing"
        ) {
          event.stopImmediatePropagation();
          event.preventDefault();
          this.abandon();
          this.showInterest();
        }
      },
      true,
    );
  }
  opened() {
    this.attemptId = undefined;
    this.wrapped = undefined;
    this.selected = null;
    this.submitted = false;
    this.overrideReason = undefined;
    const d = this.definition();
    if (!d) return false;
    const s = currentSession();
    const context = {
      spaceId: d.itemId,
      careerType: spaces.find((x) => x.spaceId === d.itemId)!.careerType,
      source: "career-panel",
    };
    const pending = [...s.attempts]
      .reverse()
      .find(
        (a) =>
          a.spaceId === d.itemId &&
          a.endReason &&
          !s.events.some(
            (e) =>
              e.attemptId === a.attemptId &&
              ["interest_rating_submitted", "interest_rating_skipped"].includes(
                e.name,
              ),
          ),
      );
    if (!pending && s.attempts.some((a) => a.spaceId === d.itemId))
      emitAssessmentEvent(s, "career_space_revisited", {
        ...context,
        props: { origin: "voluntary_portal" },
      });
    for (const name of pending
      ? ["career_space_selected", "career_space_entered"]
      : [
          "career_space_selected",
          "career_space_entered",
          "task_instructions_displayed",
        ])
      emitAssessmentEvent(s, name, {
        ...context,
        props: {
          selectionSource: "player",
          choiceSetId: `${d.levelId}:portals`,
        },
      });
    emitAssessmentEvent(s, "optional_node_activated", {
      ...context,
      props: { opportunityId: d.itemId },
    });
    saveSession(s);
    if (pending) {
      this.attemptId = pending.attemptId;
      return true;
    }
    return false;
  }
  sync() {
    if (this.phase() !== "testing") return;
    const run = this.getRun() as Run | null;
    const d = this.definition();
    if (!run || !d || run === this.wrapped) return;
    this.wrapped = run;
    this.paused = false;
    this.overrideReason = undefined;
    const s = currentSession();
    const config = spaces.find((x) => x.spaceId === d.itemId)!;
    const attemptId = id();
    this.attemptId = attemptId;
    s.attempts.push({
      attemptId,
      sessionId: s.sessionId,
      spaceId: d.itemId,
      careerType: config.careerType,
      startedAt: stamp(),
      activeDurationMs: 0,
      taskScore: null,
      hintCount: 0,
    });
    emitAssessmentEvent(s, "task_started", {
      attemptId,
      spaceId: d.itemId,
      careerType: config.careerType,
      source: "core-task",
      props: { timeLimitSec: 30 },
    });
    saveSession(s);
    let savedSecond = 0;
    for (const name of [
      "tick",
      "select",
      "place",
      "remove",
      "useHint",
      "previewAudio",
      "finish",
    ]) {
      const original = run[name];
      if (typeof original !== "function") continue;
      run[name] = (...args: unknown[]) => {
        const placementIds = () =>
          run.placements
            ? [...run.placements].map(([k, v]) => [
                k,
                typeof v === "object" && v !== null && "optionId" in v
                  ? String(v.optionId)
                  : String(v),
              ])
            : [];
        const snapshot = () =>
          JSON.stringify([
            run.selectedId,
            placementIds(),
            run.hintUsed,
            name === "previewAudio" ? run.totalActions : null,
          ]);
        const before = snapshot();
        const result = original.apply(run, args);
        if (
          name === "tick" &&
          !run.finished &&
          Math.floor(run.elapsedMs / 1000) === savedSecond
        )
          return result;
        const session = currentSession();
        const attempt = session.attempts.find((a) => a.attemptId === attemptId);
        if (!attempt) return result;
        const context = {
          attemptId,
          spaceId: d.itemId,
          careerType: config.careerType,
          source: `task.${name}`,
          elapsedMs: run.elapsedMs,
        };
        const previousTime = attempt.activeDurationMs;
        attempt.activeDurationMs = run.elapsedMs;
        if (!["tick", "finish"].includes(name) && before !== snapshot()) {
          emitAssessmentEvent(
            session,
            name === "useHint" ? "hint_used" : "task_action",
            {
              ...context,
              props: {
                actionKind: name,
                moduleId: String(args[0] ?? d.itemId),
                targetId: String(args[1] ?? ""),
                hintId: name === "useHint" ? `${d.itemId}:hint` : "",
                result: "accepted",
              },
            },
          );
          if (name === "useHint") attempt.hintCount++;
        }
        if (run.finished && !attempt.endReason) {
          const outcome = run.result as {
            timedOut?: boolean;
            correctnessScore?: number;
            qualityScore?: number;
            hintUsed?: boolean;
            hintsUsed?: number;
          };
          attempt.endReason =
            this.overrideReason ??
            (outcome?.timedOut
              ? "timeout"
              : outcome?.correctnessScore === 100
                ? "completed"
                : "abandoned");
          attempt.endedAt = stamp();
          attempt.taskScoreRubricId = config.performanceRubricId;
          attempt.taskScore = objectiveScore(
            d.itemId,
            outcome ?? {},
            attempt.endReason,
          );
          attempt.objectiveEvidence = {
            correctnessScore: outcome?.correctnessScore ?? null,
            selectedId: run.selectedId ?? null,
            placements: placementIds() as [string, string][],
            hintUsed: !!(outcome?.hintUsed || outcome?.hintsUsed),
            submitted: !this.overrideReason && !outcome?.timedOut,
          };
          emitAssessmentEvent(
            session,
            attempt.endReason === "timeout"
              ? "task_time_limit_reached"
              : attempt.endReason === "completed"
                ? "task_completed"
                : "task_abandoned",
            {
              ...context,
              props: {
                rubricId: config.performanceRubricId,
                score: attempt.taskScore,
                reason: attempt.endReason,
              },
            },
          );
          emitAssessmentEvent(session, "task_feedback_observed", {
            ...context,
            props: { feedbackKind: "neutral_task_end" },
          });
        }
        if (
          name !== "tick" ||
          run.finished ||
          Math.floor(previousTime / 1000) !== Math.floor(run.elapsedMs / 1000)
        ) {
          saveSession(session);
          savedSecond = Math.floor(run.elapsedMs / 1000);
        }
        return result;
      };
    }
  }
  active(active: boolean) {
    if (
      this.phase() !== "testing" ||
      !this.attemptId ||
      this.paused === !active
    )
      return;
    this.paused = !active;
    const s = currentSession();
    const attempt = s.attempts.find((a) => a.attemptId === this.attemptId);
    const run = this.getRun() as Run | null;
    if (attempt && run) attempt.activeDurationMs = run.elapsedMs;
    emitAssessmentEvent(s, active ? "task_resumed" : "task_paused", {
      attemptId: this.attemptId,
      spaceId: this.definition()!.itemId,
      source: "game-loop",
      elapsedMs: run?.elapsedMs,
      props: { reason: document.hidden ? "background" : "game_pause" },
    });
    saveSession(s);
  }
  abandon() {
    const run = this.getRun() as Run | null;
    if (run && !run.finished && this.attemptId) {
      this.overrideReason = "abandoned";
      run.finish(true);
    }
  }
  feedback() {
    const d = this.definition();
    if (!d) return;
    const s = currentSession();
    if (
      !s.events.some(
        (e) =>
          e.name === "interest_rating_displayed" &&
          e.attemptId === this.attemptId,
      )
    ) {
      emitAssessmentEvent(s, "interest_rating_displayed", {
        attemptId: this.attemptId,
        spaceId: d.itemId,
        source: "feedback-ui",
      });
      saveSession(s);
    }
    this.root.innerHTML = `<span class="career-tag tag">${d.itemId} / 职业体验反馈</span><h2 id="room-title">职业体验反馈</h2><p id="room-subtitle">如果这类活动是你未来工作的一部分，你有多愿意继续从事？</p><p>请根据刚才的体验选择，不必考虑薪资、学历或他人的期待。</p><div class="interest-scale">${labels.map((label, i) => `<button data-interest="${i + 1}" aria-pressed="${this.selected === i + 1}" style="${this.selected === i + 1 ? "border-color:var(--career-accent);background:#263534" : ""}"><b>${i + 1}</b><span>${label}</span></button>`).join("")}</div><div class="career-actions"><button class="primary" data-rating-confirm ${this.selected === null ? "disabled" : ""}>提交评价</button><button data-rating-skip>跳过</button></div>`;
  }
}
