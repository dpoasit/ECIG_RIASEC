export const WORLD = { w: 1840, h: 2360 };
export const BOX = { w: 240, h: 350, start: 600, target: 1000 };
export const levels = [2200, 1850, 1500, 1150];
export type Surface = { id: string; x: number; y: number; w: number };
export const platforms: Surface[] = [
  { id: "ground", x: 0, y: 2200, w: 1800 },
  ...levels
    .slice(1)
    .map((y, i) => ({ id: `floor-${i + 1}`, x: 180, y, w: 820 })),
  { id: "upper", x: 1460, y: 720, w: 300 },
  { id: "careers", x: 460, y: 100, w: 1320 },
];
export const fans = levels.map((y, i) => ({
  x: i === 3 ? 900 : 300,
  y,
  power: 1200,
  box: i,
}));
export const finalFan = { x: 1580, y: 720, power: 1560, box: -1 };
export const doors = [
  { x: 620, name: "财务核算空间" },
  { x: 870, name: "统计登记空间" },
  { x: 1120, name: "文书档案空间" },
  { x: 1370, name: "录入操作空间" },
];
export type Input = { left?: boolean; right?: boolean; jump?: boolean };
export class CModel {
  player = { x: 90, y: 2200, vx: 0, vy: 0, facing: 1 };
  boxes = levels.map((y, i) => ({
    id: i,
    x: BOX.start,
    y,
    vy: 0,
    docked: false,
  }));
  support: string | null = "ground";
  held: number | null = null;
  holdSide = -1;
  mode: "walk" | "overview" | "room" | "exit" = "walk";
  overviewSeen = false;
  room: number | null = null;
  visited = new Set<number>();
  checkpoint = { x: 90, y: 2200, support: "ground" };
  message = "靠近集装箱 01，按 E 抓取，再按 → 推开压住的按钮。";
  falls = 0;
  boost = 0;
  time = 0;
  get stacked() {
    return this.boxes.filter((b) => b.docked).length;
  }
  active(i: number) {
    const b = this.boxes[i];
    const buttonX = BOX.start + BOX.w / 2;
    return b.x > buttonX + 20 || b.x + BOX.w < buttonX - 20;
  }
  surfaces(): Surface[] {
    return [
      ...platforms,
      ...this.boxes.map((b) => ({
        id: `box-${b.id}`,
        x: b.x,
        y: b.y - BOX.h,
        w: BOX.w,
      })),
    ];
  }
  nearbyBox() {
    return this.boxes.find(
      (b) =>
        !b.docked &&
        Math.abs(this.player.y - b.y) < 8 &&
        Math.min(
          Math.abs(this.player.x - b.x),
          Math.abs(this.player.x - b.x - BOX.w),
        ) < 70,
    );
  }
  get fan() {
    return [...fans, finalFan].find(
      (f) =>
        (f.box < 0 || this.active(f.box)) &&
        Math.abs(this.player.y - f.y) < 8 &&
        Math.abs(this.player.x - f.x) < 65 &&
        !!this.support,
    );
  }
  interact() {
    if (this.mode !== "walk") return;
    if (this.held !== null) {
      this.held = null;
      this.message = "已松开箱体；可重新抓取继续推拉。";
      return;
    }
    const b = this.nearbyBox();
    if (b && this.support) {
      this.held = b.id;
      this.holdSide = this.player.x < b.x + BOX.w / 2 ? -1 : 1;
      this.player.x = this.holdSide < 0 ? b.x - 20 : b.x + BOX.w + 20;
      this.message = "已抓取：← → 推拉 / E 松开。沿轨道推到右侧虚线位置。";
      return;
    }
    if (this.support === "careers") {
      const index = doors.findIndex((d) => Math.abs(this.player.x - d.x) < 65);
      if (index >= 0) {
        this.room = index;
        this.visited.add(index);
        this.mode = "room";
        return;
      }
      if (this.player.x > 1660) {
        this.mode = "exit";
        this.message = "C 关机械路线完成。下一关衔接待合并时制作。";
        return;
      }
    }
    this.message = "靠近箱体按 E；站在已启动的风口上按空格起跳。";
  }
  resume() {
    this.mode = "walk";
    this.room = null;
  }
  respawn() {
    Object.assign(this.player, {
      x: this.checkpoint.x,
      y: this.checkpoint.y,
      vx: 0,
      vy: 0,
    });
    this.support = this.checkpoint.support;
    this.held = null;
    this.boost = 0;
    this.mode = "walk";
    this.falls++;
    this.message = "返回当前台阶，已堆叠的箱体和风机状态保留。";
  }
  step(dt: number, input: Input = {}) {
    if (this.mode !== "walk") return;
    this.time += dt;
    this.boost = Math.max(0, this.boost - dt);
    const p = this.player,
      axis = Number(!!input.right) - Number(!!input.left);
    if (axis) p.facing = axis;
    if (this.held !== null) {
      const b = this.boxes[this.held];
      if (!this.support || Math.abs(p.y - b.y) > 8) this.held = null;
      else {
        const ready = b.id === 0 || this.boxes[b.id - 1].docked;
        b.x = Math.max(
          450,
          Math.min(ready ? BOX.target : BOX.target - 10, b.x + axis * 160 * dt),
        );
        p.x = this.holdSide < 0 ? b.x - 20 : b.x + BOX.w + 20;
        p.vx = 0;
        if (!ready && b.x >= BOX.target - 10)
          this.message = "下方箱体还未就位，先把上一只箱体推到右侧对齐。";
        if (b.x >= BOX.target) {
          b.docked = true;
          this.held = null;
          this.message = `集装箱 ${b.id + 1} 已堆叠。${b.id === 3 ? "从本层右侧风口跃上箱顶，再向右做远距离跳跃。" : "回到左侧风口，按空格上升。"}`;
        }
        const footSupport = this.surfaces().find(
          (s) =>
            s.id !== `box-${b.id}` &&
            Math.abs(s.y - p.y) < 2 &&
            p.x + 12 > s.x &&
            p.x - 12 < s.x + s.w,
        );
        if (!footSupport) {
          this.held = null;
          this.support = null;
          this.message =
            "离开台阶边缘，已松开箱体。可以从箱体左侧继续推入堆叠位。";
        } else this.support = footSupport.id;
        return;
      }
    }
    if (input.jump && this.support) {
      const f = this.fan;
      p.vy = -(f ? f.power : 760);
      this.support = null;
      if (f) {
        this.boost = 1;
        this.message =
          f.box === 3
            ? "向右调整落点，落在四个箱体的最顶端。"
            : "利用上升气流，空中用方向键调整落点。";
      }
    }
    p.vx = axis * 340;
    let nx = Math.max(20, Math.min(WORLD.w - 20, p.x + p.vx * dt));
    // Solid container sides prevent walking through or pulling the robot into a box.
    for (const b of this.boxes) {
      // The docked base is behind the ground return path in depth.
      // Keep its top surface, but allow the robot to pass in front of it.
      if (b.id === 0 && b.docked) continue;
      const solidBottom = b.y;
      if (p.y > b.y - BOX.h + 2 && p.y - 46 < solidBottom - 2) {
        if (p.x <= b.x - 15 && nx > b.x - 15) nx = b.x - 15;
        if (p.x >= b.x + BOX.w + 15 && nx < b.x + BOX.w + 15)
          nx = b.x + BOX.w + 15;
      }
    }
    p.x = nx;
    const previousY = p.y,
      previousSupport = this.support;
    p.vy += 1600 * dt;
    p.y += p.vy * dt;
    this.support = null;
    if (p.vy >= 0) {
      const landed = this.surfaces()
        .filter(
          (s) =>
            p.x + 12 > s.x &&
            p.x - 12 < s.x + s.w &&
            previousY <= s.y + 1 &&
            p.y >= s.y,
        )
        .sort((a, b) => a.y - b.y)[0];
      if (landed) {
        p.y = landed.y;
        p.vy = 0;
        this.support = landed.id;
        if (previousSupport !== landed.id) {
          if (
            landed.id === "ground" &&
            this.boxes[0].docked &&
            p.x > this.boxes[0].x
          )
            this.message = "回到起点继续";
          if (landed.id === "box-3" && this.stacked === 4)
            this.message = "来到箱顶：走到右边缘，向右起跳到对面风口平台。";
          if (landed.id === "upper")
            this.message = "站上最终风口，按空格升至职业入口平台。";
          if (landed.id === "careers")
            this.message =
              "自由选择感兴趣的职业空间，靠近按 E 进入；也可直接走向右侧出口。";
        }
        if (landed.id.startsWith("floor-") && landed.y < this.checkpoint.y) {
          this.checkpoint = { x: 400, y: landed.y, support: landed.id };
          if (!this.overviewSeen) {
            this.overviewSeen = true;
            this.mode = "overview";
            this.message = "四只集装箱 → 右侧堆叠塔 → 顶部职业平台";
          }
        }
        if (landed.id === "upper" || landed.id === "careers")
          this.checkpoint = {
            x: landed.id === "upper" ? 1510 : 1540,
            y: landed.y,
            support: landed.id,
          };
      }
    }
    if (p.y > WORLD.h || p.x <= 20 || p.x >= WORLD.w - 20) this.respawn();
  }
}
