// Local, reversible work surfaces. A submitted code describes the artifact itself.
// The same drawing functions replay each demonstration and the final work.
(() => {
  const mint="#76edd2", gold="#ffcb81", rose="#ffad94", white="#e5f6f4", muted="#adc9d0", ink="#102c37", edge="#396270";
  const R=(x,y,w,h,c=ink,stroke=edge,r=8)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'" stroke="'+stroke+'"/>';
  const C=(x,y,r,c,stroke='none',sw=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>';
  const T=(x,y,t,c=white,k=16,b=600,anchor='middle')=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" font-size="'+k+'" font-weight="'+b+'" text-anchor="'+anchor+'">'+t+'</text>';
  const L=(d,c=muted,w=2,dash='')=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-dasharray="'+dash+'" stroke-linecap="round" stroke-linejoin="round"/>';
  const P=(d,c)=>'<path d="'+d+'" fill="'+c+'"/>';
  const group=(x,y,s)=>'<g transform="translate('+x+' '+y+')">'+s+'</g>';
  const each=(arr,f)=>arr.map(f).join("");
  function tap(code,label,x,y,w,h,body,enabled,focus) {
    if(!enabled)return body;
    return '<g data-craft="'+code+'" '+(enabled===1?'role="button" tabindex="0"':'')+' aria-label="'+label+'" class="c-pick'+(focus===code?' c-spot':'')+'">'+body+
     '<rect class="c-area" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="7"/></g>';
  }
  function palette(state,items,enable,multi=false){
    const on=key=>multi?state.v.includes(key):state.tool===key;
    return '<div class="c-tools">'+each(items,([code,label,desc])=>'<button type="button" data-craft="'+code+'" '+(enable===1?'':'disabled')+' class="'+(state.cursor===code?'c-spot ':'')+(on(code)?'is-tool':'')+'" aria-pressed="'+(on(code))+'">'+label+(desc?'<span>'+desc+'</span>':'')+'</button>')+'</div>';
  }
  function plate(c,s){
    const {id,n,plan,change,answers}=c, a=plan==='A', x=change==='X', op=n===3?0:c.game?1:2;
    const place=(...args)=>tap(...args,op,s.cursor);
    const art=n===3?answers[2]:s.v, prev=n>0?answers[0]:"", mid=n>1?answers[1]:"";
    let out="", tools="", note="", title="", detail="", subtitle="", code="";
    const tool=items=>palette(s,items,op,(id==="K08"&&n===1)||(id==="K72"&&n===2));
    const add=(key,name,px,py,w,h,body,st)=>n===st?place(key,name,px,py,w,h,body):body;
    if(id==="K08"){
      // Four adjustable posts, then a geometry and ink proof. The proof persists on the finished diagram.
      const line=n===0?s.v:prev, paint=n===1?s.v:mid;
      const tone=paint[1]==="j"?gold:mint, routed=paint[0]==="a";
      const yy=k=>a?28+(k-1)*43:186+(k-1)*43;
      const pts=[0,1,2,3].map(i=>[136+i*132,yy(+line[i]||2)]);
      const cable=[[55,152],...pts,[613,152]];
      const d=cable.map(([u,v],i)=>{
        if(!i)return 'M'+u+' '+v;
        const [p,q]=cable[i-1],k=(p+u)/2;
        return routed?' L'+k+' '+q+' L'+k+' '+v+' L'+u+' '+v:' C'+k+' '+q+' '+k+' '+v+' '+u+' '+v;
      }).join("");
      const low=a?229:65;
      out+=R(25,low-35,620,70,"#112c35","#274955")+T(334,low+6,a?'窗沿支架   /   上行区':'检修槽支架   /   下行区',muted,15);
      for(let i=0;i<6;i++){
        const f=xx=>a?group(xx,low,L("M-12 0L0 -8L12 0L0 8Z","#3c6877")+L("M-9 -10V10","#3c6877",1)):
          group(xx,low,L("M-13 -5q6 -5 12 0t12 0 M-13 7q6 -5 12 0t12 0","#3c6877",2));
        out+=f(55+i*27)+f(612-i*27);
      }
      out+=L("M55 152H612","#42606a",15)+L("M55 152H612","#0d1b25",6,"14 7")+
       R(296,134,76,36,"#482f34","#c17668",5)+T(334,158,"× 断点",rose,16);
      for(const [i,[u,v]] of pts.entries()){
        out+=R(u-11,yy(1)-16,22,118,"#173c49","#326172",5);
        for(let j=1;j<=3;j++)out+=C(u,yy(j),8,"#0b1e2b",muted,2);
      }
      out+=L(d,"#081c26",15)+L(d,line.includes('_')?'#779ca7':tone,9)+L(d,"#214e5b",4);
      if(n===3)out+=L(d,tone,2);else if(n>=2||s.run)out+='<path d="'+d+'" class="c-charge" fill="none" stroke="'+tone+'" stroke-width="3" stroke-dasharray="7 14"/>';
      for(const [u,name] of [[55,'入口'],[613,'出口']]){
        out+=C(u,152,27,"#14222b","#65818c",2)+C(u,152,20,ink,tone,5)+C(u,152,9,n>1||s.run?tone:"#396271")+
        T(u,a?113:201,name,white,15);
      }
      for(const [i,[u,v]] of pts.entries()){
        if(n===0){
          for(let j=1;j<=3;j++){
            const chosen=+line[i]===j;
            const dot=C(u,yy(j),chosen?16:12,chosen?gold:"#112b38",chosen?white:muted,2)+
              T(u,yy(j)+5,chosen?'✓':'+',chosen?ink:mint,16);
            out+=place("post"+i+j,"支架"+(i+1)+" 档位"+j,u-32,yy(j)-21,64,42,dot);
          }
        }else{
          const marked=art.slice(0,2).includes(String(i+1))&&n>=2,tag=art[2]==='o';
          let ring=C(u,v,14,ink,tone,4)+C(u,v,5,tone);
          if(n>=2){
            if(marked){
              ring=R(u-26,v-21,52,42,tag?ink:gold,gold,tag?18:5)+
               (x?L("M"+(u-12)+" "+v+"h23m-10 -10l10 10 -10 10",tag?gold:ink,4):T(u,v+6,i<2?"入":"出",tag?gold:ink,20));
            }else if(n===2)ring+=T(u,v+5,"+",ink,14);
            out+=add("flag"+(i+1),"第"+(i+1)+"处管接头",u-37,v-27,74,54,ring,2);
          }else out+=ring;
        }
      }
      const ready=!s.v.includes("_");
      title=["勾出管路的轮廓","做一张试亮图",x?"沿线标出流向":"给两端上标记","旁路施工图"][n];
      detail=["每根支架各取一个圆点，连成绕行线。换一个点就能重画这一段。",
        "试换弯管和管身颜色，再试亮整条路径。颜色和曲线可以自由搭配。",
        (x?"在左右两半各挑一个接头放箭头。":"在左右两半各挑一个接头标明进、出口。")+"可以换标记的外形。",
        (a?"沿窗":"沿槽")+"铺设的"+(routed?"折角":"圆弧")+"管线已经点亮。"+(x?"箭头朝向出口。":"首尾标记区分了进出方向。")][n];
      subtitle=n===0?"四处可移动支点":n===1?"弯管与着色":n===2?"第二次标绘":"管路留图";
      if(n===1)tools=tool([["r","圆弧"],["a","折角"],["m","海绿"],["j","琥珀"],["run",s.run?"✦  已试亮":"▷  试亮管路"]]);
      if(n===2)tools=tool([["f","实心方牌"],["o","空心圆牌"]]);
      note=n===0?(ready?"轮廓已连通，可换点重画":"还剩 "+(s.v.split("_").length-1)+" 根支架未标定"):
           n===1?(!ready?"各选一种弯管和颜色":s.run?"供能已从入口流向出口":"请试亮刚才的配色"):
           n===2?ready?"两段标记已就位，可换位置":"定好标牌样式，在左右两半各标一处":"";
      code=n===1&&!s.run?"":s.v;
    }

    if(id==="K72"){
      const slots=n===0?s.v:prev, symbols=n===1?s.v:mid;
      const held=art[0], treatment=art[1], emphasis=n>=2&&held!=='_'&&treatment!=='_';
      const icon=(ch,px,py,col)=>{
        if(!ch||ch==="_")return C(px,py,18,"#314751","#7c9da0",2)+T(px,py+6,"?",white,18);
        const body=ch==="p"?L("M-9 0L-3 6 9 -7",ink,4):ch==="c"?L("M-9 0H9M2 -7L9 0 2 7",ink,4):
          ch==="h"?L("M-4 -7V7M4 -7V7",ink,4):T(0,7,"!",ink,21,900);
        return group(px,py,(ch==="p"||ch==="h"?C(0,0,18,col):R(-18,-18,36,36,col,"none",5))+body);
      };
      const marker=(i,j)=>a?[172+(j-1)*160,78+i*145]:[162+i*344,74+(j-1)*77];
      // The same landmarks anchor map and noticeboard so the revision remains recognizable.
      function coast(dx,dy,i){
        return group(dx,dy,'<g opacity=".53">'+
        C(181,56,37,"#41606b")+C(181,56,45,"none","#41606b",1)+
        P("M0 127L0 88 28 70 50 77 79 52 118 82 160 54 189 81 220 40 245 70 245 127Z","#2d5562")+
        P("M0 127L0 97 49 105 67 85 103 103 137 84 161 90 194 76 223 80 245 67 245 127Z","#0d2431")+
        (i?P("M83 123L92 28H106L115 123Z","#7396a1")+P("M76 39L99 19L122 39ZM87 62H111L112 79H86Z","#102a36")+
          R(84,40,30,17,"#cb9858","#152e3d",2)+L("M76 58H122M72 123H125","#6e9396",4):
          L("M72 122L105 22L128 122ZM21 49H196L105 22L21 49M145 49V85","#74919e",4)+R(128,84,34,23,"#ac8765",ink,2)+
          L("M93 59L121 106M111 60L82 104M44 49V80","#74919e",2))+
        L("M0 127H245M16 136H107M137 136H192M75 145H159M112 155H179","#6f909f",2)+'</g>');
      }
      if(a){
        out+='<g transform="translate(92,88) scale(.63)">'+coast(0,0,0)+coast(520,0,1)+'</g>';
        out+=L("M46 149H79V78H594V149H624M79 149V223H594V149","#557d87",6)+
          L("M79 223H594","#1a2a33",3,"13 8");
        for(const [u,name] of [[39,"起点"],[628,"接班"]])out+=C(u,149,25,ink,muted,2)+T(u,154,name,white,15);
        out+=T(335,140,"通 道 图",muted,15);
      }else{
        for(const u of [16,360])out+=R(u,10,292,281,"#14333f",edge)+coast(u+24,76,u===360)+L("M"+(u+15)+" 45v214","#395967",3)+
        L("M"+(u+277)+" 45v214","#395967",3);
      }
      for(let i=0;i<2;i++){
        const col=i?gold:mint,name=i?"西侧":"东侧",status=i?"待核":"可用";
        const row=a?T(334,27+145*i,name+"   /   "+status,col,16):T(162+344*i,34,name+"   /   "+status,col,16);
        out+=row;
        for(let j=1;j<=3;j++){
          const [u,v]=marker(i,j),chosen=+slots[i]===j;
          const enabled=i===(x?0:1);
          let label=R(u-69,v-30,138,60,"#133442","#608391",6)+T(u,v+6,"＋",white,19);
          if(chosen){
            const emphasisColor=enabled&&emphasis&&treatment==="1"?col:"#102b38", dark=emphasisColor===col;
            label=R(u-70,v-31,140,62,emphasisColor,col,8)+
              T(u+18,v+6,name+" · "+status,dark?ink:col,16,700)+icon(symbols?.[i],u-45,v,dark?white:col);
            if(enabled&&n>=2&&held!=="_"){
              if(held==="t")label+=L("M"+(u-75)+" "+(v-34)+"h150",col,5);
              if(held==="b")label+=L("M"+(u-75)+" "+(v+34)+"h150",col,5);
              if(held==="s")label+=L("M"+(u-76)+" "+(v-28)+"v56M"+(u+76)+" "+(v-28)+"v56",col,5);
            }
          }
          if(n===0)out+=place("slot"+i+j,name+" 第"+j+"个位置",u-72,v-32,144,64,label);
          else if(chosen){
            const tapId=n===1?"ink"+i:"highlight"+i;
            if(n===1||n===2)out+=place(tapId,name+"站牌",u-72,v-33,144,66,label);
            else out+=label;
          }else if(!a)out+=L("M"+(u-96)+" "+v+"h192","#2c4e5b",1,"7 7");
        }
      }
      title=["放置两块站牌","绘制状态图例",x?"突出东侧通行":"突出西侧待核","交接图终稿"][n];
      detail=["给东、西两侧各落一块站牌。点空框可以换位置，试着安排阅读顺序。",
        "先选图章，再盖到相应站牌上。每种状态都有两款造型，可以换着试。",
        "选择一款装饰线和底色，再印到"+(x?"东侧":"西侧")+"站牌上。可以更换样式再看效果。",
        (a?"双路指引图":"双栏告示板")+"已发布。图上标出了东侧可用、西侧待核，并突出"+(x?"当前方向。":"待核提醒。")][n];
      subtitle=["先排版面","图章盒","远距辨认","交接板留图"][n];
      if(n===1)tools=tool([["p","✓  可用"],["c","➜  可用"],["h","Ⅱ  待核"],["q","!   待核"]]);
      if(n===2)tools=tool([["t","上划线"],["b","下划线"],["s","双侧线"],["1","亮底"],["2","暗底"]]);
      const ready=!s.v.includes("_");
      note=ready&&(n!==2||s.applied)?"已完成排版，可以继续改稿":n===0?"在两侧分别放一块站牌":n===1?"把选中的图章印在相应站牌上":"选装饰线和底色，再点要强调的站牌";
      code=s.v;
    }

    if(id==="K31"){
      const name=["","甲 · 核对","甲 · 登记","乙 · 核对","乙 · 登记"];
      const idstr=["","甲 07-N","甲 07-R","乙 07-N","乙 07-R"];
      const marks=name.map((_,i)=>i<3?mint:gold);
      const doc=(u,v,b,t,hue,stamped=false)=>{
        let fc=stamped?"#524544":"#e6e8d8",tc=stamped?white:ink;
        return group(u,v,R(1,4,134,64,"#0a232e","none",4)+R(0,0,134,64,fc,"none",4)+R(0,0,11,64,hue,"none",4)+
        L("M19 28H125",stamped?"#86777a":"#a1b5ae",1,"4 4")+T(73,21,b,tc,15)+
        T(73,52,t,tc,17)+ (stamped?L("M5 60L129 6",rose,3):""));
      };
      if(n===0){
        out+=T(24,31,"交班夹  /  按到达时间排列",muted,16,600,"start");
        out+=T(640,31,"今日批次   07",gold,16,600,"end");
        const pending=[["甲 07-N","甲 · 核对"],["甲 07-N","甲 · 核对"],["乙 07-R","乙 · 登记"],["乙 07-N","乙 · 核对"],["甲 06-R","甲 · 登记"],["甲 07-R","甲 · 登记"]];
        for(const [j,[b,t]] of pending.entries()){
          const u=39+j%3*225,v=47+Math.floor(j/3)*119;
          const retired=s.v.includes(j+1);
          const tag=doc(u,v,b,t,t[0]==="甲"?mint:gold,retired)+T(u+65,v+89,retired?"已移出":"到件 0"+(j+1),retired?rose:muted,15);
          out+=place("file"+(j+1),"移出第"+(j+1)+"张",u-9,v-6,152,103,tag);
        }
      }else{
        const order=n===1?s.v:mid;
        const filled=order.replaceAll('_','');
        out+=T(28,28,a?"逐路处理":"分批处理",muted,16,600,"start");
        out+=T(640,28,"核对 → 登记",gold,16,600,"end");
        out+=R(19,48,310,113,"#0f2c39",edge)+R(338,48,310,113,"#0f2c39",edge);
        for(let i=0;i<4;i++){
          const u=34+i*159,v=60;
          const slot=Number(order[i])||0;
          let item=slot?doc(u,v,idstr[slot],name[slot],marks[slot]):R(u,v,134,64,"#1c404c",edge)+T(u+67,v+41,(i+1)+"",muted,20);
          const stamped=n>=2&&slot%2===(x?0:1)&&art.includes(slot>2?"b":"a");
          if(stamped)item+=group(u+107,v+73,R(-27,-13,55,24,marks[slot],ink,5)+T(0,5,x?"签收":"留底",ink,15));
          out+=slot&&(n===1||n===2)?place((n===1?"job":"stamp")+slot,"第"+(i+1)+"位 "+name[slot],u-4,v-5,142,91,item):item;
        }
        for(const i of [0,1])out+=T(174+319*i,154,a?"线路 "+(i+1):(i===0?"核对批":"登记批"),muted,15);
        if(n===1){
          out+=T(27,193,"待编排的复核条",white,15,500,"start");
          for(const [k,i] of [4,1,2,3].entries()){
            const u=34+k*159;
            out+=filled.includes(i)?R(u,209,134,64,"#112d39",edge)+T(u+67,248,"已编入",muted,16):
              place("job"+i,name[i],u-4,207,142,72,doc(u,209,idstr[i],name[i],marks[i]));
          }
        }else{
          for(const [j,z] of ["a","b"].entries()){
            const col=j?gold:mint,u=37+j*318;
            const stamp=R(u,197,269,69,s.tool===z?col:ink,col,7)+
             T(u+135,227,(j?"乙":"甲")+"路"+(x?"登记签":"核对原单"),s.tool===z?ink:col,18)+
             T(u+135,251,art.includes(z)?"✓ 已附在核查单上":x?"归档到登记项":"归档到核对项",s.tool===z?ink:muted,15);
            out+=add(z,(j?"乙":"甲")+"路凭据",u,197,269,69,stamp,2);
          }
        }
      }
      title=["清理旧夹子",a?"按线路编排":"按工序编排",x?"贴好确认签":"夹入原单","核查单已归档"][n];
      detail=["只留批次 07。编号相同的保留先到那张。点选要移出的两张，点回即可撤销。",
       (a?"先办完一路再办另一路，甲乙任一可先。":"先完成两次核对，再做两次登记，甲乙先后不限。")+"从下栏依次取条目，点上栏可取回。",
       "在下方取一张"+(x?"登记签，贴到同一路的登记项。":"原单，夹入同一路的核对项。")+"点已贴的条目可撤回。",
       "按"+(a?"线路":"工序")+"归档，两路的"+(x?"登记项已有签收凭据。":"核对项都附有原单。")][n];
      subtitle=["旧工单清理","次序与归组","接班人凭据","灯组交班夹"][n];
      code=s.v;
      note=c.valid.includes(code)?"记录齐备，可再检查":n===0?(s.v.length===2?"核对批次与到件顺序":"移出过期和重复的条目"):
        n===1?(s.v.length===4?(a?"同一路先核对再登记":"核对要排在登记之前"):"按计划编排四项任务"):"给甲乙两路各附一份凭据";
    }

    if(id==="K14"){
      const boxLabel=i=>"T0"+i, stock=[1,3,4,5];
      const crate=(u,v,k,col,tag="",deck="")=>group(u,v,
       R(1,21,123,60,"#6b4e37","#271f1a",3)+P("M1 21L18 4H140L124 21Z","#e5b679")+P("M124 21L140 4V63L124 81Z","#835632")+
       R(4,24,117,53,"#b2814e","#edc28e",3)+L("M6 41H119M6 59H119","#765330",2)+
       each([14,102],x=>P("M"+x+" 78v-57l16 -17h9l-16 17v57Z","#274653")+
          C(x+4,28,2,"#dce1c7")+C(x+4,71,2,"#dce1c7"))+
       R(29,29,65,41,"#152f3a",col,4)+T(61,46,boxLabel(k),white,16)+T(61,64,deck||tag,col,15));
      if(n===0){
        out+=T(29,24,"盘点  /  六箱入库",muted,16,600,"start")+T(640,24,"○ 可送      △ 待检",gold,16,600,"end");
        for(let j=0;j<6;j++){
          const u=48+j%3*215,v=35+Math.floor(j/3)*130,k=j+1;
          const ok=stock.includes(k), isolated=s.v.includes(k);
          const body=R(u-11,v+3,163,90,isolated?"#624637":"#132e3b",isolated?rose:edge)+
           crate(u,v,k,ok?mint:gold,ok?"○ 可送":"△ 待检")+T(u+69,v+115,isolated?"隔离架":"出库架",isolated?rose:muted,16);
          out+=place("hold"+k,"货箱 "+boxLabel(k),u-9,v+2,162,118,body);
        }
      }else if(n===1){
        const goal=a?3:2;
        out+=T(27,26,"四箱可送    /    两箱已隔离",muted,16,600,"start");
        out+=T(642,26,"分批备货",gold,16,600,"end");
        for(const [i,k] of stock.entries()){
          const u=21+i*162;
          const assigned=+s.v[i]||0;
          const tone=assigned===1?mint:assigned===2?gold:muted;
          const body=crate(u,47,k,tone,"",assigned===1?"甲台":assigned===2?"乙台":"未配")+
            T(u+65,158,assigned?"↓ "+(assigned===1?"甲":"乙")+"台":"待分配",tone,16);
          out+=place("sort"+i,"指定 "+boxLabel(k)+" 去向",u-4,48,148,122,body);
        }
        for(const [j,z] of ["1","2"].entries()){
          const inked=s.tool===z;
          const col=j?gold:mint,u=27+j*318,count=[...s.v].filter(v=>v===z).length;
          const target=j?4-goal:goal;
          const body=R(u,194,295,82,inked?col:ink,col)+T(u+148,222,(j?"乙":"甲")+"台     "+count+" / "+target,inked?ink:col,18)+
            T(u+148,254,stock.filter((k,i)=>s.v[i]===z).map(boxLabel).join("   ")||"空托盘",inked?ink:muted,16);
          out+=place(z,(j?"乙":"甲")+"台托盘",u,194,295,82,body);
        }
      }else{
        const groups=["1","2"].map(zone=>stock.filter((v,i)=>mid[i]===zone));
        const rack=(zone,k,j,done,col)=>{
          const u=142+j*125,v=20+zone*107;
          const mark=done?(zone?"乙":"甲"):"";
          let body=group(u,v,R(0,0,103,72,"#b98554","#714929",6)+L("M4 16h95M4 37h95M4 56h95","#754e2e",2)+
             R(10,10,83,52,"#19323a",col,5)+T(50,31,boxLabel(k),white,17)+T(50,53,done?(x?"✓ "+mark+"章":"✓ "+mark+"联"):x?"待盖章":"待挂联",done?col:muted,15));
          if(x&&n===2)body=place("tag"+k,"给 "+boxLabel(k)+" 盖章",u-3,v-5,110,82,body);
          return body;
        };
        for(const [j,z] of ["a","b"].entries()){
          const v=8+j*107,col=j?gold:mint;
          const delivered=art.includes(z);
          out+=R(17,v,634,97,"#133542",edge)+T(76,v+42,(j?"乙台":"甲台"),col,19)+
             T(76,v+68,groups[j].length+" 箱",white,15);
          out+=each(groups[j],(k,i)=>rack(j,k,i,delivered||s.tags.includes(k),col));
          const slot=R(536,v+11,98,74,delivered?col:ink,col)+T(585,v+42,delivered?"已登记":x?"待签出":"挂单处",delivered?ink:col,16)+
           T(585,v+66,delivered?"✓":x?"○":"＋",delivered?ink:muted,18);
          out+=!x?add("slip"+z,"挂单到"+(j?"乙":"甲")+"台",536,v+11,98,74,slot,2):slot;
        }
        for(const [j,z] of ["a","b"].entries()){
          const col=j?gold:mint,u=17+j*324;
          const label=x?(j?"乙":"甲")+"台去向章":groups[j].map(boxLabel).join("  ")+"  ·  交接联";
          const mark=R(u,234,309,53,s.tool===z?col:ink,col,6)+T(u+154,267,(art.includes(z)?"✓  ":"")+label,s.tool===z?ink:col,17);
          out+=add(z,label,u,234,309,53,mark,2);
        }
      }
      title=["盘点最新货架","给工位备货",x?"逐箱签发":"整批交接","出库联存根"][n];
      detail=["清点箱签，只有圆圈箱能送走。点选需要暂时移去隔离架的箱子，再点可撤回。",
        "点下方托盘，再点要交给它的箱子。甲台需要"+(a?"三箱，乙台一箱。":"两箱，乙台两箱。")+"换托盘后可以重新分配。",
        x?"选下方工位章，给对应的箱子逐一盖章。点已盖章的箱签能撤销。":"按箱号核对两张交接联，点一张联单再点对应托盘的挂单处。再点可取下。",
        "已隔离两箱，另四箱已交付。"+(x?"每箱都盖有工位章。":"每台各有一张带箱号的交接联。")][n];
      subtitle=["入库复核","分配货箱","交接复核","拨货记录"][n];
      note=c.valid.includes(s.v)?"账物一致，可交接":n===0?"隔离所有待检箱，保留可送箱":
        n===1?"核对两个托盘的目标数":x?"请给每箱盖上对应工位章":"请按箱号把两张交接联挂到托盘";
      code=s.v;
    }
    if(s.hint){code="";note=s.hint}
    if(n===2&&id==="K72"&&!s.applied)code="";
    const full=c.valid.includes(code);
    const svg='<svg class="c-board" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 668 300" aria-label="'+title+'">'+out+'</svg>';
    const info='<div class="c-instructions"><div class="c-brow">'+subtitle+'</div><strong>'+title+'</strong><div class="c-explain">'+detail+'</div>'+tools+
      (n===3?"":'<div class="c-edit">'+(op===1?'<button type="button" data-craft="clear">↺  重做本步</button>':'<span>系统演示</span>')+
       '<span class="c-status">'+(op===1?(full?"已就绪":"可编辑"):full?"已呈现":"观察操作")+'</span></div>')+'</div>';
    return {draw:'<div class="c-mat">'+svg+'</div>'+info,code:full?code:"",note};
  }

function path(c,code){
    const {id,n,change,answers}=c;
    const v=[...code],x=change==="X";
    if(id==="K08"){
      if(n===0)return v.map((z,i)=>"post"+i+z);
      if(n===1)return [...v,"run"];
      return [v[2],"flag"+v[0],"flag"+v[1]];
    }
    if(id==="K72"){
      if(n===0)return v.map((z,i)=>"slot"+i+z);
      if(n===1)return [v[0],"ink0",v[1],"ink1"];
      return [...v,"highlight"+(x?0:1)];
    }
    if(id==="K31"){
      if(n===0)return v.map(z=>"file"+z);
      if(n===1)return v.map(z=>"job"+z);
      return v.flatMap(z=>[z,"stamp"+((z==="a"?1:3)+(x?1:0))]);
    }
    if(n===0)return v.map(z=>"hold"+z);
    if(n===1)return ["1","2"].flatMap(z=>[z,...v.flatMap((v,i)=>v===z?["sort"+i]:[])]);
    if(!x)return v.flatMap(z=>[z,"slip"+z]);
    return v.flatMap(z=>[z,...[1,3,4,5].filter((k,i)=>answers[1][i]===(z==="a"?"1":"2")).map(k=>"tag"+k)]);
  }
  function start(c){
    return {v:({K08:["____","__","___"],K72:["__","__","__"],K31:["","",""],K14:["","____",""]})[c.id][c.n]||"",
      tool:"",hint:"",cursor:"",tags:[],applied:false,run:false};
  }
  function manipulate(c,s,key){
    const {id,n,change,answers}=c;
    const x=change==="X", last=key.slice(-1);
    const put=(i,z)=>{const row=[...s.v];row[i]=z;s.v=row.join('')};
    const toggle=(z,max)=>{if(s.v.includes(z))s.v=s.v.replace(z,"");else if(s.v.length<max)s.v+=z;else s.hint="先点回一张，再换另一张"};
    s.hint="";
    if(key==='clear'){Object.assign(s,start(c));return}
    if(id==="K08"){
      if(n===0)put(+key[4],last);
      else if(n===1){
        if(key==="run"){
          if(s.v.includes("_"))s.hint="先选弯管和颜色";
          else s.run=true;
        }else{
          s.run=false;
          put("ra".includes(key)?0:1,key);
          s.tool=key;
        }
      }else{
        if(key.startsWith("flag"))put(+last<3?0:1,last);
        else{put(2,key);s.tool=key}
      }
    } else if(id==="K72"){
      if(n===0)put(+key[4],last);
      else if(n===1){
        if(key.startsWith("ink")){
          if(!s.tool)s.hint="请先从图章盒取一枚章";
          else if(("pc".includes(s.tool))!==(last==="0"))s.hint="按图上通道状态换一枚章";
          else put(+last,s.tool);
        }else s.tool=key;
      }else{
        if(key.startsWith("highlight")){
          if(x!==(last==="0"))s.hint="请点选这次要突出的站牌";
          else if(s.v.includes("_"))s.hint="先挑选装饰线和明暗底色";
          else s.applied=true;
        }else{put("tbs".includes(key)?0:1,key);s.tool=key;s.applied=false}
      }
    }else if(id==="K31"){
      if(n===0)toggle(last,2);
      else if(n===1)toggle(last,4);
      else if(key.startsWith("stamp")){
        const zone=+last<3?"a":"b";
        if((+last%2===0)!==x)s.hint=x?"签收贴在登记项上":"原单应夹在核对项上";
        else if(!s.v.includes(zone)&&s.tool!==zone)s.hint="请取对应线路的凭据";
        else{toggle(zone,2);s.tool=""}
      }else s.tool=key;
    }else if(id==="K14"){
      if(n===0)toggle(last,2);
      else if(n===1){
        if(key.startsWith("sort")){
          if(!s.tool)s.hint="先选一个工位托盘";
          else put(+last,s.v[+last]===s.tool?"_":s.tool);
        }else s.tool=key;
      }else if(key.startsWith("tag")){
        const k=+last,keys=[1,3,4,5], zone=answers[1][keys.indexOf(k)],z=zone==="1"?"a":"b";
        if(s.tags.includes(k))s.tags.splice(s.tags.indexOf(k),1);
        else if(s.tool!==z){s.hint="请选下方的对应工位章";return}
        else s.tags.push(k);
        const complete=keys.every((v,i)=>answers[1][i]!==zone||s.tags.includes(v));
        if(s.v.includes(z)!==complete)toggle(z,2);
      }else if(key.startsWith("slip")){
        if(!s.v.includes(last)&&s.tool!==last)s.hint="取一张箱号相符的交接联";
        else{toggle(last,2);s.tool=""}
      }else s.tool=key;
    }
  }
  function html(c){
    return '<div class="lab-craft" data-lab="'+c.id+'" data-op="'+c.n+'">'+plate(c,start(c)).draw+'</div>';
  }
  function mount(root,c){
    if(c.n===3)return;
    const surface=root.matches('.lab-craft')?root:root.querySelector('.lab-craft');
    const state=start(c);
    function paint(done=true){
      const {draw,code,note}=plate(c,state);
      surface.innerHTML=draw;
      if(done)c.set(code,note);
    }
    if(c.game){
      const press=e=>{
        const hit=e.target.closest('[data-craft]');
        if(!hit||!surface.contains(hit)||!c.active())return;
        const key=hit.dataset.craft;
        manipulate(c,state,key);
        paint();
        if(e.type==="keydown"||e.detail===0)surface.querySelector('[data-craft="'+key+'"]')?.focus({preventScroll:true});
      };
      surface.addEventListener('click',press);
      surface.addEventListener('keydown',e=>{
        if((e.key==="Enter"||e.key===" ")&&e.target.matches('g[data-craft]')){e.preventDefault();press(e)}
      });
      return;
    }
    const order=path(c,c.valid[0]), timing=4400/order.length;
    let spent=0,last=performance.now(),pointer=0;
    function replay(now){
      if(!root.isConnected||!surface.isConnected)return;
      if(c.active()&&!document.hidden){
        spent+=Math.min(90,Math.max(0,now-last));
        if(pointer<order.length&&spent>=620+pointer*timing){
          const key=order[pointer++];
          manipulate(c,state,key);
          state.cursor=key;
          paint(false);
        }
        if(spent>=5350){state.cursor="";paint();return}
      }
      last=now;
      requestAnimationFrame(replay);
    }
    requestAnimationFrame(replay);
  }
  window.ArkLab.craft={html,mount};
})();

