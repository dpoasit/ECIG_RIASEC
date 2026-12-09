import { enterAssessmentZone, exposeAssessmentPortals, observeZoneMechanisms } from '../journey/bridge';
enterAssessmentZone('C');
import "./style.css";
import { container, deck, blower, gate, robot, artReady } from "./art";
import {
  CModel,
  BOX,
  WORLD,
  levels,
  platforms,
  fans,
  finalFan,
  doors,
} from "./model";
import { CareerTestPanel } from "./career-test-ui";
import { announceLevelComplete } from "../journey/bridge";

document.querySelector<HTMLDivElement>("#app")!.innerHTML = `
<canvas aria-label="C关机械测试游戏场景"></canvas>
<header><strong>寻光 / C</strong><small>秩序之塔 · 青绿工业</small><nav><button id="map">全貌</button><button id="fullscreen">全屏</button><button id="pause">暂停</button></nav></header>
<div class="hint"><p id="message"></p><small>A D / ← → 移动　空格 跳跃 / 风口大跳　E 抓取 / 松开 / 进入　R 返回台阶　Esc 暂停　·　C 类测试后台匿名记录</small></div>
<div class="touch"><div><button data-key="ArrowLeft">←</button><button data-key="ArrowRight">→</button></div><div><button data-key="KeyE">E</button><button data-key="Space">跳跃</button></div></div>
<section id="system-dialog" class="overlay" role="dialog" aria-modal="true" hidden><div class="card"><span class="tag">C / ORDER IN MOTION</span><h1></h1><p></p><button id="continue">继续探索</button></div></section>
<section id="room" class="career-room" role="dialog" aria-modal="true" hidden><div id="career-panel" class="career-shell"></div></section>`;
const canvas = document.querySelector("canvas")!,
  ctx = canvas.getContext("2d")!;
const overlay = document.querySelector<HTMLElement>("#system-dialog")!,
  roomOverlay = document.querySelector<HTMLElement>("#room")!,
  message = document.querySelector<HTMLElement>("#message")!;
const model = new CModel(),
  keys = new Set<string>();
let jump = false,
  paused = false,
  manualMap = false,
  overviewTime = 0,
  lastMode = "",
  lastOverlay = "",
  roomShown: number | null = null;
let w = innerWidth,
  h = innerHeight,
  dpr = Math.min(devicePixelRatio, 2);
