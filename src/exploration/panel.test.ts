import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AssessmentPanel } from "./panel";
import { CreativeTestRun, creativeTests } from "../a-demo/career-tests";
import { CareerTestRun, careerTests } from "../r-demo/career-tests";
import {
  currentSession,
  readSession,
  startSession,
  recoverSession,
  KEY,
} from "./store";
import { summarize } from "./model";

beforeEach(() => {
  const data = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => data.set(k, v),
    removeItem: (k: string) => data.delete(k),
  });
  vi.stubGlobal("document", { addEventListener: () => {}, hidden: false });
  startSession();
});
afterEach(() => vi.unstubAllGlobals());
function attach(run: CreativeTestRun | CareerTestRun) {
  const root = { addEventListener: () => {} } as unknown as HTMLElement;
  const p = new AssessmentPanel(
    root,
    () => run.definition,
    () => run,
    () => "testing",
    () => {},
    () => {},
  );
  p.opened();
  p.sync();
  return p;
}
const ends = () =>
  currentSession().events.filter((e) =>
    ["task_completed", "task_time_limit_reached", "task_abandoned"].includes(
      e.name,
    ),
  );
describe("真实任务计时与事件适配器", () => {
  it("29.9秒提交成功，只结束一次；后续tick不重结算", () => {
    const run = new CreativeTestRun(creativeTests[0]);
    attach(run);
    run.tick(29900);
    run.select("long-note");
    run.finish(false);
    run.tick(100);
    run.finish(true);
    expect(ends()).toHaveLength(1);
    expect(currentSession().attempts[0]).toMatchObject({
      endReason: "completed",
      activeDurationMs: 29900,
      taskScore: 2,
    });
  });
  it("30.0秒超时优先，后来的确认不能改成完成", () => {
    const run = new CreativeTestRun(creativeTests[0]);
    attach(run);
    run.select("long-note");
    run.tick(30000);
    run.finish(false);
    expect(ends()).toHaveLength(1);
    expect(currentSession().attempts[0]).toMatchObject({
      endReason: "timeout",
      activeDurationMs: 30000,
      taskScore: 0,
    });
  });
  it("暂停无tick时间不变，恢复只计算有效时间", () => {
    const run = new CreativeTestRun(creativeTests[0]);
    const panel = attach(run);
    run.tick(2200);
    panel.active(false);
    expect(currentSession().attempts[0].activeDurationMs).toBe(2200);
    panel.active(false);
    panel.active(true);
    run.tick(300);
    run.select("long-note");
    run.finish(false);
    expect(currentSession().attempts[0].activeDurationMs).toBe(2500);
    expect(
      currentSession().events.filter((e) => e.name === "task_paused"),
    ).toHaveLength(1);
    expect(
      currentSession().events.filter((e) => e.name === "task_resumed"),
    ).toHaveLength(1);
  });
  it("无效和重复选择不算策略或新操作，试听是真实动作", () => {
    const run = new CreativeTestRun(creativeTests[0]);
    attach(run);
    run.select("bad");
    run.select("long-note");
    run.select("long-note");
    run.previewAudio();
    run.previewAudio();
    expect(
      currentSession().events.filter((e) => e.name === "task_action"),
    ).toHaveLength(3);
    expect(summarize(currentSession()).strategyChangeCount).toBeNull();
  });
  it("拖放记录真实构件ID，重复放置不重复计数", () => {
    const run = new CareerTestRun(careerTests[1]);
    attach(run);
    for (const step of run.definition.steps) {
      const choice = step.options.find((o) => o.correct)!;
      run.place(choice.id, step.id);
      run.place(choice.id, step.id);
    }
    run.submit();
    expect(ends()).toHaveLength(1);
    expect(
      currentSession().events.filter((e) => e.name === "task_action"),
    ).toHaveLength(3);
    expect(
      currentSession().attempts[0].objectiveEvidence!.placements.every(
        ([, v]) => v !== "[object Object]",
      ),
    ).toBe(true);
  });
  it("主动退出与超时互斥，刷新恢复不制造分数", () => {
    const run = new CreativeTestRun(creativeTests[0]);
    const panel = attach(run);
    run.tick(1500);
    panel.abandon();
    panel.abandon();
    expect(ends()).toHaveLength(1);
    expect(currentSession().attempts[0].endReason).toBe("abandoned");
    startSession();
    const second = new CreativeTestRun(creativeTests[0]);
    attach(second);
    second.tick(2500);
    recoverSession();
    recoverSession();
    expect(ends()).toHaveLength(1);
    expect(readSession()!.attempts[0]).toMatchObject({
      endReason: "interrupted",
      taskScore: null,
    });
    expect(currentSession().ratings).toEqual([]);
    expect(localStorage.getItem(KEY)).not.toBeNull();
  });
  it("开始说明不创建任务尝试，也不产生0分", () => {
    const root = { addEventListener: () => {} } as unknown as HTMLElement;
    const run = new CreativeTestRun(creativeTests[0]);
    const panel = new AssessmentPanel(
      root,
      () => run.definition,
      () => run,
      () => "intro",
      () => {},
      () => {},
    );
    panel.opened();
    panel.sync();
    panel.abandon();
    expect(currentSession().attempts).toEqual([]);
    expect(
      summarize(currentSession()).scales.every(
        (s) => s.performance.evaluated === 0,
      ),
    ).toBe(true);
  });
});
