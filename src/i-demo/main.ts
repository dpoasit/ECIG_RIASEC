import { enterAssessmentZone, exposeAssessmentPortals, observeZoneMechanisms } from '../journey/bridge';
enterAssessmentZone('I');
import {
  IModel,
  route,
  doors,
  WORLD,
  surfaceY,
  type Input,
  type Surface,
} from "./model";
import "./style.css";
import { drawTower } from "./tower";
import { background } from "./materials";
import { deck, detector, gate, robot, artReady } from "./art";
import { CareerTestPanel } from "./career-test-ui";
import { announceLevelComplete } from "../journey/bridge";
document.querySelector("#demo")!.innerHTML = `
<canvas id="world" tabindex="0" aria-label="I关灰盒，左右移动，空格跳跃，E探测交互，X下砸"></canvas>
<header class="hud"><small>I / MECHANICS 01</small><h1>探测塔 · 机制测试</h1><p id="goal"></p><p id="message"></p></header>
<div class="actions"><button id="restart">返回检查点 R</button><button id="pause">暂停</button></div>
<div id="hint"></div><div class="touch"><button data-hold="ArrowLeft" aria-label="向左">←</button><button data-hold="ArrowRight" aria-label="向右">→</button><button id="jump">跳跃</button><button id="smash">下砸 X</button><button id="interact">交互 E</button></div>
<footer class="footer"><span id="progress"></span><span>A/D 移动 · 空格跳跃 · E 探测 · X 下砸 · R 返回</span><span>I 类分析测试版 · 数据后台匿名记录</span></footer>
<section id="overview" class="overlay" hidden><div class="panel"><small>探测器 02 / 信号全景</small><h2>四个方向，由你探索</h2><p>两侧各有上下两个职业入口。隐藏台阶不会提前显示；先选择扫描方向，再靠近它们。已发现的通路保持可见，可随时返回探测器切换方向。</p><button id="overview-close">选择扫描方向</button></div></section>
<section id="select" class="overlay" hidden><div class="panel"><h2>选择探测方向</h2><p>选定方向后，靠近台阶让通路显形；这时 X 不会砸开离开平台。返回探测器按 E 可切换方向，或取消方向后再下砸离开。</p><div class="choices">${doors.map((d, i) => `<button data-branch="${d.id}">${d.name}<small>${["左上", "右上", "左下", "右下"][i]} / 分析型职业活动</small></button>`).join("")}</div><p><button id="select-close">取消当前方向，返回平台</button></p></div></section>
<section id="room" class="overlay career-room" hidden role="dialog" aria-modal="true"><div id="career-panel" class="career-shell"></div></section>
<section id="exit" class="overlay" hidden><div class="panel"><h2>已抵达下一关出口</h2><p>探测、下砸与地面出口机制验证完成。此处暂不跳转下一关，R关入口衔接也保留为空。</p><button id="exit-close">继续探索</button></div></section>
<section id="paused" class="overlay" hidden><div class="panel"><h2>已暂停</h2><p>切出窗口会自动暂停，移动按键已释放。</p><button id="resume">继续探索</button></div></section>`;
const el = (id: string) => document.getElementById(id)!;
const canvas = el("world") as HTMLCanvasElement,
  ctx = canvas.getContext("2d")!;
const model = new IModel(),
  keys = new Set<string>();
let jump = false,
  smash = false,
  paused = false,
  w = innerWidth,
  h = innerHeight,
  last = performance.now(),
  acc = 0,
  time = 0,
  roomShown: string | null = null;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches,
  camera = { x: 500, y: 400, zoom: 1 };
