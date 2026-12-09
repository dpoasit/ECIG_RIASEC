import { ring, deck, lantern, gate, robot, artReady } from "./art";
const canvas = document.querySelector("canvas")!;
canvas.width = 1440;
canvas.height = 1320;
const c = canvas.getContext("2d")!;
function draw(now: number) {
  c.fillStyle = "#080d10";
  c.fillRect(0, 0, 1440, 1320);
  c.fillStyle = "#e6dcb6";
  c.font = "28px system-ui";
  c.fillText("A / 光的回响", 50, 50);
  c.font = "15px system-ui";
  c.fillStyle = "#8ca19f";
  c.fillText("双层金色拱环 · 四枚职业徽章 · 工业路灯 · 侧身机器人", 50, 83);
  ring(c, 720, 620);
  for (const x of [490, 950])
    for (const y of [520, 820]) {
      deck(c, { x: x - 65, y, w: 130 });
      gate(c, x, y, x > 720, false);
    }
  deck(c, { x: 580, y: 700, w: 280 });
  lantern(c, 720, 700, true, now / 1000);
  robot(c, { x: 795, y: 700, vx: 0, facing: 1 }, now / 1000);
  deck(c, { x: 55, y: 930, w: 150 });
  lantern(c, 130, 930, false, now / 1000);
  deck(c, { x: 1235, y: 930, w: 150 });
  lantern(c, 1310, 930, true, now / 1000);
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
Object.assign(window, { aArtReady: artReady });
