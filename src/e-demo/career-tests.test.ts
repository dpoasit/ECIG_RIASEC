import { describe, expect, it } from "vitest";
import {
  DecisionTestRun,
  createAnonymousRecord,
  decisionTests,
} from "./career-tests";

describe("E career decision tests", () => {
  it("defines one simple decision task for every E career space", () => {
    expect(decisionTests).toHaveLength(4);
    expect(decisionTests.map((item) => item.itemId)).toEqual([
      "E-01",
      "E-02",
      "E-03",
      "E-04",
    ]);
    for (const item of decisionTests) {
      expect(item.choices).toHaveLength(3);
      expect(item.choices.filter((choice) => choice.correct)).toHaveLength(1);
    }
  });

  it("uses the document scoring weights", () => {
    const run = new DecisionTestRun(decisionTests[0]);
    run.tick(4_200);
    run.select("balanced-plan");
    const result = run.finish();
    expect(result).toMatchObject({
      correctnessScore: 100,
      qualityScore: 100,
      strategyScore: 100,
      rawScore: 100,
      elapsedMs: 4200,
    });
  });

  it("records strategy changes and hint use separately", () => {
    const run = new DecisionTestRun(decisionTests[1]);
    run.select("premium-offer");
    run.select("fit-offer");
    run.useHint();
    const result = run.finish()!;
    expect(result.selectionChanges).toBe(1);
    expect(result.hintUsed).toBe(true);
    expect(result.strategyScore).toBe(70);
    expect(result.rawScore).toBe(94);
  });

  it("creates an anonymous record without identity fields", () => {
    const run = new DecisionTestRun(decisionTests[3]);
    run.select("backup-runbook");
    const record = createAnonymousRecord(
      decisionTests[3],
      run.finish()!,
      4,
      "run-test",
    );
    expect(record.levelId).toBe("E");
    expect(record.interestScore).toBe(4);
    expect(record.standardizedScore).toBeNull();
    expect(record).not.toHaveProperty("name");
    expect(record).not.toHaveProperty("email");
    expect(record.componentScores.weights).toEqual({
      correctness: 0.5,
      quality: 0.3,
      strategy: 0.2,
    });
  });
});