const camera = { x: 430, y: 1920, zoom: Math.max(w / 1280, h / 800) };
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
}
function resume() {
  paused = false;
  manualMap = false;
  model.resume();
  clear();
  document.querySelector<HTMLButtonElement>("#continue")!.blur();
}
const careerPanel = new CareerTestPanel(
  document.querySelector<HTMLElement>("#career-panel")!,
  resume,
);
function togglePause() {
  if (manualMap) {
    manualMap = false;
  } else if (model.mode === "room") {
    careerPanel.abort();
    resume();
  } else if (model.mode === "overview") resume();
  else paused = !paused;
  clear();
}
function press(code: string) {
  if (code === "Escape") {
    togglePause();
    return;
  }
  if (paused || manualMap || model.mode !== "walk") return;
  if (code === "KeyE") model.interact();
  else if (code === "KeyR") {
    model.respawn();
    clear();
  } else if (code === "Space") jump = true;
  else keys.add(code);
}
addEventListener("keydown", (e) => {
  if (
    [
      "Space",
      "ArrowLeft",
      "ArrowRight",
      "ArrowUp",
      "ArrowDown",
      "KeyE",
      "KeyR",
      "KeyA",
      "KeyD",
      "Escape",
    ].includes(e.code)
  ) {
    e.preventDefault();
    if (!e.repeat) press(e.code);
  }
});
addEventListener("keyup", (e) => keys.delete(e.code));
addEventListener("blur", () => {
  clear();
  paused = true;
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    paused = true;
    clear();
  }
});
document.querySelector("#pause")!.addEventListener("click", () => {
  togglePause();
  (document.activeElement as HTMLElement)?.blur();
});
document.querySelector("#map")!.addEventListener("click", () => {
  manualMap = !manualMap;
  clear();
  (document.activeElement as HTMLElement)?.blur();
});
document.querySelector("#fullscreen")!.addEventListener("click", async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    model.message = "当前浏览器不支持系统全屏，仍保持全窗口显示。";
  }
  (document.activeElement as HTMLElement)?.blur();
});
document.querySelector("#continue")!.addEventListener("click", () => { if(paused && model.mode === 'room'){paused=false;clear();}else resume(); });
for (const button of document.querySelectorAll<HTMLButtonElement>(
  "[data-key]",
)) {
  button.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    button.setPointerCapture(e.pointerId);
    press(button.dataset.key!);
  });
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
    button.addEventListener(event, () => keys.delete(button.dataset.key!));
}
function line(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color = "#6d858d",
  width = 2,
) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}
function rect(
  x: number,
  y: number,
  width: number,
  height: number,
  fill: string,
  stroke = "#71878f",
) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, width, height);
}
function text(
  t: string,
  x: number,
  y: number,
  size = 16,
  color = "#9fb6bd",
  align: CanvasTextAlign = "center",
) {
  ctx.font = `${size}px system-ui`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(t, x, y);
}
function platform(x: number, y: number, width: number) {
  deck(ctx, x, y, width);
}
function fan(f: typeof finalFan, active: boolean) {
  blower(ctx, f.x, f.y, active, model.time);
  text(
    active ? "↑ 空格 · 气流跃升" : "未启动",
    f.x,
    f.y + 77,
    14,
    active ? "#bde2df" : "#627279",
  );
}
function draw() {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = "#090e12";
  ctx.fillRect(0, 0, w, h);
  ctx.translate(w / 2, h / 2);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);
  // Art uses the exact physical bounds; collision remains in model.ts.
  for (let i = 0; i < 4; i++) {
    const y = levels[i];
    ctx.setLineDash([8, 10]);
    ctx.strokeStyle = "#425962";
    ctx.strokeRect(BOX.target, y - BOX.h, BOX.w, BOX.h);
    ctx.setLineDash([]);
    text(`堆叠 ${i + 1}`, BOX.target + 120, y - 160, 20, "#3c5860");
    const b = model.boxes[i],
      on = model.active(i);
    line(300, y + 68, 720, y + 68, on ? "#739b9f" : "#37474e");
    line(720, y + 68, 720, y, on ? "#739b9f" : "#37474e");
    rect(700, y - 6, 40, 6, on ? "#b4dddd" : "#c3a275");
    if (i === 3) {
      line(720, y + 68, 900, y + 68, on ? "#739b9f" : "#37474e");
      line(900, y + 68, 900, y, on ? "#739b9f" : "#37474e");
    }
    text(
      `0${i + 1} / ${on ? "按钮释放 · 风机通电" : "箱体压住按钮"}`,
      500,
      y + 100,
      16,
    );
    container(ctx, b.x, b.y, BOX.w, BOX.h, i, b.docked, model.held === i);
    text(
      b.docked ? "已就位" : "E · 推拉",
      b.x + 120,
      b.y - BOX.h + (b.docked ? 55 : -20),
      17,
    );
  }
  for (const s of platforms) platform(s.x, s.y, s.w);
  for (let i = 0; i < fans.length; i++) fan(fans[i], model.active(i));
  fan(finalFan, true);
  text("起点 →", 95, 2130, 18);
  text("远距离跳跃 →", 1240, 740, 18);
  text("最终升空", 1580, 805, 16);
  for (let i = 0; i < doors.length; i++) {
    const d = doors[i];
    gate(ctx, d.x, 100, i >= 2, model.visited.has(i));
    text(d.name, d.x, -16, 17);
    if(model.visited.has(i)) text("已进入", d.x, 140, 14);
  }
  text("下一关 →", 1705, 35, 19);
  line(1680, 50, 1740, 50, "#d5d9c3", 4);
  const p = model.player;
  robot(ctx, p, model.time);
  if (model.held !== null) {
    const b = model.boxes[model.held];
    line(
      p.x,
      p.y - 23,
      model.holdSide < 0 ? b.x : b.x + BOX.w,
      p.y - 23,
      "#e5d692",
      4,
    );
  }
}
function updateUi() {
  message.textContent = manualMap
    ? "全貌预览 · 点击「全貌」或按 Esc 返回"
    : `${model.message}  [ 堆叠 ${model.stacked}/4 ]`;
  const state = paused ? "pause" : model.mode === "exit" ? "exit" : "";
  overlay.hidden = !state;
  roomOverlay.hidden = model.mode !== "room";
  if (model.mode === "room" && model.room !== roomShown) {
    careerPanel.open(model.room ?? -1);
    roomShown = model.room;
  }
  if (model.mode !== "room" && roomShown !== null) {
    careerPanel.abort();
    roomShown = null;
  }
  if (state !== lastOverlay) {
    lastOverlay = state;
    if (state) {
      overlay.querySelector("h1")!.textContent =
        state === "pause" ? "探索已暂停" : "机械路线完成";
      overlay.querySelector("p")!.textContent =
        state === "pause"
          ? "推箱、跳跃、气流与职业测试倒计时均已暂停。继续后回到当前位置。"
          : "四只集装箱组成了秩序之塔。右上出口的跨关衔接待各关审核后合并；当前版本不会进入其他关卡。";
      document.querySelector("#continue")!.textContent =
        state === "exit" ? "返回职业平台" : "继续探索";
    }
  }
  exposeAssessmentPortals('C', model.support === 'careers');
  observeZoneMechanisms('C', {heldBox:model.held,stackedBoxes:model.stacked});
  announceLevelComplete("C", model.mode === "exit");
}
let previous = performance.now(),
  accumulator = 0;
