// Build a portable preview from the local SYNTHETIC game only.
// No form code, browser storage, server requests, timers for sessions or allocation.
import {readFileSync, writeFileSync} from "node:fs";
import {execFileSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import assert from "node:assert/strict";

const file = name => new URL(name, import.meta.url);
const read = name => readFileSync(file(name), "utf8").replace(/^\uFEFF/, "");
const data = name => JSON.parse(read(name + ".json"));
const cfg = data("config");
assert.equal(cfg.source_status, "SYNTHETIC");
assert.equal(cfg.formal_mode_enabled, false);
const revision = read("engine.mjs").match(/config_version:\s*"S2-A-(\d+\.\d+)-(P\d+)"/);
assert.ok(revision, "Missing Study 2 release version");
const label = "v"+revision[1]+" "+revision[2];
const build = execFileSync(process.execPath, [fileURLToPath(file("server.mjs")), "--fingerprint"],
  {encoding:"utf8", windowsHide:true}).trim();
assert.match(build, /^[a-f0-9]{64}$/);
const labs = Object.assign({}, ...["social","tech","craft"].map(data));
assert.equal(cfg.tasks.flatMap(t=>t.options).filter(o=>labs[o.activity_id]).length, 12);
const config = JSON.stringify({source:"SYNTHETIC",tasks:cfg.tasks,labs,times:cfg.timing_demo_only_seconds})
  .replaceAll("<","\\u003c");

const index = read("index.html");
const header = index.slice(index.indexOf("<header>"), index.indexOf("</header>")+9)
  .replace("工作活动兴趣研究", "潮港日志")
  .replace(/SYNTHETIC · 仅限虚构信息 · v[\d.]+/, "离线预览 "+label+" · 不计时，不保存");
assert.ok(header.includes("离线预览 "+label));
const css = [...index.matchAll(/<link rel="stylesheet" href="\/([\w.-]+\.css)"\s*\/>/g)]
  .map(([,name]) => read(name)).join("\n");
assert.ok(css.includes(".opening"));
const js = name => {
  let source = read(name);
  if (name === "play.js") {
    // Replace the full rehearsal landing page. Keep the normal preview controls.
    const start = source.indexOf("function homePage(");
    const end = source.indexOf("function preview(");
    assert.ok(start > 0 && end > start);
    source = (source.slice(0,start) + source.slice(end))
      .replace(/任务预览 v[\d.]+/, "任务预览 "+label)
      .replaceAll("location.replace('/')", "location.reload()")
      .replace("并进入回看吗", "并结束预览吗")
      .replace("阅读期间计时继续。","");
  }
  assert.doesNotMatch(source, /<\/script|\bfetch\(|\b(?:localStorage|sessionStorage|XMLHttpRequest|indexedDB|WebSocket)\b/i);
  return "<script>\n"+source+"\n</script>";
};
const scripts = ["scene","stations","craft","social","tech","play"].map(name=>js(name+".js")).join("\n");
const page = `<!doctype html>
<html lang="zh-CN"><head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>潮汐方舟 ${label} · 离线预览</title>
<style>${css}
.opening .peek{display:flex;flex-wrap:wrap;gap:16px}
.opening .peek button{padding:14px 24px;font-size:17px}
</style></head>
<body class="welcome"><main>${header}
<article id="app" tabindex="-1"></article>
<footer id="foot"></footer></main>
${scripts}
<script>
const $ = id => document.getElementById(id), app = $("app");
const esc = value => String(value??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const btn = (t,fn,cls="") => '<button type="button" class="'+cls+'" onclick="'+esc(fn)+'">'+esc(t)+'</button>';
const c = ${config}, fieldMode=false, key="", role="", navigating=false;
let s, x=50, moving=false;
function act(action,p={}){return previewAct(action,p)}
function render(){
  cancelAnimationFrame(moving);
  onStageStart();
  document.body.className="game";
  $("foot").innerHTML=previewTools();
  app.innerHTML=play();
  bindGame();
  window.scrollTo(0,0);
}
app.innerHTML='<div class="opening"><div class="poster" aria-hidden="true">'+
  arkScene(0,"cover").replace("<svg ",'<svg preserveAspectRatio="xMidYMid slice" ')+
  '</div><div class="titles"><div class="overline">TIDAL ARK　 /　潮港日志</div>'+
  '<h1>潮汐方舟</h1><p>今天傍晚，方舟要离开这座海港。<br>修好主灯，装上补给，告诉接班的人该怎么走。</p>'+
  '<div class="peek">'+btn("预览游戏组","preview('GAME')","launch")+btn("预览情境组","preview('SCENARIO')","quick")+
  '</div></div><div class="routeLine">'+course.map((p,i)=>'<span><i>0'+(i+1)+'</i>'+p+'</span>').join('<em></em>')+'</div></div>'+
  '<div class="shortcuts"><div><b>仅供试玩</b><p>跳过问卷和随机分组。可随时切换组别或跳到其他任务。关闭即清空。</p></div>'+
  '<small>SYNTHETIC　/　${build.slice(0,12)}</small></div>';
</script></body></html>`;
// A standalone clone can build the same preview without the research workspace.
const output = file("../../00_双击预览游戏_无需启动服务.html");
writeFileSync(output,page,"utf8");
console.log(fileURLToPath(output),build);
