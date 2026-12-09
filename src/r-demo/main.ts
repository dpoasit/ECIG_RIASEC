import { enterAssessmentZone, exposeAssessmentPortals, observeZoneMechanisms } from '../journey/bridge';
enterAssessmentZone('R');
import {
  DemoModel,
  route,
  roof,
  fans,
  doors,
  ground,
  WORLD,
  type Input,
  type Platform,
} from "./model";
import "./style.css";
import { metalRect } from "./materials";
import { drawPlatform, drawDoor, drawFan, drawRobot } from "./module-art";
import { announceLevelComplete } from "../journey/bridge";
import { drawCrane, drawRigging } from "./crane-art";
import {
  userArtReady,
  drawUserScene,
  drawUserLift,
  drawUserFan,
  drawUserRobot,
} from "./user-art";
import { CareerTestPanel } from "./career-minigame-ui";

document.querySelector<HTMLDivElement>("#demo")!.innerHTML = `
<canvas id="world" tabindex="0" aria-label="铸桥港灰盒关卡，方向键移动，空格跳跃，E交互"></canvas>
<header><div><span class="tag">R / ACTIVITY STUDY 01</span><h1>铸桥港 <small>职业空间测试版</small></h1></div><div class="top-actions"><button id="restart">返回检查点</button><button id="pause">暂停</button></div></header>
<section class="objective"><span id="phase">01 / 攀登</span><h2 id="goal">沿桁架向上，抵达控制台</h2><p id="message"></p></section>
<div id="context" class="context"></div>
<section id="crane" class="crane" hidden><div><b>吊车控制</b><span>↑ ↓ ← → 手动移动 · E 锁止</span></div><p>选择职业入口自动对位；机器人需先登上吊运平台才能随行。</p><div class="destinations">${doors.map((d, i) => `<button data-dest="${i}"><small>0${i + 1}</small>${d.name}<span>${d.cluster} · ${i < 2 ? "上层" : "下层"}</span></button>`).join("")}</div><button id="recall">召回 / 返回控制台</button></section>
<section id="overview" class="overlay overview" hidden><div><span class="tag">吊车系统已连接</span><h2>四个入口，由你决定顺序</h2><p>先走上右侧吊运平台，按 E 接管吊车，再选择职业入口。<br>平台锁止后，走到门前按 E 进入。</p><button id="overview-close">返回机器人 · 开始操作</button></div></section>
<section id="room" class="overlay room" hidden role="dialog" aria-modal="true" aria-labelledby="room-title"><div id="career-panel" class="career-shell"></div></section>
<section id="paused" class="overlay" hidden role="dialog" aria-modal="true" aria-label="游戏已暂停"><div><span class="tag">PAUSED</span><h2>旅程已暂停</h2><p>角色、吊车与职业小游戏计时均已暂停。</p><button id="resume">继续探索</button></div></section>
<footer><span id="progress">已探索 0 / 4</span><span class="instructions">A D / ← → 移动　空格跳跃　E 交互　R 返回检查点　Esc 暂停</span><span>独立 Demo · 操作数据后台记录</span></footer>
<div class="touch"><button data-hold="ArrowLeft" aria-label="向左">←</button><button data-hold="ArrowRight" aria-label="向右">→</button><button data-hold="ArrowUp" aria-label="吊车向上">↑</button><button data-hold="ArrowDown" aria-label="吊车向下">↓</button><button id="jump">跳跃</button><button id="interact">交互 E</button></div>`;
const el = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;
const canvas = el<HTMLCanvasElement>("world"),
  ctx = canvas.getContext("2d")!;
const model = new DemoModel();
const keys = new Set<string>();
let jump = false,
  paused = false,
  w = 1280,
  h = 800,
  last = 0,
  accumulator = 0,
  roomShown: string | null = null;
