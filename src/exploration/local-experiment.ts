import type {Session} from './model';
const PREFIX='seeking-light.experiment.pending.';
const BIND='seeking-light.experiment.binding.';
let timer:ReturnType<typeof setTimeout>|undefined;
let sending=false;
export async function registerExperiment(username:string,sessionId:string) {
  const response=await fetch('/__experiment/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username,sessionId})});
  if(!response.headers.get('content-type')?.includes('application/json')) throw new Error('实验保存服务未启动，请运行本机游戏服务。');
  const result=await response.json();if(!response.ok) throw new Error(result.error??'无法登记实验');
  localStorage.setItem(BIND+sessionId,JSON.stringify(result));
}
function status(text:string) {
  if(typeof document==='undefined')return;
  const active=sessionStorage.getItem('seeking-light.exploration.active-session');
  if(!active||!localStorage.getItem(BIND+active)){document.querySelector('#experiment-save-status')?.remove();return;}
  let el=document.querySelector<HTMLElement>('#experiment-save-status');
  if(!el){el=document.createElement('div');el.id='experiment-save-status';el.setAttribute('role','status');el.style.cssText='position:fixed;bottom:5px;left:50%;transform:translateX(-50%);z-index:100;color:#aebdb7;background:#091114e8;padding:4px 10px;font:11px system-ui;pointer-events:none';document.body.append(el);}
  el.textContent=text;
}
export function queueExperiment(s:Session) {
  const binding=localStorage.getItem(BIND+s.sessionId);
  if(!binding){status('');return;}
  const old=JSON.parse(localStorage.getItem(PREFIX+s.sessionId)??'null');
  const revision=Math.max(Date.now(),(old?.revision??0)+1);
  localStorage.setItem(PREFIX+s.sessionId,JSON.stringify({...JSON.parse(binding),revision,session:s}));
  status('实验数据正在保存…');
  if(!timer)timer=setTimeout(()=>{timer=undefined;void flushExperiments();},500);
}
export async function flushExperiments() {
  if(sending)return;sending=true;
  try {
    const keys=Object.keys(localStorage).filter(k=>k.startsWith(PREFIX));
    for(const key of keys){
      const raw=localStorage.getItem(key);if(!raw)continue;
      const {serializeResults}=await import('./report');
      const pending=JSON.parse(raw);
      const {session,...identity}=pending;
      const journeys=JSON.parse(localStorage.getItem('seeking-light.journey-records.v1')??'[]');
      const journey=Array.isArray(journeys)?journeys.find(j=>j.anonymousRunId===session.sessionId)??null:null;
      const response=await fetch('/__experiment/save',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...identity,json:serializeResults(session),csv:serializeResults(session,true),journey})});
      if(!response.ok)throw new Error('save');
      const result=await response.json();if(!result.saved)throw new Error('save');
      if(localStorage.getItem(key)===raw)localStorage.removeItem(key);
    }
    if(keys.length)status(Object.keys(localStorage).some(k=>k.startsWith(PREFIX))?'实验数据正在保存…':'实验数据已保存到本机');
  } catch {status('尚未写入实验文件夹 · 已保留本机缓存，正在重试');}
  finally {sending=false;}
}
if(typeof window!=='undefined') {
  setInterval(()=>void flushExperiments(),3000);
  addEventListener('online',()=>void flushExperiments());
  addEventListener('pagehide',()=>void flushExperiments());
}
