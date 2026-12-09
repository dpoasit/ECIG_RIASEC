import { describe, it, expect } from "vitest";
import { SModel, doors, type Input } from "./model";
function tick(m: SModel, input: Input = {}, seconds = 1 / 120) {
  for (let i = 0; i < Math.round(seconds * 120); i++)
    m.step(1 / 120, i === 0 ? input : { ...input, jump: false, smash: false });
}
function walk(m: SModel, target: number) {
  for (let i = 0; i < 3000; i++) {
    const x = m.phase === "ring" ? m.player.s : m.player.x;
    if (Math.abs(x - target) < 3) return;
    m.step(1 / 120, { left: x > target, right: x < target });
  }
  throw new Error(`Cannot reach ${target}, ${m.phase} ${m.mode}`);
}
function meet(m: SModel) {
  walk(m, 450);
  m.interact();
  expect(m.befriended).toBe(true);
}
function ring(m: SModel) {
  meet(m);
  walk(m, 1150);
  tick(m, { up: true }, 5);
  expect(m.phase).toBe("ring");
  expect(m.mode).toBe("overview");
  expect(m.player.s).toBe(0);
  expect(m.buddy.s).toBe(0);
  expect(m.queue.length).toBe(0);
  m.resume();
}
function first(m: SModel) {
  ring(m);
  walk(m, 740);
  tick(m, { smash: true }, 1.3);
  expect(m.bridge1).toBe(1);
  expect(m.falls).toBe(0);
}
function both(m: SModel) {
  first(m);
  walk(m, 1340);
  tick(m, {}, 1.1);
  expect(Math.abs(m.player.s - m.buddy.s)).toBeLessThan(3);
  tick(m, { jump: true }, 2.1);
  expect(m.bridge2).toBe(1);
  walk(m, 2000);
  tick(m, {}, 1.1);
  expect(m.phase).toBe("careers");
}
describe("S delayed companion mechanics", () => {
  it("replays movement exactly one second later and stops after the same distance", () => {
    const m = new SModel();
    meet(m);
    const x = m.player.x;
    tick(m, { right: true }, 0.5);
    expect(m.player.x - x).toBeCloseTo(130);
    expect(m.buddy.x).toBeCloseTo(x);
    tick(m, {}, 0.5);
    expect(m.buddy.x).toBeCloseTo(x);
    tick(m, {}, 0.5);
    expect(m.buddy.x).toBeCloseTo(m.player.x);
  });
  it("replays jump and smash once, not before the delay", () => {
    const m = new SModel();
    meet(m);
    tick(m, { jump: true }, 0.4);
    expect(m.player.height).toBeGreaterThan(0);
    expect(m.buddy.height).toBe(0);
    tick(m, {}, 0.7);
    expect(m.buddy.height).toBeGreaterThan(0);
    tick(m, {}, 1);
    tick(m, { smash: true });
    expect(m.player.smashing).toBe(true);
    expect(m.buddy.smashing).toBe(false);
    tick(m, {}, 1);
    expect(m.buddy.smashing).toBe(true);
  });
  it("only climbs with a friend and teleports after both reach the ladder top", () => {
    const m = new SModel();
    walk(m, 1150);
    tick(m, { up: true }, 2);
    expect(m.player.y).toBe(1600);
    walk(m, 450);
    meet(m);
    walk(m, 1150);
    tick(m, { up: true }, 4);
    expect(m.player.y).toBe(700);
    expect(m.phase).toBe("ground");
    tick(m, { up: true }, 1);
    expect(m.phase).toBe("ring");
    expect(m.mode).toBe("overview");
  });
  it("completes both bridges and exits with zero career visits using normal controls", () => {
    const m = new SModel();
    both(m);
    walk(m, 3140);
    tick(m, {}, 1.1);
    m.interact();
    expect(m.mode).toBe("exit");
    expect(m.visited.size).toBe(0);
    expect(m.falls).toBe(0);
  });
  it("can visit every career placeholder and return", () => {
    const m = new SModel();
    both(m);
    for (const d of doors) {
      walk(m, d.x);
      m.interact();
      expect(m.mode).toBe("room");
      m.resume();
    }
    expect(m.visited.size).toBe(4);
  });
  it("missing the down-smash makes the companion fall and clears stale commands on reset", () => {
    const m = new SModel();
    ring(m);
    tick(m, { right: true }, 3.8);
    expect(m.mode).toBe("failure");
    expect(m.failedActor).toBe("buddy");
    tick(m, {}, 1);
    expect(m.falls).toBe(1);
    expect(m.player.s).toBe(0);
    expect(m.buddy.s).toBe(0);
    expect(m.queue.every((e) => !e.input.right)).toBe(true);
  });
  it("the second gap cannot be bypassed with a normal jump and uses its own checkpoint", () => {
    const m = new SModel();
    first(m);
    walk(m, 1340);
    tick(m, {}, 1.1);
    expect(m.checkpoint).toBe(1);
    tick(m, { right: true, jump: true }, 1.6);
    expect(m.falls).toBe(1);
    expect(m.bridge1).toBe(1);
    expect(m.bridge2).toBe(0);
    expect(m.player.s).toBeLessThan(1200);
  });
  it("overview and room state freeze delay time and the queue", () => {
    const m = new SModel();
    ring(m);
    m.mode = "overview";
    const time = m.time;
    tick(m, { right: true }, 5);
    expect(m.time).toBe(time);
    expect(m.queue.length).toBe(0);
  });
});
