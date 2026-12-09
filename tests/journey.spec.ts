import { test, expect, type Page } from "@playwright/test";
const ds = ["实际型", "研究型", "艺术型", "社会型", "企业型", "常规型"];
test.beforeEach(() => {
  test.skip(true, "旧版 30 节点网页流程已由六关串联旅程替代");
});
async function openNode(page: Page) {
  await expect(page.locator("canvas")).toHaveCount(1);
  await expect(async () => {
    await page.getByRole("button", { name: "调查修复节点" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
  }).toPass({ timeout: 10000 });
}
test("full-screen game: all 30 nodes, report, export and revising", async ({
  page,
}) => {
  test.setTimeout(180000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.screenshot({ path: "test-results/menu-v2.png" });
  await page.getByRole("button", { name: "选择关卡" }).click();
  await page.screenshot({ path: "test-results/map-v2.png" });
  for (let d = 0; d < 6; d++) {
    await page.getByRole("button", { name: `选择${ds[d]}关卡` }).click();
    await page.getByRole("button", { name: "进入关卡", exact: true }).click();
    for (let n = 0; n < 5; n++) {
      // Reproduce native Space activation with the investigation button focused.
      await page.getByRole("button", { name: "调查修复节点" }).focus();
      await page.keyboard.press("Space");
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await openNode(page);
      if (d === 0 && n === 0)
        await page.screenshot({ path: "test-results/node-v2.png" });
      await page
        .getByRole("button", { name: "跳过体验，直接按题目作答" })
        .click();
      await page
        .getByRole("radio", {
          name: d === 0 ? "非常喜欢" : "喜欢",
          exact: true,
        })
        .click();
      await page.getByRole("button", { name: "保存感受 · 修复节点" }).click();
      if (n < 4)
        await page.getByRole("button", { name: "前往下一节点" }).click();
      else if (d < 5)
        await page.getByRole("button", { name: "关卡完成 · 返回枢纽" }).click();
      else await page.getByRole("button", { name: "生成最终报告" }).click();
    }
  }
  await expect(
    page.getByRole("heading", { name: "实际型较为突出" }),
  ).toBeVisible();
  await page.screenshot({
    path: "test-results/report-v2.png",
    fullPage: true,
    animations: "disabled",
  });
  await page
    .getByRole("button", { name: "探索艺术型兴趣", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "探索艺术型兴趣", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".constellation-detail")).toContainText(
    "艺术型 · 15 / 20",
  );
  await page.getByRole("button", { name: "重播光点动画" }).click();
  await expect(
    page.getByRole("button", { name: "探索艺术型兴趣", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "test-results/report-mobile-v3.png",
    fullPage: true,
    animations: "disabled",
  });
  await page.setViewportSize({ width: 1440, height: 1000 });
  const dp = page.waitForEvent("download");
  await page.getByRole("button", { name: "数据 JSON" }).click();
  expect((await dp).suggestedFilename()).toContain(".json");
  await page.getByText("查看全部题目与回答").click();
  await page.getByRole("button", { name: "修改", exact: true }).first().click();
  await openNode(page);
  await page.getByRole("button", { name: "跳过体验，直接按题目作答" }).click();
  await page.getByRole("radio", { name: "非常不喜欢", exact: true }).click();
  await page.getByRole("button", { name: "保存感受 · 修复节点" }).click();
  await page.getByRole("button", { name: "生成最终报告" }).click();
  const s = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("seeking-light.session.v1")!),
  );
  expect(Object.keys(s.answers)).toHaveLength(30);
  expect(s.answers[1].value).toBe(0);
  expect(s.answers[1].changes).toBe(1);
  expect(errors).toEqual([]);
});
test("assembly activity produces persisted trace; mobile has no overflow", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.screenshot({ path: "test-results/menu-mobile-v2.png" });
  await page.getByRole("button", { name: "选择关卡" }).click();
  await page.getByRole("button", { name: "进入关卡", exact: true }).click();
  await openNode(page);
  for (const [part, slot] of [
    ["侧板", "支撑框架"],
    ["层板", "内部隔层"],
    ["柜门", "前部开合"],
  ]) {
    await page.getByRole("button", { name: part, exact: false }).click();
    await page.getByRole("button", { name: slot, exact: false }).click();
  }
  await page.getByRole("button", { name: "完成体验，表达兴趣" }).click();
  await page.screenshot({ path: "test-results/answer-mobile-v2.png" });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.getByRole("radio", { name: "不确定", exact: true }).click();
  await page.getByRole("button", { name: "保存感受 · 修复节点" }).click();
  await page.reload();
  const s = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("seeking-light.session.v1")!),
  );
  expect(s.answers[1].trace).toHaveLength(3);
  expect(s.answers[1].activity).toBe("experienced");
});
test("six distinct activity modes can be completed", async ({ page }) => {
  test.setTimeout(120000);
  await page.goto("/");
  await page.getByRole("button", { name: "选择关卡" }).click();
  for (let d = 1; d < 6; d++) {
    await page.getByRole("button", { name: `选择${ds[d]}关卡` }).click();
    await page.getByRole("button", { name: "进入关卡", exact: true }).click();
    await openNode(page);
    const p = page.locator(".activity-parts button");
    if (d === 1) {
      for (let i = 0; i < 3; i++) await p.nth(i).click();
    }
    if (d === 2 || d === 3) {
      for (let i = 0; i < 3; i++) await p.nth(i).click();
    }
    if (d === 4) {
      for (let i = 0; i < 6; i++)
        await page.getByRole("button", { name: "增加产品交付" }).click();
      await page.getByRole("button", { name: "提交分配方案" }).click();
    }
    if (d === 5) {
      for (let i = 0; i < 3; i++) {
        await p.nth(i).click();
        await page.locator(".activity-targets button").nth(i).click();
      }
    }
    await page.getByRole("button", { name: "完成体验，表达兴趣" }).click();
    await page.getByRole("radio", { name: "喜欢", exact: true }).click();
    await page.getByRole("button", { name: "保存感受 · 修复节点" }).click();
    await page.getByRole("button", { name: "枢纽", exact: true }).click();
  }
});
