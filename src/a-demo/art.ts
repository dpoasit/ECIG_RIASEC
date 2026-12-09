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
type C = CanvasRenderingContext2D;
const ivory = "#e0dfc4",
  dark = "#0b1318";
function grad(
  c: C,
  x: number,
  y: number,
  w: number,
  h: number,
  colors = ["#fbe594", "#e7b928", "#887022"],
) {
  const g = c.createLinearGradient(x, y, x + w, y + h);
  colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
  return g;
}
function line(
  c: C,
  x: number,
  y: number,
  x2: number,
  y2: number,
  color = ivory,
  width = 2,
) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x2, y2);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
function poly(
  c: C,
  p: number[][],
  fill: string | CanvasGradient,
  stroke = ivory,
  width = 2,
) {
  c.beginPath();
  p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  c.strokeStyle = stroke;
  c.lineWidth = width;
  c.stroke();
}
function plate(c: C, x: number, y: number, w: number, h: number, gold = true) {
  c.fillStyle = grad(
    c,
    x,
    y,
    w,
    h,
    gold ? undefined : ["#677b7d", "#273b44", "#192a33"],
  );
  c.fillRect(x, y, w, h);
  c.strokeStyle = ivory;
  c.lineWidth = 2;
  c.strokeRect(x, y, w, h);
}
function circle(
  c: C,
  x: number,
  y: number,
  r: number,
  fill = dark,
  stroke = ivory,
  width = 2,
) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
  c.strokeStyle = stroke;
  c.lineWidth = width;
  c.stroke();
}
function rivet(c: C, x: number, y: number) {
  circle(c, x, y, 2, "#e9e1b4", "#697276", 0.7);
}
export function deck(c: C, s: { x: number; y: number; w: number }, lit = true) {
  c.save();
  plate(c, s.x, s.y, s.w, 6, lit);
  c.fillStyle = dark;
  c.fillRect(s.x, s.y + 7, s.w, 16);
  c.strokeStyle = "#a0aeaa";
  c.lineWidth = 1.5;
  c.strokeRect(s.x, s.y + 7, s.w, 16);
  for (let x = s.x + 3; x < s.x + s.w - 15; x += 36) {
    const end = Math.min(x + 32, s.x + s.w - 3);
    line(c, x, s.y + 8, end, s.y + 22, "#667f80", 2.5);
    line(c, x, s.y + 22, end, s.y + 8, "#c0cfca", 1.5);
  }
  for (let x = s.x + 7; x < s.x + s.w; x += 53) rivet(c, x, s.y + 3);
  c.restore();
}
export function lantern(c: C, x: number, y: number, on: boolean, time: number) {
  c.save();
  c.translate(x, y);
  plate(c, -9, -63, 18, 63, on);
  plate(c, -17, -8, 34, 8, on);
  poly(
    c,
    [
      [-25, -68],
      [-25, -124],
      [25, -124],
      [25, -68],
    ],
    grad(c, -25, -124, 50, 56, ["#2f3d3c", "#111c22"]),
    ivory,
  );
  for (const xx of [-20, 20])
    line(c, xx, -120, xx, -72, on ? "#e9ce65" : "#849694", 2);
  c.beginPath();
  c.moveTo(-35, -125);
  c.bezierCurveTo(-17, -127, -12, -138, -9, -149);
  c.lineTo(9, -149);
  c.bezierCurveTo(12, -138, 17, -127, 35, -125);
  c.closePath();
  c.fillStyle = grad(
    c,
    -35,
    -150,
    70,
    25,
    on ? undefined : ["#7e8a7b", "#364747"],
  );
  c.fill();
  c.strokeStyle = ivory;
  c.lineWidth = 2;
  c.stroke();
  line(c, -24, -125, 0, -150);
  line(c, 24, -125, 0, -150);
  circle(c, 0, -153, 3, "#e3d28c");
  plate(c, -28, -70, 56, 6, on);
  if (on) {
    const g = c.createRadialGradient(0, -99, 2, 0, -99, 100);
    g.addColorStop(0, "#fbe68744");
    g.addColorStop(1, "#fbe68700");
    c.fillStyle = g;
    c.fillRect(-100, -199, 200, 200);
  }
  c.beginPath();
  c.moveTo(0, -116);
  c.bezierCurveTo(-3, -106, -12, -100, -5, -92);
  c.bezierCurveTo(4, -82, 12, -98, 3, -104);
  c.quadraticCurveTo(2, -96, 0, -93);
  c.quadraticCurveTo(-4, -102, 0, -116);
  c.strokeStyle = on ? "#fff1b0" : "#697f7f";
  c.lineWidth = 1.5;
  c.stroke();
  if (on) {
    c.globalAlpha = 0.55 + 0.2 * Math.sin(time * 3);
    circle(c, 0, -98, 3, "#ffeb95", "#f2d679", 1);
  }
  c.restore();
}
export function gate(
  c: C,
  x: number,
  y: number,
  right: boolean,
  visited: boolean,
) {
  c.save();
  c.translate(x, y);
  c.scale(right ? -1 : 1, 1);
  poly(
    c,
    [
      [-28, 0],
      [-28, -92],
      [-20, -104],
      [9, -104],
      [17, -98],
      [34, -98],
      [34, -88],
      [12, -84],
      [12, -12],
      [30, 0],
    ],
    grad(c, -28, -104, 62, 104, ["#617879", "#15272f", "#455963"]),
  );
  poly(
    c,
    [
      [-22, -98],
      [11, -98],
      [18, -94],
      [30, -94],
      [30, -90],
      [-22, -90],
    ],
    "#c8ae53",
  );
  line(c, -16, -11, -16, -80, "#d3d7c7", 1.5);
  line(c, -16, -80, -8, -89, "#d3d7c7", 1.5);
  line(c, 8, -78, 8, -12, visited ? "#b8ddb4" : "#efd162", 3);
  plate(c, -34, -5, 70, 5);
  rivet(c, -23, -85);
  rivet(c, -23, -16);
  c.restore();
}
function icon(c: C, id: number) {
  c.strokeStyle = "#ffdc5c";
  c.fillStyle = "#f6d64c";
  c.lineWidth = 3;
  if (id === 0) {
    c.beginPath();
    c.ellipse(-7, 17, 10, 6, -0.3, 0, Math.PI * 2);
    c.fill();
    line(c, 1, 15, 1, -24, "#f6d64c", 4);
    c.beginPath();
    c.moveTo(1, -24);
    c.bezierCurveTo(23, -17, 24, -7, 9, -4);
    c.lineTo(9, -10);
    c.quadraticCurveTo(16, -13, 1, -19);
    c.closePath();
    c.fill();
  }
  if (id === 1) {
    c.beginPath();
    c.ellipse(-3, -2, 22, 25, -0.4, 0, Math.PI * 2);
    c.stroke();
    for (const [x, y] of [
      [-12, -14],
      [0, -18],
      [-14, 0],
    ])
      circle(c, x, y, 3, dark, ivory, 1);
    poly(
      c,
      [
        [-5, 24],
        [20, -26],
        [26, -27],
        [27, -21],
        [2, 26],
      ],
      "#efcf59",
    );
  }
  if (id === 2) {
    c.beginPath();
    c.moveTo(-13, 15);
    c.bezierCurveTo(-13, -10, 3, -25, 25, -29);
    c.bezierCurveTo(21, -3, 8, 14, -13, 15);
    c.closePath();
    c.fill();
    c.strokeStyle = ivory;
    c.lineWidth = 1.5;
    c.stroke();
    c.beginPath();
    c.moveTo(18, -22);
    c.quadraticCurveTo(-3, 3, -12, 25);
    c.quadraticCurveTo(-17, 36, -23, 27);
    c.stroke();
  }
  if (id === 3) {
    circle(c, 0, 0, 25, "#e8c134", ivory, 2);
    for (let i = 0; i < 6; i++) {
      c.save();
      c.rotate((i * Math.PI) / 3);
      poly(
        c,
        [
          [0, -9],
          [17, -18],
          [24, -5],
          [8, 7],
        ],
        "#d8b62c",
        dark,
        1.7,
      );
      c.restore();
    }
    circle(c, 0, 0, 9, dark, dark, 1);
  }
}
export function ring(c: C, x: number, y: number) {
  c.save();
  c.translate(x, y);
  // Two open architectural arches, with real thickness and edged metal bands.
  for (const [rx, ry, cy] of [
    [440, 450, 0],
    [344, 360, 47],
  ]) {
    for (const [width, color] of [
      [31, ivory],
      [25, "#a78419"],
      [19, "#edc83e"],
      [3, "#f8e6a2"],
    ] as [number, string][]) {
      c.beginPath();
      c.ellipse(0, cy, rx, ry, 0, 0.86, Math.PI - 0.86, true);
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke();
    }
    for (let a = Math.PI + 0.18; a < 2 * Math.PI - 0.18; a += 0.075) {
      line(
        c,
        Math.cos(a) * (rx - 7),
        cy + Math.sin(a) * (ry - 7),
        Math.cos(a) * (rx + 7),
        cy + Math.sin(a) * (ry + 7),
        "#b79637",
        1,
      );
    }
  }
  for (const sign of [-1, 1]) {
    c.save();
    c.scale(sign, 1);
    poly(
      c,
      [
        [232, 316],
        [258, 305],
        [285, 336],
        [285, 388],
        [261, 391],
        [255, 441],
        [223, 441],
      ],
      grad(c, 220, 316, 70, 130),
    );
    circle(c, 264, 350, 10, dark, ivory, 2);
    plate(c, 291, 348, 123, 168, false);
    plate(c, 301, 365, 103, 136);
    plate(c, 308, 374, 89, 118);
    for (const xx of [297, 408]) for (const yy of [359, 504]) rivet(c, xx, yy);
    poly(
      c,
      [
        [280, 347],
        [280, 334],
        [292, 334],
        [302, 314],
        [394, 314],
        [402, 334],
        [420, 334],
        [420, 347],
      ],
      "#2a3739",
    );
    plate(c, 249, 522, 209, 31);
    plate(c, 234, 553, 250, 50);
    line(c, 244, 591, 473, 591, "#fff0b2", 2);
    c.restore();
  }
  // Recessed staircase: scenic relief behind the playable suspended platforms.
  poly(
    c,
    [
      [-185, 468],
      [185, 468],
      [245, 621],
      [-245, 621],
    ],
    grad(c, -245, 470, 490, 150, ["#253239", "#0a1419"]),
    "#9da9a4",
    2,
  );
  for (let i = 0; i < 8; i++) {
    const yy = 474 + i * 19,
      xx = 188 + i * 7;
    line(c, -xx, yy, xx, yy, "#9eaaa6", 2);
    line(c, -xx, yy + 3, xx, yy + 3, "#273d43", 2);
  }
  poly(
    c,
    [
      [-215, 468],
      [-181, 468],
      [-232, 621],
      [-270, 621],
    ],
    grad(c, -270, 468, 90, 153),
  );
  poly(
    c,
    [
      [215, 468],
      [181, 468],
      [232, 621],
      [270, 621],
    ],
    grad(c, 180, 468, 90, 153),
  );
  const badges = [
    [-313, -290],
    [313, -290],
    [-352, 235],
    [352, 235],
  ];
  badges.forEach(([bx, by], i) => {
    circle(c, bx, by, 66, "#c5a024", ivory, 3);
    circle(c, bx, by, 55, dark, "#fff1b1", 2);
    c.save();
    c.translate(bx, by);
    c.scale(1.4, 1.4);
    icon(c, i);
    c.restore();
  });
  plate(c, -17, -480, 34, 116);
  plate(c, -7, -470, 14, 93, false);
  circle(c, 0, -348, 20, "#d2ad30", ivory, 3);
  circle(c, 0, -348, 12, dark, ivory, 1.5);
  circle(c, 0, -303, 17, "#c5a024", ivory, 2);
  circle(c, 0, -303, 10, dark, ivory, 1);
  c.restore();
}
export function robot(
  c: C,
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
      "#bac4b8",
      1,
    );
  }
  c.scale(p.facing, 1);
  c.drawImage(body, -24, -54, 48, 56);
  c.restore();
}