function frame(now: number) {
  const dt = Math.min((now - previous) / 1000, 0.05);
  previous = now;
  careerPanel.tick(dt * 1000, !paused && model.mode === "room");
  if (model.mode !== lastMode) {
    if (model.mode === "overview") {
      overviewTime = 0;
      clear();
    }
    if (model.mode !== "walk") clear();
    lastMode = model.mode;
  }
  if (!paused && !manualMap) {
    if (model.mode === "overview") {
      overviewTime += dt;
      if (overviewTime > 4) model.resume();
    }
    accumulator += dt;
    while (accumulator >= 1 / 120) {
      model.step(1 / 120, {
        left: keys.has("ArrowLeft") || keys.has("KeyA"),
        right: keys.has("ArrowRight") || keys.has("KeyD"),
        jump,
      });
      jump = false;
      accumulator -= 1 / 120;
    }
  } else {
    accumulator = 0;
    jump = false;
  }
  const wide = manualMap || model.mode === "overview";
  const z = wide
    ? Math.min(w / (WORLD.w + 200), (h - 140) / (WORLD.h + 160))
    : Math.max(w / 1280, h / 800);
  const tx = wide
    ? WORLD.w / 2
    : Math.max(
        w / 2 / z - 50,
        Math.min(
          WORLD.w - w / 2 / z + 80,
          model.player.x + model.player.facing * 100,
        ),
      );
  const ty = wide ? WORLD.h / 2 - 80 : model.player.y - 150;
  const lerp = 1 - Math.exp(-dt * (wide ? 2 : 5));
  camera.x += (tx - camera.x) * lerp;
  camera.y += (ty - camera.y) * lerp;
  camera.zoom += (z - camera.zoom) * lerp;
  draw();
  updateUi();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
if (new URLSearchParams(location.search).has("qa"))
  Object.assign(window, {
    cDemoSnapshot: () => ({
      player: { ...model.player },
      boxes: model.boxes.map((b) => ({ ...b })),
      active: fans.map((_, i) => model.active(i)),
      stacked: model.stacked,
      support: model.support,
      held: model.held,
      mode: model.mode,
      visited: [...model.visited],
      camera: { ...camera },
      artReady: artReady(),
      careerRecordCount: careerPanel.recordCount,
      paused,
      falls: model.falls,
    }),
    cDemoOpenCareer: (index: number) => {
      if (!Number.isInteger(index) || index < 0 || index >= doors.length)
        return;
      model.mode = "room";
      model.room = index;
    },
  });
import { mountLevelHud } from '../journey/level-hud';
queueMicrotask(() => {
mountLevelHud('C', () => {
 const door=model.support==='careers'?doors.find(d=>Math.abs(model.player.x-d.x)<65):undefined;
 const action=model.held!==null?'E · 松开集装箱':model.nearbyBox()&&model.support?'E · 抓取集装箱':door?'E · 进入'+door.name:model.support==='careers'&&model.player.x>1660?'E · 前往下一关':model.fan?'空格 · 借风跃上台阶':'';
 return {hidden:paused||model.mode==='room'||model.mode==='exit',paused,map:manualMap,
 goal:model.stacked<4?'推开集装箱，启动风机并逐层堆叠':'登上箱顶，前往高处的职业入口',
 note:manualMap?'全貌预览 · Esc 返回':`${model.message.replace('C 关机械路线完成。下一关衔接待合并时制作。','已抵达出口')} · 堆叠 ${model.stacked} / 4`,
 action: model.mode==='walk'?action:'', x:model.player.x+90,y:model.player.y-100,camera};
},press,()=>{paused=false;clear();});
});
