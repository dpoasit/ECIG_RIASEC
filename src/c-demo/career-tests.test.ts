import { describe, expect, it } from "vitest";
import {
  RoutineTestRun,
  routineTestByDoor,
  routineTests,
  createAnonymousRecord,
} from "./career-tests";

describe("C 类职业空间常规测试", () => {
  it("为四个入口各提供一个单任务小游戏", () => {
    expect(routineTests.map((test) => test.itemId)).toEqual([
      "C-01",
      "C-02",
      "C-03",
      "C-04",
    ]);
    expect([...routineTestByDoor.keys()]).toEqual([0, 1, 2, 3]);
    expect(routineTests.map((test) => test.board)).toEqual([
      "ledger",
      "registry",
      "archive",
      "entry",
    ]);
    for (const test of routineTests) {
      expect(test.choices).toHaveLength(3);
      expect(test.choices.filter((item) => item.correct)).toHaveLength(1);
    }
  });

  it("按文档中的 50 30 20 权重计算一次准确处理", () => {
    const definition = routineTests[0];
    const run = new RoutineTestRun(definition);
    run.tick(5_200);
    run.select(definition.choices.find((item) => item.correct)!.id);
    const result = run.finish(false)!;
    expect(result.correctnessScore).toBe(100);
    expect(result.qualityScore).toBe(100);
    expect(result.strategyScore).toBe(100);
    expect(result.rawScore).toBe(100);
    expect(result.elapsedMs).toBe(5_200);
  });

  it("把改选和提示记入策略指标并生成匿名记录", () => {
    const definition = routineTests[2];
    const run = new RoutineTestRun(definition);
    run.select(definition.choices[1].id);
    run.select(definition.choices[0].id);
    run.useHint();
    const result = run.finish(false)!;
    expect(result.selectionChanges).toBe(1);
    expect(result.strategyScore).toBe(70);
    const record = createAnonymousRecord(definition, result, 4, "run-test");
    expect(record.levelId).toBe("C");
    expect(record.interestScore).toBe(4);
    expect(record.standardizedScore).toBeNull();
    expect(record.componentScores.weights).toEqual({
      correctness: 0.5,
      quality: 0.3,
      strategy: 0.2,
    });
    expect(record).not.toHaveProperty("playerName");
    expect(record).not.toHaveProperty("email");
    expect(record).not.toHaveProperty("accountId");
  });

  it("到时后生成未确认结果", () => {
    const run = new RoutineTestRun(routineTests[3]);
    run.tick(30_000);
    expect(run.result).toMatchObject({
      choiceId: null,
      correct: false,
      qualityScore: 0,
      timedOut: true,
    });
  });
});
