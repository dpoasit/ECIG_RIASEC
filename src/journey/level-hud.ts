import './level-hud.css';

type State = { hidden: boolean; paused: boolean; map?: boolean; goal: string; note: string; action?: string; x: number; y: number; camera: {x:number;y:number;zoom:number} };
const themes = {
  R: ['01', 'REALISTIC', '实际型 · 铸桥港', '#e88848'],
  I: ['02', 'INVESTIGATIVE', '研究型 · 探测塔', '#559dff'],
  C: ['03', 'CONVENTIONAL', '常规型 · 秩序之塔', '#1ec9d7'],
  S: ['05', 'SOCIAL', '社会型 · 回声伙伴', '#8bb65f'],
  E: ['06', 'ENTERPRISING', '企业型 · 企业中枢', '#ed6355'],
};

/** Presentation only: inputs and pause state continue to belong to each level. */
export function mountLevelHud(level: keyof typeof themes, read: () => State, act: (key:string)=>void, leaveMap:()=>void) {
  const [number, english, title, color] = themes[level];
  const host = document.querySelector('#app, #demo')!;
  const oldHeader = host.querySelector('header') as HTMLElement;
  const oldFooter = host.querySelector('footer, .hint') as HTMLElement;
  oldHeader.classList.add('legacy-hud');
  oldFooter?.classList.add('legacy-hud');
  host.querySelectorAll('.objective, .actions, #context, #hint, #echo').forEach(e=>e.classList.add('legacy-hud'));
  const hud = document.createElement('div');
  hud.id = 'level-hud';
  hud.style.setProperty('--hud-accent', color);
  hud.innerHTML = `<div class="level-heading"><strong><b>${number}</b> / ${level} — ${english}</strong><span>${title}</span><p class="level-goal"></p></div><div class="level-pause"></div><div class="level-controls"><kbd>A</kbd><kbd>D</kbd><span>移动</span><kbd>SPACE</kbd><span>跳跃</span></div><p class="level-note"></p><button class="level-interaction" hidden></button>`;
  host.append(hud);
  const pause = document.querySelector<HTMLButtonElement>('#pause')!;
  hud.querySelector('.level-pause')!.append(pause);
  pause.innerHTML = '<kbd>ESC</kbd><span>暂停</span>';
  const dialog = document.querySelector<HTMLElement>('#paused, #system-dialog')!;
  dialog.style.setProperty('--hud-accent', color);
  const menu = document.createElement('div'); menu.className='level-menu';
  const controls = document.createElement('div'); controls.className='level-menu-buttons'; menu.append(controls);
  for (const id of ['map','full','fullscreen','restart']) {
    const button = document.getElementById(id);
    if (button) { controls.append(button); if(id==='map') button.addEventListener('click',leaveMap); if(id==='restart') button.addEventListener('click',()=>act('Escape')); }
  }
  if (!controls.querySelector('#full, #fullscreen')) {
    const full=document.createElement('button'); full.textContent='全屏'; controls.append(full);
    full.onclick=async()=>{try { if(document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); } catch {full.textContent='当前浏览器保持全窗口显示';}};
  }
  if (!controls.querySelector('#restart')) {
    const retry=document.createElement('button'); retry.textContent='返回检查点'; controls.append(retry);
    retry.onclick=()=>{act('Escape');act('KeyR');};
  }
  for(const [action,label] of [['map','关卡选择'],['leave','返回旅程首页']]) {
    const button=document.createElement('button');button.textContent=label;controls.append(button);
    button.onclick=()=>{if(parent!==window) parent.postMessage({type:'seeking-light:level-menu',action},location.origin); else location.href=action==='map'?'/?levels=1':'/';};
  }
  const help=document.createElement('details');
  help.innerHTML=`<summary>操作说明</summary><p>A / D 或方向键移动，空格跳跃，E 与附近物体互动，R 返回检查点，Esc 暂停。${level==='S'?'W / S 或上下方向键攀梯；同伴延迟一秒重复操作。':level==='E'?'↓ / S 在风道内下降。':level==='C'?'E 抓取或松开集装箱，左右移动推拉箱体。':''}${['I','S','E'].includes(level)?'X 下砸。':''}</p><p>职业空间可自由选择，也可以继续前往出口。</p>`;
  menu.append(help); dialog.firstElementChild!.append(menu);
  const hint=hud.querySelector<HTMLButtonElement>('.level-interaction')!;
  const actionKey=document.createElement('kbd'), actionLabel=document.createElement('span');
  hint.append(actionKey,actionLabel);
  let action='';
  hint.onclick=()=>{const key=action.startsWith('X')?'KeyX':action.startsWith('空格')?'Space':'KeyE';act(key);hint.blur();};
  function update() {
    const s=read();hud.hidden=s.hidden;menu.hidden=!s.paused;
    hud.querySelector('.level-goal')!.textContent=s.goal;
    hud.querySelector('.level-note')!.textContent=s.note;
    pause.querySelector('span')!.textContent=s.map?'返回':'暂停';
    action=s.action??'';
    const x=innerWidth/2+(s.x-s.camera.x)*s.camera.zoom;
    const y=innerHeight/2+(s.y-s.camera.y)*s.camera.zoom;
    hint.hidden=!action||!!s.map||x<0||x>innerWidth||y<0||y>innerHeight;
    const parts=action.split(' · ');
    actionKey.textContent=parts[0]==='空格'?'SPACE':parts[0];
    actionLabel.textContent=parts.slice(1).join(' · ');
    hint.style.left=`${Math.max(160,Math.min(innerWidth-160,x))}px`;
    hint.style.top=`${Math.max(175,Math.min(innerHeight-90,y))}px`;
    requestAnimationFrame(update);
  }
  update();
}
