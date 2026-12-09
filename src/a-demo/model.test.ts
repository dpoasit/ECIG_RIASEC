import { describe, it, expect } from "vitest";
import { AModel, paths, DURATION, type Input } from "./model";
function tick(m: AModel, input: Input = {}, seconds = 1 / 120) {
  for (let i = 0; i < Math.ceil(seconds * 120); i++)
    m.step(1 / 120, i === 0 ? input : { ...input, jump: false, smash: false });
}
function walk(m: AModel, x: number) {
  for (let i = 0; i < 2100 && Math.abs(m.player.x - x) > 3; i++)
    m.step(1 / 120, { left: m.player.x > x, right: m.player.x < x });
  expect(Math.abs(m.player.x - x)).toBeLessThan(4);
}
function land(m: AModel, id: string, x: number) {
  for (let i = 0; i < 600; i++) {
    if (m.support === id) return;
    m.step(1 / 120, { left: m.player.x > x + 2, right: m.player.x < x - 2 });
  }
  expect(m.support).toBe(id);
}
function jump(m: AModel, id: string, x: number) {
  tick(m, { jump: true });
  land(m, id, x);
}
function enter(m: AModel) {
  tick(m, { smash: true });
  land(m, "start", 270);
  expect(m.broken).toBe(true);
  walk(m, 270);
  m.interact();
}
function first(m: AModel) {
  enter(m);
  for (const s of paths[0]) jump(m, s.id, s.x + 65);
  jump(m, "hub", 1510);
  expect(m.hubLit).toBe(true);
  expect(m.mode).toBe("overview");
  m.resume();
}
function second(m: AModel) {
  walk(m, 1810);
  jump(m, "relay", 2100);
  m.interact();
  for (const s of paths[1]) jump(m, s.id, s.x + 65);
  jump(m, "finish", 3170);
  m.interact();
}
describe("A timed light mechanics", () => {
  it("ordinary jumps do not break the entry, X does", () => {
    const m = new AModel();
    tick(m, { jump: true }, 1.1);
    expect(m.broken).toBe(false);
    enter(m);
    expect(m.support).toBe("start");
    expect(m.remaining).toBe(DURATION);
  });
  it("starts dark and removes platforms and collisions when time expires", () => {
    const m = new AModel();
    expect(m.surfaces().some((s) => s.id === "a-0")).toBe(false);
    enter(m);
    jump(m, "a-0", 515);
    expect(m.alpha).toBeLessThan(1);
    tick(m, {}, DURATION);
    expect(m.active).toBeNull();
    expect(m.surfaces().some((s) => s.id === "a-0")).toBe(false);
    tick(m, {}, 2);
    expect(m.support).toBe("start");
    expect(m.falls).toBe(1);
    expect(m.progress[0]).toBe(0);
    m.interact();
    expect(m.remaining).toBe(DURATION);
  });
  it("completes both timed paths without visiting any career room", () => {
    const m = new AModel();
    first(m);
    expect(m.remaining).toBe(0);
    second(m);
    expect(m.mode).toBe("exit");
    expect(m.visited.size).toBe(0);
    expect(m.falls).toBe(0);
  });
  it("all four career rooms are reachable and do not run a timer", () => {
    const m = new AModel();
    first(m);
    for (let i = 0; i < 4; i++) {
      const left = i % 2 === 0;
      walk(m, left ? 1490 : 1810);
      if (i < 2) jump(m, `door-${i}`, left ? 1380 : 1920);
      else {
        walk(m, left ? 1380 : 1920);
        land(m, `door-${i}`, left ? 1380 : 1920);
      }
      m.interact();
      expect(m.mode).toBe("room");
      tick(m, { right: true }, 20);
      expect(m.active).toBeNull();
      m.resume();
      jump(m, "hub", left ? 1500 : 1800);
    }
    expect(m.visited.size).toBe(4);
    second(m);
    expect(m.mode).toBe("exit");
  });
  it("second path failure returns only to its own lamp and preserves the hub", () => {
    const m = new AModel();
    first(m);
    walk(m, 1810);
    jump(m, "relay", 2100);
    m.interact();
    jump(m, "b-0", 2275);
    tick(m, {}, 20);
    expect(m.hubLit).toBe(true);
    expect(m.support).toBe("relay");
    expect(m.progress[0]).toBe(8);
    expect(m.progress[1]).toBe(0);
    m.interact();
    expect(m.remaining).toBe(DURATION);
  });
  it("overview and room modes pause physics and timers", () => {
    const m = new AModel();
    enter(m);
    m.mode = "overview";
    const x = m.player.x,
      remaining = m.remaining;
    tick(m, { left: true, jump: true }, 30);
    expect(m.player.x).toBe(x);
    expect(m.remaining).toBe(remaining);
  });
  it("cannot bypass the entry hatch by dropping from its edge", () => {
    const m = new AModel();
    tick(m, { right: true }, 2);
    tick(m, {}, 2);
    expect(m.broken).toBe(false);
    expect(m.support).toBe("hatch");
    expect(m.falls).toBeGreaterThan(0);
  });
});
