import { test, expect } from '@playwright/test';

test('all six pause menus open level selection and allow switching', async ({page}) => {
  await page.goto('/?levels=1');
  for(const level of ['R','I','C','A','S','E']) {
    await page.locator(`[data-level="${level}"]`).click();
    const frame=page.frameLocator('#level-frame');
    await frame.locator('#pause').click();
    await expect(frame.getByRole('button',{name:'查看活动偏好',exact:true})).toHaveCount(0);
    await frame.getByRole('button',{name:'关卡选择',exact:true}).click();
    await expect(page.locator('.map-node')).toHaveCount(6);
    await expect(page.getByRole('heading',{name:'选择想探索的关卡'})).toBeVisible();
  }
});
