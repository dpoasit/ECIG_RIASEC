import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
const key = "seeking-light.exploration.v1";
const session = (page: Page) =>
  page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? "null"), key);
async function openMusic(page: Page) {
  await page.evaluate(() => (window as any).aDemoOpenCareer(0));
  await expect(page.getByRole("button", { name: "进入创作台" })).toBeVisible();
}
async function startMusic(page: Page) {
  await openMusic(page);
  await page.getByRole("button", { name: "进入创作台" }).click();
}

test("没有体验也能查看部分报告，不制造24项或假评分", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /查看活动偏好/ }).click();
  await expect(
    page.getByRole("heading", { name: "你的职业兴趣地图" }),
  ).toBeVisible();
  await expect(page.locator(".interest-row")).toHaveCount(6);
  await expect(page.locator(".interest-row .unrated")).toHaveCount(6);
  expect((await session(page)).attempts).toEqual([]);
  const text = await page.locator(".assessment-report").innerText();
  expect(text).not.toMatch(/24\/24|完成率|平均用时|人格百分比|适配率/);
  await page.getByRole("button", { name: "阅读探索故事 →" }).click();
  await expect(page.locator("[data-story-rule]")).toHaveCount(0);
  await expect(page.getByText("还没有足够的故事线索")).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 720 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  const endButton = (await page
    .getByRole("button", { name: "结束游戏", exact: true })
    .boundingBox())!;
  expect(endButton.y + endButton.height).toBeLessThanOrEqual(720);
  await page.getByRole("button", { name: "结束游戏", exact: true }).click();
  await expect(page.getByRole("button", { name: /开始游戏/ })).toBeVisible();
  expect((await session(page)).finishedAt).toBeTruthy();
});

test("真实音乐任务、明确提交、复玩最新评价、部分报告与匿名导出", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/a-demo.html?qa=1");
  await openMusic(page);
  await page.waitForTimeout(600);
  expect((await session(page)).attempts).toHaveLength(0);
  for (const value of [2, 5]) {
    await page.getByRole("button", { name: "进入创作台" }).click();
    await page.getByRole("button", { name: "播放题目节奏" }).click();
    await page.locator('[data-creative-choice="long-note"]').click();
    await page.getByRole("button", { name: "确认作品" }).click();
    await expect(page.getByRole("button", { name: "提交评价" })).toBeDisabled();
    await page.locator(`[data-interest="${value}"]`).click();
    expect((await session(page)).ratings).toHaveLength(value === 2 ? 0 : 1);
    if (value === 5)
      await page.screenshot({
        path: "test-results/assessment-music-feedback.png",
      });
    await page.getByRole("button", { name: "提交评价" }).click();
    await page.getByRole("button", { name: "返回职业圆环" }).click();
    await expect(page.locator("#room")).toBeHidden();
    if (value === 2) await openMusic(page);
  }
  const data = await session(page);
  expect(data.attempts).toHaveLength(2);
  expect(data.ratings).toHaveLength(1);
  expect(data.ratings[0].value).toBe(5);
  expect(
    data.events.filter((e: any) => e.name === "interest_rating_submitted"),
  ).toHaveLength(2);
  expect(
    data.events.filter((e: any) => e.name === "task_completed"),
  ).toHaveLength(2);
  await page.goto("/");
  await page.getByRole("button", { name: /查看活动偏好/ }).click();
  await expect(
    page.getByRole("heading", { name: "你的职业兴趣地图" }),
  ).toBeVisible();
  await expect(page.locator('.interest-row[data-type="A"]')).toContainText(
    "5.00 分",
  );
  await expect(page.locator('.interest-row[data-type="A"]')).toContainText(
    "1 项",
  );
  await expect(page.locator(".report-combination")).toContainText("暂不生成");
  await expect(page.locator('[data-performance-type="A"]')).toHaveText("A1001");
  await page.screenshot({
    path: "test-results/assessment-partial-report.png",
    fullPage: true,
  });
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "导出匿名 JSON" }).click();
  const download = await downloadPromise;
  const exported = JSON.parse(await readFile((await download.path())!, "utf8"));
  expect(exported.result.scales.find((c: any) => c.type === "A")).toMatchObject(
    { mean: 5, n: 1 },
  );
  expect(exported.attempts[0].objectiveEvidence.selectedId).toBe("long-note");
  expect(JSON.stringify(exported)).not.toMatch(
    /"(email|account|playerName|ip|deviceId)"/,
  );
  await page.getByRole("button", { name: "阅读探索故事 →" }).click();
  await expect(
    page.getByRole("heading", { name: "你的探索故事" }),
  ).toBeVisible();
  await expect(
    page.locator('[data-story-rule="voluntary-revisit-v1"]'),
  ).toBeVisible();
  await page.screenshot({
    path: "test-results/assessment-story.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "这些结果是怎样得到的？" }).click();
  await expect(page.locator("#report-basis")).toBeVisible();
  await expect(page.locator(".basis-ratings")).toContainText("5 分");
  await page.screenshot({ path: "test-results/assessment-basis.png" });
  await page.keyboard.press("Escape");
  await expect(page.locator("#report-basis")).not.toBeVisible();
  const csvPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "导出汇总 CSV" }).click();
  const csv = await readFile((await (await csvPromise).path())!, "utf8");
  expect(csv).toContain(`"${data.sessionId}","A","1","5.00","1","0","0","1"`);
  expect(csv).not.toContain("performance_index");
  await page.getByRole("button", { name: "返回探索 ↗", exact: true }).click();
  await expect(page.locator("#level-frame")).toHaveAttribute(
    "src",
    "/a-demo.html?journey=1",
  );
  await page.frameLocator('#level-frame').locator('#pause').click();
  await page.frameLocator('#level-frame').getByRole('button',{name:'关卡选择',exact:true}).click();
  await page.locator('[data-action="final"]').click();
  await page.getByRole("button", { name: "删除本地测评记录" }).click();
  expect(await session(page)).toBeNull();
  expect(errors).toEqual([]);
});

