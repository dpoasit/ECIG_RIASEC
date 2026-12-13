import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import {
  readFileSync as read,
  writeFileSync as write,
  mkdirSync,
  cpSync,
  readdirSync,
} from "node:fs";
import { DatabaseSync } from "node:sqlite";
import assert from "node:assert/strict";
import { cfg, tools, rules, change, fresh, tick } from "./engine.mjs";
import { once } from "node:events";
const require = createRequire(import.meta.url);
let pw;
try {
  pw = require("playwright");
} catch {
  throw Error("请先在仓库根目录运行 npm ci，或设置 NODE_PATH 指向已有依赖。");
}
const port = 14313,
  base = "http://127.0.0.1:" + port,
  proc = spawn(process.execPath, ["study2/v2/server.mjs"], {
    env: { ...process.env, S2_TEST: "1", S2_PORT: String(port) },
    stdio: ["ignore", "pipe", "inherit"],
  });
let browser;
try {
  const { dir, build } = JSON.parse(
      (await once(proc.stdout, "data"))[0].toString(),
    ),
    keys = JSON.parse(read(dir + "/keys.json")),
    out = "study2/v2/evidence";
  mkdirSync(out, { recursive: true });
  const api = async (path, p = {}, token = "", bad = false) => {
    let r = await fetch(base + "/" + path, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: token },
      body: JSON.stringify(p),
    });
    assert.equal(r.ok, !bad, path + " " + p.action);
    return r.json();
  };
  async function participant() {
    let s = await api("new"),
      token = s.token;
    return {
      get s() {
        return s;
      },
      token,
      async act(action, p = {}, bad = false) {
        let v = await api(
          "in",
          {
            action,
            rev: s.rev,
            credential: s.id.slice(0, 8),
            contact: false,
            quote: false,
            ...p,
          },
          token,
          bad,
        );
        if (!bad) s = v;
        return s;
      },
    };
  }
  const yes = { eligible: "yes", prior: "no", agree: true },
    values = Array.from({ length: 30 }, (_, i) => String((i % 5) + 1));
  let a = await participant();
  await a.act("allocate", {}, true);
  await a.act("consent", { ...yes, agree: false });
  assert.equal(a.s.stage, "ended");
  a = await participant();
  await a.act("consent", yes);
  await a.act("baseline", { values: values.map(() => "skip") });
  assert.equal(a.s.stage, "ended");
  browser = await pw.chromium.launch({ channel: "chrome", headless: true });
  let counts = { GAME: 0, SCENARIO: 0 },
    results = [],
    sample = '=虚构，"比较"\n第二行,中文';
  for (let i = 0; i < 4; i++) {
    let page = await browser.newPage({
      viewport: { width: 1280, height: 960 },
    });
    page.setDefaultTimeout(7000);
    page.on("pageerror", (e) => console.error(e.message));
    let click = (t) =>
        page.getByRole("button", { name: t, exact: true }).click(),
      sel = (id, v) => page.selectOption("#" + id, v),
      wait = () => page.evaluate(() => queue),
      shot = async (t) => {
        await wait();
        await page.evaluate(()=>window.scrollTo(0,0));
        await page.screenshot({
          path: out + "/" + arm + "-" + t + ".png",
          fullPage: true,
        });
      };
    await page.goto(base);
    const radio = (k, n) =>
      page
        .locator('input[name="' + k + '"]')
        .nth(n)
        .check();
    for (let k of ["qual", "prior", "agree", "contact", "quote"])
      await radio(k, ["qual", "agree"].includes(k) ? 0 : 1);
    await page.check("#sign");
    await click("确认并继续");
    for (let j = 0; j < 30; j++) {
      if (j === 15) {
        await click("下一页");
        await page.waitForSelector("input[name=v15]");
      }
      await radio("v" + j, j % 5);
      if (j === 0) {
        await page.locator("input[name=v0]").first().uncheck();
        await radio("v0", 0);
      }
      if (j === 14 && !i) {
        await wait();
        await page.evaluate(()=>window.scrollTo(0,0));
        await page.screenshot({ path: out + "/M30.png", fullPage: true });
      }
    }
    await click("提交问卷");
    await click("进入下一环节");
    await page.waitForSelector("#nextPractice");
    let arm = await page.evaluate(() => s.arm);
    counts[arm]++;
    if (i === 2) {
      let interim = await api("export", {}, keys.keeper);
      assert.equal(
        Object.values(interim.stats).reduce((n, r) => n + r.分配, 0),
        3,
      );
    }
    if (arm === "GAME") {
      await page.click("#bench");
      await page.waitForSelector("#bench.near");
    }
    for (let j = 0; j < 5; j++) {
      if (j === 4 && arm === "GAME") {
        await page.click(".piece");
        await page.click(".slot");
      } else await page.click("#nextPractice");
      await wait();
    }
    await page.waitForSelector("#map");
    await page.waitForFunction(() => s.seen.length === 4);
    await shot("01");
    let visit = async (id) => {
      await page.click("#" + id);
      if (arm === "GAME") {
        await page.waitForSelector("#" + id + ".near");
        await page.click("#" + id);
      }
    };
    await visit("K17");
    await click("返回");
    await visit("K42");
    await click("确认活动");
    await shot("02");
    if (arm === "GAME") {
      await page.locator("#slider").press("Home");
      await page
        .locator("#slider")
        .press("ArrowRight", { delay: 10 })
        .catch(() => {});
      await page.locator("#slider").evaluate((e) => {
        e.value = 0;
        e.dispatchEvent(new Event("change"));
      });
      await page.click('[data-target="1"]');
      await wait();
      await page.click('[data-target="1"]');
    } else
      for (let j = 0; j < 3; j++) {
        await click("继续查看");
        await wait();
      }
    await page.waitForFunction(() => s.displayed);
    await click("结束任务并回看");
    await page.waitForFunction(() => s.stage === "review" && s.deadline);
    await shot("03");
    await click("结束回看");
    await page.waitForFunction(() => s.stage === "reflection" && s.deadline);
    await page.fill("#draft", sample);
    await wait();
    await page.context().setOffline(true);
    await page.fill("#draft", "暂时断线");
    await wait();
    await page.getByText(/保存失败/).waitFor();
    await page.context().setOffline(false);
    await page.reload();
    await page.waitForSelector("#draft");
    assert.equal(await page.inputValue("#draft"), sample);
    await shot("04");
    await click("提交并继续");
    for (let j = 0; j < 2; j++) {
      await radio("choice", 2);
      await click("保存并继续");
      await wait();
    }
    for (let j = 0; j < 6; j++) await radio("e" + j, 3);
    await click("提交体验问卷");
    await shot("05");
    await click("结束本场");
    await page.waitForSelector("text=本次演练已结束");
    await click("开始新的演练");
    await page.waitForSelector("input[name=qual]");
    assert.equal(await page.locator("textarea").count(), 0);
    assert.equal(await page.evaluate(() => s.arm), undefined);
    await page.close();
    console.log("WEB", arm);
  }
  assert.deepEqual(counts, { GAME: 2, SCENARIO: 2 });
  await api("halt", { halt: true }, keys.coordinator);
  let gate = await participant();
  await gate.act("consent", yes);
  await gate.act("baseline", { values });
  await gate.act("allocate", {}, true);
  await api("halt", { halt: false }, keys.coordinator);
  let participants = await Promise.all(
    Array.from({ length: 16 }, async () => {
      let u = await participant();
      await u.act("consent", yes);
      await u.act("baseline", { values });
      await u.act("write", {}, true);
      return u;
    }),
  );
  await Promise.all(
    participants.map(async (u) => {
      await u.act("allocate");
      await u.act("allocate");
    }),
  );
  let arms = { GAME: 0, SCENARIO: 0 };
  for (let u of participants) {
    let arm = u.s.arm,
      j = arms[arm]++,
      o = cfg.task.options[j % 4],
      id = o.activity_id;
    if (j === 7) {
      await u.act("practice", {
        arm: arm === "GAME" ? "SCENARIO" : "GAME",
        part: 0,
      });
      assert.equal(u.s.stage, "ended");
      continue;
    }
    for (let part = 0; part < 5; part++) await u.act("practice", { arm, part });
    await u.act("ready");
    await u.act("visible", { id });
    if (j === 0) {
      let control = (op) =>
        api("control", { op, id: u.s.id, note: "合成检查" }, keys.host);
      await control("pause");
      await u.act("open", { id }, true);
      await control("resume");
      Object.assign(u.s, await api("state", {}, u.token));
      await control("help");
      await control("fault");
    }
    if (j === 6) {
      await u.act("finish");
      assert.equal(u.s.cards.length, 0);
      continue;
    }
    await u.act("open", { id });
    await u.act("confirm", { id });
    await u.act("confirm", { id });
    assert.equal(u.s.budget, 0);
    if (j < 4 && id !== "K42") {
      const pg = await browser.newPage();
      pg.setDefaultTimeout(4500);
      await pg.addInitScript((t) => (sessionStorage.v2 = t), u.token);
      await pg.goto(base);
      await pg.waitForSelector(".desk");
      const tap = async (q) => {
        await pg.click(q);
        await pg.evaluate(() => queue);
      };
      const place = async (v) => {
        await pg.dragAndDrop(
          '[data-piece="' + v + '"]',
          '[data-slot="' + v + '"]',
        );
        await pg.evaluate(() => queue);
      };
      const hit = (i) => tap('[data-target="' + i + '"]');
      if (arm === "SCENARIO") {
        for (let n = 0; n < 3; n++) await tap("text=继续查看");
      } else if (id === "K17") {
        await place("B");
        await hit(1);
        await place("B");
      } else if (id === "K08") {
        await place("pipe");
        await pg.press("#slider", "End");
        await pg.waitForSelector("[data-target]");
        await hit(1);
      } else {
        await place("1");
        await place("2");
        await hit(2);
        for (let n = 0; n < 3; n++) await hit(n);
      }
      await pg.waitForFunction(() => s.displayed);
      await pg.screenshot({
        path: out + "/" + arm + "-" + id + ".png",
        fullPage: true,
      });
      await pg.close();
      Object.assign(u.s, await api("state", {}, u.token));
      console.log("ROUTE", arm, id);
    } else {
      for (let step = 0; step < (j === 4 ? 1 : 3); step++)
        await u.act("step", { step, answer: tools[id][step][0] });
      if (j < 4) await u.act("display");
    }
    await u.act("finish");
    assert.equal(u.s.cards[0].actor, arm === "GAME" ? "participant" : "system");
    assert.ok(
      u.s.cards[0].text.includes(
        j === 4 ? "未完成" : j === 5 ? "未展示" : o.outcome_text,
      ),
    );
    await u.act("ready");
    await u.act("write");
    await u.act("ready");
    await u.act("submit", { text: "示例", skip: j === 4 });
    await u.act("submit", { text: "改写" });
    await u.act("draft", { text: "改写" }, true);
    await u.act("exit");
  }
  assert.deepEqual(arms, { GAME: 8, SCENARIO: 8 });
  a = await participant();
  await a.act("consent", yes);
  await a.act("baseline", { values });
  await a.act("allocate", {}, true);
  for (let key of [a.token, keys.host, keys.coordinator, "blind"])
    await api("export", {}, key, true);
  await api("progress", {}, keys.host);
  await api("progress", {}, keys.coordinator);
  let exp = await api("export", {}, keys.keeper);
  console.log(exp.stats);
  let texts = await api("texts", {}, keys.keeper);
  assert.equal(texts.filter((x) => x.text === sample).length, 4);
  await api("blind", { rows: texts }, keys.keeper, true);
  let blind = await api(
    "blind",
    {
      rows: texts.map((t) => ({ id: t.id, text: "人工复核示例正文" })),
      review: true,
    },
    keys.keeper,
  );
  let backup = await api("backup", {}, keys.keeper);
  cpSync(backup.out, dir + "/restore.sqlite");
  let db = new DatabaseSync(dir + "/restore.sqlite", { readOnly: true }),
    rows = db
      .prepare("select data from sessions")
      .all()
      .map((r) => JSON.parse(r.data))
      .filter((s) => s.arm)
      .sort((a, b) => a.slot - b.slot);
  assert.equal(rows.length, 20);
  assert.equal(new Set(rows.map((r) => r.person)).size, 20);
  for (let i = 0; i < 20; i += 4)
    assert.equal(
      rows.slice(i, i + 4).filter((s) => s.arm === "GAME").length,
      2,
    );
  for (let r of rows) {
    assert.ok(
      r.logs.every(
        (e, i) => e.seq === i + 1 && (!i || e.t_ms >= r.logs[i - 1].t_ms),
      ),
    );
    assert.ok(
      r.logs
        .filter((e) => e.event_type === "step")
        .every((e) => e.executor === cfg.arms[r.arm].completion_executor),
    );
  }
  db.close();
  cpSync(exp.out, out + "/full", { recursive: true });
  cpSync(blind.out, out + "/blind", { recursive: true });
  let partial = fresh();
  Object.assign(partial, {
    stage: "allocate",
    eligible: true,
    agree: true,
    baseline: values,
  });
  let oldStop = rules.stop;
  rules.stop = "2001-01-01T00:00:00Z";
  assert.throws(
    () => change(partial, { action: "allocate", rev: 0 }, null),
    /当前状态/,
  );
  rules.stop = oldStop;
  for (let stage of ["task", "review"]) {
    let q = fresh();
    Object.assign(q, { stage, deadline: 1 });
    tick(q);
    assert.equal(q.stage, stage === "task" ? "review" : "reflection");
  }
  let fake = fresh();
  Object.assign(fake, { stage: "reflection", deadline: 1, draft: "到时草稿" });
  tick(fake);
  assert.equal(fake.text, "到时草稿");
  write(
    out + "/test.json",
    JSON.stringify(
      {
        build,
        web: counts,
        stats: exp.stats,
        blocks: rows.map((s) => s.arm),
        backupSessions: rows.length,
        source: "SYNTHETIC",
        time: new Date(),
      },
      null,
      2,
    ),
  );
  console.log("PASS", build);
} finally {
  await browser?.close();
  proc.kill();
}
