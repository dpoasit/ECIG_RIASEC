import { Download, Printer, RotateCcw, ChevronDown } from "lucide-react";
import { dimensions, questions, realms, options, instrument } from "./data";
import { score, type Session } from "./assessment";
import InterestConstellation from "./InterestConstellation";
function download(name: string, data: string, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function SourceNotice() {
  return (
    <p>
      {instrument.attribution}{" "}
      <a href={instrument.license} target="_blank" rel="noreferrer">
        许可与改编说明
      </a>
    </p>
  );
}
export default function Report({
  session,
  onEdit,
  onReset,
}: {
  session: Session;
  onEdit: (i: number) => void;
  onReset: () => void;
}) {
  const r = score(session);
  const totalMs = r.scales.reduce((s, x) => s + x.activeMs, 0);
  const favorite = questions.filter((q) => session.answers[q.id]?.value >= 3);
  const top = r.groups[0]?.dimensions ?? [];
  function exportJson() {
    download(
      "寻光-兴趣报告.json",
      JSON.stringify(
        {
          instrument,
          session,
          result: r,
          limitations:
            "中文游戏化开发版未验证；职业方向为编辑示例；过程数据不计分",
        },
        null,
        2,
      ),
      "application/json",
    );
  }
  function exportCsv() {
    const cell = (x: unknown) => `"${String(x).replaceAll('"', '""')}"`;
    download(
      "寻光-逐题记录.csv",
      "\uFEFF" +
        [
          [
            "工具版本",
            "题号",
            "维度",
            "中文题目",
            "英文原文",
            "得分0-4",
            "答案",
            "体验方式",
            "活跃毫秒",
            "改答次数",
            "作答时间",
            "节点交互记录",
          ],
          ...questions.map((q) => {
            const a = session.answers[q.id];
            return [
              instrument.id,
              q.id,
              q.dimension,
              q.zh,
              q.en,
              a?.value ?? "",
              a ? options[a.value] : "未回答",
              a?.activity ?? "",
              a?.activeMs ?? "",
              a?.changes ?? "",
              a?.answeredAt ?? "",
              a?.trace?.join(" / ") ?? "",
            ];
          }),
        ]
          .map((row) => row.map(cell).join(","))
          .join("\r\n"),
      "text/csv;charset=utf-8",
    );
  }
  return (
    <main className="report-main">
      <div className="report-heading">
        <div>
          <span className="eyebrow">YOUR CONSTELLATION</span>
          <h1>你的光，有了轮廓。</h1>
          <p>30 个真实感受，汇成此刻的职业兴趣地图。</p>
        </div>
        <div className="report-actions">
          <button className="secondary" onClick={exportJson}>
            <Download size={16} />
            数据 JSON
          </button>
          <button className="secondary" onClick={exportCsv}>
            逐题 CSV
          </button>
          <button className="secondary" onClick={() => window.print()}>
            <Printer size={16} />
            保存 PDF
          </button>
        </div>
      </div>
      <div className="report-notice">
        {instrument.status} 以下为原始兴趣分数，不是职业匹配概率或人群百分位。
      </div>
      {!r.complete ? (
        <section className="report-card">
          <h2>旅程尚未完成</h2>
          <p>已回答 {r.answered}/30 题，暂不生成排名或完整兴趣结论。</p>
          <button
            className="primary"
            onClick={() =>
              onEdit(questions.findIndex((q) => !session.answers[q.id]))
            }
          >
            继续未完成题目
          </button>
        </section>
      ) : (
        <>
          <InterestConstellation session={session} />
          <div className="report-grid">
            <section className="report-card profile-card">
              <span className="eyebrow">INTEREST PROFILE</span>
              <h2>
                {top.length === 6
                  ? "六种兴趣暂未分出高低"
                  : `${top.map((d) => realms[d].name).join(" · ")}${top.length > 1 ? "并列领先" : "较为突出"}`}
              </h2>
              <p>
                {top.length === 6
                  ? "本次回答呈现相同总分，暂不强行指定一个职业代码。"
                  : "你对这些活动的回答表现出相对更高的兴趣，可以从具体活动继续探索。"}
              </p>
              <div className="interest-code">
                {r.groups.slice(0, 3).map((g, i) => (
                  <span key={i}>
                    {i > 0 && <small>›</small>}
                    {g.dimensions.join(" = ")}
                  </span>
                ))}
              </div>
              <p className="small-note">
                按原始分数排列的前三个分数组；“=”表示并列。此处不是唯一三字职业代码。
              </p>
              <Radar values={r.scales.map((s) => s.total)} />
            </section>
            <section className="report-card">
              <span className="eyebrow">SIX DIMENSIONS</span>
              <h2>六维兴趣分布</h2>
              <p className="small-note">每维 5 题，原始总分 0–20。</p>
              <div className="score-bars">
                {r.scales.map((s) => (
                  <div key={s.dimension} className="score-row">
                    <div>
                      <span>
                        <b style={{ color: realms[s.dimension].color }}>
                          {s.dimension}
                        </b>{" "}
                        {realms[s.dimension].name}
                      </span>
                      <strong>
                        {s.total}
                        <small> / 20</small>
                      </strong>
                    </div>
                    <div className="bar">
                      <span
                        style={{
                          width: `${(s.total / 20) * 100}%`,
                          background: realms[s.dimension].color,
                        }}
                      />
                    </div>
                    <p>{realms[s.dimension].description}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>
          <section className="report-card">
            <span className="eyebrow">POSSIBLE PATHS</span>
            <h2>从兴趣出发，继续探索</h2>
            <p className="small-note">
              以下为编辑性职业方向示例，不是官方职业匹配结果。真实职业往往结合多种兴趣，也需要结合技能、价值观与现实条件。
            </p>
            <div className="career-grid">
              {(top.length === 6 ? dimensions : top).map((d) => (
                <article key={d}>
                  <span style={{ color: realms[d].color }}>
                    {d} / {realms[d].name}
                  </span>
                  <h3>{realms[d].directions.join(" · ")}</h3>
                  <p>
                    {realms[d].description}{" "}
                    可以先访谈一位从业者，再尝试一项小活动。
                  </p>
                </article>
              ))}
            </div>
          </section>
        </>
      )}
      <section className="report-card">
        <div className="section-heading">
          <div>
            <span className="eyebrow">YOUR JOURNEY IN DATA</span>
            <h2>这段旅程留下的记录</h2>
          </div>
          <span className="small-note">过程数据仅作记录，不计兴趣分</span>
        </div>
        <div className="stats-grid">
          <div>
            <strong>
              {r.answered}
              <small> / 30</small>
            </strong>
            <span>已回答活动</span>
          </div>
          <div>
            <strong>
              {Math.round(totalMs / 60000)}
              <small> 分钟</small>
            </strong>
            <span>页面前台活跃时长</span>
          </div>
          <div>
            <strong>
              {
                Object.values(session.answers).filter(
                  (a) => a.activity === "experienced",
                ).length
              }
            </strong>
            <span>完成抽象体验</span>
          </div>
          <div>
            <strong>
              {Object.values(session.answers).reduce(
                (s, a) => s + a.changes,
                0,
              )}
            </strong>
            <span>答案修改次数</span>
          </div>
        </div>
        <p className="small-note">
          活跃时长不含隐藏页面与暂停；显示在前台的思考时间仍计入。不是专注力指标。
        </p>
        <div className="data-grid">
          <div>
            <h3>各类回答分布</h3>
            <div className="distribution-legend">
              {options.map((x, i) => (
                <span key={x}>
                  <i
                    style={{
                      background: [
                        "#d9c7ba",
                        "#d9d1c4",
                        "#e6e4d9",
                        "#a7bcb3",
                        "#547d75",
                      ][i],
                    }}
                  />
                  {x}
                </span>
              ))}
            </div>
            {r.scales.map((s) => (
              <div className="distribution-row" key={s.dimension}>
                <span>{s.dimension}</span>
                <div>
                  {s.distribution.map((count, i) => (
                    <span
                      key={i}
                      title={`${options[i]}：${count}题`}
                      style={{
                        width: `${(count / 5) * 100}%`,
                        background: [
                          "#d9c7ba",
                          "#d9d1c4",
                          "#e6e4d9",
                          "#a7bcb3",
                          "#547d75",
                        ][i],
                      }}
                    >
                      {count || ""}
                    </span>
                  ))}
                </div>
                <small>{s.count}/5</small>
              </div>
            ))}
          </div>
          <div>
            <h3>各类活跃时长</h3>
            {r.scales.map((s) => (
              <div className="time-row" key={s.dimension}>
                <span>{s.dimension}</span>
                <i
                  style={{
                    width: `${(s.activeMs / Math.max(...r.scales.map((x) => x.activeMs), 1)) * 70}%`,
                    background: realms[s.dimension].color,
                  }}
                />
                <small>{Math.round(s.activeMs / 1000)} 秒</small>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="report-card">
        <span className="eyebrow">WHAT YOU ENJOYED</span>
        <h2>你喜欢的具体活动</h2>
        <div className="favorite-list">
          {favorite.length ? (
            favorite.map((q) => (
              <span key={q.id}>
                <i style={{ background: realms[q.dimension].color }} />
                {q.zh}
              </span>
            ))
          ) : (
            <p>目前没有选择“喜欢”或“非常喜欢”的活动。这也是有效的回答。</p>
          )}
        </div>
      </section>
      <section className="report-card">
        <details>
          <summary>
            查看全部题目与回答 <ChevronDown size={17} />
          </summary>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>题号</th>
                  <th>活动</th>
                  <th>维度</th>
                  <th>回答 / 得分</th>
                  <th>体验</th>
                  <th>调整</th>
                </tr>
              </thead>
              <tbody>
                {questions.map((q, i) => {
                  const a = session.answers[q.id];
                  return (
                    <tr key={q.id}>
                      <td>{q.id}</td>
                      <td>
                        {q.zh}
                        <small>{q.en}</small>
                      </td>
                      <td>{q.dimension}</td>
                      <td>
                        {a ? `${options[a.value]} / ${a.value}` : "未作答"}
                      </td>
                      <td>
                        {a?.activity === "experienced" ? "已体验" : "直接阅读"}
                      </td>
                      <td>
                        <button
                          className="text-button"
                          onClick={() => onEdit(i)}
                        >
                          修改
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </details>
      </section>
      <section className="report-card">
        <span className="eyebrow">INTERACTION RECORDS</span>
        <h2>节点交互记录</h2>
        <p className="small-note">
          记录你在活动中的选择与观察，不用于兴趣计分。
        </p>
        {questions.filter((q) => session.answers[q.id]?.trace?.length)
          .length === 0 ? (
          <p>本次尚未留下活动交互记录，直接作答的答案仍然有效。</p>
        ) : (
          questions
            .filter((q) => session.answers[q.id]?.trace?.length)
            .map((q) => (
              <details className="trace-entry" key={q.id}>
                <summary>
                  {q.id}. {q.zh}
                </summary>
                <ol>
                  {session.answers[q.id].trace!.map((text, i) => (
                    <li key={i}>{text}</li>
                  ))}
                </ol>
              </details>
            ))
        )}
      </section>
      <section className="report-source">
        <p>
          呈现方式：六区自由选择，同类5题聚合，与原工具建议交错题序不同。中文翻译、节点活动与呈现方式均为待验证改编。
        </p>
        <p>
          工具版本：{instrument.id} · 本次开始：
          {new Date(session.startedAt).toLocaleString("zh-CN")}
        </p>
        <a href={instrument.source} target="_blank" rel="noreferrer">
          原始题目与计分依据
        </a>
        <SourceNotice />
      </section>
      <button className="secondary reset" onClick={onReset}>
        <RotateCcw size={15} />
        开始一段新旅程
      </button>
    </main>
  );
}
function Radar({ values }: { values: number[] }) {
  const point = (i: number, r: number) => [
    150 + Math.sin((i * Math.PI) / 3) * r,
    150 - Math.cos((i * Math.PI) / 3) * r,
  ];
  const polygon = (rs: number[]) =>
    rs.map((r, i) => point(i, r).join(",")).join(" ");
  return (
    <svg
      className="radar"
      viewBox="0 0 300 300"
      role="img"
      aria-label={`六维兴趣雷达图：${dimensions.map((d, i) => `${d} ${values[i]}分`).join("，")}`}
    >
      <g fill="none" stroke="#354332">
        {[25, 50, 75, 100].map((r) => (
          <polygon key={r} points={polygon(Array(6).fill(r))} />
        ))}
        {dimensions.map((d, i) => {
          const p = point(i, 100);
          return <path key={d} d={`M150 150L${p.join(" ")}`} />;
        })}
      </g>
      <polygon
        points={polygon(values.map((v) => (v / 20) * 100))}
        fill="#fff200"
        fillOpacity=".28"
        stroke="#c6c250"
        strokeWidth="2"
      />
      {dimensions.map((d, i) => {
        const [x, y] = point(i, 123);
        const p = point(i, (values[i] / 20) * 100);
        return (
          <g key={d}>
            <circle cx={p[0]} cy={p[1]} r="3" fill={realms[d].color} />
            <text
              x={x}
              y={y + 5}
              textAnchor="middle"
              fill={realms[d].color}
              fontSize="14"
            >
              {d} · {values[i]}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
