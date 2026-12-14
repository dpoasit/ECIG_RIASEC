// Each route is a short conversation built around a tangible shared object.
// The same reducer and illustrations power intentional acts and demonstrations.
(() => {
  "use strict";
  const letters = "abcdef", ranges = ["a","b","c","d"];
  const people = [["阿禾","新同事"], ["林舟","隔壁舱的负责人"], ["仓库","负责运货"],["检查组","负责查灯"]];
  function portrait(person,ok) {
    const gold=person===0||person===2, cap=gold?"#f8ae52":"#55c9c2", shade=gold?"#b36131":"#25817f";
    return '<svg viewBox="0 0 100 100" aria-hidden="true" class="so-face">'+
      '<circle cx="50" cy="50" r="49" fill="#103542"/><path d="M3 46H97M6 60H94M16 26H84M24 15H76" stroke="#29616a"/>'+
      '<g stroke="#071b28" stroke-width="3" stroke-linejoin="round"><path fill="'+cap+'" d="M12 98Q15 69 50 68T89 98"/>'+
      '<path fill="#165464" d="M30 74L43 96H62L76 73"/><path d="M22 86H34M69 86H82" stroke="#f5edd3" stroke-width="5"/>'+
      '<rect x="14" y="19" width="71" height="57" rx="25" fill="#09202e"/>'+
      '<rect x="29" y="28" width="56" height="46" rx="19" fill="'+(gold?"#f0ae7c":"#ce8862")+'"/>'+
      '<path d="M26 56Q39 56 44 41L53 49L58 42Q68 47 83 44L79 32H24Z" fill="#0b2230"/>'+
      (gold?'<path d="M50 53V58M72 53V58" stroke-width="4" stroke-linecap="round"/><path d="M38 62H46M74 62H80" stroke="#e67d62"/>':
      '<rect x="36" y="48" rx="6" width="50" height="14" fill="#102939"/><path d="M47 51L43 58M70 51L66 58" stroke="#77bbbe"/>')+
      '<path d="'+(ok?"M55 64Q61 71 68 64":"M55 66Q61 63 67 66")+'" stroke-width="2" fill="none"/>'+
      '<path d="M12 39Q15 4 50 4T89 39Z" fill="'+cap+'"/><path d="M41 7Q34 15 34 32M60 7Q67 15 67 32" stroke="#ffe6b4" fill="none"/>'+
      '<rect x="8" y="32" width="88" height="10" rx="4" fill="'+shade+'"/><circle cx="51" cy="26" r="10" fill="#f9eac8"/><circle cx="51" cy="26" r="5" fill="#275667"/>'+
      '<rect x="10" y="44" width="21" height="21" rx="9" fill="#58828c"/><circle cx="20" cy="54" r="5" fill="#183542"/>'+
      '<path d="M21 58Q20 77 46 70" fill="none"/><rect x="40" y="67" width="10" height="6" rx="3" fill="#8fefdb"/></g></svg>';
  }
  const crate = '<svg class="so-crate" viewBox="0 0 90 65" aria-hidden="true"><g stroke="#092132" stroke-width="2.6" stroke-linejoin="round"><path fill="#f9cea1" d="M7 12L32 3H83L61 13Z"/><path fill="#b67242" d="M61 13L83 3V50L61 61Z"/><rect x="7" y="12" width="54" height="49" rx="2" fill="#e6a65c"/><path fill="none" d="M7 30H61L83 21M7 45H61L83 35"/><path stroke="#274954" stroke-width="7" fill="none" d="M18 60V12L40 4M51 60V12L73 4"/><rect fill="#f8edce" x="23" y="17" width="23" height="21" rx="2"/><path d="M28 33V22M33 33V22M40 33V22"/><rect fill="#53cfb7" x="61" y="28" width="10" height="12"/></g></svg>';
  const band = (name,txt)=>'<div class="so-band"><span>'+name+'</span><strong>'+txt+'</strong></div>';
  function html() {return '<div class="lab-social"></div>';}
  function mount(root,ctx){ render(root,ctx,null); }
  // The confirmed answer is the only state used here. No replay, callbacks,
  // listeners or intermediate attempts are created on the review screen.
  function snapshot(ctx,code){
    if(!ctx || !["K25","K49","K53","K20"].includes(ctx.id) || ![0,1,2].includes(ctx.n) ||
       !["A","B"].includes(ctx.plan) || (ctx.n===2 && !["X","Y"].includes(ctx.change)) ||
       !Array.isArray(ctx.valid) || typeof code!=="string" || !ctx.valid.includes(code))return "";
    const valid=(ctx.data?.routes?.[ctx.plan+(ctx.change||"X")]||ctx.route)?.steps?.[ctx.n]?.valid;
    if(valid && !valid.includes(code))return "";
    return render(null,ctx,code);
  }
  function render(root,ctx,record){
    const still=record!==null;
    const box=still?null:root.matches(".lab-social")?root:root.querySelector(".lab-social");
    const {id,plan,change,game,answers}=ctx, final=ctx.n===3, n=final?2:ctx.n;
    const a=plan==="A",x=change==="X",mentor=id==="K25"||id==="K49", trade=id==="K53";
    const saved=answers||[];
    let model, entered=still?[...record]:final?(saved[2]||'').split(''):[], playing=!game&&!final;
    // An accessible two-click editing gesture works with keyboard or pointer.
    function button(t,label,content,cls=""){
      const on=entered.includes(t);
      if(still)return '<span class="so-entry '+cls+(on?' so-chosen':'')+'"'+
        (on && ["pair","path","order"].includes(model.kind)?' data-order="'+(entered.indexOf(t)+1)+'"':'')+'>'+content+'</span>';
      return '<button type="button" class="so-key '+cls+'" data-soc="'+t+'" aria-label="'+label+'" aria-pressed="'+on+'"'+
        (!game||final?' disabled':'')+'>'+content+'</button>';
    }
    const key=(i,j)=>letters[2*i+j];
    const pick=(i,labels)=>'<div class="so-buttons">'+labels.map((t,j)=>button(key(i,j), (i+1)+" · "+t,t)).join('')+'</div>';
    const stamp=t=>entered.includes(t)?'<i class="so-stamp">✓</i>':'';
    function selectInfo(){
      const early=n===0, counter=n===2;
      const task=(rule,action,observe)=>rule+(game?action:observe);
      if(id==="K25"){
        if(early||counter&&x) {
          const labels=early?(a?["箱号","货架","批次"]:["批次","箱号","码头"]):["第 1 位","第 2 位","第 3 位","第 4 位"];
          const sets=early?(a?[["A-17","南 3","06"],["A-17","—","06"]]:[["08","B-71","北 3"],["08","B-17","北 2"]]):
            (a?[["2","7","0","1"],["2","1","0","7"]]:[["6","5","8","2"],["8","5","6","2"]]);
          model={kind:"pair",title:early?(a?"教阿禾看标签":"标签和清单哪里对不上？"):"标出容易看错的数字",
            prompt:early?(a?task("上面是箱子的标签，下面是清单。“—”表示没写。","选两列，要求上下两行都填了内容。","系统会标出两行都有内容的两列。"):
              task("把标签和清单上下对照。","点选内容不同的两列。","系统会标出内容不同的两列。")):
              task("把上下两串数字逐位对照。","点选数字不同的两列。","系统会标出数字不同的两列。"),
            opening:early?(a?"标签上写了这么多，我该看哪两项？":"这箱货得留下吗？我光看号码就有点乱了。"):"这两个号码太像了。能帮我标出不同的地方吗？",
            good:early?(a?"原来要看箱号和批次。我跟你试试。":"箱号里的 1 和 7 颠倒了，码头也对不上。"):"有这张纸条，我就能分清了。下一批我来吧！",
            failure:early?(a?"清单里画横线的地方没写内容。哪两列上下都有内容？":"再看看每一列。有两项上下对不上。"):"有两位数字对不上。再从左到右比一遍吧。",
            note:early?"阿禾知道要核对哪两项了。":"纸条上标出了两处不同。",
            board:()=>'<div class="so-tags"><div><b>看这里</b><strong>标签</strong><span>清单</span></div>'+labels.map((t,i)=>button(letters[i],t,
              '<b>'+t+'</b><strong>'+sets[0][i]+'</strong><span>'+sets[1][i]+'</span>'+stamp(letters[i]))).join('')+'</div>'};
        } else {
          // A requested re-check means "change her call", rather than deciding for her.
          const lots=counter?(a?[["271","271",true],["217","271",true],["270","270",false]]:[["681","681",false],["618","681",false],["680","680",true]]):
            (a?[["A17","A17"],["A71","A17"],["A19","A91"]]:[["B27","B72"],["B71","B71"],["B73","B73"]]);
          model={kind:"rows",title:counter?"检查阿禾分的三箱货":"给阿禾示范怎么分货",
            prompt:counter?task("箱号和清单相同就送出，不同就留下。","逐箱检查阿禾的选择。分对了点“不改”，分错了点“改一下”。","系统会逐箱检查，改正分错的货。"):
              task("箱号和清单相同就送出，不同就留下。","给每箱选一个去向，点另一项可改。","系统将逐箱核对。"),
            opening:counter?"三箱我都分好了，帮我看看有没有分错的？":"这次只要核对箱号。哪几箱可以发走？",
            good:counter?"下次我会一位一位看清楚，再决定送不送。":a?"这样看就清楚多了。可我一忙起来，怕看错最后一位。":"号码太像了，我怕发错货，真想把这些箱子都留下。",
            failure:"每一位都一样才能送走。要是有一位不同，这箱先留下。",
            note:counter?"阿禾分的三箱货都检查过了。":"这三箱都分好了。",
            board:()=>'<div class="so-three">'+lots.map(([tag,list,prior],i)=>{
              const chosen=entered.includes(key(i,0))?0:entered.includes(key(i,1))?1:-1;
              const sent=counter?(chosen===1?!prior:prior):chosen===0;
              return '<div class="so-lot"><div class="so-ticket">'+crate+'<div><b>箱号　'+tag+'</b><br>清单　'+list+'</div></div><div class="so-path">'+
                (chosen<0&&!counter?'还没选':(counter?'阿禾选了'+(prior?'送出':'留下')+(chosen<0?'':' → '+(sent?'送出':'留下')):('→ '+(sent?'送出':'留下'))) )+
                '</div>'+pick(i,counter?["不改","改一下"]:["送出","留下"])+'</div>'}).join('')+'</div>'};
        }
      }
      if(id==="K49"){
        const from=a?"码头":"候船区";
        if(early&&!a){
          const posts=[["17:10","旧通知","两边都能走","已撤回"],["18:00","东边通知","东边可以走","已确认"],["18:10","西边通知","还要等消息","最新"]];
          model={kind:"pair",title:"哪两条消息还有效？",
            prompt:task("先看每条消息下面的说明。","选出两条还有效的消息。再点一次可取消。","系统会选出两条仍有效的消息。"),
            opening:"有人还在转发旧通知，说两边都能走。我该信哪条？",
            good:"原来旧通知已经撤回了。西边还得等消息。",
            failure:"有一条已经撤回了，得看后来发的消息。",
            note:"两条有效的通知都找到了。",
            board:()=>'<div class="so-three">'+posts.map(([clock,name,t,state],i)=>button(letters[i],name,'<b>'+clock+' · '+name+'</b><strong>'+t+'</strong><span>'+state+'</span>'+stamp(letters[i]),'so-post')).join('')+'</div>'};
        }else if(counter&&!x){
          const signs=a?[["码头入口","走东边","原地等候"],["西边岔口","可以通行","等通知"],["回程起点","走东边","走西边"]]:
            [["候船区入口","原地等候","走东边"],["西边岔口","等通知","永久封闭"],["回程起点","两侧都通","走东边"]];
          model={kind:"rows",title:"给三个地方选路牌",
            prompt:task("来回都走东边，西边等通知。","每处点选一块合适的路牌，点另一块可换。","系统会为每处选一块路牌。"),
            opening:"回去的路上该留什么提示？西边只是还没消息。",
            good:"顺着牌子就能回去了。东边能走，西边等通知！",
            failure:"回去还是要走东边。西边以后能不能走，现在还不知道。",
            note:"三块路牌都挂好了。",
            board:()=>'<div class="so-three">'+signs.map(([place,l,r],i)=>'<div class="so-sign"><b>'+place+'</b><div>'+
              (entered.includes(key(i,0))?l:entered.includes(key(i,1))?r:"还没选")+'</div>'+pick(i,[l,r])+'</div>').join('')+'</div>'};
        }else {
          const start=a?"a":"b";
          const ports=[[start,9,50,from],["u",37,46,"东边的桥"],["v",37,84,"东边的走廊"],["c",66,58,"汇合处"],["d",91,58,"交接塔"],["w",37,12,"西边等通知"]];
          const position=k=>ports.find(z=>z[0]===k).slice(1,3).join(",");
          const line=(ks,cls)=>'<polyline points="'+ks.split("").map(position).join(" ")+'" class="'+cls+'"/>';
          const aim=early?"找出两个容易走错的路口":counter?"陪阿禾从塔下回"+from:"带阿禾从"+from+"到交接塔";
          const first=counter?"交接塔":from, last=counter?from:"交接塔";
          model={kind:early?"pair":"path",title:aim,
            prompt:early?task("橙色虚线通往西边，绿线是能走的路。","点选橙色虚线和绿线相接的两个路口。","系统会标出橙色虚线和绿线相接的两个路口。"):
              task("东边有桥和走廊，两条路都能走。", "先点"+first+"，沿绿线逐个点到"+last+"。算上起点和终点，共 4 处。","系统从"+first+"沿绿线走到"+last+"，一共经过 4 处。"),
            opening:early?"我拿的是旧地图，在哪儿容易走错？":counter?"一转身我又认不清了。能陪我走回去吗？":a?"从码头去交接塔，中间会经过哪儿？":"我在候船区，要怎么从东边去交接塔？",
            good:early?"原来这两个路口都可能拐进西边，我记下了。":counter?"这下我记住了，来回都走东边，西边还得等通知。":a?"我找到塔了！等我回去的时候，西边就能走了吧？":"我知道要等新通知了。可到了岔路口，我怕跟着旧路牌走错。",
            failure:early?"找一找，绿色实线在哪两个地方碰到了橙色虚线？":"只能沿着连在一起的绿线走。桥和走廊选一条就好。",
            note:early?"两个路口都标出来了。":counter?"阿禾沿东边回到了"+from+"。":"阿禾沿东边到了交接塔。",
            board:()=>'<div class="so-map"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+
            line(start+"wc","so-dash")+line(start+"ucd","so-track")+line(start+"vc","so-track")+
            (!early&&entered.length>1?line(entered.join(""),"so-run"):"")+'</svg>'+
            ports.map(([t,left,top,name])=>'<div style="left:'+left+'%;top:'+top+'%">'+button(t,name,
            (entered.includes(t)?(early?"◆ ":(entered.indexOf(t)+1)+" · "):"")+name,t==="w"?"so-west":"")+'</div>').join("")+'</div>'};
        }
      }
      if(trade&&early||counter&&x&&!mentor){
        const slots=trade?(early?(a?"ab.d":"a.cd"):(a?"a.cd":"ab.d")):(a?"ab.d":"a.cd");
        const passage=trade?(early?(a?"借人":"借车"):(a?"点名":"验车")):"发车";
        const time=trade?(early?13:15):19;
        const eventLabel=trade?(early?(a?"请人搬货":"借车搬货"):(a?"返回船舱再点名":"还车再验车")):"多开两班车";
        const crew=trade?(a?"搬运员":"平板车"):"东边的路";
        const timeAt=i=>time+":"+String(i*15).padStart(2,"0");
        model={kind:"set",title:"选两个时段，"+eventLabel,
          prompt:task(trade?"每格 15 分钟。选两个空闲时段，可以不连着。":"每格 15 分钟。东边修路时不能发车，选两个空闲时段。","在“可用”下方点选两个“＋”。再点可取消。","系统会选出两个可用的时段。"),
          opening:trade?(early?(a?"我们还得清点货物，避开那段时间就能派人。选哪两段？":"平板车还得出去送一趟货。剩下的时间，你们想用哪两段？"):(a?"先让人回船舱，再点名。别跟开会的时间撞上就行。":"得留两段时间，先把车送回来，再一起看看车况。")):
          (a?"修路时车过不去。选哪两个时间能再开车接人？":"修路时车过不去。选哪两个时间能再开车运货？"),
          react:()=>slots.includes(entered[0])?"这段时间可以。再找一段，隔开也没关系。":"这段时间已经有安排了，得另外选。",
          good:early?(a?"这两段时间都能派人。我们这边还得清点和登记货物，谁能帮忙？":"车可以先留给码头。不过清洗和保养得有人做。"):
          trade?(a?"几点回来、几点点名都定好了，那我就派人过去了。":"说好了，到时候一起验车。我把车借给你们。"):"时间定了，加开的两班车也走东边。",
          failure:trade?"有一个时段已经有安排了。换个写着“可用”的时间吧。":"这个时段在修路，换个写着“可用”的时间吧。",
          note:early?"林舟记下了这两个时段。":"双方都同意这两个时段。",
          board:()=>'<div class="so-grid"><b>'+passage+'排班</b>'+ranges.map((t,i)=>'<strong>'+timeAt(i)+'</strong>').join('')+
            '<b>'+crew+'</b>'+ranges.map((t,i)=>slots[i]!=="."?'<span>可用</span>':'<em>'+(early?(a?"清点":"送货"):trade?"开会":"修路")+'</em>').join("")+
            '<b>选时间</b>'+ranges.map((t,i)=>button(t,timeAt(i),entered.includes(t)?(early?passage:trade?((entered.slice().sort().indexOf(t)===0)?(a?"回来":"还车"):passage):"发车"):"＋")).join("")+'</div>'};
      }
      if(id==="K20"&&n===1){
        const jobs={c:"鲜鱼",p:"仪器",m:"邮件",i:"检查员"};
        const first=a?"鲜鱼":"仪器";
        model={kind:"order",title:"给接班的司机排好四班车",
          prompt:task("先送"+first+"。鲜鱼排在邮件前，仪器排在检查员前。","按发车顺序点下面四项。再点可取消。","系统会按顺序安排四班车。"),
          opening:a?"鱼怕放坏，得比邮件早走。仪器得先上船摆好，检查员到了才能用。":"仪器得先上船摆好，检查员到了才能用。鲜鱼也得比邮件早走，免得放坏。",
          react:()=>entered[0]!== (a?"c":"p")?"第一班说好了送"+first+"。":a?"检查员来之前，仪器得先送上船。":"第一班安排好了。别忘了鲜鱼要比邮件先走。",
          good:a?"鲜鱼能先走了。可西边要是一直没消息，临时来帮忙的人怎么上船？":"仪器能先走了。可仓库还有货要补送，要是西边还没消息怎么办？",
          failure:a?"先送鲜鱼。检查员得等仪器先走，才能出发。":"先送仪器。还得保证鲜鱼比邮件先走。",
          note:"两组都看过发车顺序了。",
          board:()=>'<div class="so-lineup">'+ranges.map((_,i)=>'<div>18:'+String(30+5*i)+'<strong>'+(jobs[entered[i]]||"还没选")+'</strong></div>').join("")+'</div><div class="so-options">'+
            Object.keys(jobs).map(k=>button(k,jobs[k],(entered.includes(k)?(entered.indexOf(k)+1)+" · ":"＋ ")+jobs[k])).join("")+'</div>'};
      }
      if(!model){
        // Promises must meet both crews' needs. Several offers work and leave
        // different reserves. No need to optimize a score or earn a reward.
        const [topic,l,r,offers,ask,reply]=trade?(counter?
          (a?["找人接应和替班","接应","替班",["领班","替班员","接应组","替班组"],"万一有人走不开，谁接他们回来，谁来替班？","接应和替班都有了，我可以放心派人过去了。"]:
          ["找人送车和接车","送车","接车",["接车组","送车组","码头工人","仓库工人"],"要是到时候太忙，谁把车送回来，谁在这边接车？","两边都有人了，车就不会找不到了。借车的事说定了。"]):
          (a?["帮林舟清点和登记货物","清点","登记",["库管员","登记员","点货组","登记组"],"我们把人派到码头，谁来帮我们清点和登记货物？","人可以借给你们。上次他们回来晚了，大家等了很久才开始清点。"]:
          ["帮林舟清洗和保养车子","保养","清洗",["洗车组","保养组","维修员","洗车员"],"车借给你们，清洗和保养谁来做？","车可以借。上次车停得太远，这次下班前得送回装车台。"])):
          (counter?(a?["选两件装卸工具","装车","卸车",["卸货台","装货台","起重架","卸货板"],"货装得快、卸得快，车才能早点回来接人。你打算用什么工具？","装卸都快了，车能早点回来接人了。"]:
          ["选两件装卸工具","装车","卸车",["起重架","卸货板","装货台","卸货台"],"要让车早点回来运货，装车和卸车都得快。咱们用什么工具？","装卸都快了，车还能回来再运一趟货。"]):
          (a?["先送鲜鱼，谁来帮忙准备？","加冰","试仪器",["冷库员","检查员","冷藏组","检查组"],"鱼装箱时要加冰，仪器也得在码头先试一下。能给我们两边都安排人吗？","有人给鱼加冰，也有人试仪器。那就先送鲜鱼吧。"]:
          ["先送仪器，谁来帮忙准备？","加冰","试仪器",["检查组","冷藏组","冷库员","检查员"],"仪器要先试一下。鱼还得等车，得有人往箱里加冰。两边都能安排人吗？","有人给鱼加冰，也有人试仪器。那就先送仪器吧。"]));
        const normal=counter&&!trade?!a:a;
        const weights=normal?[[3,1],[1,3],[4,0],[0,4]]:[[0,4],[4,0],[3,1],[1,3]];
        const meter=j=>entered.reduce((sum,t)=>sum+weights[letters.indexOf(t)][j],0);
        const marks=(label,m)=>'<div><b>'+label+'</b><span>'+[0,1,2,3,4,5,6].map(i=>'<i class="'+(i<m?'filled':'')+'"></i>').join('')+'</span><strong>'+m+' 格</strong></div>';
        model={kind:"set",title:topic,prompt:task("每项下面的数字表示能加几格。"+l+"和"+r+"都至少要有 3 格。","选两项，分别相加。再点可取消。","系统会选两项，分别相加。"),
          opening:ask,react:()=>meter(0)>=3?l+"够用了。"+r+"还差 "+(3-meter(1))+" 格，你想再加哪一项？":r+"够用了。"+l+"还差 "+(3-meter(0))+" 格，咱们怎么补？",good:reply,note:l+"和"+r+"都够了。",
          failure:()=>(meter(0)<3?l:r)+"这边还不够。能不能换一项，把缺的补上？",
          board:()=>'<div class="so-meters">'+marks(l,meter(0))+marks(r,meter(1))+'</div><div class="so-options">'+
            offers.map((o,i)=>button(letters[i],o,'<b>'+o+'</b><span>'+l+' +'+weights[i][0]+'　'+r+' +'+weights[i][1]+'</span>'+stamp(letters[i]))).join("")+'</div>'};
      }
    }
    selectInfo();
    // Keep the preceding agreement visible on the final signed ledger.
    function logStrip(){
      if(!final)return "";
      if(trade){
        const ts=[...saved[0]].map(t=>"13:"+String(15*letters.indexOf(t)).padStart(2,"0"));
        const labels=a?["库管员","登记员","点货组","登记组"]:["洗车组","保养组","维修员","洗车员"];
        return band(a?"借人":"借车",ts.join("、")+"　·　"+[...saved[1]].map(t=>labels[letters.indexOf(t)]).join(" + "));
      }
      if(id==="K20")return band("发车顺序",[...saved[1]].map(t=>({p:"仪器",i:"检查员",c:"鲜鱼",m:"邮件"})[t]).join(" → "));
      if(id==="K49")return band("去交接塔",(a?"码头":"候船区")+" → "+(saved[1].includes("u")?"东边的桥":"东边的走廊")+" → 汇合处 → 交接塔");
      return band("刚才的示范",a?"核对箱号和批次，送出一箱，留下两箱":"核对箱号和码头，留下一箱，送出两箱");
    }
    const length={pair:2,set:2,order:4,path:4,rows:3}[model.kind];
    function paint(activeToken){
      const code=entered.join(""), full=entered.length===length;
      const done=final||ctx.valid.includes(code);
      const who=mentor?0:trade?1:((n===0)!==a?2:3);
      const response=done?model.good:entered.length&&!full&&model.react?model.react():full?(typeof model.failure==="function"?model.failure():model.failure):model.opening;
      const label=final?"完成情况":game?"动手操作":"系统演示";
      if(still){
        if(!done||!full)return "";
        return '<div class="rec-social-shot"><div class="lab-social">'+
          '<div class="so-call"><div class="so-person">'+portrait(who,true)+'<div><strong>'+people[who][0]+'</strong><span>'+people[who][1]+'</span></div><i aria-hidden="true"></i></div>'+
          '<div class="so-speech">'+response+'</div></div>'+
          '<div class="so-work"><div class="so-title"><b>'+model.title+'</b><span>'+label+'</span></div>'+
          '<div class="so-prompt">'+model.note+'</div><div class="so-board">'+model.board()+'</div></div>'+
          '</div></div>';
      }
      const tracked=box.querySelector(":focus")?.dataset?.soc;
      box.innerHTML='<div class="so-call"><div class="so-person">'+portrait(who,done)+'<div><strong>'+people[who][0]+'</strong><span>'+people[who][1]+'</span></div><i aria-hidden="true"></i></div>'+
        '<div class="so-speech" aria-live="polite">'+response+'</div><div class="so-link"><span>●</span> '+(final?"已确认":"通话中")+'</div></div>'+
        '<div class="so-work"><div class="so-title"><b>'+model.title+'</b><span>'+label+'</span></div>'+
        (final?logStrip():'<div class="so-prompt">'+model.prompt+'</div>')+
        '<div class="so-board">'+model.board()+'</div></div>';
      if(tracked)box.querySelector('[data-soc="'+tracked+'"]')?.focus({preventScroll:true});
      if(activeToken&&playing)box.querySelector('[data-soc="'+activeToken+'"]')?.classList.add("so-pulse");
      if(!final&&!playing){
        const fail={rows:"点另一项就能改。",path:"点走错的地方，从那里重选。",order:"点已选项就能撤回，再重新排。",set:"点已选项取消，再换一项。",pair:"点错了可以再点一次取消。"};
        ctx.set(done?code:"", done?model.note:full?fail[model.kind]:("已选 "+entered.length+" / "+length));
      }
    }
    function enter(t){
      if(model.kind==="rows"){
        const slot=Math.floor(letters.indexOf(t)/2);
        entered=entered.filter(other=>Math.floor(letters.indexOf(other)/2)!==slot);
        entered.push(t); entered.sort();
      } else if(entered.includes(t)){
        if(model.kind==="path")entered=entered.slice(0,entered.indexOf(t));
        else entered.splice(entered.indexOf(t),1);
      }else{
        if(entered.length===length){
          if(model.kind==="path")entered=[];
          else entered.pop();
        }
        entered.push(t);
        if(model.kind==="set")entered.sort();
      }
      paint(t);
    }
    if(still)return paint();
    paint();
    if(final)return;
    if(game){
      box.addEventListener("click",event=>{
        const key=event.target.closest("button[data-soc]");
        if(key&&box.isConnected&&ctx.active()&&!document.hidden)enter(key.dataset.soc);
      });
      return;
    }
    const sequence=ctx.valid[0].split("");
    let clock=0, index=0, last=performance.now();
    const frame=now=>{
      if(!box.isConnected)return;
      if(!document.hidden&&ctx.active()){
        clock+=Math.min(100,Math.max(0,now-last));
        if(index<sequence.length&&clock>=1350+index*970)enter(sequence[index++]);
        if(clock>=2500+sequence.length*970){
          playing=false;
          ctx.set(entered.join(""),model.note);
          return;
        }
      }
      last=now;
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
  window.ArkLab.social={html,mount,snapshot};
})();
