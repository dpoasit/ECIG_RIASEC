const colors = {
  blue: ["#75b8fb", "#1767cb", "#123971"],
  steel: ["#587b91", "#244357", "#0f2635"],
  ivory: ["#efeee0", "#b1c2c6", "#718991"],
};
let grain: HTMLCanvasElement | undefined;
function texture() {
  if (grain) return grain;
  grain = document.createElement("canvas");
  grain.width = 192;
  grain.height = 192;
  const c = grain.getContext("2d")!;
  let seed = 1457;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 430; i++) {
    const x = rand() * 192,
      y = rand() * 192,
      s = 1 + rand() * 9;
    c.fillStyle =
      i % 4 === 0 ? "#c4ae7955" : i % 3 === 0 ? "#e3e3cd70" : "#07152295";
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + s, y - s * 0.3);
    c.lineTo(x + s * 0.4, y + s);
    c.lineTo(x - 2, y + s * 0.3);
    c.closePath();
    c.fill();
  }
  return grain;
}
export function material(
  ctx: CanvasRenderingContext2D,
  kind: keyof typeof colors,
  x: number,
  y: number,
  w: number,
  h: number,
  weathered = true,
) {
  const g = ctx.createLinearGradient(x, y, x + w * 0.55, y + h);
  colors[kind].forEach((c, i) => g.addColorStop(i / 2, c));
  ctx.fillStyle = g;
  ctx.fill();
  if (!weathered) return;
  ctx.save();
  ctx.clip();
  ctx.globalAlpha *= 0.65;
  ctx.fillStyle = ctx.createPattern(texture(), "repeat")!;
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.restore();
}
export function metal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  kind: keyof typeof colors = "blue",
) {
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  material(ctx, kind, x, y, w, h);
  ctx.strokeStyle = "#d2d8cb";
  ctx.lineWidth = 1.4;
  ctx.stroke();
}
export function rivet(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r = 2,
) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = "#152b39";
  ctx.fill();
  ctx.strokeStyle = "#d7dfd6";
  ctx.lineWidth = 0.8;
  ctx.stroke();
}
// The game supplies a clean dark canvas; no background collage or texture.
export function background(_ctx: CanvasRenderingContext2D) {}
