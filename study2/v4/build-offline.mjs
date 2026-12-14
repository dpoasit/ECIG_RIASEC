// Build a portable preview from the local SYNTHETIC game only.
// Fixed fictional ratings, completed work from this tab. No database, allocation or server.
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
assert(!process.env.S2_RELEASE && !process.env.S2_PREVIEW);
const {workSummaries,workActivities,everydayWork,activityTags,paperDocuments,rehearsalScores}=await import("./engine.mjs");
const {items,choices}=paperDocuments(),ratings="453342244343333154521444453235".split("");
const example={workSummaries,workActivities,everydayWork,activityTags,ratings,scores:rehearsalScores(ratings)};
const forms=read("forms.js");
const recap=forms.slice(forms.indexOf("function recapPicture("),forms.indexOf("function research("));
assert(recap.includes("function review()")&&recap.includes("function takeawayPage()"));
const config = JSON.stringify({example,roster:data("roster"),docs:{items,choices},source:"SYNTHETIC",tasks:cfg.tasks,relay:cfg.relay,labs,times:cfg.timing_demo_only_seconds})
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
      .replace("并结束预览吗", "并进入分工吗")
      .replace("阅读期间计时继续。","")
      .replace("  previewMode=true;","  if(!voyage.length)trialCards=[];previewMode=true;")
      .replace("'SCENARIO':'GAME',s.eventIndex,s.voyage)","'SCENARIO':'GAME',s.eventIndex)")
      .replace("点一项就接手，另一项交给同伴。仍用本段剩余时间。","点一项就接手，另一项交给同伴。");
  }
  if(name==="stations.js")source=source.replace('仍用本段剩余时间。','').replace("结束预览","去分工");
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
.trial-banner{margin:0 0 10px;background:#f2f6f4;color:#34534e;font-size:14px;padding:6px 12px;border-left:3px solid #187267}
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
let data={},trialCards=[];
const license=()=>'<small>离线示例 · 使用 Mini-IP 中文改编问卷的固定示例回答。问卷分数为虚构数据。</small>';
const go=(label,a)=>btn(label,"act('"+a+"')","primary");
function rememberTrial(){
  const id=s.chosen;
  if(!id||s.step!==3)return;
  const t=c.tasks[s.eventIndex],title=t.options.find(o=>o.activity_id===id).title;
  const game=s.arm==="GAME",lab=c.labs[id],route=lab.routes[s.plan+s.change];
  const recap={plan:s.plan,change:s.change,frames:route.steps.map((f,j)=>({title:f.title,answer:s.answers[j]}))};
  const relay={offered:true,pick:s.helpPick,answers:[...s.helpAnswers],shown:s.helpDisplayed};
  trialCards=trialCards.filter(e=>e.event_id!==t.event_id);
  trialCards.push({id:"demo-"+t.event_id,event_id:t.event_id,activity_id:id,title,recap,relay,
    work:c.example.workActivities[id],summary:c.example.workSummaries[id],example:c.example.everydayWork[id],
    actor:game?"participant":"system",method:game?"你亲手完成":"你选择，系统演示",
    facts:[["你先选了",lab.plans[s.plan].title],["遇到的问题",lab.plans[s.plan].reviewProblem],
      ["你接着选了",lab.changes[s.change].title],["帮上了什么忙",route.reviewBenefit]]
  });
}
function trialEnd(){
  rememberTrial();
  if(!trialCards.length){app.innerHTML='<div class="preview-end"><h1>还没有完成一段工作</h1>'+btn("从头试试","location.reload()","launch")+'</div>';
    $("foot").innerHTML="";return;}
  const profile=Array.from('RIASEC',code=>({code,offered:[],chosen:[]}));
  for(const item of trialCards){
    const t=c.tasks.find(t=>t.event_id===item.event_id);
    for(const o of t.options){
      const row=profile.find(r=>r.code===c.example.activityTags[o.activity_id]);
      row.offered.push(o.activity_id);
      if(item.activity_id===o.activity_id)row.chosen.push(o.activity_id);
    }
  }
  s={stage:"roster",arm:s.arm,index:0,cards:trialCards,profile,scores:c.example.scores,ratings:c.example.ratings,insights:[]};
  showTrial();
}
function showTrial(){
  data={};
  document.body.className=s.stage;
  $("foot").innerHTML=btn("返回试玩首页","location.reload()");
  const head='<div class="trial-banner"><b>P9　离线试玩</b>　问卷分数是虚构示例，工作记录来自你刚完成的任务。此页不保存。</div>';
  app.innerHTML=head+(s.stage==="roster"?rosterPage():s.stage==="review"?review():s.stage==="compare"?comparePage():takeawayPage());
  const note=app.querySelector(".route-actions small");
  if(note)note.textContent="本页只回看做完三步的任务。切换选项不会改动试玩结果。";
  if($("endTakeaway")){
    $("endTakeaway").textContent="结束试玩";
    app.querySelector(".cmp-nav small").textContent="正式版本接下来是独立写作。试玩到这里结束。";
  }
  if($("saveCompare")&&s.index+1<s.cards.length)$("saveCompare").textContent="下一段 →";
  window.scrollTo(0,0);
}
function act(action,p={}){
  if(s.stage==="task"){
    if(action==="finish"){
      if(s.eventIndex===2)return trialEnd();
      rememberTrial();
    }
    return previewAct(action,p);
  }
  if(s.stage==="roster"){
    if(action==="roster"){
      s.rosterValues=p.values.slice();
      s.rosterScores=Array.from("RIASEC",code=>{
        const values=c.roster.groups.map(g=>p.values[g.items.find(j=>j.code===code).id]);
        return values.includes("skip")?null:values.reduce((a,b)=>a+Number(b),0);
      });
      s.stage="review";showTrial();
    }
    return;
  }
  if(action==="write"&&s.stage==="review"){s.stage="compare";showTrial();}
  else if(action==="compare"&&s.stage==="compare"&&p.cardId===s.cards[s.index].id){
    s.insights.push({cardId:p.cardId,...p.values});
    if(++s.index===s.cards.length)s.stage="takeaway";
    showTrial();
  }else if(action==="takeaway"&&s.stage==="takeaway")location.reload();
}
${recap}
function render(){
  cancelAnimationFrame(moving);
  onStageStart();
  document.body.className="game";
  $("foot").innerHTML=previewTools()+((s.step===3||trialCards.length)?btn('回看已完成的工作','trialEnd()','quick'):'');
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
  '<div class="shortcuts"><div><b>仅供试玩</b><p>做完一段可试分工和回看。问卷用虚构示例。跳关、切换组别或关闭会清空记录。</p></div>'+
  '<small>SYNTHETIC　/　${build.slice(0,12)}</small></div>';
</script></body></html>`;
// A standalone clone can build the same preview without the research workspace.
const output = file("../../00_双击预览游戏_无需启动服务.html");
assert.doesNotMatch(page,/\b(?:localStorage|sessionStorage|XMLHttpRequest|indexedDB|WebSocket|sendBeacon)\b|\bfetch\s*\(|<script[^>]+\bsrc=/i);
writeFileSync(output,page,"utf8");
console.log(fileURLToPath(output),build);
