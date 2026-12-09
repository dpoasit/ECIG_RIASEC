import { lazy, Suspense, useState, useEffect, useRef } from "react";
import {
  ArrowRight,
  ArrowLeft,
  ArrowUp,
  Maximize,
  Volume2,
  VolumeX,
  Pause,
  X,
  Check,
  Settings,
  Map,
  FileChartColumn,
  RotateCcw,
} from "lucide-react";
import {
  dimensions,
  questions,
  realms,
  options,
  instrument,
  type Dimension,
} from "./data";
import {
  score,
  newSession,
  parseSession,
  answerQuestion,
  storageKey,
  type Session,
} from "./assessment";
import { towerSvg, svgUrl } from "./art";
import { activities } from "./activities";
import Activity from "./Activity";
import Report from "./Report";
const Game = lazy(() => import("./Game"));
function readSaved() {
  try {
    const raw = localStorage.getItem(storageKey);
    const s = parseSession(raw);
    return {
      s,
      warning: raw && !s ? "旧存档不兼容，请先备份再重置。" : "",
      raw,
    };
  } catch {
    return { s: null, warning: "存储不可用，请在完成后下载结果。", raw: null };
  }
}
function Logo({ small = false }: { small?: boolean }) {
  return (
    <div className={small ? "logo small" : "logo"}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <path
          d="M50 5 89 27v46L50 95 11 73V27Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        />
        <path
          d="M50 17v66M17 50h66M26 26l48 48m0-48L26 74"
          stroke="currentColor"
          strokeOpacity=".25"
        />
        <path
          d="m50 25 7 18 18 7-18 7-7 18-7-18-18-7 18-7Z"
          fill="currentColor"
        />
        <circle
          cx="50"
          cy="50"
          r="29"
          stroke="currentColor"
          fill="none"
          strokeDasharray="3 5"
        />
      </svg>
      <div>
        <span>寻 光</span>
        <small>SEEKING LIGHT</small>
      </div>
    </div>
  );
}
export default function App() {
  const [initial] = useState(readSaved);
  const [session, setSession] = useState<Session>(initial.s ?? newSession());
  const [warning, setWarning] = useState(initial.warning);
  const [page, setPage] = useState<"menu" | "map" | "play" | "report">("menu");
  const [selectedRealm, setSelectedRealm] = useState<Dimension>("R");
  const [index, setIndex] = useState(0);
  const [dialog, setDialog] = useState<
    "activity" | "answer" | "settings" | "about" | null
  >(null);
  const [rating, setRating] = useState<number | null>(null);
  const [experienced, setExperienced] = useState(false);
  const [trace, setTrace] = useState<string[]>([]);
  const [repaired, setRepaired] = useState(false);
  const [sound, setSound] = useState(false);
  const [reduced, setReduced] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const command = useRef<((action: string) => void) | null>(null),
    timer = useRef(0),
    locked = useRef(false);
  const result = score(session),
    q = questions[index],
    realm = realms[q.dimension];
  const blocked = !!initial.raw && !initial.s && warning.includes("不兼容");
  useEffect(() => {
    if (blocked || !Object.keys(session.answers).length) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(session));
    } catch {
      setWarning("无法保存到浏览器，请下载结果。");
    }
  }, [session, blocked]);
  useEffect(() => {
    let last = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      if (
        page === "play" &&
        dialog !== "settings" &&
        dialog !== "about" &&
        !repaired &&
        !document.hidden
      )
        timer.current += Math.min(now - last, 1500);
      last = now;
    }, 1000);
    return () => clearInterval(id);
  }, [page, dialog, repaired]);
  useEffect(() => {
    document.documentElement.dataset.motion = reduced ? "reduced" : "full";
  }, [reduced]);
  useEffect(() => {
    // HUD buttons retain focus after clicks. Reserve Space for gameplay before
    // the browser can synthesize a click on the newly reused node button.
    const space = (e: KeyboardEvent) => {
      if (page !== "play" || dialog || e.code !== "Space") return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.type === "keydown" && !e.repeat) command.current?.("jump");
    };
    window.addEventListener("keydown", space, true);
    window.addEventListener("keyup", space, true);
    return () => {
      window.removeEventListener("keydown", space, true);
      window.removeEventListener("keyup", space, true);
    };
  }, [page, dialog]);
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDialog((d) => (d ? null : "settings"));
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, []);
  function enter(i: number) {
    if (blocked) return;
    setIndex(i);
    setSelectedRealm(questions[i].dimension);
    setRating(session.answers[questions[i].id]?.value ?? null);
    setExperienced(false);
    setTrace([]);
    setRepaired(false);
    locked.current = false;
    timer.current = 0;
    setDialog(null);
    setPage("play");
  }
  function begin(d: Dimension) {
    const nodes = questions.filter((q) => q.dimension === d);
    const next = nodes.find((q) => !session.answers[q.id]) ?? nodes[0];
    enter(next.id - 1);
  }
  function save() {
    if (rating === null || locked.current) return;
    locked.current = true;
    setSession((s) => {
      const next = answerQuestion(
        s,
        q.id,
        rating,
        experienced ? "experienced" : "read",
        timer.current,
      );
      next.answers[q.id].trace = trace;
      return next;
    });
    setDialog(null);
    setRepaired(true);
  }
  function next() {
    if (result.complete) {
      setPage("report");
      return;
    }
    const node = questions.find(
      (t) => t.dimension === q.dimension && !session.answers[t.id],
    );
    if (node) enter(node.id - 1);
    else setPage("map");
  }
  function reset() {
    if (!confirm("清除本机所有答题记录并重新开始？请先下载需要保留的报告。"))
      return;
    try {
      localStorage.removeItem(storageKey);
    } catch {}
    setSession(newSession());
    setWarning("");
    setDialog(null);
    setPage("menu");
  }
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      setWarning("此浏览器未允许系统全屏，游戏仍会铺满当前窗口。");
    }
  }
  const controls = (
    <div className="system-controls">
      <button
        aria-label={sound ? "关闭音效" : "开启音效"}
        onClick={() => setSound(!sound)}
      >
        {sound ? <Volume2 size={17} /> : <VolumeX size={17} />}
      </button>
      <button aria-label="全屏显示" onClick={fullscreen}>
        <Maximize size={17} />
      </button>
      <button aria-label="设置" onClick={() => setDialog("settings")}>
        <Settings size={17} />
      </button>
    </div>
  );
  return (
    <main
      className={`game-app ${page}`}
      style={
        {
          "--accent":
            realms[page === "map" ? selectedRealm : q.dimension].color,
        } as React.CSSProperties
      }
    >
      {warning && (
        <div className="warning" role="status">
          {warning}
          {blocked && (
            <>
              <button
                onClick={() => {
                  const url = URL.createObjectURL(
                    new Blob([initial.raw!], { type: "application/json" }),
                  );
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = "原始存档.json";
                  a.click();
                  setTimeout(() => URL.revokeObjectURL(url), 500);
                }}
              >
                备份旧存档
              </button>
              <button onClick={reset}>重置</button>
            </>
          )}
        </div>
      )}
      {page === "menu" && (
        <>
          <div className="menu-world">
            <img
              className="night-backdrop"
              src={import.meta.env.BASE_URL + "night.svg"}
              alt=""
            />
            <div className="watercolor-halo" />
            <img
              className="menu-tower ghost-tower"
              src={svgUrl(towerSvg("I"))}
              alt=""
            />
            <img
              className="menu-tower"
              src={svgUrl(towerSvg("A"))}
              alt="金色工业拱门"
            />
            <div className="menu-ground" />
            <img
              className="menu-robot"
              src={import.meta.env.BASE_URL + "robot.svg"}
              alt="探索者机器人"
            />
          </div>
          <header className="menu-header">
            <span className="edition">A CAREER EXPLORATION GAME</span>
            {controls}
          </header>
          <section className="title-menu">
            <span className="serial">PROJECT 06 / RIASEC</span>
            <Logo />
            <h1>职业之境</h1>
            <p>
              在失去方向的世界里，
              <br />
              拾起属于你的三十束光。
            </p>
            <button
              className="game-menu-button primary"
              disabled={blocked}
              onClick={() => setPage("map")}
            >
              <span className="menu-number">01</span>
              {result.answered ? "继续探索" : "进入职业之境"}
              <ArrowRight size={18} />
            </button>
            <button className="game-menu-button" onClick={() => setPage("map")}>
              <span className="menu-number">02</span>选择关卡
              <Map size={17} />
            </button>
            <button
              className="game-menu-button"
              onClick={() => setPage("report")}
            >
              <span className="menu-number">03</span>兴趣档案
              <span className="mini-progress">{result.answered}/30</span>
            </button>
            <button className="lore-link" onClick={() => setDialog("about")}>
              测评来源 · 改编与免责声明
            </button>
          </section>
          <aside className="menu-side-label">EXPLORE / REPAIR / DISCOVER</aside>
          <footer className="game-footer">
            <span>
              <i />
              系统就绪 · {result.answered}/30 光点已记录
            </span>
            <span>中文游戏化试验版 · 效度待验证</span>
            <span>V 0.2 / INDUSTRIAL WATERCOLOR</span>
          </footer>
        </>
      )}
      {page === "map" && (
        <>
          <div className="night-map" />
          <header className="hud">
            <button className="back-button" onClick={() => setPage("menu")}>
              <ArrowLeft size={17} />
              返回
            </button>
            <div className="hud-title">
              <span>THE SIX DISTRICTS</span>
              <h1>职业之境 · 中央枢纽</h1>
            </div>
            {controls}
          </header>
          <section className="level-selector">
            <div className="map-left">
              <span className="serial">选择一座信号塔，开启五段职业体验</span>
              <h2>
                六种方向。
                <br />
                <em>没有唯一的答案。</em>
              </h2>
              <div className="hex-grid">
                {dimensions.map((d, i) => (
                  <button
                    key={d}
                    aria-label={`选择${realms[d].name}关卡`}
                    className={`hex-level ${selectedRealm === d ? "active" : ""}`}
                    style={
                      {
                        "--level-color": realms[d].color,
                      } as React.CSSProperties
                    }
                    onClick={() => setSelectedRealm(d)}
                  >
                    <span>{d}</span>
                    <strong>{realms[d].name}</strong>
                    <small>{result.scales[i].count} / 5</small>
                  </button>
                ))}
              </div>
              <div className="map-total">
                <span>兴趣地图同步进度</span>
                <b>{result.answered} / 30</b>
                <div>
                  <i style={{ width: `${(result.answered / 30) * 100}%` }} />
                </div>
              </div>
              <button className="text-button" onClick={() => setPage("report")}>
                <FileChartColumn size={16} />
                查看已记录数据
              </button>
            </div>
            <div className="level-preview">
              <div className="preview-orbit" />
              <img
                src={svgUrl(towerSvg(selectedRealm))}
                alt={realms[selectedRealm].title}
              />
              <div className="level-info">
                <span>
                  {selectedRealm} / {realms[selectedRealm].english}
                </span>
                <h2>{realms[selectedRealm].title}</h2>
                <p>{realms[selectedRealm].intro}</p>
                <div className="node-dots">
                  {questions
                    .filter((t) => t.dimension === selectedRealm)
                    .map((t, i) => (
                      <button
                        key={t.id}
                        className={session.answers[t.id] ? "complete" : ""}
                        aria-label={`进入节点${i + 1}：${t.zh}`}
                        onClick={() => enter(t.id - 1)}
                      >
                        {session.answers[t.id] ? <Check size={12} /> : i + 1}
                      </button>
                    ))}
                </div>
                <button
                  className="primary"
                  disabled={blocked}
                  onClick={() => begin(selectedRealm)}
                >
                  进入关卡
                  <ArrowRight size={17} />
                </button>
              </div>
            </div>
          </section>
        </>
      )}
      {page === "play" && (
        <>
          <Suspense fallback={<div className="loading">正在连接职业之境…</div>}>
            <Game
              question={q}
              reduced={reduced}
              paused={!!dialog}
              repaired={repaired}
              onNode={() => {
                if (!repaired) setDialog("activity");
              }}
              commandRef={command}
            />
          </Suspense>
          <header className="hud">
            <button className="back-button" onClick={() => setPage("map")}>
              <Map size={16} />
              枢纽
            </button>
            <div className="hud-title">
              <span>
                {q.dimension} / {realm.english}
              </span>
              <h1>{realm.title}</h1>
            </div>
            <div className="hud-count">
              <span>已记录光点</span>
              <b>
                {result.answered}
                <small> / 30</small>
              </b>
            </div>
            {controls}
          </header>
          <div className="node-progress">
            {questions
              .filter((t) => t.dimension === q.dimension)
              .map((t) => (
                <span
                  key={t.id}
                  className={`${t.id === q.id ? "current" : ""} ${session.answers[t.id] ? "complete" : ""}`}
                >
                  {session.answers[t.id] ? "◆" : "◇"}
                </span>
              ))}
          </div>
          {!dialog && !repaired && (
            <div className="quest">
              <span>当前任务 / {Math.floor(index / 6) + 1} OF 5</span>
              <h2>{activities[q.id].title}</h2>
              <p>靠近修复点按 E，或点击调查按钮。</p>
            </div>
          )}
          <div className="game-control-bar">
            <div className="touch-controls">
              <button
                aria-label="向左移动"
                onPointerDown={() => command.current?.("left")}
                onPointerUp={() => command.current?.("stop")}
                onPointerCancel={() => command.current?.("stop")}
                onPointerLeave={() => command.current?.("stop")}
              >
                <ArrowLeft size={18} />
              </button>
              <button
                aria-label="向右移动"
                onPointerDown={() => command.current?.("right")}
                onPointerUp={() => command.current?.("stop")}
                onPointerCancel={() => command.current?.("stop")}
                onPointerLeave={() => command.current?.("stop")}
              >
                <ArrowRight size={18} />
              </button>
              <button
                aria-label="跳跃"
                onClick={() => command.current?.("jump")}
              >
                <ArrowUp size={18} />
              </button>
            </div>
            <span className="keyboard-hint">
              A D / ← → 移动 &nbsp; SPACE 跳跃 &nbsp; E 调查
            </span>
            {!repaired ? (
              <button
                className="node-button"
                disabled={!!dialog}
                onClick={() => command.current?.("node")}
              >
                调查修复节点 <span>E</span>
              </button>
            ) : (
              <button className="primary" onClick={next}>
                {result.complete
                  ? "生成最终报告"
                  : questions.some(
                        (t) =>
                          t.dimension === q.dimension && !session.answers[t.id],
                      )
                    ? "前往下一节点"
                    : "关卡完成 · 返回枢纽"}
                <ArrowRight size={17} />
              </button>
            )}
          </div>
          {repaired && (
            <div className="repair-toast" role="status">
              <span>✧</span>
              <div>
                <strong>节点已修复</strong>
                <p>已记录：{options[rating!]} · 每一种真实感受都值得被看见</p>
              </div>
              <button
                onClick={() => {
                  setRepaired(false);
                  locked.current = false;
                  setDialog("answer");
                  timer.current = 0;
                }}
              >
                修改回答
              </button>
            </div>
          )}
        </>
      )}
      {page === "report" && (
        <>
          <header className="report-hud">
            <button className="back-button" onClick={() => setPage("map")}>
              <ArrowLeft size={16} />
              返回枢纽
            </button>
            <Logo small />
            {controls}
          </header>
          <Report session={session} onEdit={enter} onReset={reset} />
        </>
      )}
      {dialog && (
        <div className="dialog-backdrop">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="dialog-title"
            className={`game-dialog ${dialog}`}
          >
            <button
              className="dialog-close"
              aria-label="关闭弹窗"
              onClick={() => setDialog(null)}
            >
              <X size={19} />
            </button>
            <div className="dialog-heading">
              <span className="serial">
                {dialog === "activity" || dialog === "answer"
                  ? `NODE ${String(q.id).padStart(2, "0")} / ${q.dimension} · ${realm.name}`
                  : "SYSTEM / SEEKING LIGHT"}
              </span>
              <h2 id="dialog-title">
                {dialog === "activity"
                  ? activities[q.id].title
                  : dialog === "answer"
                    ? "记录你的真实感受"
                    : dialog === "settings"
                      ? "系统设置"
                      : "关于这场旅程"}
              </h2>
            </div>
            {(dialog === "activity" || dialog === "answer") && (
              <>
                <div className="original-question">
                  <span>想象从事这项工作</span>
                  <h3>{q.zh}</h3>
                  <small>{q.en}</small>
                </div>
                {dialog === "activity" ? (
                  <>
                    <Activity
                      key={q.id}
                      id={q.id}
                      sound={sound}
                      onComplete={(log) => {
                        setTrace(log);
                        setExperienced(true);
                        setDialog("answer");
                      }}
                    />
                    <button
                      className="skip-activity"
                      onClick={() => {
                        setExperienced(false);
                        setTrace([]);
                        setDialog("answer");
                      }}
                    >
                      跳过体验，直接按题目作答
                      <ArrowRight size={14} />
                    </button>
                  </>
                ) : (
                  <>
                    <p className="answer-guidance">
                      你会有多喜欢从事这项活动？
                      <br />
                      <small>
                        不用考虑是否擅长、收入或学历。没有标准答案。
                      </small>
                    </p>
                    <div
                      className="rating-list"
                      role="radiogroup"
                      aria-label="喜欢程度"
                    >
                      {options.map((o, i) => (
                        <button
                          key={o}
                          role="radio"
                          aria-label={o}
                          aria-checked={rating === i}
                          className={rating === i ? "selected" : ""}
                          onClick={() => setRating(i)}
                        >
                          <span>{["−−", "−", "○", "＋", "＋＋"][i]}</span>
                          {o}
                          <i>{rating === i && <Check size={13} />}</i>
                        </button>
                      ))}
                    </div>
                    <button
                      className="primary answer-confirm"
                      disabled={rating === null}
                      onClick={save}
                    >
                      保存感受 · 修复节点
                      <ArrowRight size={16} />
                    </button>
                    <p className="privacy-note">
                      计分只使用本次兴趣选择，操作结果不计分。
                    </p>
                  </>
                )}
              </>
            )}
            {dialog === "settings" && (
              <div className="settings-panel">
                <button onClick={() => setSound(!sound)}>
                  交互音效<span>{sound ? "开启" : "关闭"}</span>
                </button>
                <button onClick={() => setReduced(!reduced)}>
                  减少动态效果<span>{reduced ? "开启" : "关闭"}</span>
                </button>
                <button onClick={fullscreen}>
                  系统全屏
                  <Maximize size={17} />
                </button>
                <button
                  onClick={() => {
                    setDialog(null);
                    setPage("report");
                  }}
                >
                  查看兴趣档案
                  <FileChartColumn size={17} />
                </button>
                <button onClick={reset}>
                  重新开始
                  <RotateCcw size={17} />
                </button>
                <button onClick={() => setDialog("about")}>
                  测评来源与说明
                  <ArrowRight size={17} />
                </button>
                <button className="primary" onClick={() => setDialog(null)}>
                  返回游戏
                </button>
              </div>
            )}
            {dialog === "about" && (
              <div className="about-copy">
                <p>
                  采用 O*NET® Mini-IP
                  全部30题，0–4五级回答，每类5题求和0–20。六座关卡可自由选择；题目按职业类别聚合，与原工具建议的交错顺序不同。
                </p>
                <p className="notice">
                  中文翻译、分组题序及游戏化呈现尚未完成效度验证。此版本为公开开发试玩，结果用于探索，不能视为已验证的中文正式测评。
                </p>
                <p>
                  原文题目保留。活动为对应工作的简化体验，不提供能力评价。所有答案保存在本机，无账号或数据上传。
                </p>
                <a href={instrument.source} target="_blank" rel="noreferrer">
                  原始题目与计分依据 ↗
                </a>
                <p className="license-notice">{instrument.attribution}</p>
                <a href={instrument.license} target="_blank" rel="noreferrer">
                  Modifications and disclaimers / 开发者许可
                </a>
              </div>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
