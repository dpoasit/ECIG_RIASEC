import "./style.css";
import {experimentEntry} from './experiment-entry';
import '../exploration/style.css';
import { startSession, readSession, saveSession, clearCurrentSession, recoverSession } from '../exploration/store';
import { resultHTML, viewResults, finishExploration, exportResults } from '../exploration/report';
import {
  JOURNEY_STORAGE_KEY,
  LEVEL_ORDER,
  isJourneyLevel,
  markLevelComplete,
  nextLevel,
  parseJourneyProgress,
  type JourneyLevel,
  type JourneyProgress,
} from "./progress";
import {
  beginJourneyRun,
  markJourneyLevelCompleted,
  markJourneyLevelStarted,
} from "./run-record";

type Screen = "opening" | "map" | "playing" | "transition" | "final";
type LevelInfo = {
  name: string;
  english: string;
  title: string;
  action: string;
  color: string;
  page: string;
};

const LEVELS: Record<JourneyLevel, LevelInfo> = {
  R: {
    name: "实际型",
    english: "REALISTIC",
    title: "铸桥港",
    action: "操作 · 工具 · 实践",
    color: "#e45b24",
    page: "/r-demo.html",
  },
  I: {
    name: "调研型",
    english: "INVESTIGATIVE",
    title: "信号塔",
    action: "观察 · 分析 · 推理",
    color: "#2388e8",
    page: "/i-demo.html",
  },
  C: {
    name: "常规型",
    english: "CONVENTIONAL",
    title: "秩序之塔",
    action: "秩序 · 归档 · 规则",
    color: "#27bdca",
    page: "/c-demo.html",
  },
  A: {
    name: "艺术型",
    english: "ARTISTIC",
    title: "光谱圆环",
    action: "审美 · 组合 · 表达",
    color: "#ffe25b",
    page: "/a-demo.html",
  },
  S: {
    name: "社会型",
    english: "SOCIAL",
    title: "回声圆环",
    action: "沟通 · 共情 · 协作",
    color: "#79a94c",
    page: "/s-demo.html",
  },
  E: {
    name: "企业型",
    english: "ENTERPRISING",
    title: "企业中枢",
    action: "决策 · 推动 · 领导",
    color: "#e13f3b",
    page: "/e-demo.html",
  },
};

const app = document.querySelector<HTMLDivElement>("#root")!;
const JOURNEY_RUN_KEY = "seeking-light.journey-run.v1";
const JOURNEY_UNLOCK_KEY = "seeking-light.level-select-unlocked.v1";
const LEVEL_SESSION_KEYS: Record<JourneyLevel, string> = {
  R: "seeking-light.r-anonymous-session.v1",
  I: "seeking-light.i-anonymous-session.v1",
  C: "seeking-light.c-anonymous-session.v1",
  A: "seeking-light.a-anonymous-session.v1",
  S: "seeking-light.s-anonymous-session.v1",
  E: "seeking-light.e-anonymous-session.v1",
};
let progress = parseJourneyProgress(localStorage.getItem(JOURNEY_STORAGE_KEY));
let screen: Screen = "opening";
let currentLevel: JourneyLevel = LEVEL_ORDER[progress.currentIndex];
let transitionPending = false;
let renderToken = 0;

if (progress.firstRunComplete) localStorage.setItem(JOURNEY_UNLOCK_KEY, "1");

function fullscreenButton() {
  const active = Boolean(document.fullscreenElement);
  return `<button class="fullscreen-toggle" data-action="fullscreen" aria-label="${active ? "退出全屏" : "进入全屏"}"><span aria-hidden="true">${active ? "↙" : "⛶"}</span><b class="fullscreen-label">${active ? "退出全屏" : "全屏模式"}</b></button>`;
}

function syncFullscreenButtons() {
  const active = Boolean(document.fullscreenElement);
  document
    .querySelectorAll<HTMLButtonElement>('[data-action="fullscreen"]')
    .forEach((button) => {
      button.setAttribute("aria-label", active ? "退出全屏" : "进入全屏");
      button.innerHTML = `<span aria-hidden="true">${active ? "↙" : "⛶"}</span><b class="fullscreen-label">${active ? "退出全屏" : "全屏模式"}</b>`;
    });
}

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch (error) {
    console.warn("Fullscreen mode is unavailable in this browser.", error);
  }
}

function saveProgress() {
  localStorage.setItem(JOURNEY_STORAGE_KEY, JSON.stringify(progress));
}

function levelSelectUnlocked() {
  return (
    progress.firstRunComplete ||
    localStorage.getItem(JOURNEY_UNLOCK_KEY) === "1"
  );
}

function newRunId() {
  return `journey-${globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)}`;
}

function startNewJourney(runId = newRunId()) {
  startSession(runId);
  sessionStorage.setItem(JOURNEY_RUN_KEY, runId);
  for (const key of Object.values(LEVEL_SESSION_KEYS))
    sessionStorage.setItem(key, runId);
  progress = parseJourneyProgress(null);
  currentLevel = "R";
  saveProgress();
  beginJourneyRun(localStorage, runId, "full", "R");
  renderPlaying("R");
}

