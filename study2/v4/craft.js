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
  function plate(c,s,still=false){
    const {id,n,plan,change,answers}=c, a=plan==='A', x=change==='X', op=n===3||still?0:c.game?1:2;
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
      out+=R(25,low-35,620,70,"#112c35","#274955")+T(334,low+6,a?'新电线从上面的窗边绕过':'新电线从下面的金属槽绕过',muted,15);
      for(let i=0;i<6;i++){
        const f=xx=>a?group(xx,low,L("M-12 0L0 -8L12 0L0 8Z","#3c6877")+L("M-9 -10V10","#3c6877",1)):
          group(xx,low,L("M-13 -5q6 -5 12 0t12 0 M-13 7q6 -5 12 0t12 0","#3c6877",2));
        out+=f(55+i*27)+f(612-i*27);
      }
      out+=L("M55 152H612","#42606a",15)+L("M55 152H612","#0d1b25",6,"14 7")+
       R(296,134,76,36,"#482f34","#c17668",5)+T(334,158,"× 断线",rose,16);
      for(const [i,[u,v]] of pts.entries()){
        out+=R(u-11,yy(1)-16,22,118,"#173c49","#326172",5);
        for(let j=1;j<=3;j++)out+=C(u,yy(j),8,"#0b1e2b",muted,2);
      }
      out+=L(d,"#081c26",15)+L(d,line.includes('_')?'#779ca7':tone,9)+L(d,"#214e5b",4);
      if(n===3)out+=L(d,tone,2);else if(n>=2||s.run)out+=still?L(d,tone,3,"7 14"):'<path d="'+d+'" class="c-charge" fill="none" stroke="'+tone+'" stroke-width="3" stroke-dasharray="7 14"/>';
      for(const [u,name] of [[55,'电源'],[613,'主灯']]){
        out+=C(u,152,27,"#14222b","#65818c",2)+C(u,152,20,ink,tone,5)+C(u,152,9,n>1||s.run?tone:"#396271")+
        T(u,a?113:201,name,white,15);
      }
      for(const [i,[u,v]] of pts.entries()){
        if(n===0){
          for(let j=1;j<=3;j++){
            const chosen=+line[i]===j;
            const dot=C(u,yy(j),chosen?16:12,chosen?gold:"#112b38",chosen?white:muted,2)+
              T(u,yy(j)+5,chosen?'✓':'+',chosen?ink:mint,16);
            out+=place("post"+i+j,"第"+(i+1)+"列 圆点"+j,u-32,yy(j)-21,64,42,dot);
          }
        }else{
          const marked=art.slice(0,2).includes(String(i+1))&&n>=2,tag=art[2]==='o';
          let ring=C(u,v,14,ink,tone,4)+C(u,v,5,tone);
          if(n>=2){
            if(marked){
              ring=R(u-26,v-21,52,42,tag?ink:gold,gold,tag?18:5)+
               (x?L("M"+(u-12)+" "+v+"h23m-10 -10l10 10 -10 10",tag?gold:ink,4):T(u,v+6,i<2?"入":"出",tag?gold:ink,20));
            }else if(n===2)ring+=T(u,v+5,"+",ink,14);
            out+=add("flag"+(i+1),"第"+(i+1)+"个接线点",u-37,v-27,74,54,ring,2);
          }else out+=ring;
        }
      }
      const ready=!s.v.includes("_");
      title=["画一条新线绕过断点","试试能不能通电",x?"加上电流方向箭头":"标出电流的入口和出口","新线路已经通电"][n];
      const side=a?"窗边":"下方金属槽";
      detail=[
        op===1?"每列点一个「＋」，用四个点把电源和主灯连起来。点同一列的另一个「＋」可以改线。":"系统在四列圆点里各选一点，把电源和主灯接起来。",
        op===1?"先选圆弧或折角，再选一种颜色，最后点「通电测试」。":"系统选好线条形状和颜色，再通电测试。",
        op===1?"先选方牌或圆牌，再在线路左右两边各点一个「＋」。"+(x?"箭头会指向主灯。":"左边标「入」，右边标「出」。"):
          "系统在线路左边和右边各选一个点，"+(x?"画上指向主灯的箭头。":"分别标上「入」和「出」。"),
        "新线路从"+side+"绕过了断线的地方。"+(x?"箭头指向主灯。":"电流从「入」流向「出」。")][n];
      subtitle=["选接线点","选线条和颜色","标方向","供电线路图"][n];
      if(n===1)tools=tool([["r","圆弧"],["a","折角"],["m","浅绿"],["j","金黄"],["run",s.run?"✓  已通电":"▷  通电测试"]]);
      if(n===2)tools=tool([["f","实心方牌"],["o","空心圆牌"]]);
      note=n===0?(ready?"四个点已连好，可以换点调整":"还有 "+(s.v.split("_").length-1)+" 列没选点"):
           n===1?(!ready?"选一种线条和一种颜色":s.run?"电流已从电源流到主灯":"点「通电测试」查看效果"):
           n===2?ready?"两边都已标好，可以换位置":s.v[2]==="_"?"先选方牌或圆牌":"左右两边各点一个「＋」":"";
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
        for(const [u,name] of [[39,"起点"],[628,"终点"]])out+=C(u,149,25,ink,muted,2)+T(u,154,name,white,15);
        out+=T(335,140,"通 道 图",muted,15);
      }else{
        for(const u of [16,360])out+=R(u,10,292,281,"#14333f",edge)+coast(u+24,76,u===360)+L("M"+(u+15)+" 45v214","#395967",3)+
        L("M"+(u+277)+" 45v214","#395967",3);
      }
      for(let i=0;i<2;i++){
        const col=i?gold:mint,name=i?"西边":"东边",status=i?"先别走":"能走";
        const row=a?T(334,27+145*i,name+"   /   "+status,col,16):T(162+344*i,34,name+"   /   "+status,col,16);
        out+=row;
        for(let j=1;j<=3;j++){
          const [u,v]=marker(i,j),chosen=+slots[i]===j;
          const enabled=i===(x?0:1);
          let label=R(u-69,v-30,138,60,"#133442","#608391",6)+T(u,v+6,"＋",white,19);
          if(chosen){
            const emphasisColor=enabled&&emphasis&&treatment==="1"?col:"#102b38", dark=emphasisColor===col;
            label=R(u-70,v-31,140,62,emphasisColor,col,8)+
              T(u+18,v+6,name+status,dark?ink:col,16,700)+icon(symbols?.[i],u-45,v,dark?white:col);
            if(enabled&&n>=2&&held!=="_"){
              if(held==="t")label+=L("M"+(u-75)+" "+(v-34)+"h150",col,5);
              if(held==="b")label+=L("M"+(u-75)+" "+(v+34)+"h150",col,5);
              if(held==="s")label+=L("M"+(u-76)+" "+(v-28)+"v56M"+(u+76)+" "+(v-28)+"v56",col,5);
            }
          }
          if(n===0)out+=place("slot"+i+j,name+" 第"+j+"个位置",u-72,v-32,144,64,label);
          else if(chosen){
            const tapId=n===1?"ink"+i:"highlight"+i;
            if(n===1||n===2)out+=place(tapId,name+"路牌",u-72,v-33,144,66,label);
            else out+=label;
          }else if(!a)out+=L("M"+(u-96)+" "+v+"h192","#2c4e5b",1,"7 7");
        }
      }
      const focusSide=x?"东边":"西边";
      title=["放好两块路牌","标出哪边可以走","让"+focusSide+"的路牌更显眼","通道指示图画好了"][n];
      detail=[
        op===1?(a?"上面是东边的路，下面是西边的路。":"左栏是东边的路，右栏是西边的路。")+"两边各点一个「＋」放路牌。点另一个「＋」能换位置。":"系统在"+(a?"上下两条路上":"左右两栏里")+"各放一块路牌。",
        op===1?"先选一个「能走」标记，再点东边的路牌。再选「先别走」标记，点西边的路牌。":"系统给东边加「能走」标记，给西边加「先别走」标记。每种标记都有两种样式。",
        op===1?"选一种边线和一种底色，再点"+focusSide+"的路牌。换了样式，要再点一次路牌。":
          "系统选好边线和底色，突出"+focusSide+"的路牌。",
        "东边可以走，西边还不确定能不能走。图上"+focusSide+"的路牌更醒目。"][n];
      subtitle=["选位置","加标记","选边线和底色","给接班的人看"][n];
      if(n===1)tools=tool([["p","✓  能走"],["c","➜  能走"],["h","Ⅱ  先别走"],["q","!   先别走"]]);
      if(n===2)tools=tool([["t","上边线"],["b","下边线"],["s","两侧线"],["1","亮底"],["2","暗底"]]);
      const ready=!s.v.includes("_");
      note=ready&&(n!==2||s.applied)?"这一步已完成，还可以调整":n===0?"东边和西边各放一块路牌":n===1?"选好标记，再点对应的路牌":ready?"再点一下"+focusSide+"的路牌":"选一种边线和一种底色";
      code=s.v;
    }

    if(id==="K31"){
      const name=["","甲 · 核对单","甲 · 登记单","乙 · 核对单","乙 · 登记单"];
      const idstr=["","今天 07 日","今天 07 日","今天 07 日","今天 07 日"];
      const marks=name.map((_,i)=>i<3?mint:gold);
      const doc=(u,v,b,t,hue,stamped=false)=>{
        let fc=stamped?"#524544":"#e6e8d8",tc=stamped?white:ink;
        return group(u,v,R(1,4,134,64,"#0a232e","none",4)+R(0,0,134,64,fc,"none",4)+R(0,0,11,64,hue,"none",4)+
        L("M19 28H125",stamped?"#86777a":"#a1b5ae",1,"4 4")+T(73,21,b,tc,15)+
        T(73,52,t,tc,17)+ (stamped?L("M5 60L129 6",rose,3):""));
      };
      if(n===0){
        out+=T(24,31,"第 1 张最早收到，第 6 张最晚",muted,16,600,"start");
        out+=T(640,31,"今天是 07 日，昨天是 06 日",gold,16,600,"end");
        const pending=[["今天 07 日","甲 · 核对单"],["今天 07 日","甲 · 核对单"],["今天 07 日","乙 · 登记单"],["今天 07 日","乙 · 核对单"],["昨天 06 日","甲 · 登记单"],["今天 07 日","甲 · 登记单"]];
        for(const [j,[b,t]] of pending.entries()){
          const u=39+j%3*225,v=47+Math.floor(j/3)*119;
          const retired=s.v.includes(j+1);
          const tag=doc(u,v,b,t,t[0]==="甲"?mint:gold,retired)+T(u+65,v+89,retired?"已移出":"第 "+(j+1)+" 张",retired?rose:muted,15);
          out+=place("file"+(j+1),"移出第"+(j+1)+"张",u-9,v-6,152,103,tag);
        }
      }else{
        const order=n===1?s.v:mid;
        const filled=order.replaceAll('_','');
        out+=T(28,28,a?"同一条线的单子放一起":"同一类单子放一起",muted,16,600,"start");
        out+=T(640,28,"核对 → 登记",gold,16,600,"end");
        out+=R(19,48,310,113,"#0f2c39",edge)+R(338,48,310,113,"#0f2c39",edge);
        for(let i=0;i<4;i++){
          const u=34+i*159,v=60;
          const slot=Number(order[i])||0;
          let item=slot?doc(u,v,idstr[slot],name[slot],marks[slot]):R(u,v,134,64,"#1c404c",edge)+T(u+67,v+41,(i+1)+"",muted,20);
          const stamped=n>=2&&slot%2===(x?0:1)&&art.includes(slot>2?"b":"a");
          if(stamped)item+=group(u+107,v+73,R(-27,-13,55,24,marks[slot],ink,5)+T(0,5,x?"确认条":"电压单",ink,15));
          out+=slot&&(n===1||n===2)?place((n===1?"job":"stamp")+slot,"第"+(i+1)+"位 "+name[slot],u-4,v-5,142,91,item):item;
        }
        for(const i of [0,1])out+=T(174+319*i,154,a?(i===0?"先查一条线":"再查另一条线"):(i===0?"先核对":"再登记"),muted,15);
        if(n===1){
          out+=T(27,193,"还没排好的单子",white,15,500,"start");
          for(const [k,i] of [4,1,2,3].entries()){
            const u=34+k*159;
            out+=filled.includes(i)?R(u,209,134,64,"#112d39",edge)+T(u+67,248,"已放到上方",muted,16):
              place("job"+i,name[i],u-4,207,142,72,doc(u,209,idstr[i],name[i],marks[i]));
          }
        }else{
          for(const [j,z] of ["a","b"].entries()){
            const col=j?gold:mint,u=37+j*318;
            const stamp=R(u,197,269,69,s.tool===z?col:ink,col,7)+
             T(u+135,227,(j?"乙":"甲")+"线"+(x?"确认条":"电压单"),s.tool===z?ink:col,18)+
             T(u+135,251,art.includes(z)?"✓ 已附上":x?"贴到登记单上":"附在核对单上",s.tool===z?ink:muted,15);
            out+=add(z,(j?"乙":"甲")+"线"+(x?"确认条":"电压单"),u,197,269,69,stamp,2);
          }
        }
      }
      title=["找出两张多余的单子",a?"按线路给单子排序":"先放核对单，再放登记单",x?"贴上确认条":"附上电压单","检查单整理好了"][n];
      detail=[
        op===1?"点选要移走的两张单子。只留今天的，重复的只留先收到的。再点一次可撤销。":"系统只留今天的单子。两张完全相同时，保留先收到的。",
        (op===1?"按顺序点下方四张单子。":"系统把四张单子排好。")+(a?"一条线先核对再登记，再排另一条线。":"先放两张核对单，再放两张登记单。")+"甲线或乙线都可以先排。"+(op===1?"点上方的单子可撤回。":""),
        op===1?"先点下方的"+(x?"确认条，再点上方同一条线的登记单。":"电压单，再点上方同一条线的核对单。")+"甲线和乙线各做一次。再点单子可撤销。":
          "系统把甲线和乙线的"+(x?"确认条分别贴到对应的登记单上。":"电压单分别附在对应的核对单上。"),
        (a?"甲线和乙线的单子分开排。":"先放两张核对单，再放两张登记单。")+(x?"两张登记单都贴了确认条。":"两张核对单都附了电压单。")][n];
      subtitle=["看日期和单名","排好顺序","留下记录","供电检查记录"][n];
      code=s.v;
      note=c.valid.includes(code)?"这一步已完成，还可以调整":n===0?(s.v.length===2?"再看一次日期和收到的先后顺序":"选出一张旧单和一张重复的单子"):
        n===1?(s.v.length===4?(a?"同一条线的单子放一起，先核对再登记":"两张核对单都要放在登记单前面"):"按顺序点下方单子"):"甲线和乙线各附一份记录";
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
        out+=T(29,24,"刚到的六箱物资",muted,16,600,"start")+T(640,24,"○ 可送      △没查完",gold,16,600,"end");
        for(let j=0;j<6;j++){
          const u=48+j%3*215,v=35+Math.floor(j/3)*130,k=j+1;
          const ok=stock.includes(k), isolated=s.v.includes(k);
          const body=R(u-11,v+3,163,90,isolated?"#624637":"#132e3b",isolated?rose:edge)+
           crate(u,v,k,ok?mint:gold,ok?"○ 可送":"△没查完")+T(u+69,v+115,isolated?"已放到一边":"还在货架上",isolated?rose:muted,16);
          out+=place("hold"+k,"货箱 "+boxLabel(k),u-9,v+2,162,118,body);
        }
      }else if(n===1){
        const goal=a?3:2;
        out+=T(27,26,"四箱可送，两箱没查完",muted,16,600,"start");
        out+=T(642,26,"按组分箱",gold,16,600,"end");
        for(const [i,k] of stock.entries()){
          const u=21+i*162;
          const assigned=+s.v[i]||0;
          const tone=assigned===1?mint:assigned===2?gold:muted;
          const body=crate(u,47,k,tone,"",assigned===1?"甲组":assigned===2?"乙组":"未分")+
            T(u+65,158,assigned?"↓ "+(assigned===1?"甲":"乙")+"组":"还没分",tone,16);
          out+=place("sort"+i,"指定 "+boxLabel(k)+" 去向",u-4,48,148,122,body);
        }
        for(const [j,z] of ["1","2"].entries()){
          const inked=s.tool===z;
          const col=j?gold:mint,u=27+j*318,count=[...s.v].filter(v=>v===z).length;
          const target=j?4-goal:goal;
          const body=R(u,194,295,82,inked?col:ink,col)+T(u+148,222,(j?"乙":"甲")+"组    已分 "+count+" / 应分 "+target+" 箱",inked?ink:col,18)+
            T(u+148,254,stock.filter((k,i)=>s.v[i]===z).map(boxLabel).join("   ")||"还没有箱子",inked?ink:muted,16);
          out+=place(z,(j?"乙":"甲")+"组",u,194,295,82,body);
        }
      }else{
        const groups=["1","2"].map(zone=>stock.filter((v,i)=>mid[i]===zone));
        const rack=(zone,k,j,done,col)=>{
          const u=142+j*125,v=20+zone*107;
          const mark=done?(zone?"乙":"甲"):"";
          let body=group(u,v,R(0,0,103,72,"#b98554","#714929",6)+L("M4 16h95M4 37h95M4 56h95","#754e2e",2)+
             R(10,10,83,52,"#19323a",col,5)+T(50,31,boxLabel(k),white,17)+T(50,53,done?"✓ "+mark+"组":x?"等盖章":"等清单",done?col:muted,15));
          if(x&&n===2)body=place("tag"+k,"给 "+boxLabel(k)+" 盖章",u-3,v-5,110,82,body);
          return body;
        };
        for(const [j,z] of ["a","b"].entries()){
          const v=8+j*107,col=j?gold:mint;
          const delivered=art.includes(z);
          out+=R(17,v,634,97,"#133542",edge)+T(76,v+42,(j?"乙组":"甲组"),col,19)+
             T(76,v+68,groups[j].length+" 箱",white,15);
          out+=each(groups[j],(k,i)=>rack(j,k,i,delivered||s.tags.includes(k),col));
          const slot=R(536,v+11,98,74,delivered?col:ink,col)+T(585,v+42,delivered?"已登记":x?"等盖章":"放清单",delivered?ink:col,16)+
           T(585,v+66,delivered?"✓":x?"○":"＋",delivered?ink:muted,18);
          out+=!x?add("slip"+z,"放清单到"+(j?"乙":"甲")+"组",536,v+11,98,74,slot,2):slot;
        }
        for(const [j,z] of ["a","b"].entries()){
          const col=j?gold:mint,u=17+j*324;
          const label=x?(j?"乙":"甲")+"组的章":groups[j].map(boxLabel).join("  ")+"  ·  清单";
          const mark=R(u,234,309,53,s.tool===z?col:ink,col,6)+T(u+154,267,(art.includes(z)?"✓  ":"")+label,s.tool===z?ink:col,17);
          out+=add(z,label,u,234,309,53,mark,2);
        }
      }
      title=["找出暂时不能送的箱子","把四箱物资分给两组",x?"给每个箱子盖章":"给两组放好清单","四箱物资已送出"][n];
      detail=[
        op===1?"点标着「△没查完」的箱子，把它们放到一边。留下「○ 可送」的箱子。点错了再点一次。":"系统把标着「△没查完」的箱子放到一边，留下「○ 可送」的箱子。",
        (op===1?"先点下方组名，再点上方要给这组的箱子。换组后分完剩下的。":"系统把四箱物资分给两组。")+(a?"甲组三箱，乙组一箱。":"甲组和乙组各两箱。"),
        x?(op===1?"先点下方的章，再点同一组的每个箱子。换个章，再给另一组盖章。点已盖章的箱子可撤销。":"系统给甲组的箱子盖甲组的章，给乙组的箱子盖乙组的章。"):
          (op===1?"按箱号找出每组的清单。先点下方清单，再点对应组右边的「放清单」。点错可再点一次取下。":"系统对照箱号，把两张清单分别放到甲组和乙组。"),
        "两箱还在等检查，另四箱已送出。"+(x?"每箱都盖了甲组或乙组的章。":"每组都有一张写着箱号的清单。")][n];
      subtitle=["检查箱子","分配物资","记下每箱的去向","送货记录"][n];
      note=c.valid.includes(s.v)?"这一步已完成，还可以调整":n===0?"把没查完的箱子放到一边":
        n===1?"看下方数字，检查每组的箱数是否分对了":x?"看清组名，给每个箱子盖对应的章":"按箱号给两组各放一张清单";
      code=s.v;
    }
    if(s.hint){code="";note=s.hint}
    if(n===2&&id==="K72"&&!s.applied)code="";
    const full=c.valid.includes(code);
    const svg='<svg class="c-board" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 668 300" aria-label="'+title+'">'+out+'</svg>';
    if(still)return {svg,code:full?code:""};
    const info='<div class="c-instructions"><div class="c-brow">'+subtitle+'</div><strong>'+title+'</strong><div class="c-explain">'+detail+'</div>'+tools+
      (n===3?"":'<div class="c-edit">'+(op===1?'<button type="button" data-craft="clear">↺  重做本步</button>':'<span>系统演示</span>')+
       '<span class="c-status">'+(op===1?(full?"可以确认":"可以调整"):full?"演示结束":"请观看")+'</span></div>')+'</div>';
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
    const toggle=(z,max)=>{if(s.v.includes(z))s.v=s.v.replace(z,"");else if(s.v.length<max)s.v+=z;else s.hint=id==="K14"?"点已选的箱子，取消后再换一个":"点已选的单子，取消后再换一张"};
    s.hint="";
    if(key==='clear'){Object.assign(s,start(c));return}
    if(id==="K08"){
      if(n===0)put(+key[4],last);
      else if(n===1){
        if(key==="run"){
          if(s.v.includes("_"))s.hint="先选一种线条和一种颜色";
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
          if(!s.tool)s.hint="先选一个标记，再点路牌";
          else if(("pc".includes(s.tool))!==(last==="0"))s.hint="东边选「能走」，西边选「先别走」";
          else put(+last,s.tool);
        }else s.tool=key;
      }else{
        if(key.startsWith("highlight")){
          if(x!==(last==="0"))s.hint=x?"这次要突出东边，请点东边的路牌":"这次要突出西边，请点西边的路牌";
          else if(s.v.includes("_"))s.hint="要各选一种边线和底色";
          else s.applied=true;
        }else{put("tbs".includes(key)?0:1,key);s.tool=key;s.applied=false}
      }
    }else if(id==="K31"){
      if(n===0)toggle(last,2);
      else if(n===1)toggle(last,4);
      else if(key.startsWith("stamp")){
        const zone=+last<3?"a":"b";
        if((+last%2===0)!==x)s.hint=x?"确认条要贴在登记单上":"电压单要附在核对单上";
        else if(!s.v.includes(zone)&&s.tool!==zone)s.hint="先点下方"+(zone==="a"?"甲线":"乙线")+(x?"的确认条":"的电压单");
        else{toggle(zone,2);s.tool=""}
      }else s.tool=key;
    }else if(id==="K14"){
      if(n===0)toggle(last,2);
      else if(n===1){
        if(key.startsWith("sort")){
          if(!s.tool)s.hint="先点下方的甲组或乙组";
          else put(+last,s.v[+last]===s.tool?"_":s.tool);
        }else s.tool=key;
      }else if(key.startsWith("tag")){
        const k=+last,keys=[1,3,4,5], zone=answers[1][keys.indexOf(k)],z=zone==="1"?"a":"b";
        if(s.tags.includes(k))s.tags.splice(s.tags.indexOf(k),1);
        else if(s.tool!==z){s.hint=z==="a"?"请先选甲组的章":"请先选乙组的章";return}
        else s.tags.push(k);
        const complete=keys.every((v,i)=>answers[1][i]!==zone||s.tags.includes(v));
        if(s.v.includes(z)!==complete)toggle(z,2);
      }else if(key.startsWith("slip")){
        if(!s.v.includes(last)&&s.tool!==last)s.hint="先选下方箱号相符的清单";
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
      if(done)c.set(code,c.game?note:"演示结束，可以继续。");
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
  // Reconstruct the submitted artifact at this step, never the demonstration's
  // default answer, a later step, or an inferred history of individual clicks.
  function snapshot(c,code){
    if(!c||!["K08","K72","K31","K14"].includes(c.id)||![0,1,2].includes(c.n)||
       !["A","B"].includes(c.plan)||(c.n===2&&!["X","Y"].includes(c.change))||
       !Array.isArray(c.answers)||c.answers.length!==c.n||typeof code!=="string"||
       !code||!Array.isArray(c.valid)||!c.valid.includes(code))return "";
    const steps=c.route?.steps;
    if(!steps?.[c.n]?.valid?.includes(code)||
       !c.answers.every((value,i)=>typeof value==="string"&&steps[i]?.valid?.includes(value)))return "";
    const state=start(c);
    for(const key of path(c,code))manipulate(c,state,key);
    const image=plate(c,state,true);
    return image.code===code?image.svg:"";
  }
  window.ArkLab.craft={html,mount,snapshot};
})();
