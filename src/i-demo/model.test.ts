import { describe, it, expect } from "vitest";
import { IModel, doors } from "./model";
const dt = 1 / 120;
function walk(m: IModel, x: number) {
  for (let i = 0; i < 1400 && Math.abs(m.player.x - x) > 3; i++)
    m.step(dt, { left: m.player.x > x, right: m.player.x < x });
  m.step(dt);
  expect(Math.abs(m.player.x - x)).toBeLessThan(4);
}
function land(m: IModel, id: string) {
  for (let i = 0; i < 800 && m.support !== id; i++) m.step(dt);
  expect(m.support).toBe(id);
}
function leap(m: IModel, x: number, id: string) {
  m.step(dt, { jump: true });
  walk(m, x);
  land(m, id);
}
function reachSecond(m: IModel) {
  walk(m, 820);
  expect(m.support).toBe("scanner-1");
  m.interact();
  walk(m, 1110);
  land(m, "step-1");
  walk(m, 900);
  land(m, "step-2");
  walk(m, 650);
  land(m, "step-3");
  walk(m, 820);
  land(m, "breakable");
  expect(m.broken).toBe(false);
  m.step(dt, { smash: true });
  land(m, "scanner-2");
  expect(m.broken).toBe(true);
  m.interact();
  expect(m.mode).toBe("overview");
  m.interact();
  expect(m.mode).toBe("select");
}
function visit(m: IModel, id: string) {
  const d = doors.find((d) => d.id === id)!,
    left = d.x < 800,
    upper = d.y < 2240;
  m.selectBranch(id);
  walk(m, left ? 750 : 890);
  if (upper) leap(m, left ? 600 : 1040, id + "-step");
  else {
    walk(m, left ? 600 : 1040);
    land(m, id + "-step");
  }
  walk(m, left ? 510 : 1130);
  leap(m, left ? 330 : 1250, id);
  walk(m, d.x);
  m.interact();
  expect(m.room).toBe(id);
  m.interact();
  walk(m, left ? 335 : 1245);
  leap(m, left ? 510 : 1130, id + "-step");
  walk(m, left ? 620 : 1020);
  leap(m, left ? 750 : 890, "scanner-2");
  walk(m, 820);
  m.interact();
  expect(m.mode).toBe("select");
}
describe("I scanner graybox", () => {
  it("signals only the next required landing and requires X to leave detector two", () => {
    const m = new IModel();
    expect(m.signalTarget).toBe(null);
    walk(m, 820);
    m.interact();
    expect(m.signalTarget).toMatchObject({ x: 1115, y: 940 });
    walk(m, 1110);
    land(m, "step-1");
    expect(m.signalTarget).toMatchObject({ x: 910, y: 1260 });
    const n = new IModel();
    reachSecond(n);
    n.mode = "walk";
    n.step(dt, { jump: true });
    land(n, "scanner-2");
    expect(n.exiting).toBe(false);
    n.step(dt, { smash: true });
    land(n, "base");
    expect(n.exiting).toBe(true);
  });
  it("returns to scanner one when dropping past required steps", () => {
    const m = new IModel();
    walk(m, 820);
    m.interact();
    walk(m, 1110);
    land(m, "step-1");
    walk(m, 1250);
    for (let i = 0; i < 240; i++) m.step(dt);
    expect(m.falls).toBe(1);
    expect(m.support).toBe("scanner-1");
    expect(m.landedSteps).toBe(0);
    expect(m.discovered.size).toBe(0);
    expect(m.broken).toBe(false);
  });
  it("cannot reveal a later step merely by passing close to it", () => {
    const m = new IModel();
    m.scanner1 = true;
    m.player.x = 900;
    m.player.y = 1260;
    m.reveal();
    expect(m.discovered.has("step-2")).toBe(false);
  });
  it("resets on all four boundaries and allows leaving without visiting a room", () => {
    for (const edge of ["left", "right", "top", "bottom"]) {
      const m = new IModel();
      walk(m, 820);
      m.interact();
      const f = m.frame;
      m.support = null;
      if (edge === "left") m.player.x = f.x + 14;
      if (edge === "right") m.player.x = f.x + f.w - 14;
      if (edge === "top") m.player.y = f.y + 47;
      if (edge === "bottom") m.player.y = f.y + f.h;
      m.step(dt);
      expect(m.falls).toBe(1);
      expect(m.support).toBe("scanner-1");
    }
    const m = new IModel();
    reachSecond(m);
    m.mode = "walk";
    m.step(dt, { smash: true });
    land(m, "base");
    expect(m.exiting).toBe(true);
    expect(m.visited.size).toBe(0);
  });
  it("does not smash the exit after choosing a direction until that direction is cancelled", () => {
    const m = new IModel();
    reachSecond(m);
    m.selectBranch("research");
    expect(m.branch).toBe("research");
    m.step(dt, { smash: true });
    expect(m.support).toBe("scanner-2");
    expect(m.exiting).toBe(false);
    m.interact();
    m.clearBranch();
    expect(m.branch).toBe(null);
    m.step(dt, { smash: true });
    land(m, "base");
    expect(m.exiting).toBe(true);
  });
  it("has no hidden collision until activated and nearby, then preserves discoveries", () => {
    const m = new IModel();
    expect(m.surfaces.some((s) => s.scan)).toBe(false);
    walk(m, 820);
    expect(m.discovered.size).toBe(0);
    m.interact();
    m.step(dt);
    expect(m.discovered.size).toBe(0);
    walk(m, 1110);
    land(m, "step-1");
    expect(m.discovered.has("step-1")).toBe(true);
    expect(m.discovered.has("step-2")).toBe(false);
    expect(m.surfaces.some((s) => s.id === "step-1")).toBe(true);
    expect(m.discovered.has("research-step")).toBe(false);
  });
  it("requires an intentional X smash and lands on detector two without tunneling", () => {
    const m = new IModel();
    reachSecond(m);
    expect(m.smashing).toBe(false);
    expect(m.support).toBe("scanner-2");
    expect(m.discovered.size).toBe(3);
    expect(m.surfaces.some((s) => s.id === "breakable")).toBe(false);
  });
  it("visits all four branches, returns, and reaches the ground exit with normal controls", () => {
    const m = new IModel();
    reachSecond(m);
    for (const id of ["astronomy", "research", "ecology", "analysis"])
      visit(m, id);
    expect(m.visited.size).toBe(4);
    m.clearBranch();
    m.step(dt, { smash: true });
    land(m, "base");
    expect(m.exiting).toBe(true);
    expect(m.surfaces.some((s) => s.id === "scanner-2")).toBe(false);
    walk(m, 1490);
    expect(m.support).toBe("exit");
    m.interact();
    expect(m.mode).toBe("exit");
    expect(m.falls).toBe(0);
  });
  it("does not smash ordinary platforms or accept invalid scan branches", () => {
    const m = new IModel();
    m.step(dt, { smash: true });
    land(m, "entry");
    expect(m.broken).toBe(false);
    m.selectBranch("research");
    expect(m.branch).toBe(null);
    m.player.x = 820;
    m.player.y = 2240;
    m.support = "scanner-2";
    m.interact();
    expect(m.scanner2).toBe(false);
  });
  it("keeps scan discoveries and releases smash input on checkpoint recovery", () => {
    const m = new IModel();
    reachSecond(m);
    m.selectBranch("research");
    walk(m, 750);
    m.step(dt, { smash: true });
    m.respawn();
    expect(m.player.y).toBe(2240);
    expect(m.support).toBe("scanner-2");
    expect(m.smashing).toBe(false);
    expect(m.broken).toBe(true);
    expect(m.discovered.has("step-1")).toBe(true);
  });
});
