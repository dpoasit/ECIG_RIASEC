import { useState } from "react";
import { Check, ArrowRight, RotateCcw } from "lucide-react";
import { activities } from "./activities";
export default function Activity({
  id,
  onComplete,
  sound,
}: {
  id: number;
  onComplete: (log: string[]) => void;
  sound: boolean;
}) {
  const a = activities[id];
  const [chosen, setChosen] = useState<number | null>(null);
  const [done, setDone] = useState<number[]>([]);
  const [log, setLog] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [focus, setFocus] = useState(50);
  const [budget, setBudget] = useState([0, 0, 0]);
  const [submitted, setSubmitted] = useState(false);
  const ready = a.kind === "allocate" ? submitted : done.length >= 3;
  function note(text: string) {
    setLog((l) => [...l, text]);
    setMessage(text);
  }
  function match(target: number, source = chosen) {
    if (source === null || done.includes(target)) return;
    if (source !== target) {
      setMessage("这个槽位还不匹配，可以换一个位置。尝试次数不影响兴趣结果。");
      return;
    }
    setDone((d) => [...d, target]);
    note(a.notes[target]);
    setChosen(null);
  }
  function pick(i: number) {
    if (ready) return;
    if (a.kind === "observe") {
      if (!done.includes(i)) setDone((d) => [...d, i]);
      note(a.notes[i]);
    } else if (a.kind === "compose") {
      setDone((d) => [...d, i]);
      note(a.parts[i]);
      if (sound && id === 9) {
        const ac = new AudioContext();
        const osc = ac.createOscillator(),
          g = ac.createGain();
        osc.frequency.value = [220, 440, 330, 550, 0][i];
        g.gain.setValueAtTime(0.04, ac.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.5);
        osc.connect(g);
        g.connect(ac.destination);
        osc.start();
        osc.stop(ac.currentTime + 0.5);
        osc.onended = () => void ac.close();
      }
    } else if (a.kind === "support") {
      note(a.parts[i]);
      setDone((d) => [...d, i]);
    } else setChosen(i);
  }
  return (
    <div className="activity-workbench">
      <p className="activity-instruction">{a.instruction}</p>
      {a.kind === "observe" && (
        <div className="scanner-display">
          <div
            className="scanner-grid"
            style={{
              filter: `blur(${id === 20 ? Math.abs(focus - 65) / 18 : 0}px)`,
            }}
          >
            <span />
            <span />
            <span />
            <span />
          </div>
          <span className="scan-label">SIGNAL / {done.length} OF 3</span>
          {id === 20 && (
            <label>
              调节焦距
              <input
                aria-label="显微镜焦距"
                type="range"
                min="0"
                max="100"
                value={focus}
                onChange={(e) => setFocus(+e.target.value)}
              />
            </label>
          )}
        </div>
      )}
      {a.kind === "support" && (
        <div className="partner-message">
          <span className="partner-face">••</span>
          <p>{a.notes[Math.min(done.length, 2)]}</p>
        </div>
      )}
      {a.kind === "compose" && (
        <div className="composition">
          {[0, 1, 2].map((_, i) => (
            <div key={i} className={done[i] !== undefined ? "filled" : ""}>
              <span>{String(i + 1).padStart(2, "0")}</span>
              {done[i] !== undefined ? a.parts[done[i]] : "等待你的表达"}
            </div>
          ))}
        </div>
      )}
      {a.kind === "allocate" ? (
        <>
          <div className="resource-count">
            剩余资源 <strong>{6 - budget.reduce((s, n) => s + n, 0)}</strong> /
            6
          </div>
          <div className="allocations">
            {a.parts.map((p, i) => (
              <div key={p}>
                <span>{p}</span>
                <button
                  aria-label={`减少${p}`}
                  disabled={!budget[i] || submitted}
                  onClick={() =>
                    setBudget((b) => b.map((n, j) => (j === i ? n - 1 : n)))
                  }
                >
                  −
                </button>
                <b>{budget[i]}</b>
                <button
                  aria-label={`增加${p}`}
                  disabled={submitted || budget.reduce((s, n) => s + n, 0) >= 6}
                  onClick={() =>
                    setBudget((b) => b.map((n, j) => (j === i ? n + 1 : n)))
                  }
                >
                  ＋
                </button>
              </div>
            ))}
          </div>
          <button
            className="secondary"
            disabled={submitted || budget.reduce((s, n) => s + n, 0) !== 6}
            onClick={() => {
              setSubmitted(true);
              note(a.parts.map((p, i) => p + ":" + budget[i]).join(" / "));
            }}
          >
            提交分配方案
          </button>
        </>
      ) : (
        <div className="activity-parts">
          {a.parts.map((p, i) => (
            <button
              key={p}
              draggable={
                (a.kind === "assemble" || a.kind === "sort") &&
                !done.includes(i)
              }
              onDragStart={(e) => {
                e.dataTransfer.setData("text/plain", String(i));
                setChosen(i);
              }}
              className={chosen === i ? "active" : ""}
              disabled={
                ready ||
                ((a.kind === "assemble" ||
                  a.kind === "sort" ||
                  a.kind === "observe") &&
                  done.includes(i))
              }
              onClick={() => pick(i)}
            >
              {a.kind === "observe" && done.includes(i) ? (
                <Check size={16} />
              ) : (
                <span className="part-symbol">
                  {["◇", "○", "△", "✦", "□"][i]}
                </span>
              )}
              {p}
            </button>
          ))}
        </div>
      )}
      {a.targets && (
        <div className="activity-targets">
          {a.targets.map((t, i) => (
            <button
              key={t}
              disabled={done.includes(i)}
              onClick={() => match(i)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const v = e.dataTransfer.getData("text/plain");
                if (/^[0-2]$/.test(v)) match(i, Number(v));
              }}
            >
              {done.includes(i) ? <Check size={20} /> : <span>＋</span>}
              {t}
            </button>
          ))}
        </div>
      )}
      <p className="activity-feedback" aria-live="polite">
        {message || "操作只是体验，没有能力评分。"}
      </p>
      {ready && (
        <button className="primary" onClick={() => onComplete(log)}>
          完成体验，表达兴趣
          <ArrowRight size={17} />
        </button>
      )}
      {!ready && done.length > 0 && a.kind === "compose" && (
        <button
          className="text-button"
          onClick={() => {
            setDone([]);
            setLog([]);
            setMessage("");
          }}
        >
          <RotateCcw size={14} />
          重新编排
        </button>
      )}
    </div>
  );
}
