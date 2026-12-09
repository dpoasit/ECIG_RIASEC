import { realms, type Dimension } from "./data";
import { landmarkDetails } from "./landmark-details";
export function towerSvg(d: Dimension) {
  const c = realms[d].color;
  const beam = (x: number, y: number, w: number, h: number) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" fill-opacity=".08" stroke="#d9e1dc" stroke-opacity=".6"/><path d="M${x} ${y}l${w} ${h}m0-${h}l-${w} ${h}" fill="none" stroke="${c}" stroke-opacity=".75"/>`;
  let body = "";
  if (d === "R")
    body = `<path d="M200 555V185h50v370M220 185V100l25-25 28 36-23 74" fill="${c}" fill-opacity=".26" stroke="#e3d7c9"/>${Array.from({ length: 7 }, (_, i) => beam(205, 200 + i * 45, 40, 45)).join("")}${beam(66, 150, 280, 30)}<path d="M74 150 225 83 345 150M345 180v128m-12 0a12 12 0 0 0 24 0m-12 6v35" fill="none" stroke="${c}" stroke-width="3"/><rect x="112" y="365" width="148" height="22" fill="${c}" fill-opacity=".2" stroke="#aaa"/><path d="m112 365 67-53 81 53" fill="none" stroke="#eee"/><path d="M170 555h116v35H170Z" fill="${c}" fill-opacity=".4" stroke="#ddd"/>`;
  if (d === "I")
    body = `<path d="M160 578 187 510 203 219h42l18 291 27 68Z" fill="${c}" fill-opacity=".2" stroke="#adcbf5"/>${Array.from({ length: 6 }, (_, i) => beam(202 - i * 3, 250 + i * 43, 45 + i * 6, 43)).join("")}<path d="M184 219h78v-28h-78Zm40-28V104" fill="none" stroke="#cedffc" stroke-width="2"/><circle cx="224" cy="95" r="16" fill="${c}" fill-opacity=".4" stroke="#eee"/><g fill="none" stroke="${c}" opacity=".6"><circle cx="224" cy="95" r="30"/><circle cx="224" cy="95" r="48"/><path d="M151 58a85 85 0 0 0 0 74m146-74a85 85 0 0 1 0 74"/></g><path d="M177 324h151v19H177M189 422h-70v19h70" fill="none" stroke="#dce8f6"/>`;
  if (d === "A")
    body = `<path d="M87 559V290a137 137 0 0 1 274 0v269h-35V289a102 102 0 0 0-204 0v270Z" fill="${c}" fill-opacity=".17" stroke="#ddd9aa" stroke-width="2"/><path d="M100 545V291a124 124 0 0 1 248 0v254" fill="none" stroke="${c}"/><circle cx="224" cy="305" r="77" fill="none" stroke="${c}" opacity=".25"/>${Array.from(
      { length: 7 },
      (_, i) => {
        const a = (i / 6) * Math.PI;
        const x = 224 - Math.cos(a) * 120,
          y = 295 - Math.sin(a) * 120;
        return `<circle cx="${x}" cy="${y}" r="14" fill="#151508" stroke="#dfd685"/><circle cx="${x}" cy="${y}" r="8" fill="${c}" fill-opacity=".3"/>`;
      },
    ).join(
      "",
    )}<path d="M165 559v-17h118v17m-134 0v16h150v-16m-167 16v16h184v-16" fill="none" stroke="#dfd9af"/><path d="m224 267 11 27 27 11-27 11-11 27-11-27-27-11 27-11Z" fill="${c}" fill-opacity=".6"/>`;
  if (d === "S")
    body = `<ellipse cx="224" cy="240" rx="163" ry="55" fill="${c}" fill-opacity=".15" stroke="#c4d7b0" stroke-width="2"/><ellipse cx="224" cy="235" rx="139" ry="39" fill="#050907" stroke="${c}"/><path d="M83 265Q195 318 203 444v111h42V444q8-126 120-179" fill="${c}" fill-opacity=".2" stroke="#adbb9e"/><path d="M203 446h42m-42 23h42m-42 23h42m-42 23h42m-42 23h42" stroke="#d4dfc1"/><path d="M130 555h185v30H130Z" fill="${c}" fill-opacity=".23" stroke="#b9c7a6"/><g fill="${c}" fill-opacity=".3" stroke="#afc09d"><path d="m114 218 18-31 18 31-18-13Z"/><path d="m281 200 18-31 18 31-18-13Z"/><path d="m304 269 18-31 18 31-18-13Z"/></g>`;
  if (d === "E")
    body = `<path d="M126 572q77-60 71-196l-15-129-15-45 12-83 71-27 79 28 13 84-24 43-12 129q-5 136 51 196Z" fill="${c}" fill-opacity=".27" stroke="#dbc1bd"/><path d="M171 143h163m-169 33h173m-153 46h133m-120 48h107m-105 46h101m-100 45h100m-99 50h99m-112 55h122m-147 55h158" stroke="#a6a3a0" fill="none"/><path d="M252 112v457" stroke="#fff200" stroke-width="2"/>${[152, 239, 340, 450, 551].map((y) => `<circle cx="252" cy="${y}" r="7" fill="#151205" stroke="#fff200"/>`).join("")}`;
  if (d === "C")
    body = `<path d="M124 576V242h43v-84h139v418Z" fill="${c}" fill-opacity=".19" stroke="#c0e1df"/><path d="M167 158v-27h105v27m-27-27V71l25 9-25 10" fill="none" stroke="${c}"/>${Array.from({ length: 5 }, (_, i) => `<path d="M143 ${270 + i * 56}h143v38H143Z" fill="none" stroke="#88b8bb"/><path d="M153 ${276 + i * 56}h37v26h-37m48-26h37v26h-37m48-26h27v26h-27" fill="${c}" fill-opacity=".12" stroke="${c}" stroke-opacity=".5"/>`).join("")}<path d="M104 576h219v20H104Z" fill="${c}" fill-opacity=".3" stroke="#afdbdc"/>`;
  body += landmarkDetails(d, c);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 450 650" width="450" height="650"><defs><filter id="wash"><feTurbulence type="fractalNoise" baseFrequency=".015" numOctaves="3" seed="5"/><feDisplacementMap in="SourceGraphic" scale="13"/></filter><radialGradient id="glow"><stop stop-color="${c}" stop-opacity=".27"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient></defs><ellipse cx="230" cy="380" rx="210" ry="250" fill="url(#glow)" filter="url(#wash)"/><g>${body}</g><path d="M45 598H400m-325 9h300" stroke="${c}" stroke-opacity=".4"/><g fill="${c}" opacity=".7"><circle cx="63" cy="365" r="2"/><circle cx="352" cy="389" r="2"/><circle cx="316" cy="88" r="2"/><circle cx="122" cy="112" r="1"/></g></svg>`;
}
export const svgUrl = (svg: string) =>
  "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
