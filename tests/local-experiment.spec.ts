import {test,expect} from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

test('named experiments are saved separately; duplicate and blank names cannot contaminate data',async({page})=>{
  const root=path.resolve('实验数据');
  const username=`__qa_${Date.now()}`;
  const dir=path.resolve(root,username);
  const secondDir=path.resolve(root,username+'_b');
  try {
    await page.goto('/');
    await page.getByRole('button',{name:/开始游戏/}).click();
    await page.screenshot({path:'test-results/experiment-entry.png'});
    await page.locator('#experiment-name').fill(username);
    await page.getByRole('button',{name:'开始探索',exact:true}).click();
    await expect(page.locator('#level-frame')).toBeVisible();
    await expect.poll(()=>fs.existsSync(path.join(dir,'assessment.json'))).toBe(true);
    const original=JSON.parse(fs.readFileSync(path.join(dir,'assessment.json'),'utf8'));
    expect(original.currentLevel).toBe('R');
    expect(original.events.length).toBeGreaterThan(0);
    expect(fs.existsSync(path.join(dir,'summary.csv'))).toBe(true);
    const denied=await page.request.get(`/实验数据/${username}/.access.json`);
    expect(denied.status()).toBe(403);
    // Reload and resume keeps the same experiment.
    await page.reload();
    await page.getByRole('button',{name:/继续探索/}).click();
    await expect(page.locator('#level-frame')).toBeVisible();
    const id=await page.evaluate(()=>sessionStorage.getItem('seeking-light.exploration.active-session'));
    expect(id).toBe(original.sessionId);
    await page.route('**/__experiment/save',route=>route.abort());
    await page.goto('/a-demo.html?qa=1');
    await page.evaluate(()=>(window as any).aDemoOpenCareer(0));
    await page.getByRole('button',{name:'进入创作台'}).click();
    await page.locator('[data-creative-choice="long-note"]').click();
    await page.getByRole('button',{name:'确认作品'}).click();
    await page.locator('[data-interest="4"]').click();
    await page.getByRole('button',{name:'提交评价'}).click();
    expect(JSON.parse(fs.readFileSync(path.join(dir,'assessment.json'),'utf8')).ratings).toHaveLength(0);
    await expect.poll(()=>page.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith('seeking-light.experiment.pending.')))).toBe(true);
    await page.unroute('**/__experiment/save');
    await expect.poll(()=>JSON.parse(fs.readFileSync(path.join(dir,'assessment.json'),'utf8')).ratings.length).toBe(1);
    const actual=JSON.parse(fs.readFileSync(path.join(dir,'assessment.json'),'utf8'));
    expect(actual.ratings[0].value).toBe(4);
    expect(actual.attempts[0].taskScore).toBe(2);
    expect(actual.result.scales.find((s:any)=>s.type==='A').mean).toBe(4);
    // Finishing produces an actual finished record, even with no ratings.
    await page.goto('/?report=1');
    await page.getByRole('button',{name:'你的探索故事',exact:false}).count().then(async n=>{
      if(n)await page.getByRole('button',{name:'你的探索故事',exact:false}).click();
      else await page.locator('[data-action="report-story"]').click();
    });
    await page.locator('[data-action="end-report-game"]').click();
    await expect.poll(()=>JSON.parse(fs.readFileSync(path.join(dir,'participant.json'),'utf8')).status).toBe('finished');
    const firstFinished=fs.readFileSync(path.join(dir,'assessment.json'),'utf8');
    await page.getByRole('button',{name:/开始游戏/}).click();
    await page.locator('#experiment-name').fill(username+'_b');
    await page.getByRole('button',{name:'开始探索',exact:true}).click();
    await expect.poll(()=>fs.existsSync(path.join(secondDir,'assessment.json'))).toBe(true);
    const second=JSON.parse(fs.readFileSync(path.join(secondDir,'assessment.json'),'utf8'));
    expect(second.sessionId).not.toBe(original.sessionId);
    expect(second.ratings).toEqual([]);
    expect(fs.readFileSync(path.join(dir,'assessment.json'),'utf8')).toBe(firstFinished);
    await page.goto('/');
    await page.getByRole('button',{name:/开始游戏/}).click();
    await page.locator('#experiment-name').fill(username.toUpperCase());
    await page.getByRole('button',{name:'开始探索',exact:true}).click();
    await expect(page.locator('.entry-error')).toContainText('已经使用');
    const before=fs.readFileSync(path.join(dir,'assessment.json'),'utf8');
    const names=fs.readdirSync(root).sort();
    await page.locator('#experiment-name').fill('');
    await page.getByRole('button',{name:'开始探索',exact:true}).click();
    await expect(page.locator('#level-frame')).toBeVisible();
    await page.waitForTimeout(1200);
    expect(fs.readdirSync(root).sort()).toEqual(names);
    expect(fs.readFileSync(path.join(dir,'assessment.json'),'utf8')).toBe(before);
    await expect(page.locator('#experiment-save-status')).toHaveCount(0);
  } finally {
    // Only this test's generated directory, never a participant directory.
    await page.close();
    if(path.dirname(dir)===root&&path.basename(dir).startsWith('__qa_')) fs.rmSync(dir,{recursive:true,force:true});
    if(path.dirname(secondDir)===root&&path.basename(secondDir).startsWith('__qa_')) fs.rmSync(secondDir,{recursive:true,force:true});
  }
});
