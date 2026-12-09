import { spaces, TYPES, rules, type RIASEC } from "./config";
export type EndReason = "completed" | "timeout" | "abandoned" | "interrupted";
export type Event = {
  schemaVersion: 1;
  eventId: string;
  sessionId: string;
  name: string;
  timestamp: string;
  source: string;
  attemptId?: string;
  spaceId?: string;
  careerType?: RIASEC;
  elapsedMs?: number;
  props?: Record<string, string | number | boolean | null>;
};
export type Attempt = {
  attemptId: string;
  sessionId: string;
  spaceId: string;
  careerType: RIASEC;
  startedAt: string;
  endedAt?: string;
  activeDurationMs: number;
  endReason?: EndReason;
  taskScore: 0 | 1 | 2 | 3 | null;
  taskScoreRubricId?: string;
  hintCount: number;
  objectiveEvidence?: {
    correctnessScore: number | null;
    selectedId: string | null;
    placements: [string, string][];
    hintUsed: boolean;
    submitted: boolean;
  };
};
export type Rating = {
  sessionId: string;
  spaceId: string;
  careerType: RIASEC;
  value: 1 | 2 | 3 | 4 | 5 | null;
  skipped: boolean;
  submittedAt: string;
  attemptId?: string;
};
export type Session = {
  schemaVersion: 1;
  sessionId: string;
  startedAt: string;
  lastUpdatedAt: string;
  finishedAt?: string;
  currentLevel?: RIASEC;
  attempts: Attempt[];
  ratings: Rating[];
  events: Event[];
  resultCacheVersion: 1;
  truncatedEventCount?: number;
};
export const EVENT_NAMES = [
  "assessment_session_started",
  "career_zone_entered",
  "portal_options_exposed",
  "career_space_selected",
  "career_space_entered",
  "task_instructions_displayed",
  "task_started",
  "task_paused",
  "task_resumed",
  "task_action",
  "hint_used",
  "task_feedback_observed",
  "strategy_changed",
  "optional_opportunity_exposed",
  "optional_node_activated",
  "task_completed",
  "task_time_limit_reached",
  "task_abandoned",
  "interest_rating_displayed",
  "interest_rating_submitted",
  "interest_rating_skipped",
  "career_space_revisited",
  "assessment_results_viewed",
  "assessment_session_finished",
] as const;
export const id = () => crypto.randomUUID();
export const stamp = () => new Date().toISOString();
export function newSession(sessionId: string = id()): Session {
  const time = stamp();
  return {
    schemaVersion: 1,
    sessionId,
    startedAt: time,
    lastUpdatedAt: time,
    attempts: [],
    ratings: [],
    events: [],
    resultCacheVersion: 1,
  };
}
export function emitAssessmentEvent(
  s: Session,
  name: string,
  context: Partial<Event> = {},
) {
  if (!(EVENT_NAMES as readonly string[]).includes(name))
    throw new Error("Invalid event name");
  if (
    context.spaceId &&
    !spaces.some(
      (x) =>
        x.spaceId === context.spaceId &&
        (!context.careerType || x.careerType === context.careerType),
    )
  )
    throw new Error("Invalid event space");
  if (context.careerType && !TYPES.includes(context.careerType))
    throw new Error("Invalid type");
  if (
    context.elapsedMs !== undefined &&
    (!Number.isFinite(context.elapsedMs) || context.elapsedMs < 0)
  )
    throw new Error("Invalid time");
  if (
    context.props &&
    Object.values(context.props).some(
      (v) =>
        (v !== null && !["string", "number", "boolean"].includes(typeof v)) ||
        (typeof v === "number" && !Number.isFinite(v)),
    )
  )
    throw new Error("Invalid event props");
  const event: Event = {
    ...context,
    schemaVersion: 1,
    eventId: context.eventId ?? id(),
    sessionId: s.sessionId,
    name,
    timestamp: stamp(),
    source: context.source ?? "assessment",
  };
  if (!s.events.some((e) => e.eventId === event.eventId)) s.events.push(event);
  if (s.events.length > rules.maximumEvents) {
    const index = s.events.findIndex((e) => e.name === "task_action");
    s.events.splice(index < 0 ? 0 : index, 1);
    s.truncatedEventCount = (s.truncatedEventCount ?? 0) + 1;
  }
  s.lastUpdatedAt = stamp();
  return event;
}
export function submitRating(
  s: Session,
  spaceId: string,
  value: number | null,
  attemptId?: string,
) {
  const config = spaces.find((x) => x.spaceId === spaceId);
  if (
    !config ||
    (value !== null && (!Number.isInteger(value) || value < 1 || value > 5))
  )
    throw new Error("Invalid rating");
  if (
    attemptId &&
    s.events.some(
      (e) =>
        e.attemptId === attemptId &&
        ["interest_rating_submitted", "interest_rating_skipped"].includes(
          e.name,
        ),
    )
  )
    return;
  const rating: Rating = {
    sessionId: s.sessionId,
    spaceId,
    careerType: config.careerType,
    value: value as Rating["value"],
    skipped: value === null,
    submittedAt: stamp(),
    attemptId,
  };
  // A skip preserves a previous explicit rating; a never-rated space stays null.
  if (
    value !== null ||
    !s.ratings.some((r) => r.spaceId === spaceId && r.value !== null)
  )
    s.ratings = [...s.ratings.filter((r) => r.spaceId !== spaceId), rating];
  emitAssessmentEvent(
    s,
    value === null ? "interest_rating_skipped" : "interest_rating_submitted",
    {
      spaceId,
      careerType: config.careerType,
      attemptId,
      props: { rating: value },
    },
  );
}
export function summarize(s: Session) {
  const scales = TYPES.map((type) => {
    const configured = spaces.filter((x) => x.careerType === type);
    const latest = new Map<string, Rating>();
    for (const r of s.ratings)
      if (
        r.careerType === type &&
        r.value !== null &&
        Number.isInteger(r.value) &&
        r.value >= 1 &&
        r.value <= 5 &&
        configured.some((c) => c.spaceId === r.spaceId) &&
        // A submitted opinion remains in the raw record, but a space with no
        // core-task interaction cannot contribute to the played-interest map.
        (!r.attemptId || s.events.some((e) =>
          e.attemptId === r.attemptId && e.name === "task_action" && e.source.startsWith("task."),
        )) &&
        (!latest.has(r.spaceId) ||
          r.submittedAt >= latest.get(r.spaceId)!.submittedAt)
      )
        latest.set(r.spaceId, r);
    const rated = [...latest.values()];
    const mean = rated.length
      ? rated.reduce((n, r) => n + r.value!, 0) / rated.length
      : null;
    const attempts = new Map<string, Attempt>();
    for (const a of s.attempts)
      if (
        a.careerType === type &&
        a.endReason &&
        a.endReason !== "interrupted" &&
        [0, 1, 2].includes(a.taskScore as number) &&
        configured.some(
          (c) => c.spaceId === a.spaceId && !!c.performanceRubricId,
        )
      )
        attempts.set(a.spaceId, a);
    const scored = [...attempts.values()].filter((a) => a.taskScore !== null);
    return {
      type,
      n: rated.length,
      mean,
      index: mean === null ? null : ((mean - 1) / 4) * 100,
      rated,
      missing: configured.filter((x) => !latest.has(x.spaceId)),
      m: scored.length,
      performance: {
        independent: scored.filter((a) => a.taskScore === 2).length,
        assisted: scored.filter((a) => a.taskScore === 1).length,
        unfinished: scored.filter((a) => a.taskScore === 0).length,
        evaluated: scored.length,
        attemptIds: scored.map((a) => a.attemptId),
      },
    };
  });
  const candidates = scales
    .filter((x) => x.n >= rules.minimumSpaces)
    .sort((a, b) => b.mean! - a.mean!);
  const groups: RIASEC[][] = [];
  if (candidates.length >= rules.minimumTypes) {
    let anchor = 0;
    for (const c of candidates) {
      if (!groups.length || anchor - c.mean! > rules.tieThreshold) {
        groups.push([c.type]);
        anchor = c.mean!;
      } else groups.at(-1)!.push(c.type);
    }
  }
  const exposed = new Set(
    s.events
      .filter((e) => e.name === "optional_opportunity_exposed")
      .map((e) => e.props?.opportunityId),
  );
  const activated = new Set(
    s.events
      .filter(
        (e) =>
          e.name === "optional_node_activated" &&
          exposed.has(e.props?.opportunityId),
      )
      .map((e) => e.props?.opportunityId),
  );
  return {
    scales,
    experiencedSpaceCount: new Set(s.attempts.filter((a) =>
      a.sessionId === s.sessionId && !!a.startedAt &&
      spaces.some((c) => c.spaceId === a.spaceId && c.careerType === a.careerType),
    ).map((a) => a.spaceId)).size,
    effectiveInterestCount: scales.reduce((sum, c) => sum + c.n, 0),
    totalSpaceCount: spaces.length,
    groups,
    lowOverall:
      candidates.length >= 3 &&
      candidates.slice(0, 3).every((c) => c.mean! < 3),
    optionalExplorationRate: exposed.size
      ? activated.size / exposed.size
      : null,
    activeTaskTimeMs: s.attempts.reduce(
      (sum, a) => sum + a.activeDurationMs,
      0,
    ),
    meaningfulActionCount: s.events.filter(
      (e) => e.name === "task_action" && e.attemptId,
    ).length,
    sceneMechanismActionCount: s.events.filter(
      (e) => e.name === "task_action" && e.source === "scene-mechanism",
    ).length,
    strategyChangeCount: s.events.some((e) => e.name === "strategy_changed")
      ? s.events.filter((e) => e.name === "strategy_changed").length
      : null,
    voluntaryRevisitCount: s.events.filter(
      (e) => e.name === "career_space_revisited",
    ).length,
    behaviorLogComplete: !s.truncatedEventCount,
  };
}
export function generateBehaviorNarrative(s: Session) {
  const summary = summarize(s);
  const stories: {
    ruleId: string;
    title: string;
    text: string;
    evidenceEventIds: string[];
    evidenceAttemptIds: string[];
    sourceMetricIds: string[];
  }[] = [];
  const activations = s.events.filter(
    (e) =>
      e.name === "optional_node_activated" &&
      e.source === "career-panel" &&
      e.spaceId &&
      s.events.some(
        (p) =>
          p.name === "optional_opportunity_exposed" &&
          p.props?.opportunityId === e.props?.opportunityId &&
          p.timestamp <= e.timestamp,
      ),
  );
  if (activations.length)
    stories.push({
      ruleId: "optional-entry-v1",
      title: `你先选了「${spaces.find((c) => c.spaceId === activations[0].spaceId)!.displayName}」`,
      text: `几个入口都在眼前时，你自己选了这个空间。这说明本次你愿意先接触${spaces.find((c) => c.spaceId === activations[0].spaceId)!.careerType === "R" ? "动手操作" : spaces.find((c) => c.spaceId === activations[0].spaceId)!.careerType === "I" ? "观察与推理" : spaces.find((c) => c.spaceId === activations[0].spaceId)!.careerType === "C" ? "整理与核对" : spaces.find((c) => c.spaceId === activations[0].spaceId)!.careerType === "A" ? "创作与表达" : spaces.find((c) => c.spaceId === activations[0].spaceId)!.careerType === "S" ? "帮助与协作" : "决策与推动"}类活动。是否想长期做这类事，还要看你给出的兴趣评价。`,
      evidenceEventIds: [
        ...new Set(
          activations.flatMap((e) => [
            e.eventId,
            ...s.events
              .filter(
                (p) =>
                  p.name === "optional_opportunity_exposed" &&
                  p.props?.opportunityId === e.props?.opportunityId &&
                  p.timestamp <= e.timestamp,
              )
              .map((p) => p.eventId),
          ]),
        ),
      ],
      evidenceAttemptIds: [],
      sourceMetricIds: [],
    });
  const revisits = s.events.filter(
    (e) =>
      e.name === "career_space_revisited" &&
      e.props?.origin === "voluntary_portal" &&
      e.spaceId &&
      s.attempts.some(
        (a) =>
          a.spaceId === e.spaceId &&
          a.endReason &&
          a.endedAt &&
          a.endedAt <= e.timestamp,
      ),
  );
  if (revisits.length)
    stories.push({
      ruleId: "voluntary-revisit-v1",
      title: `这个空间，让你又回来了一次`,
      text: `完成一次后，你又主动走进「${spaces.find((c) => c.spaceId === revisits[0].spaceId)!.displayName}」。在这次旅程里，你愿意再接触这类活动；回访的原因，只有你自己最清楚。`,
      evidenceEventIds: revisits.map((e) => e.eventId),
      evidenceAttemptIds: [],
      sourceMetricIds: [],
    });
  const completed = s.attempts.filter(
    (a) =>
      a.endReason === "completed" &&
      [1, 2].includes(a.taskScore as number) &&
      a.objectiveEvidence?.submitted &&
      a.objectiveEvidence.correctnessScore === 100 &&
      spaces.some((c) => c.spaceId === a.spaceId && c.performanceRubricId),
  );
  if (completed.length) {
    const assisted = completed.filter((a) => a.taskScore === 1);
    stories.push({
      ruleId: "verified-completion-v1",
      title: `「${spaces.find((c) => c.spaceId === (assisted[0] ?? completed[0]).spaceId)!.displayName}」这一关，你做到了`,
      text: assisted.length
        ? `你借助一次游戏提示，完成了「${spaces.find((c) => c.spaceId === assisted[0].spaceId)!.displayName}」的目标。你找到了继续推进任务的办法；做成了和想不想再做，是两条不同的线索。`
        : `你没有使用提示，就完成了「${spaces.find((c) => c.spaceId === completed[0].spaceId)!.displayName}」的目标。这次活动你能顺利上手；它是不是你愿意反复做的事，还要听你的兴趣评价。`,
      evidenceEventIds: s.events
        .filter(
          (e) =>
            e.name === "task_completed" &&
            completed.some((a) => a.attemptId === e.attemptId),
        )
        .map((e) => e.eventId),
      evidenceAttemptIds: (assisted.length ? assisted : completed).map(
        (a) => a.attemptId,
      ),
      sourceMetricIds: [],
    });
  }
  {
    const high = summary.scales.flatMap((c) =>
      c.rated.filter((r) => r.value! >= rules.highInterest),
    );
    if (high.length)
      stories.push({
        ruleId: "explicit-interest-v1",
        title: "这些活动，你愿意再来一次",
        text: `你给${high
          .map((r) => spaces.find((c) => c.spaceId === r.spaceId)!.displayName)
          .slice(0, 3)
          .join(
            "、",
          )}打了 4 分或 5 分。相比一次任务完成与否，这更直接地表达了你想不想继续接触这类活动。`,
        evidenceEventIds: s.events
          .filter(
            (e) =>
              e.name === "interest_rating_submitted" &&
              high.some(
                (r) =>
                  r.spaceId === e.spaceId &&
                  r.attemptId === e.attemptId &&
                  r.value === e.props?.rating,
              ),
          )
          .map((e) => e.eventId),
        evidenceAttemptIds: [],
        sourceMetricIds: high.map((r) => `${r.spaceId}.latestInterestRating`),
      });
  }
  {
    const skipped = s.events.filter((e) => e.name === "interest_rating_skipped" && e.spaceId && !summary.scales.some((c) => c.rated.some((r) => r.spaceId === e.spaceId)));
    if (skipped.length) {
      const first = skipped[0];
      const space = spaces.find((c) => c.spaceId === first.spaceId)!;
      stories.push({
        ruleId: "skipped-feedback-v1",
        title: `「${space.displayName}」还留着一个问号`,
        text: `你体验后跳过了「${space.displayName}」的继续从事意愿评价。因此这项活动不进入兴趣均分；如果以后想补全这块地图，可以回到这个空间再评价。`,
        evidenceEventIds: skipped.map((e) => e.eventId),
        evidenceAttemptIds: [],
        sourceMetricIds: [`${space.spaceId}.latestInterestRating`],
      });
    }
  }
  // Add concrete moments after the overview. A space appears once here so the
  // report remains varied even when the player revisits or retries many times.
  const covered = new Set<string>();
  const coveredTypes = new Set<string>();
  let specificInterestCount = 0;
  for (const c of summary.scales) {
    for (const r of c.rated) {
      if (stories.length >= 10 || specificInterestCount >= 4 || covered.has(r.spaceId) || coveredTypes.has(c.type)) continue;
      if (r.value! < 4 && r.value! > 2) continue;
      const place = spaces.find((x) => x.spaceId === r.spaceId)!;
      const positive = r.value! >= 4;
      stories.push({
        ruleId: positive ? "specific-interest-v1" : "specific-low-interest-v1",
        title: positive ? `「${place.displayName}」让你想继续看看` : `「${place.displayName}」这次没有吸引你`,
        text: positive
          ? `你给这项活动 ${r.value} 分，表达了继续接触的意愿。可以回想一下：是任务内容、操作过程，还是画面里的职业场景吸引了你？`
          : `你给这项活动 ${r.value} 分，说明这次体验后，你不太想继续做同类活动。具体是哪一步不合心意，值得由你自己来判断。`,
        evidenceEventIds: s.events.filter((e) => e.name === "interest_rating_submitted" && e.spaceId === r.spaceId && e.attemptId === r.attemptId && e.props?.rating === r.value).map((e) => e.eventId),
        evidenceAttemptIds: [],
        sourceMetricIds: [`${r.spaceId}.latestInterestRating`],
      });
      covered.add(r.spaceId);
      coveredTypes.add(c.type);
      specificInterestCount++;
    }
  }
  let specificCompletionCount = 0;
  for (const a of completed) {
    if (stories.length >= 10 || specificCompletionCount >= 2) break;
    if (covered.has(a.spaceId) || a.attemptId === (completed.find((x) => x.taskScore === 1) ?? completed[0]).attemptId) continue;
    const place = spaces.find((x) => x.spaceId === a.spaceId)!;
    stories.push({
      ruleId: "specific-completion-v1",
      title: `你完成了「${place.displayName}」的挑战`,
      text: a.taskScore === 1 ? "你使用游戏提示后完成了目标。回想一下，提示帮你看到了哪条之前没注意到的线索？" : "你没有使用提示就完成了目标。完成过程里，哪一步让你最有参与感？",
      evidenceEventIds: [],
      evidenceAttemptIds: [a.attemptId],
      sourceMetricIds: [],
    });
    covered.add(a.spaceId);
    specificCompletionCount++;
  }
  return stories.slice(0, 10);
}