const camera = { x: 450, y: 2230, zoom: 1 };
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
function clearInput() {
  keys.clear();
  jump = false;
}
function setPause(value: boolean) {
  paused = value;
  clearInput();
  el("paused").hidden = !value;
  if (value) el("resume").focus();
  else canvas.focus();
}
function interact() {
  if (paused || model.mode === "room") return;
  clearInput();
  model.interact();
  sync();
}
const careerPanel = new CareerTestPanel(el("career-panel"), () => {
  model.leaveRoom();
  clearInput();
  sync();
  canvas.focus();
});
function sync() {
  const over = model.mode === "overview",
    room = model.mode === "room";
  el("overview").hidden = !over;
  el("room").hidden = !room;
  el("crane").hidden = model.mode !== "crane";
  el("message").textContent = model.message;
  el("phase").textContent = model.unlocked
    ? "02 / 吊运与职业探索"
    : "01 / 攀登";
  el("goal").textContent = model.unlocked
    ? "探索职业入口，或借风登顶沿吊臂离开"
    : "沿斜坡攀登，借第一台风机抵达控制台";
  el("progress").textContent = `已探索 ${model.visited.size} / 4`;
  if (room && model.room !== roomShown) {
    careerPanel.open(model.room ?? "exit");
    roomShown = model.room;
  }
  if (!room && roomShown !== null) {
    careerPanel.abort();
    roomShown = null;
  }
  const hint = model.nearExit
    ? "E · 前往下一关（出口验证）"
    : model.onFan
      ? "空格 · 鼓风机大跳"
      : model.nearDoor
        ? "E · 进入" + model.nearDoor.name
        : model.nearConsole && !model.unlocked
          ? "E · 启动控制台"
          : model.canControl
            ? model.mode === "crane"
              ? "E · 锁止平台，恢复行走"
              : "E · 操控吊车"
            : "空格 · 跳跃";
  el("context").textContent = hint;
  el("context").hidden = paused || room || over;
  for (const button of document.querySelectorAll<HTMLButtonElement>(
    "[data-dest]",
  )) {
    const d = doors[Number(button.dataset.dest)];
    button.classList.toggle("visited", model.visited.has(d.id));
  }
  exposeAssessmentPortals('R', model.unlocked);
  observeZoneMechanisms('R', {craneControl:model.unlocked, liftTarget:model.target?`${model.target.x},${model.target.y}`:null, fanLaunches:model.fanLaunches});
  announceLevelComplete("R", model.exitReached);
}
window.addEventListener(
  "keydown",
  (e) => {
    if (
      e.code === "Space" &&
      (model.mode === "room" || model.mode === "overview")
    ) {
      e.preventDefault();
      return;
    }
    if (e.code === "Escape") {
      e.preventDefault();
      if (model.mode === "room") {
        careerPanel.abort();
        model.leaveRoom();
        clearInput();
        sync();
      } else if (model.mode === "overview") {
        model.interact();
        sync();
      } else setPause(!paused);
      return;
    }
    if (paused || model.mode === "room" || model.mode === "overview") {
      return;
    }
    if (
      [
        "Space",
        "ArrowLeft",
        "ArrowRight",
        "ArrowUp",
        "ArrowDown",
        "KeyA",
        "KeyD",
        "KeyW",
        "KeyS",
        "KeyE",
        "KeyR",
      ].includes(e.code)
    )
      e.preventDefault();
    if (e.code === "Space") {
      if (!e.repeat) jump = true;
      return;
    }
    if (e.code === "KeyE") {
      if (!e.repeat) interact();
      return;
    }
    if (e.code === "KeyR") {
      if (!e.repeat) {
        clearInput();
        model.respawn();
        sync();
      }
      return;
    }
    keys.add(e.code);
  },
  true,
);
window.addEventListener(
  "keyup",
  (e) => {
    keys.delete(e.code);
    if (e.code === "Space" && !paused && model.mode !== "room")
      e.preventDefault();
  },
  true,
);
window.addEventListener("blur", () => {
  setPause(true);
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) setPause(true);
});
el("pause").onclick = () => setPause(true);
el("resume").onclick = () => setPause(false);
el("restart").onclick = () => {
  model.respawn();
  clearInput();
  sync();
  canvas.focus();
};
el("overview-close").onclick = () => {
  model.interact();
  clearInput();
  sync();
  canvas.focus();
};
el("jump").onclick = () => {
  if (!paused) jump = true;
};
el("interact").onclick = interact;
el("recall").onclick = () => {
  model.recall();
  clearInput();
  sync();
  canvas.focus();
};
for (const b of document.querySelectorAll<HTMLButtonElement>("[data-dest]"))
  b.onclick = () => {
    model.travel(Number(b.dataset.dest));
    clearInput();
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
  canvas.style.width = w + "px";
  canvas.style.height = h + "px";
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener("resize", resize);
resize();
function line(
  x: number,
  y: number,
  x2: number,
  y2: number,
  color = "#566168",
  width = 2,
) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}
function rect(
  x: number,
  y: number,
  rw: number,
  rh: number,
  fill: string,
  stroke?: string,
) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, rw, rh);
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, rw, rh);
  }
}
function text(t: string, x: number, y: number, size = 16, color = "#bac4c8") {
  ctx.font = `${size}px sans-serif`;
  ctx.fillStyle = color;
  ctx.fillText(t, x, y);
}
function truss(x: number, y: number, pw: number, _accent = "#849196") {
  drawPlatform(ctx, x, y, pw);
}

