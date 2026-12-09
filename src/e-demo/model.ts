export const WORLD = { w: 1500, h: 2400 };
export const WIND = { left: 530, right: 690, top: 240, bottom: 2100 };
export const doors = [
  { x: 940, y: 2100, name: "经营管理空间" },
  { x: 940, y: 1660, name: "销售商务空间" },
  { x: 940, y: 1220, name: "传播营销空间" },
  { x: 940, y: 780, name: "创业活动空间" },
];
export const platforms = [
  { x: 0, y: 2100, w: 1500 },
  { x: 710, y: 1660, w: 360 },
  { x: 710, y: 1220, w: 360 },
  { x: 710, y: 780, w: 360 },
  { x: 710, y: 340, w: 360 },
];
export type Input = {
  left?: boolean;
  right?: boolean;
  up?: boolean;
  down?: boolean;
  jump?: boolean;
  smash?: boolean;
};
export class EModel {
  player = { x: 150, y: 300, vy: 0, grounded: true, facing: 1 };
  hatch = false;
  landed = false;
  revealed = false;
  active = false;
  destination: number | null = null;
  private promptDismissed = false;
  time = 0;
  falls = 0;
  mode: "walk" | "overview" | "destination" | "room" | "exit" = "walk";
  room = 0;
  visited = new Set<number>();
  message = "承接 S 关：走到裂纹平台，按 X 下砸。";
  get inWind() {
    return (
      this.active &&
      this.player.x >= WIND.left &&
      this.player.x <= WIND.right &&
      this.player.y >= WIND.top &&
      this.player.y <= WIND.bottom
    );
  }
  resume() {
    this.mode = "walk";
    this.message = this.active
      ? "风道内自动上升；↓ / S 下降，左右移动离开风道。"
      : "站到鼓风机中央，按 E 启动。";
  }
  reset() {
    this.active = false;
    this.destination = null;
    this.promptDismissed = false;
    this.player = {
      x: this.landed ? 610 : 150,
      y: this.landed ? 2100 : 300,
      vy: 0,
      grounded: true,
      facing: 1,
    };
    this.mode = "walk";
  }
  interact() {
    if (this.mode !== "walk") return;
    const p = this.player;
    if (
      this.landed &&
      Math.abs(p.x - 610) < 100 &&
      p.y >= WIND.top && p.y <= WIND.bottom
    ) {
      this.mode = "destination";
      return;
    }
    for (let i = 0; i < doors.length; i++) {
      const d = doors[i];
      if (Math.abs(p.x - d.x) < 65 && Math.abs(p.y - d.y) < 12 && p.grounded) {
        this.room = i;
        this.visited.add(i);
        this.mode = "room";
        return;
      }
    }
    if (p.grounded && Math.abs(p.x - 950) < 80 && Math.abs(p.y - 340) < 12) {
      this.mode = "exit";
    }
  }
  chooseDestination(index: number) {
    if (this.mode !== 'destination' || !Number.isInteger(index) || index < 0 || index > 4) return;
    this.destination = index;
    this.active = true;
    this.promptDismissed = false;
    this.mode = 'walk';
    this.player.vy = 0;
    this.message = `风道前往${index === 4 ? '顶部出口' : doors[index].name}；到达高度后向右移动落到平台。`;
  }
  cancelDestination() {
    if (this.mode !== 'destination') return;
    this.mode = 'walk';
    this.promptDismissed = true;
  }
  step(dt: number, i: Input) {
    if (this.mode !== "walk") return;
    this.time += dt;
    const p = this.player;
    const dx = Number(!!i.right) - Number(!!i.left);
    if (dx) p.facing = dx;
    p.x = Math.max(25, Math.min(1475, p.x + dx * 260 * dt));
    const inShaft = p.x >= WIND.left && p.x <= WIND.right && p.y >= WIND.top && p.y <= WIND.bottom;
    if (!inShaft) {
      this.active = false;
      this.destination = null;
      this.promptDismissed = false;
    } else if (this.landed && this.revealed && !this.active && !this.promptDismissed && p.y < WIND.bottom - 40) {
      this.mode = 'destination';
      p.vy = 0;
      return;
    }
    if (i.smash && !this.landed && p.x >= 260 && p.x <= 420) {
      this.hatch = true;
      p.grounded = false;
      p.vy = 850;
      this.message = "沿地面向右走，到鼓风机中央查看全貌。";
    }
    if (i.jump && p.grounded) {
      p.vy = -540;
      p.grounded = false;
    }
    const oldY = p.y;
    const targetY = this.destination === null ? WIND.top : (this.destination === 4 ? 340 : doors[this.destination].y) - 100;
    if (this.inWind) {
      p.vy = i.down ? 310 : Math.sign(targetY - p.y) * 310;
      p.grounded = false;
      this.message = "到达所选高度后向右落到入口平台；E 可重新选择目的地。";
    } else {
      p.vy += 1450 * dt;
      if (i.smash && !p.grounded) p.vy = Math.max(p.vy, 850);
    }
    p.y += p.vy * dt;
    if (this.inWind && !i.down && (oldY - targetY) * (p.y - targetY) <= 0) {
      p.y = targetY;
      p.vy = 0;
    }
    p.grounded = false;
    if (
      this.active &&
      p.x >= WIND.left &&
      p.x <= WIND.right &&
      p.y < WIND.top
    ) {
      p.y = 240;
      p.vy = 0;
    }
    const surfaces = [
      ...platforms,
      { x: 60, y: 300, w: 200 },
      { x: 420, y: 300, w: 140 },
      ...(!this.hatch ? [{ x: 260, y: 300, w: 160 }] : []),
    ];
    if (p.vy >= 0)
      for (const s of surfaces) {
        if (
          p.x >= s.x &&
          p.x <= s.x + s.w &&
          oldY <= s.y + 0.01 &&
          p.y >= s.y
        ) {
          p.y = s.y;
          p.vy = 0;
          p.grounded = true;
          break;
        }
      }
    if (p.grounded && p.y === 2100) this.landed = true;
    if (
      this.landed &&
      !this.revealed &&
      Math.abs(p.x - 610) < 80 &&
      p.y > 2040
    ) {
      this.revealed = true;
      this.mode = "overview";
      this.message = "四层职业入口可自由选择；最上层为最终结算入口。";
    }
    if (p.y > 2300) {
      this.falls++;
      this.reset();
    }
  }
}
