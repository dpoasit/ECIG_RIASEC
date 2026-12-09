import { enterAssessmentZone, exposeAssessmentPortals, observeZoneMechanisms } from '../journey/bridge';
enterAssessmentZone('A');
import "./style.css";
import './hud.css';
import { aHudState } from './hud';
import { announceLevelComplete } from "../journey/bridge";
import { deck as artDeck, lantern, ring, gate, robot, artReady } from "./art";
import {
  AModel,
  WORLD,
  DURATION,
  paths,
  doors,
  lamps,
  hatch,
  hub,
  start,
  relay,
  finish,
} from "./model";
import { CareerTestPanel } from "./career-test-ui";
document.querySelector("#app")!.innerHTML = `
  <canvas aria-label="A关限时光路游戏场景"></canvas>
  <div id="exploration-hud">
  <header class="a-hud-header"><div class="a-hud-heading"><strong><b>04</b> / A — ARTISTIC</strong><span>艺术型 · 金色剧场</span><p id="a-goal"></p></div><button id="pause" aria-label="暂停"><kbd>Esc</kbd> <span id="pause-label">暂停</span></button></header>
  <div id="clock" hidden><b></b><div><i></i></div></div>
  <footer class="a-hud-footer"><div class="a-controls"><kbd>A</kbd><kbd>D</kbd><span>移动</span><kbd>Space</kbd><span>跳跃</span></div><p id="message"></p></footer>
  <button id="interaction-hint" hidden><kbd></kbd><span></span></button>
  </div>
  <div class="touch"><div><button data-key="ArrowLeft">←</button><button data-key="ArrowRight">→</button></div><div><button data-key="KeyX">X</button><button data-key="KeyE">E</button><button data-key="Space">跳跃</button></div></div>
  <section id="system-dialog" role="dialog" aria-modal="true" hidden><article><small>A / LIGHT & RHYTHM</small><h1></h1><p></p><button id="resume">继续探索</button><div class="a-menu-actions"><button id="map">全貌</button><button id="fullscreen">全屏</button><button id="checkpoint">返回检查点</button><button data-a-journey="map">关卡选择</button><button data-a-journey="leave">返回旅程首页</button></div><details class="a-menu-help"><summary>操作说明</summary><p>A / D 或 ← / → 移动；空格跳跃；X 下砸；E 点灯或进入空间；R 返回检查点；Esc 暂停或返回。<br>职业空间可以自由选择，不必全部进入。光路熄灭后可以返回本段路灯重试。</p></details></article></section>
  <section id="room" class="career-room" role="dialog" aria-modal="true" hidden><div id="career-panel" class="career-shell"></div></section>`;
const canvas = document.querySelector("canvas")!,
  c = canvas.getContext("2d")!,
  model = new AModel(),
  keys = new Set<string>();
const dialog = document.querySelector<HTMLElement>("#system-dialog")!,
  roomOverlay = document.querySelector<HTMLElement>("#room")!,
  clock = document.querySelector<HTMLElement>("#clock")!;
let w = innerWidth,
  h = innerHeight,
  dpr = Math.min(devicePixelRatio, 2),
  paused = false,
  map = false,
  jump = false,
  smash = false,
  overview = 0,
  lastMode = "",
  lastDialog = "",
  roomShown: number | null = null;
