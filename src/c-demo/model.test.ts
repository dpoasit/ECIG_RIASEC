import { describe, it, expect } from "vitest";
import { CModel, levels, BOX, type Input } from "./model";
const tick = (m: CModel, input: Input = {}, seconds = 1 / 120) => {
  for (let i = 0; i < Math.ceil(seconds * 120); i++)
    m.step(1 / 120, i === 0 ? input : { ...input, jump: false });
};
function walk(m: CModel, x: number) {
  for (let i = 0; i < 2400 && Math.abs(m.player.x - x) > 4; i++) {
    m.step(1 / 120, { left: m.player.x > x, right: m.player.x < x });
  }
  expect(Math.abs(m.player.x - x)).toBeLessThan(5);
}
function land(m: CModel, id: string, x: number) {
  for (let i = 0; i < 700; i++) {
    if (m.mode === "overview") m.resume();
    if (m.support === id) return;
    m.step(1 / 120, { left: m.player.x > x + 3, right: m.player.x < x - 3 });
  }
  expect(m.support).toBe(id);
}
function push(m: CModel, i: number) {
  walk(m, 580);
  m.interact();
  expect(m.held).toBe(i);
  tick(m, { right: true }, 2.6);
  expect(m.boxes[i].docked).toBe(true);
  expect(m.held).toBeNull();
}
function climb(m: CModel, i: number) {
  walk(m, i === 3 ? 900 : 300);
  tick(m, { jump: true });
  land(m, i === 3 ? "box-3" : `floor-${i + 1}`, i === 3 ? 1100 : 300);
}
describe("C greybox mechanics", () => {
  it("allows a real fall from the completed tower, walking through the base and climbing again", () => {
    const m = new CModel();
    for (let i = 0; i < 4; i++) {
      push(m, i);
      climb(m, i);
    }
    walk(m, 1310);
    land(m, "ground", 1310);
    expect(m.player.y).toBe(2200);
    walk(m, 1120);
    expect(m.support).toBe("ground");
    tick(m, { jump: true }, 0.3);
    expect(m.player.y).toBeLessThan(2146);
    tick(m, {}, 1);
    walk(m, 950);
    walk(m, 1310);
    walk(m, 300);
    expect(m.stacked).toBe(4);
    for (let i = 0; i < 4; i++) climb(m, i);
    expect(m.support).toBe("box-3");
    expect(m.falls).toBe(0);
  });
  it("releases a box when pulling from its right face takes the robot off the ledge", () => {
    const m = new CModel();
    m.boxes[0].x = 1000;
    m.boxes[0].docked = true;
    m.player = { x: 860, y: 1850, vx: 0, vy: 0, facing: 1 };
    m.support = "floor-1";
    m.interact();
    expect(m.held).toBe(1);
    tick(m, { right: true }, 3);
    expect(m.held).toBeNull();
    expect(m.boxes[1].docked).toBe(false);
    expect(m.player.y).toBeGreaterThan(1850);
  });
  it("buttons are released by displacement, not interaction; reversing a box shuts the fan off", () => {
    const m = new CModel();
    expect(m.active(0)).toBe(false);
    walk(m, 580);
    m.interact();
    expect(m.active(0)).toBe(false);
    tick(m, { right: true }, 1);
    expect(m.active(0)).toBe(true);
    tick(m, { left: true }, 1);
    expect(m.active(0)).toBe(false);
  });
  it("ordinary walking and jumping cannot pass through a container", () => {
    const m = new CModel();
    tick(m, { right: true }, 4);
    expect(m.player.x).toBe(585);
    tick(m, { right: true, jump: true }, 1.2);
    expect(m.player.x).toBe(585);
    expect(m.support).toBe("ground");
  });
  it("does not allow an upper box to dock without its lower support", () => {
    const m = new CModel();
    m.player = { x: 580, y: 1850, vx: 0, vy: 0, facing: 1 };
    m.support = "floor-1";
    m.interact();
    tick(m, { right: true }, 4);
    expect(m.boxes[1].x).toBe(990);
    expect(m.boxes[1].docked).toBe(false);
  });
  it("keeps input paused during overview and rooms", () => {
    const m = new CModel();
    m.mode = "overview";
    tick(m, { right: true, jump: true }, 2);
    expect(m.player.x).toBe(90);
    expect(m.player.y).toBe(2200);
  });
  it("full route with actual movement, four stacks, wind jumps and a zero-room exit", () => {
    const m = new CModel();
    for (let i = 0; i < 4; i++) {
      expect(m.player.y).toBe(levels[i]);
      push(m, i);
      climb(m, i);
    }
    expect(m.overviewSeen).toBe(true);
    expect(m.stacked).toBe(4);
    expect(m.player.y).toBe(800);
    walk(m, 1220);
    tick(m, { jump: true, right: true });
    land(m, "upper", 1500);
    walk(m, 1580);
    tick(m, { jump: true });
    land(m, "careers", 1580);
    walk(m, 1710);
    m.interact();
    expect(m.mode).toBe("exit");
    expect(m.visited.size).toBe(0);
    expect(m.falls).toBe(0);
  });
  it("respawn keeps stacks and clears grasp and velocity", () => {
    const m = new CModel();
    push(m, 0);
    climb(m, 0);
    walk(m, 580);
    m.interact();
    m.respawn();
    expect(m.held).toBeNull();
    expect(m.boxes[0].x).toBe(BOX.target);
    expect(m.player.y).toBe(1850);
    expect(m.support).toBe("floor-1");
    expect(m.player.vy).toBe(0);
  });
});
