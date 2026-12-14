const [arkScene, arkHero] = (() => {

  // Original vector sets, built entirely offline. Each instance owns its paint servers.
  let serial = 0;
  const many = (n, fn) => Array.from({length:n}, (_,i)=>fn(i)).join("");
  const f = x => +x.toFixed(2);
  const group = (x,y,inside,scale=1,rot=0,extra="") =>
    `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${scale})" ${extra}>${inside}</g>`;
  const p = (d,color,extra="") => `<path d="${d}" fill="${color}" ${extra}/>`;
  const l = (d,color,width=2,extra="") => p(d,"none",`stroke="${color}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round" ${extra}`);
  const rect = (x,y,w,h,col,r=0,extra="") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${col}" rx="${r}" ${extra}/>`;
  const disk = (x,y,r,col,extra="") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${col}" ${extra}/>`;
  const oval = (x,y,rx,ry,col,extra="") => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${col}" ${extra}/>`;
  const alpha = n => `opacity="${n}"`;
  const ring = (x,y,r,c,s=2) => disk(x,y,r,"none",`stroke="${c}" stroke-width="${s}"`);
  const stops = colors=>colors.map((v,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${v[0]||v}" stop-opacity="${v[1]??1}"/>`).join("");
  function gradient(id,colors,axis="v") {
    const body=stops(colors.map(v=>Array.isArray(v)?v:[v,1]));
    return axis==="r" ? `<radialGradient id="${id}">${body}</radialGradient>` :
      `<linearGradient id="${id}" x1="0" y1="0" x2="${axis==="v"?0:1}" y2="${axis==="h"?0:1}">${body}</linearGradient>`;
  }
  const ink="#091f2c", coal="#133242", slate="#315568", teal="#38747b",
        gold="#ffbc61", ivory="#ffebbb", mint="#9ffde1", copper="#b8613c";
  function paintBox(id) {
    const u=name=>`url(#${id}${name})`;
    const grad=(name,colors,axis)=>gradient(id+name,colors,axis);
    const defs = grad("metal",["#718e8b","#325260","#1d394b","#152e40"])+
      grad("steel",["#112e41","#749091","#b6bd9d","#577578","#163c47"],"h")+
      grad("edge",["#a14126","#dd7440","#ffbe65","#ef9e55","#995436"],"h")+
      grad("brass",["#ffe5a7","#ffb760","#db743e","#8b402e"])+
      grad("enamel",["#fff7cf","#ffdda1","#e39765","#846555"])+
      grad("glaze",["#284d61","#0b2638","#183f52"],"d")+
      grad("glass",["#b3fff0","#5ebfb3","#24768a","#173b57"],"d")+
      grad("light",[[mint,.65],["#4bf8d2",.22],["#48fff3",0]],"r")+
      grad("ember",[["#fff8ba",.92],["#ffb655",.4],["#f1803d",0]],"r");
    return {u,grad,defs};
  }
  function artHero() {
    const {u,defs}=paintBox("arh"+(++serial)+"-");
    const shoe=(x,y,side)=>`<g class="foot-${side}">`+
      rect(x+2,y-9,14,27,coal,6)+rect(x,y,20,11,u("brass"),5)+
      rect(x-2,y+7,28,15,ink,7)+rect(x,y+8,24,9,u("enamel"),5)+
      rect(x+5,y+10,10,2,"#fff6cd",1)+`</g>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 116 152" aria-hidden="true" focusable="false"><defs>${defs}</defs>`+
      oval(55,145,44,5,ink,alpha(.27))+
      shoe(65,124,"r")+
      rect(66,90,26,31,ink,12)+disk(84,114,10,u("brass"))+
      rect(9,74,34,45,ink,9)+rect(12,78,26,33,u("metal"),7)+
      rect(13,85,11,19,u("brass"),3)+rect(14,89,9,4,ivory)+
      shoe(33,125,"l")+
      rect(27,70,56,61,ink,19)+rect(32,77,48,45,u("metal"),14)+
      p("M36 84L77 84Q84 100 78 115L67 119H44Q36 103 36 84Z",u("enamel"))+
      rect(57,94,19,17,ink,4)+disk(66,102,5,"#52cdbf")+disk(66,101,3,mint)+
      l("M23 76Q52 95 84 76L86 83Q71 99 28 90","#863827",6)+
      l("M19 79Q52 94 84 80","#e86932",8)+
      p("M35 81Q24 76 1 92L12 94L3 103Q22 102 35 90Z","#dc5026")+
      l("M7 90Q23 81 30 85",gold,3)+
      disk(35,100,14,ink)+disk(35,99,11,u("brass"))+
      rect(26,100,22,19,ink,9)+rect(29,98,16,17,u("enamel"),7)+
      disk(38,118,9,coal)+rect(31,110,17,6,gold,3)+
      l("M36 29L30 8",coal,4)+disk(30,8,7,ink)+disk(30,8,5,gold)+disk(29,6,2,ivory)+
      rect(11,16,94,70,ink,32)+rect(15,19,88,62,u("enamel"),29)+
      l("M26 32Q37 16 69 22","#fffada",3)+
      rect(83,42,24,28,coal,10)+rect(85,44,21,23,u("brass"),9)+
      rect(33,26,67,52,"#7f533b",23)+rect(34,27,65,48,ink,21)+
      rect(37,30,59,40,u("glaze"),18)+
      p("M41 45Q45 31 59 33L81 33Q65 35 57 46L38 54Z","#8ac4c9",alpha(.4))+
      oval(57,51,12,16,u("light"))+oval(83,51,12,16,u("light"))+
      rect(54,45,7,13,mint,4)+rect(80,45,7,13,mint,4)+
      l("M67 59Q70 62 73 59",mint,2)+
      disk(23,54,15,ink)+disk(23,53,12,u("brass"))+disk(23,53,8,coal)+
      l("M20 52H26M20 56H26",gold,2)+
      rect(40,73,49,5,ivory,3)+`</svg>`;
  }


  const skies=[
    {sky:["#174b64","#599aaa","#f3b379","#ffd68d","#94c9b7","#286077"],sun:[910,184,97],cloud:"#ffe7af",shade:"#db8d79",mount:["#d7ac83","#9e8884","#66818b","#45667a","#28485c"],sea:["#f5cf98","#65aaac","#193e54"]},
    {sky:["#175474","#4591a9","#86cfd0","#e5e3b9","#6ec0c0","#316e87"],sun:[1090,91,66],cloud:"#fff7d9",shade:"#91c7c8",mount:["#a1c7be","#85b3b3","#6898a3","#3c7285","#224c62"],sea:["#a4dad4","#4c9fae","#144562"]},
    {sky:["#232843","#525179","#b67588","#f6a36d","#fac49d","#226679"],sun:[545,256,121],cloud:"#ffc089",shade:"#9a5d77",mount:["#c48e81","#a16e7b","#725d79","#464f71","#253954"],sea:["#e4a486","#6c6881","#12364e"]},
    {sky:["#143450","#437f96","#afbdab","#ffc77e","#ffdb92","#1d5b75"],sun:[1176,209,187],cloud:"#fff0bc",shade:"#c97b63",mount:["#e8af7b","#b08779","#788394","#3e7084","#224660"],sea:["#eec288","#4f9a9f","#194760"]},
  ];
  const randomizer=(seed)=>()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  function horizon(z,u,cover) {
    const rand=randomizer(8247+z*551), theme=skies[z], [sx,sy,r]=theme.sun;
    function cloud(x,y,size,flip,brilliance) {
      return group(x,y,
        p("M-200 8Q-150 7-136 1Q-125-8-112-6Q-84-28-65-24Q-49-40-12-34Q28-92 67-51Q93-55 113-22Q146-25 155-11Q174-15 201 4Q241 10 267 11L203 13L138 14L113 22L4 21L-23 18L93 14L52 11L-114 9Z",theme.cloud)+
        p("M-110 8Q-73 5-60-11Q-22-34-6-22Q6-49 29-44Q42-52 68-39Q86-44 102-15Q125-14 135-3Q174-2 181 11L47 13Z",theme.shade,alpha(.54))+
        p("M-149 18L-43 15L-21 18L-130 21ZM159 23L223 19L265 22L193 25Z",theme.cloud),
        `${size} ${size}`.replace(/^/,flip?"-":""),0,alpha(brilliance));
    }
    function mountains(layer,base,height) {
      let pts=[[-28,base]],x=-28;
      while(x<1640) {
        const nx=x+f(rand()*128+50),top=f(base-(.25+.75*rand())*height), pass=f(base-height*(rand()*.27));
        pts.push([nx-37,top+38],[nx-13,top+18],[nx,top],[nx+12,top+7],[nx+37,pass]);
        x=nx+36;
      }
      let ridges=p(`M${pts.map(pt=>pt.join(" ")).join("L")}L1720 490H-20Z`,theme.mount[layer]);
      for(let i=3;i<pts.length;i+=5) {
        const [a,b]=pts[i], sign=a<sx?1:-1;
        ridges+=group(a,b,p("M0 0L12 7L31 47L14 30L13 49L5 17L-1 20Z",theme.cloud,alpha(.18)),`${sign} 1`);
      }
      return ridges;
    }
    function skiff(x,y,scale) {
      return group(x,y, l("M-95 1Q-91-2-66-1L-42 0M-79 9H-24",theme.cloud,1.5,alpha(.7))+
        p("M-42-2Q-36-23-5-23Q29-23 45-6Q34 9-6 9Q-31 10-42-2L-52 10L-47-2L-54-15Z",theme.mount[4])+
        p("M-36-6Q-8-25 36-9L20-17Q-12-32-36-6",theme.cloud)+
        l("M-16 7L-8 17H13L24 4M-5 7V16M11 7V16",theme.mount[4],2)+
        rect(-10,13,25,7,theme.mount[4],2)+rect(-5,15,8,2,theme.cloud),
        scale,-3,alpha(.82));
    }
    const seaY=cover?353:303;
    return rect(0,0,1600,600,u("sky"))+
      many(100,()=>disk(f(rand()*1600),f(rand()*172),f(.45+rand()*.75),ivory,alpha(f(.14+rand()*.46))))+
      disk(sx,sy,r*2.1,u("aura"))+disk(sx,sy,r,"#fff0b5")+
      disk(sx,sy,r-5,u("sun"))+ring(sx,sy,r+9,ivory,1)+
      (cover?ring(sx,sy,r+23,ivory,.85)+ring(sx,sy,r+28,ivory,.5):"")+
      `<g class="mists">`+
      cloud(260,115,1.9,false,.72)+cloud(1636,144,1.7,true,.82)+
      cloud(77,69,.68,true,.38)+cloud(622,76,.73,true,.35)+
      cloud(996,134,.53,true,.4)+cloud(479,194,1.35,true,.76)+
      cloud(1368,208,1.25,false,.61)+cloud(721,159,.67,false,.87)+
      cloud(sx-116,sy+.3*r,.52,true,.65)+
      many(24,()=>oval(f(rand()*1700),f(35+rand()*205),f(17+rand()*104),f(.55+rand()*2),theme.cloud,alpha(f(.16+.48*rand()))))+
      `</g>`+
      mountains(0,seaY-29,120)+mountains(1,seaY-13,85)+
      cloud(112,seaY-25,1.65,false,.72)+cloud(1339,seaY-15,1.82,true,.7)+
      mountains(2,seaY+11,72)+rect(0,seaY-72,1600,82,u("mist"))+
      rect(0,seaY,1600,600-seaY,u("sea"))+
      many(78,()=>rect(f(1600*rand()),f(seaY+190*rand()),f(4+63*rand()),f(.65+rand()*1.5),theme.cloud,1,alpha(f(.14+rand()*.42))))+
      many(36,()=>rect(f(sx-117+rand()*184),f(seaY+150*rand()),f(26+100*rand()),f(2+rand()*2.5),theme.cloud,2,alpha(.55)))+
      p(`M0 ${seaY-162}L42 ${seaY-133}l17 16 47 12 27 32 24-3 50 40 39 6 19 29 59 7 38 35 83 8L0 ${seaY+29}Z`,theme.mount[3])+
      p(`M1600 ${seaY-133}l-54-14-46 59-56 20-18 32-55 7-43 27-39 12-44 33 440 1Z`,theme.mount[3])+
      group(cover?630:405,cover?77:106,skiff(0,0,cover?.65:.54)+skiff(-83,39,.32))+
      skiff(cover?1436:1214,cover?95:142,.34)+
      many(22,i=>{
        const t=rand(), w=f(.27+t*.7);
        return group(f((i%2?(cover?1444:866):(cover?702:540))+rand()*177),f((i%2?99:185)-rand()*75),
          p("M-14-6Q-2-5 0 0Q4-6 13-4Q4-3 0 5Q-3-2-14-6Z",theme.mount[4]),w,f(rand()*52-26),alpha(.77));
      });
  }


  function poster(u) {
    const rand=randomizer(607387);
    const windows=(x,y,n,dx=15,w=9,h=12)=>group(x,y,
      many(n,k=>rect(k*dx,0,w+3,h+4,ink,2)+rect(k*dx+2,2,w,h,
        (k*3+n)%7===1?"#e98d47":k%5===0?teal:ivory,1)));
    const rope=(a,b,t)=>l(`M${a}Q${b} ${t}`,ink,2.5)+l(`M${a}Q${b} ${t}`,gold,.75,'transform="translate(0 -1)"');
    const mast=(x,y,sz)=>group(x,y,l("M-9 140L0 0L7 140M0 134V4M-16 45H15M-22 76H22M-18 88H18",ink,3)+
      disk(0,0,4,gold)+rect(-9,72,18,29,u("brass"))+
      p("M0 3Q-18-6-41 4Q-68 14-90-1L-67 19L-80 26Q-53 32-34 18Q-16 9 0 22Z","#c0492a")+
      p("M0 3Q-18-6-41 4Q-68 14-90-1Q-61 22-40 8Q-21-2 0 9Z",gold)+
      p("M0 11L-17 8L-32 13L-20 12L0 18Z",ivory),sz);
    const tower=(x,y,w,h,c=u("metal"))=>group(x,y,
      rect(-w/2,-h,w,h,c,5)+rect(-w/2+5,-h+8,w*.67,h-8,coal)+
      many(Math.ceil(h/34),k=>rect(-w/2-2,-h+5+k*28,w+4,5,ink,1)+
        windows(-w/2+6,-h+12+k*28,Math.max(1,Math.floor((w-7)/13)),12,6,6))+
      rect(-w/2-4,-h,w+8,7,u("brass"),1));
    const dome=(x,y,size)=>group(x,y,
      p("M-93 0A93 91 0 0 1 93 0Z",ink)+
      p("M-88 0A88 86 0 0 1 88 0Z",u("glass"))+
      p("M-85-20Q-77-79 0-86Q46-85 71-48Q10-72-85-20",ivory,alpha(.52))+
      p("M-86 0L-77-22L-62-24L-57-39L-33-40L-27-57L-9-47V-23L3-35H13L27-51L36-31L47-32L51-15L64-32L69-5L85-7L86 0Z",teal,alpha(.63))+
      l("M-82-25Q0-8 82-25M-63-61Q-2-42 63-61M-55 0Q-55-73 0-86Q55-73 55 0M0-86V0",coal,4)+
      l("M-84-27Q0-11 84-27M-60-62Q-2-47 60-62",ivory,1.5)+
      rect(-96,-4,192,13,ink,3)+rect(-93,-5,186,6,gold)+
      rect(-17,-91,34,7,ink,3)+rect(-8,-97,16,7,u("brass"),2),size);
    const smokestack=(x,y,size)=>group(x,y,
      p("M-15 80V11H17L21 80Z",u("edge"))+rect(-17,20,35,24,coal)+rect(-18,16,37,8,ink,2)+
      rect(-18,4,35,12,u("metal"),2)+rect(-19,1,38,5,ink)+
      p("M16 0C0-43-64-14-98-44C-124-68-165-48-192-70C-166-29-119-54-102-27C-83-4-66-12-42-7Q-24-7-12 0Z",ivory,alpha(.47))+
      l("M-10-8C-53-28-73-12-90-29C-121-57-150-44-182-60",ivory,3,alpha(.45)),size,-7);
    const sail=(x,y,s)=>group(x,y,p("M0 0L-208-143L-138-152L-27-111L39-52Z",ink)+
      p("M-15-80L-138-152L-207-143L-45-85L7-37Z",u("brass"))+
      p("M-154-118L-63-73L-8-22L-26-26Z",teal)+
      l("M-200-143L-139-151L-33-112",ivory,3)+
      l("M-157-141L-84-122M-113-113L-66-97",ink,3),s);
    const bridge=(x,y,size)=>group(x,y,
      p("M-69 71L-89-6H93L66 69Z",u("metal"))+
      p("M-68 70L-88-6H27L19 67Z",coal)+
      many(5,k=>group(k*29-59,1,p("M-14 0H8L11 23H-9Z",ink)+p("M-11 1H6L8 19H-7Z",k%2?mint:ivory)))+
      rect(-96,-15,196,16,u("brass"),4)+rect(-104,-21,213,9,ink,2)+
      p("M-74 29L84 29L78 44L-70 44Z",u("edge"))+
      rect(-73,45,149,13,ink)+windows(-59,47,10,12,6,5)+
      rect(-59,-34,116,14,coal,4)+rect(-41,-39,78,9,ink),size);
    const ship=
      l("M60 305L52 170L165 221L330 105L435 215L480 7L589 181L767 140L803 306",ink,2)+
      rope("50 217","245 247","482 19")+rope("766 221","597 170","480 9")+
      rope("50 181","197 285","329 121")+rope("332 122","460 105","481 7")+
      rope("624 171","677 206","767 152")+rope("477 46","542 181","749 193")+
      mast(48,163,.71)+mast(331,98,.84)+mast(480,8,1.04)+mast(767,134,.7)+
      p("M18 265L-36 180L83 203L212 240L215 290Z",u("metal"))+
      sail(149,259,.85)+sail(100,288,.7)+
      tower(198,248,89,67)+smokestack(201,133,.78)+smokestack(223,107,1.05)+
      tower(244,238,65,98)+tower(368,238,44,95)+tower(428,228,56,113)+
      tower(483,228,77,133)+tower(535,231,40,90)+tower(567,246,47,89)+
      tower(618,244,39,131)+mast(613,66,.5)+
      rect(457,90,49,11,u("brass"))+dome(480,91,.29)+
      bridge(468,117,.81)+
      tower(287,251,120,54)+dome(294,205,.85)+
      tower(372,246,100,58)+dome(372,189,.48)+
      tower(656,247,90,89)+dome(655,154,.46)+bridge(688,192,.8)+
      tower(547,257,173,62)+dome(551,205,1.09)+
      rect(106,223,662,53,u("edge"),10)+rect(139,230,609,36,coal,5)+
      windows(154,236,37,15,8,13)+
      rect(332,210,159,52,u("metal"),5)+windows(341,216,9,15,10,10)+
      p("M86 275L-48 227L-32 195L113 224L156 255Z",u("brass"))+
      p("M-75 256L113 238L213 259H670Q773 251 870 184L840 239L791 268L787 301L566 377L128 360Z",u("hull"))+
      l("M148 263H672Q759 255 863 191",ivory,5)+
      p("M21 269L173 282L725 275L859 219L803 311L720 364L581 409L306 411L186 388L55 330Z",ink)+
      p("M114 297L328 265L702 265L848 221L799 312L696 349L325 390L169 349Z",u("hull"))+
      p("M308 380L676 347L801 302L748 350L602 390L415 403Z",u("metal"))+
      p("M505 305L636 288L689 262L838 208L796 277L680 320L525 338Z",u("brass"))+
      p("M663 296L793 242L766 276L696 302Z",ink)+
      p("M690 282L760 253L744 270L686 290Z",mint)+
      l("M786 285L668 329L432 362M719 330L577 371M416 383L576 368",gold,3)+
      l("M797 299L675 347L530 370",ink,7)+
      many(9,j=>group(322+25*j,316,rect(0,0,20,24,ink,3)+rect(2,3,16,8,ivory,2),1,-5))+
      many(10,j=>group(328+23*j,390-2*j,rect(0,0,8,20,ink,1),1,-26))+
      p("M468 375L382 435L262 442L344 377Z",ink)+
      p("M419 386L354 424L287 438L348 391Z",copper)+
      p("M488 341L336 300L15 305L157 366L354 383Z",coal)+
      p("M429 324L232 310L-75 315L-142 343L171 353L353 371Z",ink)+
      p("M431 322L227 298L-81 314L-140 342L-38 327L284 338Z",u("brass"))+
      p("M376 319L197 310L-51 317L192 328Z",ivory)+
      l("M-28 343L153 346M33 352L257 362",gold,3)+
      cog(252,321,1.29,u,true)+cog(114,314,.79,u,true)+
      group(576,295,
        disk(0,0,71,ink)+ring(0,0,63,u("edge"),10)+ring(0,0,51,teal,4)+
        many(12,j=>group(0,0,l("M0-60V-51",ivory,3),1,j*30))+
        disk(0,0,45,u("glass"))+ring(0,0,43,mint,2)+
        p("M0-52L13-12L45 0L13 12L0 52L-14 12L-45 0L-14-12Z",ivory)+
        p("M0-52L11-12L0 0L-11-11ZM0 52L11 12L0 0L-11 11Z",gold)+
        disk(0,0,11,ink)+disk(0,0,7,mint)+
        disk(0,0,86,u("light"),'class="light"'))+
      l("M849 219L932 191M839 226L898 212",ink,4)+
      l("M859 218L927 192",ivory,1.4)+
      l("M766 141Q801 171 931 191",ink,2)+
      ring(865,188,7,ink,3)+disk(865,188,4,gold)+
      many(3,j=>group(224+j*191,402,rect(0,-22,67,31,u("metal"),8)+
        rect(6,5,55,10,ink,4)+rect(12,10,42,6,mint,4)+
        oval(31,18,68,38,u("light"),'class="light"')+
        p("M15 13L50 13L76 88L-14 88Z",u("shaft")),j===0?.81:1));
    return many(28,j=>oval(f(706+rand()*699),f(447+135*rand()),f(49+rand()*117),f(2+rand()*5),ink,alpha(.28)))+
      group(646,52,`<g class="drift">${ship}</g>`,1.00,-2)+
      many(40,j=>rect(f(575+rand()*820),f(486+rand()*126),f(14+114*rand()),f(.7+rand()*2),ivory,1,alpha(.46)))+
      p("M0 525L135 492L312 521L472 512L599 531L655 524L747 550L840 561L917 600H0Z",coal)+
      p("M1180 600L1317 556L1412 549L1470 491L1536 477L1600 381V600Z",coal)+
      p("M1282 600L1499 561L1560 539L1600 502V600Z",ink)+
      many(44,j=>group(f(rand()>.5?1460+rand()*162:595+rand()*180),f(528+rand()*73),
        p("M0 28Q0-16-15-28Q3-18 5 2Q14-12 22-14Q7 9 7 25Z",ink),f(.7+rand()*1.1),f(24-rand()*54)))+
      rect(0,461,1600,139,u("base"))+rect(0,0,1600,600,u("shade"));
  }

  function cog(x,y,size,u,on=false) {
    const blade= p("M4-10L13-47Q31-46 44-27L11-3Z",u("metal"))+l("M4-10L13-47",slate,2);
    return group(x,y,disk(0,0,60,ink)+ring(0,0,57,u("enamel"),3)+ring(0,0,52,u("brass"),5)+
      `<g${on?' class="rotor"':""}>${many(6,i=>group(0,0,blade,1,60*i))}</g>`+
      disk(0,0,14,u("brass"))+disk(0,0,8,coal)+disk(0,0,4,mint),size);
  }
  function rivets(x,y,num,spacing,size=2,c=slate){
    return many(num,i=>disk(x+i*spacing,y,size+1,ink)+disk(x+i*spacing,y-.8,size,c));
  }
  function conduit(d,width=14,c="#ae5d39",light="#e69952"){
    return l(d,ink,width+6)+l(d,c,width)+l(d,light,width*.31,`transform="translate(-1 -1)"`);
  }
  function deck(z,u,training) {
    const rand=randomizer(5058+z);
    const frame= group(0,0,
      p("M-13-15H157L108 35L68 38L17 136L18 408H-11Z",ink)+
      p("M23 44H59L21 100Z",slate)+
      p("M19 5H140L110 26H19Z",u("metal"))+
      l("M28 86L59 41L94 33L129 9",teal,7)+l("M26 102L59 52",gold,3)+
      l("M10 120V350",slate,6)+l("M17 135V350","#b26748",3)+
      rect(-4,55,19,82,u("brass"),3)+rect(-6,84,25,31,coal,4)+
      rect(-3,91,19,6,mint,2)+rect(-3,102,19,3,slate,1)+
      rect(-6,308,31,113,u("metal"),4)+
      p("M12 316L33 324V376L51 421H5Z",coal)+l("M21 327V383L37 417",slate,4)+
      rect(-2,318,17,65,ink,6)+rect(3,326,6,46,u("brass"),2)+
      rivets(32,16,3,27,2));
    const gantry = [
      many(5,i=>group(82+i*348,0,p("M0 415L12 116L21 91L27 108L40 415Z",coal)+
        rect(-6,135,50,22,teal)+rect(-5,126,47,12,copper)+rect(16,79,8,30,coal)+
        l("M-66 193L19 122L129 192M-25 144H76",coal,4)+l("M23 116L49 172L-15 216L56 242",coal,5),.94,0,alpha(.29))),
      many(3,i=>group(282+478*i,24,
        p("M-16 351L-26 78L-9 53H22L34 364Z",coal)+
        p("M-123 67L-17 43L197 66L199 78H-123Z",slate)+
        l("M-124 67H199L-10 16L-125 67M-10 48L-10 17M149 75V215M164 74V215",coal,5)+
        rect(132,213,55,48,teal)+rect(138,218,43,38,copper)+l("M145 226L177 248M145 248L177 226",ivory,3),.88,0,alpha(.55))),
      many(4,i=>group(77+438*i,66,p("M0 318L12 57L22 15L33 58L48 336Z",coal)+
        rect(-9,86,61,30,slate,6)+rect(-1,80,50,8,teal,1)+
        l("M-21 65L21 98L48 68M-25 58L21 87L57 58M20 16V-18",ink,4)+
        disk(20,-14,4,gold)+ring(20,-14,19,gold,1)+ring(20,-14,27,gold,1),.9,0,alpha(.56))),
    ][z];
    function separator(i) {
      const body=p("M-79 444L-57 344L-46 317L-34 133L-46 96L-43 53H34L48 107L33 155L49 326L74 438Z",ink)+
        p("M-24 126H24L39 326H-39Z",u("metal"))+rect(-17,146,34,153,ink,6)+
        rect(-9,153,18,139,u("edge"),5)+rect(-5,157,4,132,gold,2)+
        p("M-40 96L-109 16H109L40 97Z",u("metal"))+
        l("M-25 94L-101 29M26 96L100 29",ink,12)+
        rect(-43,72,86,53,u("metal"),4)+cog(0,87,.59,u,true)+
        rect(-20,187,40,15,coal,3)+rect(-20,222,40,15,coal,3)+
        rect(-16,191,32,5,teal,2)+rect(-16,226,32,5,teal,2)+
        rect(-35,299,70,39,u("metal"),5)+rect(-29,303,58,24,ink,3)+
        many(4,j=>rect(-24+13*j,308,8,13,j%2?gold:ivory,1))+
        p("M-39 333H39L54 385H-54Z",u("metal"))+
        l("M-15 352H15M-20 367H20",coal,6)+
        rect(-48,384,96,50,coal,7)+rect(-53,398,106,30,ink,3)+
        rivets(-33,413,4,22,3)+
        group(0,0,frame)+group(0,0,frame,"-1 1");
      if (i===2) return group(800,0,
        l("M-183 4Q-62 179 129-11",coal,6)+
        l("M-188-10Q-69 123 117-3",ink,5)+
        rect(-104,16,208,22,ink,8)+rect(-69,27,138,17,coal,6)+
        rect(-53,34,106,9,ivory,2)+oval(0,49,116,35,u("ember"),'class="light"')+
        p("M-53 43H53L-116 399H-347Z",u("shaft"),alpha(.26)));
      return group(i*400,0,body);
    }
    const cables=many(4,i=>group(400*i,0,
      l(`M0 -4Q168 ${i===1?158:185} 379 8`,ink,5)+
      l(`M37 -4Q134 ${i===2?215:166} 400 1`,coal,3)+
      l("M114 -6Q247 136 344 8",ink,4)+
      l("M4 15Q268 94 431 1",slate,2)+
      group(i%2?84:283,-10,l("M0 13V121",ink,4)+rect(-9,108,18,24,coal,4)+
        p("M-20 146L-10 126H10L20 146Z",u("brass"))+rect(-17,145,34,5,ivory,2)+
        oval(0,149,48,42,u("ember"),'class="light"')+
        p("M-17 150H17L-2 342H-168Z",u("shaft"),alpha(.62)),.89)
    ));
    const flooring=rect(0,416,1600,142,u("deck"))+
      many(7,i=>rect(0,420+i*18,1600,2,ink,0,alpha(.38)))+
      many(20,i=>l(`M${i*91-56} 419l${i*6-55} 110`,ink,2,alpha(.62)))+
      many(87,i=>rect(f(rand()*1600),f(427+rand()*86),f(rand()*72+6),f(1+rand()*2),i%4?"#dfa468":ivory,1,alpha(.27)))+
      many(8,i=>group(200*i,0,rect(0,496,199,9,ink,2)+rect(5,497,154,3,"#a86d42")+
        rect(167,497,23,4,ivory,2)+rect(0,507,199,12,u("metal"))+rivets(47,514,4,35)))+
      rect(0,519,1600,83,ink)+
      conduit("M0 547H1600",19,"#7c3d31","#ce6c3b")+
      conduit("M0 576H1600",15,slate,teal)+
      many(9,i=>group(200*i,518,p("M-77 0L-52 27H-33L-26 79H26L33 27H52L77 0Z",u("metal"))+
        p("M-54 0L-38 15H38L54 0Z",ink)+
        rect(-20,14,40,61,ink,5)+rect(-15,21,30,32,u("metal"),3)+
        l("M-9 32H9M-9 40H9",ink,4)+rect(-10,59,20,6,i%2?gold:teal,2)+
        rivets(-39,18,2,78,2)))+rect(0,516,1600,84,u("base"));
    return gantry+
      `<g opacity=".8">`+l("M0 359H1600M0 383H1600",coal,4)+many(24,i=>rect(17+i*69,352,8,67,coal,3))+
      rect(0,350,1600,8,slate)+rect(0,349,1600,2,ivory)+`</g>`+
      rect(0,403,1600,17,u("metal"))+rect(0,411,1600,2,gold)+
      cables+many(5,separator)+
      rect(0,0,1600,20,ink)+rect(0,18,1600,6,slate)+
      many(17,i=>group(i*100,0,rect(4,-3,94,15,u("metal"),3)+rivets(15,5,2,70)))+
      flooring+
      (training ? practiceDeck(u) : many(4,i=>group(200+i*400,475,oval(0,-10,154,20,ink,alpha(.45))+oval(0,-7,121,14,ink,alpha(.6))+
        station(4*z+i,u))))+
      many(52,i=>disk(f(rand()*1600),f(44+rand()*406),f(.6+rand()*1.3),i%3?ivory:mint,`class="light" style="animation-delay:-${f(rand()*2.4)}s"`));
  }
  function practiceDeck(u) {
    const frond=(x,y,k)=>group(x,y,many(7,j=>group(0,0,
      p("M0 1Q-32-30-6-91Q28-62 0 1Z",j%3?teal:"#429686")+
      l("M0 1L-4-66",mint,2,alpha(.4)),f(.6+j*.07),-72+j*21))+
      p("M-41 0H41L31 61H-31Z",u("metal"))+rect(-44,-2,88,16,u("edge"),6)+
      rect(-33,51,66,8,ink,3),k);
    return frond(280,396,1.08)+frond(489,401,.87)+frond(1328,388,1.26)+
      group(1000,475,
        oval(0,-6,145,14,ink,alpha(.55))+
        rect(-107,-132,214,132,ink,7)+rect(-102,-112,204,85,u("metal"),5)+
        rect(-85,-100,170,59,ink,9)+rect(-80,-96,160,51,teal,7)+
        rect(-39,-74,78,12,coal,6)+rect(-35,-73,70,5,gold,2)+
        rect(-125,-140,250,23,ink,9)+rect(-122,-137,244,12,u("brass"),6)+
        rect(9,-158,99,18,coal,6)+oval(59,-155,51,8,ivory)+oval(59,-155,46,6,teal)+
        group(-103,-206,
          l("M64 17Q96 10 80 39Q77 45 63 44","#e3ab68",7)+
          p("M8 12H70L65 55Q63 65 54 65H22Q13 65 12 53Z","#f3e4b9")+
          p("M10 30H68L66 45H11Z","#47a79c")+
          oval(39,12,31,6,"#975f3e",'stroke="#fff3c9" stroke-width="4"')+
          l("M25-1C12-12 33-19 26-31M47-3C38-13 53-16 47-23",ivory,4,'class="light"')));
  }


  // Work areas share materials, footprint, depth and luminance.
  function station(i,u) {
    const shade="#668a87", fire="#e2733b", marine="#268887";
    const lens=(x,y,sz=1,halo=mint)=>group(x,y,disk(0,0,10,ink)+disk(0,0,7,halo)+
      disk(-2,-2,3,ivory)+disk(0,0,21,u(halo===mint?"light":"ember"),'class="light"'),sz);
    const grille=(x,y,w,n=3)=>group(x,y,many(n,j=>rect(0,7*j,w,5,shade,2)+rect(0,7*j-1,w,4,ink,2)));
    const dial=(x,y,size=1,angle=0)=>group(x,y,disk(0,0,22,ink)+disk(0,-1,19,u("brass"))+
      disk(0,-1,16,ivory)+many(9,j=>group(0,0,l("M0-13V-10",coal,1.5),1,j*26-104))+
      group(0,0,l("M0-13V3","#bc412d",2.3),1,angle)+disk(0,0,3,coal),size);
    const consoleBase=(x,y,w,h,metal=u("metal"))=>group(x,y,
      rect(-w/2+5,9,w-10,h-12,ink,6)+rect(-w/2+8,12,w-16,h-26,metal,5)+
      rect(-w/2+1,h-16,w-2,16,ink,5)+rect(-w/2+5,h-14,w-10,5,slate,3)+
      rect(-w/2+18,14,w-36,h-40,coal,5)+
      grille(-w/2+28,25,w*.28,Math.max(2,Math.min(5,Math.floor((h-50)/7))))+
      rect(w/2-75,16,48,h-45,ink,3)+
      many(4,k=>rect(w/2-70+k*10,23,7,h-58,k===0?mint:k===1?gold:teal,2))+
      rect(-w/2,0,w,17,ink,4)+rect(-w/2+1,1,w-2,10,u("brass"),3)+rect(-w/2+4,2,w-8,2,ivory)+
      rivets(-w/2+10,8,2,w-20));
    const cyanGrid=(w,h,c=teal)=>many(9,j=>l(`M${f(w*(j+1)/10)} 0V${h}`,c,1,alpha(.54)))+
      many(5,j=>l(`M0 ${f(h*(j+1)/6)}H${w}`,c,1,alpha(.6)));
    const scope=(x,y,w,h,d,c=u("metal"))=>group(x,y,
      rect(-w/2-5,-5,w+10,h+10,ink,12)+rect(-w/2,0,w,h,c,9)+
      rect(-w/2+4,2,w-8,3,ivory,2,alpha(.75))+
      rect(-w/2+9,9,w-18,h-18,ink,7)+rect(-w/2+12,12,w-24,h-24,u("glaze"),5)+
      group(-w/2+14,14,d)+
      p(`M${-w/2+13} ${Math.floor(h*.69)}V16H${-w/2+Math.floor(w*.65)}Z`,ivory,alpha(.066))+
      rivets(-w/2+8,h-8,2,w-16));
    const crate=(x,y,w,h,c=u("brass"))=>group(x,y,
      rect(0,0,w,h,ink,5)+rect(3,3,w-6,h-6,c,4)+rect(8,9,w-16,h-17,coal,4,alpha(.4))+
      l(`M8 10L${w-10} ${h-9}M8 ${h-9}L${w-10} 10`,ivory,3,alpha(.52))+
      rect(1,7,w-2,7,ink,2)+rect(w/2-10,7,20,7,ivory,1)+
      rect(2,h-8,w-4,5,coal,1)+rect(3,1,6,h-4,slate,1)+rect(w-9,1,6,h-4,slate,1));
    const board=(x,y,w,h,inner,angle)=>group(x,y,rect(0,0,w,h,ink,6)+
      rect(3,3,w-6,h-6,u("edge"),5)+rect(7,7,w-14,h-14,"#fff0c5",2)+
      rect(w/2-22,-5,44,19,coal,5)+rect(w/2-17,-2,34,11,shade,4)+
      rect(w/2-9,1,18,4,ink,2)+inner,1,angle);
    const list=(x,y,size,angle=0)=>group(x,y,board(-54,-74,108,148,
      many(4,k=>group(17,24+26*k,rect(0,0,16,16,k<2?marine:copper,3)+
      (k<2?l("M3 8L6 12L13 4",ivory,2.3):l("M4 8H11",ivory,2.5))+
      rect(23,2,k%2?37:45,5,slate,2)+rect(23,10,k%2?29:37,4,shade,2))),0),size,angle);
    const roller=(x,y,w)=>group(x,y,rect(0,0,w,27,ink,14)+rect(3,4,w-6,20,slate,12)+
      many(Math.floor(w/28),k=>disk(16+28*k,14,9,coal)+disk(16+28*k,14,5,u("brass"))));
    if(i===0) {
      const tube=(x,y,size)=>group(x,y,
        rect(-33,-140,66,142,ink,22)+rect(-26,-121,52,103,u("glass"),10)+
        rect(-18,-109,36,76,ink,10)+rect(-13,-105,26,69,mint,10)+
        many(5,j=>rect(-11,-96+j*12,22,6,"#219b98",3))+
        rect(-24,-114,4,83,ivory,2,alpha(.8))+oval(0,-72,57,75,u("light"),'class="light"')+
        rect(-31,-138,62,16,u("edge"),6)+rect(-34,-120,68,9,coal,4)+
        rect(-21,-146,42,10,u("steel"),4)+rect(-32,-28,64,25,u("edge"),4)+
        rect(-34,-33,68,7,ink,2)+rivets(-22,-14,3,22),size);
      return conduit("M-94-48V-118Q-94-142-61-142",12)+
        conduit("M92-51V-145Q92-161 58-161",14)+
        conduit("M-39-178V-197Q-39-214-20-214H18Q35-214 35-196V-188",10)+
        tube(-39,-73,.91)+tube(37,-73,.91)+consoleBase(0,-75,212,75)+
        dial(0,-41,.82,-24)+lens(-78,-53,.56)+lens(72,-53,.56,gold);
    }
    if(i===1) {
      const wave="M3 42H25L35 36L42 58L51 21L61 68L74 5L85 76L94 34L104 43H126L133 33L141 46L147 42H165";
      return conduit("M-86-159Q-126-159-126-118V-80Q-126-46-92-46",9)+
        conduit("M94-105Q126-105 126-68V-44Q126-33 91-33",9)+
        rect(-71,-89,140,42,u("steel"),8)+
        scope(0,-211,196,125,cyanGrid(168,96)+l(wave,mint,11,alpha(.12))+l(wave,mint,3.5)+disk(147,42,4,ivory)+
          rect(9,85,81,3,teal)+rect(95,85,22,3,mint)+rect(121,85,35,3,teal),u("enamel"))+
        p("M-92-87H92L118-62V-51H-118V-62Z",ink)+
        p("M-88-85H88L109-63H-109Z",slate)+
        many(11,j=>rect(-74+j*12,-78,9,8,j%3?ink:shade,1))+
        lens(80,-74,.72)+consoleBase(0,-63,239,63)+dial(-8,-30,.69,28);
    }
    if(i===2) {
      const valve=(x,y)=>group(x,y,disk(0,0,17,ink)+
        ring(0,0,13,fire,5)+l("M0-12V12M-12 0H12",gold,3)+disk(0,0,5,ivory));
      return scope(0,-201,224,142,cyanGrid(196,114)+
        conduit("M6 74H41V28H95V87H154V46H189",13,"#c36a36",gold)+
        conduit("M7 26H18V52H69V87H97",9,"#287277",mint)+
        valve(41,74)+valve(154,46)+lens(8,26,.81)+lens(188,46,.81,gold))+
        consoleBase(0,-68,230,68)+dial(5,-35,.8,-50)+
        conduit("M-108-125H-125V-35H-112",8)+conduit("M113-128H127V-35H113",8);
    }
    if(i===3) {
      return rect(-74,-144,16,116,u("steel"),4)+
        group(-44,-134,list(0,0,1.04),1,-11)+
        group(43,-137,list(0,0,1),1,9)+
        consoleBase(0,-80,215,80)+
        rect(-80,-49,107,16,ink,6)+rect(-73,-48,92,4,shade,2)+
        p("M-58-43H11L18-14H-53Z",ivory)+
        many(3,k=>rect(-49,-39+k*7,k%2?42:54,3,teal,1))+
        lens(53,-47,1)+lens(77,-47,.8,gold);
    }
  
  function crew(x,y,size=1,flip=false,teammate=false) {
    const jacket=teammate?u("glass"):u("brass");
    const face=teammate?"#d08d68":"#f2b277";
    const boot=(k)=>group(k,-27,rect(-13,-23,26,45,ink,8)+rect(-10,-23,20,32,slate,5)+rect(-13,0,24,13,copper,4)+rect(-13,9,34,18,ink,5)+rect(-9,12,28,7,coal,4));
    return group(x,y,boot(-17)+boot(16)+
      l("M13-103Q46-77 52-91L64-111",ink,24)+l("M13-103Q46-77 52-91L64-111",jacket,17)+
      disk(63,-112,12,ink)+disk(63,-112,9,face)+
      rect(-36,-124,69,86,ink,18)+rect(-31,-119,58,72,jacket,15)+
      rect(-18,-110,35,61,teal,4)+rect(-23,-100,45,8,ivory)+
      rect(-10,-89,20,14,ink,3)+rect(-6,-85,12,5,mint,2)+
      rect(-34,-64,66,13,ink,3)+rect(-6,-64,16,14,gold,1)+
      rect(-37,-125,72,16,coal,7)+
      l("M-23-104L-38-74L-16-62",ink,26)+l("M-23-104L-38-74L-16-62",jacket,19)+
      disk(-15,-62,12,ink)+disk(-15,-62,9,face)+
      rect(-42,-190,87,72,ink,33)+rect(-23,-176,67,53,face,23)+
      p("M-30-138Q-13-143-7-158L6-151L13-162Q21-156 42-159L38-181H-30Z",ink)+
      (teammate?rect(-9,-153,56,18,ink,7)+l("M2-149L-2-141M31-149L27-141",shade,3):
        rect(1,-149,6,10,ink,3)+rect(27,-149,6,10,ink,3)+
        oval(-4,-136,6,3,"#ed8260")+oval(34,-136,5,3,"#ed8260"))+
      l("M12-134Q17-130 22-134",ink,2.5)+
      p("M-48-165Q-50-216-1-216Q48-216 49-166Z",ink)+
      p("M-44-165Q-43-212-1-212Q43-212 45-166Z",jacket)+
      l("M-9-213Q-25-203-21-179M8-212Q19-205 20-178",ivory,4,alpha(.85))+
      rect(-48,-178,109,16,ink,7)+rect(-45,-176,103,9,teammate?mint:gold,3)+
      disk(1,-188,13,ink)+disk(1,-188,9,ivory)+disk(1,-188,5,marine)+
      disk(-31,-146,17,ink)+disk(-30,-146,12,u("steel"))+disk(-30,-146,7,coal)+
      (teammate?l("M-28-144Q-18-125 1-129",ink,4)+rect(-6,-132,12,7,ink,3):""),
      `${flip?-size:size} ${size}`);
  }
  const mapwork=(x,y,sz)=>group(x,y,
    cyanGrid(160,93,"#59868f")+l("M16 69L44 43L98 67L139 22",ivory,4)+
    l("M45 43L63 13L139 22M98 67L145 71",gold,3,'stroke-dasharray="5 5"')+
    many(5,k=>disk([16,44,98,139,63][k],[69,43,67,22,13][k],k===2?11:8,ink)+
      disk([16,44,98,139,63][k],[69,43,67,22,13][k],k===2?7:5,k%2?gold:mint)),sz);
  if(i===4){
    return crew(-70,-1,.99)+consoleBase(49,-81,151,81)+
      crate(19,-161,77,71,u("enamel"))+roller(-32,-94,169)+list(91,-131,.46,12);
  }
  if(i===5){
    return rect(-91,-183,14,170,u("steel"),6)+rect(-102,-173,34,22,coal,4)+
      group(-81,-174,
        p("M-40-19Q-44 56 39 17Z",ink)+
        p("M-38-15Q-33 42 34 18Z",u("brass"))+
        l("M-39-20L42 17M0 0L12-27",ink,5)+lens(12,-27,.74,gold),1,4)+
      consoleBase(2,-80,210,80)+group(30,-160,
        rect(-88,-46,176,141,ink,12)+rect(-84,-42,168,133,u("enamel"),10)+
        rect(-76,-35,152,115,u("glaze"),8)+
        crew(-7,106,.62,true,true)+
        many(7,j=>rect(34+5*j,19-[3,5,9,16,11,5,3][j],3,[6,10,18,32,22,10,6][j],mint,2))+
        rect(-74,65,149,14,ink,3)+rect(-65,69,59,5,mint,2)+
        lens(60,71,.68,gold))+
      rect(-49,-80,158,16,ink,4)+rect(-45,-77,146,6,gold,3);
  }
  if(i===6) {
    return rect(-113,-211,226,210,ink,5)+rect(-105,-202,210,190,coal,4)+
      many(3,j=>group(0,-198+j*66,
        crate(-97,0,65,57,j%2?u("metal"):u("brass"))+crate(-30,0,59,57,u("enamel"))+crate(30,0,66,57,j%2?u("brass"):u("metal"))+
        rect(-115,56,230,10,u("steel"),2)+rect(-21,56,42,8,ivory,2)))+
      rect(-115,-208,13,206,u("edge"),3)+rect(102,-208,13,206,u("edge"),3)+
      rect(-118,-216,236,21,u("metal"),5)+rivets(-108,-205,10,24)+
      list(79,-67,.57,13);
  }
  if(i===7) {
    const joint=(x,y)=>group(x,y,disk(0,0,23,ink)+disk(0,0,18,u("brass"))+disk(0,0,10,coal)+disk(0,0,5,shade));
    return l("M-79-58L-70-183L38-143",ink,38)+l("M-79-58L-70-183L38-143",fire,29)+
      l("M-75-97L-73-153M-42-178L16-157",gold,6)+
      conduit("M-103-72V-163Q-103-221-42-205L35-165",7,slate,shade)+
      l("M25-136L12-115L19-99M51-130L65-116L53-94",ink,11)+
      joint(-71,-183)+joint(39,-145)+
      consoleBase(2,-79,222,79)+rect(-100,-92,51,15,u("brass"),4)+
      roller(-27,-94,145)+lens(-83,-65,.58)+cog(22,-39,.44,u,true);
  }
  if(i===8) {
    return many(2,k=>group(-95+97*k,-202,rect(-2,0,99,197,ink,6)+
      many(4,j=>group(2,j*47+4,rect(0,0,91,43,u("metal"),4)+
        rect(9,6,73,29,coal,4)+rect(21,9,49,10,ivory,2)+
        rect(28,24,35,8,ink,3)+rect(31,24,29,4,shade,2)))))+
      rect(-104,-212,208,14,u("brass"),3)+rect(-105,-12,210,12,ink,4)+
      list(49,-72,.72,8)+
      group(-23,-111,l("M-22 22L-83 78",ink,27)+l("M-22 22L-83 78",copper,17)+
        disk(0,0,48,ink)+disk(0,0,44,u("brass"))+disk(0,0,37,u("glass"))+ring(0,0,38,ink,4)+
        l("M-21 4L-6 16L22-16",mint,6)+l("M-26-12Q-19-26-4-26",ivory,4),1,-3);
  }
  if(i===9) {
    return l("M-89-7L-54-115M89-7L54-115M0-90V-7",ink,19)+
      l("M-89-7L-54-115M89-7L54-115M0-90V-7",copper,10)+
      group(0,-132,scope(0,-74,210,150,mapwork(9,14,1),u("brass"))+
        rect(-106,-81,211,10,coal,3)+rect(-102,-82,207,4,ivory,2)+
        rect(-108,71,220,13,ink,2)+rect(-96,65,75,7,mint,3)+rect(5,65,70,7,gold,3),1,-4)+
      group(78,-98,p("M-7 0L0-21L7 0V79H-7Z",ink)+rect(-5,0,10,77,fire,2)+
        rect(-6,63,12,13,ivory),1,28);
  }
  if(i===10) {
    return crew(64,-2,.97,true)+consoleBase(-62,-78,145,78)+
      scope(-62,-166,130,92,mapwork(3,1,.61),u("enamel"))+
      rect(-109,-71,94,6,ivory,3)+
      group(-21,-189,p("M-12 8V29L3 12H25Q33 12 33 4V-10Q33-18 25-18H-24Q-32-18-32-10V5Q-32 12-25 12Z",ivory)+
        many(3,k=>disk(-14+14*k,-3,4,teal)));
  }
  return crew(-76,-5,.92)+crew(76,-5,.92,true,true)+
    rect(-26,-90,52,82,u("steel"),5)+oval(0,-10,72,10,ink)+
    oval(0,-71,129,29,ink)+oval(0,-81,129,29,u("brass"))+
    oval(0,-85,120,24,teal)+oval(0,-85,98,19,coal)+
    p("M-47-93L-10-89L-25-72L-61-76Z",ivory)+p("M20-92L51-96L63-82L31-78Z",ivory)+
    oval(0,-89,18,9,mint)+lens(1,-93,1)+
    p("M-15-91L-42-154H42L16-91Z",mint,alpha(.14))+
    group(-2,-151,rect(-35,-14,70,38,coal,6)+l("M-24 3H19L9-7M18 11H-19L-8 21",mint,3));
  }

  function artScene(index,mode="deck") {
    const cover=mode==="cover",z=cover?3:((+index|0)%3+3)%3;
    const id="ard"+(++serial)+"-", {u,grad,defs}=paintBox(id), t=skies[z];
    const css=`<style>
      #${id}art .drift{animation:${id}drift 4.3s ease-in-out infinite alternate}
      #${id}art .mists{animation:${id}mist 36s ease-in-out infinite alternate}
      #${id}art .light{animation:${id}glow 2.4s ease-in-out infinite alternate}
      #${id}art .rotor{animation:${id}spin 22s linear infinite}
      @keyframes ${id}spin{to{transform:rotate(360deg)}}
      @keyframes ${id}mist{to{transform:translateX(38px)}}
      @keyframes ${id}drift{to{transform:translateY(-6px)}}
      @keyframes ${id}glow{from{opacity:.43}to{opacity:1}}
      @media(prefers-reduced-motion:reduce){#${id}art *{animation:none!important}}
    </style>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" id="${id}art" viewBox="0 0 1600 600" aria-hidden="true" focusable="false">`+
      `<defs>${defs}`+
      grad("sky",t.sky)+grad("sea",t.sea)+grad("sun",["#fffee4","#ffdfa4"])+
      grad("aura",[["#ffffcc",1],["#ffe994",.89],["#ffcf62",.25],["#ffbd5b",0]],"r")+
      grad("mist",[[t.cloud,0],[t.cloud,.52]])+
      grad("shade",[[ink,.91],[ink,.82],[ink,.64],[ink,.17],[ink,0],[ink,0]],"h")+
      grad("base",[[ink,0],[ink,.18],[ink,.88]])+
      grad("deck",["#b88359","#815744","#4a4140","#2d3640"])+
      grad("shaft",[[t.cloud,.33],[t.cloud,.13],[t.cloud,0]],"d")+
      grad("hull",["#4c797a","#274b56","#18394b","#0c2435"])+
      `</defs>${css}`+horizon(z,u,cover)+
      (mode==="panorama"?"":cover?poster(u):deck(z,u,mode==="training"))+
      `</svg>`;
  }
  return [artScene,artHero];
})();
