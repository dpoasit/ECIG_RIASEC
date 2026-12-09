import { track } from "./model";
import bodyUrl from "./assets/robot-body.svg?url";
import trackUrl from "./assets/robot-track.svg?url";
const body = new Image(),
  tread = new Image();
body.src = bodyUrl;
tread.src = trackUrl;
const ivory = "#d6dfd2";
export function createArt(c: CanvasRenderingContext2D) {
  const stroke = (
    path: string,
    fill: string | CanvasGradient,
    width = 3,
    edge = ivory,
  ) => {
    const p = new Path2D(path);
    c.fillStyle = fill;
    c.fill(p);
    c.strokeStyle = edge;
    c.lineWidth = Math.max(0.7, width * 0.62);
    c.stroke(p);
  };
  const green = (x: number, y: number, size: number, dark = false) => {
    const g = c.createLinearGradient(x, y, x + size, y + size * 0.4);
    g.addColorStop(0, dark ? "#354b43" : "#8eac70");
    g.addColorStop(0.48, dark ? "#203730" : "#5f8245");
    g.addColorStop(1, dark ? "#11231f" : "#314e38");
    return g;
  };
  function rivet(x: number, y: number, r = 1.7) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fillStyle = "#d2dcca";
    c.fill();
    c.strokeStyle = "#35534a";
    c.lineWidth = 0.8;
    c.stroke();
  }
  function seam(x: number, y: number, w: number, h: number) {
    stroke(`M${x} ${y}h${w}v${h}h-${w}Z`, green(x, y, w, true), 1.6, "#879e8a");
    stroke(
      `M${x + 4} ${y + h - 4}V${y + 4}H${x + w - 4}`,
      "transparent",
      1,
      "#a5b79c",
    );
    for (const xx of [x + 7, x + w - 7])
      for (const yy of [y + 7, y + h - 7]) rivet(xx, yy, 1.3);
  }
  function tree(x: number, y: number, scale = 1) {
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    stroke("M-5 0V-91H5V0Z", "#243e31", 2);
    stroke("M-4 -15Q-37 -27 -35 -57M4 -15Q36 -27 35 -57", "#162f27", 2);
    for (let i = 0; i < 3; i++) {
      const width = 62 - i * 17,
        top = -105 - i * 35,
        base = -55 - i * 38;
      stroke(
        `M${-width} ${base}C${-width + 10} ${base - 18} ${-width * 0.45} ${top} 0 ${top}C${width * 0.45} ${top} ${width - 10} ${base - 18} ${width} ${base}Q${width} ${base + 19} 0 ${base + 19}Q${-width} ${base + 19} ${-width} ${base}Z`,
        green(-width, top, width * 2),
        3,
      );
      stroke(
        `M${-width} ${base}H${width}Q${width - 4} ${base + 19} 0 ${base + 19}Q${-width + 4} ${base + 19} ${-width} ${base}Z`,
        "#153a2d",
        2,
      );
    }
    c.restore();
  }
  function deck(x: number, y: number, width: number) {
    stroke(`M${x} ${y}h${width}v8H${x}Z`, green(x, y, width), 2);
    stroke(`M${x} ${y + 9}h${width}v24H${x}Z`, "#101e21", 2);
    c.beginPath();
    for (let i = x + 3; i < x + width - 3; i += 44) {
      const end = Math.min(i + 38, x + width - 3);
      c.moveTo(i, y + 12);
      c.lineTo(end, y + 30);
      c.moveTo(i, y + 30);
      c.lineTo(end, y + 12);
    }
    c.strokeStyle = "#a7b9b0";
    c.lineWidth = 1.5;
    c.stroke();
    for (let i = x + 7; i < x + width; i += 54) rivet(i, y + 4, 1.2);
  }
  function architecture() {
    // Background structure only: it never changes the approved collision model.
    stroke(
      "M1040 1600V1020Q1000 845 620 739V691Q980 729 1080 882V710H1220V890Q1320 740 1710 692V737Q1340 845 1260 1020V1600Z",
      green(620, 700, 1150, true),
      5,
    );
    stroke(
      "M654 740Q1026 851 1070 1020M691 745Q1050 843 1090 1020M1662 743Q1310 840 1228 1012M1617 753Q1290 841 1210 1005",
      "#102a24",
      3,
    );
    stroke("M1080 1005H1260V1600H1080Z", green(1080, 1005, 250), 4);
    // Extend the lower building to the existing friend door instead of relocating it.
    stroke("M390 1335H1370V1600H390Z", green(390, 1335, 950, true), 4);
    for (const x of [404, 762, 1090, 1355])
      stroke(`M${x} 1335h12v265h-12Z`, "#758a7d", 1);
    for (const [x, w] of [
      [520, 218],
      [788, 274],
      [1194, 138],
    ]) {
      seam(x, 1360, w, 216);
      for (let dx = 15; dx < w - 10; dx += 24)
        stroke(`M${x + dx} 1374V1562`, "transparent", 1, "#52685a");
    }
    for (let y = 1040; y < 1260; y += 76) seam(1184, y, 54, 56);
    for (const [x, y, s] of [
      [540, 1310, 0.8],
      [690, 1310, 1.1],
      [925, 1310, 0.7],
      [1310, 1310, 0.85],
      [180, 1600, 0.8],
      [290, 1600, 1.1],
      [70, 1600, 0.55],
    ])
      tree(x, y, s);
    deck(382, 1310, 1000);
    stroke(
      "M382 1250V1310M1382 1250V1310M382 1254H1382M382 1279H1382M382 1302H1382",
      "#1a362a",
      3,
    );
    for (let x = 410; x < 1380; x += 73)
      stroke(`M${x} 1252V1310`, "#183227", 2);
    deck(30, 1600, 1335);
    stroke(
      "M395 1600V1509L410 1494H487L501 1509V1600Z",
      green(395, 1494, 110),
      3,
    );
    stroke("M415 1600V1520L425 1510H473L484 1520V1600Z", "#081613", 2);
    stroke("M474 1550v10", "#e8cd6e", 3, "#e8cd6e");
    // Ivory outer ladder, dark recess and warm rungs, matching the reference.
    stroke("M1124 700H1176V1600H1124Z", "#0b201b", 3);
    for (const x of [1134, 1166]) stroke(`M${x} 700V1600`, "#d6dbb5", 3);
    for (let y = 710; y < 1600; y += 24)
      stroke(`M1134 ${y}H1166`, "#e1c96e", 2, "#e1c96e");
  }
  function ring(front: boolean, from: number, to: number) {
    let d = "";
    const samples: number[] = [];
    for (let s = from; s < to; s += 5) samples.push(s);
    samples.push(to);
    for (const s of samples) {
      const p = track(s, front);
      d += `${s === from ? "M" : "L"}${p.x} ${p.y}`;
    }
    for (const s of [...samples].reverse()) {
      const p = track(s, front);
      d += `L${p.x} ${p.y + (front ? 66 : 38)}`;
    }
    stroke(d + "Z", green(150, 200, 2000, !front), 3);
    c.save();
    const clip = new Path2D(d + "Z");
    c.clip(clip);
    // Panel joints and restrained pigment bands, matching the preceding levels.
    for (let s = Math.ceil(from / 100) * 100; s < to; s += 100) {
      const p = track(s, front),
        depth = front ? 66 : 38;
      stroke(
        `M${p.x} ${p.y + 3}V${p.y + depth - 3}`,
        "transparent",
        1.5,
        "#304c3a",
      );
      rivet(p.x + 5, p.y + 7, 1.2);
      rivet(p.x + 5, p.y + depth - 7, 1.2);
    }
    c.restore();
    c.beginPath();
    for (const s of samples) {
      const p = track(s, front);
      if (s === from) c.moveTo(p.x, p.y + 9);
      else c.lineTo(p.x, p.y + 9);
    }
    c.strokeStyle = "#8fa886";
    c.lineWidth = 1;
    c.stroke();
  }
  function gate(x: number, y: number, visited: boolean) {
    c.save();
    c.translate(x, y);
    stroke(
      "M-28 0V-92L-20 -104H9L17 -98H34V-88L12 -84V-12L30 0Z",
      green(-28, -104, 104, true),
      2,
    );
    stroke("M-22 -98H11L18 -94H30V-90H-22Z", "#7f9a61", 1.5);
    stroke("M-16 -11V-80L-8 -89H6V-12Z", "#152521", 1.5);
    stroke(
      "M8 -78V-12",
      visited ? "#f1db83" : "#98c775",
      3,
      visited ? "#f1db83" : "#98c775",
    );
    stroke("M-34 -5H36V0H-34Z", "#8b9e7a", 2);
    stroke("M-39 0H41V6H-39Z", "#354942", 2);
    rivet(-23, -85);
    rivet(-23, -16);
    c.restore();
  }
  function robot(facing: number) {
    if (
      body.complete &&
      body.naturalWidth &&
      tread.complete &&
      tread.naturalWidth
    ) {
      c.drawImage(tread, -24, -54, 48, 56);
      c.save();
      c.scale(facing, 1);
      c.drawImage(body, -24, -54, 48, 56);
      c.restore();
    } else
      stroke("M-18 0V-10H-12V-30H-16V-52H16V-30H12V-10H18V0Z", "#c7cfba", 2);
  }
  function companion(facing: number, time: number) {
    c.save();
    c.translate(0, -23 + Math.sin(time * 3) * 1.5);
    c.scale(facing, 1);
    const g = c.createRadialGradient(-7, -9, 1, 0, 0, 20);
    g.addColorStop(0, "#ffffe6");
    g.addColorStop(0.7, "#d6d7b9");
    g.addColorStop(1, "#6b7d69");
    stroke("M0 -20C24 -20 25 18 0 20C-25 18 -24 -20 0 -20Z", g, 2);
    stroke("M8 -13C22 -14 24 9 11 12C3 9 2 -8 8 -13Z", "#122620", 2);
    stroke("M13 -5V4", "#f2d55b", 3, "#f2d55b");
    stroke("M-9 19H9L5 24H-5Z", "#707e60", 1);
    stroke("M-3 -20V-29", "#d9dfc6", 2);
    c.restore();
  }
  return { architecture, ring, deck, gate, robot, companion, tree };
}
