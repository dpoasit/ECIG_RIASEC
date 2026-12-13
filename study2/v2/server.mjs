import http from "node:http";
import { DatabaseSync } from "node:sqlite";
import { randomUUID, createHash } from "node:crypto";
import { mkdirSync, readFileSync, existsSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  cfg,
  rules,
  read,
  check,
  fresh,
  change,
  view,
  tick,
  log,
  tools,
  diagrams,
} from "./engine.mjs";
import { exportAll } from "./export.mjs";
const root = fileURLToPath(new URL(".", import.meta.url)),
  port = Number(process.env.S2_PORT || 4313),
  dir =
    root +
    "private/" +
    (process.env.S2_TEST === "1" ? "test-" + randomUUID() : "demo");
mkdirSync(dir, { recursive: true });
const db = new DatabaseSync(dir + "/SYNTHETIC.sqlite");
db.exec(
  "PRAGMA journal_mode=WAL;CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,data TEXT);CREATE TABLE IF NOT EXISTS slots(k INTEGER PRIMARY KEY,arm TEXT,person TEXT UNIQUE);CREATE TABLE IF NOT EXISTS audit(id TEXT,seq INTEGER,data TEXT,PRIMARY KEY(id,seq))",
);
const build = createHash("sha256")
  .update(
    [
      "server.mjs",
      "engine.mjs",
      "index.html",
      "export.mjs",
      "config.json",
      "settings.json",
      "docs.json",
      "forms.js",
      "play.js",
      "style.css",
    ]
      .map(read)
      .join(""),
  )
  .digest("hex")
  .slice(0, 16);
const file = dir + "/keys.json";
if (!existsSync(file))
  writeFileSync(
    file,
    JSON.stringify(
      { host: randomUUID(), keeper: randomUUID(), coordinator: randomUUID() },
      null,
      2,
    ),
  );
const keys = JSON.parse(readFileSync(file));
const all = () =>
  db
    .prepare("select data from sessions")
    .all()
    .map((r) => JSON.parse(r.data));
function save(s) {
  db.prepare("insert or replace into sessions values(?,?)").run(
    s.token,
    JSON.stringify(s),
  );
  let insert = db.prepare("insert or ignore into audit values(?,?,?)");
  for (let e of s.logs) insert.run(s.id, e.seq, JSON.stringify(e));
}
const docs = JSON.parse(read("docs.json")),
  fields = [
    "研究单位",
    "负责人及联系方式",
    "独立申诉渠道",
    "审查机构、裁定及日期",
    "批准材料版本",
    "支持渠道",
    "补偿与退出规则",
    "获准访问者",
    "保存位置及期限",
    "第三方处理与共享",
    "撤回截止日期",
    "撤回渠道",
    "复联截止日",
    "复联渠道",
    "撤回渠道与截止规则",
    "补偿办法",
    "项目咨询",
    "独立投诉或伦理咨询",
    "进一步支持",
    "说明人代号",
    "说明版本",
  ];
const materialFile = dir + "/materials.json";
let materials = existsSync(materialFile)
  ? JSON.parse(readFileSync(materialFile))
  : fields.map((_, i) =>
      i === 19 ? "演练员 01" : i === 20 ? "v0.5 待审稿" : "演练暂未设置",
    );