function startLevelReplay(level: JourneyLevel) {
  const runId = newRunId();
  startSession(runId);
  sessionStorage.setItem(JOURNEY_RUN_KEY, runId);
  sessionStorage.setItem(LEVEL_SESSION_KEYS[level], runId);
  beginJourneyRun(localStorage, runId, "level_replay", level);
  renderPlaying(level);
}

function levelMark(level: JourneyLevel) {
  const info = LEVELS[level];
  return `<span class="level-mark" style="--level:${info.color}"><b>${level}</b><i></i><small>${info.english}</small></span>`;
}

function routeRail(active?: JourneyLevel) {
  return `<ol class="route-rail" aria-label="六关旅程进度">${LEVEL_ORDER.map(
    (level, index) => {
      const complete = progress.completed.includes(level);
      return `<li class="${complete ? "complete" : ""} ${active === level ? "active" : ""}" style="--level:${LEVELS[level].color}"><span>${level}</span><small>0${index + 1}</small></li>`;
    },
  ).join("")}</ol>`;
}

function renderOpening() {
  renderToken++;
  screen = "opening";
  const unlocked = levelSelectUnlocked();
  app.innerHTML = `<main class="journey opening opening-with-cover" style="--accent:#FFF200">${fullscreenButton()}
    <img class="opening-cover" src="/career-cover.svg" alt="未定之径：机器人站在职业兴趣与社会压力交织的巨环前" />
    <h1 class="opening-accessible-title">未定之径</h1>
    <section class="opening-cover-actions" aria-label="游戏入口"><button class="primary" data-action="start"><span>01</span>开始游戏<small>从 R 关开始 · 可登记实验或普通试玩</small></button><button data-action="map" ${unlocked ? "" : "disabled"}><span>02</span>选择关卡<small>${unlocked ? "已解锁" : "完整通关后解锁"}</small></button><button data-action="resume-exploration" ${readSession() ? "" : "disabled"}><span>03</span>继续探索<small>恢复已保存的记录</small></button><button data-action="final"><span>04</span>查看活动偏好<small>支持部分探索</small></button></section>
    <footer class="opening-footer"><span><i></i>系统就绪 · ${progress.completed.length}/6 主关卡已连接</span><span>首次旅程按 R → I → C → A → S → E 推进</span></footer>
  </main>`;
}

let mapFromPause = false;
function renderMap(fromPause = false) {
  mapFromPause = fromPause;
  if (!fromPause && !levelSelectUnlocked()) {
    renderOpening();
    return;
  }
  renderToken++;
  screen = "map";
  app.innerHTML = `<main class="journey level-map">${fullscreenButton()}<header class="map-header"><button data-action="opening">← 返回标题</button><div><small>THE SIX DISTRICTS</small><h1>选择想探索的关卡</h1></div><span>${fromPause ? "自由选择探索方向" : "首次旅程已完成"}</span></header>
    <section class="map-stage"><div class="map-axis" aria-hidden="true"></div>${LEVEL_ORDER.map(
      (level, index) => {
        const info = LEVELS[level];
        return `<button class="map-node node-${index + 1}" data-level="${level}" style="--level:${info.color}"><span class="node-index">0${index + 1}</span>${levelMark(level)}<div><small>${info.action}</small><h2>${info.title}</h2><p>${info.name} · ${info.english}</p></div><b>进入 →</b></button>`;
      },
    ).join("")}</section>
    <footer class="map-footer"><span>六个关卡可自由重玩</span><button data-action="final">查看活动偏好 →</button></footer>
  </main>`;
}

function renderPlaying(level: JourneyLevel) {
  renderToken++;
  screen = "playing";
  currentLevel = level;
  transitionPending = false;
  const runId = sessionStorage.getItem(JOURNEY_RUN_KEY);
  if (runId) markJourneyLevelStarted(localStorage, runId, level);
  if (!progress.firstRunComplete) {
    progress = { ...progress, currentIndex: LEVEL_ORDER.indexOf(level) };
    saveProgress();
  }
  const info = LEVELS[level];
  app.innerHTML = `<main class="journey playing" style="--accent:${info.color}">${fullscreenButton()}<iframe id="level-frame" title="${level}关 ${info.title}" src="${info.page}?journey=1" allow="fullscreen; autoplay"></iframe><header class="journey-hud"><button data-action="leave">← 旅程首页</button><div class="assessment-controls"><button data-action="final">查看活动偏好</button><button data-action="finish-exploration">结束探索</button></div><div><small>${level} / ${info.english}</small><b>${info.title}</b></div><span>${progress.firstRunComplete ? "自由重玩" : `首次旅程 ${LEVEL_ORDER.indexOf(level) + 1} / 6`}</span></header><div class="journey-progress">${routeRail(level)}</div><div id="level-fade" class="level-fade" aria-hidden="true"></div></main>`;
  app.querySelector('main')?.classList.add('a-hud-prototype');
}

