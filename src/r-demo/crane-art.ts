// Presentation only. All playable surfaces remain owned by model.ts.
import { TOWER_CENTER } from './model';
import { materialPath } from './materials';
export function drawCrane(ctx:CanvasRenderingContext2D){
  ctx.save();ctx.lineJoin='round';
  const shape=(points:number[][],fill='#a46335',stroke='#dbc9ad',width=2)=>{ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),x=Math.min(...xs),y=Math.min(...ys);if(['#0e171e','#16262f','#273c44'].includes(fill)){ctx.fillStyle=fill;ctx.fill();}else materialPath(ctx,['#a46335','#af6b38','#79553b','#60452f'].includes(fill)?'orange':'steel',x,y,Math.max(...xs)-x,Math.max(...ys)-y);ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();};
  const line=(x:number,y:number,x2:number,y2:number,color='#d1ad83',width=2)=>{ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();};
  const box=(x:number,y:number,w:number,h:number,fill='#a46335')=>shape([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],fill);
  // Flared foundation, rotating tower collar, open blower shafts and lattice mast.
  shape([[480,2220],[680,2220],[706,2350],[760,2470],[408,2470],[452,2350]],'#26343c');
  box(TOWER_CENTER-187.5,2470,375,20,'#58636a');box(TOWER_CENTER-119.5,2217,239,28);box(TOWER_CENTER-93.5,2190,187,27);
  box(553,2375,64,95,'#0e171e');line(561,2467,561,2383);line(561,2383,610,2383);
  box(505,585,18,1605);box(656,585,18,1605);
  for(let y=1515;y<2140;y+=130){line(524,y,655,y+120,'#eb843c',7);line(655,y,524,y+120,'#eb843c',7);line(523,y+123,656,y+123);}
  for(const x of [537,643])line(x,595,x,1485,'#566970',4);
  for(const y of [600,1065,1505]){box(482,y,215,28,'#465158');box(498,y-12,183,12);}
  // Rear counterweight and guarded service deck, separate from the cabin silhouette.
  box(315,550,178,42,'#79553b');box(325,529,145,21,'#3a474e');
  line(315,550,315,498);line(315,498,488,498);line(315,520,488,520);
  for(let x=330;x<485;x+=29)line(x,498,x,550);
  box(465,576,248,32,'#37454d');box(480,560,222,16);
  // Cabin and tapered crown from the reference, kept left of the roof route.
  shape([[490,480],[510,461],[650,461],[680,481],[680,560],[490,560]],'#af6b38');
  box(510,490,57,45,'#16262f');box(580,490,44,45,'#16262f');box(637,490,25,62,'#273c44');
  line(538,490,538,535,'#aebfc2');line(516,496,559,496,'#63818e');
  shape([[516,458],[538,369],[583,369],[623,458]],'#60452f');
  line(526,428,609,428,'#d8b081',7);line(533,401,597,401,'#d8b081',7);
  box(531,350,61,26);ctx.beginPath();ctx.arc(562,363,10,0,Math.PI*2);ctx.fillStyle='#15252e';ctx.fill();ctx.strokeStyle='#dfc9ab';ctx.stroke();
  // Full-depth angled jib and long horizontal lattice, not an isolated floor strip.
  const top=(x:number)=>x<1100?470-(x-680)*250/420:220;
  shape([[680,470],[1100,220],[1880,220],[1880,300],[1100,300],[680,550]],'#202d34','#ed873b',9);
  for(let x=690;x<1840;x+=78){const end=Math.min(x+78,1880);line(x,top(x)+7,end,top(end)+73,'#a8b4b8',3);line(x,top(x)+73,end,top(end)+7,'#a8b4b8',3);line(x,top(x)+7,x,top(x)+73,'#526870',2);}
  ctx.restore();
}

export function drawRigging(ctx:CanvasRenderingContext2D,lift:{x:number;y:number}){
  ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
  const x=lift.x,railY=(x<1100?470-(x-680)*250/420:220)+80;
  const blockY=lift.y-166,hookY=lift.y-103,ringY=lift.y-83;
  const line=(x1:number,y1:number,x2:number,y2:number,color='#c9d2d1',width=2)=>{ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();};
  // Trolley stays attached to the underside of the jib at every platform position.
  ctx.fillStyle='#b47742';ctx.strokeStyle='#dfc6a6';ctx.lineWidth=2;ctx.fillRect(x-23,railY-2,46,26);ctx.strokeRect(x-23,railY-2,46,26);
  for(const dx of [-13,13]){ctx.beginPath();ctx.arc(x+dx,railY+3,6,0,Math.PI*2);ctx.fillStyle='#16262c';ctx.fill();ctx.stroke();}
  line(x-6,railY+24,x-6,blockY);line(x+6,railY+24,x+6,blockY);
  ctx.beginPath();ctx.moveTo(x,blockY-5);ctx.lineTo(x+17,blockY+6);ctx.lineTo(x+17,blockY+28);ctx.lineTo(x+9,blockY+41);ctx.lineTo(x-9,blockY+41);ctx.lineTo(x-17,blockY+28);ctx.lineTo(x-17,blockY+6);ctx.closePath();ctx.fillStyle='#bc7740';ctx.fill();ctx.strokeStyle='#e6ceb0';ctx.stroke();
  ctx.beginPath();ctx.arc(x,blockY+12,7,0,Math.PI*2);ctx.fillStyle='#172930';ctx.fill();ctx.stroke();
  line(x,blockY+41,x,hookY-10,'#dbc09a',4);
  // Curved hook carries a closed master ring. Slings attach to the ring, not the rope.
  ctx.beginPath();ctx.moveTo(x,hookY-12);ctx.lineTo(x,hookY);ctx.bezierCurveTo(x-17,hookY+3,x-15,hookY+24,x,hookY+25);ctx.bezierCurveTo(x+11,hookY+25,x+17,hookY+18,x+13,hookY+12);ctx.strokeStyle='#e7c89d';ctx.lineWidth=5;ctx.stroke();
  ctx.beginPath();ctx.ellipse(x,ringY+4,8,10,0,0,Math.PI*2);ctx.strokeStyle='#bfcac8';ctx.lineWidth=2;ctx.stroke();
  line(x,ringY+14,x-75,lift.y-3);line(x,ringY+14,x+75,lift.y-3);
  for(const dx of [-75,75]){ctx.beginPath();ctx.arc(x+dx,lift.y-3,4,0,Math.PI*2);ctx.strokeStyle='#e9c697';ctx.stroke();}
  ctx.restore();
}
