import { describe, expect, it } from "vitest";
import {
  DecisionTestRun,
  decisionTestByDoor,
  decisionTests,
  createAnonymousRecord,
} from "./career-tests";

describe("S 类职业空间决策测试", () => {
  it("为四个入口各提供一个单任务小游戏", () => {
    expect(decisionTests.map((test) => test.itemId)).toEqual([
      "S-01",
      "S-02",
      "S-03",
      "S-04",
    ]);
    expect([...decisionTestByDoor.keys()]).toEqual([0, 1, 2, 3]);
    expect(decisionTests.map((test) => test.board)).toEqual([
      "guidance",
      "support",
      "service",
      "community",
    ]);
    for (const test of decisionTests) {
      expect(test.choices).toHaveLength(3);
      expect(test.choices.filter((item) => item.correct)).toHaveLength(1);
    }
  });

  it("按文档中的 50 30 20 权重计算一次完成的方案", () => {
    const definition = decisionTests[2];
    const run = new DecisionTestRun(definition);
    run.tick(4_800);
    run.select(definition.choices.find((item) => item.correct)!.id);
    const result = run.finish(false)!;
    expect(result.correctnessScore).toBe(100);
    expect(result.qualityScore).toBe(100);
    expect(result.strategyScore).toBe(100);
    expect(result.rawScore).toBe(100);
    expect(result.elapsedMs).toBe(4_800);
  });

  it("把改选和提示记入策略指标，但与兴趣分分开保存", () => {
    const definition = decisionTests[1];
    const run = new DecisionTestRun(definition);
    run.select(definition.choices[1].id);
    run.select(definition.choices[0].id);
    run.useHint();
    const result = run.finish(false)!;
    expect(result.selectionChanges).toBe(1);
    expect(result.strategyScore).toBe(70);
    const record = createAnonymousRecord(definition, result, 4, "run-test");
    expect(record.levelId).toBe("S");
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
    const run = new DecisionTestRun(decisionTests[0]);
    run.tick(30_000);
    expect(run.result).toMatchObject({
      choiceId: null,
      correct: false,
      qualityScore: 0,
      timedOut: true,
    });
  });
});
