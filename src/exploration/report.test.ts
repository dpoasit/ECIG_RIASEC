import { describe, it, expect } from "vitest";
import {
  newSession,
  submitRating,
  summarize,
  generateBehaviorNarrative,
  explorationRecommendations,
  emitAssessmentEvent,
  type Attempt,
} from "./model";
import { serializeResults } from "./report";
import { reportHTML } from "./report-view";
import { spaces } from "./config";
function attempt(
  s: ReturnType<typeof newSession>,
  spaceId: string,
  score: Attempt["taskScore"],
  reason: Attempt["endReason"] = "completed",
  operated = true,
) {
  const a: Attempt = {
    attemptId: crypto.randomUUID(),
    sessionId: s.sessionId,
    spaceId,
    careerType: spaces.find((x) => x.spaceId === spaceId)!.careerType,
    startedAt: s.startedAt,
    endedAt: s.startedAt,
    activeDurationMs: 1000,
    hintCount: score === 1 ? 1 : 0,
    endReason: reason,
    taskScore: score,
    objectiveEvidence: {
      correctnessScore: score === 1 || score === 2 ? 100 : 0,
      selectedId: "test-fixture",
      placements: [],
      submitted: reason === "completed",
      hintUsed: score === 1,
    },
  };
  s.attempts.push(a);
  if (operated) emitAssessmentEvent(s, "task_action", {
    attemptId: a.attemptId,
    spaceId,
    careerType: a.careerType,
    source: "task.select",
  });
  return a;
}
describe("report V2 uses only reliable recorded evidence", () => {
  it("exports distinct experience and interest counts", () => {
    const s = newSession();
    attempt(s, "A-01", 2);
    attempt(s, "A-01", 0, "timeout");
    attempt(s, "A-02", null, "interrupted");
    submitRating(s, "A-01", 4);
    submitRating(s, "A-01", null);
    submitRating(s, "A-02", null);
    expect(summarize(s)).toMatchObject({experiencedSpaceCount: 2, effectiveInterestCount: 1, totalSpaceCount: 24});
    expect(JSON.parse(serializeResults(s)).result).toMatchObject({experiencedSpaceCount: 2, effectiveInterestCount: 1});
    expect(serializeResults(s, true)).toContain('experienced_space_count,effective_interest_count,total_space_count');
    expect(reportHTML(s)).toContain('实际体验：2 / 24 项');
    expect(reportHTML(s)).toContain('兴趣反馈有效：1 / 24 项');
    expect(summarize(newSession())).toMatchObject({experiencedSpaceCount: 0, effectiveInterestCount: 0});
  });
  it("keeps an unoperated rating in raw data without giving that space an interest score", () => {
    const s = newSession();
    const idle = attempt(s, "R-01", 0, "timeout", false);
    submitRating(s, "R-01", 3, idle.attemptId);
    expect(s.ratings[0].value).toBe(3);
    expect(summarize(s).scales.find((c) => c.type === "R")).toMatchObject({ n: 0, mean: null });
    expect(reportHTML(s)).toContain('data-type="R"');
    expect(reportHTML(s)).toContain("尚未评价");
    const played = attempt(s, "R-02", 0, "timeout");
    emitAssessmentEvent(s, "task_action", {attemptId: played.attemptId, spaceId: "R-02", careerType: "R", source: "task.place"});
    submitRating(s, "R-02", 4, played.attemptId);
    expect(summarize(s).scales.find((c) => c.type === "R")).toMatchObject({ n: 1, mean: 4 });
    expect(JSON.parse(serializeResults(s)).ratings).toHaveLength(2);
  });
  it("counts latest valid tasks, never interruptions or unconfigured tasks", () => {
    const s = newSession();
    attempt(s, "A-01", 2);
    attempt(s, "A-02", 1);
    attempt(s, "A-03", 0, "timeout");
    attempt(s, "A-04", null, "interrupted");
    attempt(s, "A-01", null, "interrupted");
    expect(
      summarize(s).scales.find((c) => c.type === "A")!.performance,
    ).toMatchObject({
      independent: 1,
      assisted: 1,
      unfinished: 1,
      evaluated: 3,
    });
    attempt(s, "A-02", 0, "abandoned");
    expect(
      summarize(s).scales.find((c) => c.type === "A")!.performance,
    ).toMatchObject({
      independent: 1,
      assisted: 0,
      unfinished: 2,
      evaluated: 3,
    });
    const absent = spaces.find((x) => x.spaceId === "A-01")!;
    const rubric = absent.performanceRubricId;
    absent.performanceRubricId = "";
    try {
      expect(
        summarize(s).scales.find((c) => c.type === "A")!.performance.evaluated,
      ).toBe(2);
    } finally {
      absent.performanceRubricId = rubric;
    }
  });
  it("one rating and skip do not force a combination or low-interest value", () => {
    const s = newSession();
    submitRating(s, "A-01", 5);
    submitRating(s, "A-02", null);
    expect(summarize(s).scales.find((c) => c.type === "A")).toMatchObject({
      mean: 5,
      n: 1,
    });
    expect(summarize(s).groups).toEqual([]);
    expect(reportHTML(s)).toContain("暂不生成兴趣组合");
    expect(reportHTML(s)).toContain("尚未评价");
    expect(reportHTML(s)).not.toContain("performanceIndex");
  });
  it("ties remain tied and mean calculations use latest different-space ratings", () => {
    const s = newSession();
    for (const t of ["A", "I", "E"])
      for (const i of [1, 2]) submitRating(s, `${t}-0${i}`, 4);
    expect(summarize(s).groups).toEqual([["I", "A", "E"]]);
    expect(reportHTML(s)).toContain("相近／并列");
    submitRating(s, "A-01", 5);
    expect(summarize(s).scales.find((c) => c.type === "A")).toMatchObject({
      mean: 4.5,
      n: 2,
    });
  });
  it("empty/null/time-only/strategy data never create a story", () => {
    const s = newSession();
    attempt(s, "A-01", null, "interrupted");
    emitAssessmentEvent(s, "task_action");
    emitAssessmentEvent(s, "strategy_changed");
    expect(generateBehaviorNarrative(s)).toEqual([]);
    expect(reportHTML(s, "story")).toContain("还没有足够的故事线索");
  });
  it("optional narrative requires an exposed free opportunity before activation", () => {
    const s = newSession();
    emitAssessmentEvent(s, "optional_node_activated", {
      spaceId: "A-01",
      source: "career-panel",
      props: { opportunityId: "A-01" },
    });
    expect(generateBehaviorNarrative(s)).toEqual([]);
    const exposed = emitAssessmentEvent(s, "optional_opportunity_exposed", {
      spaceId: "A-02",
      props: { opportunityId: "A-02" },
    });
    const activated = emitAssessmentEvent(s, "optional_node_activated", {
      spaceId: "A-02",
      source: "career-panel",
      props: { opportunityId: "A-02" },
    });
    const story = generateBehaviorNarrative(s)[0];
    expect(story.ruleId).toBe("optional-entry-v1");
    expect(story.evidenceEventIds).toEqual(
      expect.arrayContaining([exposed.eventId, activated.eventId]),
    );
  });
  it("completion and explicit interest create traceable stories, not inferred traits", () => {
    const s = newSession();
    const a = attempt(s, "A-01", 1);
    submitRating(s, "A-01", 5, a.attemptId);
    const stories = generateBehaviorNarrative(s);
    expect(stories.map((x) => x.ruleId)).toEqual(expect.arrayContaining([
      "verified-completion-v1",
      "explicit-interest-v1",
      "specific-interest-v1",
    ]));
    expect(stories[0].evidenceAttemptIds).toEqual([a.attemptId]);
    expect(
      stories.every(
        (n) =>
          n.evidenceEventIds.length +
            n.evidenceAttemptIds.length +
            n.sourceMetricIds.length >
          0,
      ),
    ).toBe(true);
    expect(JSON.stringify(stories)).not.toMatch(/积极调整|耐心|谨慎|分析能力/);
  });
  it("prioritizes interested unexperienced spaces; missing types are not low interest", () => {
    const s = newSession();
    attempt(s, "A-01", 2);
    submitRating(s, "A-01", 5);
    expect(explorationRecommendations(s)[0].spaceId).toBe("A-02");
    expect(
      explorationRecommendations(s).some((r) =>
        r.reason.includes("证据还不充分"),
      ),
    ).toBe(true);
  });
  it("JSON/CSV and report share means and counts, retaining all end reasons", () => {
    const s = newSession("test-session");
    submitRating(s, "A-01", 5);
    submitRating(s, "A-02", 4);
    attempt(s, "A-01", 2);
    attempt(s, "A-02", 1);
    attempt(s, "A-03", 0, "timeout");
    attempt(s, "A-04", null, "interrupted");
    const json = JSON.parse(serializeResults(s));
    const scale = json.result.scales.find((c: any) => c.type === "A");
    expect(scale).toMatchObject({
      mean: 4.5,
      n: 2,
      performance: { independent: 1, assisted: 1, unfinished: 1, evaluated: 3 },
    });
    expect(json.attempts.map((a: any) => a.endReason)).toEqual([
      "completed",
      "completed",
      "timeout",
      "interrupted",
    ]);
    expect(serializeResults(s, true)).toContain(
      '"test-session","A","2","4.50","1","1","1","3"',
    );
    expect(serializeResults(s, true)).not.toMatch(
      /performance_index|interest_index/,
    );
    expect(reportHTML(s)).toContain("4.50 分");
  });
  it("turns real ratings and skipped feedback into player-facing copy", () => {
    const s = newSession();
    const completed = attempt(s, "A-01", 2);
    submitRating(s, "A-01", 5, completed.attemptId);
    attempt(s, "A-02", 0, "timeout");
    submitRating(s, "A-02", null);
    expect(reportHTML(s)).toContain("艺术型，是本次较亮的一束光");
    expect(reportHTML(s)).toContain(`「${spaces.find((x) => x.spaceId === "A-01")!.displayName}」`);
    expect(reportHTML(s, "story")).toContain("你体验后跳过了");
    expect(generateBehaviorNarrative(s).every((n) => n.evidenceAttemptIds.length + n.evidenceEventIds.length + n.sourceMetricIds.length > 0)).toBe(true);
  });
  it("selects at most ten evidenced moments from a fuller journey", () => {
    const s = newSession();
    for (const space of spaces.slice(0, 15)) {
      const a = attempt(s, space.spaceId, 2);
      submitRating(s, space.spaceId, 5, a.attemptId);
    }
    const stories = generateBehaviorNarrative(s);
    expect(stories.length).toBeGreaterThan(3);
    expect(stories.length).toBeLessThanOrEqual(10);
    expect(stories.some((x) => x.ruleId === "specific-interest-v1")).toBe(true);
    expect(stories.every((x) => x.evidenceEventIds.length + x.evidenceAttemptIds.length + x.sourceMetricIds.length > 0)).toBe(true);
  });
});
