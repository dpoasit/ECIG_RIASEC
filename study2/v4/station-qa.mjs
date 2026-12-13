// Synthetic tests only. Use the public buttons and the three lab fixtures.
import assert from 'node:assert/strict';
export async function decide(page,value){
 const el=page.locator('button[data-branch="'+value+'"]');
 await el.click();
 await page.locator('.st-accept').click();
 await el.waitFor({state:'detached'});
}
export async function solveStation(page,id,n,game,variant=0){
 const root=page.locator('#workbench[data-act="'+id+'"][data-n="'+n+'"]');
 await root.waitFor({state:'visible',timeout:12000});
 const ctx=await page.evaluate(()=>{const {active,set,...state}=labContext();return state});
 assert.equal(ctx.id,id);
 assert.equal(ctx.n,n);
 assert.equal(ctx.game,game);
 if(game){
   const key=await page.evaluate(()=>labKey(s.chosen));
   const {operate}=await import('./'+key+'-qa.mjs');
   await operate(page,ctx,variant);
 }
 await page.locator('.st-accept').click({timeout:20000});
 await root.waitFor({state:'detached',timeout:7500});
}
