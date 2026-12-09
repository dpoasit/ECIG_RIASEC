import { enterAssessmentZone, exposeAssessmentPortals, observeZoneMechanisms } from '../journey/bridge';
enterAssessmentZone('S');
import "./style.css";
import { createArt } from "./art";
import { SModel, WORLD, track, GAP1, GAP2, doors, type Actor } from "./model";
import { CareerTestPanel } from "./career-test-ui";
import { announceLevelComplete } from "../journey/bridge";
document.querySelector("#app")!.innerHTML =
  `<canvas aria-label="S关协作测试"></canvas><header><strong>寻光 / S</strong><span>回声伙伴 · 机械测试</span><nav><button id="map">全貌</button><button id="full">全屏</button><button id="pause">暂停</button></nav></header><aside id="echo"></aside><footer><p id="message"></p><small>← → / A D 移动　↑ ↓ / W S 攀梯　空格 跳跃　X 下砸　E 互动 / 进入　R 重试　Esc 暂停　·　S 类测试后台匿名记录</small></footer><div class="touch"><div><button data-key="ArrowLeft">←</button><button data-key="ArrowRight">→</button><button data-key="ArrowUp">↑</button><button data-key="ArrowDown">↓</button></div><div><button data-key="KeyX">X</button><button data-key="KeyE">E</button><button data-key="Space">跳跃</button></div></div><section id="system-dialog" role="dialog" aria-modal="true" hidden><article><small>S / ECHO COMPANION</small><h1></h1><p></p><button id="resume">继续探索</button></article></section><section id="room" class="career-room" role="dialog" aria-modal="true" hidden><div id="career-panel" class="career-shell"></div></section>`;
const canvas = document.querySelector("canvas")!,
  c = canvas.getContext("2d")!,
  m = new SModel(),
  keys = new Set<string>();
const art = createArt(c);
const dialog = document.querySelector<HTMLElement>("#system-dialog")!,
  roomOverlay = document.querySelector<HTMLElement>("#room")!;
document.querySelector("header span")!.textContent = "回声伙伴 · 青绿环庭";
let w = innerWidth,
  h = innerHeight,
  dpr = Math.min(devicePixelRatio, 2),
  paused = false,
  map = new URLSearchParams(location.search).has("art"),
  jump = false,
  smash = false,
  overview = 0,
  oldMode = "",
  oldDialog = "",
  roomShown: number | null = null;