export function explorationRecommendations(s: Session) {
  const summary = summarize(s);
  const experienced = (id: string) =>
    s.attempts.some((a) => a.spaceId === id) ||
    s.ratings.some((r) => r.spaceId === id) ||
    s.events.some((e) => e.name === "career_space_entered" && e.spaceId === id);
  const suggestions: {
    spaceId: string;
    text: string;
    reason: string;
    sourceMetricIds: string[];
  }[] = [];
  for (const c of [...summary.scales].sort(
    (a, b) => (b.mean ?? 0) - (a.mean ?? 0),
  )) {
    const interested = c.rated.some((r) => r.value! >= rules.highInterest);
    const next = spaces.find(
      (x) => x.careerType === c.type && !experienced(x.spaceId),
    );
    if (interested && next)
      suggestions.push({
        spaceId: next.spaceId,
        text: `试试${next.displayName}`,
        reason: "你对同类中的活动表达过兴趣，这个空间还未体验。",
        sourceMetricIds: c.rated
          .filter((r) => r.value! >= rules.highInterest)
          .map((r) => `${r.spaceId}.latestInterestRating`),
      });
  }
  for (const c of summary.scales.filter((c) => c.n < rules.minimumSpaces)) {
    const next = spaces.find(
      (x) => x.careerType === c.type && !experienced(x.spaceId),
    );
    if (next && !suggestions.some((x) => x.spaceId === next.spaceId))
      suggestions.push({
        spaceId: next.spaceId,
        text: `也可以尝试${next.displayName}`,
        reason: "这类活动的评价证据还不充分。未体验不等于低兴趣。",
        sourceMetricIds: [`${c.type}.n`],
      });
  }
  if (!suggestions.length)
    for (const c of summary.scales)
      for (const r of c.rated.filter((r) => r.value! >= rules.highInterest))
        suggestions.push({
          spaceId: r.spaceId,
          text: `回到${spaces.find((x) => x.spaceId === r.spaceId)!.displayName}`,
          reason: "你曾明确表示愿意继续这类活动，可以自由回访。",
          sourceMetricIds: [`${r.spaceId}.latestInterestRating`],
        });
  return suggestions.slice(0, 3);
}
export function objectiveScore(
  spaceId: string,
  result: {
    correctnessScore?: number;
    qualityScore?: number;
    hintUsed?: boolean;
    hintsUsed?: number;
  },
  reason: EndReason,
): 0 | 1 | 2 | 3 | null {
  if (!spaces.find((s) => s.spaceId === spaceId)?.performanceRubricId)
    return null;
  if (reason === "interrupted") return null;
  if (reason !== "completed") return 0;
  if (result.correctnessScore !== 100) return 0;
  if (result.hintUsed || result.hintsUsed) return 1;
  // Legacy authored "quality" duplicates correctness: no independent high-quality rubric exists yet.
  // Do not fabricate a 3-point tier from it, speed, or click counts.
  return 2;
}
