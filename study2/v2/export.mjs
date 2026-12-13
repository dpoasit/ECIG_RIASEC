import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createHash, randomUUID } from "node:crypto";
import { cfg, rules, shuffle, check, iso } from "./engine.mjs";
const headers = fileURLToPath(new URL("headers", import.meta.url)),
  src = "SYNTHETIC";
const cell = (v) => {
  let t = String(v ?? "");
  return (
    '"' + (/^\s*[=+@-]/.test(t) ? "'" : "") + t.replaceAll('"', '""') + '"'
  );
};
export function exportAll(dir, list, p, blind, build) {
  const out =
      dir + "/" + src + "-" + (blind ? "blind" : "full") + "-" + Date.now(),
    files = [];
  const put = (name, body, rows) => {
    mkdirSync(out + "/" + name.slice(0, name.lastIndexOf("/")), {
      recursive: true,
    });
    writeFileSync(out + "/" + name, body);
    files.push({
      name,
      rows,
      sha256: createHash("sha256").update(body).digest("hex"),
    });
  };
  const csv = (name, h, rows) => {
    check(rows.every((r) => r.length === h.split(",").length - 1));
    put(
      name,
      "\uFEFF" +
        h +
        "\r\n" +
        rows.map((r) => [src, ...r].map(cell).join(",") + "\r\n").join(""),
      rows.length,
    );
  };
  if (blind) {
    check(
      p.review === true &&
        Array.isArray(p.rows) &&
        p.rows.length &&
        new Set(p.rows.map((r) => r.id)).size === p.rows.length,
    );
    let rows = p.rows.map((r) => {
      check(list.some((s) => s.textId === r.id && !s.missing) && r.text.trim());
      return [r.id, r.text];
    });
    for (let code of ["甲", "乙"])
      csv(code + "/盲评.csv", "来源,文本号,正文", shuffle([...rows]));
    put(
      "保管人/复核.json",
      JSON.stringify({ time: iso(Date.now()), review: true, files }, null, 2),
      1,
    );
    return { out };
  }
  const tables = {},
    add = (k, ...r) => (tables[k] ??= []).push(r),
    stats = {};
  for (let s of list) {
    let { id, person, arm, baseline, logs } = s,
      sec = (k) =>
        s[k + "End"]
          ? Math.max(
              0,
              (s[k + "End"] - s[k + "Start"] - (s[k + "Pause"] || 0)) / 1000,
            )
          : "",
      v = cfg.interest_measure.instrument_version;
    if (baseline) {
      baseline.forEach((x, i) =>
        add(
          "量表反应",
          person,
          v,
          i + 1,
          x === "skip" ? "" : x,
          x === "skip" ? "拒答" : "",
          s.baseTime,
        ),
      );
      if (!baseline.includes("skip"))
        add("六维计分", person, v, ...Array(6).fill(""), rules.score);
    }
    add(
      "同意记录",
      person,
      s.consentTime,
      rules.consent,
      s.eligible,
      s.prior,
      s.agree,
      s.quote,
      s.contact,
      s.credential,
      s.materials?.[19],
      s.materials?.[20],
    );
    if (s.reason || s.missing)
      add(
        "缺失与异常",
        randomUUID(),
        id,
        logs.at(-1)?.time,
        s.exitStage || s.stage,
        "流程",
        s.reason || s.missing,
        "留存",
        "待复核",
        rules.protocol,
        "",
        "",
      );
    if (!arm) continue;
    add(
      "分配导出",
      person,
      "S2",
      s.slot,
      Math.ceil(s.slot / 4),
      arm,
      s.allocated,
      rules.protocol,
    );
    add(
      "正式场次",
      person,
      id,
      "S2",
      rules.protocol,
      s.build,
      cfg.config_version,
      s.actual,
      s.done ? "完成" : s.reason || s.stage,
      "通过",
      "同意",
      "完成",
      sec("task"),
      sec("review"),
      sec("reflection"),
      s.done ? "已读" : "未完成",
      logs.at(-1)?.time,
      s.reason || s.missing,
    );
    add(
      "完成核对",
      id,
      "S2",
      "通过",
      "已分配",
      s.taskStatus,
      s.reviewEnd ? "完成" : "未完成",
      s.locked ? s.missing || "锁定" : "未锁定",
      s.cards.length ? s.index : "无卡",
      s.experience ? "完成" : "未完成",
      s.done ? "完成" : "未完成",
      "不适用",
      "",
      "",
      "",
    );
    for (let e of logs) {
      add(
        "交互日志",
        id,
        e.seq,
        e.t_ms,
        "S2",
        "demo",
        cfg.study_id,
        arm,
        s.build,
        cfg.config_version,
        cfg.task.event_id,
        e.activity_id,
        e.event_type,
        s.cards.find((c) => c.seq.includes(e.seq))?.id,
        e.budget_before,
        e.budget_after,
        e.outcome_id,
        e.seq,
        e.executor,
        e.activity_id === s.chosen ? s.attempt : "",
        Number(e.result_displayed),
      );
      if (["fault", "help", "pause", "resume", "stop"].includes(e.event_type))
        add(
          "现场观察",
          id,
          e.time,
          e.seq,
          "S2",
          e.stage,
          e.event_type,
          e.detail,
          "",
          "",
          "",
          "",
        );
    }
    if (s.locked) {
      add(
        "反思索引",
        person,
        id,
        s.textId,
        rules.prompt,
        s.missing ? "缺失" : "已锁定",
        s.missing ? "" : s.textId,
        [...s.text].length,
        s.locked,
        s.missing,
      );
      if (!s.missing) add("原文工作表", s.textId, s.text);
    }
    s.cards.forEach((c, i) => {
      add(
        "经历判断",
        id,
        c.id,
        i + 1,
        c.seq[0],
        c.seq.at(-1),
        c.actor,
        "card-1",
        c.seq.join("|"),
        c.jShown,
        c.judged,
        c.value || (c.jShown ? "未作答" : "未展示"),
        c.reason ? c.id : "",
      );
      add("卡片与理由", id, c.id, c.text, c.reason);
    });
    if (s.experience) add("体验评价", id, ...s.experience);
    if (
      !rules.snapshot ||
      Date.parse(s.allocated) <= Date.parse(rules.snapshot)
    ) {
      let a = (stats[arm] ??= { 分配: 0, 启动: 0, 完成: 0, 缺失: 0, 锁分: 0 });
      a.分配++;
      const cutoff = rules.snapshot ? Date.parse(rules.snapshot) : Infinity;
      if (s.tutorialStart <= cutoff) a.启动++;
      if (s.done && Date.parse(s.endTime) <= cutoff) a.完成++;
      if (s.missing || !s.locked || Date.parse(s.locked) > cutoff) a.缺失++;
    }
  }
  for (let folder of readdirSync(headers, { withFileTypes: true }).filter((d) =>
    d.isDirectory(),
  ))
    for (let file of readdirSync(headers + "/" + folder.name).filter((f) =>
      f.endsWith(".csv"),
    )) {
      let name = folder.name + "/" + file,
        h = readFileSync(headers + "/" + name, "utf8")
          .replace(/^\uFEFF/, "")
          .trim();
      csv(name, h, tables[file.slice(0, -4)] || []);
    }
  csv(
    "受限/同意记录.csv",
    "来源,人码,时间,版本,资格,既往接触,主同意,引用,复联,演练凭据,说明人,说明版本",
    tables.同意记录 || [],
  );
  csv(
    "受限/卡片与理由.csv",
    "来源,会话码,经历码,正文,理由",
    tables.卡片与理由 || [],
  );
  put(
    "受限/日志.json",
    JSON.stringify(list.map((s) => ({ id: s.id, logs: s.logs }))),
    list.length,
  );
  const manifest = {
    source: src,
    stage: "S2",
    time: iso(Date.now()),
    operator: "keeper",
    range: "all synthetic sessions",
    build,
    config: cfg.config_version,
    rules,
    stats,
    files,
  };
  writeFileSync(out + "/manifest.json", JSON.stringify(manifest, null, 2));
  return { out, stats };
}
