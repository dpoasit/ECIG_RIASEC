// First-run UI only. Never writes authorization records or sends completed forms.
import {spawn} from "node:child_process";
import {randomBytes} from "node:crypto";
import {once} from "node:events";
import {createRequire} from "node:module";
import {mkdtempSync,readdirSync,readFileSync,writeFileSync} from "node:fs";
import {createServer} from "node:net";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {fileURLToPath} from "node:url";
import assert from "node:assert/strict";
const {chromium}=createRequire(import.meta.url)("playwright");
const tmp=mkdtempSync(join(tmpdir(),"HCII-SYNTHETIC-setup-"));
const env={...process.env,LOCALAPPDATA:tmp,S2_SKIP_OPEN:"1"};
delete env.S2_RELEASE;
// Exercise a disposable copy on a private port, even while the operator's form is open.
const probe=createServer();
probe.listen(0,"127.0.0.1");await once(probe,"listening");
const port=probe.address().port;
assert(port>4326);
const origin="http://127.0.0.1:"+port;
const setup=join(mkdtempSync(join(tmpdir(),"HCII-SYNTHETIC-page-")),"setup.mjs");
const source=readFileSync(new URL("./setup.mjs",import.meta.url),"utf8")
 .replace('const root=dirname(fileURLToPath(import.meta.url))','const root='+JSON.stringify(fileURLToPath(new URL("./",import.meta.url))))
 .replaceAll("4326",String(port));
