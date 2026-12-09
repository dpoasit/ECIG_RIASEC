export const WORLD = { w: 3300, h: 1630 };
export const DURATION = 16;
export type Surface = { id: string; x: number; y: number; w: number };
export const start: Surface = { id: "start", x: 50, y: 1420, w: 330 };
export const hub: Surface = { id: "hub", x: 1450, y: 880, w: 400 };
export const relay: Surface = { id: "relay", x: 2005, y: 880, w: 170 };
export const finish: Surface = { id: "finish", x: 3080, y: 1330, w: 180 };
export const hatch: Surface = { id: "hatch", x: 160, y: 180, w: 120 };
export const paths: Surface[][] = [
  [
    [2720, 1330],
    [2500, 1230],
    [2280, 1130],
    [2470, 1010],
    [2680, 900],
    [2450, 790],
    [2220, 720],
    [1990, 790],
  ].map(([x, y], i) => ({ id: `a-${i}`, x: WORLD.w - x - 130, y, w: 130 })),
  [
    [960, 780],
    [740, 660],
    [520, 550],
    [300, 780],
    [500, 1010],
    [280, 1240],
  ].map(([x, y], i) => ({ id: `b-${i}`, x: WORLD.w - x - 130, y, w: 130 })),
];
export const doors = [
  { name: "音乐空间", x: 1380, y: 740, logo: "♪" },
  { name: "绘画空间", x: 1920, y: 740, logo: "◈" },
  { name: "文字空间", x: 1380, y: 1040, logo: "✎" },
  { name: "摄影与影像空间", x: 1920, y: 1040, logo: "◎" },
];
export const lamps = [
  { x: 270, y: 1420 },
  { x: 1650, y: 880 },
  { x: 2100, y: 880 },
];
export type Input = {
  left?: boolean;
  right?: boolean;
  jump?: boolean;
  smash?: boolean;
};
export class AModel {
  player = { x: 220, y: 180, vx: 0, vy: 0, facing: 1 };
  support: string | null = "hatch";
  broken = false;
  hubLit = false;
  secondDone = false;
  active: 0 | 1 | null = null;
  remaining = 0;
  progress = [0, 0];
  mode: "walk" | "overview" | "room" | "exit" = "walk";
  room: number | null = null;
  visited = new Set<number>();
  smashing = false;
  smashDelay = 0;
  falls = 0;
  time = 0;
  message = "左上方入场：按 X 下砸，击碎脚下平台。";
  get alpha() {
    return this.active === null
      ? 0
      : Math.max(0, Math.min(1, this.remaining / DURATION));
  }
  surfaces(): Surface[] {
    return [
      start,
      finish,
      ...(!this.broken
        ? [
            hatch,
            { id: "entry-left", x: 50, y: 180, w: 110 },
            { id: "entry-right", x: 280, y: 180, w: 100 },
          ]
        : []),
      ...(this.hubLit
        ? [
            hub,
            relay,
            ...doors.map((d, i) => ({
              id: `door-${i}`,
              x: d.x - 70,
              y: d.y,
              w: 140,
            })),
          ]
        : [hub]),
      ...(this.active === null ? [] : paths[this.active]),
    ];
  }
  reset() {
    this.active = null;
    this.remaining = 0;
    this.smashing = false;
    this.smashDelay = 0;
    this.room = null;
    this.mode = "walk";
    const s = !this.broken ? hatch : this.hubLit ? relay : start;
    this.player = {
      x: s === hatch ? 220 : s === relay ? lamps[2].x : lamps[0].x,
      y: s.y,
      vx: 0,
      vy: 0,
      facing: 1,
    };
    this.support = s.id;
    this.falls++;
    if (!this.hubLit) this.progress[0] = 0;
    this.progress[1] = 0;
    this.message = !this.broken
      ? "按 X 击碎入口平台后进入关卡。"
      : this.hubLit
        ? "回到第二段路灯，按 E 再次点亮。中央探索进度保留。"
        : "回到起点继续：按 E 重新点亮路灯。";
  }
  interact() {
    if (this.mode !== "walk") return;
    const p = this.player;
    if (
      this.support === "start" &&
      this.broken &&
      Math.abs(p.x - lamps[0].x) < 85
    ) {
      this.active = 0;
      this.remaining = DURATION;
      this.progress[0] = 0;
      this.message = "沿发光平台逐级跳跃，到中央固定平台前不要停留。";
      return;
    }
    if (
      this.support === "relay" &&
      this.hubLit &&
      Math.abs(p.x - lamps[2].x) < 85
    ) {
      this.active = 1;
      this.secondDone = false;
      this.remaining = DURATION;
      this.progress[1] = 0;
      this.message = "第二段已点亮：沿平台上的顺序跳跃，到达右下方出口。";
      return;
    }
    if (
      this.hubLit &&
      this.support === "hub" &&
      Math.abs(p.x - lamps[1].x) < 85
    ) {
      this.mode = "overview";
      return;
    }
    const i = doors.findIndex(
      (d, i) => this.support === `door-${i}` && Math.abs(p.x - d.x) < 65,
    );
    if (i >= 0 && this.hubLit) {
      this.mode = "room";
      this.room = i;
      this.visited.add(i);
      return;
    }
    if (this.support === "finish" && this.secondDone) {
      this.mode = "exit";
      this.message = "A 关机械路线完成，下一关衔接待制作。";
    }
  }
  resume() {
    this.mode = "walk";
    this.room = null;
  }
  step(dt: number, input: Input = {}) {
    if (this.mode !== "walk") return;
    this.time += dt;
    if (this.active !== null) {
      this.remaining = Math.max(0, this.remaining - dt);
      if (this.remaining === 0) {
        this.active = null;
        this.message = "光已熄灭：落地后回到路灯重试。";
      }
    }
    const p = this.player,
      axis = Number(!!input.right) - Number(!!input.left);
    if (axis) p.facing = axis;
    if (input.smash && !this.broken && !this.smashing) {
      this.smashing = true;
      this.smashDelay =
        this.support?.startsWith("entry") || this.support === "hatch"
          ? 0.12
          : 0;
      if (this.support) {
        p.vy = -350;
        this.support = null;
      }
    }
    if (this.smashing) {
      this.smashDelay = Math.max(0, this.smashDelay - dt);
      if (this.smashDelay === 0) p.vy = Math.max(p.vy, 1450);
    }
    if (input.jump && this.support && !this.smashing) {
      p.vy = -760;
      this.support = null;
    }
    p.vx = axis * 340;
    p.x = Math.max(20, Math.min(WORLD.w - 20, p.x + p.vx * dt));
    const oldY = p.y,
      oldSupport = this.support;
    p.vy += 1600 * dt;
    p.y += p.vy * dt;
    this.support = null;
    if (p.vy >= 0) {
      const s = this.surfaces()
        .filter(
          (s) =>
            p.x + 12 > s.x &&
            p.x - 12 < s.x + s.w &&
            oldY <= s.y + 1 &&
            p.y >= s.y,
        )
        .sort((a, b) => a.y - b.y)[0];
      if (s) {
        if (s.id === "hatch" && this.smashing) {
          this.broken = true;
          this.smashing = false;
          p.vy = 500;
          this.message = "落到地面后，靠近第一盏路灯按 E 点亮。";
        } else {
          p.y = s.y;
          p.vy = 0;
          this.support = s.id;
          this.smashing = false;
          if (oldSupport !== s.id) {
            const segment = s.id.startsWith("a-")
              ? 0
              : s.id.startsWith("b-")
                ? 1
                : null;
            if (segment !== null) {
              const index = Number(s.id.slice(2));
              if (index > this.progress[segment]) {
                this.reset();
                this.message = "沿路灯指示依次经过平台，再到达安全区。";
                return;
              }
              this.progress[segment] = Math.max(
                this.progress[segment],
                index + 1,
              );
            }
            if (s.id === "hub" && !this.hubLit) {
              if (this.progress[0] < paths[0].length || this.active !== 0) {
                this.reset();
                return;
              }
              this.hubLit = true;
              this.active = null;
              this.remaining = 0;
              this.mode = "overview";
              this.message =
                "中央路灯已点亮：自由探索四个入口，或直接去右侧路灯继续。";
            }
            if (s.id === "finish" && !this.secondDone) {
              if (this.progress[1] < paths[1].length || this.active !== 1) {
                this.reset();
                return;
              }
              this.secondDone = true;
              this.active = null;
              this.remaining = 0;
              this.message = "到达出口，按 E 前往下一关。";
            }
          }
        }
      }
    }
    if (
      (!this.broken && p.y > 350) ||
      p.y > 1530 ||
      p.x <= 20 ||
      p.x >= WORLD.w - 20
    )
      this.reset();
  }
}
