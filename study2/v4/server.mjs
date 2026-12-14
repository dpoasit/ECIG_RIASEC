import http from "node:http";
import { DatabaseSync } from "node:sqlite";
import { randomUUID, createHash } from "node:crypto";
import { mkdirSync, readFileSync, existsSync, writeFileSync, renameSync, readdirSync, lstatSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import {
  cfg,
  roster,
  labs,
  release,
  paperMode,
  docs,
  times,
  digest,
  rules,
  read,
  check,
  fresh,
  change,
  view,
  tick,
  log,
} from "./engine.mjs";
import { exportAll, schemaHash } from "./export.mjs";
const port = Number(process.env.S2_PORT || (release ? 4325 : 4324));
if (!release && port === 4325) throw Error("4325 仅供已核准的独立正式环境使用");
const test = process.env.S2_TEST === "1";
// The test harness can allocate many participants concurrently in a fresh database.
// The normal kiosk always permits at most one unfinished participant.
const single = !test || process.env.S2_SINGLE === "1";
// Serve the exact files that were fingerprinted, even if edits occur mid-session.
const assets = new Map([
  ["/", read("index.html")],
  ["/forms.js", read("forms.js")],
  ["/play.js", read("play.js")],
  ["/scene.js", read("scene.js")],
  ["/stations.js", read("stations.js")],
  ...["social","craft","tech"].flatMap(name=>["js","css"].map(ext=>["/"+name+"."+ext,read(name+"."+ext)])),
  ["/style.css", read("style.css")],
  ["/stations.css", read("stations.css")],
  ["/ark.css", read("ark.css")],
  ["/world.svg", read("../../public/world.svg")],
  ["/robot.svg", read("../../public/robot.svg")],
]);
const program = createHash("sha256")
  .update(
    [
      "server.mjs",
      "engine.mjs",
      "export.mjs",
      "config.json",
      "roster.json",
      "social.json","tech.json","craft.json",
      "settings.json",
      "docs.json",
    ]
      .map(read)
      .concat(schemaHash, ...assets.values())
      .join("\0"),
  )
  .digest("hex");
if (process.argv.includes("--fingerprint")) {
  console.log(program);
  process.exit(0);
}
if (release && release.program !== program)
  throw Error("正式版未启动，当前程序与冻结时的 SHA-256 不一致。请切回已核程序。");
const build = release ? digest(program + "\0" + release.hash) : program;
const dir = release ? join(release.folder, "data") : join(
  process.env.LOCALAPPDATA || join(homedir(), ".local", "share"),
  "HCII1103", "Study2", cfg.source_status,
  test ? "test-v4-" + randomUUID() : "demo-v4",
);
const file = join(dir, "keys.json");
const dbFile = join(dir, cfg.source_status + (release ? "-S2" : "-" + build) + ".sqlite");
const pin = release && join(release.folder,"deployment-lock.json");
const newRelease = release && !existsSync(pin);
if (release) {
  if (existsSync(dir) && !lstatSync(dir).isDirectory())
    throw Error("请使用本机独立数据目录，不能使用目录链接。");
  if (newRelease) {
    if (existsSync(dir) && readdirSync(dir).length)
      throw Error("现有数据缺少冻结记录，已停止启动。请由保管人核对备份。");
  } else {
    if (!lstatSync(pin).isFile() || JSON.parse(readFileSync(pin,"utf8")).build !== build)
      throw Error("已冻结场次的程序或材料发生变化。请恢复冻结版本，不能另开分配。");
    if (![file, dbFile].every(p => existsSync(p) && lstatSync(p).isFile() && lstatSync(p).size > 0))
      throw Error("已冻结场次的库或密钥丢失，请由保管人恢复备份。");
  }
}
if (process.argv.includes("--check-release")) {
  if (!release) throw Error("缺少独立核准目录 S2_RELEASE");
  console.log(JSON.stringify({validated:true,program,build,source:cfg.source_status}));
  process.exit(0);
}
if (newRelease) {
  // Create once and fail closed on interrupted initialisation. Never switch an
  // established release to a new build-indexed DB or refill withdrawn slots.
  writeFileSync(pin, JSON.stringify({program, build, release:release.hash}), {flag:"wx",mode:0o600});
}
mkdirSync(dir, { recursive: true, mode: 0o700 });
const db = new DatabaseSync(dbFile);
if (release && !newRelease) {
  const stamp = db.prepare("SELECT build FROM deployment").get();
  if (stamp?.build !== build || db.prepare("PRAGMA quick_check").get().quick_check !== "ok")
    throw Error("正式库与冻结记录不一致，已停止启动。");
}
db.exec(`
  PRAGMA journal_mode=WAL;
  PRAGMA synchronous=FULL;
  PRAGMA busy_timeout=3000;
  CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,data TEXT);
  CREATE TABLE IF NOT EXISTS slots(k INTEGER PRIMARY KEY,arm TEXT,person TEXT UNIQUE);
  CREATE TABLE IF NOT EXISTS audit(id TEXT,seq INTEGER,data TEXT,PRIMARY KEY(id,seq));
  CREATE TABLE IF NOT EXISTS gate(halt INTEGER,changed TEXT);
`);
if (newRelease) {
  db.exec("CREATE TABLE deployment(build TEXT PRIMARY KEY)");
  db.prepare("INSERT INTO deployment VALUES(?)").run(build);
}
if (!existsSync(file))
  writeFileSync(
    file,
    JSON.stringify(
      { host: randomUUID(), keeper: randomUUID(), coordinator: randomUUID() },
      null,
      2,
    ),
    { flag: "wx", mode: 0o600 },
  );
const keys = JSON.parse(readFileSync(file));
check(["host", "keeper", "coordinator"].every((key) =>
  typeof keys[key] === "string" && keys[key].length >= 32,
));
check(new Set(Object.values(keys)).size === 3);
const all = () =>
  db
    .prepare("select data from sessions")
    .all()
    .map((r) => JSON.parse(r.data));
const active = () => db
  .prepare("SELECT data FROM sessions WHERE json_extract(data, '$.stage') != 'ended'")
  .all()
  .map((r) => JSON.parse(r.data));
const allocated = () =>
  db.prepare("SELECT COUNT(*) AS n FROM slots WHERE person IS NOT NULL").get().n;
function availability() {
  if (db.prepare("SELECT halt FROM gate ORDER BY rowid DESC LIMIT 1").get()?.halt)
    return "新分配已暂停，请联系协调员。";
  if (rules.stop && Date.now() >= Date.parse(rules.stop))
    return "已到分配截止时间。";
  if (allocated() >= rules.cap) return "已达到本版本的分配上限。";
  return "";
}
function status() {
  const busy = single && active().length > 0;
  const reason = busy ? "本机有未结束的场次，请联系主持人。" : availability();
  return { source: cfg.source_status, version: 4, build, single, active: busy, available: !reason, reason };
}
function save(s, previous = 0) {
  db.prepare("insert or replace into sessions values(?,?)").run(
    s.token,
    JSON.stringify(s),
  );
  const insert = db.prepare("insert into audit values(?,?,?)");
  for (const e of s.logs.slice(previous)) insert.run(s.id, e.seq, JSON.stringify(e));
}
function expire() {
  db.exec("BEGIN IMMEDIATE");
  try {
    for (const s of active()) {
      const previous = s.logs.length;
      tick(s);
      if (s.logs.length > previous) save(s, previous);
    }
    db.exec("COMMIT");
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}
const fields = [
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
let materials = release ? release.materials : existsSync(materialFile)
  ? JSON.parse(readFileSync(materialFile))
  : fields.map((_, i) =>
      i === 19 ? "演练员 01" : i === 20 ? "v0.5 待审稿" : "演练暂未设置",
    );
const server = http.createServer(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Content-Security-Policy",
    "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'");
  try {
    check(
      req.headers.host === "127.0.0.1:" + port &&
        (!req.headers.origin ||
          req.headers.origin === "http://" + req.headers.host),
    );
    let path = req.url;
    if (assets.has(path) && /\.(js|css)$/.test(path)) {
      res.setHeader(
        "Content-Type",
        path.endsWith("css") ? "text/css" : "text/javascript;charset=utf-8",
      );
      return res.end(assets.get(path));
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
      return res.end(assets.get(svg ? path : "/"));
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
    if (path === "/auth") {
      check(["host", "keeper", "coordinator"].includes(role) && role === p.role);
      return send({ ok: true });
    }
    if (path === "/status") return send(status());
    if (path === "/config")
      return send({
        source: cfg.source_status,
        build,
        delivery: paperMode ? "PAPER" : "SCREEN",
        tasks: cfg.tasks, relay: cfg.relay, roster,
        labs,
        times,
        protocol: rules.protocol,
        instrument: cfg.interest_measure.instrument_version,
        docs,
      });
    if (path === "/materials") {
      check(role === "host" && !release);
      if (p.values) {
        check(
          Array.isArray(p.values) &&
            p.values.length === fields.length &&
            p.values.every(
              (x) => typeof x === "string" && x.trim() && x.length < 500,
            ),
        );
        const temp = materialFile + "." + randomUUID() + ".tmp";
        writeFileSync(temp, JSON.stringify(p.values), { mode: 0o600 });
        renameSync(temp, materialFile);
        materials = p.values;
      }
      return send({ fields, materials });
    }
    if (
      path === "/export" ||
      path === "/blind" ||
      path === "/backup" ||
      path === "/texts"
    ) {
      check(role === "keeper");
      expire();
      if (path === "/texts")
        return send(
          all()
            .filter((s) => s.text && !s.missing)
            .map((s) => ({ id: s.textId, text: s.text })),
        );
      if (path === "/backup") {
        let out = dir + "/" + cfg.source_status + "-backup-" + Date.now() + ".sqlite";
        db.prepare("VACUUM INTO ?").run(out);
        return send({ out });
      }
      return send(exportAll(dir, all(), p, path === "/blind", build));
    }
    if (path === "/halt") {
      check(role === "coordinator" && typeof p.halt === "boolean");
      db.prepare("INSERT INTO gate VALUES(?,?)").run(Number(p.halt), new Date().toISOString());
      return send({ halt: p.halt });
    }
    if (path === "/overview") {
      check(role === "host" || role === "coordinator");
      expire();
      const list = all();
      return send({
        source: cfg.source_status,
        build,
        cap: rules.cap,
        allocated: allocated(),
        completed: list.filter((x) => x.done).length,
        locked: list.filter((x) => x.locked && !x.missing).length,
        active: list.filter((x) => x.stage !== "ended").length,
        reason: availability(),
      });
    }
    if (path === "/progress") {
      check(role === "host" || role === "coordinator");
      expire();
      return send(
        all().map((s) => ({
          id: s.id,
          stage: s.stage,
          eventIndex: s.stage === "task" ? s.eventIndex : undefined,
          paused: !!s.paused,
          deadline: s.deadline,
          allocated: !!s.arm,
          done: !!s.done,
          locked: !!s.locked,
          missing: !!s.missing,
          reason: s.reason,
        })),
      );
    }
    db.exec("BEGIN IMMEDIATE");
    try {
      let s, previous = 0, modified = true;
      if (path === "/new") {
        if (release) check(p.build === build);
        if (single) {
          const { reason } = status();
          if (reason) {
            db.exec("ROLLBACK");
            res.statusCode = 409;
            return send({ error: reason });
          }
        }
        s = fresh();
        s.build = build;
        if (!release && !paperMode) s.materials = materials;
      } else if (path === "/recover") {
        check(role === "host" && single);
        const running = active();
        check(running.length === 1);
        s = running[0];
        check(s.build === build && (p.id === undefined || p.id === s.id));
        previous = s.logs.length;
        tick(s);
        db.prepare("DELETE FROM sessions WHERE token=?").run(s.token);
        s.token = randomUUID();
        log(s, "recover", "none", "", "主持人恢复本机未结束的场次");
        s.rev++;
      } else if (path === "/control") {
        check(role === "host");
        s = active().find((x) => x.id === p.id);
        check(s && s.build === build && typeof p.note === "string" && p.note.trim() && p.note.length <= 1000);
        previous = s.logs.length;
        tick(s);
        if (p.op === "pause" && !s.paused) s.paused = Date.now();
        else if ((p.op === "resume" || p.op === "stop") && s.paused) {
          let dt = Date.now() - s.paused;
          if (s.deadline) {
            s.deadline += dt;
            s[s.stage + "Pause"] = (s[s.stage + "Pause"] || 0) + dt;
          }
          s.paused = null;
        } else check(["help", "fault", "stop"].includes(p.op));
        if (p.op === "stop") {
          change(s, { action: "exit", rev: s.rev }, db);
          s.reason = "主持人停止";
        }
        log(s, p.op, "none", "", s.agree && s.eligible ? p.note : "");
        if (["pause", "resume"].includes(p.op)) s.rev++;
      } else {
        check(["/in", "/state"].includes(path));
        let row = db
          .prepare("select data from sessions where token=?")
          .get(token);
        check(row);
        s = JSON.parse(row.data);
        check(s.build === build);
        const old = s.rev;
        previous = s.logs.length;
        tick(s);
        // A withdrawal remains a withdrawal even if the countdown expired
        // between the click and arrival at the server.
        if (path === "/in" && p.action === "exit" && s.stage !== "ended") {
          change(s, { action: "exit", rev: s.rev }, db);
        } else if (path === "/in" && old === s.rev) {
          if (p.action === "allocate" && !s.arm) {
            const reason = availability();
            if (reason) {
              db.exec("ROLLBACK");
              res.statusCode = 409;
              return send({ error: reason });
            }
          }
          change(s, p, db);
        }
        modified = old !== s.rev;
      }
      if (modified) save(s, previous);
      db.exec("COMMIT");
      if (path === "/control") return send({ ok: true });
      if (path === "/new" || path === "/recover") return send({ ...view(s), token: s.token });
      send(view(s));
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
  try {
    expire();
  } catch {
    console.error("数据库写入失败，正在等待重试。请保留当前页面并检查本机存储。");
  }
}, 1000).unref();
server.listen(port, "127.0.0.1", () =>
  console.log(JSON.stringify({ port, dir, build })),
);
