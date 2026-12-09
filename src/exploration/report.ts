import {
  summarize,
  generateBehaviorNarrative,
  explorationRecommendations,
  emitAssessmentEvent,
  stamp,
  type Session,
} from "./model";
import { currentSession, saveSession } from "./store";
export { reportHTML as resultHTML } from "./report-view";
export function viewResults() {
  const s = currentSession();
  const result = summarize(s);
  emitAssessmentEvent(s, "assessment_results_viewed", {
    source: "journey-report",
    props: {
      evaluatedSpaceCount: result.scales.reduce((n, c) => n + c.n, 0),
      evaluatedTypeCount: result.scales.filter((c) => c.n).length,
    },
  });
  saveSession(s);
  return s;
}
export function finishExploration(reason: string) {
  const s = currentSession();
  for (const a of s.attempts)
    if (!a.endReason) {
      a.endReason = "interrupted";
      a.endedAt = stamp();
      a.taskScore = null;
      emitAssessmentEvent(s, "task_abandoned", {
        attemptId: a.attemptId,
        spaceId: a.spaceId,
        source: "journey",
        props: { reason: "interrupted" },
      });
    }
  if (!s.finishedAt) {
    s.finishedAt = stamp();
    emitAssessmentEvent(s, "assessment_session_finished", {
      source: "journey",
      props: { reason },
    });
  }
  saveSession(s);
}

export function serializeResults(s: Session, csv = false) {
  const result = summarize(s);
  if (csv)
    return (
      "\uFEFFsession_id,type,effective_ratings,interest_mean,independent_completed,assisted_completed,unfinished,evaluated_tasks,experienced_space_count,effective_interest_count,total_space_count\r\n" +
      result.scales
        .map((c) =>
          [
            s.sessionId,
            c.type,
            c.n,
            c.mean === null ? "" : c.mean.toFixed(2),
            c.performance.independent,
            c.performance.assisted,
            c.performance.unfinished,
            c.performance.evaluated,
            result.experiencedSpaceCount,
            result.effectiveInterestCount,
            result.totalSpaceCount,
          ]
            .map((v) => '"' + String(v).replace(/"/g, '""') + '"')
            .join(","),
        )
        .join("\r\n")
    );
  return JSON.stringify(
    {
      ...s,
      reportVersion: 2,
      result,
      narratives: generateBehaviorNarrative(s),
      recommendations: explorationRecommendations(s),
    },
    null,
    2,
  );
}
export function exportResults(csv = false) {
  const s = currentSession();
  const url = URL.createObjectURL(
    new Blob([serializeResults(s, csv)], {
      type: csv ? "text/csv;charset=utf-8" : "application/json",
    }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = `exploration-${s.sessionId}.${csv ? "csv" : "json"}`;
  a.click();
  URL.revokeObjectURL(url);
}
