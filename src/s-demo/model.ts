export const WORLD = { w: 3320, h: 1750 };
export const DELAY = 1,
  SPEED = 260,
  LADDER = { x: 1150, bottom: 1600, top: 700 };
export const GAP1 = [650, 970],
  GAP2 = [1380, 1690];
export const doors = [
  { x: 2310, name: "教育指导空间" },
  { x: 2520, name: "心理支持空间" },
  { x: 2730, name: "社会服务空间" },
  { x: 2940, name: "公共组织空间" },
];
export type Input = {
  left?: boolean;
  right?: boolean;
  up?: boolean;
  down?: boolean;
  jump?: boolean;
  smash?: boolean;
};
export type Actor = {
  x: number;
  y: number;
  s: number;
  height: number;
  vy: number;
  climbing: boolean;
  facing: number;
  smashing: boolean;
};
const actor = (x: number): Actor => ({
  x,
  y: 1600,
  s: 0,
  height: 0,
  vy: 0,
  climbing: false,
  facing: 1,
  smashing: false,
});
export function track(s: number, front = false) {
  const angle = (Math.PI * Math.max(0, Math.min(2000, s))) / 2000;
  return {
    x: 1150 - 1000 * Math.cos(angle),
    y: 450 + (front ? 1 : -1) * 250 * Math.sin(angle),
  };
}
export class SModel {
  player = actor(100);
  buddy = actor(100);
  befriended = false;
  phase: "ground" | "ring" | "careers" = "ground";
  mode: "walk" | "overview" | "failure" | "room" | "exit" = "walk";
  time = 0;
  queue: { at: number; input: Input }[] = [];
  echo: Input = {};
  bridge1 = 0;
  bridge2 = 0;
  dropping = false;
  lifting = false;
  checkpoint = 0;
  falls = 0;
  failureLeft = 0;
  failedActor: "player" | "buddy" | null = null;
  room: number | null = null;
  visited = new Set<number>();
  message = "从左下方前进，靠近小门按 E，认识你的同伴。";
  interact() {
    if (this.mode !== "walk") return;
    if (
      this.phase === "ground" &&
      !this.befriended &&
      Math.abs(this.player.x - 450) < 80
    ) {
      this.befriended = true;
      this.buddy = { ...this.player };
      this.queue = [];
      this.echo = {};
      this.message =
        "成为朋友了！同伴会延迟 1 秒重复移动、跳跃、攀爬和下砸。一起走到梯子，按 ↑ / W 攀爬。";
      return;
    }
    if (this.phase === "careers") {
      const i = doors.findIndex((d) => Math.abs(this.player.x - d.x) < 62);
      if (i >= 0) {
        this.room = i;
        this.visited.add(i);
        this.mode = "room";
        return;
      }
      if (this.player.x > 3080 && this.buddy.x > 3000) {
        this.mode = "exit";
        this.message = "协作路线完成，下一关衔接待制作。";
      } else if (this.player.x > 3080)
        this.message = "等同伴赶上，再一起离开。";
    }
  }
  resume() {
    this.mode = "walk";
    this.room = null;
  }
  fail(who: "player" | "buddy") {
    if (this.mode !== "walk") return;
    this.mode = "failure";
    this.failedActor = who;
    this.failureLeft = 0.7;
    this.message =
      who === "buddy"
        ? "同伴掉落了：提前下砸接桥，或等同伴在顶桥点站定。"
        : "主角掉落了：等同伴顶起桥块，再通过上层缺口。";
  }
  reset() {
    this.queue = [];
    this.echo = {};
    this.mode = "walk";
    this.failedActor = null;
    this.room = null;
    this.falls++;
    if (this.phase === "ground") {
      this.player = actor(this.befriended ? 600 : 100);
      this.buddy = actor(this.player.x);
    } else if (this.phase === "ring") {
      const s = this.checkpoint ? 1100 : 0;
      this.player = actor(0);
      this.buddy = actor(0);
      this.player.s = this.buddy.s = s;
      this.place(this.player, false);
      this.place(this.buddy, true);
      if (!this.checkpoint) {
        this.bridge1 = 0;
        this.dropping = false;
      }
      this.bridge2 = 0;
      this.lifting = false;
    } else {
      this.player = actor(2160);
      this.buddy = actor(2160);
      this.player.y = this.buddy.y = 450;
    }
    this.message =
      this.phase === "ring"
        ? this.checkpoint
          ? "返回第二协作点前，等待同伴站定，再跳跃顶桥。"
          : "回到圆环起点，同伴的延迟队列已清空。"
        : "回到本段起点，和同伴一起继续。";
  }
  place(a: Actor, front: boolean) {
    const p = track(a.s, front);
    a.x = p.x;
    a.y = p.y - a.height;
  }
  motion(a: Actor, input: Input, dt: number, front: boolean) {
    const axis = Number(!!input.right) - Number(!!input.left);
    if (axis) a.facing = axis;
    if (this.phase === "ground") {
      if (
        (input.up || input.down) &&
        this.befriended &&
        Math.abs(a.x - LADDER.x) < 40
      ) {
        a.climbing = true;
        a.x = LADDER.x;
      }
      if (a.climbing) {
        a.y = Math.max(
          LADDER.top,
          Math.min(
            LADDER.bottom,
            a.y + (Number(!!input.down) - Number(!!input.up)) * 240 * dt,
          ),
        );
        if (a.y === LADDER.bottom && !input.up) a.climbing = false;
        return;
      }
    }
    if (this.phase === "ring")
      a.s = Math.max(0, Math.min(2000, a.s + axis * SPEED * dt));
    else
      a.x = Math.max(
        40,
        Math.min(
          this.phase === "ground" ? 1300 : 3260,
          a.x + axis * SPEED * dt,
        ),
      );
    if (input.jump && a.height === 0) {
      a.vy = 560;
    }
    if (input.smash && a.height === 0) {
      a.height = 26;
      a.vy = -850;
      a.smashing = true;
    } else if (input.smash) {
      a.vy = -900;
      a.smashing = true;
    }
    a.vy -= 1450 * dt;
    a.height = Math.max(0, a.height + a.vy * dt);
    if (
      this.phase === "ring" &&
      front &&
      this.bridge1 === 1 &&
      this.bridge2 < 1 &&
      !this.lifting &&
      a.s >= 1300 &&
      a.s <= 1380 &&
      a.vy > 0 &&
      a.height >= 42
    ) {
      this.lifting = true;
      this.message = "同伴顶到了桥块！等上层桥锁定后再前进。";
    }
    if (a.height === 0) {
      a.vy = 0;
      if (
        a.smashing &&
        this.phase === "ring" &&
        !front &&
        a.s >= 680 &&
        a.s <= 800 &&
        this.bridge1 === 0
      ) {
        this.dropping = true;
        this.message = "下砸成功：桥块正在落入前侧缺口，让同伴通过。";
      }
      a.smashing = false;
    }
    if (this.phase === "ring") {
      this.place(a, front);
      const gap = front ? GAP1 : GAP2,
        bridge = front ? this.bridge1 : this.bridge2;
      if (a.s > gap[0] && a.s < gap[1] && bridge < 1 && a.height === 0)
        this.fail(front ? "buddy" : "player");
    } else if (!a.climbing)
      a.y = (this.phase === "ground" ? 1600 : 450) - a.height;
  }
  step(dt: number, input: Input = {}) {
    if (this.mode === "failure") {
      this.failureLeft -= dt;
      if (this.failureLeft <= 0) this.reset();
      return;
    }
    if (this.mode !== "walk") return;
    this.time += dt;
    if (this.dropping) this.bridge1 = Math.min(1, this.bridge1 + dt / 0.35);
    if (this.lifting) this.bridge2 = Math.min(1, this.bridge2 + dt / 0.85);
    let delayed: Input = {};
    if (this.befriended) {
      this.queue.push({ at: this.time + DELAY, input: { ...input } });
      while (this.queue.length && this.queue[0].at <= this.time + 1e-8)
        delayed = this.queue.shift()!.input;
      this.echo = { ...delayed };
    }
    this.motion(this.player, input, dt, false);
    if (this.mode !== "walk") return;
    if (this.befriended) this.motion(this.buddy, delayed, dt, true);
    if (this.mode !== "walk") return;
    if (
      this.phase === "ground" &&
      this.befriended &&
      this.player.climbing &&
      this.buddy.climbing &&
      this.player.y === LADDER.top &&
      this.buddy.y === LADDER.top
    ) {
      this.phase = "ring";
      this.mode = "overview";
      this.player = actor(0);
      this.buddy = actor(0);
      this.place(this.player, false);
      this.place(this.buddy, true);
      this.queue = [];
      this.echo = {};
      this.message =
        "传送到圆环左端：主角走后侧，同伴走前侧。到第一个固定台按 X，下砸接桥。";
    }
    if (
      this.phase === "ring" &&
      this.bridge1 === 1 &&
      this.player.s >= 1000 &&
      this.buddy.s >= 1000
    )
      this.checkpoint = 1;
    if (
      this.phase === "ring" &&
      this.bridge2 === 1 &&
      this.player.s >= 1995 &&
      this.buddy.s >= 1995
    ) {
      this.phase = "careers";
      this.player = actor(2150);
      this.buddy = actor(2150);
      this.player.y = this.buddy.y = 450;
      this.queue = [];
      this.echo = {};
      this.message =
        "两人已通过圆环。自由探索感兴趣的职业空间，或一起前往右侧出口。";
    }
  }
}
