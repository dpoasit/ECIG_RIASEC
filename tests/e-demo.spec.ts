import { test, expect, type Page } from "@playwright/test";
import { decisionTests } from "../src/e-demo/career-tests";
const snap = (p: Page) => p.evaluate(() => (window as any).eDemoSnapshot());
test("E full building art and SVG assets load", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  await page.goto("/e-demo.html?art=1&qa=1");
  await page.waitForTimeout(3000);
  await page.screenshot({ path: "test-results/e-art-full.png" });
  expect(errors).toEqual([]);
  expect((await snap(page)).player.x).toBe(150);
});
async function move(p: Page, x: number) {
  const right = (await snap(p)).player.x < x;
  await p.keyboard.down(right ? "ArrowRight" : "ArrowLeft");
  await expect
    .poll(
      async () =>
        right
          ? (await snap(p)).player.x >= x - 3
          : (await snap(p)).player.x <= x + 3,
      { timeout: 10000, intervals: [16] },
    )
    .toBe(true);
  await p.keyboard.up(right ? "ArrowRight" : "ArrowLeft");
}
test("E real keyboard entry, fan, room, summit, full-window and pause", async ({
  page,
}) => {
  test.setTimeout(90000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/e-demo.html?qa=1");
  await move(page, 340);
  await page.keyboard.press("KeyX");
  await expect.poll(async () => (await snap(page)).landed).toBe(true);
  await page.keyboard.down("ArrowRight");
  await expect.poll(async () => (await snap(page)).mode).toBe("overview");
  await page.keyboard.up("ArrowRight");
  await page.waitForTimeout(2000);
  await page.screenshot({ path: "test-results/e-overview.png" });
  await page.keyboard.press("Escape");
  await page.keyboard.press("KeyE");
  await expect(page.locator('#fan-destinations')).toBeVisible();
  await page.locator('[data-fan-destination="1"]').click();
  expect((await snap(page)).active).toBe(true);
  await expect
    .poll(async () => (await snap(page)).player.y, {
      timeout: 5000,
      intervals: [16],
    })
    .toBeLessThan(1575);
  await move(page, 940);
  await expect.poll(async () => (await snap(page)).player.grounded).toBe(true);
  await page.keyboard.press("KeyE");
  await expect(
    page.getByRole("heading", { name: "销售商务空间" }),
  ).toBeVisible();
  await page.keyboard.press("Space");
  expect((await snap(page)).mode).toBe("room");
  await page.getByRole("button", { name: "返回职业平台" }).click();
  await page.keyboard.down('ArrowLeft');
  await expect.poll(async () => (await snap(page)).mode).toBe('destination');
  await page.keyboard.up('ArrowLeft');
  await page.locator('[data-fan-destination="4"]').click();
  await move(page, 610);
  await page.keyboard.press("Escape");
  const before = await snap(page);
  await page.waitForTimeout(300);
  expect((await snap(page)).player).toEqual(before.player);
  await page.getByRole("button", { name: "返回关卡" }).click();
  await expect
    .poll(async () => (await snap(page)).player.y, {
      timeout: 10000,
      intervals: [16],
    })
    .toBeLessThan(255);
  await move(page, 940);
  await expect.poll(async () => (await snap(page)).player.grounded).toBe(true);
  await page.screenshot({ path: "test-results/e-summit.png" });
  await page.keyboard.press("KeyE");
  await expect(
    page.getByRole("heading", { name: "E 关机械路线完成" }),
  ).toBeVisible();
  expect(errors).toEqual([]);
  await page.setViewportSize({ width: 844, height: 390 });
  expect(await page.locator("canvas").boundingBox()).toMatchObject({
    width: 844,
    height: 390,
  });
});

test("E four career spaces each run one simple decision task", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/e-demo.html?qa=1");
  for (const definition of decisionTests) {
    await page.evaluate(
      (index) => (window as any).eDemoOpenCareer(index),
      definition.doorIndex,
    );
    await expect(
      page.getByRole("heading", { name: definition.spaceName }),
    ).toBeVisible();
    await page.getByRole("button", { name: "进入决策台" }).click();
    await expect(page.locator(".decision-canvas")).toBeVisible();
    await expect(page.getByRole("button", { name: "确认方案" })).toBeDisabled();
    const correct = definition.choices.find((item) => item.correct)!;
    await page.locator(`[data-decision-choice="${correct.id}"]`).click();
    await page.screenshot({
      path: `test-results/e-career-${definition.itemId}.png`,
    });
    await page.getByRole("button", { name: "确认方案" }).click();
    await expect(
      page.getByText("如果这类活动是你未来工作的一部分，你有多愿意继续从事？"),
    ).toBeVisible();
    await page.locator('[data-interest="3"]').click();
    await page.getByRole("button", {name:"提交评价"}).click();
    await page.getByRole("button", { name: "返回职业平台" }).click();
  }
  expect((await snap(page)).careerRecordCount).toBe(4);
  expect(errors).toEqual([]);
});
