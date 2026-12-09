import {drawCrane,drawRigging} from './crane-art';
import {drawRobot,drawPlatform,drawDoor,drawFan} from './module-art';
import {metalRect} from './materials';
document.body.style.cssText='margin:0;background:#050a0e;color:#dce3df;font:16px system-ui';
document.body.innerHTML='<header style="padding:24px 4%;display:flex;justify-content:space-between"><span>R 关 · 模块美术样板 01 / 橙漆 · 灰蓝钢材 · 磨损机壳</span><a style="color:#efa56d" href="./r-demo.html">返回可玩 Demo →</a></header><canvas style="width:100%;display:block" aria-label="吊车、机器人、坡道、鼓风机、职业门、吊索和地面美术样板"></canvas>';
const canvas=document.querySelector('canvas')!;canvas.width=1440;canvas.height=1220;const ctx=canvas.getContext('2d')!;
function card(x:number,y:number,w:number,h:number,title:string){ctx.fillStyle='#0b151b';ctx.fillRect(x,y,w,h);ctx.strokeStyle='#293d48';ctx.strokeRect(x,y,w,h);ctx.font='18px sans-serif';ctx.fillStyle='#dac5a5';ctx.fillText(title,x+20,y+32);}
card(24,15,486,1180,'01 / 吊车总成 · 保留整体形态');ctx.save();ctx.translate(22,130);ctx.scale(.245,.245);drawCrane(ctx);ctx.restore();ctx.font='16px sans-serif';ctx.fillStyle='#a8bbc0';for(const [i,t] of ['等比例呈现，不拉伸塔身和吊臂。','橙色承重骨架 / 灰蓝金属腔体','浅色边缘 / 铆钉 / 局部掉漆','开放风道保留，移动挂钩单独绘制。','本轮为可替换的首轮材质样板。'].entries())ctx.fillText(t,48,855+i*35);
card(530,15,390,270,'02 / 机器人 · 侧面机壳 / 前向镜头');ctx.save();ctx.translate(725,245);ctx.scale(3.7,3.7);drawRobot(ctx,{x:0,y:0,angle:0,vx:0},0);ctx.restore();
card(940,15,476,270,'03 / 平台与坡道 · 橙色包边');drawPlatform(ctx,975,100,390);ctx.save();ctx.translate(1000,235);ctx.rotate(-.25);drawPlatform(ctx,0,0,330);ctx.restore();
card(530,305,390,285,'04 / 鼓风机 · 钢壳 / 橙色叶轮');ctx.save();ctx.translate(725,390);ctx.scale(1.8,1.8);drawFan(ctx,0,0,true,0);ctx.restore();
card(940,305,476,285,'05 / 职业门 · 灰蓝石柱 / 光带');ctx.save();ctx.translate(1180,555);ctx.scale(1.7,1.7);drawDoor(ctx,0,0,false);ctx.restore();
card(530,610,390,585,'06 / 吊挂系统 · 挂钩与双侧吊索');ctx.save();ctx.translate(-300,350);ctx.scale(1,1);drawRigging(ctx,{x:1030,y:760});drawPlatform(ctx,940,760,180);ctx.restore();
card(940,610,476,585,'07 / 地面 · 可步行返回入口');metalRect(ctx,966,820,425,20,'ivory');metalRect(ctx,966,840,425,155,'steel');ctx.font='20px sans-serif';ctx.fillStyle='#c7b493';ctx.fillText('← 吊车入口',1000,798);ctx.fillStyle='#91a4aa';ctx.font='16px sans-serif';ctx.fillText('材质与玩法分离，碰撞使用原布局坐标。',965,1120);
