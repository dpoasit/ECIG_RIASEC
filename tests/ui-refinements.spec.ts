import { test, expect } from '@playwright/test';
test('C new record stands out and task instructions have readable hierarchy', async ({page}) => {
  await page.goto('/c-demo.html?qa=1');
  await page.evaluate(() => (window as any).cDemoOpenCareer(1));
  await page.getByRole('button',{name:'进入信息台'}).click();
  await expect(page.locator('.registry-rule')).toContainText('新记录');
  expect(await page.locator('.registry-rule').evaluate(el => getComputedStyle(el).borderTopWidth)).toBe('2px');
  expect(await page.locator('.registry-rule em').first().evaluate(el => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(13);
  expect(await page.locator('.routine-tools > h2 + p').evaluate(el => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(15);
  await page.screenshot({path:'test-results/c-new-record.png'});
});
test('S allocation preview matches each option including unassigned and double assignment', async ({page}) => {
  await page.goto('/s-demo.html?qa=1');
  await page.evaluate(() => (window as any).sDemoOpenCareer(2));
  await page.getByRole('button',{name:'进入协作站'}).click();
  for (const [id,a,b,links] of [['vehicle-for-b','改天复诊','车辆',1],['both-to-a','车辆 + 志愿者','待安排',2],['split-resources','车辆','志愿者',2]] as const) {
    await page.locator(`[data-decision-choice="${id}"]`).click();
    await expect(page.locator('[data-person="A"] em')).toHaveText(a);
    await expect(page.locator('[data-person="B"] em')).toHaveText(b);
    await expect(page.locator('.allocation-links line')).toHaveCount(links);
  }
  await page.locator('[data-decision-choice="vehicle-for-b"]').click();
  await expect(page.locator('.resource-bank')).toContainText('未分配');
  await expect(page.locator('.allocation-links line')).toHaveAttribute('x1','25');
  await expect(page.locator('.allocation-links line')).toHaveAttribute('x2','75');
  await page.screenshot({path:'test-results/s-allocation-preview.png'});
  await page.setViewportSize({width:844,height:390});
  await expect(page.locator('.decision-choices')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
