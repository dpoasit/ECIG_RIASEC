import {describe,it,expect} from 'vitest';
import {DemoModel,doors,home,TOWER_CENTER,route,fans,ground} from './model';
const dt=1/120;
function walk(m:DemoModel,x:number){for(let i=0;i<900&&Math.abs(m.player.x-x)>3;i++)m.step(dt,{left:m.player.x>x,right:m.player.x<x});m.step(dt);expect(Math.abs(m.player.x-x)).toBeLessThan(4);}
function land(m:DemoModel,id:string){for(let n=0;n<420&&m.support!==id;n++)m.step(dt);expect(m.support).toBe(id);}
function leap(m:DemoModel,x:number,id:string){m.step(dt,{jump:true});walk(m,x);land(m,id);}
function climb(m:DemoModel){
  walk(m,680);expect(m.support).toBe('base');expect(m.player.y).toBe(2250);
  leap(m,820,'lower');walk(m,900);leap(m,1055,'zig-1');walk(m,1190);walk(m,1030);walk(m,1180);expect(m.support).toBe('zig-3');
  leap(m,1330,'right-landing');leap(m,1260,'return-slope');walk(m,1055);
  leap(m,900,'upper-landing');walk(m,820);leap(m,TOWER_CENTER,'fan-base');
  leap(m,TOWER_CENTER,'route-14');expect(m.fanLaunches).toBe(1);
  walk(m,845);m.interact();expect(m.mode).toBe('overview');m.interact();
}
function settle(m:DemoModel){for(let i=0;i<1500&&m.mode==='crane';i++)m.step(dt);expect(m.mode).toBe('walk');}
describe('R standalone blockout',()=>{
  it('faces the walking direction and keeps it when stopped',()=>{
    const m=new DemoModel();
    m.step(dt,{left:true});expect(m.player.facing).toBe(-1);
    m.step(dt);expect(m.player.facing).toBe(-1);
    m.step(dt,{right:true});expect(m.player.facing).toBe(1);
    m.step(dt);expect(m.player.facing).toBe(1);
  });
  it('lands on the ground after a high fall and can walk back and jump onto the entrance',()=>{
    const m=new DemoModel();m.player.x=1800;m.player.y=600;m.support=null;
    land(m,'ground');expect(m.player.y).toBe(ground.y);expect(m.player.x).toBe(1800);expect(m.falls).toBe(0);
    walk(m,130);expect(m.support).toBe('ground');leap(m,130,'route-0');expect(m.player.y).toBe(2450);
  });
  it('aligns both blowers and their lower platform and foundation to the mast axis',()=>{for(const fan of fans)expect(fan.x).toBe(TOWER_CENTER);for(const id of ['base','fan-base']){const p=route.find(p=>p.id===id)!;expect(p.x+p.w/2).toBe(TOWER_CENTER);}});
  it('walks slopes in both directions, boosts onto the roof and follows the walkable jib to exit',()=>{
    const m=new DemoModel();walk(m,420);expect(m.player.angle).toBeLessThan(-.4);expect(m.player.y).toBeLessThan(2400);walk(m,130);expect(m.player.y).toBe(2450);
    climb(m);walk(m,TOWER_CENTER);leap(m,TOWER_CENTER,'cabin-roof');expect(m.fanLaunches).toBe(2);
    walk(m,900);expect(m.support).toBe('jib-slope');expect(m.player.angle).toBeLessThan(-.4);
    walk(m,1810);expect(m.support).toBe('jib-top');expect(m.player.y).toBe(220);m.interact();expect(m.exitReached).toBe(true);expect(m.falls).toBe(0);
  });
  it('climbs the complete route using real movement and jumps, then visits all four doors and returns',()=>{
    const m=new DemoModel();climb(m);expect(m.unlocked).toBe(true);expect(m.falls).toBe(0);
    walk(m,home.x);expect(m.support).toBe('lift');
    for(const i of [2,0,3,1]){
      m.interact();expect(m.mode).toBe('crane');m.travel(i);settle(m);
      expect(m.player.y).toBe(doors[i].y);expect(m.support).toBe('lift');
      walk(m,doors[i].x);m.interact();expect(m.room).toBe(doors[i].id);
      const frozen=m.player.x;m.step(dt,{right:true,jump:true});expect(m.player.x).toBe(frozen);
      m.leaveRoom();walk(m,m.lift.x);expect(m.support).toBe('lift');
    }
    m.recall();settle(m);walk(m,845);expect(m.nearConsole).toBe(true);expect(m.visited.size).toBe(4);expect(m.falls).toBe(0);
  });
  it('prevents premature crane access, clamps manual travel and supports recall and recovery',()=>{
    const m=new DemoModel();m.interact();m.travel(0);expect(m.unlocked).toBe(false);expect(m.lift).toMatchObject(home);
    climb(m);const consoleX=m.player.x;m.interact();m.travel(1);settle(m);expect(m.player.x).toBe(consoleX);m.recall();settle(m);expect(m.lift).toMatchObject(home);
    walk(m,home.x);m.interact();for(let i=0;i<2000;i++)m.step(dt,{right:true,up:true});
    expect(m.lift.x).toBe(1450);expect(m.lift.y).toBe(650);expect(m.player.y).toBe(650);
    m.interact();m.player.y=2800;m.step(dt);expect(m.falls).toBe(1);expect(m.nearConsole).toBe(true);expect(m.lift).toMatchObject(home);
  });
});