assert(!source.includes('127.0.0.1:4326')&&!source.includes('listen(4326,'));
writeFileSync(setup,source);
probe.close();await once(probe,"close");
const urlPattern=/http:\/\/127\.0\.0\.1:\d+\/[a-f0-9]{48}/;
const nonce=randomBytes(24).toString("hex");
env.S2_SETUP_NONCE=nonce;
const child=spawn(process.execPath,[setup],{env,windowsHide:true,stdio:["ignore","pipe","inherit"]});
let browser;
try{
 const msg=(await Promise.race([once(child.stdout,"data"),once(child,"close").then(()=>{throw Error("setup not available")})]))[0].toString();
 const url=msg.match(urlPattern)?.[0];
 assert(url&&new URL(url).origin===origin);
 assert(!url.endsWith(nonce));
 browser=await chromium.launch({headless:true,channel:"chrome"});
 const page=await browser.newPage({viewport:{width:1366,height:768}});
 page.setDefaultTimeout(4000);
 const errs=[];
 page.on("pageerror",e=>errs.push(e.message));
 await page.goto(url+'#home');
 await page.waitForSelector('#cover svg');
 assert.equal(await page.isVisible('form'),false);
 assert.equal(await page.locator('#home button[data-mode]').count(),3);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 if(process.env.QAOUT)await page.screenshot({path:join(process.env.QAOUT,'platform.jpg'),quality:90});
 assert.equal((await page.request.post(origin+'/rehearse')).status(),403);
 await page.click('.primary');await page.waitForSelector('form');
 assert.equal(await page.isVisible('#home'),false);
 const storage=join(tmp,"HCII1103","Study2","Storage");
 const db=folder=>join(folder,"HCII1103-Study2-v4-P9","data","AUTHORIZED-S2.sqlite");
 assert.equal(await page.inputValue("input[name=folder]"),storage);
 assert.equal(await page.textContent("#databasePath"),db(storage));
 const alt=join(tmp,"其他目录 & 文件");
 await page.fill("input[name=folder]",alt+"\\");
 assert.equal(await page.textContent("#databasePath"),db(alt));
 await page.fill("input[name=folder]",storage);
 assert.equal(await page.textContent("#databasePath"),db(storage));
 const d=JSON.parse(readFileSync(new URL("./docs.json",import.meta.url),"utf8"));
 assert.equal(await page.locator("form textarea[name=items]").inputValue(),d.items.join("\n"));
 assert.equal(await page.inputValue("textarea[name='01_3']"),d["01"][3]);
 assert.equal(await page.inputValue("textarea[name='08_1']"),d["08"][1]);
 assert.equal(await page.inputValue("input[name=f0]"),"湖南大学");
 assert.equal(await page.inputValue("input[name=f20]"),"S2-Consent-4.2b");
 assert.equal(await page.inputValue("input[name=protocol]"),"S2-A-4.2-P9");
 assert.match(await page.textContent('form'),/可自愿再做一次后续工作/);
 assert.match(await page.textContent('form'),/三段结束后先单独选择工作，再回看/);
 assert.match(await page.textContent('form'),/先做兴趣对照、看个人总结，再独立写作/);
 for(const k of ["instrument","cap","freezeRef","allocationRef","f1","f3","f4","f19"])
   assert.equal(await page.inputValue("input[name="+k+"]"),"");
 assert.deepEqual(errs,[]);
 assert.equal(await page.innerText("#next"),"去填这一项");
 assert.doesNotMatch(await page.innerText("body"),/加密|按 7|按键盘上的|按 1 |黑色窗口/);
 assert.doesNotMatch(await page.inputValue("textarea[name='01_7']"),/加密/);
 assert.match(await page.inputValue("textarea[name='01_7']"),/分开保存/);
 assert.equal(await page.isVisible("#help-f1"),false);
 await page.click("#next");
 assert.equal(await page.evaluate(()=>document.activeElement.name),"f1");
 assert.equal(await page.isVisible("#help-f1"),true);
 assert.match(await page.innerText("#help-f1"),/同意书/);
 for (const name of ["f3","f19","freezeRef","allocationRef","cap","instrument","f8","f13"]){
   await page.focus("input[name="+name+"]");
   assert.equal(await page.isVisible("#help-"+name),true);
 }
 await page.fill("input[name=instrument]","M30-ZH-REVIEW-01");
 assert.equal(await page.locator("input[name=instrument]").evaluate(e=>e.validity.valid),false);
 await page.fill("input[name=instrument]","");
 await page.fill("textarea[name=items]",d.items.slice(1).join("\n"));
 assert.match(await page.innerText("#count"),/29 \/ 30/);
 assert.equal(await page.locator("textarea[name=items]").evaluate(e=>e.validity.valid),false);
 await page.fill("textarea[name=items]",d.items.join("\n"));
 assert.match(await page.innerText("#count"),/30 \/ 30/);
 assert.equal(await page.locator("textarea[name=items]").evaluate(e=>e.validity.valid),true);
 await page.fill("input[name=f1]","SYNTHETIC");
 assert.equal(await page.inputValue("input[name=f16]"),"SYNTHETIC");
 assert.match(await page.textContent("#materialsPreview"),/SYNTHETIC/);
 assert.equal(await page.locator("input[name=f1]").evaluate(e=>e.validity.valid),false);
 assert.equal(await page.locator("input[type=checkbox]").count(),4);
 assert.equal(await page.locator("input[type=checkbox]:checked").count(),0);
 assert.equal(await page.locator("form").evaluate(f=>f.checkValidity()),false);
 assert.equal((await page.request.get(origin+"/")).status(),403);
 assert.equal((await page.request.post(origin+"/prepare",{data:{}})).status(),403);
 assert.deepEqual(errs,[]);
 assert.deepEqual(readdirSync(tmp),[]);
 console.log("PASS SYNTHETIC setup: storage preview, draft items and consent, blank release references, gap detection, no checks preselected, no release created.");
}finally{
 await browser?.close();
 if(child.exitCode===null&&child.signalCode===null){
   const closing=once(child,'close');
   child.kill();
   await closing;
 }
}
for(const supplied of [nonce,"invalid"]){
 const worker=spawn(process.execPath,[setup,"--managed"],{
   env:{...env,S2_SETUP_NONCE:supplied},windowsHide:true,stdio:["ignore","pipe","pipe","ipc"]
 });
 let output="";
 for(const stream of [worker.stdout,worker.stderr])stream.on("data",chunk=>output+=chunk);
 const closing=once(worker,"close");
 try{
   const [notice]=await Promise.race([
     once(worker,"message",{signal:AbortSignal.timeout(10000)}),
     closing.then(()=>{throw Error("managed setup not available")})
   ]);
   assert.equal(notice.type,"ready");
   assert(notice.url.match(urlPattern)?.[0]===notice.url&&new URL(notice.url).origin===origin);
   assert(notice.url.endsWith(supplied)===(supplied===nonce));
   assert.equal((await fetch(notice.url)).status,200);
 }finally{
   worker.kill();
   await closing;
 }
 assert(!/[a-f0-9]{48}/.test(output));
 assert.deepEqual(readdirSync(tmp),[]);
}
console.log("PASS SYNTHETIC managed setup: IPC only, valid nonce reuse and invalid nonce fallback, no release created.");
