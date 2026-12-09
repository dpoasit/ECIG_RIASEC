import { test, expect, type Page } from "@playwright/test";
import { routineTests } from "../src/c-demo/career-tests";
const snapshot = (page: Page) =>
  page.evaluate(() => (window as any).cDemoSnapshot());
async function walk(page: Page, x: number) {
  const s = await snapshot(page);
  const key = s.player.x < x ? "ArrowRight" : "ArrowLeft";
  await page.keyboard.down(key);
  await expect
    .poll(
      async () => {
        const p = (await snapshot(page)).player;
        return (
          Math.abs(p.x - x) < 10 || (key === "ArrowRight" ? p.x >= x : p.x <= x)
        );
      },
      { timeout: 16000, intervals: [16] },
    )
    .toBe(true);
  await page.keyboard.up(key);
}
async function jumpTo(page: Page, id: string, x: number) {
  const s = await snapshot(page);
  const key =
    s.player.x < x - 10
      ? "ArrowRight"
      : s.player.x > x + 10
        ? "ArrowLeft"
        : null;
  await page.keyboard.press("Space");
  if (key) {
    await page.keyboard.down(key);
    await expect
      .poll(
        async () => {
          const p = (await snapshot(page)).player;
          return key === "ArrowRight" ? p.x >= x - 5 : p.x <= x + 5;
        },
        { timeout: 4000, intervals: [16] },
      )
      .toBe(true);
    await page.keyboard.up(key);
  }
  await expect
    .poll(async () => (await snapshot(page)).support, {
      timeout: 6000,
      intervals: [30],
    })
    .toBe(id);
}
test("C demo complete route and career return with keyboard", async ({
  page,
}) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/c-demo.html?qa=1");
  await expect(page.locator("canvas")).toBeVisible();
  await page.screenshot({ path: "test-results/c-start.png" });
  for (let i = 0; i < 4; i++) {
    await walk(page, 580);
    await page.keyboard.press("KeyE");
    await expect.poll(async () => (await snapshot(page)).held).toBe(i);
    await page.keyboard.down("ArrowRight");
    await expect
      .poll(async () => (await snapshot(page)).boxes[i].docked, {
        timeout: 7000,
      })
      .toBe(true);
    await page.keyboard.up("ArrowRight");
    await walk(page, i === 3 ? 900 : 300);
    await jumpTo(
      page,
      i === 3 ? "box-3" : `floor-${i + 1}`,
      i === 3 ? 1100 : 300,
    );
    if (i === 0) {
      await expect
        .poll(async () => (await snapshot(page)).mode, { timeout: 7000 })
        .toBe("walk");
    }
  }
  await page.screenshot({ path: "test-results/c-stack-top.png" });
  // Fall off the right side, return through the bottom box without a reset,
  // and reuse all four fans. No teleport or debug mutation.
  await walk(page, 1310);
  await expect
    .poll(async () => (await snapshot(page)).support, { timeout: 5000 })
    .toBe("ground");
  await walk(page, 1120);
  await page.screenshot({ path: "test-results/c-return-passage.png" });
  await walk(page, 300);
  for (let i = 0; i < 4; i++) {
    await walk(page, i === 3 ? 900 : 300);
    await jumpTo(
      page,
      i === 3 ? "box-3" : `floor-${i + 1}`,
      i === 3 ? 1100 : 300,
    );
  }
  await walk(page, 1220);
  await jumpTo(page, "upper", 1500);
  await walk(page, 1580);
  await jumpTo(page, "careers", 1580);
  await walk(page, 1370);
  await page.keyboard.press("KeyE");
  await expect(
    page.getByRole("heading", { name: "录入操作空间" }),
  ).toBeVisible();
  await page.keyboard.press("Space");
  expect((await snapshot(page)).mode).toBe("room");
  await page.getByRole("button", { name: "返回职业平台" }).click();
  await walk(page, 1710);
  await page.keyboard.press("KeyE");
  await expect(
    page.getByRole("heading", { name: "机械路线完成" }),
  ).toBeVisible();
  expect((await snapshot(page)).falls).toBe(0);
  expect(errors).toEqual([]);
  await page.screenshot({ path: "test-results/c-complete.png" });
});
test("C four career spaces each run one simple routine task", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/c-demo.html?qa=1");
  for (const definition of routineTests) {
    await page.evaluate(
      (index) => (window as any).cDemoOpenCareer(index),
      definition.doorIndex,
    );
    await expect(
      page.getByRole("heading", { name: definition.spaceName }),
    ).toBeVisible();
    await page.getByRole("button", { name: "进入信息台" }).click();
    await expect(page.locator(".routine-canvas")).toBeVisible();
    await expect(page.getByRole("button", { name: "确认处理" })).toBeDisabled();
    const correct = definition.choices.find((item) => item.correct)!;
    await page.locator(`[data-routine-choice="${correct.id}"]`).click();
    await page.screenshot({
      path: `test-results/c-career-${definition.itemId}.png`,
    });
    await page.getByRole("button", { name: "确认处理" }).click();
    await expect(
      page.getByText("如果这类活动是你未来工作的一部分，你有多愿意继续从事？"),
    ).toBeVisible();
    await page.locator('[data-interest="3"]').click();
    await page.getByRole("button", {name:"提交评价"}).click();
    await page.getByRole("button", { name: "返回职业平台" }).click();
  }
  expect((await snapshot(page)).careerRecordCount).toBe(4);
  expect(errors).toEqual([]);
});
test("C fullscreen viewport, overview, pause and recovery", async ({
  page,
}) => {
  await page.goto("/c-demo.html?qa=1");
  await expect(page.locator("canvas")).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole("button", { name: "全貌", exact: true }).click();
  await page.waitForTimeout(2400);
  await page.screenshot({ path: "test-results/c-overview.png" });
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  const before = await snapshot(page);
  await page.keyboard.press("Space");
  await page.keyboard.down("ArrowRight");
  await page.waitForTimeout(250);
  await page.keyboard.up("ArrowRight");
  expect((await snapshot(page)).player).toEqual(before.player);
  await page.getByRole("button", { name: "继续探索" }).click();
  await page.keyboard.press("KeyR");
  expect((await snapshot(page)).support).toBe("ground");
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(900);
  expect(await page.locator("canvas").boundingBox()).toMatchObject({
    x: 0,
    y: 0,
    width: 844,
    height: 390,
  });
  await page.screenshot({ path: "test-results/c-mobile.png" });
});
test("C art modules render with the approved SVG robot", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/c-art.html");
  await expect
    .poll(() => page.evaluate(() => (window as any).cArtReady()))
    .toBe(true);
  await page.screenshot({
    path: "test-results/c-art-sheet.png",
    fullPage: true,
  });
  await page.goto("/c-demo.html?qa=1");
  await expect.poll(async () => (await snapshot(page)).artReady).toBe(true);
  await page.screenshot({ path: "test-results/c-art-in-game.png" });
  expect(errors).toEqual([]);
});
