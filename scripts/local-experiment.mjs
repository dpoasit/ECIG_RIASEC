import fs from 'node:fs';
import path from 'node:path';
import {randomUUID, timingSafeEqual} from 'node:crypto';

export function validName(value) {
  const name=typeof value==='string'?value.normalize('NFKC').trim():'';
  if(!/^[\p{L}\p{N}_-]{1,32}$/u.test(name)||/^(con|prn|aux|nul|com[0-9]|lpt[0-9])$/i.test(name)) throw new Error('用户名请使用 1–32 个汉字、字母、数字、下划线或短横线。');
  return name;
}
export function experimentRepository(root) {
  fs.mkdirSync(root,{recursive:true});
  function atomic(file,data) {fs.writeFileSync(file+'.tmp',data,'utf8');fs.renameSync(file+'.tmp',file);}
  function register(name,sessionId) {
    name=validName(name);
    if(!/^journey-[a-zA-Z0-9-]{6,80}$/.test(sessionId)) throw new Error('体验编号无效');
    if(fs.readdirSync(root).some(n=>n.normalize('NFKC').toLowerCase()===name.toLowerCase())) {const e=new Error('这个用户名已经使用过，请换一个。');e.status=409;throw e;}
    const dir=path.join(root,name);fs.mkdirSync(dir);
    const token=randomUUID();
    atomic(path.join(dir,'.access.json'),JSON.stringify({token,sessionId}));
    atomic(path.join(dir,'participant.json'),JSON.stringify({username:name,sessionId,startedAt:new Date().toISOString(),status:'in_progress'},null,2));
    return {username:name,sessionId,token};
  }
  function save(body) {
    const name=validName(body.username),dir=path.join(root,name);
    const owner=JSON.parse(fs.readFileSync(path.join(dir,'.access.json'),'utf8'));
    const a=Buffer.from(String(body.token??'')),b=Buffer.from(owner.token);
    if(a.length!==b.length||!timingSafeEqual(a,b)||owner.sessionId!==body.sessionId) throw new Error('实验记录凭据不匹配');
    const data=JSON.parse(body.json);
    if(data.sessionId!==owner.sessionId||!Array.isArray(data.attempts)||!Array.isArray(data.ratings)||!Array.isArray(data.events)||typeof body.csv!=='string'||!Number.isSafeInteger(body.revision)) throw new Error('实验数据格式不正确');
    const metaFile=path.join(dir,'participant.json'),meta=JSON.parse(fs.readFileSync(metaFile,'utf8'));
    if(body.revision<=(meta.revision??0)) return {saved:true,revision:meta.revision};
    atomic(path.join(dir,'assessment.json'),body.json);
    atomic(path.join(dir,'summary.csv'),body.csv);
    atomic(path.join(dir,'attempts.json'),JSON.stringify(data.attempts,null,2));
    atomic(path.join(dir,'ratings.json'),JSON.stringify(data.ratings,null,2));
    atomic(path.join(dir,'events.json'),JSON.stringify(data.events,null,2));
    if(body.journey?.anonymousRunId===owner.sessionId) atomic(path.join(dir,'journey.json'),JSON.stringify(body.journey,null,2));
    const counts={experiencedSpaceCount:data.result?.experiencedSpaceCount??null,effectiveInterestCount:data.result?.effectiveInterestCount??null,totalSpaceCount:data.result?.totalSpaceCount??24};
    const reportViewed=data.events.some(e=>e.name==='assessment_results_viewed');
    const savedAt=new Date().toISOString();
    const cell=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
    atomic(path.join(dir,'participant-summary.csv'),'\uFEFF参与者,体验编号,实际体验数,兴趣反馈有效数,总空间数,已查看报告,数据写入状态,保存时间\r\n'+[name,owner.sessionId,counts.experiencedSpaceCount,counts.effectiveInterestCount,counts.totalSpaceCount,reportViewed?'是':'否','已写入本机',savedAt].map(cell).join(','));
    atomic(metaFile,JSON.stringify({...meta,...counts,reportViewed,revision:body.revision,savedAt,finishedAt:data.finishedAt??null,status:data.finishedAt?'finished':'in_progress',currentLevel:data.currentLevel??null},null,2));
    return {saved:true,revision:body.revision};
  }
  return {register,save};
}

export default function localExperiment() {
  const root=path.resolve('实验数据');
  function install(server) {
    const repo=experimentRepository(root);
    server.middlewares.use(async(req,res,next)=>{
      if(!req.url?.startsWith('/__experiment/')) return next();
      res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');
      try {
        const host=req.headers.host??'';
        if(!/^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(host)||req.headers.origin!==`http://${host}`||!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)||req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json')) {res.statusCode=403;res.end(JSON.stringify({error:'仅允许本机游戏保存实验记录'}));return;}
        let raw='';for await(const chunk of req){raw+=chunk;if(Buffer.byteLength(raw)>8_000_000) throw new Error('数据超过保存上限');}
        const body=JSON.parse(raw);
        const result=req.url==='/__experiment/register'?repo.register(body.username,body.sessionId):req.url==='/__experiment/save'?repo.save(body):null;
        if(!result) res.statusCode=404;
        res.end(JSON.stringify(result));
      } catch(e) {res.statusCode=e.status??400;res.end(JSON.stringify({error:e.code==='ENOENT'?'找不到实验记录，请重新开始':e.message}));}
    });
  }
  return {name:'local-experiment',configureServer:install,configurePreviewServer:install};
}
