import { test, expect, type Page } from "@playwright/test";
import { decisionTests } from "../src/s-demo/career-tests";
const snap = (p: Page) => p.evaluate(() => (window as any).sDemoSnapshot());
test("S art overview and initial building render without asset errors", async ({
  page,
}) => {
  const failures: string[] = [];
  page.on("pageerror", (e) => failures.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400) failures.push(r.url());
  });
  await page.goto("/s-demo.html?art=1&qa=1");
  await page.waitForTimeout(3000);
  await page.screenshot({ path: "test-results/s-art-overview.png" });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(1800);
  await page.screenshot({ path: "test-results/s-art-ground.png" });
  expect(failures).toEqual([]);
  expect((await snap(page)).player.x).toBe(100);
});
async function move(p: Page, key: "x" | "s", target: number) {
  const from = (await snap(p)).player[key];
  if (Math.abs(from - target) < 3) return;
  const direction = from < target ? "ArrowRight" : "ArrowLeft";
  await p.keyboard.down(direction);
  await expect
    .poll(
      async () => {
        const value = (await snap(p)).player[key];
        return direction === "ArrowRight"
          ? value >= target - 2
          : value <= target + 2;
      },
      { timeout: 15000, intervals: [16] },
    )
    .toBe(true);
  await p.keyboard.up(direction);
}
async function enter(p: Page) {
  await p.goto("/s-demo.html?qa=1");
  await expect(p.locator("canvas")).toBeVisible();
  await move(p, "x", 450);
  await p.keyboard.press("KeyE");
  expect((await snap(p)).befriended).toBe(true);
  await move(p, "x", 1150);
  await p.keyboard.down("ArrowUp");
  await expect
    .poll(async () => (await snap(p)).phase, { timeout: 8000 })
    .toBe("ring");
  await p.keyboard.up("ArrowUp");
  expect((await snap(p)).mode).toBe("overview");
  await p.waitForTimeout(2200);
  await p.screenshot({ path: "test-results/s-ring-overview.png" });
  await expect
    .poll(async () => (await snap(p)).mode, { timeout: 5000 })
    .toBe("walk");
}
test("S keyboard journey: friendship, delayed climb, both bridges, careers and exit", async ({
  page,
}) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await enter(page);
  await move(page, "s", 740);
  await page.keyboard.press("KeyX");
  await expect.poll(async () => (await snap(page)).bridge1).toBe(1);
  await page.screenshot({ path: "test-results/s-drop-bridge.png" });
  await move(page, "s", 1340);
  await expect
    .poll(async () => {
      const s = await snap(page);
      return Math.abs(s.player.s - s.buddy.s);
    })
    .toBeLessThan(3);
  await page.keyboard.press("Space");
  expect((await snap(page)).bridge2).toBe(0);
  await expect
    .poll(async () => (await snap(page)).bridge2, { timeout: 5000 })
    .toBe(1);
  await page.screenshot({ path: "test-results/s-lift-bridge.png" });
  await page.keyboard.down("ArrowRight");
  await expect
    .poll(async () => (await snap(page)).phase, { timeout: 6500 })
    .toBe("careers");
  await page.keyboard.up("ArrowRight");
  await move(page, "x", 2520);
  await page.keyboard.press("KeyE");
  await expect(
    page.getByRole("heading", { name: "心理支持空间" }),
  ).toBeVisible();
  await page.keyboard.press("Space");
  expect((await snap(page)).mode).toBe("room");
  await page.getByRole("button", { name: "返回协作圆环" }).click();
  await move(page, "x", 3140);
  await expect
    .poll(async () => (await snap(page)).buddy.x)
    .toBeGreaterThan(3000);
  await page.keyboard.press("KeyE");
  await expect(
    page.getByRole("heading", { name: "协作路线完成" }),
  ).toBeVisible();
  expect((await snap(page)).falls).toBe(0);
  expect(errors).toEqual([]);
  await page.screenshot({ path: "test-results/s-complete.png" });
});
test("S four career spaces each run one simple social decision task", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/s-demo.html?qa=1");
  for (const definition of decisionTests) {
    await page.evaluate(
      (index) => (window as any).sDemoOpenCareer(index),
      definition.doorIndex,
    );
    await expect(
      page.getByRole("heading", { name: definition.spaceName }),
    ).toBeVisible();
    await page.getByRole("button", { name: "进入协作站" }).click();
    await expect(page.locator(".decision-canvas")).toBeVisible();
    await expect(page.getByRole("button", { name: "确认方案" })).toBeDisabled();
    const correct = definition.choices.find((item) => item.correct)!;
    await page.locator(`[data-decision-choice="${correct.id}"]`).click();
    await page.screenshot({
      path: `test-results/s-career-${definition.itemId}.png`,
    });
    await page.getByRole("button", { name: "确认方案" }).click();
    await expect(
      page.getByText("如果这类活动是你未来工作的一部分，你有多愿意继续从事？"),
    ).toBeVisible();
    await page.locator('[data-interest="3"]').click();
    await page.getByRole("button", {name:"提交评价"}).click();
    await page.getByRole("button", { name: "返回协作圆环" }).click();
  }
  expect((await snap(page)).careerRecordCount).toBe(4);
  expect(errors).toEqual([]);
});
test("S missing bridge resets both actors and pause freezes the delay queue", async ({
  page,
}) => {
  await enter(page);
  await page.keyboard.down("ArrowRight");
  await page.waitForTimeout(400);
  await page.keyboard.press("Escape");
  await page.keyboard.up("ArrowRight");
  const before = await snap(page);
  await page.waitForTimeout(350);
  const after = await snap(page);
  expect(after.player).toEqual(before.player);
  expect(after.buddy).toEqual(before.buddy);
  expect(after.time).toBe(before.time);
  expect(after.queued).toBe(before.queued);
  await page.getByRole("button", { name: "继续探索" }).click();
  await page.keyboard.down("ArrowRight");
  await expect
    .poll(async () => (await snap(page)).falls, { timeout: 6000 })
    .toBe(1);
  await page.keyboard.up("ArrowRight");
  const s = await snap(page);
  expect(s.player.s).toBe(0);
  expect(s.buddy.s).toBe(0);
  expect(s.bridge1).toBe(0);
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(800);
  expect(await page.locator("canvas").boundingBox()).toMatchObject({
    width: 844,
    height: 390,
  });
  await page.screenshot({ path: "test-results/s-mobile.png" });
});
