import { metal, material, rivet } from "./materials";
import bodyUrl from "./assets/robot-body.svg?url";
import trackUrl from "./assets/robot-track.svg?url";
const body = new Image(),
  track = new Image();
body.src = bodyUrl;
track.src = trackUrl;
export const artReady = () =>
  body.complete &&
  track.complete &&
  body.naturalWidth > 0 &&
  track.naturalWidth > 0;
export function deck(
  ctx: CanvasRenderingContext2D,
  w: number,
  cracked = false,
) {
  metal(ctx, 0, 0, w, 9);
  metal(ctx, 0, 9, w, 3, "ivory");
  ctx.strokeStyle = "#bcc9c7";
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 12, w, 17);
  for (let x = 3; x < w - 10; x += 35) {
    const end = Math.min(x + 31, w - 3);
    ctx.beginPath();
    ctx.moveTo(x, 12);
    ctx.lineTo(end, 28);
    ctx.moveTo(end, 12);
    ctx.lineTo(x, 28);
    ctx.stroke();
  }
  for (let x = 6; x < w; x += 65) rivet(ctx, x, 5, 1.5);
  if (cracked) {
    ctx.beginPath();
    ctx.moveTo(w / 2 - 9, 0);
    ctx.lineTo(w / 2 + 4, 5);
    ctx.lineTo(w / 2 - 3, 10);
    ctx.strokeStyle = "#f8dfa2";
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
}
export function detector(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  on: boolean,
  time: number,
) {
  ctx.save();
  ctx.translate(x, y);
  metal(ctx, -9, -25, 18, 25, "steel");
  ctx.beginPath();
  ctx.moveTo(-47, -22);
  ctx.lineTo(-33, -71);
  ctx.lineTo(32, -71);
  ctx.lineTo(47, -22);
  ctx.closePath();
  material(ctx, "ivory", -47, -71, 94, 49);
  ctx.strokeStyle = "#e4e4d4";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-37, -28);
  ctx.lineTo(-26, -63);
  ctx.lineTo(25, -63);
  ctx.lineTo(36, -28);
  ctx.closePath();
  ctx.fillStyle = "#030c19";
  ctx.fill();
  ctx.strokeStyle = on ? "#439dff" : "#345571";
  ctx.lineWidth = 3;
  for (const r of [11, 20, 29])
    for (const a of [-0.9, Math.PI - 0.9]) {
      ctx.beginPath();
      ctx.arc(0, -45, r, a, a + 1.8);
      ctx.stroke();
    }
  ctx.beginPath();
  ctx.arc(0, -45, 4, 0, Math.PI * 2);
  ctx.fillStyle = on ? "#aceaff" : "#506375";
  ctx.fill();
  if (on) {
    ctx.globalAlpha = 0.2 + Math.sin(time * 3) * 0.1;
    ctx.fillStyle = "#44baff";
    ctx.fillRect(-25, -61, 50, 30);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = on ? "#7cceff" : "#c7b47c";
  ctx.beginPath();
  ctx.moveTo(-8, -91);
  ctx.lineTo(8, -91);
  ctx.lineTo(0, -79);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
export function gate(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  left: boolean,
  visited: boolean,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(left ? 1 : -1, 1);
  ctx.beginPath();
  ctx.moveTo(-28, 0);
  ctx.lineTo(-28, -99);
  ctx.lineTo(-16, -109);
  ctx.lineTo(11, -109);
  ctx.lineTo(18, -102);
  ctx.lineTo(35, -102);
  ctx.lineTo(35, -91);
  ctx.lineTo(13, -87);
  ctx.lineTo(13, -10);
  ctx.lineTo(30, 0);
  ctx.closePath();
  material(ctx, "steel", -28, -109, 63, 109);
  ctx.strokeStyle = "#dbded0";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-17, -8);
  ctx.lineTo(-17, -87);
  ctx.lineTo(-9, -96);
  ctx.lineTo(24, -96);
  ctx.strokeStyle = "#aebec3";
  ctx.stroke();
  ctx.fillStyle = visited ? "#9cdab8" : "#2a8cf0";
  ctx.fillRect(8, -82, 4, 69);
  metal(ctx, -35, -5, 72, 5, "ivory");
  rivet(ctx, -22, -95);
  ctx.restore();
}
export function robot(
  ctx: CanvasRenderingContext2D,
  p: { x: number; y: number; angle: number; facing: number; vx: number },
  time: number,
) {
  if (!artReady()) return;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.save();
  ctx.rotate(p.angle);
  ctx.drawImage(track, -24, -54, 48, 56);
  for (let i = 0; i < 12; i++) {
    const a =
      (i / 12 + (p.vx ? time * Math.sign(p.vx) * 0.6 : 0)) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 18, -7 + Math.sin(a) * 6);
    ctx.lineTo(Math.cos(a) * 20, -7 + Math.sin(a) * 7);
    ctx.strokeStyle = "#b3b8ac";
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.restore();
  ctx.rotate(p.angle * 0.22);
  ctx.scale(p.facing, 1);
  ctx.drawImage(body, -24, -54, 48, 56);
  ctx.restore();
}
