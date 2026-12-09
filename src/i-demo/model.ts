export type Surface = {
  id: string;
  x: number;
  y: number;
  w: number;
  y2?: number;
  scan?: number;
  branch?: string;
};
export const WORLD = { w: 1600, h: 3330 };
export const ground: Surface = { id: "ground", x: 0, y: 3230, w: 1600 };
export const route: Surface[] = [
  { id: "entry", x: 0, y: 180, w: 180 },
  { id: "entry-slope", x: 180, y: 180, w: 440, y2: 660 },
  { id: "scanner-1", x: 620, y: 660, w: 360 },
  { id: "step-1", x: 1030, y: 940, w: 170, scan: 1 },
  { id: "step-2", x: 820, y: 1260, w: 180, scan: 1 },
  { id: "step-3", x: 560, y: 1580, w: 180, scan: 1 },
  { id: "break-left", x: 600, y: 1900, w: 185 },
  { id: "breakable", x: 785, y: 1900, w: 70 },
  { id: "break-right", x: 855, y: 1900, w: 185 },
  { id: "scanner-2", x: 720, y: 2240, w: 200 },
  { id: "research-step", x: 490, y: 2135, w: 150, scan: 2, branch: "research" },
  {
    id: "analysis-step",
    x: 1000,
    y: 2135,
    w: 150,
    scan: 2,
    branch: "analysis",
  },
  { id: "ecology-step", x: 490, y: 2350, w: 150, scan: 2, branch: "ecology" },
  {
    id: "astronomy-step",
    x: 1000,
    y: 2350,
    w: 150,
    scan: 2,
    branch: "astronomy",
  },
  { id: "base", x: 620, y: 2820, w: 400 },
  { id: "exit-slope", x: 1020, y: 2820, w: 300, y2: 3150 },
  { id: "exit", x: 1320, y: 3150, w: 280 },
  ground,
];
export const doors = [
  { id: "research", name: "实验研究空间", x: 280, y: 2110 },
  { id: "analysis", name: "理论计算空间", x: 1300, y: 2110 },
  { id: "ecology", name: "生命科学空间", x: 280, y: 2470 },
  { id: "astronomy", name: "观测与科学传播空间", x: 1300, y: 2470 },
];
export const surfaceY = (s: Surface, x: number) =>
  s.y + ((s.y2 ?? s.y) - s.y) * Math.max(0, Math.min(1, (x - s.x) / s.w));
