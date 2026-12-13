// First-run UI only. Never writes authorization records or sends completed forms.
import {spawn} from "node:child_process";
import {once} from "node:events";
import {createRequire} from "node:module";
import {mkdtempSync,readdirSync} from "node:fs";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {fileURLToPath} from "node:url";
import assert from "node:assert/strict";
const {chromium}=createRequire(import.meta.url)("playwright");
const tmp=mkdtempSync(join(tmpdir(),"HCII-SYNTHETIC-setup-"));
const env={...process.env,LOCALAPPDATA:tmp,S2_SKIP_OPEN:"1"};
delete env.S2_RELEASE;
const child=spawn(process.execPath,[fileURLToPath(new URL("./setup.mjs",import.meta.url))],{env,windowsHide:true,stdio:["ignore","pipe","inherit"]});
let browser;
try{
 const msg=(await Promise.race([once(child.stdout,"data"),once(child,"close").then(()=>{throw Error("setup not available")})]))[0].toString();
 const url=msg.match(/http:\/\/127\.0\.0\.1:4326\/[a-f0-9]{48}/)?.[0];
 assert(url);
 browser=await chromium.launch({headless:true,channel:"chrome"});
 const page=await browser.newPage({viewport:{width:1366,height:768}});
 const errs=[];
 page.on("pageerror",e=>errs.push(e.message));
 await page.goto(url);
 assert.equal(await page.locator("form textarea[name=items]").inputValue(),"");
 await page.fill("textarea[name=items]",Array.from({length:30},(_,i)=>"SYNTHETIC "+i).join("\n"));
 assert.match(await page.innerText("#count"),/30 \/ 30/);
 await page.fill("input[name=f1]","SYNTHETIC");
 assert.equal(await page.inputValue("input[name=f16]"),"SYNTHETIC");
 assert.equal(await page.locator("input[type=checkbox]:checked").count(),0);
 assert.equal(await page.locator("form").evaluate(f=>f.checkValidity()),false);
 assert.equal((await page.request.get("http://127.0.0.1:4326/")).status(),403);
 assert.equal((await page.request.post("http://127.0.0.1:4326/prepare",{data:{}})).status(),403);
 assert.deepEqual(errs,[]);
 assert.deepEqual(readdirSync(tmp),[]);
 console.log("PASS SYNTHETIC setup: no prefilled instrument, 30 rows, contact fields, no checks preselected, no release created.");
}finally{
 await browser?.close();
 child.kill();
}
