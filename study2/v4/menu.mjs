// Use the wide-character Windows process API. No Chinese path is parsed by cmd.exe.
import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {emitKeypressEvents} from 'node:readline';
import {createInterface} from 'node:readline/promises';
import {once} from 'node:events';

const root=dirname(fileURLToPath(import.meta.url));
const desk=join(root,'desk.mjs');
const actions=['','study','host','keeper','folder','demo','stop'];
const {stdin,stdout}=process;
function draw(){
  if(stdout.isTTY)console.clear();
  console.log([
    '   潮汐方舟 v4.2    /    Study 2 实验工作台',
    '   -----------------------------------------',
    '   [1]  首次设置或正式开始   [2]  主持人 · 接回场次',
    '   [3]  导出与备份           [4]  打开数据目录',
    '   [5]  完整演练             [6]  收工后停止服务',
    '   -----------------------------------------',
    '   自己试一遍 → 直接按 5，用虚构信息，不用设置。',
    '   首次设置 → 按 1 进入网页。桌面快捷方式可以直接打开。',
    '   已经设置好 → 按 1。网页打不开时再按一次。',
    '   [0]  关闭菜单，已启动的服务继续运行。',''
  ].join('\n'));
}
function run(cmd){
  return new Promise(resolve=>{
    const p=spawn(process.execPath,[desk,cmd],{cwd:root,stdio:['ignore','inherit','inherit'],windowsHide:true});
    p.on('error',()=>resolve(1));
    p.once('exit',code=>resolve(code??1));
  });
}
async function waitKey(){
  if(!stdin.isTTY)return;
  emitKeypressEvents(stdin);
  stdin.setRawMode(true);stdin.resume();
  await once(stdin,'keypress');
  stdin.setRawMode(false);stdin.pause();
}
async function start(){
  if(!existsSync(desk))throw Error('找不到启动程序，请确认工作台与实验平台文件夹都在原处。');
  if(Number(process.versions.node.split('.')[0])<24)throw Error('请使用 Node.js 24 或更新的版本。');
  const direct=process.argv[2];
  if(actions.includes(direct)&&direct){
    process.exitCode=await run(direct);
    if(process.exitCode)await waitKey();
    return;
  }
  process.title='潮汐方舟 · Study 2 实验工作台';
  draw();
  if(!stdin.isTTY){
    const lines=createInterface({input:stdin,terminal:false});
    for await(const key of lines){
      if(key.trim()==='0')break;
      if(/^[1-6]$/.test(key.trim()))await run(actions[+key.trim()]);
    }
    lines.close();return;
  }
  emitKeypressEvents(stdin);stdin.setRawMode(true);stdin.resume();
  try{
    for(;;){
      stdout.write('\n   请选择 1–6，按 0 退出  ');
      const [value,k]=await once(stdin,'keypress');
      if(value==='0'||k?.name==='escape'||(k?.ctrl&&k?.name==='c'))break;
      if(!/^[1-6]$/.test(value||''))continue;
      console.log(value);
      await run(actions[+value]);
    }
  }finally{stdin.setRawMode(false);stdin.pause()}
}
try{await start()}catch(e){console.error(e.message);await waitKey();process.exitCode=1}
