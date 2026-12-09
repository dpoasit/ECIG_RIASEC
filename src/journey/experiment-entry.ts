import {registerExperiment,flushExperiments} from '../exploration/local-experiment';
import './experiment-entry.css';

export function experimentEntry(start:(runId:string)=>void,runId:string) {
  if(document.querySelector('#experiment-entry'))return;
  const dialog=document.createElement('dialog');dialog.id='experiment-entry';
  dialog.innerHTML=`<form><small>UNDECIDED PATHS / 本机用户实验</small><h2>开始这一次探索</h2><label for="experiment-name">用户名 / 实验代号（可留空）</label><input id="experiment-name" name="username" maxlength="32" autocomplete="off" placeholder="例如：P001，不必填写真实姓名"><p>填写未使用过的名称，将自动保存本次实验数据。<br>留空则普通试玩，不计入实验数据。</p><p class="entry-error" role="alert"></p><div><button type="button" class="entry-cancel">返回</button><button type="submit">开始探索</button></div></form>`;
  document.body.append(dialog);dialog.showModal();
  dialog.querySelector('.entry-cancel')!.addEventListener('click',()=>{dialog.close();dialog.remove();});
  dialog.addEventListener('cancel',()=>dialog.remove());
  dialog.querySelector('form')!.addEventListener('submit',async e=>{
    e.preventDefault();const button=dialog.querySelector<HTMLButtonElement>('[type=submit]')!;
    if(button.disabled)return;button.disabled=true;
    const username=dialog.querySelector<HTMLInputElement>('input')!.value.trim();
    try {
      await flushExperiments();
      if(username)await registerExperiment(username,runId);
      start(runId);dialog.close();dialog.remove();
    } catch(error){dialog.querySelector('.entry-error')!.textContent=error instanceof Error?error.message:'无法开始实验，请检查本机服务';button.disabled=false;}
  });
}