const camera = { x: 480, y: 1430, zoom: Math.max(w / 1280, h / 800) };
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
  m.resume();
  clear();
  (document.activeElement as HTMLElement)?.blur();
}
const careerPanel = new CareerTestPanel(
  document.querySelector<HTMLElement>("#career-panel")!,
  resume,
);
function escape() {
  if (map) map = false;
  else if (m.mode === "room") {
    careerPanel.abort();
    resume();
  } else if (m.mode === "overview") resume();
  else paused = !paused;
  clear();
}
function press(k: string) {
  if (k === "Escape") {
    escape();
    return;
  }
  if (paused || map || m.mode !== "walk") return;
  if (k === "Space") jump = true;
  else if (k === "KeyX") smash = true;
  else if (k === "KeyE") m.interact();
  else if (k === "KeyR") {
    m.reset();
    clear();
  } else keys.add(k);
}
addEventListener("keydown", (e) => {
  if (
    [
      "ArrowLeft",
      "ArrowRight",
      "ArrowUp",
      "ArrowDown",
      "KeyA",
      "KeyD",
      "KeyW",
      "KeyS",
      "Space",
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
  clear();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    paused = true;
    clear();
  }
});
document.querySelector("#pause")!.addEventListener("click", () => {
  escape();
  (document.activeElement as HTMLElement)?.blur();
});
document.querySelector("#map")!.addEventListener("click", () => {
  map = !map;
  clear();
  (document.activeElement as HTMLElement)?.blur();
});
document.querySelector("#resume")!.addEventListener("click", () => { if(paused && m.mode === 'room'){paused=false;clear();}else resume(); });
document.querySelector("#full")!.addEventListener("click", async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    m.message = "浏览器暂不支持系统全屏，仍保持全窗口显示。";
  }
  (document.activeElement as HTMLElement)?.blur();
});
for (const b of document.querySelectorAll<HTMLButtonElement>("[data-key]")) {
  b.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    press(b.dataset.key!);
  });
  for (const ev of ["pointerup", "pointercancel", "lostpointercapture"])
    b.addEventListener(ev, () => keys.delete(b.dataset.key!));
}
function line(
  x: number,
  y: number,
  x2: number,
  y2: number,
  color = "#71888c",
  width = 2,
) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x2, y2);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
function text(t: string, x: number, y: number, size = 15, color = "#b8cbc6") {
  c.font = `${size}px system-ui`;
  c.textAlign = "center";
  c.fillStyle = color;
  c.fillText(t, x, y);
}
function circle(x: number, y: number, r: number, color = "#a7cdb6") {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.strokeStyle = color;
  c.lineWidth = 2;
  c.stroke();
}
function deck(x: number, y: number, w: number) {
  art.deck(x, y, w);
}
function arc(
  front: boolean,
  from: number,
  to: number,
  color: string,
  width: number,
) {
  c.beginPath();
  for (let s = from; s <= to; s += 5) {
    const p = track(s, front);
    if (s === from) c.moveTo(p.x, p.y);
    else c.lineTo(p.x, p.y);
  }
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
function bridge(first: boolean) {
  const range = first ? GAP1 : [1310, 1710],
    amount = first ? m.bridge1 : m.bridge2;
  const pos = (s: number) => {
    const back = track(s),
      front = track(s, true);
    return {
      x: back.x,
      y: first
        ? (back.y + 45) * (1 - amount) + front.y * amount
        : (front.y - 82) * (1 - amount) + back.y * amount,
    };
  };
  c.beginPath();
  const p = pos(range[0]);
  c.moveTo(p.x, p.y);
  for (let s = range[0]; s <= range[1]; s += 5) {
    const p = pos(s);
    c.lineTo(p.x, p.y);
  }
  for (let s = range[1]; s >= range[0]; s -= 5) {
    const p = pos(s);
    c.lineTo(p.x, p.y + (first ? 66 : 38));
  }
  c.closePath();
  const paint = c.createLinearGradient(p.x, p.y, p.x + 400, p.y + 60);
  paint.addColorStop(0, "#8eac70");
  paint.addColorStop(0.55, amount === 1 ? "#5f8245" : "#617552");
  paint.addColorStop(1, "#314e38");
  c.fillStyle = paint;
  c.fill();
  c.strokeStyle = "#dbd18e";
  c.lineWidth = 1.8;
  c.stroke();
}
function bot(a: Actor, buddy: boolean) {
  const drop =
    m.mode === "failure" && m.failedActor === (buddy ? "buddy" : "player")
      ? (1 - m.failureLeft / 0.7) * 240
      : 0;
  c.save();
  c.translate(a.x, a.y + drop);
  if (buddy) {
    art.companion(a.facing, m.time);
    text("同伴 · +1s", 0, -51, 12);
  } else {
    art.robot(a.facing);
  }
  c.restore();
}
function draw() {
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.fillStyle = "#050b0b";
  c.fillRect(0, 0, w, h);
  c.translate(w / 2, h / 2);
  c.scale(camera.zoom, camera.zoom);
  c.translate(-camera.x, -camera.y);
  art.architecture();
  art.tree(340, 570, 0.85);
  text(m.befriended ? "伙伴已加入" : "伙伴小屋", 450, 1490, 17);
  text("承接 A 关 →", 170, 1660);
  text("↑ / W 共同攀梯", 1150, 1655);
  circle(1150, 671, 26);
  text("双方到顶 · 传送", 1150, 625, 17);
  for (const front of [false, true]) {
    const gap = front ? GAP1 : GAP2,
      open = front ? m.bridge1 < 1 : m.bridge2 < 1;
    for (const [from, to] of open
      ? [
          [0, gap[0]],
          [gap[1], 2000],
        ]
      : [[0, 2000]]) {
      art.ring(front, from, to);
    }
  }
  const fixed = track(740);
  // Follow the same curved surface used by the actors; avoid a false flat ledge.
  arc(false, 680, 800, "#c4caa0", 9);
  text("01 / X 下砸接桥", fixed.x, fixed.y - 86, 17, "#ddd5a1");
  text("主角 · 后侧路线 →", 650, 175, 16);
  text("同伴 · 前侧路线 →", 690, 760, 16);
  bridge(true);
  bridge(false);
  const top = track(1340),
    lower = track(1340, true);
  text("02 / 站定 → 跳跃 → 等待同伴", top.x, top.y - 100, 17, "#ddd5a1");
  line(lower.x - 30, lower.y, lower.x + 30, lower.y, "#e9da88", 5);
  text("同伴顶桥点", lower.x, lower.y + 49, 14);
  circle(150, 450, 25);
  text("圆环起点", 150, 390);
  deck(2150, 450, 1120);
  for (let i = 0; i < doors.length; i++) {
    const d = doors[i];
    art.gate(d.x, 450, m.visited.has(i));
    text(d.name, d.x, 346, 16);
    if(m.visited.has(i)) text("已进入", d.x, 531, 13);
  }
  text("出口 →", 3170, 365, 19);
  if (m.befriended) bot(m.buddy, true);
  bot(m.player, false);
}
function ui() {
  const atSecond =
    m.mode === "walk" &&
    m.phase === "ring" &&
    m.bridge1 === 1 &&
    m.bridge2 < 1 &&
    m.player.s >= 1200;
  const secondHint = m.lifting
    ? "同伴已顶起桥块，等顶桥进度到 100% 再向右走。"
    : m.buddy.s < 1300
      ? "在 02 标记处站定，等同伴追上，再按空格跳跃。"
      : "同伴已到位：按空格跳跃，1 秒后同伴会重复动作并顶桥。";
  document.querySelector("#message")!.textContent = map
    ? "全貌预览 · Esc 返回"
    : m.mode === "overview"
      ? "圆环全貌：主角后侧，同伴前侧（Esc 跳过）"
      : atSecond
        ? secondHint
        : m.message;
  const i = m.echo,
    action =
      [
        i.left ? "←" : "",
        i.right ? "→" : "",
        i.up ? "↑" : "",
        i.down ? "↓" : "",
        i.jump ? "跳跃" : "",
        i.smash ? "下砸" : "",
      ]
        .filter(Boolean)
        .join(" ") || "站定";
  document.querySelector("#echo")!.textContent = m.befriended
    ? `同伴 +1.0 秒：${action}　落桥 ${Math.round(m.bridge1 * 100)}% / 顶桥 ${Math.round(m.bridge2 * 100)}%`
    : "在小门旁按 E 交朋友";
  const state = paused ? "pause" : m.mode === "exit" ? "exit" : "";
  dialog.hidden = !state;
  roomOverlay.hidden = m.mode !== "room";
  if (m.mode === "room" && m.room !== roomShown) {
    careerPanel.open(m.room ?? -1);
    roomShown = m.room;
  }
  if (m.mode !== "room" && roomShown !== null) {
    careerPanel.abort();
    roomShown = null;
  }
  if (state !== oldDialog) {
    oldDialog = state;
    if (state) {
      dialog.querySelector("h1")!.textContent =
        state === "pause" ? "协作已暂停" : "协作路线完成";
      dialog.querySelector("p")!.textContent =
        state === "pause"
          ? "主角、同伴、一秒回放队列和职业测试倒计时均已暂停。"
          : "两处断口已接通。下一关衔接留待合并时制作。";
    }
  }
  exposeAssessmentPortals('S', m.phase === 'careers');
  observeZoneMechanisms('S', {befriended:m.befriended,bridge1:m.bridge1===1,bridge2:m.bridge2===1});
  announceLevelComplete("S", m.mode === "exit");
}
let last = performance.now(),
  acc = 0;
function frame(now: number) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  careerPanel.tick(dt * 1000, !paused && m.mode === "room");
  if (oldMode !== m.mode) {
    if (m.mode === "overview") overview = 0;
    if (m.mode !== "walk" || oldMode === "failure") clear();
    oldMode = m.mode;
  }
  if (!paused && !map) {
    if (m.mode === "overview") {
      overview += dt;
      if (overview > 5) m.resume();
    }
    acc += dt;
    while (acc >= 1 / 120) {
      m.step(1 / 120, {
        left: keys.has("ArrowLeft") || keys.has("KeyA"),
        right: keys.has("ArrowRight") || keys.has("KeyD"),
        up: keys.has("ArrowUp") || keys.has("KeyW"),
        down: keys.has("ArrowDown") || keys.has("KeyS"),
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
  const show = m.mode === "overview",
    ringView = m.phase === "ring",
    z = map
      ? Math.min(w / 3550, (h - 170) / 1900)
      : show
        ? Math.min(w / 2450, (h - 180) / 900)
        : ringView
          ? Math.max(w / 1500, h / 920)
          : Math.max(w / 1280, h / 800),
    targetX = map
      ? 1660
      : show
        ? 1150
        : ringView
          ? (m.player.x + m.buddy.x) / 2 + 80
          : m.player.x + 100,
    tx = Math.max(
      w / (2 * z) - 40,
      Math.min(WORLD.w - w / (2 * z) + 40, targetX),
    ),
    ty = map
      ? 870
      : show
        ? 450
        : ringView
          ? (m.player.y + m.buddy.y) / 2 - 50
          : m.player.y - 145,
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
    sDemoSnapshot: () => ({
      player: { ...m.player },
      buddy: { ...m.buddy },
      befriended: m.befriended,
      phase: m.phase,
      mode: m.mode,
      time: m.time,
      bridge1: m.bridge1,
      bridge2: m.bridge2,
      checkpoint: m.checkpoint,
      falls: m.falls,
      visited: [...m.visited],
      echo: { ...m.echo },
      queued: m.queue.length,
      careerRecordCount: careerPanel.recordCount,
      paused,
      camera: { ...camera },
    }),
    sDemoOpenCareer: (index: number) => {
      if (!Number.isInteger(index) || index < 0 || index >= doors.length)
        return;
      m.mode = "room";
      m.room = index;
    },
  });
import { mountLevelHud } from '../journey/level-hud';
queueMicrotask(() => {
mountLevelHud('S', () => {
 const door=m.phase==='careers'?doors.find(d=>Math.abs(m.player.x-d.x)<62):undefined;
 const action=m.phase==='ground'&&!m.befriended&&Math.abs(m.player.x-450)<80?'E · 认识伙伴':door?'E · 进入'+door.name:m.phase==='careers'&&m.player.x>3080&&m.buddy.x>3000?'E · 一起前往下一关':'';
 return {hidden:paused||m.mode==='room'||m.mode==='exit'||m.mode==='failure',paused,map,
 goal:!m.befriended?'找到小门，认识旅途中的伙伴':m.phase==='ground'?'和伙伴一起沿梯子向上':m.phase==='ring'?'配合伙伴，接通两处圆环断路':'自由探索职业空间，和伙伴一起前往出口',
 note:map?'全貌预览 · Esc 返回':m.phase==='ring'?(document.querySelector('#message')!.textContent??''):m.befriended?`伙伴会延迟一秒重复操作 · 已进入 ${m.visited.size} / 4 个空间`:'靠近小门后可以互动',
 action:m.mode==='walk'?(action || (m.phase==='ring'&&m.player.s>=680&&m.player.s<=800&&m.bridge1===0?'X · 下砸接通伙伴的路':m.phase==='ring'&&m.bridge1===1&&m.bridge2<1&&m.buddy.s>=1300&&m.buddy.s<=1380&&!m.lifting?'空格 · 跳跃，伙伴将跟随顶桥':'')):'',x:m.player.x+90,y:m.player.y-100,camera};
},press,()=>{paused=false;clear();});
});
