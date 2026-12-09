export type Platform = {
  id: string;
  x: number;
  y: number;
  w: number;
  y2?: number;
};
// Shared center of the mast's two outer uprights (505 ... 674).
export const TOWER_CENTER = 589.5;
export const surfaceY = (p: Platform, x: number) =>
  p.y + ((p.y2 ?? p.y) - p.y) * Math.max(0, Math.min(1, (x - p.x) / p.w));
export const route: Platform[] = [
  { id: "route-0", x: 0, y: 2450, w: 180 },
  { id: "entry-slope", x: 180, y: 2450, w: TOWER_CENTER - 115 - 180, y2: 2250 },
  { id: "base", x: TOWER_CENTER - 115, y: 2250, w: 230 },
  { id: "lower", x: 747, y: 2152, w: 230 },
  { id: "zig-1", x: 1030, y: 2150, w: 160, y2: 2050 },
  { id: "zig-2", x: 1030, y: 1950, w: 160, y2: 2050 },
  { id: "zig-3", x: 1030, y: 1950, w: 160, y2: 1850 },
  { id: "right-landing", x: 1242, y: 1765, w: 220 },
  { id: "return-slope", x: 1040.59, y: 1454.89, w: 239.19, y2: 1674.19 },
  { id: "upper-landing", x: 748, y: 1420, w: 230 },
  { id: "fan-base", x: TOWER_CENTER - 95, y: 1490, w: 190 },
  {
    id: "route-14",
    x: TOWER_CENTER - 95,
    y: 1050,
    w: 930 - (TOWER_CENTER - 95),
  },
];
export const roof: Platform[] = [
  { id: "cabin-roof", x: 472, y: 465, w: 225 },
  { id: "jib-slope", x: 680, y: 470, w: 420, y2: 220 },
  { id: "jib-top", x: 1100, y: 220, w: 780 },
];
export const fans = [
  {
    id: "lower-fan",
    x: TOWER_CENTER,
    y: 1490,
    power: 1260,
    support: "fan-base",
    top: 1050,
  },
  {
    id: "console-fan",
    x: TOWER_CENTER,
    y: 1050,
    power: 1500,
    support: "route-14",
    top: 470,
  },
];
export const doors = [
  {
    id: "wood",
    name: "工程建造空间",
    cluster: "工程建造职业簇",
    subtitle: "木匠 · 测量工程师",
    x: 1200,
    y: 720,
  },
  {
    id: "machine",
    name: "机械维修空间",
    cluster: "机械维修职业簇",
    subtitle: "飞机机械师 · 汽车修理工 · 电工",
    x: 1590,
    y: 720,
  },
  {
    id: "logistics",
    name: "交通通信空间",
    cluster: "交通通信职业簇",
    subtitle: "报务员 · 公交司机 · 火车司机",
    x: 1200,
    y: 1120,
  },
  {
    id: "quality",
    name: "自然作业空间",
    cluster: "自然作业职业簇",
    subtitle: "野生动物专家 · 园艺师",
    x: 1590,
    y: 1120,
  },
];
export const home = { x: 1030, y: 1050 };
export const WORLD = { w: 1900, h: 2650 };
export const ground: Platform = { id: "ground", x: 0, y: 2540, w: WORLD.w };
export type Input = {
  left?: boolean;
  right?: boolean;
  up?: boolean;
  down?: boolean;
  jump?: boolean;
};
export class DemoModel {
  player = { x: 130, y: 2450, vx: 0, vy: 0, w: 30, h: 44, angle: 0, facing: 1 };
  fanLaunches = 0;
  exitReached = false;
  lift = { x: home.x, y: home.y, w: 180 };
  support: string | null = "route-0";
  mode: "walk" | "crane" | "overview" | "room" = "walk";
  unlocked = false;
  visited = new Set<string>();
  room: string | null = null;
  checkpoint = { x: 130, y: 2450 };
  target: { x: number; y: number } | null = null;
  message = "沿右侧桁架向上攀登，找到吊车控制台。";
  jumpBuffer = 0;
  coyote = 0;
  falls = 0;
  get platforms(): Platform[] {
    return [
      ...route,
      ...roof,
      ground,
      ...doors.map((d) => ({ id: d.id, x: d.x - 90, y: d.y, w: 180 })),
      { id: "lift", x: this.lift.x - 90, y: this.lift.y, w: 180 },
    ];
  }
  get onFan() {
    return fans.find(
      (f) =>
        this.support === f.support &&
        Math.abs(this.player.x - f.x) < 55 &&
        (f.id === "lower-fan" || this.unlocked),
    );
  }
  get nearExit() {
    return this.support === "jib-top" && this.player.x > 1770;
  }
  get nearConsole() {
    return (
      Math.abs(this.player.x - 845) < 100 && Math.abs(this.player.y - 1050) < 20
    );
  }
  get canControl() {
    return this.unlocked && (this.nearConsole || this.support === "lift");
  }
  get nearDoor() {
    return doors.find(
      (d) =>
        Math.abs(this.player.x - d.x) < 70 &&
        Math.abs(this.player.y - d.y) < 10 &&
        this.support === d.id,
    );
  }
  interact() {
    if (this.mode === "overview") {
      this.mode = "walk";
      return;
    }
    if (this.mode === "room") {
      this.leaveRoom();
      return;
    }
    if (this.nearExit) {
      this.exitReached = true;
      this.room = "exit";
      this.mode = "room";
      this.message = "已沿吊臂抵达下一关出口。下一关将在后续设计中接入。";
      return;
    }
    if (this.nearDoor) {
      this.room = this.nearDoor.id;
      this.mode = "room";
      this.visited.add(this.room);
      this.message = `已进入${this.nearDoor.cluster}，可开始30秒职业活动测试。`;
      return;
    }
    if (this.nearConsole && !this.unlocked) {
      this.unlocked = true;
      this.mode = "overview";
      this.checkpoint = { x: 835, y: 1050 };
      this.message = "吊车已接通。观察四个职业入口，再返回控制台登上平台。";
      return;
    }
    if (this.mode === "crane") {
      this.mode = "walk";
      this.target = null;
      this.message = "吊车已锁止。可移动、跳跃；靠近入口按 E。";
      return;
    }
    if (this.canControl) {
      this.mode = "crane";
      this.message = "方向键移动吊车，或选择入口自动对位。按 E 锁止并下车。";
    }
  }
  travel(index: number) {
    if (this.mode !== "crane" || !this.canControl) return;
    const d = doors[index];
    if (!d) return;
    this.target = { x: d.x - 175, y: d.y };
    this.message = `正前往${d.name}，平台到位后自动锁止。`;
  }
  recall() {
    if (
      !this.unlocked ||
      (!this.nearConsole && this.support !== "lift") ||
      this.mode === "room" ||
      this.mode === "overview"
    )
      return;
    this.mode = "crane";
    this.target = { ...home };
    this.message = "平台正在返回控制台。";
  }
  leaveRoom() {
    this.room = null;
    this.mode = "walk";
    this.message = "已回到入口平台。跳回吊运平台可继续探索其他空间。";
  }
  respawn() {
    this.player = {
      ...this.player,
      ...this.checkpoint,
      vx: 0,
      vy: 0,
      angle: 0,
    };
    this.support = this.unlocked ? "route-14" : "route-0";
    this.mode = "walk";
    this.room = null;
    this.target = null;
    this.lift = { ...home, w: 180 };
    this.jumpBuffer = 0;
    this.coyote = 0;
    this.message = "已安全返回检查点，吊运平台也已归位。";
  }
  step(dt: number, input: Input = {}) {
    if (this.mode === "overview" || this.mode === "room") return;
    dt = Math.min(dt, 1 / 60);
    if (this.mode === "crane") {
      if (!this.canControl) {
        this.mode = "walk";
        this.target = null;
        return;
      }
      const old = { x: this.lift.x, y: this.lift.y };
      const ax = Number(!!input.right) - Number(!!input.left),
        ay = Number(!!input.down) - Number(!!input.up);
      if (ax || ay) this.target = null;
      if (this.target) {
        const dx = this.target.x - this.lift.x,
          dy = this.target.y - this.lift.y,
          dist = Math.hypot(dx, dy),
          step = 190 * dt;
        if (dist <= step) {
          this.lift.x = this.target.x;
          this.lift.y = this.target.y;
          this.target = null;
          this.mode = "walk";
          this.message =
            "平台已对位并锁止。走到入口按 E；上车后按 E 再次操控。";
        } else {
          this.lift.x += (dx / dist) * step;
          this.lift.y += (dy / dist) * step;
        }
      } else {
        const n = Math.hypot(ax, ay) || 1;
        this.lift.x += (ax / n) * 190 * dt;
        this.lift.y += (ay / n) * 190 * dt;
      }
      this.lift.x = Math.max(1025, Math.min(1450, this.lift.x));
      this.lift.y = Math.max(650, Math.min(1120, this.lift.y));
      if (this.support === "lift") {
        this.player.x += this.lift.x - old.x;
        this.player.y += this.lift.y - old.y;
        this.player.vy = 0;
      }
      return;
    }
    const p = this.player,
      previousX = p.x,
      previousY = p.y,
      wasGrounded = !!this.support;
    const fan = this.onFan;
    this.coyote = this.support ? 0.1 : Math.max(0, this.coyote - dt);
    this.jumpBuffer = input.jump ? 0.12 : Math.max(0, this.jumpBuffer - dt);
    p.vx = (Number(!!input.right) - Number(!!input.left)) * 290;
    if (p.vx !== 0) p.facing = Math.sign(p.vx);
    let jumped = false;
    if (this.jumpBuffer > 0 && this.coyote > 0) {
      p.vy = -(fan?.power ?? 650);
      this.support = null;
      this.coyote = 0;
      this.jumpBuffer = 0;
      jumped = true;
      if (fan) {
        this.fanLaunches++;
        this.message =
          fan.id === "lower-fan"
            ? "借助气流升到控制台平台，空中可微调方向。"
            : "借助气流抵达驾驶舱，沿斜吊臂向右前进。";
      }
    }
    p.x = Math.max(p.w / 2, Math.min(WORLD.w - p.w / 2, p.x + p.vx * dt));
    p.vy += 1450 * dt;
    p.y += p.vy * dt;
    this.support = null;
    // Ground adhesion follows the actual segment, including downhill motion.
    // Only adjacent heights are eligible, never snapping to an upper switchback.
    if (wasGrounded && !jumped) {
      const contacts = this.platforms.filter(
        (t) =>
          p.x >= t.x &&
          p.x <= t.x + t.w &&
          Math.abs(surfaceY(t, p.x) - previousY) <=
            Math.abs(p.x - previousX) * 0.8 + 2,
      );
      contacts.sort((a, b) => surfaceY(a, p.x) - surfaceY(b, p.x));
      if (contacts[0]) {
        p.y = surfaceY(contacts[0], p.x);
        p.vy = 0;
        this.support = contacts[0].id;
      }
    }
    if (!this.support && p.vy >= 0) {
      const hit = this.platforms
        .filter(
          (t) =>
            p.x + p.w / 2 > t.x &&
            p.x - p.w / 2 < t.x + t.w &&
            previousY <= surfaceY(t, previousX) + 0.5 &&
            p.y >= surfaceY(t, p.x),
        )
        .sort((a, b) => surfaceY(a, p.x) - surfaceY(b, p.x))[0];
      if (hit) {
        p.y = surfaceY(hit, p.x);
        p.vy = 0;
        this.support = hit.id;
      }
    }
    const standing = this.platforms.find((t) => t.id === this.support);
    const targetAngle = standing
      ? Math.atan2((standing.y2 ?? standing.y) - standing.y, standing.w)
      : 0;
    p.angle += (targetAngle - p.angle) * (1 - Math.exp(-dt * 22));
    if (p.y > WORLD.h + 100) {
      this.falls++;
      this.respawn();
    }
  }
  snapshot() {
    return {
      player: { ...this.player },
      lift: { ...this.lift },
      support: this.support,
      mode: this.mode,
      unlocked: this.unlocked,
      visited: [...this.visited],
      room: this.room,
      falls: this.falls,
      fanLaunches: this.fanLaunches,
      exitReached: this.exitReached,
    };
  }
}
