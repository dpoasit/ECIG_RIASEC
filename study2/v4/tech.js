// Tide Ark · field benches. Shared renderer and actions for both arms.
(() => {
  'use strict';
  const mint='#76edce', sun='#ffc17d', fog='#add0d2', white='#f4f5e9', dim='#48707c', ink='#0b2634', rail='#234752';
  const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const box=(x,y,w,h,f=rail,stroke=dim,r=8,bw=1.5)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+f+'" stroke="'+stroke+'" stroke-width="'+bw+'"/>';
  const line=(path,stroke=dim,w=2,dash='')=>'<path d="'+path+'" fill="none" stroke="'+stroke+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="'+dash+'"/>';
  const dot=(x,y,r,f=mint,stroke='none')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'" stroke="'+stroke+'" stroke-width="2"/>';
  const txt=(x,y,t,c=white,size=17,anchor='middle',weight=600)=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-size="'+size+'" font-weight="'+weight+'" fill="'+c+'">'+t+'</text>';
  const move=(x,y,s)=>'<g transform="translate('+x+' '+y+')">'+s+'</g>';
  const click=(key,label,shape,state='')=>'<g class="tb-key '+state+'" data-tech="'+key+'" role="button" tabindex="0" aria-label="'+label+'">'+shape+'</g>';
  const key=(k,x,y,w,label,on=false,h=41)=>click(k,label,box(x,y,w,h,on?'#19564f':'#1e424f',on?mint:dim,7)+txt(x+w/2,y+h/2+6,label,on?mint:white),on?'is-on':'');
  const icon=(x,y,active)=>dot(x,y,9,ink,dim)+dot(x,y,4,active?mint:sun);
  const tick=(x,y)=>line('M'+x+' '+y+'l5 5 12 -14',mint,4);
  const toggle=(a,k,max=2)=>{const i=a.indexOf(k);if(i>=0)a.splice(i,1);else{if(a.length>=max)a.shift();a.push(k)}};
  const swap=(a,k)=>a===k?'':k;
  const reading=(v)=>many(5,i=>box(i*21,0,16,18,i<v?(v===5?mint:sun):rail,'none',3));
  const panel=(x,y,w,h)=>box(x,y,w,h,'#122f3d','#345563',10)+[x+9,x+w-9].map(i=>[y+9,y+h-9].map(j=>dot(i,j,2.2,dim)).join('')).join('');
  const bench=(c,state,action)=>{
    const {id,n,game,plan,change,answers}=c, a=plan==='A', x=change==='X', final=n===3;
    const s=state, k=action||'', choices=s.picks;
    let art='',name='',prompt='',tip='',code='',note='',anim=false;
    
    if(id==='K17'){
      const cell=(v,on=true,w=64,h=60)=>box(0,0,w,h,on?'#2a756d':'#3d5261',on?mint:dim,8,2)+
        box(8,6,w-16,h-12,ink,'#3e6268',4)+many(3,i=>line('M'+(11+i*(w-22)/2)+' 9v5',sun,4))+
        txt(w/2,h/2+8,v,on?mint:fog,20)+many(3,i=>line('M'+(11+i*(w-22)/2)+' '+(h-11)+'v4',sun,3));
      const patch=(connected,slot,label)=>panel(0,0,164,118)+txt(82,27,label,connected?mint:fog,17)+
        box(28,40,108,56,ink,connected?mint:dim)+line('M36 69h92',dim,2,'3 6')+
        (connected?move(47,43,cell(slot,true,70,50)):txt(82,74,'＋',fog,24))+
        many(2,i=>dot(63+38*i,109,5,connected?mint:dim,ink));
      if(n===0){
        name=a?'接好巡检头':'转移到校准板';
        prompt=a?'将两只巡检头分别接到对应的左右测试位。':'将光芯从舱内托架移到校准板，左右位置保持一致。';
        tip='点上方零件，再点下方同侧插座。点已装好的插座可取回。';
        if(k.startsWith('p')&&!choices.includes(k[1]))s.held=swap(s.held,k[1]);
        if(k.startsWith('z')){
          if(choices.includes(k[1])){toggle(choices,k[1]);s.held=''}
          else if(s.held===k[1]){choices.push(s.held);s.held=''}
          else s.msg=s.held?'对照零件标记，左右不要交叉。':'请先拿起上方零件。';
        }
        art=txt(26,31,a?'巡检头托架':'舱内双芯盒',sun,17,'start')+txt(26,170,a?'原位测试孔':'校准板',sun,17,'start');
        ['l','r'].forEach((p,i)=>{
          const u=188+i*230,j=choices.includes(p),sel=s.held===p,mark=i?'右':'左';
          const head=a?box(44,12,77,49,ink,sel?mint:sun,20,3)+dot(82,37,17,rail,sun)+dot(82,37,9,sun)+line('M82 60v15',sun,5):move(49,10,cell(mark));
          art+=move(u,11,click('p'+p,mark+(a?'巡检头':'光芯'),box(0,0,164,110,sel?'#20554f':ink,sel?mint:dim,10)+(!j?head:tick(75,47))+txt(82,96,j?'已装入':mark+(a?'巡检头':'光芯'),sel?mint:fog)))+
            line('M'+(u+82)+' 126v25m-6 -6l6 6 6 -6',j?mint:dim)+move(u,160,click('z'+p,mark+'侧插座',patch(j,mark,mark+'侧插座')));
        });
        if(choices.length===2){code=choices.join('');note='两侧已经接好，可以检验。'}
        else note=s.msg||(s.held?'请放入对应插座。':'两个测试位都需要连接。');
      }else if(n===1){
        name=a?'实测主灯负荷':'对照试灯负荷';
        prompt='从下方切换两档灯光，分别读取光芯输出。对照两组记录，点出哪一侧在负荷增加时变弱。';
        tip='亮起一格代表一份输出。满载需要 5 格，两侧应当都能保持。';
        const loads=a?['舷灯','主灯']:['单灯','双灯'];
        if(k==='low'||k==='high'){s.load=k;if(!choices.includes(k)){choices.push(k);s.mark=''}}
        if(k==='L'||k==='R')s.mark=swap(s.mark,k);
        art=panel(12,10,696,204)+txt(32,39,a?'舱内灯组':'校准灯组',sun,17,'start')+
          txt(451,39,'测试记录',fog,17,'start')+line('M431 31v159');
        ['L','R'].forEach((p,i)=>{
          const v=s.load?(i&&s.load==='high'?2:5):0, y=56+i*76, chosen=s.mark===p;
          art+=move(30,y,click(p,i?'右侧':'左侧',box(0,0,380,63,chosen?'#23574e':ink,chosen?mint:dim)+
            txt(46,38,i?'右侧':'左侧',chosen?mint:white)+move(93,22,reading(v))+txt(248,39,v?v+' 格':'—',v===2?sun:mint,18)+
            dot(338,31,16,ink,chosen?mint:dim)+(chosen?tick(330,33):'')));
          const seen=choices.includes(['low','high'][i]);
          art+=txt(450,y+16,loads[i],sun,16,'start')+txt(450,y+46,seen?'左 5 格    ／    右 '+(i?2:5)+' 格':'等待取样',seen?white:dim,18,'start');
        });
        art+=key('low',95,232,240,'点亮'+loads[0],s.load==='low')+key('high',385,232,240,'点亮'+loads[1],s.load==='high');
        if(choices.length===2&&s.mark==='R'){code=choices.join('.')+'.R';note='右侧带不动高负荷，已标记。'}
        else note=choices.length<2?'请分别点亮两档灯光。':s.mark==='L'?'左侧两次读数没有变化。':'在上方标出输出衰减的一侧。';
      }else{
        if(final){s.side='R';s.tested=true;s.picks=answers[2].split('.')[0].split('')}
        name=final?'主灯供能记录':x?'换装标准光芯':'配对小光芯';
        prompt=final?(a?'故障在舱内负荷测试中复现。':'故障在离舱校准中复现。')+'换装后两侧都能维持 5 格。':(x?'挑一块合规格的整芯。':'挑出两片相加正好 5 格的小芯。')+'在上方点选要更换的一侧，再试亮主灯。';
        tip=final?'保留的备件仍在下方托架上。':'再点可撤下。点测试后若两侧不同亮，请检查位置与格数。';
        if(k.startsWith('c')){toggle(s.picks,k[1],x?1:2);s.tested=false}
        if(k==='L'||k==='R'){s.side=swap(s.side,k);s.tested=false}
        const sum=s.picks.reduce((v,q)=>v+Number(q),0);
        if(k==='run')s.tested=true;
        const ok=s.side==='R'&&sum===5&&s.picks.length===(x?1:2);
        for(const [i,side] of ['L','R'].entries()){
          const chosen=s.side===side, v=chosen&&sum?sum:(i?2:5);
          const loaded=chosen&&s.picks.length>0;
          const drawing=panel(0,0,205,145)+txt(102,30,(i?'右':'左')+'侧  ·  '+(loaded?'换装':'原件'),chosen?mint:fog)+
            (loaded?s.picks.map((q,j)=>move(102-(s.picks.length*70-6)/2+j*70,42,cell(q))).join(''):move(70,42,cell(i?'2':'5',!i)))+
            (s.tested?move(52,114,reading(v)):txt(102,130,chosen?'已定位':'选择位置',chosen?mint:fog,15));
          art+=move(i?493:22,10,final?drawing:click(side,i?'更换右侧':'更换左侧',drawing));
        }
        const lit=s.tested&&ok;
        art+=line('M230 88H493',lit?mint:dim,4)+dot(360,66,47,ink,dim)+dot(360,65,36,lit?sun:rail,lit?white:dim)+dot(350,55,10,lit?white:fog)+
          (final?txt(360,144,'主灯稳定',mint,18):key('run',277,119,166,'试亮主灯',lit));
        art+=panel(23,172,675,109)+txt(40,209,x?'整芯托架':'小芯托架',sun,17,'start')+txt(40,242,'额定 5 格',fog,16,'start');
        (x?['4','5','6']:['1','2','3','4']).forEach((q,i)=>{
          const installed=s.picks.includes(q);
          const part=box(0,0,100,83,installed?'#20554f':ink,installed?mint:dim)+move(18,10,cell(q,!installed));
          art+=move(185+i*127,185,final?(installed?txt(50,47,'已装入',mint):part):click('c'+q,q+' 格光芯',part));
        });
        if(ok&&s.tested){code=s.picks.join('')+'.R';note='两侧各 5 格，主灯稳定。'}
        else note=!s.picks.length?'从下方取出替换光芯。':!s.side?'请点选要换的那一侧。':!s.tested?'试亮主灯，查看实际输出。':s.side!=='R'?'衰减的一侧仍未更换。':'额定值是 5 格，重新搭配光芯。';
      }
    }
    else if(id==='K66'){
      const module=(w,roller,part)=>{
        const surface=roller?many(4,i=>dot((i+.5)*w/4,17,w/10,rail,mint)+dot((i+.5)*w/4,17,w/25,sun)):
          box(2,2,w-4,31,ink,mint,14)+many(4,i=>line('M'+(10+i*w/4)+' 10l10 8-10 8',sun,3));
        return box(0,0,w,44,'#1e4a52','#4c8490',7)+surface+line('M4 40H'+(w-4),dim,4)+
          (part?txt(w/2,65,part,white,16):'');
      };
      const crate=(q=44)=>box(0,0,q,q,'#ad643b',sun,4,2)+line('M6 6L'+(q-6)+' '+(q-6)+' M6 '+(q-6)+' L'+(q-6)+' 6',sun,3)+line('M4 5h'+(q-8),white,1);
      const parts=a?['滚筒 · 短轴','滚筒 · 长轴']:['短带 · 入口','短带 · 出口'];
      if(n===0){
        name=a?'补齐滚筒':'搭接两段短带';
        prompt=a?'让补给箱从左到右通过。按支架标出的轴长，把两节滚筒装入缺口。':'把两节短带装在对应位置，让补给箱从入口一直送到出口。';
        tip='先拿取下方零件，再点缺口。点已经装好的位置可拆下。';
        if(k.startsWith('p')&&!choices.includes(k[1]))s.held=swap(s.held,k[1]);
        if(k.startsWith('z')){
          if(choices.includes(k[1])){toggle(choices,k[1]);s.held=''}
          else if(s.held===k[1]){choices.push(s.held);s.held=''}
          else s.msg=s.held?'接口不吻合，对照两侧标签。':'请先拿取下方零件。';
        }
        art=move(15,57,module(146,true,''))+move(554,57,module(146,true,''))+txt(87,40,'进货  →',sun)+txt(620,40,'→  接收',sun)+
          line('M48 114h629M48 122h629',dim,4)+txt(30,178,'备件架',sun,17,'start');
        ['l','r'].forEach((p,i)=>{
          const u=175+i*190,j=choices.includes(p),sel=s.held===p;
          art+=move(u,12,click('z'+p,parts[i]+'插位',txt(86,20,parts[i].split(' · ')[1],j?mint:fog)+
            box(0,27,170,69,ink,j?mint:dim)+
            (j?move(8,40,module(154,a,'')):txt(85,70,'＋',white,25))))+
            move(366-i*190,166,click('p'+p,parts[i],box(0,0,170,108,sel?'#20554f':ink,sel?mint:dim)+
              (j?txt(85,60,'已装入',mint):move(12,18,module(146,a,parts[i])))));
        });
        if(choices.length===2){code=choices.join('');note='两处接口已经接合。'}
        else note=s.msg||(s.held?'再点要装入的缺口。':'请接上两段传送面。');
      }else if(n===1){
        name='调平与空箱试送';
        prompt='分别调整两段新台面的高度，让它们和两边的旧台面齐平。用空箱试走一次，看看出口的轨迹。';
        tip='以两边的金色基准线为准。高度改动后要重新试送。';
        if(!s.level)s.level=a?[1,-2]:[-1,2];
        if(/^h/.test(k)){const i=+k[1];s.level[i]=Math.max(-2,Math.min(2,s.level[i]+(k[2]==='u'?1:-1)));s.tested=false}
        if(k==='run')s.tested=true;
        const even=s.level.every(q=>q===0),pass=even&&s.tested;
        art=txt(27,31,'侧视  ／  空箱测试',fog,17,'start')+txt(690,31,pass?'出口偏向舷侧':'基准高度  0',pass?sun:fog,17,'end')+
          move(12,112,module(153,true,''))+move(555,112,module(153,true,''))+
          line('M14 108H706',sun,2,'8 5')+line('M15 195h685',dim,4);
        s.level.forEach((v,i)=>{
          let xx=177+i*187;
          art+=move(xx,112-v*17,module(177,a,''))+txt(xx+88,57,(v>0?'+':'')+v+' 格',v===0?mint:sun,18)+
            key('h'+i+'u',xx,208,85,'升起')+key('h'+i+'d',xx+90,208,85,'降下');
        });
        if(pass)art+=txt(40,181,'俯视轨迹',fog,15,'start')+line('M138 177H663',fog,1,'5 4')+line('M138 177H477L651 165',sun,3)+dot(651,165,5,sun);
        art+=key('run',555,204,152,'试送空箱',pass,48)+
          '<g class="'+(pass?'tb-send':'')+'" transform="translate('+(pass?'628 65':'52 65')+')">'+crate()+'</g>';
        if(pass){code=(a?'roller':'belt')+'.level';note='空箱通过，出口偏向舷侧。';anim=true}
        else note=s.tested?'有一段仍在基准线之外。':'调平后试送空箱。';
      }else{
        name=final?'码头试运记录':x?'限位导向':'托盘配平';
        prompt=final?'补给箱沿中线通过了新台面。':x?'俯视台面，分别点上、下两道导边，让它们沿着虚线收拢，再试送一次。':'把两箱等重货物放在托盘中线两侧。两侧要离中心一样远，再试送一次。';
        tip=final?(a?'滚筒可以单独拆换。':'接缝齐平，短带保持连续。'):x?'再点一次可退回。两道导边都要靠近箱子。':'点位置放箱，再点取回。内外两种对称摆法都可以。';
        if(final){s.tested=true;s.picks=x?['top','bottom']:answers[2]==='outer'?['0','3']:['1','2']}
        if(k==='run')s.tested=true;
        if(k.startsWith('g')){toggle(s.picks,k.slice(1));s.tested=false}
        const p=s.picks,ok=x?p.length===2:p.length===2&&(+p[0])+(+p[1])===3,pass=s.tested&&ok;
        art=panel(12,8,696,274)+txt(36,34,'俯视  ／  '+(a?'双节滚筒':'拼接短带'),fog,16,'start')+
          box(38,53,496,191,ink,dim)+many(16,i=>box(41+i*31,58,a?25:29,181,a?'#2d4a52':'#243e4a',dim,a?12:3))+
          line('M41 148h490',sun,2,'6 4');
        if(x){
          for(let j=0;j<2;j++){
            let which=j?'bottom':'top',inset=p.includes(which),top=(j?196:60)+(inset?(j?-37:37):0);
            const bar=box(58,top,458,39,inset?'#215e57':'#1a3b4c',inset?mint:sun,8)+txt(280,top+25,(j?'下':'上')+'导边'+(inset?'  ·  已就位':j?'  ↑':'  ↓'),white,16);
            art+=line('M45 '+(j?180:117)+'h480',mint,2,'8 4')+(final?bar:click('g'+which,j?'下导边':'上导边',bar));
          }
          art+='<g class="'+(pass&&!final?'tb-slide':'')+'" transform="translate('+(pass?473:77)+' 138)">'+crate(21)+'</g>';
        }else{
          const layout=box(-4,57,112,184,ink,mint,8)+many(4,i=>{
            const taken=p.includes(String(i));
            const shape=box(2,62+i*44,100,39,taken?'#295d54':rail,dim,4)+(taken?move(8,65+i*44,crate(32)):txt(24,88+i*44,'＋'))+txt(67,88+i*44,i===0||i===3?'外侧':'内侧',white,15);
            return final?shape:click('g'+i,'货位 '+(i+1),shape);
          });
          art+='<g class="'+(pass&&!final?'tb-cruise':'')+'" transform="translate('+(pass?412:65)+' 0)">'+layout+'</g>';
        }
        art+=txt(621,109,pass?'复试通过':'中线  ←',pass?mint:sun)+(final?txt(621,170,'正在交付',white,18):key('run',557,143,128,'试送货箱',pass,48));
        if(pass){code=x?'guide':p.includes('0')?'outer':'inner';note='货箱沿中线到达接收端。';anim=!final}
        else note=s.tested?(x?'两道导边都要收拢。':'两箱与中线的距离要一样。'):'调整完毕后点试送货箱。';
      }
    }
    else if(id==='K42'){
      const wave=(peak)=>many(4,i=>{
        const offset=i+1===(a?2:3)&&peak?(a?29:-28):0;
        const levels=[0,3,-2,1,-3,3,-1,0,2,1,-2,4,-3,1,0,0,0];
        const path=levels.map((q,j)=>(j?'L':'M')+(i*132+j*8.25)+' '+(q+(j>3&&j<13?offset:0))).join('');
        return line(path,peak?mint:sun,3)
      });
      const hour=i=>'05:'+String(10+i).padStart(2,'0'),event=a?2:3,time=hour(event);
      if(n===0){
        const label=a?['晨闪','复闪']:['起转','停转'];
        name=a?'对时闪光':'对时脉冲';
        prompt='两卷记录的起点错开了。在上、下两卷各点一个同名标记，让记录对齐。';
        tip='可以用前一个或后一个标记。对齐后，另一对标记也应在同一列。';
        if(k)s[k[0]]=swap(s[k[0]],k[1]);
        const good=s.u&&s.v&&s.u===s.v;
        art=txt(30,24,'舱钟  ／  对时标记',sun,16,'start')+txt(30,166,a?'主灯  ／  亮度':'驱动轮  ／  转速',mint,16,'start');
        for(let r=0;r<2;r++){
          let xx=r&&!good?(a?129:43):85,yy=r?171:36,src=r?'v':'u';
          art+=move(xx,yy,box(-17,0,564,112,ink,dim)+many(5,i=>line('M'+i*132+' 7v96','#365762',1))+
            move(0,54,wave(r))+label.map((q,i)=>key(src+i,58+i*322,65,100,q,s[src]===String(i),39)).join(''));
        }
        if(good){code=+s.u?(a?'moon':'stop'):(a?'sun':'start');note='两对标记都已对齐。'}
        else note=s.u&&s.v?'两个标记的名称不一致。':'请在两卷上各找到一个相同标记。';
      }else if(n===1){
        name='交叉比对两卷记录';
        prompt='点选上方信号偏离虚线最远的一段，再在下方关联同一分钟的报码。';
        tip='信号与报码是两份不同记录。按时刻核对关联，设备自检记录另列。';
        if(k.startsWith('w')){s.win=swap(s.win,k[1]);s.rev=!!s.log;}
        if(k.startsWith('e')){s.log=swap(s.log,k[1]);s.rev=!s.win;}
        const log=[a?3:1,event,4],ok=s.win==event&&s.log==='1';
        art=txt(33,26,a?'主灯亮度  ／  参照线':'驱动轮转速  ／  参照线',fog,17,'start')+
          panel(20,36,680,105)+many(4,i=>box(86+i*132,44,129,85,s.win==i+1?'#225b55':ink,s.win==i+1?mint:dim,5))+
          line('M87 82H615',fog,1,'4 5')+move(86,82,wave(true))+
          many(4,i=>click('w'+(i+1),hour(i+1),box(86+i*132,45,129,83,'transparent','transparent')+txt(150+i*132,a?66:119,hour(i+1),s.win==i+1?mint:white,16)))+
          txt(30,174,'值班报码',fog,17,'start');
        if(s.win&&s.log)art+=line('M'+(18+s.win*132)+' 132V147H'+(136+s.log*224)+'V196',ok?mint:sun,3);
        art+=log.map((t,i)=>move(28+i*224,193,click('e'+i,'报码 '+hour(t),box(0,0,210,80,s.log==i?'#225b55':ink,s.log==i?mint:dim)+txt(105,30,hour(t),sun,20)+txt(105,59,['自检开始','回路波动','自检完成'][i],white,16)))).join('');
        if(ok){code=s.rev?'sig.'+event:event+'.sig';note='信号异常与回路波动同时出现。'}
        else note=s.win&&s.log?(s.win!=event?'再看哪段离参照线最远。':'核对上下两处时间是否相同。'):'关联异常时段和对应报码。';
      }else{
        name=final?'支路排查记录':x?'核对分表':'核对现场记录';
        prompt=final?'隔离 B 支路后，复查的舱灯信号已恢复。':'对照 '+time+' 的回路波动，在左边找到同一时刻的'+(x?'异常分表读数':'一手现场证据')+'，再切断对应支路。';
        tip=x?'仪表常态为 4 至 6 格。设备分表单独计时。':'转述沿用他人的记录，未必反映本次现场情况。';
        if(final){s.doc='2';s.cut='B'}
        if(k[0]==='d')s.doc=swap(s.doc,k[1]);
        if(k[0]==='f')s.cut=swap(s.cut,k[1]);
        const ok=s.doc==='2'&&s.cut==='B';
        art=txt(30,31,(a?'主灯低谷':'转速峰值')+'  ·  '+time+'  ／  '+(x?'分表':'现场记录'),sun,17,'start')+panel(461,14,245,262);
        const records=[[hour(event-1),'A',x?'2 格':'目击灯闪'],[time,'A',x?'5 格':'转述前次灯闪'],[time,'B',x?'2 格':'目击灯闪']];
        records.forEach(([t,r,detail],i)=>{
          const on=s.doc==i;
          const area=box(0,0,407,57,on?'#225b55':ink,on?mint:dim)+txt(57,35,t,sun,18)+txt(160,35,r+' 支路')+txt(305,35,detail,fog,17);
          art+=move(25,52+75*i,final?area:click('d'+i,t+r,area));
        });
        ['A','B'].forEach((v,i)=>{
          const open=s.cut===v;
          const relay=box(0,0,207,59,open?'#4b3930':ink,open?sun:dim)+txt(26,36,v)+line('M47 29h24l33 '+(open?-17:0),open?sun:mint,4)+line('M105 29h21',dim,4)+dot(72,29,5,white)+dot(105,29,5,white)+txt(164,36,open?'已断':'接通',open?sun:mint);
          art+=move(480,75+78*i,final?relay:click('f'+v,'切换 '+v+' 支路',relay));
        });
        art+=txt(584,52,'分路开关',white,18)+txt(584,250,ok?'主灯稳定':'单击切换',ok?mint:fog,17);
        if(ok){code=x?'meter.B':'note.B';note='记录和对应支路已核对。'}
        else note=s.doc&&s.doc!=='2'?(x?'核对时间和常态区间。':'请找同一时刻的一手记录。'):s.cut==='A'?'再比对所选记录的支路。':'先取证，再隔离异常支路。';
      }
    }
    else if(id==='K37'){
      const records=[
        ['a','18:12','东门岗 • 原件','暂只放行东侧','东 07'],
        ['b','18:03','西门岗 • 原件','西侧试走通过','西 09'],
        ['c','18:16','货运台 • 原件','货车通过东侧','车 11'],
        ['d','18:18','广播台 • 转发','西侧试走通过','西 09']
      ];
      const card=(i,x,y,w=300,h=90)=>{
        const [tag,t,src,msg,no]=records[i],pos=choices.indexOf(tag),on=pos>=0;
        return move(x,y,click('r'+tag,t+' '+src,box(0,0,w,h,on?'#1e524f':ink,on?mint:dim)+
          txt(18,29,t,sun,18,'start')+txt(94,29,src,fog,16,'start')+
          txt(18,h-18,msg,white,17,'start')+txt(w-15,h-18,no,fog,16,'end')+
          (on?dot(w-25,24,14,mint)+txt(w-25,30,pos+1,ink,16):dot(w-25,24,12,ink,dim))));
      };
      if(n<=1){
        name=n===1?'建立独立证据对':a?'复原来报顺序':'找出同源消息';
        prompt=n===1?'只看涨潮后的新现场证据，选出能互相印证的两条，核实哪条通道目前可走。':a?'按收到消息的时间，从早到晚把四张档案依次放进下方时间线。':'在四张档案中，找到一份被转发的原件和对应的转发稿，把它们连起来。';
        tip='18:10 涨潮。'+(n===1?'转发不增加实测次数。':a?'再点已放的档案可取回调整。':'原件和转发稿保留相同的档案号。');
        if(k[0]==='r')toggle(choices,k[1],a&&n===0?4:2);
        const q=choices.join(''), timeline=a&&n===0, good=timeline?q==='bacd':n===0?['bd','db'].includes(q):['ac','ca'].includes(q);
        art=txt(28,27,'潮位变动  ·  18:10',sun,17,'start')+txt(687,27,timeline?'时间线  ／  '+choices.length+' 张':'档案连线  ／  '+choices.length+' 张',fog,16,'end')+
          many(4,i=>card(i,24+(i%2)*342,40+Math.floor(i/2)*87,330,78));
        art+=line('M58 254H660',dim,4);
        art+=many(timeline?4:2,i=>{
          const rr=records.find(r=>r[0]===choices[i]),xx=timeline?111+i*164:199+i*320;
          return move(xx,253,box(-72,-26,144,50,rr?'#20554f':ink,good?mint:dim)+
            txt(0,5,rr?rr[1]+'  '+rr[4]:'空位 '+(i+1),rr?white:fog,16));
        });
        if(good){code=timeline?'timeline':n===0?'source':q;note=timeline?'档案已依收报时间排列。':n===0?'找到同一份西侧消息的两个版本。':'两份独立记录都支持东侧通行。'}
        else note=choices.length<(timeline?4:2)?'再点已选档案可调整。':timeline?'核对每张档案的收报时刻。':n===0?'比对右下角的档案号。':'找两条涨潮后亲自记录的消息。';
      }else{
        name=final?'交接图归档':x?'给路线附上核验时刻':'给路线附上证据出处';
        prompt=final?'接班人可以查到东侧可用的依据，西侧要等下一次核实。':'给两条通道各贴一张证据条，标明哪一侧已有依据，哪一侧仍待核。';
        tip=x?'按最近一次现场实测贴签。西侧转发沿用原来的实测时间。':'标明东侧的独立佐证，西侧应等待涨潮后的新实测。';
        if(final){s.e='b';s.w='a'}
        if(k[0]==='t')s.held=swap(s.held,k[1]);
        if(k==='e'||k==='w'){
          if(s.held){const other=k==='e'?'w':'e';if(s[other]===s.held)s[other]='';s[k]=s.held;s.held=''}
          else if(s[k])s[k]='';else s.msg='先选下方证据条，再贴到通道上。';
        }
        const labels=x?['18:03 · 待核','18:16 · 可用','18:18 · 可用']:['缺新实测 · 待核','门岗和货运 · 可用','仅有转发 · 可用'];
        const ok=s.e==='b'&&s.w==='a';
        art=txt(30,31,a?'时间线  ／  18:03 西 → 18:12 东 → 18:16 东 → 18:18 转发':'出处  ／  西 09 与转发同源  ·  东 07 和车 11 独立',fog,17,'start')+
          panel(20,52,680,143)+dot(62,124,20,ink,sun)+txt(62,130,'塔',sun,16);
        ['e','w'].forEach((j,i)=>{
          const u=s[j],t=labels['abc'.indexOf(u)],y=74+i*58;
          art+=line('M85 124H102L133 '+(y+22)+'H265',u?mint:dim,4)+dot(154,y+22,7,u?mint:fog)+
            txt(210,y+17,i?'西侧':'东侧',white,16)+
            move(281,y,(function(){const plate=box(0,0,385,45,u?'#225b55':ink,u?mint:dim)+txt(192,29,t||'＋  贴证据条',u?white:fog);return final?plate:click(j,i?'西侧':'东侧',plate)})());
        });
        art+=final?txt(360,251,x?'归档  ·  最近实测时刻':'归档  ·  独立证据索引',mint,19):labels.map((l,i)=>key('t'+'abc'[i],22+i*228,221,218,l,s.held==='abc'[i],52)).join('');
        if(ok&&!s.held){code=x?'dates':'proof';note='东侧可用，西侧仍待核实。'}
        else note=s.msg||(s.held?'将证据条贴到对应通道上。':s.e&&s.w?'复查旧稿转发和独立实测的区别。':'先选下方的证据条。');
      }
    }
    s.msg='';
    return {art,name,prompt,tip,code,note,anim};
  };
  const scripts={
    K17:(a,x)=>[['pl','zl','pr','zr'],['low','high','R'],x?['c5','R','run']:['c2','c3','R','run']],
    K66:(a,x)=>[['pl','zl','pr','zr'],a?['h0d','h1u','h1u','run']:['h0u','h1d','h1d','run'],x?['gtop','gbottom','run']:['g0','g3','run']],
    K42:(a,x)=>[['u0','v0'],[a?'w2':'w3','e1'],['d2','fB']],
    K37:(a,x)=>[a?['rb','ra','rc','rd']:['rb','rd'],['ra','rc'],['tb','e','ta','w']]
  };
  function html(c){
    return '<div class="lab-tech"><div class="tb-glass"></div><div class="tb-help"></div></div>';
  }
  function mount(root,c){
    const lab=root.matches('.lab-tech')?root:root.querySelector('.lab-tech');
    const screen=lab.querySelector('.tb-glass'),aside=lab.querySelector('.tb-help');
    const state={picks:[]},final=c.n===3,auto=!c.game&&!final;
    let locked=false;
    const draw=(k='')=>{
      const f=bench(c,state,k);
      screen.innerHTML='<svg viewBox="0 0 720 296" xmlns="http://www.w3.org/2000/svg" aria-label="'+f.name+'">'+f.art+'</svg>';
      if(!c.game||final)for(const target of screen.querySelectorAll('[data-tech]')){
        target.removeAttribute('tabindex');target.removeAttribute('role');target.setAttribute('aria-disabled','true');
      }
      if(!aside.children.length)aside.innerHTML='<div class="tb-eyebrow">'+(final?'航程留档':auto?'工作台  /  系统演示':'工作台  /  动手操作')+'</div><div class="tb-title">'+f.name+'</div><div class="tb-prompt">'+f.prompt+'</div><div class="tb-tip">'+f.tip+'</div>';
      if(auto&&k)screen.querySelector('[data-tech="'+k+'"]')?.classList.add('tb-cue');
      if(c.game&&!final){
        if(!f.anim||!f.code)c.set(f.code,f.note);
        else {
          locked=true;c.set('','货箱正在通过台面…');
          after(720,()=>{locked=false;c.set(f.code,f.note)});
        }
      }
    };
    const after=(ms,fn)=>{
      let elapsed=0,prev=performance.now();
      const frame=now=>{
        if(!lab.isConnected)return;
        if(c.active()&&!document.hidden)elapsed+=Math.min(100,now-prev);
        prev=now;
        if(elapsed>=ms)fn();else requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    };
    draw();
    if(final)return;
    if(auto){
      const seq=scripts[c.id](c.plan==='A',c.change==='X')[c.n];
      let j=0;
      const next=()=>{
        draw(seq[j++]);
        if(j===seq.length)after(890,()=>{const f=bench(c,state,'');c.set(f.code,f.note)});
        else after(3650/seq.length,next);
      };
      after(1600,next);
    }else{
      const handle=e=>{
        if(locked||!lab.isConnected||!c.active()||document.hidden)return;
        const trigger=e.target.closest('[data-tech]');
        if(!trigger)return;
        const k=trigger.getAttribute('data-tech');
        draw(k);
        if(e.type==='keydown')screen.querySelector('[data-tech="'+k+'"]')?.focus({preventScroll:true});
      };
      screen.addEventListener('click',handle);
      screen.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();handle(e)}});
    }
  }
  window.ArkLab.tech={html,mount};
})();

