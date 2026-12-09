import { describe, it, expect } from "vitest";
import { newSession, answerQuestion, score, parseSession } from "./assessment";
import { questions, dimensions } from "./data";
describe("Mini-IP scoring contract", () => {
  it("preserves the 30-item interleaved suggested order", () => {
    expect(questions).toHaveLength(30);
    expect(questions.map((q) => q.dimension).join("")).toBe(
      dimensions.join("").repeat(5),
    );
    expect(new Set(questions.map((q) => q.id)).size).toBe(30);
  });
  it("scores extremes and preserves all ties", () => {
    let a = newSession(),
      b = newSession();
    for (const q of questions) {
      a = answerQuestion(a, q.id, 4, "experienced", 98765);
      b = answerQuestion(b, q.id, 0, "read", 1);
    }
    expect(score(a).scales.map((s) => s.total)).toEqual([
      20, 20, 20, 20, 20, 20,
    ]);
    expect(score(b).scales.map((s) => s.total)).toEqual([0, 0, 0, 0, 0, 0]);
    expect(score(a).groups[0].dimensions).toHaveLength(6);
    expect(score(a).complete).toBe(true);
  });
  it("does not let telemetry affect interest scores", () => {
    let a = newSession(),
      b = newSession();
    for (const q of questions) {
      a = answerQuestion(a, q.id, 3, "experienced", 98765);
      b = answerQuestion(b, q.id, 3, "read", 1);
    }
    expect(score(a).scales.map((s) => s.total)).toEqual(
      score(b).scales.map((s) => s.total),
    );
  });
  it("replaces answers without duplicate scoring", () => {
    let s = answerQuestion(newSession(), 1, 4, "experienced", 20);
    s = answerQuestion(s, 1, 1, "read", 5);
    expect(score(s).scales[0].total).toBe(1);
    expect(score(s).answered).toBe(1);
    expect(s.answers[1].changes).toBe(1);
    expect(s.answers[1].activeMs).toBe(25);
  });
  it("does not rank an incomplete assessment", () => {
    const s = answerQuestion(newSession(), 1, 4, "read", 0);
    expect(score(s).complete).toBe(false);
    expect(score(s).groups).toEqual([]);
  });
  it("matches a hand calculated profile", () => {
    let s = newSession();
    const values = [4, 3, 2, 1, 0, 3];
    for (const q of questions)
      s = answerQuestion(s, q.id, values[(q.id - 1) % 6], "read", 10);
    expect(score(s).scales.map((x) => x.total)).toEqual([20, 15, 10, 5, 0, 15]);
    expect(score(s).groups[1].dimensions).toEqual(["I", "C"]);
  });
  it("rejects invalid responses", () => {
    for (const n of [-1, 5, 2.5, NaN])
      expect(() => answerQuestion(newSession(), 1, n, "read", 0)).toThrow();
    expect(() => answerQuestion(newSession(), 31, 2, "read", 0)).toThrow();
  });
  it("validates stored progress", () => {
    const s = answerQuestion(newSession(), 2, 3, "experienced", 1234);
    expect(parseSession(JSON.stringify(s))).toEqual(s);
    expect(parseSession("{")).toBeNull();
    expect(
      parseSession(JSON.stringify({ ...s, instrumentId: "old" })),
    ).toBeNull();
    expect(
      parseSession(JSON.stringify({ ...s, answers: { 31: s.answers[2] } })),
    ).toBeNull();
    expect(
      parseSession(
        JSON.stringify({
          ...s,
          answers: { 2: { ...s.answers[2], value: "3" } },
        }),
      ),
    ).toBeNull();
  });
});
