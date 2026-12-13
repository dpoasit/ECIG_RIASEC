// Build-time task inventory. Run only while developing a new rehearsal.
import {readFileSync,writeFileSync} from "node:fs";
import assert from "node:assert/strict";
const read=name=>JSON.parse(readFileSync(new URL(name+".json",import.meta.url),"utf8").replace(/^\uFEFF/,""));
const c=read("config");
assert(c.source_status==="SYNTHETIC"&&!process.env.S2_RELEASE);
const sets=["tech","craft","social"].map(read);
assert(sets.every(a=>Object.keys(a).length===4));
const data=Object.assign({},...sets);
assert.equal(Object.keys(data).length,12);
for(const t of c.tasks)for(const o of t.options){
  const lab=data[o.activity_id];
  assert(lab);
  o.clue=lab.clue;o.goal_contribution=lab.goal;
  o.process_key_points=["按所选方案操作","核对过程反馈","按所选调整交付"];
  o.outcome_text=({power:"主灯稳定，恢复供能。",supply:"补给继续交付。",handover:"交接完成，东侧可用，西侧待核。"})[t.event_id];
  o.branch_source=sets.findIndex(a=>o.activity_id in a);
}
writeFileSync(new URL("config.json",import.meta.url),JSON.stringify(c,null,2)+"\n");
