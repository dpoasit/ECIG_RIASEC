import {test,expect} from '@playwright/test';

for(const level of ['r','i','c','s','e']) {
  test(`${level} unified HUD, pause, map and task isolation`,async({page})=>{
    const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
    await page.setViewportSize({width:1440,height:900});
    await page.goto(`/${level}-demo.html?qa=1`);
    await expect(page.locator('#level-hud')).toBeVisible();
    await expect(page.locator('.level-heading strong')).toContainText(level.toUpperCase());
    await expect(page.locator('.level-goal')).not.toBeEmpty();
    await page.screenshot({path:`exports/all-hud-preview/${level}-entry.png`});
    await page.locator('#pause').click();
    await expect(page.locator('#level-hud')).toBeHidden();
    await expect(page.locator('.level-menu')).toBeVisible();
    await page.getByText('操作说明',{exact:true}).click();
    await expect(page.locator('.level-menu details')).toContainText('职业空间可自由选择');
    await page.screenshot({path:`exports/all-hud-preview/${level}-pause.png`});
    if(['c','s','e'].includes(level)) {
      await page.locator('#map').click();
      await expect(page.locator('#level-hud')).toBeVisible();
      await expect(page.locator('.level-note')).toContainText('全貌');
      await page.keyboard.press('Escape');
    } else await page.locator('#resume').click();
    await expect(page.locator('#level-hud')).toBeVisible();
    if(['c','s','e'].includes(level)) {
      await page.evaluate(l=>(window as any)[`${l}DemoOpenCareer`](0),level);
      await expect(page.locator('#room')).toBeVisible();
      await expect(page.locator('#level-hud')).toBeHidden();
    }
    expect(errors).toEqual([]);
  });
}