export type Input = {
  left?: boolean;
  right?: boolean;
  jump?: boolean;
  smash?: boolean;
};
export class IModel {
  player = { x: 70, y: 180, vx: 0, vy: 0, w: 30, angle: 0, facing: 1 };
  support: string | null = "entry";
  mode: "walk" | "overview" | "select" | "room" | "exit" = "walk";
  scanner1 = false;
  scanner2 = false;
  overviewSeen = false;
  broken = false;
  smashing = false;
  smashDelay = 0;
  branch: string | null = null;
  discovered = new Set<string>();
  visited = new Set<string>();
  room: string | null = null;
  checkpoint = { x: 70, y: 180, support: "entry" };
  message = "从上方入口沿斜坡下行，找到探测器 01。";
  falls = 0;
  jumpBuffer = 0;
  coyote = 0;
  landedSteps = 0;
  branchLanded = false;
  exiting = false;
  atBase = false;
  get frame() {
    if (!this.scanner1) return { x: -50, y: -40, w: 1200, h: 820 };
    if (!this.broken) {
      const ids = ["scanner-1", "step-1", "step-2", "step-3", "breakable"];
      const a = route.find((s) => s.id === ids[this.landedSteps])!,
        b = route.find((s) => s.id === ids[Math.min(4, this.landedSteps + 1)])!;
      return {
        x: Math.min(a.x, b.x) - 125,
        y: a.y - 210,
        w: Math.max(a.x + a.w, b.x + b.w) - Math.min(a.x, b.x) + 250,
        h: b.y - a.y + 325,
      };
    }
    if (!this.scanner2) return { x: 575, y: 1670, w: 490, h: 690 };
    if (this.exiting)
      return this.atBase
        ? { x: 500, y: 2590, w: 1190, h: 760 }
        : { x: 580, y: 2010, w: 520, h: 930 };
    const d = doors.find((d) => d.id === this.branch);
    if (!d) return { x: 570, y: 2010, w: 500, h: 370 };
    const top = Math.min(d.y, 2240) - 210,
      bottom = Math.max(d.y, 2240) + 110;
    return {
      x: Math.min(d.x - 70, 720) - 100,
      y: top,
      w: Math.max(d.x + 70, 920) - Math.min(d.x - 70, 720) + 200,
      h: bottom - top,
    };
  }
  get signalTarget() {
    if (!this.scanner1 || this.exiting) return null;
    if (!this.broken) {
      const s = route.find(
        (s) =>
          s.id ===
          (this.landedSteps < 3 ? `step-${this.landedSteps + 1}` : "breakable"),
      )!;
      return {
        x: s.x + s.w / 2,
        y: s.y,
        label: this.landedSteps < 3 ? "下一处信号" : "下砸平台",
      };
    }
    if (!this.scanner2) return { x: 820, y: 2240, label: "探测器 02" };
    if (!this.branch) return null;
    const d = doors.find((d) => d.id === this.branch)!;
    if (this.visited.has(d.id)) return { x: 820, y: 2240, label: "返回探测器" };
    if (this.branchLanded) return { x: d.x, y: d.y, label: d.name };
    const s = route.find((s) => s.branch === this.branch)!;
    return { x: s.x + s.w / 2, y: s.y, label: "下一处信号" };
  }
  canLand(s: Surface) {
    if (!this.scanner1)
      return ["entry", "entry-slope", "scanner-1"].includes(s.id);
    if (!this.broken) {
      if (s.id.startsWith("break-") || s.id === "breakable")
        return this.landedSteps === 3;
      return (
        ["entry", "entry-slope", "scanner-1"].includes(s.id) ||
        (s.scan === 1 && Number(s.id.slice(-1)) <= this.landedSteps + 1)
      );
    }
    if (!this.scanner2) return s.id === "scanner-2";
    if (this.exiting)
      return ["scanner-2", "base", "exit-slope", "exit", "ground"].includes(
        s.id,
      );
    return (
      s.id === "scanner-2" ||
      s.branch === this.branch ||
      (s.id === this.branch && this.branchLanded)
    );
  }
  get nearScanner1() {
    return this.support === "scanner-1" && Math.abs(this.player.x - 820) < 100;
  }
  get nearScanner2() {
    return this.support === "scanner-2" && Math.abs(this.player.x - 820) < 95;
  }
  get nearDoor() {
    return doors.find(
      (d) => this.support === d.id && Math.abs(this.player.x - d.x) < 65,
    );
  }
  get nearExit() {
    return (
      (this.support === "exit" || this.support === "ground") &&
      this.player.x > 1450
    );
  }
  get surfaces(): Surface[] {
    return [
      ...route.filter(
        (s) =>
          (s.id !== "breakable" || !this.broken) &&
          (s.id !== "scanner-2" || !this.exiting) &&
          (!s.scan || this.discovered.has(s.id)),
      ),
      ...doors.map((d) => ({ id: d.id, x: d.x - 70, y: d.y, w: 140 })),
    ];
  }
  interact() {
    if (this.mode === "room") {
      this.mode = "walk";
      this.room = null;
      return;
    }
    if (this.mode === "overview") {
      this.mode = "select";
      return;
    }
    if (this.mode !== "walk") return;
    if (this.nearScanner1) {
      this.scanner1 = true;
      this.checkpoint = { x: 820, y: 660, support: "scanner-1" };
      this.message =
        "探测器 01 已启动。向右探索；靠近的隐藏台阶会显形，并保持可见。";
      return;
    }
    if (this.nearScanner2) {
      if (!this.broken) {
        this.message =
          "先在上方裂纹平台中央按 X 下砸，再启动探测器 02。R 返回检查点。";
        return;
      }
      this.scanner2 = true;
      this.checkpoint = { x: 820, y: 2240, support: "scanner-2" };
      this.mode = this.overviewSeen ? "select" : "overview";
      this.overviewSeen = true;
      this.message = "选择感兴趣的职业方向，然后靠近扫描台阶。";
      return;
    }
    const door = this.nearDoor;
    if (door) {
      if (!this.scanner2) {
        this.message = "请先启动探测器 02。R 返回检查点。";
        return;
      }
      this.visited.add(door.id);
      this.room = door.id;
      this.mode = "room";
      return;
    }
    if (this.nearExit) {
      if (!this.scanner2) {
        this.message = "本轮机制尚未完成。按 R 回到检查点继续探索。";
        return;
      }
      this.mode = "exit";
    }
  }
  selectBranch(id: string) {
    if (this.mode !== "select" || !doors.some((d) => d.id === id)) return;
    this.branch = id;
    this.branchLanded = false;
    this.exiting = false;
    this.mode = "walk";
    this.message = `扫描方向：${doors.find((d) => d.id === id)!.name}。靠近台阶后显形；已发现路线保持可见。`;
    this.reveal();
  }
  clearBranch() {
    if (this.mode !== "select") return;
    this.branch = null;
    this.branchLanded = false;
    this.mode = "walk";
    this.message = "当前没有选定探索方向。可以按 X 下砸离开，或按 E 再选一个入口。";
  }
  reveal() {
    for (const s of route) {
      if (!s.scan || this.discovered.has(s.id)) continue;
      const enabled =
        s.scan === 1
          ? this.scanner1 && s.id === `step-${this.landedSteps + 1}`
          : this.scanner2 && s.branch === this.branch;
      if (!enabled) continue;
      const dx = Math.max(s.x - this.player.x, 0, this.player.x - s.x - s.w),
        dy = s.y - this.player.y;
      if (Math.hypot(dx, dy) < 155) {
        this.discovered.add(s.id);
        this.message = `发现通路 · ${this.discovered.size} 个台阶已显形`;
      }
    }
  }
  respawn() {
    if (this.broken)
      this.checkpoint = { x: 820, y: 2240, support: "scanner-2" };
    else {
      this.landedSteps = 0;
      for (const id of ["step-1", "step-2", "step-3"])
        this.discovered.delete(id);
    }
    this.branchLanded = false;
    this.exiting = false;
    this.atBase = false;
    Object.assign(this.player, {
      x: this.checkpoint.x,
      y: this.checkpoint.y,
      vx: 0,
      vy: 0,
      angle: 0,
    });
    this.support = this.checkpoint.support;
    this.mode = "walk";
    this.room = null;
    this.smashing = false;
    this.smashDelay = 0;
    this.jumpBuffer = 0;
    this.coyote = 0;
    this.message = "已返回本探测段起点。请逐块落稳探索，不要越过信号视窗边界。";
  }
  step(dt: number, input: Input = {}) {
    if (this.mode !== "walk") return;
    const p = this.player,
      px = p.x,
      py = p.y,
      wasGrounded = !!this.support;
    if (input.jump) this.jumpBuffer = 0.12;
    else this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    this.coyote = this.support ? 0.1 : Math.max(0, this.coyote - dt);
    if (input.smash && !this.smashing && !(this.scanner2 && this.branch && this.support === "scanner-2")) {
      this.smashing = true;
      this.smashDelay = wasGrounded ? 0.16 : 0;
      this.support = null;
      p.vy = wasGrounded ? -370 : 1450;
      this.jumpBuffer = 0;
      this.coyote = 0;
    }
    if (this.smashing) {
      this.smashDelay = Math.max(0, this.smashDelay - dt);
      if (!this.smashDelay) p.vy = Math.max(p.vy, 1450);
    } else if (this.jumpBuffer > 0 && this.coyote > 0) {
      p.vy = -650;
      this.support = null;
      this.jumpBuffer = 0;
      this.coyote = 0;
    }
    p.vx = this.smashing
      ? 0
      : (Number(!!input.right) - Number(!!input.left)) * 290;
    if (p.vx) p.facing = Math.sign(p.vx);
    p.x = Math.max(15, Math.min(WORLD.w - 15, p.x + p.vx * dt));
    this.reveal();
    // Follow visible slopes without treating invisible geometry as a floor.
    if (this.support && p.vy === 0) {
      const candidates = this.surfaces
        .filter(
          (s) =>
            this.canLand(s) &&
            p.x >= s.x &&
            p.x <= s.x + s.w &&
            Math.abs(surfaceY(s, p.x) - py) < 16,
        )
        .sort((a, b) => surfaceY(a, p.x) - surfaceY(b, p.x));
      const s = candidates[0];
      if (s) {
        p.y = surfaceY(s, p.x);
        this.support = s.id;
      } else this.support = null;
    }
    if (!this.support) {
      p.vy += 1450 * dt;
      p.y += p.vy * dt;
      if (p.vy >= 0) {
        const hits = this.surfaces
          .filter(
            (s) =>
              p.x >= s.x &&
              p.x <= s.x + s.w &&
              py <= surfaceY(s, px) + 2 &&
              p.y >= surfaceY(s, p.x),
          )
          .sort((a, b) => surfaceY(a, p.x) - surfaceY(b, p.x));
        for (const s of hits) {
          if (!this.canLand(s)) continue;
          if (s.id === "scanner-2" && this.smashing && this.scanner2 && !this.branch) {
            this.exiting = true;
            this.message = "探测器平台已击碎，沿落点下行至塔底。";
            continue;
          }
          if (
            s.id === "breakable" &&
            this.smashing &&
            this.scanner1 &&
            this.landedSteps === 3
          ) {
            this.broken = true;
            this.message = "裂纹平台已击碎！落到下方探测器，按 E 查看关卡。";
            continue;
          }
          p.y = surfaceY(s, p.x);
          p.vy = 0;
          this.support = s.id;
          if (s.scan === 1 && s.id === `step-${this.landedSteps + 1}`)
            this.landedSteps++;
          if (s.branch === this.branch && s.scan === 2)
            this.branchLanded = true;
          if (s.id === "base" && this.exiting) this.atBase = true;
          this.smashing = false;
          this.smashDelay = 0;
          if (s.id === "breakable")
            this.message = this.scanner1
              ? "站在裂纹中央按 X：小跳后下砸，击碎平台。"
              : "先启动探测器 01，再使用下砸。";
          break;
        }
      }
    }
    const floor = this.surfaces.find((s) => s.id === this.support);
    const target = floor
      ? Math.atan2((floor.y2 ?? floor.y) - floor.y, floor.w)
      : 0;
    p.angle += (target - p.angle) * Math.min(1, dt * 15);
    this.reveal();
    const frame = this.frame;
    if (
      p.x - 15 <= frame.x ||
      p.x + 15 >= frame.x + frame.w ||
      p.y - 48 <= frame.y ||
      p.y >= frame.y + frame.h ||
      p.y > WORLD.h + 200
    ) {
      this.falls++;
      this.respawn();
    }
  }
  snapshot() {
    return {
      player: { ...this.player },
      support: this.support,
      mode: this.mode,
      scanner1: this.scanner1,
      scanner2: this.scanner2,
      broken: this.broken,
      smashing: this.smashing,
      branch: this.branch,
      discovered: [...this.discovered],
      visited: [...this.visited],
      room: this.room,
      falls: this.falls,
      landedSteps: this.landedSteps,
      branchLanded: this.branchLanded,
      exiting: this.exiting,
      frame: { ...this.frame },
      signalTarget: this.signalTarget,
    };
  }
}
