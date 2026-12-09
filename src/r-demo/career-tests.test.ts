import { describe, expect, it } from "vitest";
import {
  CareerTestRun,
  TEST_DURATION_MS,
  anonymousSessionId,
  careerTests,
  createAnonymousRecord,
  readAnonymousRecords,
  saveAnonymousRecord,
  scoreRun,
  type StepAnswer,
} from "./career-tests";

class MemoryStorage implements Storage {
  private values = new Map<string, string>();
  get length() {
    return this.values.size;
  }
  clear() {
    this.values.clear();
  }
  getItem(key: string) {
    return this.values.get(key) ?? null;
  }
  key(index: number) {
    return [...this.values.keys()][index] ?? null;
  }
  removeItem(key: string) {
    this.values.delete(key);
  }
  setItem(key: string, value: string) {
    this.values.set(key, value);
  }
}

describe("R career-space tests", () => {
  it("defines four unique operation games with one valid action per node", () => {
    expect(careerTests.map((test) => test.itemId)).toEqual([
      "R-01",
      "R-02",
      "R-03",
      "R-04",
    ]);
    expect(new Set(careerTests.map((test) => test.doorId)).size).toBe(4);
    expect(careerTests.map((test) => test.interaction)).toEqual([
      "drag",
      "drag",
      "drag",
      "drag",
    ]);
    for (const test of careerTests) {
      expect(test.steps).toHaveLength(3);
      for (const step of test.steps)
        expect(step.options.filter((option) => option.correct)).toHaveLength(1);
    }
  });

  it("allows provisional wrong placements, rearranging, and final scoring", () => {
    const run = new CareerTestRun(careerTests[0]);
    const first = careerTests[0].steps[0];
    const second = careerTests[0].steps[1];
    const third = careerTests[0].steps[2];
    const firstPiece = first.options.find((option) => option.correct)!;
    const secondPiece = second.options.find((option) => option.correct)!;
    const thirdPiece = third.options.find((option) => option.correct)!;

    expect(run.place(firstPiece.id, second.id).correct).toBe(false);
    expect(run.stepIndex).toBe(1);
    expect(run.isComplete(second.id)).toBe(true);
    expect(run.finished).toBe(false);
    expect(run.remove(second.id)).toBe(true);
    expect(run.isComplete(second.id)).toBe(false);

    run.place(firstPiece.id, first.id, 91);
    run.place(secondPiece.id, third.id, 88);
    run.place(thirdPiece.id, second.id, 86);
    expect(run.finished).toBe(false);
    const result = run.submit();
    expect(result?.completedSteps).toBe(3);
    expect(result?.answers.filter((answer) => answer.correct)).toHaveLength(1);
    expect(run.isComplete(first.id)).toBe(true);
    expect(run.answers[0].quality).toBe(91);
    expect(result?.selectionChanges).toBeGreaterThan(0);
  });

  it("applies the documented 50 30 20 weighting", () => {
    const answers: StepAnswer[] = [
      {
        stepId: "a",
        optionId: "1",
        correct: true,
        quality: 100,
        decisionMs: 2000,
        selectionChanges: 0,
        hintUsed: false,
      },
      {
        stepId: "b",
        optionId: "2",
        correct: false,
        quality: 55,
        decisionMs: 3000,
        selectionChanges: 1,
        hintUsed: true,
      },
      {
        stepId: "c",
        optionId: "3",
        correct: true,
        quality: 100,
        decisionMs: 2500,
        selectionChanges: 0,
        hintUsed: false,
      },
    ];
    const result = scoreRun(careerTests[0], answers, 7500, false, 5);
    expect(result.correctnessScore).toBe(66.67);
    expect(result.qualityScore).toBe(85);
    expect(result.strategyScore).toBe(71);
    expect(result.rawScore).toBe(73.03);
  });

  it("pauses until ticked and times out at exactly thirty seconds", () => {
    const run = new CareerTestRun(careerTests[0]);
    run.tick(10_000);
    expect(run.remainingMs).toBe(20_000);
    run.tick(TEST_DURATION_MS);
    expect(run.finished).toBe(true);
    expect(run.result?.timedOut).toBe(true);
    expect(run.result?.elapsedMs).toBe(TEST_DURATION_MS);
  });

  it("stores structured anonymous records and leaves standardization pending", () => {
    const storage = new MemoryStorage();
    const sessionStorage = new MemoryStorage();
    const result = scoreRun(careerTests[0], [], 30_000, true, 0);
    const record = createAnonymousRecord(
      careerTests[0],
      result,
      3,
      anonymousSessionId(sessionStorage),
    );
    saveAnonymousRecord(storage, record);
    expect(readAnonymousRecords(storage)).toEqual([record]);
    expect(record.standardizedScore).toBeNull();
    expect(record.standardization.status).toBe("pending_sample_calibration");
    expect(record.componentScores.weights).toEqual({
      correctness: 0.5,
      quality: 0.3,
      strategy: 0.2,
    });
    const forbiddenKeys = [
      "playerName",
      "email",
      "phone",
      "accountId",
      "userAgent",
      "ipAddress",
    ];
    for (const key of forbiddenKeys) expect(key in record).toBe(false);
  });
});
