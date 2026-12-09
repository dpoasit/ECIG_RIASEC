import bodyUrl from "./assets/robot-body.svg?url";
import trackUrl from "./assets/robot-track.svg?url";
const body = new Image(),
  tread = new Image();
body.src = bodyUrl;
tread.src = trackUrl;
export function createArt(c: CanvasRenderingContext2D) {
  const ivory = "#dedfcb",
    dark = "#0a151b";
  function path(
    d: string,
    fill: string | CanvasGradient,
    edge = ivory,
    width = 2,
  ) {
    const p = new Path2D(d);
    c.fillStyle = fill;
    c.fill(p);
    c.strokeStyle = edge;
    c.lineWidth = width;
    c.stroke(p);
  }
  function grad(
    x: number,
    y: number,
    w: number,
    h: number,
    colors = ["#dc694d", "#be2823", "#6e1f23"],
  ) {
    const g = c.createLinearGradient(x, y, x + w, y + h);
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
    return g;
  }
  function line(
    x: number,
    y: number,
    xx: number,
    yy: number,
    color = ivory,
    width = 1.5,
  ) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(xx, yy);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }
  function plate(x: number, y: number, w: number, h: number, red = true) {
    path(
      `M${x} ${y}h${w}v${h}h-${w}Z`,
      grad(x, y, w, h, red ? undefined : ["#52666a", "#24353e", "#14242b"]),
    );
  }
  function rivet(x: number, y: number, r = 1.7) {
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fillStyle = "#d3d6c3";
    c.fill();
    c.strokeStyle = "#4e5658";
    c.lineWidth = 0.8;
    c.stroke();
  }
  function vent(x: number, y: number, w: number, h: number) {
    plate(x, y, w, h, false);
    for (let yy = y + 5; yy < y + h - 3; yy += 6)
      line(x + 4, yy, x + w - 4, yy, "#9caa9e", 1);
  }
  function deck(x: number, y: number, w: number) {
    plate(x, y, w, 8);
    path(`M${x} ${y + 9}h${w}v20h-${w}Z`, dark, "#a9bbb7", 1.5);
    for (let xx = x + 3; xx < x + w - 6; xx += 40) {
      const end = Math.min(xx + 35, x + w - 3);
      line(xx, y + 11, end, y + 27, "#5d767c", 2.5);
      line(xx, y + 27, end, y + 11, "#bdcbc2", 1.5);
    }
    for (let xx = x + 7; xx < x + w; xx += 55) rivet(xx, y + 4, 1.2);
  }
  function tower() {
    // Both halves use this exact same profile, mirrored about x=610.
    // Only the left half has exterior cladding; the right is the exposed section.
    const half =
      "M0 100L390 245V315Q605 360 720 465L650 735L480 835L545 1770L690 2340H0Z";
    const fascia = "M0 265Q445 278 720 465L708 505Q445 322 0 312Z";
    const windows = "M0 323Q435 330 700 517L652 685Q416 510 0 525Z";
    const waist = "M0 536Q420 520 652 696L642 740Q411 575 0 583Z";
    const collar = "M0 730Q310 723 480 835V877Q310 772 0 776Z";
    for (const side of [-1, 1]) {
      c.save();
      c.translate(610, 0);
      c.scale(side, 1);
      const outline = new Path2D(half);
      c.save();
      c.clip(outline);
      path(
        half,
        grad(
          0,
          100,
          690,
          2240,
          side < 0
            ? ["#c84330", "#b42b25", "#731d22"]
            : ["#17262c", "#0b161d", "#202d32"],
        ),
        ivory,
        3,
      );
      if (side < 0) {
        // Complete outer surface: roof, upper glazing, observation bay, trunk and foot.
        path(
          "M0 150L372 254V305Q210 243 0 223Z",
          grad(0, 150, 390, 155, ["#1d3e4b", "#0b1e29", "#29434a"]),
        );
        for (let x = 70; x < 365; x += 85)
          line(x, 153 + x * 0.27, x, 224 + x * 0.21, "#cad2c8", 2);
        path(fascia, grad(0, 265, 720, 240));
        path(
          windows,
          grad(0, 325, 700, 350, ["#183b49", "#091923", "#284451"]),
        );
        // Mullions follow the same curved glazing profile, not a tilted second building.
        for (let t = 0.12; t < 0.96; t += 0.16) {
          const x = 700 * t,
            yt = 323 + 194 * t * t,
            yb = 525 + 160 * t * t;
          line(x, yt, x - 20 * t, yb, "#c6d0c5", 2);
          line(x + 6, yt + 3, x - 20 * t + 6, yb - 2, "#506b70", 1);
        }
        path(
          "M0 431Q430 415 677 601L674 613Q428 430 0 443Z",
          "#223840",
          "#d0d6c9",
          1.5,
        );
        path(waist, grad(0, 536, 650, 210));
        path("M0 583Q410 575 642 740L480 835Q307 723 0 730Z", dark);
        for (let x = 90; x < 580; x += 100)
          line(x, 590 + x * 0.21, x - 18, 735 + x * 0.12, "#85938b", 1.5);
        path(collar, grad(0, 730, 490, 150));
        path("M0 788Q300 784 474 888L538 1765H0Z", grad(0, 788, 545, 990));
        for (let y = 960; y < 1750; y += 165) {
          line(12, y, 480 + (y - 960) * 0.07, y + 14, "#812824", 1);
          rivet(18, y + 7);
          rivet(470 + (y - 960) * 0.07, y + 19);
        }
        path("M0 1770H545L690 2340H0Z", grad(0, 1770, 690, 570));
        path("M260 2340L211 2115L455 2100L528 2340Z", dark);
        path(
          "M285 2340L239 2137L431 2124L499 2340Z",
          "#182930",
          "#88958d",
          1.5,
        );
        plate(35, 2200, 104, 140, false);
        plate(27, 2180, 120, 14);
        path("M48 2340V2214H125V2340", dark);
        line(55, 2224, 55, 2330, "#dc5240", 3);
        for (const [x, y] of [
          [420, 1010],
          [455, 1510],
          [530, 1870],
        ])
          vent(x, y, 30, 55);
      } else {
        // Cut face: dark room volumes, exposed pipes and floor cut lines only.
        // No red exterior facade or exterior windows on this half.
        for (const y of [340, 780, 1220, 1660, 2100]) {
          line(10, y, 655, y, "#526264", 2);
          line(10, y + 12, 655, y + 12, "#23363c", 3);
        }
        for (const [x, y] of [
          [510, 540],
          [430, 980],
          [457, 1440],
          [530, 1870],
          [585, 2250],
        ])
          vent(x, y, 30, 50);
        path(
          "M15 2140H635L675 2327H15Z",
          grad(15, 2140, 650, 190, ["#20343a", "#0c1c24", "#172a31"]),
        );
        line(15, 2260, 660, 2260, "#6d7d76", 2);
        plate(75, 2190, 70, 150, false);
      }
      c.restore();
      // Identical outside edges: mirrored from one canonical path.
      c.strokeStyle = ivory;
      c.lineWidth = 3;
      c.stroke(outline);
      c.restore();
    }
    line(610, 100, 610, 2340, "#e3dfc7", 9);
    line(617, 110, 617, 2335, "#65716a", 1.5);
    for (let y = 275; y < 2320; y += 115) rivet(610, y, 2);
    // Rail midpoint is x=610, matching the fan; render beyond the half-section clip.
    for (const x of [561, 646]) {
      plate(x, 820, 13, 1264, false);
      for (const y of [835, 1190, 1630, 2050]) {
        plate(x - 5, y, 23, 18, false);
        rivet(x + 6.5, y + 8);
      }
    }
  }
  function gate(x: number, y: number, visited: boolean) {
    c.save();
    c.translate(x, y);
    path(
      "M-28 0V-92L-20 -104H9L17 -98H34V-88L12 -84V-12L30 0Z",
      grad(-28, -104, 62, 104, ["#617879", "#15272f", "#455963"]),
    );
    path("M-22 -98H11L18 -94H30V-90H-22Z", "#a9513d");
    line(-16, -11, -16, -80);
    line(-16, -80, -8, -89);
    line(8, -78, 8, -12, visited ? "#b4d9aa" : "#ee6550", 3);
    plate(-34, -5, 70, 5);
    path("M-40 0H42V7H-40Z", "#243940");
    rivet(-23, -85);
    rivet(-23, -16);
    c.restore();
  }
  function fan(x: number, y: number, on: boolean, time: number) {
    c.save();
    c.translate(x, y);
    path(
      "M-70 0V-30L-58 -43H54L70 -29V0Z",
      grad(-70, -43, 140, 43, ["#4c5b5d", "#14252d", "#263c42"]),
    );
    path("M-58 -39H54L61 -30H-65Z", "#b92f29");
    for (const xx of [-60, 60]) rivet(xx, -8);
    c.beginPath();
    c.arc(0, -19, 16, 0, 7);
    c.fillStyle = "#101f26";
    c.fill();
    c.strokeStyle = ivory;
    c.lineWidth = 2;
    c.stroke();
    c.save();
    c.translate(0, -19);
    c.rotate(on ? time * 6 : 0);
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI / 2);
      path("M3 -3L5 -12Q15 -10 11 -3Z", on ? "#ed7255" : "#788684", ivory, 1);
    }
    c.restore();
    for (const xx of [-49, 32])
      for (let yy = -25; yy < -5; yy += 5)
        line(xx, yy, xx + 17, yy, "#80918a", 1);
    c.restore();
  }
  function robot(x: number, y: number, facing: number) {
    c.save();
    c.translate(x, y);
    if (
      body.complete &&
      body.naturalWidth &&
      tread.complete &&
      tread.naturalWidth
    ) {
      c.drawImage(tread, -24, -54, 48, 56);
      c.scale(facing, 1);
      c.drawImage(body, -24, -54, 48, 56);
    } else plate(-15, -50, 30, 50, false);
    c.restore();
  }
  return { tower, deck, gate, fan, robot };
}