function terrain(p: Platform, accent = "#b2bcc0") {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(Math.atan2((p.y2 ?? p.y) - p.y, p.w));
  truss(0, 0, Math.hypot(p.w, (p.y2 ?? p.y) - p.y), accent);
  ctx.restore();
}
let visualTime = 0;
function draw(dt: number) {
  visualTime += dt;
  const over = model.mode === "overview";
  const targetZoom = over
    ? Math.min(w / 2100, h / 2900)
    : Math.max(w / 1280, h / 800);
  const tx = over
    ? 950
    : Math.max(
        w / (2 * targetZoom),
        Math.min(WORLD.w - w / (2 * targetZoom), model.player.x + 95),
      );
  const lookAbove = (h * (h < 520 ? 0.12 : 0.17)) / targetZoom;
  const ty = over
    ? 1380
    : Math.max(
        h / (2 * targetZoom),
        Math.min(WORLD.h - h / (2 * targetZoom), model.player.y - lookAbove),
      );
  const ease = reduced ? 1 : 1 - Math.exp(-dt * 5);
  camera.x += (tx - camera.x) * ease;
  camera.y += (ty - camera.y) * ease;
  camera.zoom += (targetZoom - camera.zoom) * ease;
  // Preserve smooth tracking, but never lose the robot during a long fall.
  if (!over && Math.abs(camera.zoom - targetZoom) < 0.05) {
    const halfView = h / (2 * camera.zoom),
      safeMargin = 110 / camera.zoom;
    camera.y = Math.max(
      model.player.y - halfView + safeMargin,
      Math.min(model.player.y + halfView - safeMargin, camera.y),
    );
  }
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#080d11";
  ctx.fillRect(0, 0, w, h);
  const mist = ctx.createRadialGradient(
    w * 0.55,
    h * 0.4,
    10,
    w * 0.55,
    h * 0.4,
    w * 0.7,
  );
  mist.addColorStop(0, "#101c22");
  mist.addColorStop(1, "#030608");
  ctx.fillStyle = mist;
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);
  // A real landing floor: its painted top uses exactly the collision height.
  const userArt = userArtReady();
  if (userArt) drawUserScene(ctx);
  else {
    metalRect(ctx, 0, ground.y, WORLD.w, 14, "ivory");
    metalRect(ctx, 0, ground.y + 14, WORLD.w, 100, "steel");
    for (let gx = 0; gx < WORLD.w; gx += 120) {
      line(gx, ground.y + 16, gx + 15, ground.y + 90, "#24363e", 2);
    }
    for (const gx of [330, 1050, 1600]) {
      text("← 返回吊车入口", gx, ground.y - 24, 17, "#d5b88d");
    }
    drawCrane(ctx);
    for (const p of roof) terrain(p, "#e7b176");
    for (const p of route)
      terrain(p, p.id === "route-14" ? "#e5a767" : "#a2adb2");
  }
  if (userArt)
    for (const gx of [330, 1050, 1600])
      text("← 返回吊车入口", gx, ground.y - 24, 17, "#d5b88d");
  for (const p of [...route, ...roof].filter((p) => p.y2 !== undefined)) {
    const dir = p.y2! < p.y ? 1 : -1,
      angle = Math.atan2(p.y2! - p.y, p.w);
    ctx.save();
    ctx.translate(p.x + p.w / 2, (p.y + p.y2!) / 2 - 32);
    ctx.rotate(angle + (dir < 0 ? Math.PI : 0));
    line(-22, 0, 22, 0, "#dcc184", 2);
    line(22, 0, 12, -6, "#dcc184", 2);
    line(22, 0, 12, 6, "#dcc184", 2);
    ctx.restore();
  }
  for (const fan of fans) {
    const active = fan.id === "lower-fan" || model.unlocked;
    const wind = ctx.createLinearGradient(0, fan.top, 0, fan.y);
    wind.addColorStop(0, "#8ed4e300");
    wind.addColorStop(1, active ? "#8ed4e324" : "#8ed4e306");
    ctx.fillStyle = wind;
    ctx.fillRect(fan.x - 48, fan.top, 96, fan.y - fan.top);
    if (active)
      for (let i = 0; i < 7; i++) {
        const yy =
          fan.y -
          30 -
          ((i * 73 + (reduced ? 0 : visualTime * 160)) %
            (fan.y - fan.top - 25));
        for (const xx of [fan.x - 25, fan.x + 25]) {
          line(xx, yy + 16, xx, yy, "#85bac480", 2);
          line(xx, yy, xx - 5, yy + 7, "#85bac480", 2);
          line(xx, yy, xx + 5, yy + 7, "#85bac480", 2);
        }
      }
    if (userArt)
      drawUserFan(ctx, fan.x, fan.y, active && !reduced ? visualTime : 0);
    else drawFan(ctx, fan.x, fan.y, active, reduced ? 0 : visualTime);
    text(
      fan.id === "lower-fan"
        ? "风道 01 · 空格大跳"
        : active
          ? "风道 02 · 空格登顶"
          : "风道 02 · 启动控制台后启用",
      fan.x - 75,
      fan.y + 85,
      13,
      "#a9d1d9",
    );
  }
  line(1810, 220, 1810, 120, "#dfb16c", 3);
  line(1810, 122, 1850, 137, "#dfb16c", 4);
  text("下一关 →", 1740, 100, 20, "#ecc98e");
  // One-way platforms are intentional in this blockout; solid side walls come later.
  for (const d of doors) {
    if (!userArt) {
      truss(d.x - 90, d.y, 180);
      drawDoor(
        ctx,
        d.x,
        d.y,
        model.visited.has(d.id),
        d.id === "machine" || d.id === "quality" ? -1 : 1,
      );
    }
    text(d.cluster, d.x - 65, d.y - 161, 13, "#d9b384");
    text(d.name, d.x - 65, d.y - 137, 20);
    if (model.visited.has(d.id))
      text("已探索", d.x - 25, d.y + 58, 14, "#bed2a5");
  }
  if (!userArt) {
    rect(827, 1005, 14, 45, "#65747a");
    ctx.save();
    ctx.translate(845, 1008);
    ctx.rotate(-0.45);
    rect(-28, -14, 56, 22, "#e0ac72", "#f5d2a1");
    ctx.restore();
  }
  text("控制台", 803, 980, 17, "#f4c186");
  const lift = model.lift;
  drawRigging(ctx, lift);
  if (userArt) drawUserLift(ctx, lift.x, lift.y);
  else truss(lift.x - 90, lift.y, 180, "#efb777");
  if (userArt) drawUserRobot(ctx, model.player, visualTime);
  else drawRobot(ctx, model.player, visualTime);
  if (!model.unlocked) {
    text("入口 →", 70, 2390, 18, "#d7ab7b");
  }
  ctx.restore();
}
function frame(now: number) {
  const dt = Math.min((now - last) / 1000 || 0, 0.05);
  last = now;
  careerPanel.tick(dt * 1000, !paused && model.mode === "room");
  if (!paused) {
    accumulator += dt;
    while (accumulator >= 1 / 120) {
      const input: Input = {
        left: keys.has("ArrowLeft") || keys.has("KeyA"),
        right: keys.has("ArrowRight") || keys.has("KeyD"),
        up: keys.has("ArrowUp") || keys.has("KeyW"),
        down: keys.has("ArrowDown") || keys.has("KeyS"),
        jump,
      };
      model.step(1 / 120, input);
      jump = false;
      accumulator -= 1 / 120;
    }
  } else accumulator = 0;
  draw(paused ? 0 : dt);
  sync();
  requestAnimationFrame(frame);
}
// Read-only diagnostics; tests drive the same public keyboard controls as players.
if (new URLSearchParams(location.search).has("qa"))
  Object.defineProperty(window, "rDemoSnapshot", {
    value: () => ({
      ...model.snapshot(),
      camera: { ...camera },
      paused,
      userArtReady: userArtReady(),
      careerRecordCount: careerPanel.recordCount,
    }),
    writable: false,
  });
sync();
canvas.focus();
requestAnimationFrame(frame);
import { mountLevelHud } from '../journey/level-hud';
queueMicrotask(() => {
mountLevelHud('R', () => ({
 hidden: paused || ['room','overview'].includes(model.mode), paused,
 goal: el('goal').textContent ?? '', note: `已进入 ${model.visited.size} / 4 个空间 · 自由探索`,
 action: model.nearExit || model.onFan || model.nearDoor || (model.nearConsole && !model.unlocked) || model.canControl ? el('context').textContent?.replace('（出口验证）','') : '',
 x:model.player.x+90,y:model.player.y-100,camera,
}), key => { if(key==='Escape') setPause(false); else if(key==='KeyR') el('restart').click(); else if(key==='Space') jump=true; else interact(); },()=>setPause(false));
});
