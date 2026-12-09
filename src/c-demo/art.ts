import bodyUrl from "./assets/robot-body.svg?url";
import trackUrl from "./assets/robot-track.svg?url";
const body = new Image(),
  track = new Image();
body.src = bodyUrl;
track.src = trackUrl;
export const artReady = () =>
  body.complete &&
  body.naturalWidth > 0 &&
  track.complete &&
  track.naturalWidth > 0;
type Ctx = CanvasRenderingContext2D;
const ivory = "#d6e3df",
  dark = "#07151b";
function line(
  c: Ctx,
  x: number,
  y: number,
  x2: number,
  y2: number,
  color = ivory,
  width = 1.5,
) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x2, y2);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
function poly(
  c: Ctx,
  points: number[][],
  fill: string | CanvasGradient,
  stroke = ivory,
  width = 1.5,
) {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  c.strokeStyle = stroke;
  c.lineWidth = width;
  c.stroke();
}
function gradient(
  c: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  colors: string[],
) {
  const g = c.createLinearGradient(x, y, x + w, y + h);
  colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
  return g;
}
function plate(
  c: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  colors = ["#5fd0d7", "#168793", "#146578"],
) {
  c.fillStyle = gradient(c, x, y, w, h, colors);
  c.fillRect(x, y, w, h);
  c.strokeStyle = ivory;
  c.lineWidth = 1.5;
  c.strokeRect(x, y, w, h);
}
function rivet(c: Ctx, x: number, y: number, r = 1.7) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = "#d2dcca";
  c.fill();
  c.strokeStyle = "#355b62";
  c.lineWidth = 0.8;
  c.stroke();
}
function truss(c: Ctx, x: number, y: number, w: number, h: number) {
  c.fillStyle = dark;
  c.fillRect(x, y, w, h);
  c.strokeStyle = ivory;
  c.lineWidth = 2;
  c.strokeRect(x, y, w, h);
  const cells = Math.max(1, Math.round(w / 52)),
    step = w / cells;
  for (let i = 0; i < cells; i++) {
    line(
      c,
      x + i * step + 3,
      y + 3,
      x + (i + 1) * step - 3,
      y + h - 3,
      "#568f98",
      3,
    );
    line(
      c,
      x + i * step + 3,
      y + h - 3,
      x + (i + 1) * step - 3,
      y + 3,
      "#c9dedb",
      2,
    );
  }
  line(c, x, y + h, x + w, y + h, "#e0e7dd", 3);
}
export function deck(c: Ctx, x: number, y: number, w: number) {
  c.save();
  plate(c, x, y, w, 8);
  line(c, x, y, x + w, y, "#e6eadb", 2.5);
  truss(c, x, y + 9, w, 19);
  for (let i = x + 7; i < x + w; i += 64) rivet(c, i, y + 4, 1.2);
  c.restore();
}
export function container(
  c: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  id: number,
  docked: boolean,
  held: boolean,
) {
  c.save();
  c.translate(x, y - h);
  const foot = 52,
    wall = h - foot;
  plate(c, 0, 0, w, wall);
  // Broad, clean pigment bands replace noisy bitmap texture.
  for (let i = 0; i < 7; i++) {
    const px = 12 + (i * (w - 24)) / 7,
      pw = (w - 24) / 7;
    c.fillStyle = gradient(c, px, 12, pw, wall, [
      i % 2 ? "#298e9b" : "#39b4bd",
      "#157887",
      i % 2 ? "#1a6c7c" : "#239aa8",
    ]);
    c.fillRect(px, 12, pw - 3, wall - 24);
    line(c, px + pw - 3, 14, px + pw - 3, wall - 12, "#0c5669", 3);
    line(c, px, 15, px, wall - 13, "#66c5c7", 1);
  }
  plate(c, 0, 0, w, 18, ["#5bcccf", "#268e9d"]);
  plate(c, 0, wall - 16, w, 16, ["#8cc4c5", "#2c9da7"]);
  for (const xx of [7, w - 24]) {
    poly(
      c,
      [
        [xx, 8],
        [xx + 17, 8],
        [xx + 17, 28],
        [xx + 12, 28],
        [xx + 12, 20],
        [xx + 5, 20],
        [xx + 5, 28],
        [xx, 28],
      ],
      dark,
    );
    rivet(c, xx + 8, 12, 1);
  }
  const dw = 72,
    dx = (w - dw) / 2,
    dy = wall - 139;
  plate(c, dx - 5, dy - 5, dw + 10, 128, ["#92b4b7", "#285c6b"]);
  plate(c, dx, dy, dw, 119, ["#1b535f", "#4b9ea6"]);
  poly(
    c,
    [
      [dx + 9, dy + 8],
      [dx + dw - 9, dy + 8],
      [dx + dw - 9, dy + 48],
      [dx + dw - 14, dy + 54],
      [dx + dw - 14, dy + 66],
      [dx + dw - 9, dy + 72],
      [dx + dw - 9, dy + 108],
      [dx + 9, dy + 108],
      [dx + 9, dy + 72],
      [dx + 14, dy + 66],
      [dx + 14, dy + 54],
      [dx + 9, dy + 48],
    ],
    "#3097a6",
    "#aecfcd",
    1,
  );
  line(c, dx + dw - 18, dy + 49, dx + dw - 18, dy + 67, "#e6e2ca", 2);
  rivet(c, dx + 8, dy + 4);
  rivet(c, dx + dw - 8, dy + 4);
  truss(c, 3, wall + 4, w - 6, foot - 8);
  line(c, 0, h, w, h, "#c4e5df", 3);
  c.font = "11px system-ui";
  c.textAlign = "left";
  c.fillStyle = "#cdebe4";
  c.fillText(`C / 0${id + 1}`, 14, wall - 24);
  for (const xx of [8, w - 8])
    for (const yy of [36, wall - 25]) rivet(c, xx, yy);
  if (held) {
    c.strokeStyle = "#f1d994";
    c.lineWidth = 3;
    c.strokeRect(-3, -3, w + 6, h + 6);
  }
  if (docked) {
    c.fillStyle = "#a5e1c4";
    c.fillRect(w - 30, wall - 28, 14, 3);
  }
  c.restore();
}
export function blower(
  c: Ctx,
  x: number,
  y: number,
  on: boolean,
  time: number,
) {
  c.save();
  c.translate(x, y);
  poly(
    c,
    [
      [-64, 14],
      [-50, 0],
      [48, 0],
      [64, 14],
      [64, 47],
      [-64, 47],
    ],
    gradient(c, -64, 0, 128, 48, ["#45616b", "#14232d", "#243947"]),
  );
  poly(
    c,
    [
      [-50, 1],
      [48, 1],
      [57, 12],
      [-57, 12],
    ],
    on ? "#2ec6d2" : "#27616c",
  );
  line(c, -46, 3, 43, 3, "#d8eee5", 2);
  plate(c, -41, 3, 17, 4, ["#def1df", "#64abb2"]);
  plate(c, 24, 3, 17, 4, ["#def1df", "#64abb2"]);
  poly(
    c,
    [
      [-68, 40],
      [-53, 40],
      [-47, 46],
      [47, 46],
      [53, 40],
      [68, 40],
      [68, 51],
      [-68, 51],
    ],
    "#31414a",
  );
  for (const xx of [-56, 49]) {
    line(c, xx, 19, xx, 35, "#b3ccc8", 2);
    rivet(c, xx, 17);
  }
  c.beginPath();
  c.arc(0, 29, 15, 0, Math.PI * 2);
  c.fillStyle = dark;
  c.fill();
  c.strokeStyle = ivory;
  c.lineWidth = 2;
  c.stroke();
  c.save();
  c.translate(0, 29);
  c.rotate(on ? time * 5 : 0);
  for (let i = 0; i < 5; i++) {
    c.rotate((Math.PI * 2) / 5);
    poly(
      c,
      [
        [2, -2],
        [5, -11],
        [10, -5],
        [5, 2],
      ],
      on ? "#82e0e4" : "#4c7580",
      "#b7d6d4",
      0.7,
    );
  }
  c.restore();
  c.beginPath();
  c.arc(0, 29, 3, 0, Math.PI * 2);
  c.fillStyle = "#e6e9d6";
  c.fill();
  if (on)
    for (let i = 0; i < 8; i++) {
      const yy = -18 - ((time * 130 + i * 49) % 380),
        xx = Math.sin(i * 2.4) * 40;
      c.globalAlpha = 0.15 + (1 + yy / 420) * 0.3;
      line(c, xx, yy, xx, yy - 28, "#a5dcdd", 1.2);
      if (i % 2 === 0) {
        line(c, xx, yy - 28, xx - 4, yy - 21, "#c6e9e4", 1);
        line(c, xx, yy - 28, xx + 4, yy - 21, "#c6e9e4", 1);
      }
    }
  c.restore();
}
export function gate(
  c: Ctx,
  x: number,
  y: number,
  mirror: boolean,
  visited: boolean,
) {
  c.save();
  c.translate(x, y);
  c.scale(mirror ? -1 : 1, 1);
  poly(
    c,
    [
      [-30, -5],
      [-30, -98],
      [-19, -110],
      [7, -110],
      [15, -104],
      [34, -104],
      [34, -92],
      [14, -86],
      [14, -16],
      [31, -5],
    ],
    gradient(c, -30, -110, 64, 106, ["#718e96", "#203843", "#66838a"]),
  );
  poly(
    c,
    [
      [-28, -99],
      [-19, -107],
      [7, -107],
      [15, -102],
      [31, -102],
      [31, -96],
      [-28, -96],
    ],
    "#31bdca",
  );
  poly(
    c,
    [
      [-17, -15],
      [-17, -84],
      [-7, -94],
      [23, -94],
      [23, -88],
      [1, -88],
      [-9, -78],
      [-9, -18],
    ],
    "#102832",
    "#d3ded8",
    1.2,
  );
  line(c, 11, -83, 11, -18, visited ? "#b6e6be" : "#43d1d8", 3);
  line(c, -19, -10, 23, -10, "#bbcfc9", 2);
  plate(c, -37, -5, 76, 5, ["#d0ddd3", "#609ca3"]);
  rivet(c, -23, -90);
  rivet(c, -23, -19);
  c.restore();
}
export function robot(
  c: Ctx,
  p: { x: number; y: number; facing: number; vx: number },
  time: number,
) {
  if (!artReady()) return;
  c.save();
  c.translate(p.x, p.y);
  c.drawImage(track, -24, -54, 48, 56);
  for (let i = 0; i < 12; i++) {
    const a =
      (i / 12 + (p.vx ? time * Math.sign(p.vx) * 0.6 : 0)) * Math.PI * 2;
    line(
      c,
      Math.cos(a) * 18,
      -7 + Math.sin(a) * 6,
      Math.cos(a) * 20,
      -7 + Math.sin(a) * 7,
      "#b3b8ac",
      1,
    );
  }
  c.scale(p.facing, 1);
  c.drawImage(body, -24, -54, 48, 56);
  c.restore();
}
