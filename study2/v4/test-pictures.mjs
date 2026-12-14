// Offline only. Exercise the production engine and renderer without opening
// a database, a web server, or even a localhost URL.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdirSync,mkdtempSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
const {chromium}=createRequire(import.meta.url)('playwright');
assert(!process.env.S2_RELEASE,'SYNTHETIC only');
const {fresh,change,cfg,labs}=await import('./engine.mjs');
assert.equal(cfg.source_status,'SYNTHETIC');
const output=process.env.QAOUT||mkdtempSync(join(tmpdir(),'HCII-SYNTHETIC-pictures-'));
mkdirSync(output,{recursive:true});
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const examples={K17:2,K42:1,K08:2,K31:2,K25:1,K53:1,K14:1,K66:2,K37:0,K72:2,K49:1,K20:1};

const episodes=[];
for(const [eventIndex,task] of cfg.tasks.entries()){
  for(const {activity_id:id} of task.options){
    for(const branch of ['AX','AY','BX','BY']){
      const [plan,adjust]=branch,route=labs[id].routes[branch];
      for(const arm of ['SCENARIO','GAME']){
        const state=Object.assign(fresh(),{stage:'task',arm,eventIndex});
        const act=(action,params={})=>change(state,{action,rev:state.rev,eventIndex,...params});
        act('ready');
        act('visible',{id});
        if(arm==='GAME')act('approached',{id});
        act('open',{id});
        act('confirm',{id});
        act('plan',{value:plan});
        for(const [step,row] of route.steps.entries()){
          if(step===2){act('feedback');act('adapt',{value:adjust})}
          // Both arms use the same confirmed choices for the visual parity check.
          act('step',{step,answer:row.valid[0]});
        }
        act('display');
        act('finish');
        assert.equal(state.cards.length,1);
        const card=state.cards[0];
        assert.equal(card.activity_id,id);
        assert.equal(card.actor,arm==='GAME'?'participant':'system');
        const frames=state.logs.filter(e=>e.event_type==='step')
          .map(e=>({seq:e.seq,title:e.detail,answer:e.answer}));
        assert.equal(frames.length,3);
        assert.deepEqual(card.recap,{plan,change:adjust,frames});
        episodes.push({arm,eventIndex,branch,card});
      }
    }
  }
}
assert.equal(episodes.length,96);

const browser=await chromium.launch({headless:true,channel:'chrome'});
try{
  const context=await browser.newContext({offline:true,serviceWorkers:'block',viewport:{width:1200,height:760}});
  const errors=[];
  await context.route('**/*',route=>{
    errors.push('External request blocked');
    return route.abort();
  });
  const page=await context.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  await page.setContent('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><body class="judgment"><dialog open class="recap"><div class="rec-frame" id="fixture"></div></dialog></body></html>');
  for(const file of ['style','ark','stations','craft','social','tech'])
    await page.addStyleTag({content:read(file+'.css')});
  await page.addStyleTag({content:'dialog.recap{padding:0;border:none;width:880px;max-width:none}#fixture{width:880px;background:#0a2533;box-sizing:border-box}#fixture>svg{display:block;width:100%;height:auto}'});
  await page.evaluate(({tasks,labs})=>{
    window.c={tasks,labs};window.s={};
    window.esc=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
    window.$=id=>document.getElementById(id);
  },{tasks:cfg.tasks,labs});
  for(const file of ['scene','stations','tech','craft','social','forms'])
    await page.addScriptTag({content:read(file+'.js')});
  const stats=await page.evaluate(rows=>{
    const target=document.getElementById('fixture');
    const pairs=new Map();
    let total=0,blocked=0;
    window.renderEpisode=(row,n)=>{
      const {card,arm,eventIndex}=row;
      window.s={stage:'judgment',arm,eventIndex,card,index:0,cardCount:1};
      const picture=recapPicture(card,n);
      if(typeof picture!=='string'||!picture.trim())throw Error('empty picture');
      target.innerHTML=picture;
    };
    for(const row of rows){
      const {card,branch,arm}=row;
      const before=JSON.stringify(card);
      for(let n=0;n<3;n++){
        const key=card.activity_id+' '+branch+' '+n;
        const check=(pass,why)=>{if(!pass)throw Error(key+' '+arm+' '+why)};
        window.renderEpisode(row,n);
        const image=target.querySelector('.rec-social-shot')||target.querySelector('svg');
        check(image&&image.clientWidth>0&&image.clientHeight>0,'image missing');
        check(image.matches('.rec-social-shot')?image.querySelector('.so-board')?.children.length:
          image.querySelectorAll('path,rect,circle,text').length>4,'empty board');
        check(!target.querySelector('button,input,select,textarea,details,summary,a[href],iframe,script,video,audio,animate,animateTransform,[role=button],[tabindex],[data-tech],[data-craft],[data-soc],[contenteditable]'),'live element');
        check(!target.getAnimations({subtree:true}).length,'animation');
        check(!Array.from(target.querySelectorAll('*')).some(el=>el.getAttributeNames().some(a=>/^on/i.test(a))),'handler');
        check(!/undefined|NaN|Infinity/.test(target.innerHTML),'invalid board values');
        // Actor badges legitimately differ. Match the board itself and its language.
        const semantics=image.cloneNode(true);
        semantics.querySelectorAll('.so-title span').forEach(el=>el.remove());
        const text=semantics.textContent.replace(/\s+/g,' ').trim();
        check(text.length>0,'missing labels');
        if(arm==='SCENARIO')pairs.set(key,text);
        else check(pairs.get(key)===text,'different board content');
        total++;
      }
      for(const n of [-1,3,4]){
        let image;
        try{image=recapPicture(card,n)}catch{}
        if(image)throw Error(card.activity_id+' non-existent step rendered '+n);
        blocked++;
      }
      if(before!==JSON.stringify(card))throw Error('episode mutated');
    }
    return {total,blocked,pairs:pairs.size};
  },episodes);
  assert.deepEqual(stats,{total:288,blocked:288,pairs:144});
  const shots=episodes.filter(row=>row.arm==='GAME'&&row.branch==='BY');
  assert.equal(shots.length,12);
  for(const row of shots){
    const id=row.card.activity_id,n=examples[id];
    assert(Number.isInteger(n));
    await page.evaluate(({row,n})=>window.renderEpisode(row,n),{row,n});
    await page.locator('#fixture').screenshot({path:join(output,'recap-'+id+'-BY-step'+(n+1)+'.png')});
  }
  assert.deepEqual(errors,[]);
  console.log('PASS SYNTHETIC · 96 episodes, 288 static pictures, 144 matched pairs, 288 out-of-range checks, 12 screenshots',output);
}finally{await browser.close()}
