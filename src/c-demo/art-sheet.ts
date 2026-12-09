import { container, deck, blower, gate, robot, artReady } from "./art";
const canvas = document.querySelector("canvas")!;
canvas.width = 1440;
canvas.height = 1000;
const c = canvas.getContext("2d")!;
function label(t: string, x: number, y: number, size = 18, color = "#c9dcdb") {
  c.font = `${size}px system-ui`;
  c.fillStyle = color;
  c.fillText(t, x, y);
}
function card(x: number, y: number, w: number, h: number, title: string) {
  c.strokeStyle = "#28434c";
  c.lineWidth = 1;
  c.strokeRect(x, y, w, h);
  label(title, x + 22, y + 33, 15, "#80b9be");
}
function draw(ms: number) {
  const t = ms / 1000;
  c.fillStyle = "#090e12";
  c.fillRect(0, 0, 1440, 1000);
  label("C / 秩序之塔", 42, 57, 30);
  label("青绿涂装 · 金属包边 · 黑底留白 · 模块审核", 44, 90, 16, "#789ca3");
  card(40, 120, 430, 560, "01  集装箱 / 舱门 · 压筋 · 桁架");
  container(c, 135, 605, 240, 350, 0, true, false);
  card(490, 120, 440, 265, "02  鼓风机 / 停机与运转");
  c.save();
  c.beginPath();
  c.rect(492, 167, 436, 210);
  c.clip();
  blower(c, 602, 230, false, t);
  blower(c, 808, 230, true, t);
  c.restore();
  label("待机", 583, 328, 14);
  label("气流跃升", 779, 328, 14);
  card(950, 120, 450, 265, "03  职业入口 / 成对朝向");
  c.save();
  c.translate(1170, 321);
  c.scale(1.45, 1.45);
  gate(c, -82, 0, false, false);
  gate(c, 82, 0, true, true);
  c.restore();
  card(490, 405, 440, 275, "04  工业平台 / 与碰撞顶面一致");
  deck(c, 540, 524, 340);
  deck(c, 575, 607, 270);
  card(950, 405, 450, 275, "05  侧身机器人 / 沿用已审核 SVG");
  c.save();
  c.translate(1170, 597);
  c.scale(2.8, 2.8);
  robot(c, { x: 0, y: 0, vx: 100, facing: 1 }, t);
  c.restore();
  card(40, 700, 1360, 255, "06  色彩与部件比例 / 无背景纹理");
  const colors = ["#1ec9d7", "#168793", "#0c5669", "#d6e3df", "#07151b"];
  colors.forEach((color, i) => {
    c.fillStyle = color;
    c.fillRect(74 + i * 125, 776, 92, 65);
    label(color, 74 + i * 125, 869, 14);
  });
  deck(c, 790, 888, 520);
  gate(c, 1010, 888, false, false);
  robot(c, { x: 1140, y: 888, vx: 0, facing: -1 }, t);
  c.save();
  c.beginPath();
  c.rect(790, 750, 540, 196);
  c.clip();
  blower(c, 1240, 888, true, t);
  c.restore();
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
Object.assign(window, { cArtReady: artReady });
