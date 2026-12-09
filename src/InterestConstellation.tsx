import { useState } from "react";
import { dimensions, realms, questions, type Dimension } from "./data";
import { score, type Session } from "./assessment";
import { towerSvg, svgUrl } from "./art";

export default function InterestConstellation({ session }: { session: Session }) {
  const result = score(session);
  const [selected, setSelected] = useState<Dimension>(result.groups[0]?.dimensions[0] ?? "R");
  const [replay, setReplay] = useState(0);
  const current = result.scales.find((s) => s.dimension === selected)!;
  const liked = questions.filter((q) => q.dimension === selected && session.answers[q.id]?.value >= 3);
  return <section className="report-card constellation" aria-label="交互式兴趣星图">
    <div className="section-heading"><div><span className="eyebrow">LIGHTS OF YOUR JOURNEY</span><h2>点亮你的兴趣之境</h2><p>选择一个光点，看看它由哪些感受组成。</p></div><button className="secondary" onClick={() => setReplay((v) => v + 1)}>重播光点动画</button></div>
    <div className="constellation-layout">
      <div className="constellation-orbit" key={replay}>
        <svg viewBox="0 0 360 360" aria-hidden="true"><circle cx="180" cy="180" r="120"/><circle cx="180" cy="180" r="76"/>{dimensions.map((d, i) => {const a=i*Math.PI/3;return <path key={d} d={`M180 180L${180+Math.sin(a)*120} ${180-Math.cos(a)*120}`}/>;})}</svg>
        <div className="constellation-center" aria-hidden="true">✦<small>兴趣之光</small></div>
        {dimensions.map((d, i) => { const a=i*Math.PI/3; return <button key={d} className={`constellation-star ${selected===d?"selected":""}`} style={{left:`${50+Math.sin(a)*33.333}%`,top:`${50-Math.cos(a)*33.333}%`,"--star-color":realms[d].color,"--delay":`${i*100}ms`} as React.CSSProperties} aria-pressed={selected===d} aria-label={`探索${realms[d].name}兴趣`} onClick={() => setSelected(d)}><b>{d}</b><span>{realms[d].name}</span><small>{result.scales[i].total} / 20</small></button>;})}
      </div>
      <div className="constellation-detail" key={selected} style={{"--star-color":realms[selected].color} as React.CSSProperties} aria-live="polite" aria-atomic="true">
        <img src={svgUrl(towerSvg(selected))} alt=""/>
        <div><span className="eyebrow">{selected} / {realms[selected].english}</span><h3>{realms[selected].name} · {current.total} / 20</h3><p>{realms[selected].description}</p><h4>这束光来自你的回答</h4>{liked.length?<ul>{liked.map((q)=><li key={q.id}>{q.zh}</li>)}</ul>:<p>本类活动暂时没有“喜欢”或“非常喜欢”的回答。低分同样是有效感受，不代表能力不足。</p>}<small>仅呈现职业兴趣，不是完整人格或能力评价。</small></div>
      </div>
    </div>
  </section>;
}
