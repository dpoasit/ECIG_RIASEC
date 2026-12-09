import { test, expect, type Page } from "@playwright/test";
import { doors } from "../src/i-demo/model";
import { analysisTestByDoor } from "../src/i-demo/career-tests";
const state = (p: Page) => p.evaluate(() => (window as any).iDemoSnapshot());
test("I art: render modular blue industrial artwork", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/i-art.html");
  await page.locator("canvas").waitFor();
  await page.waitForFunction(
    () =>
      performance
        .getEntriesByType("resource")
        .filter((r) => r.name.includes("robot-")).length >= 2,
  );
  await page.screenshot({
    path: "test-results/i-art-sheet.png",
    fullPage: true,
  });
  expect(errors).toEqual([]);
});
test("I demo: zero-interest player may smash out with zero room visits", async ({
  page,
}) => {
  await page.goto("/i-demo.html?qa=1");
  await page.waitForFunction(() => (window as any).iDemoSnapshot().artReady);
  await page.locator("canvas").focus();
  const land = async (id: string) =>
    page.waitForFunction(
      (id) => (window as any).iDemoSnapshot().support === id,
      id,
      { timeout: 6000 },
    );
  await walk(page, 820);
  await page.keyboard.press("KeyE");
  await walk(page, 1110);
  await land("step-1");
  await walk(page, 900);
  await land("step-2");
  await walk(page, 650);
  await land("step-3");
  await walk(page, 820);
  await land("breakable");
  await page.keyboard.press("KeyX");
  await land("scanner-2");
  await page.keyboard.press("KeyE");
  await page.getByRole("button", { name: "选择扫描方向", exact: true }).click();
  await page.getByRole("button", { name: "取消当前方向，返回平台" }).click();
  await page.keyboard.press("Space");
  await page.waitForFunction(
    () => (window as any).iDemoSnapshot().support === null,
  );
  await land("scanner-2");
  expect((await state(page)).exiting).toBe(false);
  await page.keyboard.press("KeyX");
  await land("base");
  await walk(page, 1490);
  await page.keyboard.press("KeyE");
  await expect(page.locator("#exit")).toBeVisible();
  expect((await state(page)).visited).toEqual([]);
  expect((await state(page)).falls).toBe(0);
  await page.screenshot({ path: "test-results/i-zero-interest-exit.png" });
});
test("I demo boundary: missing a landing resets without revealing later steps", async ({
  page,
}) => {
  await page.goto("/i-demo.html?qa=1");
  await page.locator("canvas").focus();
  await walk(page, 820);
  await page.keyboard.press("KeyE");
  await walk(page, 1110);
  await page.waitForFunction(
    () => (window as any).iDemoSnapshot().support === "step-1",
  );
  expect((await state(page)).discovered).toEqual(["step-1"]);
  await walk(page, 1250);
  await page.waitForFunction(() => (window as any).iDemoSnapshot().falls === 1);
  const s = await state(page);
  expect(s.support).toBe("scanner-1");
  expect(s.landedSteps).toBe(0);
  expect(s.discovered).toEqual([]);
  expect(s.broken).toBe(false);
  await page.screenshot({ path: "test-results/i-boundary-reset.png" });
});
async function walk(p: Page, x: number) {
  const s = await state(p),
    right = s.player.x < x;
  if (Math.abs(s.player.x - x) < 7) return;
  await p.keyboard.down(right ? "ArrowRight" : "ArrowLeft");
  await p.waitForFunction(
    ({ x, right }) => {
      const s = (window as any).iDemoSnapshot();
      return right ? s.player.x >= x - 4 : s.player.x <= x + 4;
    },
    { x, right },
    { timeout: 12000 },
  );
  await p.keyboard.up(right ? "ArrowRight" : "ArrowLeft");
}
test("I demo: hidden routes, X smash, four branches, recovery, exit and mobile", async ({
  page,
}) => {
  test.setTimeout(180000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/i-demo.html?qa=1");
  await page.locator("canvas").focus();
  const land = async (id: string) =>
    page.waitForFunction(
      (id) => (window as any).iDemoSnapshot().support === id,
      id,
      { timeout: 6000 },
    );
  const leap = async (x: number, id: string) => {
    await page.keyboard.press("Space");
    await walk(page, x);
    await land(id);
  };
  expect((await state(page)).discovered).toEqual([]);
  await page.screenshot({ path: "test-results/i-start.png" });
  await walk(page, 820);
  await land("scanner-1");
  expect((await state(page)).discovered).toEqual([]);
  await page.screenshot({ path: "test-results/i-before-scan.png" });
  await page.keyboard.press("KeyE");
  await walk(page, 1110);
  await land("step-1");
  expect((await state(page)).discovered).toContain("step-1");
  await page.screenshot({ path: "test-results/i-revealed.png" });
  await walk(page, 900);
  await land("step-2");
  await walk(page, 650);
  await land("step-3");
  await walk(page, 820);
  await land("breakable");
  await page.keyboard.press("Space");
  await page.waitForFunction(
    () => (window as any).iDemoSnapshot().support === null,
  );
  await land("breakable");
  expect((await state(page)).broken).toBe(false);
  await page.screenshot({ path: "test-results/i-smash-tutorial.png" });
  await page.keyboard.press("KeyX");
  await land("scanner-2");
  expect((await state(page)).broken).toBe(true);
  await page.keyboard.press("KeyE");
  await expect(page.locator("#overview")).toBeVisible();
  await page.waitForFunction(
    () => (window as any).iDemoSnapshot().camera.zoom < 0.42,
  );
  await page.screenshot({ path: "test-results/i-overview.png" });
  await page.getByRole("button", { name: "选择扫描方向", exact: true }).click();
  for (const id of ["astronomy", "research", "ecology", "analysis"]) {
    const d = doors.find((d) => d.id === id)!,
      left = d.x < 800,
      upper = d.y < 2240;
    await page.locator(`[data-branch="${id}"]`).click();
    await walk(page, left ? 750 : 890);
    if (upper) await leap(left ? 600 : 1040, id + "-step");
    else {
      await walk(page, left ? 600 : 1040);
      await land(id + "-step");
    }
    await walk(page, left ? 510 : 1130);
    await leap(left ? 330 : 1250, id);
    await walk(page, d.x);
    await page.keyboard.press("KeyE");
    await expect(page.locator("#room")).toBeVisible();
    await expect(page.locator("#career-panel h2").first()).toHaveText(d.name);
    await page.keyboard.press("Space");
    expect((await state(page)).mode).toBe("room");
    await page.getByRole("button", { name: "进入分析台" }).click();
    await expect(page.locator(".analysis-game")).toBeVisible();
    const definition = analysisTestByDoor.get(id)!;
    const correct = definition.choices.find((item) => item.correct)!;
    if (id === 'research') {
      for (const [choice, ph, temperature] of [['reagent-b','8.0','45°C'],['reagent-c','5.8','30°C'],['reagent-a','6.9','34°C']]) {
        await page.locator(`[data-analysis-choice="${choice}"]`).click();
        await expect(page.locator('.experiment-preview')).toContainText(ph);
        await expect(page.locator('.experiment-preview')).toContainText(temperature);
        const target = (await page.locator('.experiment-goal').boundingBox())!;
        const preview = (await page.locator('.experiment-preview').boundingBox())!;
        expect(preview.y).toBeGreaterThanOrEqual(target.y + target.height);
      }
    }
    await page.locator(`[data-analysis-choice="${correct.id}"]`).click();
    await page.screenshot({ path: `test-results/i-room-${id}.png` });
    await page.getByRole("button", { name: "确认结论" }).click();
    await expect(
      page.getByText("如果这类活动是你未来工作的一部分，你有多愿意继续从事？"),
    ).toBeVisible();
    await page.locator('[data-interest="3"]').click();
    await page.getByRole("button", {name:"提交评价"}).click();
    await page.getByRole("button", { name: "返回探测塔", exact: true }).click();
    await walk(page, left ? 335 : 1245);
    await leap(left ? 510 : 1130, id + "-step");
    await walk(page, left ? 620 : 1020);
    await leap(left ? 750 : 890, "scanner-2");
    await walk(page, 820);
    await page.keyboard.press("KeyE");
    await expect(page.locator("#select")).toBeVisible();
  }
  await expect(page.locator("#leave-sector")).toHaveCount(0);
  await page.getByRole("button", { name: "取消当前方向，返回平台" }).click();
  expect((await state(page)).visited).toHaveLength(4);
  expect((await state(page)).careerRecordCount).toBe(4);
  await page.keyboard.press("Escape");
  const frozen = (await state(page)).player;
  await page.keyboard.press("ArrowRight");
  expect((await state(page)).player).toEqual(frozen);
  await page
    .getByRole("button", { name: "继续探索", exact: true })
    .last()
    .click();
  await page.keyboard.press("KeyX");
  await land("base");
  await walk(page, 1490);
  await land("exit");
  await page.screenshot({ path: "test-results/i-exit.png" });
  await page.keyboard.press("KeyE");
  await expect(page.locator("#exit")).toBeVisible();
  expect((await state(page)).falls).toBe(0);
  await page.locator("#exit-close").click();
  await page.keyboard.press('Escape');
  await page.getByRole("button", { name: "返回检查点 R" }).click();
  expect((await state(page)).support).toBe("scanner-2");
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForFunction(
    () =>
      Math.abs((window as any).iDemoSnapshot().camera.zoom - 844 / 1280) < 0.01,
  );
  await page.screenshot({ path: "test-results/i-mobile.png" });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  expect(errors).toEqual([]);
});
