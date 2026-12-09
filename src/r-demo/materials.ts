export type Material='orange'|'steel'|'ivory';
const palettes={orange:['#f49a50','#e67529','#a54b1e'],steel:['#738993','#415966','#263943'],ivory:['#e9e4d7','#b6bdbb','#7b8b90']};
const patterns=new Map<Material,HTMLCanvasElement>();
// Fixed, cached pigment tiles: no random shimmer or per-frame texture generation.
function tile(kind:Material){
  if(patterns.has(kind))return patterns.get(kind)!;
  const canvas=document.createElement('canvas');canvas.width=128;canvas.height=128;const g=canvas.getContext('2d')!;
  let seed=1947;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<95;i++){const x=random()*128,y=random()*128,s=random()*12+1;g.fillStyle=i%3?'#182e3838':'#e7e3d352';g.beginPath();g.moveTo(x,y);g.lineTo(x+s,y-2);g.lineTo(x+s*.7,y+s*.5);g.lineTo(x-2,y+s*.8);g.closePath();g.fill();}
  for(let i=0;i<240;i++){g.fillStyle=i%2?'#dae0d32b':'#10232b28';g.fillRect(random()*128,random()*128,random()*2+.4,.8);}
  patterns.set(kind,canvas);return canvas;
}
export function materialPath(ctx:CanvasRenderingContext2D,kind:Material,x:number,y:number,w:number,h:number){
  const colors=palettes[kind],gradient=ctx.createLinearGradient(x,y,x+w*.4,y+h);
  gradient.addColorStop(0,colors[0]);gradient.addColorStop(.4,colors[1]);gradient.addColorStop(1,colors[2]);ctx.fillStyle=gradient;ctx.fill();
  ctx.save();ctx.clip();ctx.globalAlpha=.65;ctx.fillStyle=ctx.createPattern(tile(kind),'repeat')!;ctx.fillRect(x-2,y-2,w+4,h+4);ctx.restore();
}
export function metalRect(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,kind:Material='steel'){
  ctx.beginPath();ctx.rect(x,y,w,h);materialPath(ctx,kind,x,y,w,h);ctx.strokeStyle=kind==='orange'?'#eed0a3':'#bcc8c8';ctx.lineWidth=1;ctx.stroke();
  ctx.beginPath();ctx.moveTo(x+1,y+1);ctx.lineTo(x+w-1,y+1);ctx.strokeStyle='#eceddfb0';ctx.stroke();
}
export function bolt(ctx:CanvasRenderingContext2D,x:number,y:number,r=2){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle='#273b45';ctx.fill();ctx.strokeStyle='#c6cfc8';ctx.lineWidth=.7;ctx.stroke();}
