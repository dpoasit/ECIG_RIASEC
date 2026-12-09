import { describe, it, expect } from "vitest";
import {
  newSession,
  submitRating,
  summarize,
  emitAssessmentEvent,
  objectiveScore,
  generateBehaviorNarrative,
} from "./model";
import { spaces, validateConfig, rules } from "./config";
import { readSession, saveSession, KEY } from "./store";
describe("真实活动偏好模型", () => {
  it("空探索与零机会均缺失", () => {
    const r = summarize(newSession());
    expect(
      r.scales.every((c) => c.mean === null && c.performance.evaluated === 0),
    ).toBe(true);
    expect(r.optionalExplorationRate).toBeNull();
    expect(r.groups).toEqual([]);
  });
  it("只评价音乐5分，不生成组合", () => {
    const s = newSession();
    submitRating(s, "A-01", 5);
    const r = summarize(s);
    expect(r.scales.find((c) => c.type === "A")).toMatchObject({
      mean: 5,
      n: 1,
      index: 100,
    });
    expect(r.groups).toEqual([]);
  });
  it("缺失项不进分母", () => {
    const s = newSession();
    [5, 4, 3].forEach((v, i) => submitRating(s, `A-0${i + 1}`, v));
    expect(summarize(s).scales.find((c) => c.type === "A")).toMatchObject({
      mean: 4,
      n: 3,
    });
  });
  it("跳过是null且没有默认中间分", () => {
    const s = newSession();
    submitRating(s, "A-01", null);
    expect(s.ratings[0].value).toBeNull();
    expect(summarize(s).scales.find((c) => c.type === "A")!.mean).toBeNull();
  });
  it("超时不影响兴趣，任务依据目标评分", () => {
    const s = newSession();
    submitRating(s, "A-01", 5);
    expect(objectiveScore("A-01", { correctnessScore: 0 }, "timeout")).toBe(0);
    expect(summarize(s).scales.find((c) => c.type === "A")!.mean).toBe(5);
  });
  it("复玩覆盖，历史保留，后来跳过保留最新有效评分", () => {
    const s = newSession();
    submitRating(s, "A-01", 2);
    submitRating(s, "A-01", 4);
    submitRating(s, "A-01", null);
    expect(summarize(s).scales.find((c) => c.type === "A")).toMatchObject({
      mean: 4,
      n: 1,
    });
    expect(s.events).toHaveLength(3);
  });
  it("事件id幂等与非法数据校验", () => {
    const s = newSession();
    emitAssessmentEvent(s, "task_action", { eventId: "one" });
    emitAssessmentEvent(s, "task_action", { eventId: "one" });
    expect(s.events).toHaveLength(1);
    expect(() => submitRating(s, "A-01", 6)).toThrow();
    expect(() =>
      emitAssessmentEvent(s, "task_action", { spaceId: "fake" }),
    ).toThrow();
    expect(() =>
      emitAssessmentEvent(s, "task_action", { elapsedMs: -1 }),
    ).toThrow();
    expect(() => validateConfig([...spaces, spaces[0]])).toThrow();
  });
  it("只有两类够样本仍不给三字母", () => {
    const s = newSession();
    for (const type of ["R", "I"])
      for (const i of [1, 2]) submitRating(s, `${type}-0${i}`, 5);
    expect(summarize(s).groups).toEqual([]);
  });
  it("三类达到门槛，均值相近并列", () => {
    const s = newSession();
    for (const type of ["R", "I", "A"])
      for (const i of [1, 2]) submitRating(s, `${type}-0${i}`, 4);
    expect(summarize(s).groups).toEqual([["R", "I", "A"]]);
  });
  it("未配置rubric返回unrated，R没有假定拖放质量等级", () => {
    expect(objectiveScore("missing", {}, "completed")).toBeNull();
    expect(
      objectiveScore(
        "R-02",
        { correctnessScore: 100, qualityScore: 100 },
        "completed",
      ),
    ).toBe(2);
  });
  it("日志不把重复操作当策略", () => {
    const s = newSession();
    for (let i = 0; i < 3; i++) emitAssessmentEvent(s, "task_action");
    expect(
      generateBehaviorNarrative(s)
        .map((p) => p.text)
        .join(""),
    ).not.toContain("调整方案");
  });
  it("持久化一致、坏版本安全回退", () => {
    const data = new Map<string, string>();
    const storage = {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => data.set(k, v),
    } as unknown as Storage;
    const s = newSession();
    submitRating(s, "A-01", 5);
    saveSession(s, storage);
    expect(readSession(storage)).toEqual(s);
    storage.setItem(KEY, "broken");
    expect(readSession(storage)).toBeNull();
    storage.setItem(KEY, '{"schemaVersion":0}');
    expect(readSession(storage)).toBeNull();
  });
  it("近似并列与低兴趣条件独立，不强称非常喜欢", () => {
    const s = newSession();
    for (const type of ["R", "I", "A"])
      for (const i of [1, 2]) submitRating(s, `${type}-0${i}`, 2);
    expect(summarize(s).lowOverall).toBe(true);
    submitRating(s, "R-03", 3);
    submitRating(s, "I-03", 3);
    submitRating(s, "I-04", 3);
    const groups = summarize(s).groups;
    expect(groups[0]).toContain("R");
    expect(groups[0]).toContain("I");
  });
  it("同一attempt评价回调幂等；事件容量明确标记截断", () => {
    const s = newSession();
    submitRating(s, "A-01", 4, "attempt");
    submitRating(s, "A-01", 5, "attempt");
    expect(s.events).toHaveLength(1);
    expect(s.ratings[0].value).toBe(4);
    for (let i = 0; i < rules.maximumEvents + 2; i++)
      emitAssessmentEvent(s, "task_action");
    expect(s.events).toHaveLength(rules.maximumEvents);
    expect(s.truncatedEventCount).toBe(3);
    expect(summarize(s).behaviorLogComplete).toBe(false);
  });
  it("自主探索分母只取实际呈现机会，同一机会不重复", () => {
    const s = newSession();
    for (let i = 0; i < 2; i++)
      emitAssessmentEvent(s, "optional_opportunity_exposed", {
        props: { opportunityId: "A-01" },
      });
    emitAssessmentEvent(s, "optional_opportunity_exposed", {
      props: { opportunityId: "A-02" },
    });
    emitAssessmentEvent(s, "optional_node_activated", {
      props: { opportunityId: "A-01" },
    });
    emitAssessmentEvent(s, "optional_node_activated", {
      props: { opportunityId: "A-03" },
    });
    expect(summarize(s).optionalExplorationRate).toBe(0.5);
  });
  it('表现取最新确定评分，中断null不抹掉上次已确定表现',()=>{
    const s=newSession();const attempt={attemptId:'a',sessionId:s.sessionId,spaceId:'A-01',careerType:'A' as const,startedAt:s.startedAt,activeDurationMs:1000,hintCount:0,endReason:'completed' as const,taskScore:2 as const};
    s.attempts.push(attempt,{...attempt,attemptId:'b',endReason:'interrupted',taskScore:null});
    expect(summarize(s).scales.find(c=>c.type==='A')!.performance).toMatchObject({independent:1,assisted:0,unfinished:0,evaluated:1});
    expect(summarize(s).scales.find(c=>c.type==='A')!.m).toBe(1);
  });
});