function clear() {
  keys.clear();
  jump = false;
  smash = false;
}
function pause(value: boolean) {
  paused = value;
  clear();
  el("paused").hidden = !value;
  if (!value) canvas.focus();
}
function interact() {
  if (paused || model.mode === "room") return;
  clear();
  model.interact();
  sync();
}
const careerPanel = new CareerTestPanel(el("career-panel"), () => {
  model.interact();
  clear();
  sync();
  canvas.focus();
});
function sync() {
  for (const id of ["overview", "select", "room", "exit"])
    el(id).hidden = model.mode !== id;
  el("goal").textContent = !model.scanner1
    ? "沿斜坡下行 → E 启动探测器 01"
    : !model.broken
      ? "探测三个隐藏台阶 → 裂纹平台中央按 X 下砸"
      : !model.scanner2
        ? "落到探测器 02 → 按 E 查看全景"
        : model.branch
          ? "沿选定方向探索 → 返回探测器可切换方向或离开"
          : "选择入口探索；也可直接下砸离开";
  el("message").textContent = model.message;
  el("progress").textContent =
    `发现台阶 ${model.discovered.size} / 7 · 探索入口 ${model.visited.size} / 4 · 匿名记录 ${careerPanel.recordCount}`;
  if (model.mode === "room" && model.room !== roomShown) {
    careerPanel.open(model.room ?? "");
    roomShown = model.room;
  }
  if (model.mode !== "room" && roomShown !== null) {
    careerPanel.abort();
    roomShown = null;
  }
  const hint = model.nearScanner1
    ? "E · 启动探测器 01"
    : model.nearScanner2
      ? model.scanner2
        ? model.branch
          ? "E · 切换或取消方向"
          : "E · 选择方向 / X · 下砸离开"
        : "E · 启动探测器 02"
      : model.nearDoor
        ? "E · 进入" + model.nearDoor.name
        : model.nearExit
          ? "E · 下一关出口（占位）"
          : model.support === "breakable"
            ? "X · 下砸击碎裂纹平台"
            : "空格 · 跳跃 / X · 下砸";
  el("hint").textContent = hint;
  el("hint").hidden = paused || model.mode !== "walk";
  el("smash").hidden = model.scanner2 && !!model.branch;
  for (const b of document.querySelectorAll<HTMLButtonElement>("[data-branch]"))
    b.classList.toggle("visited", model.visited.has(b.dataset.branch!));
  exposeAssessmentPortals('I', model.scanner2);
  observeZoneMechanisms('I', {scanner1:model.scanner1,scanner2:model.scanner2,discovered:model.discovered.size,branch:model.branch});
  announceLevelComplete("I", model.mode === "exit");
}
window.addEventListener(
  "keydown",
  (e) => {
    if (
      [
        "Space",
        "KeyX",
        "KeyE",
        "KeyR",
        "KeyA",
        "KeyD",
        "ArrowLeft",
        "ArrowRight",
        "Escape",
      ].includes(e.code)
    )
      e.preventDefault();
    if (e.code === "Escape" && !e.repeat) {
      if (model.mode === "room") {
        careerPanel.abort();
        model.interact();
        clear();
        sync();
        canvas.focus();
      } else if (model.mode === "select") {
        model.mode = "walk";
        clear();
        sync();
      } else pause(!paused);
      return;
    }
    if (paused) return;
    if (e.code === "KeyR" && !e.repeat) {
      model.respawn();
      clear();
      sync();
      return;
    }
    if (e.code === "KeyE" && !e.repeat) {
      if (model.mode === "room") return;
      interact();
      return;
    }
    if (model.mode !== "walk") return;
    if (e.code === "Space") {
      if (!e.repeat) jump = true;
      return;
    }
    if (e.code === "KeyX") {
      if (!e.repeat) smash = true;
      return;
    }
    keys.add(e.code);
  },
  true,
);
window.addEventListener("keyup", (e) => keys.delete(e.code));
window.addEventListener("blur", () => pause(true));
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause(true);
});
el("pause").onclick = () => pause(true);
el("resume").onclick = () => pause(false);
el("restart").onclick = () => {
  model.respawn();
  clear();
  sync();
  canvas.focus();
};
el("overview-close").onclick = interact;
el("select-close").onclick = () => {
  model.clearBranch();
  clear();
  sync();
  canvas.focus();
};
el("exit-close").onclick = () => {
  model.mode = "walk";
  clear();
  sync();
  canvas.focus();
};
el("jump").onclick = () => {
  if (!paused && model.mode === "walk") jump = true;
};
el("smash").onclick = () => {
  if (!paused && model.mode === "walk") smash = true;
};
el("interact").onclick = interact;
for (const b of document.querySelectorAll<HTMLButtonElement>("[data-branch]"))
  b.onclick = () => {
    model.selectBranch(b.dataset.branch!);
    clear();
    sync();
    canvas.focus();
  };
