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
        name=a?'接好两个电量表':'把电池放到测试台上';
        prompt=a?'先点上面的电量表，再点下面同一侧的插座。左右都要接好。':'先点上面的电池，再点下面同一侧的插座。两块电池都要放好。';
        tip='左边接左边，右边接右边。再点一次插座就能取下。';
        if(k.startsWith('p')&&!choices.includes(k[1]))s.held=swap(s.held,k[1]);
        if(k.startsWith('z')){
          if(choices.includes(k[1])){toggle(choices,k[1]);s.held=''}
          else if(s.held===k[1]){choices.push(s.held);s.held=''}
          else s.msg=s.held?'左右接反了。请点同一侧的插座。':'先选上方的'+(a?'电量表':'电池')+'，再点下面的插座。';
        }
        art=txt(26,31,a?'两个电量表':'主灯电池',sun,17,'start')+txt(26,170,a?'检测插座':'测试台',sun,17,'start');
        ['l','r'].forEach((p,i)=>{
          const u=188+i*230,j=choices.includes(p),sel=s.held===p,mark=i?'右':'左';
          const head=a?box(44,12,77,49,ink,sel?mint:sun,20,3)+dot(82,37,17,rail,sun)+dot(82,37,9,sun)+line('M82 60v15',sun,5):move(49,10,cell(mark));
          art+=move(u,11,click('p'+p,mark+(a?'电量表':'电池'),box(0,0,164,110,sel?'#20554f':ink,sel?mint:dim,10)+(!j?head:tick(75,47))+txt(82,96,j?'已装入':mark+(a?'电量表':'电池'),sel?mint:fog)))+
            line('M'+(u+82)+' 126v25m-6 -6l6 6 6 -6',j?mint:dim)+move(u,160,click('z'+p,mark+'侧插座',patch(j,mark,mark+'侧插座')));
        });
        if(choices.length===2){code=choices.join('');note='两边都接好了，可以开始测试。'}
        else note=s.msg||(s.held?'点下方同一侧的插座。':'先选上方的'+(a?'电量表':'电池')+'，两边都要接好。');
      }else if(n===1){
        name=a?'开灯检查电量':'用测试灯检查电量';
        prompt='下方两个开灯按钮各点一次。看右边的两次记录，再到左边点电量下降的那一行。';
        tip='电池正常时，两次都应显示 5 格。';
        const loads=a?['小灯','主灯']:['一盏灯','两盏灯'];
        if(k==='low'||k==='high'){s.load=k;if(!choices.includes(k)){choices.push(k);s.mark=''}}
        if(k==='L'||k==='R')s.mark=swap(s.mark,k);
        art=panel(12,10,696,204)+txt(32,39,a?'船上的灯':'测试台的灯',sun,17,'start')+
          txt(451,39,'测试记录',fog,17,'start')+line('M431 31v159');
        ['L','R'].forEach((p,i)=>{
          const v=s.load?(i&&s.load==='high'?2:5):0, y=56+i*76, chosen=s.mark===p;
          art+=move(30,y,click(p,i?'右侧':'左侧',box(0,0,380,63,chosen?'#23574e':ink,chosen?mint:dim)+
            txt(46,38,i?'右侧':'左侧',chosen?mint:white)+move(93,22,reading(v))+txt(248,39,v?v+' 格':'—',v===2?sun:mint,18)+
            dot(338,31,16,ink,chosen?mint:dim)+(chosen?tick(330,33):'')));
          const seen=choices.includes(['low','high'][i]);
          art+=txt(450,y+16,loads[i],sun,16,'start')+txt(450,y+46,seen?'左 5 格    ／    右 '+(i?2:5)+' 格':'还没开灯',seen?white:dim,18,'start');
        });
        art+=key('low',95,232,240,'点亮'+loads[0],s.load==='low')+key('high',385,232,240,'点亮'+loads[1],s.load==='high');
        if(choices.length===2&&s.mark==='R'){code=choices.join('.')+'.R';note='用电更多时，右边只有 2 格电。'}
        else note=choices.length<2?'下方的两个开灯按钮都要点一次。':s.mark==='L'?'左边两次都是 5 格，看看另一边。':'比较两次记录，点电量下降的那一行。';
      }else{
        if(final){s.side='R';s.tested=true;s.picks=answers[2].split('.')[0].split('')}
        name=final?'主灯修好了':x?'换一块大电池':'选两块小电池';
        prompt=final?(a?'开主灯时，右边的电池电量不够。':'开两盏测试灯时，右边的电池电量不够。')+'换好后，两边都是 5 格，主灯不再闪了。':(x?'先在下方选一块电量合适的电池。':'先在下方选两块电池，两个数字加起来要等于 5。')+'再点上方要换电池的那一侧。最后点「试开主灯」。';
        tip=final?'下方还能看到剩下的备用电池。':'左右两边各要 5 格。选错了，再点一次就能取消。';
        if(k.startsWith('c')){toggle(s.picks,k[1],x?1:2);s.tested=false}
        if(k==='L'||k==='R'){s.side=swap(s.side,k);s.tested=false}
        const sum=s.picks.reduce((v,q)=>v+Number(q),0);
        if(k==='run')s.tested=true;
        const ok=s.side==='R'&&sum===5&&s.picks.length===(x?1:2);
        for(const [i,side] of ['L','R'].entries()){
          const chosen=s.side===side, v=chosen&&sum?sum:(i?2:5);
          const loaded=chosen&&s.picks.length>0;
          const drawing=panel(0,0,205,145)+txt(102,30,(i?'右':'左')+'侧  ·  '+(loaded?'换好后':'原电池'),chosen?mint:fog)+
            (loaded?s.picks.map((q,j)=>move(102-(s.picks.length*70-6)/2+j*70,42,cell(q))).join(''):move(70,42,cell(i?'2':'5',!i)))+
            (s.tested?move(52,114,reading(v)):txt(102,130,chosen?'已选中':game?'点此更换':'原来的电池',chosen?mint:fog,15));
          art+=move(i?493:22,10,final?drawing:click(side,i?'更换右侧':'更换左侧',drawing));
        }
        const lit=s.tested&&ok;
        art+=line('M230 88H493',lit?mint:dim,4)+dot(360,66,47,ink,dim)+dot(360,65,36,lit?sun:rail,lit?white:dim)+dot(350,55,10,lit?white:fog)+
          (final?txt(360,144,'主灯亮了',mint,18):key('run',277,119,166,'试开主灯',lit));
        art+=panel(23,172,675,109)+txt(40,209,x?'备用大电池':'备用小电池',sun,17,'start')+txt(40,242,'需要 5 格',fog,16,'start');
        (x?['4','5','6']:['1','2','3','4']).forEach((q,i)=>{
          const installed=s.picks.includes(q);
          const part=box(0,0,100,83,installed?'#20554f':ink,installed?mint:dim)+move(18,10,cell(q,!installed));
          art+=move(185+i*127,185,final?(installed?txt(50,47,'已装入',mint):part):click('c'+q,q+' 格电池',part));
        });
        if(ok&&s.tested){code=s.picks.join('')+'.R';note='左右各 5 格，主灯亮了。'}
        else note=!s.picks.length?'先点下方的备用电池。':!s.side?'点上方需要换电池的一侧。':!s.tested?'点「试开主灯」，看两边是不是各有 5 格。':s.side!=='R'?'换错边了。请找出原来只有 2 格的那一侧。':'请重新选电池，换上后必须正好有 5 格。';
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
      const parts=a?['滚筒 · 短','滚筒 · 长']:['传送带 · 入口','传送带 · 出口'];
      if(n===0){
        name=a?'装好两节滚筒':'接好两段传送带';
        prompt=a?'先点下方的滚筒，再点上方标有相同字样的缺口。长、短滚筒各装一节。':'先点下方的传送带，再点上方标有相同字样的缺口。入口和出口各装一段。';
        tip='货箱从左往右走。点一下装好的零件就能拆下来。';
        if(k.startsWith('p')&&!choices.includes(k[1]))s.held=swap(s.held,k[1]);
        if(k.startsWith('z')){
          if(choices.includes(k[1])){toggle(choices,k[1]);s.held=''}
          else if(s.held===k[1]){choices.push(s.held);s.held=''}
          else s.msg=s.held?'这个位置不合适，再看看缺口上的字。':'先点下面的零件。';
        }
        art=move(15,57,module(146,true,''))+move(554,57,module(146,true,''))+txt(87,40,'进货  →',sun)+txt(620,40,'→  出口',sun)+
          line('M48 114h629M48 122h629',dim,4)+txt(30,178,'备用零件',sun,17,'start');
        ['l','r'].forEach((p,i)=>{
          const u=175+i*190,j=choices.includes(p),sel=s.held===p;
          art+=move(u,12,click('z'+p,parts[i]+'位置',txt(86,20,parts[i].split(' · ')[1],j?mint:fog)+
            box(0,27,170,69,ink,j?mint:dim)+
            (j?move(8,40,module(154,a,'')):txt(85,70,'＋',white,25))))+
            move(366-i*190,166,click('p'+p,parts[i],box(0,0,170,108,sel?'#20554f':ink,sel?mint:dim)+
              (j?txt(85,60,'已装入',mint):move(12,18,module(146,a,parts[i])))));
        });
        if(choices.length===2){code=choices.join('');note='两段都装好了。'}
        else note=s.msg||(s.held?'再点要装入的缺口。':'先点下面的零件，再点上面的缺口。');
      }else if(n===1){
        name='调平后试送空箱';
        prompt='点「升起」或「降下」，把两段都调到 0 格。再点「试送空箱」，看箱子往哪儿走。';
        tip='0 格表示和两端一样高。正数表示太高，负数表示太低。';
        if(!s.level)s.level=a?[1,-2]:[-1,2];
        if(/^h/.test(k)){const i=+k[1];s.level[i]=Math.max(-2,Math.min(2,s.level[i]+(k[2]==='u'?1:-1)));s.tested=false}
        if(k==='run')s.tested=true;
        const even=s.level.every(q=>q===0),pass=even&&s.tested;
        art=txt(27,31,'从侧面看传送台',fog,17,'start')+txt(690,31,pass?'到出口时偏了':'目标高度  0 格',pass?sun:fog,17,'end')+
          move(12,112,module(153,true,''))+move(555,112,module(153,true,''))+
          line('M14 108H706',sun,2,'8 5')+line('M15 195h685',dim,4);
        s.level.forEach((v,i)=>{
          let xx=177+i*187;
          art+=move(xx,112-v*17,module(177,a,''))+txt(xx+88,57,(v>0?'+':'')+v+' 格',v===0?mint:sun,18)+
            key('h'+i+'u',xx,208,85,'升起')+key('h'+i+'d',xx+90,208,85,'降下');
        });
        if(pass)art+=txt(40,181,'从上往下看',fog,15,'start')+line('M138 177H663',fog,1,'5 4')+line('M138 177H477L651 165',sun,3)+dot(651,165,5,sun);
        art+=key('run',555,204,152,'试送空箱',pass,48)+
          '<g class="'+(pass?'tb-send':'')+'" transform="translate('+(pass?'628 65':'52 65')+')">'+crate()+'</g>';
        if(pass){code=(a?'roller':'belt')+'.level';note='空箱通过了，但快到出口时偏向一边。';anim=true}
        else note=s.tested?'还没调平，请看两段上面的数字。':'两段都调到 0 格后，点「试送空箱」。';
      }else{
        name=final?'补给又能送上船了':x?'用挡板防止箱子跑偏':'在托盘两边放箱子';
        prompt=final?'箱子沿着传送台中间走，顺利到了出口。':x?'分别点上、下两块挡板，让它们靠近中间的黄线。再点「试送货箱」。':'在左边四个空位中，选黄线上下各一个。两箱离黄线要一样远。再点「试送货箱」。';
        tip=final?(a?'每节滚筒都能单独更换。':'两段传送带接在一起，箱子不会卡在接头处。'):x?'绿色虚线是挡板要到的位置。再点一下就能移回去。':'两个箱子一样重。都放内侧或都放外侧都行。再点一下可以取走。';
        if(final){s.tested=true;s.picks=x?['top','bottom']:answers[2]==='outer'?['0','3']:['1','2']}
        if(k==='run')s.tested=true;
        if(k.startsWith('g')){toggle(s.picks,k.slice(1));s.tested=false}
        const p=s.picks,ok=x?p.length===2:p.length===2&&(+p[0])+(+p[1])===3,pass=s.tested&&ok;
        art=panel(12,8,696,274)+txt(36,34,'从上往下看  ·  '+(a?'两节滚筒':'两段传送带'),fog,16,'start')+
          box(38,53,496,191,ink,dim)+many(16,i=>box(41+i*31,58,a?25:29,181,a?'#2d4a52':'#243e4a',dim,a?12:3))+
          line('M41 148h490',sun,2,'6 4');
        if(x){
          for(let j=0;j<2;j++){
            let which=j?'bottom':'top',inset=p.includes(which),top=(j?196:60)+(inset?(j?-37:37):0);
            const bar=box(58,top,458,39,inset?'#215e57':'#1a3b4c',inset?mint:sun,8)+txt(280,top+25,(j?'下':'上')+'挡板'+(inset?'  ·  已就位':j?'  ↑':'  ↓'),white,16);
            art+=line('M45 '+(j?180:117)+'h480',mint,2,'8 4')+(final?bar:click('g'+which,j?'下挡板':'上挡板',bar));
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
        art+=txt(621,109,pass?'试送成功':'中线  ←',pass?mint:sun)+(final?txt(621,170,'补给已送达',white,18):key('run',557,143,128,'试送货箱',pass,48));
        if(pass){code=x?'guide':p.includes('0')?'outer':'inner';note='箱子从中间通过，到达了出口。';anim=!final}
        else note=s.tested?(x?'两块挡板都要移到绿色虚线处。':'上下各放一箱，两箱离黄线要一样远。'):'调整好后点「试送货箱」。';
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
        const label=a?['第一次闪光','第二次闪光']:['启动','停止'];
        name=a?'按闪光时间对准两张图':'按启动或停机时间对准两张图';
        prompt='船上和设备上的时钟不同步。先点上图的一个按钮，再点下图里文字相同的按钮。';
        tip='选一对就够了。两张图对齐后，就能比较同一时刻的记录。';
        if(k)s[k[0]]=swap(s[k[0]],k[1]);
        const good=s.u&&s.v&&s.u===s.v;
        art=txt(30,24,'船上的时钟',sun,16,'start')+txt(30,166,a?'主灯亮度':'电机转速',mint,16,'start');
        for(let r=0;r<2;r++){
          let xx=r&&!good?(a?129:43):85,yy=r?171:36,src=r?'v':'u';
          art+=move(xx,yy,box(-17,0,564,112,ink,dim)+many(5,i=>line('M'+i*132+' 7v96','#365762',1))+
            move(0,54,wave(r))+label.map((q,i)=>key(src+i,58+i*322,65,100,q,s[src]===String(i),39)).join(''));
        }
        if(good){code=+s.u?(a?'moon':'stop'):(a?'sun':'start');note='上下两份记录的时间对齐了。'}
        else note=s.u&&s.v?'上下两个按钮的名字要一样。':'在上下两图中各选一个同名按钮。';
      }else if(n===1){
        name='对照报警时间';
        prompt='在上图点绿线离虚线最远的那一分钟，再点下方同一时间的值班记录。';
        tip='虚线表示平时的水平。绿线离它越远，变化就越大。';
        if(k.startsWith('w')){s.win=swap(s.win,k[1]);s.rev=!!s.log;}
        if(k.startsWith('e')){s.log=swap(s.log,k[1]);s.rev=!s.win;}
        const log=[a?3:1,event,4],ok=s.win==event&&s.log==='1';
        art=txt(33,26,a?'主灯亮度':'电机转速',fog,17,'start')+
          panel(20,36,680,105)+many(4,i=>box(86+i*132,44,129,85,s.win==i+1?'#225b55':ink,s.win==i+1?mint:dim,5))+
          line('M87 82H615',fog,1,'4 5')+move(86,82,wave(true))+
          many(4,i=>click('w'+(i+1),hour(i+1),box(86+i*132,45,129,83,'transparent','transparent')+txt(150+i*132,a?66:119,hour(i+1),s.win==i+1?mint:white,16)))+
          txt(30,174,'值班记录',fog,17,'start');
        if(s.win&&s.log)art+=line('M'+(18+s.win*132)+' 132V147H'+(136+s.log*224)+'V196',ok?mint:sun,3);
        art+=log.map((t,i)=>move(28+i*224,193,click('e'+i,'记录 '+hour(t),box(0,0,210,80,s.log==i?'#225b55':ink,s.log==i?mint:dim)+txt(105,30,hour(t),sun,20)+txt(105,59,['开始检查','线路报警','检查结束'][i],white,16)))).join('');
        if(ok){code=s.rev?'sig.'+event:event+'.sig';note='这时的变化正好和报警时间对上了。'}
        else note=s.win&&s.log?(s.win!=event?'看看哪一段的绿线离虚线最远。':'请选和上图同一分钟的记录。'):'上面点变化最大的一分钟，下面点对应记录。';
      }else{
        name=final?'找到了故障线路':x?'查两条线路的读数':'查值班员看到了什么';
        prompt=final?'断开 B 线后，方舟的主灯不再闪了。':!game?'报警时间是 '+time+'。系统根据'+(x?'当时的异常读数':'当时值班员亲眼看到的情况')+'，断开出问题的线路。':'报警时间是 '+time+'。先在左边选出'+(x?'当时的异常读数':'当时值班员亲眼看到的情况')+'，再点右边对应的开关，断开这条线。';
        tip=x?'正常读数是 4 到 6 格。只看报警那一分钟的记录。':'每条线都有指示灯。只看报警时的现场记录，别人转述的不算。';
        if(final){s.doc='2';s.cut='B'}
        if(k[0]==='d')s.doc=swap(s.doc,k[1]);
        if(k[0]==='f')s.cut=swap(s.cut,k[1]);
        const ok=s.doc==='2'&&s.cut==='B';
        art=txt(30,31,(a?'主灯变暗':'电机加速')+'  ·  '+time+'  ／  '+(x?'仪表读数':'现场记录'),sun,17,'start')+panel(461,14,245,262);
        const records=[[hour(event-1),'A',x?'2 格':'亲眼看见灯闪'],[time,'A',x?'5 格':'听说上次灯闪'],[time,'B',x?'2 格':'亲眼看见灯闪']];
        records.forEach(([t,r,detail],i)=>{
          const on=s.doc==i;
          const area=box(0,0,407,57,on?'#225b55':ink,on?mint:dim)+txt(57,35,t,sun,18)+txt(160,35,r+' 线')+txt(305,35,detail,fog,17);
          art+=move(25,52+75*i,final?area:click('d'+i,t+r,area));
        });
        ['A','B'].forEach((v,i)=>{
          const open=s.cut===v;
          const relay=box(0,0,207,59,open?'#4b3930':ink,open?sun:dim)+txt(26,36,v)+line('M47 29h24l33 '+(open?-17:0),open?sun:mint,4)+line('M105 29h21',dim,4)+dot(72,29,5,white)+dot(105,29,5,white)+txt(164,36,open?'已断开':'接通',open?sun:mint);
          art+=move(480,75+78*i,final?relay:click('f'+v,'切换 '+v+' 线',relay));
        });
        art+=txt(584,52,'线路开关',white,18)+txt(584,250,ok?'主灯亮了':'单击切换',ok?mint:fog,17);
        if(ok){code=x?'meter.B':'note.B';note='已断开 B 线，主灯不再闪了。'}
        else note=s.doc&&s.doc!=='2'?(x?'请找报警那一分钟超出 4 到 6 格的读数。':'请找报警那一分钟亲眼看到的情况。'):s.cut==='A'?'请看记录里写的是 A 线还是 B 线。':'先选左边的记录，再点右边的开关。';
      }
    }
    else if(id==='K37'){
      const records=[
        ['a','18:12','东门岗 • 现场','东边有人走通了','东 07'],
        ['b','18:03','西门岗 • 现场','西边有人走通了','西 09'],
        ['c','18:16','货运台 • 现场','货车从东边通过','车 11'],
        ['d','18:18','广播台 • 转发','西边有人走通了','西 09']
      ];
      const card=(i,x,y,w=300,h=90)=>{
        const [tag,t,src,msg,no]=records[i],pos=choices.indexOf(tag),on=pos>=0;
        return move(x,y,click('r'+tag,t+' '+src,box(0,0,w,h,on?'#1e524f':ink,on?mint:dim)+
          txt(18,29,t,sun,18,'start')+txt(94,29,src,fog,16,'start')+
          txt(18,h-18,msg,white,17,'start')+txt(w-15,h-18,no,fog,16,'end')+
          (on?dot(w-25,24,14,mint)+txt(w-25,30,pos+1,ink,16):dot(w-25,24,12,ink,dim))));
      };
      if(n<=1){
        name=n===1?'哪边现在能走？':a?'把四条消息按时间排好':'找到原消息和转发消息';
        prompt=n===1?'涨潮后哪条路还能走？选两条来自不同地点的现场消息，两条都要说同一条路能走。':a?'按时间从早到晚，依次点这四条消息。下方会显示你选的顺序。':'有一条消息被转发了。点出原消息和转发的那条消息，下方会显示你的选择。';
        tip='18:10 涨潮。'+(n===1?'转发旧消息不代表有人重新去过现场。':a?'再点一次选中的消息可以取消。':'原消息和转发消息右下角的编号相同。');
        if(k[0]==='r')toggle(choices,k[1],a&&n===0?4:2);
        const q=choices.join(''), timeline=a&&n===0, good=timeline?q==='bacd':n===0?['bd','db'].includes(q):['ac','ca'].includes(q);
        art=txt(28,27,'18:10 涨潮',sun,17,'start')+txt(687,27,timeline?'已排序  '+choices.length+' 条':'已选  '+choices.length+' 条',fog,16,'end')+
          many(4,i=>card(i,24+(i%2)*342,40+Math.floor(i/2)*87,330,78));
        art+=line('M58 254H660',dim,4);
        art+=many(timeline?4:2,i=>{
          const rr=records.find(r=>r[0]===choices[i]),xx=timeline?111+i*164:199+i*320;
          return move(xx,253,box(-72,-26,144,50,rr?'#20554f':ink,good?mint:dim)+
            txt(0,5,rr?rr[1]+'  '+rr[4]:'空位 '+(i+1),rr?white:fog,16));
        });
        if(good){code=timeline?'timeline':n===0?'source':q;note=timeline?'四条消息已经按时间排好了。':n===0?'两条消息说的是同一件事，只有一次现场记录。':'门岗和货运台都确认东边能走。'}
        else note=choices.length<(timeline?4:2)?'点消息选中，再点一次取消。':timeline?'看看四条消息的时间，是从早到晚吗？':n===0?'看看两条消息右下角的编号是否相同。':'找出 18:10 后两条来自现场的消息。';
      }else{
        name=final?'接班人拿到了路线图':x?'标出最后去现场查看的时间':'标出消息来源';
        prompt=final?'接班的人知道东边能走，西边还没确认。':'先点下方的一张标签，再点图上的东侧或西侧。每边各贴一张，剩下一张不用。';
        tip=x?'看每条路最后一次有人到现场查看的时间。转发时间不算。':'看看哪边有两个地方发来的现场消息，哪边还缺涨潮后的消息。';
        if(final){s.e='b';s.w='a'}
        if(k[0]==='t')s.held=swap(s.held,k[1]);
        if(k==='e'||k==='w'){
          if(s.held){const other=k==='e'?'w':'e';if(s[other]===s.held)s[other]='';s[k]=s.held;s.held=''}
          else if(s[k])s[k]='';else s.msg='先点下面的标签，再点东侧或西侧。';
        }
        const labels=x?['18:03 · 还没确认','18:16 · 能走','18:18 · 能走']:['没新消息 · 还没确认','门岗和货运台 · 能走','只有转发 · 能走'];
        const ok=s.e==='b'&&s.w==='a';
        art=txt(30,31,a?'消息顺序  ·  18:03 西 → 18:12 东 → 18:16 东 → 18:18 转发':'西边 18:03 的消息被转发了。东边 18:12 和 18:16 各有一条现场消息。',fog,17,'start')+
          panel(20,52,680,143)+dot(62,124,20,ink,sun)+txt(62,130,'塔',sun,16);
        ['e','w'].forEach((j,i)=>{
          const u=s[j],t=labels['abc'.indexOf(u)],y=74+i*58;
          art+=line('M85 124H102L133 '+(y+22)+'H265',u?mint:dim,4)+dot(154,y+22,7,u?mint:fog)+
            txt(210,y+17,i?'西侧':'东侧',white,16)+
            move(281,y,(function(){const plate=box(0,0,385,45,u?'#225b55':ink,u?mint:dim)+txt(192,29,t||'＋  贴标签',u?white:fog);return final?plate:click(j,i?'西侧':'东侧',plate)})());
        });
        art+=final?txt(360,251,x?'已标出最后去现场查看的时间':'已标出消息来源',mint,19):labels.map((l,i)=>key('t'+'abc'[i],22+i*228,221,218,l,s.held==='abc'[i],52)).join('');
        if(ok&&!s.held){code=x?'dates':'proof';note='东边能走，西边还没确认。'}
        else note=s.msg||(s.held?'点东侧或西侧贴上标签。':s.e&&s.w?'检查一下，别把转发的旧消息当成新消息。':'先点下面的标签。');
      }
    }
    if(!game&&!final){
      // Keep the same task information, but describe what to watch instead of
      // asking a participant to click controls disabled during playback.
      const demo={
        K17:[
          a?'系统把左右两个电量表各接到对应的插座上。':'系统把两块电池放到测试台上，左右位置不变。',
          '系统分两次开灯。看看右边的测试记录，哪边的电量下降了？',
          (x?'系统选一块 5 格的电池，':'系统选两块电池，合起来正好 5 格，')+'换掉电量不足的电池，再试开主灯。'
        ],
        K66:[
          a?'系统按「长」和「短」的标记，把两节滚筒装进对应的缺口。':'系统把两段传送带分别装在入口和出口。',
          '系统把两段都调到 0 格，再试送空箱。看看箱子到出口时往哪儿走。',
          x?'系统把两块挡板移到绿色虚线处，再试送货箱。':'系统把两箱同样重的货放在黄线两边，离黄线一样远，再试送一次。'
        ],
        K42:[
          '船上和设备上的时钟不同步。系统在上下两张图中各选一个文字相同的按钮，对准时间。',
          '请看上图绿线离虚线最远的那一分钟。系统会找出下面时间相同的记录。',
          prompt
        ],
        K37:[
          a?'系统会按发送时间把四条消息从早到晚排好。顺序显示在下方。':'系统在四条消息里找出原消息和转发的那一条。两条消息都会显示在下方。',
          '涨潮后，哪边还能走？系统找出两条来自不同地方、能证明同一条路可走的新消息。',
          '系统给东、西两边各贴一张标签，标明哪边能走，哪边还要查。'
        ]
      };
      prompt=demo[id][n];
      if(id==='K17')tip=['左边接左边，右边接右边。',tip,'左右两边各要 5 格。'][n];
      if(id==='K66')tip=['货箱要从左边送到右边。','0 格表示和两端一样高。正数表示太高，负数表示太低。',x?'两边的挡板可以防止箱子跑偏。':'两箱货可以都放内侧，也可以都放外侧。'][n];
      if(id==='K37'&&n===0&&a)tip='18:10 涨潮，之前能走的路可能被淹了。';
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
      if(!aside.children.length)aside.innerHTML='<div class="tb-eyebrow">'+(final?'完成结果':auto?'系统演示  ·  只需观看':'请动手试试')+'</div><div class="tb-title">'+f.name+'</div><div class="tb-prompt">'+f.prompt+'</div><div class="tb-tip">'+f.tip+'</div>';
      if(auto&&k)screen.querySelector('[data-tech="'+k+'"]')?.classList.add('tb-cue');
      if(c.game&&!final){
        if(!f.anim||!f.code)c.set(f.code,f.note);
        else {
          locked=true;c.set('','正在试送货箱…');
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
  // Draw a confirmed board from the saved answer only. No live controls,
  // timers, task callbacks or inferred retries are used in the review.
  function snapshot(c,code){
    if(!c || typeof code!=='string' || !code || !Array.isArray(c.valid) || !c.valid.includes(code))return '';
    const {id,n,plan,change}=c;
    if(![0,1,2].includes(n) || !['A','B'].includes(plan) ||
       (n===2&&!['X','Y'].includes(change)) || !Object.hasOwn(scripts,id))return '';
    const state={picks:[]};
    let overlay='';
    if((id==='K17'||id==='K66')&&n===0){
      state.picks=[...code];
      // Both positions end up filled. Mark their recorded order.
      overlay=state.picks.map((side,i)=>{
        const x=(id==='K17'?207:195)+(side==='r'?(id==='K17'?230:190):0);
        const y=id==='K17'?31:55;
        return dot(x,y,12,mint)+txt(x,y+5,i+1,ink,15);
      }).join('');
    }else if(id==='K17'){
      if(n===1){
        state.picks=code.split('.').slice(0,2);
        state.mark='R';state.load=state.picks[1];
      }else{
        state.picks=[...code.split('.')[0]];
        state.side='R';state.tested=true;
      }
    }else if(id==='K66'){
      state.tested=true;
      if(n===1)state.level=[0,0];
      else state.picks=code==='guide'?['top','bottom']:code==='outer'?['0','3']:['1','2'];
    }else if(id==='K42'){
      if(n===0)state.u=state.v=code==='moon'||code==='stop'?'1':'0';
      else if(n===1){
        state.win=plan==='A'?'2':'3';state.log='1';state.rev=code.startsWith('sig.');
        // Highlight the last confirmed match in the pair.
        overlay=state.rev?tick(56+Number(state.win)*132,57):tick(432,216);
      }else{state.doc='2';state.cut='B'}
    }else if(id==='K37'){
      if(n===0)state.picks=[...(plan==='A'?'bacd':'bd')];
      else if(n===1)state.picks=[...code];
      else{state.e='b';state.w='a'}
    }
    const f=bench(c,state,'');
    if(f.code!==code)return '';
    let art=f.art.replace(/<g class="tb-key [^>]*>/g,'<g>').replace(/ class="tb-(send|slide|cruise)"/g,'');
    if(id==='K37'&&n===0&&code==='source'){
      // This answer encodes the two sources as an unordered pair.
      for(const i of [1,2])art=art.replace(txt(305,30,i,ink,16),tick(297,25).replace(mint,ink));
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 296" role="img" aria-label="'+
      f.name+'"><rect width="720" height="296" fill="#0a2330"/>'+art+overlay+'</svg>';
  }
  window.ArkLab.tech={html,mount,snapshot};
})();
