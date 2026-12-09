import { describe, expect, it } from "vitest";
import {
  AnalysisTestRun,
  analysisTestByDoor,
  analysisTests,
  createAnonymousRecord,
} from "./career-tests";

describe("I 类职业空间分析测试", () => {
  it("为四个入口各提供一个单任务小游戏", () => {
    expect(analysisTests).toHaveLength(4);
    expect([...analysisTestByDoor.keys()].sort()).toEqual([
      "analysis",
      "astronomy",
      "ecology",
      "research",
    ]);
    for (const test of analysisTests) {
      expect(test.choices).toHaveLength(3);
      expect(test.choices.filter((item) => item.correct)).toHaveLength(1);
      expect(test.evidence.length).toBeGreaterThanOrEqual(4);
    }
  });

  it("按 50/30/20 权重计算一次正确判断", () => {
    const definition = analysisTests[0];
    const run = new AnalysisTestRun(definition);
    run.tick(4_200);
    const correct = definition.choices.find((item) => item.correct)!;
    run.select(correct.id);
    const result = run.finish(false)!;
    expect(result.correctnessScore).toBe(100);
    expect(result.qualityScore).toBe(100);
    expect(result.strategyScore).toBe(100);
    expect(result.rawScore).toBe(100);
    expect(result.elapsedMs).toBe(4_200);
  });

  it("记录改选和提示，但不保存身份字段", () => {
    const definition = analysisTests[1];
    const run = new AnalysisTestRun(definition);
    run.select(definition.choices[1].id);
    run.select(definition.choices[0].id);
    run.useHint();
    const result = run.finish(false)!;
    const record = createAnonymousRecord(definition, result, 4, "run-test");
    expect(result.selectionChanges).toBe(1);
    expect(result.strategyScore).toBe(68);
    expect(record.levelId).toBe("I");
    expect(record.interestScore).toBe(4);
    expect(record.standardizedScore).toBeNull();
    expect(record).not.toHaveProperty("playerName");
    expect(record).not.toHaveProperty("email");
    expect(record).not.toHaveProperty("phone");
    expect(record).not.toHaveProperty("accountId");
  });

  it("到时后生成未作答结果", () => {
    const run = new AnalysisTestRun(analysisTests[2]);
    run.tick(30_000);
    expect(run.finished).toBe(true);
    expect(run.result).toMatchObject({
      optionId: null,
      correct: false,
      correctnessScore: 0,
      qualityScore: 0,
      timedOut: true,
    });
  });
});