for (const b of document.querySelectorAll<HTMLButtonElement>("[data-hold]")) {
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId);
    keys.add(b.dataset.hold!);
  };
  b.onpointerup =
    b.onpointercancel =
    b.onlostpointercapture =
      () => keys.delete(b.dataset.hold!);
}
function resize() {
  w = innerWidth;
  h = innerHeight;
  const dpr = Math.min(devicePixelRatio, 2);
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener("resize", resize);
resize();
function line(
  x: number,
  y: number,
  x2: number,
  y2: number,
  color = "#647c92",
  lw = 2,
) {
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}
function box(
  x: number,
  y: number,
  width: number,
  height: number,
  color = "#233448",
) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = "#8ca1b3";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, width, height);
}
function text(
  value: string,
  x: number,
  y: number,
  size = 16,
  color = "#a9c0d5",
) {
  ctx.font = `${size}px sans-serif`;
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}
const appeared = new Map<string, number>();
let brokenAt: number | null = null;
function platform(s: Surface) {
  const a = Math.atan2((s.y2 ?? s.y) - s.y, s.w),
    length = Math.hypot(s.w, (s.y2 ?? s.y) - s.y);
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(a);
  if (s.scan) {
    if (!appeared.has(s.id)) appeared.set(s.id, time);
    ctx.globalAlpha = reduced
      ? 1
      : Math.min(1, (time - appeared.get(s.id)!) * 3 + 0.15);
  }
  deck(
    ctx,
    length,
    s.id === "breakable" || (s.id === "scanner-2" && model.scanner2 && !model.branch),
  );
  if (s.id === "breakable" || (s.id === "scanner-2" && model.scanner2 && !model.branch)) {
    line(25, 0, 40, 10, "#fff0b1", 3);
    line(40, 10, 30, 24, "#fff0b1", 3);
    text("X", length / 2 - 5, -15, 20, "#ffe0a3");
  }
  ctx.restore();
}
function scanner(x: number, y: number, on: boolean, label: string) {
  detector(ctx, x, y, on, reduced ? 0 : time);
  text(label, x - 56, y - 103, 16);
}
function draw(dt: number) {
  time += dt;
  const over = model.mode === "overview",
    f = model.frame;
  const z = over ? Math.min(w / 1800, h / 3550) : Math.max(w / 1280, h / 800);
  const tx = over
    ? 800
    : Math.max(
        w / (2 * z),
        Math.min(WORLD.w - w / (2 * z), model.player.x + 70),
      );
  const ty = over
    ? 1660
    : Math.max(
        h / (2 * z),
        Math.min(WORLD.h - h / (2 * z), model.player.y - (h * 0.15) / z),
      );
  const ease = reduced ? 1 : 1 - Math.exp(-dt * 5);
  camera.x += (tx - camera.x) * ease;
  camera.y += (ty - camera.y) * ease;
  camera.zoom += (z - camera.zoom) * ease;
  if (!over && Math.abs(camera.zoom - z) < 0.05)
    camera.y = Math.max(
      model.player.y - h / (2 * camera.zoom) + 95 / camera.zoom,
      Math.min(
        model.player.y + h / (2 * camera.zoom) - 95 / camera.zoom,
        camera.y,
      ),
    );
  ctx.fillStyle = "#060b12";
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);
  background(ctx);
  drawTower(ctx);
  for (const s of model.surfaces) {
    if (
      !over &&
      model.scanner2 &&
      ((s.scan === 2 && s.branch !== model.branch) ||
        (doors.some((d) => d.id === s.id) && s.id !== model.branch))
    )
      continue;
    platform(s);
  }
  if (model.scanner1 || model.scanner2) {
    const radius = 155;
    ctx.save();
    ctx.setLineDash([5, 15]);
    ctx.strokeStyle = "#80cfff22";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(model.player.x, model.player.y - 10, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  scanner(820, 660, model.scanner1, "探测器 01");
  if (!model.exiting)
    scanner(
      820,
      2240,
      model.scanner2,
      model.scanner2 && !model.branch ? "探测器 02 / X 下砸离开" : "探测器 02",
    );
  for (const d of doors) {
    if (!over && model.scanner2 && d.id !== model.branch) continue;
    gate(ctx, d.x, d.y, d.x < 800, model.visited.has(d.id));
    text(d.name, d.x - 60, d.y - 114, 17);
    if (model.visited.has(d.id))
      text("已探索", d.x - 27, d.y + 48, 13, "#a4cfb7");
  }
  if (model.broken) {
    brokenAt ??= time;
    const t = time - brokenAt;
    if (t < 1.1) {
      for (let i = 0; i < 6; i++) {
        ctx.globalAlpha = 1 - t / 1.1;
        box(
          790 + i * 10 + (i - 2.5) * t * 22,
          1908 + t * t * 130,
          7,
          8,
          "#947f59",
        );
      }
      ctx.globalAlpha = 1;
    }
  }
  text("入口 →", 25, 125, 18);
  text("↓ 跳下台阶，沿地面前往出口", 630, 2748, 17);
  text("下一关 →", 1400, 3095, 20);
  if (!model.broken) text("裂纹平台中央：X 下砸", 710, 1850, 17, "#e1c58e");
  const p = model.player;
  const signal = model.signalTarget;
  if (signal && !over && model.mode === "walk") {
    const dx = signal.x - p.x,
      dy = signal.y - p.y,
      distance = Math.hypot(dx, dy),
      a = Math.atan2(dy, dx),
      pulse = reduced ? 0.5 : (time * 1.8) % 1;
    if (distance > 65) {
      ctx.save();
      ctx.translate(p.x, p.y - 24);
      ctx.rotate(a);
      ctx.strokeStyle = "#9ce0ff";
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        ctx.globalAlpha = 1 - (i + pulse) / 4;
        ctx.beginPath();
        ctx.arc(0, 0, 44 + (i + pulse) * 15, -0.32, 0.32);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.moveTo(78, -7);
      ctx.lineTo(89, 0);
      ctx.lineTo(78, 7);
      ctx.stroke();
      ctx.restore();
      text(
        `${dx > 50 ? "右" : dx < -50 ? "左" : ""}${dy > 50 ? "下" : dy < -50 ? "上" : ""}方 · ${signal.label}`,
        p.x - 65,
        p.y - 88,
        14,
        "#b6e9ff",
      );
      if (distance < 260) {
        ctx.save();
        ctx.globalAlpha = 0.4 + 0.5 * (1 - pulse);
        ctx.strokeStyle = "#a0e3ff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(signal.x, signal.y - 9, 8 + pulse * 16, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }
  if (
    !over &&
    model.mode === "walk" &&
    Math.min(p.x - f.x, f.x + f.w - p.x, p.y - 48 - f.y, f.y + f.h - p.y) < 75
  ) {
    text(
      "信号即将丢失 · 请沿箭头返回路线",
      p.x - 120,
      p.y - 112,
      15,
      "#e4b582",
    );
  }
  robot(ctx, p, time);
  if (model.smashing) {
    line(p.x - 7, p.y - 68, p.x, p.y - 55, "#c4e8ff", 3);
    line(p.x + 7, p.y - 68, p.x, p.y - 55, "#c4e8ff", 3);
  }
  ctx.restore();
}
function frame(now: number) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  careerPanel.tick(dt * 1000, !paused && model.mode === "room");
  if (!paused) {
    acc += dt;
    while (acc >= 1 / 120) {
      const input: Input = {
        left: keys.has("ArrowLeft") || keys.has("KeyA"),
        right: keys.has("ArrowRight") || keys.has("KeyD"),
        jump,
        smash,
      };
      const fallsBefore = model.falls;
      model.step(1 / 120, input);
      if (model.falls !== fallsBefore) clear();
      jump = false;
      smash = false;
      acc -= 1 / 120;
    }
  } else acc = 0;
  draw(paused ? 0 : dt);
  sync();
  requestAnimationFrame(frame);
}
if (new URLSearchParams(location.search).has("qa"))
  Object.defineProperty(window, "iDemoSnapshot", {
    value: () => ({
      ...model.snapshot(),
      camera: { ...camera },
      paused,
      artReady: artReady(),
      careerRecordCount: careerPanel.recordCount,
    }),
    writable: false,
  });
sync();
canvas.focus();
requestAnimationFrame(frame);
import { mountLevelHud } from '../journey/level-hud';
queueMicrotask(() => {
mountLevelHud('I', () => ({
 hidden: paused || model.mode!=='walk', paused,
 goal: el('goal').textContent ?? '', note: model.scanner2 ? (model.branch ? `已进入 ${model.visited.size} / 4 个空间 · 当前扫描方向已选定，返回探测器可切换` : `已进入 ${model.visited.size} / 4 个空间 · 选择方向探索，或下砸离开`) : '靠近探测器启动信号，逐块落稳探索',
 action: model.nearScanner1 || model.nearScanner2 || model.nearDoor || model.nearExit || model.support==='breakable' ? el('hint').textContent?.replace('（占位）','') : '',
 x:model.player.x+90,y:model.player.y-100,camera,
}), key=>{if(key==='Escape') pause(false);else if(key==='KeyR') el('restart').click();else if(key==='KeyX') smash=true;else interact();},()=>pause(false));
});