const camera = { x: 450, y: 330, zoom: Math.max(w / 1280, h / 800) };
function resize() {
  w = innerWidth;
  h = innerHeight;
  dpr = Math.min(devicePixelRatio, 2);
  canvas.width = w * dpr;
  canvas.height = h * dpr;
}
resize();
addEventListener("resize", resize);
function clear() {
  keys.clear();
  jump = false;
  smash = false;
}
function resume() {
  paused = false;
  map = false;
  model.resume();
  clear();
  (document.activeElement as HTMLElement)?.blur();
}
const careerPanel = new CareerTestPanel(
  document.querySelector<HTMLElement>("#career-panel")!,
  resume,
);
function escape() {
  if (map) map = false;
  else if (model.mode === "room") {
    careerPanel.abort();
    resume();
  } else if (model.mode === "overview") resume();
  else paused = !paused;
  clear();
}
function press(code: string) {
  if (code === "Escape") {
    escape();
    return;
  }
  if (paused || map || model.mode !== "walk") return;
  if (code === "Space") jump = true;
  else if (code === "KeyX") smash = true;
  else if (code === "KeyE") model.interact();
  else if (code === "KeyR") {
    model.reset();
    clear();
  } else keys.add(code);
}
addEventListener("keydown", (e) => {
  if (
    [
      "ArrowLeft",
      "ArrowRight",
      "ArrowUp",
      "ArrowDown",
      "Space",
      "KeyA",
      "KeyD",
      "KeyX",
      "KeyE",
      "KeyR",
      "Escape",
    ].includes(e.code)
  ) {
    e.preventDefault();
    if (!e.repeat) press(e.code);
  }
});
addEventListener("keyup", (e) => keys.delete(e.code));
addEventListener("blur", () => {
  paused = true;
  careerPanel.stopAudio();
  clear();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    paused = true;
    careerPanel.stopAudio();
    clear();
  }
});
document.querySelector("#pause")!.addEventListener("click", () => {
  escape();
  (document.activeElement as HTMLElement)?.blur();
});
document.querySelector("#map")!.addEventListener("click", () => {
  map = !map;
  paused = false;
  clear();
  (document.activeElement as HTMLElement)?.blur();
});
document.querySelector('#checkpoint')!.addEventListener('click', () => { model.reset(); paused = false; map = false; clear(); });
document.querySelector('#interaction-hint')!.addEventListener('click', () => { const action = aHudState(model).action; if (action) press(action.key); (document.activeElement as HTMLElement)?.blur(); });
for (const button of document.querySelectorAll<HTMLButtonElement>('[data-a-journey]')) {
  button.addEventListener('click', () => {
    const action = button.dataset.aJourney;
    if (window.parent !== window) window.parent.postMessage({ type: 'seeking-light:a-menu', action }, location.origin);
    else location.href = action === 'map' ? '/?levels=1' : '/';
  });
}
document.querySelector("#resume")!.addEventListener("click", () => { if(paused && model.mode === 'room'){paused=false;clear();}else resume(); });
document.querySelector("#fullscreen")!.addEventListener("click", async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    model.message = "当前浏览器未开放系统全屏，仍保持全窗口显示。";
  }
  (document.activeElement as HTMLElement)?.blur();
});
for (const b of document.querySelectorAll<HTMLButtonElement>("[data-key]")) {
  b.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    press(b.dataset.key!);
  });
  for (const name of ["pointerup", "pointercancel", "lostpointercapture"])
    b.addEventListener(name, () => keys.delete(b.dataset.key!));
}
function line(
  x: number,
  y: number,
  x2: number,
  y2: number,
  color = "#889291",
  width = 2,
) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x2, y2);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
function text(t: string, x: number, y: number, size = 15, color = "#b6bfbd") {
  c.font = `${size}px system-ui`;
  c.textAlign = "center";
  c.fillStyle = color;
  c.fillText(t, x, y);
}
function rect(
  x: number,
  y: number,
  w: number,
  h: number,
  color = "#172024",
  edge = "#9aa8a7",
) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
  c.strokeStyle = edge;
  c.lineWidth = 2;
  c.strokeRect(x, y, w, h);
}
function circle(x: number, y: number, r: number, color = "#adab8c") {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.strokeStyle = color;
  c.lineWidth = 3;
  c.stroke();
}
function deck(s: { x: number; y: number; w: number }, on = true) {
  artDeck(c, s, on);
}
function lamp(i: number, on: boolean) {
  const l = lamps[i];
  lantern(c, l.x, l.y, on, model.time);
}
function draw() {
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.fillStyle = "#080d10";
  c.fillRect(0, 0, w, h);
  c.translate(w / 2, h / 2);
  c.scale(camera.zoom, camera.zoom);
  c.translate(-camera.x, -camera.y);
  line(30, 1530, WORLD.w - 30, 1530, "#26383d", 3);
  text("跌落后返回本段路灯重试", 820, 1570, 16, "#536869");
  if (model.hubLit) {
    c.save();
    c.globalAlpha = model.mode === "overview" ? Math.min(1, overview / 1.1) : 1;
    ring(c, 1650, 840);
    c.restore();
  }
  if (!model.broken) {
    deck({ x: 50, y: 180, w: 110 });
    deck({ x: 280, y: 180, w: 100 });
    deck(hatch);
    line(200, 180, 224, 192, "#e2cc85");
    line(224, 192, 214, 200, "#e2cc85");
  }
  deck(start);
  lamp(0, model.active === 0);
  deck(hub);
  if (!model.hubLit) text("中央固定平台", 1650, 921, 15);
  if (model.hubLit) {
    lamp(1, true);
    deck(relay);
    lamp(2, model.active === 1);
    for (let i = 0; i < doors.length; i++) {
      const d = doors[i];
      deck({ x: d.x - 70, y: d.y, w: 140 });
      gate(c, d.x, d.y, d.x > 1650, model.visited.has(i));
      c.fillStyle = "#080d10e8";
      c.fillRect(d.x - 62, d.y - 142, 124, 27);
      text(d.name, d.x, d.y - 123, 15);
      if (model.visited.has(i)) text('● 已进入', d.x, d.y + 45, 12);
    }
  }
  if (model.active !== null) {
    const seg = model.active,
      route = paths[seg];
    c.save();
    c.globalAlpha = 0.08 + 0.92 * model.alpha;
    for (let i = 0; i < route.length; i++) {
      deck(route[i]);
      text(`0${i + 1}`, route[i].x + 65, route[i].y - 14, 13, "#ddcf8b");
    }
    c.restore();
    const next = route[model.progress[seg]];
    if (next) {
      const x = next.x + 65,
        y = next.y - 50;
      c.globalAlpha = 0.7 + 0.3 * Math.sin(model.time * 5);
      line(x - 8, y - 8, x, y, "#f4d887");
      line(x, y, x + 8, y - 8, "#f4d887");
      c.globalAlpha = 1;
    }
  }
  deck(finish, model.secondDone);
  text('下一关出口', 3170, 1280, 18);
  robot(c, model.player, model.time);
  if (model.smashing)
    line(
      model.player.x,
      model.player.y + 4,
      model.player.x,
      model.player.y + 24,
      "#efd99a",
      3,
    );
}
function ui() {
  const hud = aHudState(model);
  const explorationHud = document.querySelector<HTMLElement>('#exploration-hud')!;
  explorationHud.hidden = paused || model.mode === 'room' || model.mode === 'exit';
  document.querySelector('#a-goal')!.textContent = hud.goal;
  document.querySelector('.a-controls')!.classList.toggle('dimmed', model.broken && model.time > 12);
  document.querySelector('#pause-label')!.textContent = map ? '返回' : '暂停';
  document.querySelector("#message")!.textContent = map
    ? "全貌预览 · Esc 返回探索"
    : model.mode === "overview"
      ? "职业圆环已点亮 · 正在展示全貌（Esc 跳过）"
      : hud.note;
  const prompt = document.querySelector<HTMLButtonElement>('#interaction-hint')!;
  const action = hud.action;
  prompt.hidden = !action || paused || map || model.mode !== 'walk';
  if (action && !prompt.hidden) {
    const x = w / 2 + (action.x - camera.x) * camera.zoom;
    const y = h / 2 + (action.y - camera.y) * camera.zoom;
    prompt.hidden = x < 0 || x > w || y < 0 || y > h;
    prompt.querySelector('kbd')!.textContent = action.key === 'KeyX' ? 'X' : 'E';
    prompt.querySelector('span')!.textContent = action.label;
    const half = Math.min(160, prompt.offsetWidth / 2 + 16);
    prompt.style.left = `${Math.max(half, Math.min(w - half, x))}px`;
    prompt.style.top = `${Math.max(175, Math.min(h - 90, y))}px`;
  }
  clock.hidden = model.active === null;
  if (model.active !== null) {
    clock.querySelector("b")!.textContent =
      `光路 ${model.active + 1} · ${model.remaining.toFixed(1)} 秒`;
    clock.querySelector("i")!.style.width =
      `${(100 * model.remaining) / DURATION}%`;
    clock.classList.toggle("urgent", model.remaining < 5);
  }
  const state = paused ? "pause" : model.mode === "exit" ? "exit" : "";
  dialog.hidden = !state;
  document.querySelector<HTMLElement>('.a-menu-actions')!.hidden = state !== 'pause';
  document.querySelector<HTMLElement>('.a-menu-help')!.hidden = state !== 'pause';
  roomOverlay.hidden = model.mode !== "room";
  if (model.mode === "room" && model.room !== roomShown) {
    careerPanel.open(model.room ?? -1);
    roomShown = model.room;
  }
  if (model.mode !== "room" && roomShown !== null) {
    careerPanel.abort();
    roomShown = null;
  }
  if (state !== lastDialog) {
    lastDialog = state;
    if (state) {
      dialog.querySelector("h1")!.textContent =
        state === "pause" ? "探索已暂停" : "光路挑战完成";
      dialog.querySelector("p")!.textContent =
        state === "pause"
          ? "倒计时与物理均已暂停，继续后回到当前位置。"
          : "两段光路已经连接。可以继续旅程，也可以回到出口平台。";
      document.querySelector("#resume")!.textContent =
        state === "exit" ? "返回出口平台" : "继续探索";
    }
  }
  exposeAssessmentPortals('A', model.hubLit);
  observeZoneMechanisms('A', {entryHatch:model.broken,centralLamp:model.hubLit,activeLamp:model.active,secondRouteFinished:model.secondDone});
  announceLevelComplete("A", model.mode === "exit");
}
let last = performance.now(),
  acc = 0;
