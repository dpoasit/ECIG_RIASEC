import { test, expect, type Page } from "@playwright/test";
import { creativeTests } from "../src/a-demo/career-tests";
const snap = (p: Page) => p.evaluate(() => (window as any).aDemoSnapshot());
async function walk(p: Page, x: number) {
  const a = (await snap(p)).player.x;
  if (Math.abs(a - x) < 5) return;
  const key = a < x ? "ArrowRight" : "ArrowLeft";
  await p.keyboard.down(key);
  await expect
    .poll(
      async () => {
        const px = (await snap(p)).player.x;
        return key === "ArrowRight" ? px >= x - 4 : px <= x + 4;
      },
      { timeout: 7000, intervals: [16] },
    )
    .toBe(true);
  await p.keyboard.up(key);
}
async function jump(p: Page, id: string, x: number) {
  await p.keyboard.press("Space");
  await walk(p, x);
  await expect
    .poll(async () => (await snap(p)).support, {
      timeout: 4500,
      intervals: [16],
    })
    .toBe(id);
}
const first = [
  [515, 0],
  [735, 1],
  [955, 2],
  [765, 3],
  [555, 4],
  [785, 5],
  [1015, 6],
  [1245, 7],
];
const second = [
  [2275, 0],
  [2495, 1],
  [2715, 2],
  [2935, 3],
  [2735, 4],
  [2955, 5],
];
async function entry(p: Page) {
  await p.goto("/a-demo.html?qa=1");
  await expect(p.locator("canvas")).toBeVisible();
  await p.keyboard.press("KeyX");
  await expect
    .poll(async () => (await snap(p)).support, { timeout: 6000 })
    .toBe("start");
  await walk(p, 270);
  await p.keyboard.press("KeyE");
}
test("A full route, optional career and zero teleport gameplay", async ({
  page,
}) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await entry(page);
  await page.screenshot({ path: "test-results/a-start.png" });
  for (const [x, i] of first) await jump(page, `a-${i}`, x);
  await jump(page, "hub", 1510);
  await expect.poll(async () => (await snap(page)).mode).toBe("overview");
  await page.waitForTimeout(2700);
  const camera = (await snap(page)).camera;
  expect(camera.zoom).toBeLessThan(0.8);
  expect(500 + (360 - camera.y) * camera.zoom).toBeGreaterThan(70);
  expect(500 + (1461 - camera.y) * camera.zoom).toBeLessThan(910);
  await page.screenshot({ path: "test-results/a-ring-reveal.png" });
  await expect
    .poll(async () => (await snap(page)).mode, { timeout: 9000 })
    .toBe("walk");
  await page.screenshot({ path: "exports/A-hud-preview/02-central-ring.png" });
  await walk(page, 1810);
  await jump(page, "door-1", 1920);
  await page.screenshot({ path: 'exports/A-hud-preview/03-career-entrance.png' });
  await page.keyboard.press("KeyE");
  await expect(page.getByRole("heading", { name: "绘画空间" })).toBeVisible();
  await page.keyboard.press("Space");
  expect((await snap(page)).mode).toBe("room");
  await page.getByRole("button", { name: "进入创作台" }).click();
  await page.locator('[data-creative-choice="subject-right"]').click();
  await page.getByRole("button", { name: "确认作品" }).click();
  await page.locator('[data-interest="3"]').click();
    await page.getByRole("button", {name:"提交评价"}).click();
  await page.getByRole("button", { name: "返回职业圆环" }).click();
  await jump(page, "hub", 1800);
  await walk(page, 1810);
  await jump(page, "relay", 2100);
  await page.keyboard.press("KeyE");
  for (const [x, i] of second) await jump(page, `b-${i}`, x);
  await jump(page, "finish", 3170);
  await page.keyboard.press("KeyE");
  await expect(
    page.getByRole("heading", { name: "光路挑战完成" }),
  ).toBeVisible();
  expect((await snap(page)).falls).toBe(0);
  expect(errors).toEqual([]);
  await page.screenshot({ path: "test-results/a-complete.png" });
});
test("A four career spaces each run one simple creative task", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/a-demo.html?qa=1");
  for (const definition of creativeTests) {
    await page.evaluate(
      (index) => (window as any).aDemoOpenCareer(index),
      definition.doorIndex,
    );
    await expect(
      page.getByRole("heading", { name: definition.spaceName }),
    ).toBeVisible();
    await page.getByRole("button", { name: "进入创作台" }).click();
    await expect(page.locator(".creative-canvas")).toBeVisible();
    const correct = definition.choices.find((item) => item.correct)!;
    if (definition.itemId === "A-01") {
      const submit = page.getByRole("button", { name: "确认作品" });
      const mainAudio = page.getByRole("button", { name: "播放题目节奏" });
      await mainAudio.click();
      await expect(mainAudio).toHaveClass(/playing/);
      const choiceAudio = page.getByRole("button", {
        name: `试听${correct.label}`,
      });
      await choiceAudio.click();
      await expect(choiceAudio).toHaveClass(/playing/);
      await expect(submit).toBeDisabled();
    }
    await page.locator(`[data-creative-choice="${correct.id}"]`).click();
    await page.screenshot({
      path: `test-results/a-career-${definition.itemId}.png`,
    });
    await page.getByRole("button", { name: "确认作品" }).click();
    await expect(
      page.getByText("如果这类活动是你未来工作的一部分，你有多愿意继续从事？"),
    ).toBeVisible();
    await page.locator('[data-interest="3"]').click();
    await page.getByRole("button", {name:"提交评价"}).click();
    await page.getByRole("button", { name: "返回职业圆环" }).click();
  }
  expect((await snap(page)).careerRecordCount).toBe(4);
  expect(errors).toEqual([]);
});
test("A expiry recovery, pause freezes countdown, fullscreen sizing", async ({
  page,
}) => {
  await entry(page);
  await jump(page, "a-0", 515);
  await page.keyboard.press("Escape");
  const time = (await snap(page)).remaining;
  await page.waitForTimeout(300);
  expect((await snap(page)).remaining).toBe(time);
  await page.getByRole("button", { name: "继续探索" }).click();
  await expect
    .poll(async () => (await snap(page)).falls, { timeout: 22000 })
    .toBe(1);
  expect((await snap(page)).support).toBe("start");
  await page.keyboard.press("KeyE");
  expect((await snap(page)).remaining).toBeGreaterThan(15);
  await page.keyboard.press('Escape');
  await page.getByRole("button", { name: "全貌", exact: true }).click();
  await page.waitForTimeout(2100);
  await page.screenshot({ path: "test-results/a-overview.png" });
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(600);
  expect(await page.locator("canvas").boundingBox()).toMatchObject({
    width: 844,
    height: 390,
  });
  await page.screenshot({ path: "test-results/a-mobile.png" });
});
test("A art preview and robot assets load", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/a-art.html");
  await expect
    .poll(() => page.evaluate(() => (window as any).aArtReady()))
    .toBe(true);
  await page.screenshot({
    path: "test-results/a-art-sheet.png",
    fullPage: true,
  });
  await page.goto("/a-demo.html?qa=1");
  await expect.poll(async () => (await snap(page)).artReady).toBe(true);
  expect((await snap(page)).player.x).toBe(220);
  await page.screenshot({ path: "test-results/a-entry-art.png" });
  expect(errors).toEqual([]);
});
