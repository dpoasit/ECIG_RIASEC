import { describe, expect, it } from "vitest";
import {
  CreativeTestRun,
  creativeTestByDoor,
  creativeTests,
  createAnonymousRecord,
} from "./career-tests";

describe("A 类职业空间创作测试", () => {
  it("为四个入口各提供一个单任务小游戏", () => {
    expect(creativeTests).toHaveLength(4);
    expect([...creativeTestByDoor.keys()]).toEqual([0, 1, 2, 3]);
    for (const test of creativeTests) {
      expect(test.choices).toHaveLength(3);
      expect(test.choices.filter((item) => item.correct)).toHaveLength(1);
    }
  });

  it("按 50/30/20 权重计算一次完成的作品", () => {
    const definition = creativeTests[3];
    const run = new CreativeTestRun(definition);
    run.tick(5_400);
    run.select(definition.choices.find((item) => item.correct)!.id);
    const result = run.finish(false)!;
    expect(result.correctnessScore).toBe(100);
    expect(result.qualityScore).toBe(100);
    expect(result.strategyScore).toBe(100);
    expect(result.rawScore).toBe(100);
    expect(result.elapsedMs).toBe(5_400);
  });

  it("把预览改选和提示记入策略指标", () => {
    const definition = creativeTests[1];
    const run = new CreativeTestRun(definition);
    run.select(definition.choices[1].id);
    run.select(definition.choices[0].id);
    run.previewAudio();
    run.previewAudio();
    run.useHint();
    const result = run.finish(false)!;
    expect(result.selectionChanges).toBe(1);
    expect(result.audioPreviews).toBe(2);
    expect(result.strategyScore).toBe(70);
    const record = createAnonymousRecord(definition, result, 5, "run-test");
    expect(record.levelId).toBe("A");
    expect(record.interestScore).toBe(5);
    expect(record.gameBehaviorMetrics.audioPreviews).toBe(2);
    expect(record.standardizedScore).toBeNull();
    expect(record).not.toHaveProperty("playerName");
    expect(record).not.toHaveProperty("email");
    expect(record).not.toHaveProperty("accountId");
  });

  it("到时后生成未确认结果", () => {
    const run = new CreativeTestRun(creativeTests[0]);
    run.tick(30_000);
    expect(run.result).toMatchObject({
      choiceId: null,
      correct: false,
      qualityScore: 0,
      timedOut: true,
    });
  });
});