test("真实超时后仍能评价5，失焦冻结计时，反馈时间不计入任务", async ({
  page,
}) => {
  await page.goto("/a-demo.html?qa=1");
  await startMusic(page);
  await page.waitForTimeout(1200);
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await page.waitForTimeout(200);
  const frozen = (await session(page)).attempts[0].activeDurationMs;
  await page.waitForTimeout(1200);
  expect((await session(page)).attempts[0].activeDurationMs).toBe(frozen);
  await page.getByRole("button", { name: "继续探索", exact: true }).click();
  await expect(page.getByRole("heading", { name: "职业体验反馈" })).toBeVisible(
    { timeout: 40000 },
  );
  const ended = await session(page);
  expect(ended.attempts[0]).toMatchObject({
    activeDurationMs: 30000,
    endReason: "timeout",
    taskScore: 0,
  });
  await page.waitForTimeout(500);
  expect((await session(page)).attempts[0].activeDurationMs).toBe(30000);
  await page.locator('[data-interest="5"]').click();
  await page.getByRole("button", { name: "提交评价" }).click();
  expect((await session(page)).ratings[0].value).toBe(5);
  expect(
    (await session(page)).events.filter((e: any) =>
      ["task_completed", "task_time_limit_reached", "task_abandoned"].includes(
        e.name,
      ),
    ),
  ).toHaveLength(1);
});

test("ESC主动退出后可跳过；刷新保存真实中断并补待评价", async ({ page }) => {
  await page.goto("/a-demo.html?qa=1");
  await startMusic(page);
  await page.waitForTimeout(1200);
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("heading", { name: "职业体验反馈" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "跳过", exact: true }).click();
  expect((await session(page)).ratings[0].value).toBeNull();
  expect((await session(page)).attempts[0].endReason).toBe("abandoned");
  await page.getByRole("button", { name: "返回职业圆环" }).click();
  await expect(page.locator("#room")).toBeHidden();
  await startMusic(page);
  await page.waitForTimeout(1600);
  await page.reload();
  expect((await session(page)).attempts[1]).toMatchObject({
    endReason: "interrupted",
    taskScore: null,
  });
  await page.evaluate(() => (window as any).aDemoOpenCareer(0));
  await expect(
    page.getByRole("heading", { name: "职业体验反馈" }),
  ).toBeVisible();
  await page.locator('[data-interest="4"]').click();
  await page.getByRole("button", { name: "提交评价" }).click();
  expect((await session(page)).ratings[0].value).toBe(4);
  expect((await session(page)).attempts).toHaveLength(2);
});
