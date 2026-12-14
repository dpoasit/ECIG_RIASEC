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
c.config_version="S2-SYN-v4.2-P6";
const names={K17:"电池台",K42:"监测仪",K08:"画线台",K31:"检查台",K25:"阿禾",K53:"通讯台",K14:"物资架",K66:"传送台",K37:"记录台",K72:"绘图台",K49:"阿禾",K20:"调度桌"};
const intro=[
  ["修好主灯","方舟的主灯一直闪。选一种办法让灯稳定亮起来，船员才能看清航道。","主灯又亮了。码头还有一批补给要送上船。"],
  ["把补给送上船","码头人手不够，箱子还没搬完。选一种办法，帮船员把补给送上方舟。","补给能继续装船了。刚涨过潮，接班的人还不知道该走哪条路。"],
  ["告诉大家怎么走","刚涨过潮，西边的路可能被水淹了。帮接班的人弄清该走哪条路。","接班的人知道怎么走了，方舟可以准备出港。"]
];
for(const [i,t] of c.tasks.entries()) [t.title,t.shared_goal,t.departure]=intro[i];
for(const t of c.tasks)for(const o of t.options){
  const lab=data[o.activity_id];
  assert(lab?.plainTitle&&names[o.activity_id]);
  o.title=lab.plainTitle;o.station=names[o.activity_id];
  o.clue=lab.clue;o.goal_contribution=lab.goal;
  o.process_key_points=["选择做法","看看出了什么问题","调整做法并查看结果"];
  o.outcome_text=({power:"方舟的主灯稳定亮起来了。",supply:"补给可以继续装船了。",handover:"接班的人知道东边能走，西边还要再确认。"})[t.event_id];
  o.branch_source=sets.findIndex(a=>o.activity_id in a);
}
writeFileSync(new URL("config.json",import.meta.url),JSON.stringify(c,null,2)+"\n");
