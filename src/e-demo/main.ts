import { enterAssessmentZone, exposeAssessmentPortals, observeZoneMechanisms } from '../journey/bridge';
enterAssessmentZone('E');
import "./style.css";
import "./fan-picker.css";
import { createArt } from "./art";
import { EModel, WORLD, WIND, doors, platforms } from "./model";
import { CareerTestPanel } from "./career-test-ui";
import { announceLevelComplete } from "../journey/bridge";
document.querySelector("#app")!.innerHTML =
  `<canvas aria-label="E关机械测试"></canvas><header><strong>寻光 / E</strong><span>企业中枢 · 机械测试</span><nav><button id="map">全貌</button><button id="full">全屏</button><button id="pause">暂停</button></nav></header><aside id="echo"></aside><footer><p id="message"></p><small>← → / A D 移动　空格 跳跃　X 下砸　E 互动　↓ / S 风道下降　R 回起点　Esc 暂停　·　E 类测试后台匿名记录</small></footer><div class="touch"><div><button data-key="ArrowLeft">←</button><button data-key="ArrowRight">→</button><button data-key="ArrowDown">↓</button></div><div><button data-key="KeyX">X</button><button data-key="KeyE">E</button><button data-key="Space">跳跃</button></div></div><section id="system-dialog" role="dialog" hidden><article><small>E / ENTERPRISING</small><h1></h1><p></p><button id="resume">返回关卡</button></article></section><section id="room" class="career-room" role="dialog" aria-modal="true" hidden><div id="career-panel" class="career-shell"></div></section>`;
const canvas = document.querySelector("canvas")!,
  c = canvas.getContext("2d")!,
  m = new EModel(),
  keys = new Set<string>();
let w = innerWidth,
  h = innerHeight,
  dpr = 1,
  paused = false,
  map = new URLSearchParams(location.search).has("art"),
  jump = false,
  smash = false,
  overview = 0,
  roomShown: number | null = null;
const camera = { x: 550, y: 480, zoom: 1 };
document.querySelector('#app')!.insertAdjacentHTML('beforeend', `<section id="fan-destinations" role="dialog" aria-modal="true" aria-labelledby="fan-title" hidden><article><small>E / 风道目的地</small><h2 id="fan-title">这次想去哪里？</h2><p>选择入口，鼓风机会停在对应高度。向右移动即可落到平台，也可以随时回来改选。</p><div class="fan-destination-cards">${doors.map((d,i)=>`<button data-fan-destination="${i}"><b>${d.name}</b><small data-fan-status="${i}">自由探索</small></button>`).join('')}<button data-fan-destination="4"><b>顶部出口</b><small>结束探索，前往测评入口</small></button></div><button id="fan-cancel">暂不启动</button></article></section>`);
document.querySelectorAll<HTMLButtonElement>('[data-fan-destination]').forEach(button => button.addEventListener('click', () => { m.chooseDestination(Number(button.dataset.fanDestination)); clear(); button.blur(); }));
document.querySelector('#fan-cancel')!.addEventListener('click', () => { m.cancelDestination(); clear(); });
const art = createArt(c);
document.querySelector("header span")!.textContent = "企业中枢 · 赤色控制塔";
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
  oldMode = m.mode;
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
  } else if (m.mode === 'destination') m.cancelDestination();
  else if (m.mode !== "walk") resume();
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
      "ArrowDown",
      "KeyA",
      "KeyD",
      "KeyS",
      "KeyX",
      "KeyE",
      "KeyR",
      "Space",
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
document.querySelector("#resume")!.addEventListener("click", () => { if(paused && (m.mode === 'room' || m.mode === 'destination')){paused=false;clear();}else resume(); });
document.querySelector("#full")!.addEventListener("click", async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    m.message = "保持全窗口显示。";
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
  xx: number,
  yy: number,
  color = "#768b8f",
  width = 2,
) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(xx, yy);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
function box(x: number, y: number, ww: number, hh: number, color = "#25353a") {
  c.fillStyle = color;
  c.fillRect(x, y, ww, hh);
  c.strokeStyle = "#a0aaa6";
  c.lineWidth = 2;
  c.strokeRect(x, y, ww, hh);
}
function text(t: string, x: number, y: number, size = 17, color = "#c1cecb") {
  c.font = `${size}px system-ui`;
  c.textAlign = "center";
  c.fillStyle = color;
  c.fillText(t, x, y);
}
function draw() {
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.fillStyle = "#080e11";
  c.fillRect(0, 0, w, h);
  c.translate(w / 2, h / 2);
  c.scale(camera.zoom, camera.zoom);
  c.translate(-camera.x, -camera.y);
  art.tower();
  c.fillStyle = m.active ? "#b9453520" : "#27333844";
  c.fillRect(WIND.left, WIND.top, 160, 1860);
  for (let y = 300; y < 2080; y += 95) {
    const yy = y - (m.active ? (m.time * 85) % 95 : 0);
    line(610, yy + 20, 610, yy - 10, m.active ? "#d89665" : "#43555b");
    line(610, yy - 10, 601, yy, m.active ? "#d89665" : "#43555b");
    line(610, yy - 10, 619, yy, m.active ? "#d89665" : "#43555b");
  }
  for (const s of platforms) {
    art.deck(s.x, s.y, s.w);
  }
  art.deck(60, 300, 200);
  art.deck(420, 300, 140);
  if (!m.hatch) {
    box(260, 300, 160, 18, "#60483f");
    line(315, 300, 345, 310, "#e8c585");
    line(345, 310, 365, 300, "#e8c585");
  }
  text("入口", 290, 255);
  art.fan(610, 2100, m.active, m.time);
  text(m.active ? "风道运行中" : "中央鼓风机", 610, 2170);
  doors.forEach((d, i) => {
    art.gate(d.x, d.y, m.visited.has(i));
    text(d.name, d.x, d.y - 120);
    text(
      m.visited.has(i) ? "已进入" : "",
      d.x,
      d.y + 55,
      14,
    );
  });
  c.beginPath();
  c.arc(950, 285, 42, 0, Math.PI * 2);
  c.strokeStyle = "#e3cd72";
  c.lineWidth = 4;
  c.stroke();
  text("旅程出口", 950, 212);
  const p = m.player;
  art.robot(p.x, p.y, p.facing);
}
function ui() {
  document.querySelector<HTMLElement>('#fan-destinations')!.hidden = m.mode !== 'destination';
  doors.forEach((_, i) => { document.querySelector(`[data-fan-status="${i}"]`)!.textContent = m.visited.has(i) ? '已进入 · 可再次探索' : '自由探索'; });
  document.querySelector("#message")!.textContent = map
    ? "全貌预览 · Esc 返回"
    : m.mode === "overview"
      ? "风道连接四层职业空间和顶部结算；可自由探索或跳过（Esc 继续）"
      : m.message;
  document.querySelector("#echo")!.textContent =
    `鼓风机 ${m.active ? "已启动" : "未启动"} · 已探索 ${m.visited.size}/4`;
  const show = paused || m.mode === "exit",
    d = document.querySelector<HTMLElement>("#system-dialog")!,
    room = document.querySelector<HTMLElement>("#room")!;
  d.hidden = !show;
  room.hidden = m.mode !== "room";
  if (m.mode === "room" && m.room !== roomShown) {
    careerPanel.open(m.room);
    roomShown = m.room;
  }
  if (m.mode !== "room" && roomShown !== null) {
    careerPanel.abort();
    roomShown = null;
  }
  if (show) {
    d.querySelector("h1")!.textContent = paused ? "已暂停" : "E 关机械路线完成";
    d.querySelector("p")!.textContent = paused
      ? "运动、风道与职业测试倒计时均已暂停。"
      : "这里将衔接最终结算页面。目前仅为入口占位，不生成最终职业结果。";
  }
  exposeAssessmentPortals('E', m.active || m.mode === 'destination');
  observeZoneMechanisms('E', {entryHatch:m.hatch,centralFan:m.active,fanDestination:m.destination});
  announceLevelComplete("E", m.mode === "exit");
}
let last = performance.now(),
  acc = 0,
  oldMode = m.mode;