function frame(now: number) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  careerPanel.tick(dt * 1000, !paused && model.mode === "room");
  if (lastMode !== model.mode) {
    if (model.mode === "overview") {
      overview = 0;
      clear();
    }
    if (model.mode !== "walk") clear();
    lastMode = model.mode;
  }
  if (!paused && !map) {
    if (model.mode === "overview") {
      overview += dt;
      if (overview > 6) model.resume();
    }
    acc += dt;
    while (acc >= 1 / 120) {
      model.step(1 / 120, {
        left: keys.has("ArrowLeft") || keys.has("KeyA"),
        right: keys.has("ArrowRight") || keys.has("KeyD"),
        jump,
        smash,
      });
      jump = false;
      smash = false;
      acc -= 1 / 120;
    }
  } else {
    acc = 0;
    jump = false;
    smash = false;
  }
  const show = model.mode === "overview",
    z = map
      ? Math.min(w / 3500, (h - 140) / 1800)
      : show
        ? Math.min(w / 1350, (h - 180) / 1280)
        : Math.max(w / 1280, h / 800),
    tx = map
      ? 1650
      : show
        ? 1650
        : Math.max(
            w / (2 * z) - 30,
            Math.min(
              WORLD.w - w / (2 * z) + 30,
              model.player.x + model.player.facing * 80,
            ),
          ),
    ty = map ? 820 : show ? 900 : model.player.y - 135,
    k = 1 - Math.exp(-dt * (show || map ? 2.5 : 5));
  camera.x += (tx - camera.x) * k;
  camera.y += (ty - camera.y) * k;
  camera.zoom += (z - camera.zoom) * k;
  draw();
  ui();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
if (new URLSearchParams(location.search).has("qa"))
  Object.assign(window, {
    aDemoSnapshot: () => ({
      player: { ...model.player },
      support: model.support,
      broken: model.broken,
      hubLit: model.hubLit,
      active: model.active,
      remaining: model.remaining,
      progress: [...model.progress],
      mode: model.mode,
      visited: [...model.visited],
      falls: model.falls,
      secondDone: model.secondDone,
      artReady: artReady(),
      careerRecordCount: careerPanel.recordCount,
      paused,
      camera: { ...camera },
    }),
    aDemoOpenCareer: (index: number) => {
      if (!Number.isInteger(index) || index < 0 || index >= doors.length)
        return;
      model.mode = "room";
      model.room = index;
    },
  });
