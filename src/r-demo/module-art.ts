import {metalRect,materialPath,bolt} from './materials';
export function drawPlatform(ctx:CanvasRenderingContext2D,x:number,y:number,w:number){
  ctx.save();metalRect(ctx,x,y,w,7,'orange');metalRect(ctx,x,y+7,w,5,'ivory');
  metalRect(ctx,x,y+12,5,21);metalRect(ctx,x+w-5,y+12,5,21);metalRect(ctx,x,y+30,w,4);
  ctx.strokeStyle='#93a6ad';ctx.lineWidth=4;
  for(let px=x+5;px<x+w-20;px+=37){const end=Math.min(px+32,x+w-5);ctx.beginPath();ctx.moveTo(px,y+12);ctx.lineTo(end,y+29);ctx.moveTo(end,y+12);ctx.lineTo(px,y+29);ctx.stroke();}
  for(const xx of [x+4,x+w-4]){bolt(ctx,xx,y+5,1.5);bolt(ctx,xx,y+29,1.5);}ctx.restore();
}
export function drawDoor(ctx:CanvasRenderingContext2D,x:number,y:number,visited:boolean,facing:1|-1=1){
  ctx.save();ctx.translate(x,y);ctx.scale(facing,1);
  const path=(pts:number[][],kind:'steel'|'ivory'|'orange')=>{ctx.beginPath();pts.forEach(([a,b],i)=>i?ctx.lineTo(a,b):ctx.moveTo(a,b));ctx.closePath();materialPath(ctx,kind,-40,-120,80,120);ctx.strokeStyle='#bdcac9';ctx.lineWidth=1.4;ctx.stroke();};
  path([[-35,0],[-35,-106],[-26,-116],[8,-116],[16,-110],[36,-110],[36,-98],[20,-96],[20,-12],[35,-8],[35,0]],'steel');
  path([[-22,-12],[-22,-94],[-14,-103],[18,-103],[18,-94],[6,-91],[6,-20],[17,-13]],'ivory');
  metalRect(ctx,7,-92,7,76,'orange');ctx.fillStyle=visited?'#bfd7a6':'#e99c52';ctx.fillRect(9,-90,2,73);
  metalRect(ctx,-40,-7,80,7,'ivory');metalRect(ctx,-42,-2,84,4,'steel');bolt(ctx,-29,-99);bolt(ctx,-28,-17);ctx.restore();
}
export function drawFan(ctx:CanvasRenderingContext2D,x:number,y:number,active:boolean,time:number){
  ctx.save();ctx.translate(x,y);metalRect(ctx,-66,0,132,7,'ivory');
  ctx.beginPath();ctx.moveTo(-60,8);ctx.lineTo(-68,20);ctx.lineTo(-65,53);ctx.lineTo(-49,63);ctx.lineTo(49,63);ctx.lineTo(65,53);ctx.lineTo(68,20);ctx.lineTo(60,8);ctx.closePath();materialPath(ctx,'steel',-68,8,136,55);ctx.strokeStyle='#bbccce';ctx.lineWidth=2;ctx.stroke();
  for(const xx of [-51,51]){bolt(ctx,xx,19,3);bolt(ctx,xx,49,3);}
  ctx.translate(0,34);ctx.beginPath();ctx.arc(0,0,25,0,Math.PI*2);ctx.fillStyle='#132b34';ctx.fill();ctx.strokeStyle='#e0d7bd';ctx.lineWidth=3;ctx.stroke();
  ctx.beginPath();ctx.arc(0,0,20,0,Math.PI*2);ctx.strokeStyle='#ea8b3c';ctx.lineWidth=2;ctx.stroke();
  ctx.rotate(active?time*5:0);for(let i=0;i<4;i++){ctx.rotate(Math.PI/2);ctx.beginPath();ctx.moveTo(3,-3);ctx.lineTo(16,-9);ctx.quadraticCurveTo(24,5,8,12);ctx.lineTo(2,4);ctx.closePath();ctx.fillStyle=active?'#f0af64':'#697b83';ctx.fill();}
  bolt(ctx,0,0,5);ctx.restore();
}
export function drawRobot(ctx:CanvasRenderingContext2D,p:{x:number;y:number;angle:number;vx:number;facing?:number},time:number){
  ctx.save();ctx.translate(p.x,p.y);ctx.save();ctx.rotate(p.angle);
  ctx.beginPath();ctx.roundRect(-20,-14,40,14,7);ctx.fillStyle='#17282f';ctx.fill();ctx.strokeStyle='#83949b';ctx.lineWidth=1.5;ctx.stroke();
  for(const xx of [-12,0,12]){bolt(ctx,xx,-7,4.5);ctx.beginPath();ctx.arc(xx,-7,2,0,Math.PI*2);ctx.strokeStyle='#535e62';ctx.stroke();}
  for(let i=0;i<12;i++){const t=(i/12+(p.vx?time*Math.sign(p.vx)*.6:0))%1;const a=t*Math.PI*2;ctx.beginPath();ctx.moveTo(Math.cos(a)*18,-7+Math.sin(a)*6);ctx.lineTo(Math.cos(a)*20,-7+Math.sin(a)*7);ctx.strokeStyle='#b3b8ac';ctx.lineWidth=1;ctx.stroke();}ctx.restore();
  ctx.save();ctx.rotate(p.angle*.22);ctx.scale(p.facing??(p.vx<0?-1:1),1);
  // Side elevation: one visible arm, rear pack and a forward-projecting lens.
  metalRect(ctx,-10,-29,19,15,'ivory');metalRect(ctx,-14,-27,5,10,'steel');metalRect(ctx,3,-18,6,3,'orange');
  ctx.save();ctx.translate(-1,-26);ctx.rotate(-.35);metalRect(ctx,-3,0,6,11,'ivory');bolt(ctx,0,1,2.5);metalRect(ctx,-3,10,7,4,'steel');ctx.restore();
  ctx.beginPath();ctx.roundRect(-15,-49,27,23,4);materialPath(ctx,'ivory',-15,-49,27,23);ctx.strokeStyle='#dfe5dc';ctx.lineWidth=1;ctx.stroke();metalRect(ctx,-9,-51,13,2,'steel');
  for(const xx of [-11,8])for(const yy of [-45,-30])bolt(ctx,xx,yy,1);
  metalRect(ctx,11,-44,6,14,'steel');metalRect(ctx,16,-43,3,12,'orange');
  ctx.beginPath();ctx.ellipse(19,-37,1.8,5,0,0,Math.PI*2);ctx.fillStyle='#10222a';ctx.fill();ctx.strokeStyle='#d6bd80';ctx.lineWidth=.8;ctx.stroke();
  ctx.fillStyle='#91bac6';ctx.fillRect(19,-40,.8,4);
  metalRect(ctx,-9,-42,12,9,'steel');for(let i=0;i<4;i++){ctx.fillStyle='#162b33';ctx.fillRect(-7+i*2.5,-40,1,5);}
  metalRect(ctx,-8,-30,9,2,'orange');ctx.restore();ctx.restore();
}
