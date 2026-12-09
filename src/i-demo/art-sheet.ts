import { drawTower } from "./tower";
import { deck, detector, gate, robot } from "./art";
import { background } from "./materials";
document.body.style.cssText =
  "margin:0;background:#030609;color:#d3e1ed;font:16px system-ui";
document.body.innerHTML =
  '<header style="padding:22px 4%;display:flex;justify-content:space-between"><span>I关 / 模块美术 01 · 钴蓝涂装 / 纯净背景</span><a style="color:#8dcaff" href="./i-demo.html">进入可玩 Demo →</a></header><canvas style="display:block;width:100%"></canvas>';
const canvas = document.querySelector("canvas")!;
canvas.width = 1440;
canvas.height = 1060;
const ctx = canvas.getContext("2d")!;
function card(x: number, y: number, w: number, h: number, title: string) {
  ctx.fillStyle = "#0a141e";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "#345067";
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = "#b7cbdc";
  ctx.font = "18px sans-serif";
  ctx.fillText(title, x + 18, y + 30);
}
function frame(now: number) {
  ctx.clearRect(0, 0, 1440, 1060);
  card(20, 10, 500, 1020, "01 / 信号塔 · 原稿轮廓 / 干净钴蓝涂装");
  ctx.save();
  ctx.translate(40, 90);
  ctx.scale(0.27, 0.27);
  background(ctx);
  drawTower(ctx);
  ctx.restore();
  card(540, 10, 380, 310, "02 / 沿用 R关侧面机器人");
  ctx.save();
  ctx.translate(730, 270);
  ctx.scale(3.5, 3.5);
  robot(ctx, { x: 0, y: 0, angle: 0, vx: 40, facing: 1 }, now / 1000);
  ctx.restore();
  card(940, 10, 480, 310, "03 / 平台 · 蓝漆顶面 / 浅色开放桁架");
  ctx.save();
  ctx.translate(970, 110);
  deck(ctx, 400);
  ctx.translate(30, 130);
  ctx.rotate(-0.25);
  deck(ctx, 330, true);
  ctx.restore();
  card(540, 340, 380, 300, "04 / 探测器 · 信号屏 / 三角指示灯");
  ctx.save();
  ctx.translate(730, 590);
  ctx.scale(2, 2);
  detector(ctx, 0, 0, true, now / 1000);
  ctx.restore();
  card(940, 340, 480, 300, "05 / 职业门 · 双向朝向 / 金属包边");
  ctx.save();
  ctx.translate(1070, 600);
  ctx.scale(1.6, 1.6);
  gate(ctx, 0, 0, true, false);
  gate(ctx, 140, 0, false, true);
  ctx.restore();
  card(540, 660, 880, 370, "06 / 背景 · 纯净黑底 / 无纹理");
  ctx.save();
  ctx.beginPath();
  ctx.rect(555, 705, 850, 310);
  ctx.clip();
  ctx.translate(540, -345);
  ctx.scale(0.7, 0.7);
  background(ctx);
  ctx.restore();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
