import { test, expect, type Page } from "@playwright/test";
import { doors, TOWER_CENTER } from "../src/r-demo/model";
import { careerTests } from "../src/r-demo/career-tests";
test("R art sheet renders all modular artwork", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/r-art.html");
  await expect(page.locator("canvas")).toBeVisible();
  await page.screenshot({
    path: "test-results/r-art-sheet.png",
    fullPage: true,
  });
  expect(errors).toEqual([]);
});
const state = (p: Page) => p.evaluate(() => (window as any).rDemoSnapshot());
async function walk(p: Page, x: number) {
  const before = await state(p),
    right = before.player.x < x;
  if (Math.abs(before.player.x - x) < 9) return;
  await p.keyboard.down(right ? "ArrowRight" : "ArrowLeft");
  await p.waitForFunction(
    ({ x, right }) => {
      const s = (window as any).rDemoSnapshot();
      return right ? s.player.x >= x - 6 : s.player.x <= x + 6;
    },
    { x, right },
    { timeout: 12000 },
  );
  await p.keyboard.up(right ? "ArrowRight" : "ArrowLeft");
}
test("R graybox: keyboard climb, camera, crane ride, all doors, pause and recall", async ({
  page,
}) => {
  test.setTimeout(180000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/r-demo.html?qa=1");
  await expect(page.locator("canvas")).toBeVisible();
  await page.waitForFunction(
    () => (window as any).rDemoSnapshot().userArtReady === true,
  );
  await page.waitForFunction(
    () => (window as any).rDemoSnapshot().camera.zoom > 1.1,
  );
  const start = await state(page);
  await page.screenshot({ path: "test-results/r-demo-start.png" });
  const land = async (id: string) =>
    page.waitForFunction(
      (id) => (window as any).rDemoSnapshot().support === id,
      id,
      { timeout: 6000 },
    );
  const leap = async (x: number, id: string) => {
    await page.keyboard.press("Space");
    await walk(page, x);
    await land(id);
  };
  await walk(page, 420);
  expect((await state(page)).player.angle).toBeLessThan(-0.4);
  await page.screenshot({ path: "test-results/r-demo-slope.png" });
  await walk(page, 680);
  await land("base");
  await leap(820, "lower");
  await walk(page, 900);
  await leap(1055, "zig-1");
  await walk(page, 1196);
  await walk(page, 1024);
  await walk(page, 1180);
  expect((await state(page)).support).toBe("zig-3");
  await leap(1330, "right-landing");
  await leap(1260, "return-slope");
  await walk(page, 1055);
  await leap(900, "upper-landing");
  await walk(page, 820);
  await leap(TOWER_CENTER, "fan-base");
  await page.screenshot({ path: "test-results/r-demo-fan.png" });
  await leap(TOWER_CENTER, "route-14");
  expect((await state(page)).fanLaunches).toBe(1);
  await walk(page, 845);
  expect((await state(page)).camera.y).toBeLessThan(start.camera.y - 700);
  await page.keyboard.press("KeyE");
  await expect(page.locator("#overview")).toBeVisible();
  await page.waitForFunction(
    () => (window as any).rDemoSnapshot().camera.zoom < 0.4,
  );
  await page.screenshot({ path: "test-results/r-demo-overview.png" });
  await page.getByRole("button", { name: "返回机器人 · 开始操作" }).click();
  await walk(page, 1030);
  expect((await state(page)).support).toBe("lift");
  for (const i of [2, 0, 3, 1]) {
    await page.keyboard.press("KeyE");
    await expect(page.locator("#crane")).toBeVisible();
    await page.locator(`[data-dest="${i}"]`).click();
    await page.waitForFunction(
      () => (window as any).rDemoSnapshot().mode === "walk",
      undefined,
      { timeout: 10000 },
    );
    if (i === 0)
      await page.screenshot({ path: "test-results/r-demo-docked.png" });
    await walk(page, doors[i].x);
    await page.keyboard.press("KeyE");
    await expect(
      page.getByRole("heading", { name: doors[i].name, exact: true }),
    ).toBeVisible();
    const career = careerTests.find((test) => test.doorId === doors[i].id)!;
    await expect(
      page.locator("#room").getByText(career.clusterName, { exact: false }),
    ).toBeVisible();
    const x = (await state(page)).player.x;
    await page.keyboard.press("Space");
    expect((await state(page)).player.x).toBe(x);
    expect((await state(page)).mode).toBe("room");
    if (i === 0)
      await page.screenshot({ path: "test-results/r-demo-room-intro.png" });
    await page.getByRole("button", { name: "进入作业台" }).click();
    await page.screenshot({
      path: `test-results/r-demo-${career.itemId.toLowerCase()}-game.png`,
    });
    if (i === 0) {
      const firstStep = career.steps[0];
      const wrongTarget = career.steps[1];
      const firstPiece = firstStep.options.find((option) => option.correct)!;
      await page
        .locator(`[data-game-item="${firstPiece.id}"] [data-pick]`)
        .click();
      await page.locator(`[data-game-target="${wrongTarget.id}"]`).click();
      await expect(
        page.locator(`[data-game-target="${wrongTarget.id}"]`),
      ).toHaveClass(/filled/);
      await expect(page.locator(".game-feedback")).not.toContainText(
        /正确|错误|不适合/,
      );
      await page.locator(`[data-game-target="${wrongTarget.id}"]`).click();
      await page.locator(`[data-game-target="${wrongTarget.id}"]`).click();
      await expect(
        page.locator(`[data-game-item="${firstPiece.id}"]`),
      ).toBeVisible();
    }
    for (const [stepIndex, step] of career.steps.entries()) {
      const correct = step.options.find((option) => option.correct)!;
      const item = page.locator(`[data-game-item="${correct.id}"]`);
      await expect(item).toBeVisible({ timeout: 5000 });
      if (career.interaction === "drag" && i === 0 && stepIndex === 0) {
        const from = await item.boundingBox();
        const target = await page
          .locator(`[data-game-target="${step.id}"]`)
          .boundingBox();
        expect(from).not.toBeNull();
        expect(target).not.toBeNull();
        await page.mouse.move(
          from!.x + from!.width / 2,
          from!.y + from!.height / 2,
        );
        await page.mouse.down();
        await page.mouse.move(
          target!.x + target!.width / 2,
          target!.y + target!.height / 2,
          { steps: 8 },
        );
        await page.mouse.up();
      } else {
        await item.locator("[data-pick]").click();
        if (career.interaction === "drag")
          await page.locator(`[data-game-target="${step.id}"]`).click();
      }
    }
    await page.getByRole("button", { name: "确认全部放置" }).click();
    await page.locator('[data-interest="4"]').click();
    await page.getByRole("button", {name:"提交评价"}).click();
    await expect(
      page.getByRole("heading", {
        name: `体验反馈已保存`,
        exact: true,
      }),
    ).toBeVisible();
    if (i === 0)
      await page.screenshot({ path: "test-results/r-demo-room-complete.png" });
    await page.getByRole("button", { name: "返回吊车总地图" }).click();
    if (i === 1) {
      // Last room is on the far right: walk off it, land naturally, return on foot.
      await walk(page, 1760);
      await land("ground");
      expect((await state(page)).player.x).toBeGreaterThan(1700);
      await page.screenshot({ path: "test-results/r-demo-ground.png" });
      await walk(page, 130);
      await leap(130, "route-0");
      await page.keyboard.press('Escape');
      await page
        .getByRole("button", { name: "返回检查点", exact: true })
        .click();
      await walk(page, 1030);
    }
    await walk(page, (await state(page)).lift.x);
  }
  await page.keyboard.press("KeyE");
  await page.getByRole("button", { name: "召回 / 返回控制台" }).click();
  await page.waitForFunction(
    () => (window as any).rDemoSnapshot().mode === "walk",
  );
  await walk(page, 845);
  expect((await state(page)).visited).toHaveLength(4);
  expect((await state(page)).careerRecordCount).toBe(4);
  expect((await state(page)).falls).toBe(0);
  await expect(page.locator("#research-records")).toHaveCount(0);
  const records = await page.evaluate(() =>
    JSON.parse(
      localStorage.getItem("seeking-light.exploration.v1") ?? "{}",
    ),
  );
  expect(records.attempts).toHaveLength(4);
  expect(
    records.attempts.every(
      (record: Record<string, unknown>) =>
        record.careerType === "R" &&
        typeof record.spaceId === "string" &&
        typeof record.objectiveEvidence === "object" &&
        typeof record.taskScore === "number" &&
        typeof record.activeDurationMs === "number" &&
        !("name" in record) &&
        !("email" in record) &&
        !("account" in record),
    ),
  ).toBe(true);
  await walk(page, TOWER_CENTER);
  await leap(655, "cabin-roof");
  expect((await state(page)).fanLaunches).toBe(2);
  await walk(page, 900);
  await page.screenshot({ path: "test-results/r-demo-jib.png" });
  expect((await state(page)).support).toBe("jib-slope");
  await walk(page, 1810);
  await page.keyboard.press("KeyE");
  await expect(
    page.getByRole("heading", { name: "已抵达下一关出口" }),
  ).toBeVisible();
  expect((await state(page)).exitReached).toBe(true);
  await page.getByRole("button", { name: "返回吊车总地图" }).click();
  await page.keyboard.press("Escape");
  const frozen = await state(page);
  await page.keyboard.press("ArrowRight");
  expect((await state(page)).player.x).toBe(frozen.player.x);
  await page.getByRole("button", { name: "继续探索" }).click();
  await page.keyboard.press('Escape');
  await page.getByRole("button", { name: "返回检查点", exact: true }).click();
  expect((await state(page)).lift.x).toBe(1030);
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForFunction(
    () =>
      Math.abs((window as any).rDemoSnapshot().camera.zoom - 844 / 1280) <
      0.005,
  );
  await page.screenshot({ path: "test-results/r-demo-mobile.png" });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  expect(errors).toEqual([]);
});