function renderTransition(level: JourneyLevel) {
  renderToken++;
  screen = "transition";
  const next = nextLevel(level);
  const info = LEVELS[level];
  if (!next) {
    renderFinal();
    return;
  }
  const nextInfo = LEVELS[next];
  app.innerHTML = `<main class="journey transition" style="--accent:${info.color};--next:${nextInfo.color}">${fullscreenButton()}<div class="transition-lines" aria-hidden="true"><i></i><i></i><i></i></div><section><span class="eyebrow">CONNECTION ESTABLISHED</span>${levelMark(level)}<h1>${info.title}已连接</h1><p>出口信号已经指向下一座建筑。职业测试数据保留在本机，继续旅程不会清空本关记录。</p>${routeRail(next)}<div class="next-level"><small>NEXT DISTRICT</small><b>${next} · ${nextInfo.title}</b><span>${nextInfo.name} / ${nextInfo.action}</span></div><button class="primary" data-level="${next}">进入 ${next} 关 <b>→</b></button></section></main>`;
}

function renderFinal(page: 'map' | 'story' = 'map') {
  if(screen==='playing') recoverSession();
  renderToken++;
  screen = "final";
  const s = viewResults();
  app.innerHTML = `<main class="journey assessment" style="--accent:#e8d96d">${fullscreenButton()}${resultHTML(s,page)}</main>`;
}

function handleLevelComplete(level: JourneyLevel) {
  if (screen !== "playing" || level !== currentLevel || transitionPending)
    return;
  transitionPending = true;
  const token = renderToken;
  document.querySelector("#level-fade")?.classList.add("show");
  window.setTimeout(() => {
    if (token !== renderToken || screen !== "playing") return;
    const runId = sessionStorage.getItem(JOURNEY_RUN_KEY);
    if (runId) markJourneyLevelCompleted(localStorage, runId, level);
    progress = markLevelComplete(progress, level);
    if (progress.firstRunComplete)
      localStorage.setItem(JOURNEY_UNLOCK_KEY, "1");
    saveProgress();
    if (level === "E") { finishExploration('route_complete'); renderFinal(); }
    else renderTransition(level);
  }, 700);
}

window.addEventListener("message", (event) => {
  const frame = document.querySelector<HTMLIFrameElement>("#level-frame");
  if (event.origin === location.origin && event.source === frame?.contentWindow && screen === 'playing' && ['seeking-light:a-menu', 'seeking-light:level-menu'].includes(event.data?.type)) {
    if (event.data.action === 'map') { recoverSession(); renderMap(true); }
    else if (event.data.action === 'leave') { recoverSession(); renderOpening(); }
    return;
  }
  if (
    event.origin !== location.origin ||
    event.source !== frame?.contentWindow ||
    event.data?.type !== "seeking-light:level-complete" ||
    !isJourneyLevel(event.data.level)
  )
    return;
  handleLevelComplete(event.data.level);
});

app.addEventListener("click", (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>(
    "button",
  );
  if (!button || button.disabled) return;
  const level = button.dataset.level;
  if (level && isJourneyLevel(level)) {
    if (screen === "map" && !mapFromPause) startLevelReplay(level);
    else renderPlaying(level);
    return;
  }
  const action = button.dataset.action;
  if (action === "start") experimentEntry(startNewJourney,newRunId());
  else if (action === "map") renderMap();
  else if (action === "opening" || action === "leave") { if(screen==='playing')recoverSession();renderOpening(); }
  else if (action === "final") renderFinal();
  else if (action === 'report-story') renderFinal('story');
  else if (action === 'report-map') renderFinal('map');
  else if (action === 'report-basis') document.querySelector<HTMLDialogElement>('#report-basis')?.showModal();
  else if (action === 'close-report-basis') document.querySelector<HTMLDialogElement>('#report-basis')?.close();
  else if (action === 'end-report-game') { finishExploration('player_ended'); renderOpening(); }
  else if (action === 'finish-exploration') { finishExploration('player_ended'); renderFinal(); }
  else if (action === 'resume-exploration') { const s=recoverSession();delete s.finishedAt;saveSession(s); renderPlaying(s.currentLevel??currentLevel); }
  else if (action === 'export-assessment') exportResults();
  else if (action === 'export-assessment-csv') exportResults(true);
  else if (action === 'delete-assessment') { clearCurrentSession(); renderOpening(); }
  else if (action === "fullscreen") void toggleFullscreen();
});

document.addEventListener("fullscreenchange", syncFullscreenButtons);

Object.assign(window, {
  journeyQA: {
    snapshot: () => ({ screen, currentLevel, progress: { ...progress } }),
    completeCurrent: () => handleLevelComplete(currentLevel),
    reset: () => {
      localStorage.removeItem(JOURNEY_STORAGE_KEY);
      localStorage.removeItem(JOURNEY_UNLOCK_KEY);
      progress = parseJourneyProgress(null);
      currentLevel = "R";
      renderOpening();
    },
  },
});

if (new URLSearchParams(location.search).get('report') === '1') renderFinal();
else if (new URLSearchParams(location.search).get('levels') === '1') renderMap(true);
else renderOpening();