function frame(now: number) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  careerPanel.tick(dt * 1000, !paused && m.mode === "room");
  if (oldMode !== m.mode) {
    clear();
    if (m.mode === "overview") overview = 0;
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
        down: keys.has("ArrowDown") || keys.has("KeyS"),
        jump,
        smash,
      });
      jump = false;
      smash = false;
      acc -= 1 / 120;
    }
  } else acc = 0;
  const wide = map || m.mode === "overview",
    z = wide
      ? Math.min(w / 1640, (h - 170) / 2450)
      : Math.max(w / 1300, h / 850),
    tx = wide
      ? 750
      : Math.max(
          w / (2 * z) - 30,
          Math.min(WORLD.w - w / (2 * z) + 30, m.player.x + 70),
        ),
    ty = wide ? 1200 : m.player.y - 150,
    k = 1 - Math.exp(-dt * (wide ? 2.5 : 5));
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
    eDemoSnapshot: () => ({
      player: { ...m.player },
      mode: m.mode,
      active: m.active,
      destination: m.destination,
      hatch: m.hatch,
      landed: m.landed,
      visited: [...m.visited],
      time: m.time,
      paused,
      camera: { ...camera },
      careerRecordCount: careerPanel.recordCount,
    }),
    eDemoOpenCareer: (index: number) => {
      if (!Number.isInteger(index) || index < 0 || index >= doors.length)
        return;
      m.mode = "room";
      m.room = index;
    },
  });
import { mountLevelHud } from '../journey/level-hud';
queueMicrotask(() => {
mountLevelHud('E', () => {
 const p=m.player;
 const door=doors.find(d=>Math.abs(p.x-d.x)<65&&Math.abs(p.y-d.y)<12&&p.grounded);
 const action=!m.landed&&p.x>=260&&p.x<=420?'X · 击碎脚下平台':m.landed&&Math.abs(p.x-610)<100&&p.y>=WIND.top&&p.y<=WIND.bottom?'E · 选择风道目的地':door?'E · 进入'+door.name:p.grounded&&Math.abs(p.x-950)<80&&Math.abs(p.y-340)<12?'E · 前往测评报告':'';
 return {hidden:paused||['room','exit','destination'].includes(m.mode),paused,map,
 goal:!m.landed?'击碎入口平台，落到塔底':!m.active?'走到中央鼓风机，选择想去的入口':'乘风抵达目标高度，向右进入平台',
 note:map?'全貌预览 · Esc 返回':`已进入 ${m.visited.size} / 4 个空间 · 也可以直接前往顶部出口`,
 action:m.mode==='walk'?action:'',x:p.x+90,y:p.y-100,camera};
},press,()=>{paused=false;clear();});
});
