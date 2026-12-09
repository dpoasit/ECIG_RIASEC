import { dimensions, instrument, questions, type Dimension } from "./data";
export type ActivityTrace = string[];
export type Answer = {
  value: number;
  activity: "experienced" | "read";
  activeMs: number;
  changes: number;
  answeredAt: string;
  trace?: ActivityTrace;
};
export type Session = {
  version: 1;
  instrumentId: string;
  startedAt: string;
  answers: Record<string, Answer>;
};
export const storageKey = "seeking-light.session.v1";
export const newSession = (): Session => ({
  version: 1,
  instrumentId: instrument.id,
  startedAt: new Date().toISOString(),
  answers: {},
});
export function parseSession(raw: string | null): Session | null {
  if (!raw) return null;
  try {
    const s = JSON.parse(raw);
    if (
      s.version !== 1 ||
      s.instrumentId !== instrument.id ||
      !Number.isFinite(Date.parse(s.startedAt)) ||
      !s.answers ||
      typeof s.answers !== "object" ||
      Array.isArray(s.answers)
    )
      return null;
    for (const [id, a] of Object.entries(s.answers) as [string, Answer][]) {
      if (
        !questions.some((q) => String(q.id) === id) ||
        !a ||
        !Number.isInteger(a.value) ||
        a.value < 0 ||
        a.value > 4 ||
        !["experienced", "read"].includes(a.activity) ||
        !Number.isFinite(a.activeMs) ||
        a.activeMs < 0 ||
        !Number.isInteger(a.changes) ||
        a.changes < 0 ||
        !Number.isFinite(Date.parse(a.answeredAt)) ||
        (a.trace !== undefined &&
          (!Array.isArray(a.trace) ||
            a.trace.length > 30 ||
            a.trace.some((t) => typeof t !== "string" || t.length > 2000)))
      )
        return null;
    }
    return s as Session;
  } catch {
    return null;
  }
}
export function answerQuestion(
  session: Session,
  id: number,
  value: number,
  activity: Answer["activity"],
  activeMs: number,
): Session {
  if (
    !questions.some((q) => q.id === id) ||
    !Number.isInteger(value) ||
    value < 0 ||
    value > 4 ||
    !Number.isFinite(activeMs) ||
    activeMs < 0
  )
    throw new Error("Invalid response");
  const previous = session.answers[id];
  return {
    ...session,
    answers: {
      ...session.answers,
      [id]: {
        value,
        activity,
        activeMs: (previous?.activeMs ?? 0) + activeMs,
        changes:
          (previous?.changes ?? 0) +
          (previous && previous.value !== value ? 1 : 0),
        answeredAt: new Date().toISOString(),
      },
    },
  };
}
export function score(session: Session) {
  const scales = dimensions.map((d) => {
    const items = questions.filter((q) => q.dimension === d);
    const values = items.map((q) => session.answers[q.id]).filter(Boolean);
    return {
      dimension: d,
      count: values.length,
      total: values.reduce((s, a) => s + a.value, 0),
      distribution: [0, 1, 2, 3, 4].map(
        (v) => values.filter((a) => a.value === v).length,
      ),
      activeMs: values.reduce((s, a) => s + a.activeMs, 0),
    };
  });
  const complete = scales.every((s) => s.count === 5);
  const groups: { score: number; dimensions: Dimension[] }[] = [];
  if (complete)
    for (const scale of [...scales].sort((a, b) => b.total - a.total)) {
      const g = groups.find((g) => g.score === scale.total);
      if (g) g.dimensions.push(scale.dimension);
      else groups.push({ score: scale.total, dimensions: [scale.dimension] });
    }
  return {
    scales,
    complete,
    groups,
    answered: scales.reduce((s, d) => s + d.count, 0),
  };
}
