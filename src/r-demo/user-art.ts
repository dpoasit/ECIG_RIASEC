import sceneUrl from './assets/user-level.svg?url';
import bodyUrl from './assets/user-robot-body.svg?url';
import trackUrl from './assets/user-robot-track.svg?url';
import fanUrl from './assets/user-fan-blades.svg?url';
import liftUrl from './assets/user-lift.svg?url';
function load(url:string){const image=new Image();image.src=url;return image;}
const scene=load(sceneUrl),body=load(bodyUrl),track=load(trackUrl),fan=load(fanUrl),lift=load(liftUrl);
export const userArtReady=()=>[scene,body,track,fan,lift].every(i=>i.complete&&i.naturalWidth>0);
export function drawUserScene(ctx:CanvasRenderingContext2D){ctx.drawImage(scene,0,0,1900,2650);}
export function drawUserLift(ctx:CanvasRenderingContext2D,x:number,y:number){ctx.drawImage(lift,x-92,y-2,184,38);}
export function drawUserFan(ctx:CanvasRenderingContext2D,x:number,y:number,time:number){ctx.save();ctx.translate(x,y+34);ctx.rotate(time*5);ctx.drawImage(fan,-25,-25,50,50);ctx.restore();ctx.beginPath();ctx.arc(x,y+34,5,0,Math.PI*2);ctx.fillStyle='#273b45';ctx.fill();ctx.strokeStyle='#c6cfc8';ctx.lineWidth=.7;ctx.stroke();}
export function drawUserRobot(ctx:CanvasRenderingContext2D,p:{x:number;y:number;angle:number;vx:number;facing?:number},time:number){
  ctx.save();ctx.translate(p.x,p.y);ctx.save();ctx.rotate(p.angle);ctx.drawImage(track,-24,-54,48,56);
  for(let i=0;i<12;i++){const a=(i/12+(p.vx?time*Math.sign(p.vx)*.6:0))*Math.PI*2;ctx.beginPath();ctx.moveTo(Math.cos(a)*18,-7+Math.sin(a)*6);ctx.lineTo(Math.cos(a)*20,-7+Math.sin(a)*7);ctx.strokeStyle='#b3b8ac';ctx.lineWidth=1;ctx.stroke();}ctx.restore();
  ctx.rotate(p.angle*.22);ctx.scale(p.facing??1,1);ctx.drawImage(body,-24,-54,48,56);ctx.restore();
}
