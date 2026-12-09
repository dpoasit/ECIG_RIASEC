import { test, expect } from '@playwright/test';

for (const viewport of [{ width: 1440, height: 900 }, { width: 1280, height: 720 }, { width: 1920, height: 1080 }]) {
  test(`A corner HUD and pause menu ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/a-demo.html?qa=1');
    await expect(page.locator('#a-goal')).toContainText('击碎');
    await expect(page.locator('#interaction-hint')).toContainText('击碎脚下平台');
    const hint = (await page.locator('#interaction-hint').boundingBox())!;
    expect(hint.x).toBeGreaterThanOrEqual(0);
    expect(hint.y).toBeGreaterThan(120);
    expect(hint.x + hint.width).toBeLessThanOrEqual(viewport.width);
    await expect(page.locator('#map')).not.toBeVisible();
    if (viewport.width === 1440) await page.screenshot({ path: 'exports/A-hud-preview/01-entry.png' });
    await page.keyboard.press('Escape');
    await expect(page.getByRole('heading', { name: '探索已暂停' })).toBeVisible();
    await expect(page.locator('#exploration-hud')).toBeHidden();
    await page.getByText('操作说明', { exact: true }).click();
    await expect(page.locator('.a-menu-help')).toContainText('不必全部进入');
    if (viewport.width === 1440) await page.screenshot({ path: 'exports/A-hud-preview/04-pause-menu.png' });
    await page.getByRole('button', { name: '全貌', exact: true }).click();
    await expect(page.locator('#system-dialog')).toBeHidden();
    await expect(page.locator('#message')).toContainText('全貌预览');
    await page.keyboard.press('Escape');
    await page.keyboard.press('KeyX');
    await expect.poll(() => page.evaluate(() => (window as any).aDemoSnapshot().support), { timeout: 6000 }).toBe('start');
    await expect(page.locator('#interaction-hint')).toContainText('点亮第一盏');
    await page.keyboard.press('KeyE');
    await expect(page.locator('#clock')).toBeVisible();
    await page.keyboard.press('Escape');
    const remaining = await page.evaluate(() => (window as any).aDemoSnapshot().remaining);
    await page.waitForTimeout(400);
    expect(await page.evaluate(() => (window as any).aDemoSnapshot().remaining)).toBe(remaining);
    await page.getByRole('button', { name: '继续探索' }).click();
    await page.evaluate(() => (window as any).aDemoOpenCareer(0));
    await expect(page.locator('#room')).toBeVisible();
    await expect(page.locator('#exploration-hud')).toBeHidden();
    await page.getByRole('button', { name: '返回职业圆环' }).click();
    await expect(page.locator('#exploration-hud')).toBeVisible();
  });
}

test('A HUD owns the journey overlay and pause menu keeps real navigation', async ({ page }) => {
  await page.addInitScript(() => {
    if (window.top !== window) return;
    localStorage.setItem('seeking-light.journey.v1', JSON.stringify({ version: 1, completed: ['R', 'I', 'C', 'A', 'S', 'E'], currentIndex: 0, firstRunComplete: true }));
  });
  await page.goto('/');
  await page.getByRole('button', { name: /选择关卡/ }).click();
  await page.locator('[data-level="A"]').click();
  const frame = page.frameLocator('#level-frame');
  await expect(frame.locator('#a-goal')).toContainText('击碎');
  await expect(page.locator('.journey-hud')).toBeHidden();
  await expect(page.locator('.journey-progress')).toBeHidden();
  await expect(page.locator('.fullscreen-toggle')).toBeHidden();
  await frame.locator('#pause').click();
  await frame.getByRole('button', { name: '关卡选择', exact: true }).click();
  await expect(page.locator('.map-node')).toHaveCount(6);
  await page.goto('/?report=1');
  await expect(page.getByRole('heading', { name: '你的职业兴趣地图' })).toBeVisible();
});
