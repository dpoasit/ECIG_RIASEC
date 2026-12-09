// Greybox silhouette traced by structure from checkpoint2 I: aerial, capsule,
// tapered scanner housing, flared lattice mast, collars and heavy arched base.
import { material } from "./materials";
export function drawTower(ctx: CanvasRenderingContext2D) {
  const line = (
    x: number,
    y: number,
    a: number,
    b: number,
    c = "#486984",
    w = 4,
  ) => {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(a, b);
    ctx.strokeStyle = "#adc2c9";
    ctx.lineWidth = w + 1.5;
    ctx.stroke();
    ctx.strokeStyle = w>=5?'#255b94':c;
    ctx.lineWidth = w;
    ctx.stroke();
  };
  const poly = (pts: number[][], fill = "#122232") => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    const xs = pts.map((p) => p[0]),
      ys = pts.map((p) => p[1]),
      x = Math.min(...xs),
      y = Math.min(...ys),
      w = Math.max(...xs) - x,
      h = Math.max(...ys) - y;
    if (fill === "#04080c" || fill === "#05090d") {
      ctx.fillStyle = fill;
      ctx.fill();
    } else material(ctx, h > 250 ? "steel" : "blue", x, y, w, h, false);
    ctx.strokeStyle = "#d6dfd5";
    ctx.lineWidth = 3;
    ctx.stroke();
  };
  ctx.save();
  ctx.lineJoin = "round";
  poly(
    [
      [808, 360],
      [817, 130],
      [823, 130],
      [834, 360],
    ],
    "#244866",
  );
  for (const r of [70, 126])
    for (const start of [-1.3, Math.PI - 1.3]) {
      ctx.beginPath();
      ctx.arc(820, 188, r, start, start + 2.6);
      ctx.strokeStyle = "#267fea";
      ctx.lineWidth = 7;
      ctx.stroke();
    }
  poly(
    [
      [804, 405],
      [838, 405],
      [849, 500],
      [794, 500],
    ],
    "#263f55",
  );
  ctx.beginPath();
  ctx.roundRect(764, 357, 112, 58, 25);
  material(ctx, "blue", 764, 357, 112, 58, false);
  ctx.strokeStyle = "#a9b5bd";
  ctx.lineWidth = 5;
  ctx.stroke();
  poly(
    [
      [786, 463],
      [853, 463],
      [853, 477],
      [786, 477],
    ],
    "#36516a",
  );
  poly(
    [
      [774, 505],
      [865, 505],
      [872, 526],
      [768, 526],
    ],
    "#2b4861",
  );
  poly(
    [
      [750, 526],
      [890, 526],
      [916, 660],
      [724, 660],
    ],
    "#203a50",
  );
  poly(
    [
      [805, 613],
      [835, 613],
      [837, 660],
      [803, 660],
    ],
    "#05090d",
  );
  // Widen the structural rails towards the foot rather than a straight stick.
  const left = (y: number) => 738 - ((y - 680) / 2140) * 100,
    right = (y: number) => 902 + ((y - 680) / 2140) * 100;
  poly(
    [
      [738, 680],
      [753, 680],
      [656, 2820],
      [638, 2820],
    ],
    "#284359",
  );
  poly(
    [
      [887, 680],
      [902, 680],
      [1002, 2820],
      [984, 2820],
    ],
    "#284359",
  );
  line(820, 700, 820, 2820, "#263d50", 7);
  for (let y = 700; y < 2750; y += 190) {
    const end = Math.min(2820, y + 180);
    line(left(y) + 17, y, right(end) - 17, end, "#365570", 6);
    line(right(y) - 17, y, left(end) + 17, end, "#365570", 6);
    line(left(end), end, right(end), end, "#284458", 5);
  }
  for (const y of [1260, 1900, 2240, 2820]) {
    poly(
      [
        [left(y) - 14, y + 20],
        [right(y) + 14, y + 20],
        [right(y) + 14, y + 38],
        [left(y) - 14, y + 38],
      ],
      "#2b4255",
    );
  }
  poly(
    [
      [642, 2855],
      [990, 2855],
      [1024, 2910],
      [1110, 3250],
      [532, 3250],
      [604, 2910],
    ],
    "#142331",
  );
  poly(
    [
      [754, 3250],
      [779, 3042],
      [895, 3042],
      [928, 3250],
    ],
    "#04080c",
  );
  poly(
    [
      [745, 3250],
      [770, 3030],
      [903, 3030],
      [940, 3250],
      [928, 3250],
      [895, 3042],
      [779, 3042],
      [754, 3250],
    ],
    "#3c5a75",
  );
  poly(
    [
      [770, 2935],
      [896, 2935],
      [896, 2963],
      [770, 2963],
    ],
    "#2d4e69",
  );
  poly(
    [
      [540, 3190],
      [622, 3190],
      [622, 3250],
      [540, 3250],
    ],
    "#344f67",
  );
  poly(
    [
      [1004, 3190],
      [1090, 3190],
      [1090, 3250],
      [1004, 3250],
    ],
    "#344f67",
  );
  poly(
    [
      [510, 3250],
      [1125, 3250],
      [1125, 3274],
      [510, 3274],
    ],
    "#293d4e",
  );
  ctx.restore();
}