const server = http.createServer(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Frame-Options", "DENY");
  try {
    check(
      req.headers.host === "127.0.0.1:" + port &&
        (!req.headers.origin ||
          req.headers.origin === "http://" + req.headers.host),
    );
    let path = req.url;
    if (["/forms.js", "/play.js", "/style.css"].includes(path)) {
      res.setHeader(
        "Content-Type",
        path.endsWith("css") ? "text/css" : "text/javascript;charset=utf-8",
      );
      return res.end(read(path.slice(1)));
    }
    if (
      [
        "/",
        "/host",
        "/keeper",
        "/coordinator",
        "/world.svg",
        "/robot.svg",
      ].includes(path)
    ) {
      let svg = path.endsWith(".svg");
      res.setHeader(
        "Content-Type",
        svg ? "image/svg+xml" : "text/html;charset=utf-8",
      );
      return res.end(read(svg ? "../../public" + path : "index.html"));
    }
    res.setHeader("Content-Type", "application/json;charset=utf-8");
    const send = (x) => res.end(JSON.stringify(x));
    check(
      req.method === "POST" &&
        req.headers["content-type"] === "application/json",
    );
    let body = "";
    req.setEncoding("utf8");
    for await (let chunk of req) {
      body += chunk;
      check(body.length < 150000);
    }
    let p = JSON.parse(body),
      token = req.headers.authorization || "",
      role = Object.keys(keys).find((k) => keys[k] === token);
    if (path === "/config")
      return send({
        task: cfg.task,
        times: cfg.timing_demo_only_seconds,
        docs,
        tools,
        diagrams,
      });
    if (path === "/materials") {
      check(role === "host");
      if (p.values) {
        check(
          Array.isArray(p.values) &&
            p.values.length === fields.length &&
            p.values.every(
              (x) => typeof x === "string" && x.trim() && x.length < 500,
            ),
        );
        writeFileSync(materialFile, JSON.stringify(p.values));
        materials = p.values;
      }
      return send({ fields, materials });
    }
    if (path === "/new") {
      let s = fresh();
      s.build = build;
      s.materials = materials;
      save(s);
      return send({ ...view(s), token: s.token });
    }
    if (
      path === "/export" ||
      path === "/blind" ||
      path === "/backup" ||
      path === "/texts"
    ) {
      check(role === "keeper");
      if (path === "/texts")
        return send(
          all()
            .filter((s) => s.text && !s.missing)
            .map((s) => ({ id: s.textId, text: s.text })),
        );
      if (path === "/backup") {
        let out = dir + "/backup-" + Date.now() + ".sqlite";
        db.prepare("VACUUM INTO ?").run(out);
        return send({ out });
      }
      return send(exportAll(dir, all(), p, path === "/blind", build));
    }
    if (path === "/halt") {
      check(role === "coordinator" && typeof p.halt === "boolean");
      db.exec("CREATE TABLE IF NOT EXISTS gate(halt INTEGER)");
      db.prepare("INSERT INTO gate VALUES(?)").run(Number(p.halt));
      return send({ halt: p.halt });
    }
    if (path === "/progress") {
      check(role === "host" || role === "coordinator");
      return send(
        all().map((s) => ({
          id: s.id,
          stage: s.stage,
          paused: !!s.paused,
          deadline: s.deadline,
          allocated: !!s.arm,
          reason: s.reason,
        })),
      );
    }
    db.exec("BEGIN IMMEDIATE");
    try {
      let s;
      if (path === "/control") {
        check(role === "host");
        s = all().find((x) => x.id === p.id);
        check(s && s.stage !== "ended");
        tick(s);
        if (p.op === "pause" && !s.paused) s.paused = Date.now();
        else if (p.op === "resume" && s.paused) {
          let dt = Date.now() - s.paused;
          if (s.deadline) {
            s.deadline += dt;
            s[s.stage + "Pause"] = (s[s.stage + "Pause"] || 0) + dt;
          }
          s.paused = null;
        } else if (p.op === "stop") {
          s.paused = null;
          change(s, { action: "exit", rev: s.rev }, db);
          s.reason = "主持人停止";
        } else check(["help", "fault"].includes(p.op));
        log(s, p.op, "none", "", String(p.note || ""));
        if (!["help", "fault"].includes(p.op)) s.rev++;
      } else {
        check(["/in", "/state"].includes(path));
        let row = db
          .prepare("select data from sessions where token=?")
          .get(token);
        check(row);
        s = JSON.parse(row.data);
        check(s.build === build);
        let old = s.rev;
        tick(s);
        if (path === "/in" && old === s.rev) {
          if (p.action === "allocate" && !s.arm) {
            db.exec("CREATE TABLE IF NOT EXISTS gate(halt INTEGER)");
            check(
              !db
                .prepare("SELECT halt FROM gate ORDER BY rowid DESC LIMIT 1")
                .get()?.halt,
            );
          }
          change(s, p, db);
        }
      }
      save(s);
      db.exec("COMMIT");
      send(path === "/control" ? { ok: true } : view(s));
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  } catch (e) {
    res.statusCode = 400;
    res.end(
      JSON.stringify({ error: "操作未生效，请检查权限、时限和当前步骤" }),
    );
  }
});
setInterval(() => {
  for (let s of all()) {
    let r = s.rev;
    tick(s);
    if (r !== s.rev) save(s);
  }
}, 1000).unref();
server.listen(port, "127.0.0.1", () =>
  console.log(JSON.stringify({ port, dir, build })),
);
