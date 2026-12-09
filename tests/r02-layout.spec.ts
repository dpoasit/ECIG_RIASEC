import { test, expect } from '@playwright/test';

for (const viewport of [{ width: 1440, height: 900 }, { width: 1280, height: 720 }, { width: 1920, height: 1080 }]) {
  test(`R-02 wide layout and reversible placement ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/r-demo.html');
    await page.evaluate(async () => {
      const { CareerTestPanel } = await import('/src/r-demo/career-minigame-ui.ts' as string);
      document.body.replaceChildren();
      const room = document.createElement('section');
      room.className = 'overlay';
      const root = document.createElement('div');
      root.id = 'career-panel';
      root.className = 'career-shell';
      room.append(root); document.body.append(room);
      new CareerTestPanel(root, () => {}).open('wood');
    });
    await page.getByRole('button', { name: '进入作业台' }).click();
    const shell = page.locator('.career-shell');
    const bounds = (await shell.boundingBox())!;
    expect(bounds.width).toBe(1180);
    expect(bounds.y).toBeGreaterThanOrEqual(0);
    expect(bounds.y + bounds.height).toBeLessThanOrEqual(viewport.height);
    expect(await shell.evaluate(el => el.scrollHeight <= el.clientHeight + 1)).toBe(true);
    for (const target of await page.locator('[data-game-target]').all()) {
      const box = (await target.boundingBox())!;
      expect(box.x).toBeGreaterThan(bounds.x);
      expect(box.x + box.width).toBeLessThan(bounds.x + bounds.width);
    }
    const card = page.locator('.game-piece').first();
    const id = await card.getAttribute('data-game-item');
    await card.locator('[data-pick]').click();
    const target = page.locator('[data-game-target]').last();
    await target.click();
    await expect(target).toHaveClass(/filled/);
    const placed = (await target.boundingBox())!;
    const tray = (await page.locator('.game-parts').boundingBox())!;
    await page.mouse.move(placed.x + placed.width / 2, placed.y + placed.height / 2);
    await page.mouse.down();
    await page.mouse.move(tray.x + tray.width / 2, tray.y + tray.height / 2, { steps: 12 });
    await page.mouse.up();
    await expect(page.locator(`.game-piece[data-game-item="${id}"]`)).toBeVisible();
    await expect(page.locator('.game-feedback')).not.toContainText(/正确|错误/);
  });
}
