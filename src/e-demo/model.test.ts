import { describe, it, expect } from "vitest";
import { EModel, type Input, doors } from "./model";
function tick(m: EModel, t: number, i: Input = {}) {
  for (let n = 0; n < Math.round(t * 120); n++) m.step(1 / 120, i);
}
function move(m: EModel, x: number) {
  let n = 0;
  while (Math.abs(m.player.x - x) > 3 && n++ < 2000)
    m.step(1 / 120, m.player.x < x ? { right: true } : { left: true });
}
function start() {
  const m = new EModel();
  move(m, 340);
  m.step(1 / 120, { smash: true });
  tick(m, 2);
  move(m, 610);
  expect(m.mode).toBe("overview");
  m.resume();
  m.interact();
  m.chooseDestination(4);
  return m;
}
function floor(m: EModel, y: number) {
  if (m.mode === 'destination') m.chooseDestination(y === 340 ? 4 : doors.findIndex(d => d.y === y));
  let n = 0;
  while (m.player.y > y - 85 && n++ < 2000) m.step(1 / 120, {});
  move(m, 940);
  tick(m, 1);
  expect(m.player.y).toBe(y);
}
describe("E vertical exploration", () => {
  it("requires X to break the entry hatch", () => {
    const m = new EModel();
    move(m, 340);
    tick(m, 2);
    expect(m.hatch).toBe(false);
    expect(m.player.y).toBe(300);
    m.step(1 / 120, { smash: true });
    tick(m, 2);
    expect(m.landed).toBe(true);
  });
  it("overview freezes physics and the fan requires interaction", () => {
    const m = new EModel();
    move(m, 340);
    m.step(1 / 120, { smash: true });
    tick(m, 2);
    move(m, 610);
    const t = m.time;
    tick(m, 4, { right: true });
    expect(m.time).toBe(t);
    expect(m.active).toBe(false);
    m.resume();
    m.interact();
    expect(m.mode).toBe('destination');
    expect(m.active).toBe(false);
    m.chooseDestination(1);
    expect(m.active).toBe(true);
  });
  it("all four optional rooms are reachable and return to their floor", () => {
    const m = start();
    move(m, 940);
    tick(m, 1);
    m.interact();
    expect(m.room).toBe(0);
    m.resume();
    for (let i = 1; i < 4; i++) {
      move(m, 610);
      if (m.mode === 'walk') m.interact();
      m.chooseDestination(i);
      move(m, 610);
      floor(m, doors[i].y);
      m.interact();
      expect(m.mode).toBe("room");
      expect(m.room).toBe(i);
      m.resume();
    }
    expect(m.visited.size).toBe(4);
  });
  it("can skip every room and go directly to settlement placeholder", () => {
    const m = start();
    floor(m, 340);
    m.interact();
    expect(m.mode).toBe("exit");
    expect(m.visited.size).toBe(0);
  });
  it("down input descends and the ground catches falls", () => {
    const m = start();
    tick(m, 2);
    const y = m.player.y;
    tick(m, 1, { down: true });
    expect(m.player.y).toBeGreaterThan(y);
    move(m, 350);
    tick(m, 5);
    expect(m.player.y).toBe(2100);
    expect(m.player.grounded).toBe(true);
  });
  it('holds the chosen height and offers a new choice on reentering the shaft', () => {
    const m = start();
    m.interact();
    m.chooseDestination(2);
    tick(m, 6);
    expect(m.player.y).toBe(1120);
    tick(m, 2);
    expect(m.player.y).toBe(1120);
    move(m, 940);
    tick(m, 1);
    expect(m.player.y).toBe(1220);
    move(m, 610);
    expect(m.mode).toBe('destination');
    const y = m.player.y;
    tick(m, 1, {left:true});
    expect(m.player.y).toBe(y);
    m.chooseDestination(1);
    move(m, 610);
    tick(m, 3);
    expect(m.player.y).toBe(1560);
    move(m, 940);
    tick(m, 1);
    expect(m.player.y).toBe(1660);
  });
});
