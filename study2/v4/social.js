// Each route is a short conversation built around a tangible shared object.
// The same reducer and illustrations power intentional acts and demonstrations.
(() => {
  "use strict";
  const letters = "abcdef", ranges = ["a","b","c","d"];
  const people = [["阿禾","新任接班员"], ["林舟","邻舱调度员"], ["仓储组","仓储领班"],["导航组","导航领班"]];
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
  function mount(root,ctx){
    const box=root.matches(".lab-social")?root:root.querySelector(".lab-social");
    const {id,plan,change,game,answers}=ctx, final=ctx.n===3, n=final?2:ctx.n;
    const a=plan==="A",x=change==="X",mentor=id==="K25"||id==="K49", trade=id==="K53";
    const saved=answers||[];
    let model, entered=final?(saved[2]||'').split(''):[], playing=!game&&!final;
    // An accessible two-click editing gesture works with keyboard or pointer.
    function button(t,label,content,cls=""){
      const on=entered.includes(t);
      return '<button type="button" class="so-key '+cls+'" data-soc="'+t+'" aria-label="'+label+'" aria-pressed="'+on+'"'+
        (!game||final?' disabled':'')+'>'+content+'</button>';
    }
    const key=(i,j)=>letters[2*i+j];
    const pick=(i,labels)=>'<div class="so-buttons">'+labels.map((t,j)=>button(key(i,j), (i+1)+" · "+t,t)).join('')+'</div>';
    const stamp=t=>entered.includes(t)?'<i class="so-stamp">✓</i>':'';
    function selectInfo(){
      const early=n===0, counter=n===2;
      if(id==="K25"){
        if(early||counter&&x) {
          const labels=early?(a?["箱号","架位","批次"]:["批次","箱号","泊位"]):["首位","第二位","第三位","末位"];
          const sets=early?(a?[["A-17","南 3","06"],["A-17","—","06"]]:[["08","B-71","北 3"],["08","B-17","北 2"]]):
            (a?[["2","7","0","1"],["2","1","0","7"]]:[["6","5","8","2"],["8","5","6","2"]]);
          model={kind:"pair",title:early?(a?"把核对位置指给她看":"用错箱演示怎么看差别"):"制作一张易错数字对照条",
            prompt:early?(a?"点亮清单和箱签都有的两个字段。架位只在箱上标注。":"点亮两处不一致的字段，让阿禾看出为什么要留箱。"):"上下逐位比对，点亮两处不同，给阿禾留个记号。",
            opening:early?(a?"标签上写了好多东西，我得从哪看起？":"我还在对数字。泊位也要一起核对吗？"):"这两串数字也太像了，能在容易看错的地方帮我做个记号吗？",
            good:early?(a?"原来还有批次。让我跟你一起试一批。":"箱号对调了，泊位也不一样。下回我会一起查。"):"我拿着对照条逐位看，分清了！这一批交给我吧。",
            failure:early?(a?"第一排是箱签，第二排是清单。清单里没有写架位。":"我把对应的两行摆到一起了，还有差别没标出来。"):"这两行里有两位数字对不上，咱们一起再看一眼。",
            note:early?"阿禾看清了核对位置。":"标好的对照条已交给阿禾。",
            board:()=>'<div class="so-tags"><div><b>核对项</b><strong>箱签</strong><span>清单</span></div>'+labels.map((t,i)=>button(letters[i],t,
              '<b>'+t+'</b><strong>'+sets[0][i]+'</strong><span>'+sets[1][i]+'</span>'+stamp(letters[i]))).join('')+'</div>'};
        } else {
          // A requested re-check means "change her call", rather than deciding for her.
          const lots=counter?(a?[["271","271",true],["217","271",true],["270","270",false]]:[["681","681",false],["618","681",false],["680","680",true]]):
            (a?[["A17","A17"],["A71","A17"],["A19","A91"]]:[["B27","B72"],["B71","B71"],["B73","B73"]]);
          model={kind:"rows",title:counter?"回应阿禾的试分":"演示货箱分流",
            prompt:counter?"核对箱签与清单。对她的每个安排点“保留”或“更正”，检查调整后的去向。":"箱签与清单一致才放行。为每只箱子点选去向，排错时可直接改选。",
            opening:counter?"我先试分了三箱。你帮我看看，哪一箱该改？":"有的箱号看起来几乎一样。你能示范一下哪些要留下吗？",
            good:counter?"我明白了！得逐位看清楚，不能只看开头。下一批我来。":a?"这样按顺序看会容易些，可一忙起来，我怕最后一位看走眼。":"看过这些错箱，我现在都想先扣下来。我怕把相似的编号看错。",
            failure:"我把箱号和清单并排摆好了。一样就送走，不一样先留下复查。",
            note:counter?"阿禾完成了新一轮的分箱。":"三只货箱已分流。",
            board:()=>'<div class="so-three">'+lots.map(([tag,list,prior],i)=>{
              const chosen=entered.includes(key(i,0))?0:entered.includes(key(i,1))?1:-1;
              const sent=counter?(chosen===1?!prior:prior):chosen===0;
              return '<div class="so-lot"><div class="so-ticket">'+crate+'<div><b>箱签　'+tag+'</b><br>清单　'+list+'</div></div><div class="so-path">'+
                (chosen<0&&!counter?'等待分流':(counter?'原选'+(prior?'送出':'留箱')+(chosen<0?'':' → '+(sent?'送出':'留箱')):('→ '+(sent?'送出':'留箱'))) )+
                '</div>'+pick(i,counter?["保留","更正"]:["送出","留箱"])+'</div>'}).join('')+'</div>'};
        }
      }
      if(id==="K49"){
        const from=a?"码头":"候船区";
        if(early&&!a){
          const posts=[["17:10","值班预告","两边都能走","已撤回"],["18:00","现场确认","东侧已通行","已核实"],["18:10","西侧来信","等复核结果","最新"]];
          model={kind:"pair",title:"和阿禾核对消息的来历",prompt:"点亮两条仍然有效的消息，贴在临时通告板上。点亮后可以取下。",
            opening:"群里还有人转发旧预告。他们说现在两边都能走，我听谁的？",
            good:"我看到了，前一版已经撤回。现在西侧还没出复核结果。",
            failure:"转发的预告右下角盖了撤回章。咱们看看后来的消息。",
            note:"有效的两条消息已并排贴出。",
            board:()=>'<div class="so-three">'+posts.map(([clock,name,t,state],i)=>button(letters[i],name,'<b>'+clock+' · '+name+'</b><strong>'+t+'</strong><span>'+state+'</span>'+stamp(letters[i]),'so-post')).join('')+'</div>'};
        }else if(counter&&!x){
          const signs=a?[["码头入口","去东侧","停在这里"],["西侧岔口","已经开放","等复核"],["塔下回程","沿东侧返","请走西侧"]]:
            [["候船区口","通报撤回","东侧已通"],["往西岔口","等待复核","永久封闭"],["交接塔下","全线通行","从东侧返"]];
          model={kind:"rows",title:"沿途挂起临时指示牌",prompt:"每个位置挂一块牌。沿东侧往返，注明西侧仍在等复核。点另一块牌即可替换。",
            opening:"我想给后面的人也留个提醒。西侧如果贴‘永久封闭’，会不会让人误会？",
            good:"现在顺着牌子就能回去。东侧能走，西侧等新消息再决定！",
            failure:"西侧还要等，不知道以后能不能走。回程也沿东侧。",
            note:"沿途标记已更新，阿禾确认了路线。",
            board:()=>'<div class="so-three">'+signs.map(([place,l,r],i)=>'<div class="so-sign"><b>'+place+'</b><div>'+
              (entered.includes(key(i,0))?l:entered.includes(key(i,1))?r:"待挂牌")+'</div>'+pick(i,[l,r])+'</div>').join('')+'</div>'};
        }else {
          const start=a?"a":"b";
          const ports=[[start,9,50,from],["u",37,46,"东 · 桥面"],["v",37,84,"东 · 廊道"],["c",66,58,"汇合口"],["d",91,58,"交接塔"],["w",37,12,"西 · 待核"]];
          const position=k=>ports.find(z=>z[0]===k).slice(1,3).join(",");
          const line=(ks,cls)=>'<polyline points="'+ks.split("").map(position).join(" ")+'" class="'+cls+'"/>';
          const aim=early?"圈出西侧支路两端":counter?"陪阿禾返回"+from:"教阿禾从"+from+"去交接塔";
          model={kind:early?"pair":"path",title:aim,
            prompt:early?"沿虚线找出可能拐入西侧的两处路口，点亮两端提醒阿禾。":"依次点选沿途四个地标。桥面和廊道都可用，点已选地标可从那里重画。",
            opening:early?"我带着旧图走，在哪儿容易拐错呢？":counter?"换了方向就认不清了，咱们从塔下再走一次？":a?"从码头上去，绕开西侧，沿途会经过哪里？":"通知上的东侧在哪儿？我在候船区门前。",
            good:early?"原来从这两头都可能拐进西侧，我记下了。":counter?"我能按地标走回来了。回去也走东侧，西侧还要等复核。":a?"我找到塔了！可我回去的时候，西侧会不会已经自动开放？":"我明白要等新通知了，可一到岔口，我还是容易跟着旧路标走。",
            failure:early?"沿着西侧那条虚线，看看它通到哪两个岔口。":"绿色是东侧的两条路。沿相连的地标走，别拐到虚线上。",
            note:early?"已标出岔口。":counter?"阿禾按地标走完了回程。":"暂行路线已展示。",
            board:()=>'<div class="so-map"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+
            line(start+"wc","so-dash")+line(start+"ucd","so-track")+line(start+"vc","so-track")+
            (!early&&entered.length>1?line(entered.join(""),"so-run"):"")+'</svg>'+
            ports.map(([t,left,top,name])=>'<div style="left:'+left+'%;top:'+top+'%">'+button(t,name,
            (entered.includes(t)?(early?"◆ ":(entered.indexOf(t)+1)+" · "):"")+name,t==="w"?"so-west":"")+'</div>').join("")+'</div>'};
        }
      }
      if(trade&&early||counter&&x&&!mentor){
        const slots=trade?(early?(a?"ab.d":"a.cd"):(a?"a.cd":"ab.d")):(a?"ab.d":"a.cd");
        const passage=trade?(early?(a?"借人":"借车"):(a?"点名":"验车")):"接驳";
        const time=trade?(early?13:15):19;
        const eventLabel=trade?(early?"搬运":"交还"):"加班车";
        const crew=trade?(a?"搬运员":"平板车"):"东侧通道";
        const timeAt=i=>time+":"+String(i*15).padStart(2,"0");
        model={kind:"set",title:(early?"争取":"保留")+"两个"+eventLabel+"时段",
          prompt:"每格 15 分钟。点最后一行选两段空档，可分开安排。再点一次可撤回。",
          opening:trade?(early?(a?"邻舱要留人盘点，其他空当可以借调。你想排在哪两段？":"平板车还要送一批货。错开那一班，哪两段都可以。"):(a?"先碰面交人，再留一段时间点名。我还要开班会，别撞上了。":"我想留两段时间。先送回车，再当面看看车况。")):
          (a?"冷藏货占了前面一班。我还想带人去接应，能再开两班车吗？":"先送探头可以，能不能再留两班车，万一有货赶不上？"),
          react:()=>slots.includes(entered[0])?"这个空档可以。我再找一段，不连着也行。":"这个时段已经排了别的事。能先撤掉，再换两个空档吗？",
          good:early?(a?"这两个时段能腾出人来。我们盘点还缺帮手，你们能分担些什么？":"可以先把车留给码头。不过借出去前后，我得有人照看车。"):
          trade?(a?"两次交接都排进班表了。我同意派人，随后一起盘点。":"有人当面交接、验车，那就按约定借车！"):"有了两班东侧接驳，两边同意照排班走。西侧先等消息。",
          failure:trade?"这里已有安排，能换两个空档吗？":"东侧那个时段还在检修，得另找时间。",note:early?"林舟记下了两个时段。":"两个空档已锁定，双方确认。",
          board:()=>'<div class="so-grid"><b>'+passage+'排班</b>'+ranges.map((t,i)=>'<strong>'+timeAt(i)+'</strong>').join('')+
            '<b>'+crew+'</b>'+ranges.map((t,i)=>slots[i]!=="."?'<span>可用</span>':'<em>'+(early?(a?"盘点":"送货"):trade?"班会":"检修")+'</em>').join("")+
            '<b>提议</b>'+ranges.map((t,i)=>button(t,timeAt(i),entered.includes(t)?(early?passage:trade?((entered.slice().sort().indexOf(t)===0)?"交接":passage):"接驳"):"＋")).join("")+'</div>'};
      }
      if(id==="K20"&&n===1){
        const jobs={c:"冷藏货",p:"探头",m:"信件",i:"巡检员"};
        model={kind:"order",title:"排出四班东侧运输车",
          prompt:"按发车顺序点选。冷藏货先于信件，探头先于巡检员。点已选项即可撤回。",
          opening:a?"保冷说好了排首班，探头也得在前三班送到，免得耽误巡检。":"我这边同意先送探头，但冷藏货最晚要排在第三班。",
          react:()=>entered[0]!== (a?"c":"p")?"首班不是说好了先送"+(a?"冷藏货":"探头")+"吗？我们要守住这个约定。":a?"这样冷藏货能按时发车了。那导航的巡检员呢？":"我能按时拿到探头了。冷藏货也要赶在信件前面。",
          good:a?"冷藏货能先走了。可导航那边担心，西侧核验时间太长，还会有人等着走东侧。":"探头能赶上了。不过仓储还要补送货物，他们不敢赌西侧能马上开放。",failure:a?"请把冷藏货排到前面。探头要赶在巡检员前到。":"探头要先到，冷藏货也得排在信件前面。",
          note:"两组看过这份发车顺序。",
          board:()=>'<div class="so-lineup">'+ranges.map((_,i)=>'<div>18:'+String(30+5*i)+'<strong>'+(jobs[entered[i]]||"空车")+'</strong></div>').join("")+'</div><div class="so-options">'+
            Object.keys(jobs).map(k=>button(k,jobs[k],(entered.includes(k)?(entered.indexOf(k)+1)+" · ":"＋ ")+jobs[k])).join("")+'</div>'};
      }
      if(!model){
        // Promises must meet both crews' needs. Several offers work and leave
        // different reserves. No need to optimize a score or earn a reward.
        const [topic,l,r,offers,ask,reply]=trade?(counter?
          (a?["安排交班后援","接应","替班",["领班带队","分组替岗","值班小组","后备班组"],"有人一时走不开，就需要一组接应、一组顶上。能凑够两边的人吗？","接应和替班都够了，我可以放心调人了。"]:
          ["安排还车后援","送车","接车",["装车班","拖运班","码头外勤","仓库内勤"],"万一来不及，谁去送车，谁在邻舱接？两边都需要帮手。","接车的人在场，我就不担心找不到车了。借车的事说定了。"]):
          (a?["给出盘点回报","清点","录单",["库房员","登记员","点货小组","录单小组"],"我这边还要清点、录单。你帮我看看，哪两组人手足够？","我可以派人来。上次借调的人迟迟没回来，盘点组一直等到换班。"]:
          ["提出车辆服务","保养","清洁",["洗车组","保养组","维修员","清洁员"],"借车期间的保养和清洁得有人做。两边都能照顾到，我就同意。","车可以借给你们，可下班前要送到装车台。上次有人把车停在了远处。"])):
          (counter?(a?["调出装卸装备","装车","卸车",["卸货台","装货台","起重架","滑板架"],"机动位不够。你们能否搭一套装备，让补送的物资也能上下车？","有这两件装备帮忙，临时加一批货也能处理。我们同意。"]:
          ["调出装卸装备","装车","卸车",["起重架","滑板架","装货台","卸货台"],"仓库还有零散的补送件，我需要一套能装能卸的设备。","装卸能力够用了。先送探头，西侧是否能用再等通知。"]):
          (a?["为冷藏货争取首班","保冷","巡检",["冷库员","巡检员","保冷班","检测班"],"仓储想先运冷藏货。导航如果后发，得先安排好岸上的巡检准备。","保冷和巡检都有准备了，我们同意首班先送冷藏货。"]:
          ["为探头争取首班","保冷","巡检",["检测班","保冷班","冷库员","巡检员"],"导航申请先送探头。余下的货还得在岸上等一会儿，谁来照看？","有足够的人手护住冷藏货，我们同意首班先送探头。"]));
        const normal=counter&&!trade?!a:a;
        const weights=normal?[[3,1],[1,3],[4,0],[0,4]]:[[0,4],[4,0],[3,1],[1,3]];
        const meter=j=>entered.reduce((sum,t)=>sum+weights[letters.indexOf(t)][j],0);
        const marks=(label,m)=>'<div><b>'+label+'</b><span>'+[0,1,2,3,4,5,6].map(i=>'<i class="'+(i<m?'filled':'')+'"></i>').join('')+'</span><strong>'+m+' / 3</strong></div>';
        model={kind:"set",title:topic,prompt:"组合两项承诺，让两边的可用量都达到 3 格。再次点选可撤回、换提案。",
          opening:ask,react:()=>meter(0)>=3?l+"够用了。"+r+"还差 "+(3-meter(1))+" 格，你想再加哪一项？":r+"够用了。"+l+"还差 "+(3-meter(0))+" 格，咱们怎么补？",good:reply,note:counter?"两组确认了新的保障条件。":"双方接受了这组交换条件。",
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
        const labels=a?["库房员","登记员","点货小组","录单小组"]:["洗车组","保养组","维修员","清洁员"];
        return band(a?"借调":"借车",ts.join("、")+"　·　"+[...saved[1]].map(t=>labels[letters.indexOf(t)]).join(" + "));
      }
      if(id==="K20")return band("东侧发车",[...saved[1]].map(t=>({p:"探头",i:"巡检员",c:"冷藏货",m:"信件"})[t]).join(" → "));
      if(id==="K49")return band("暂行路线",(a?"码头":"候船区")+" → "+(saved[1].includes("u")?"东侧桥面":"东侧廊道")+" → 汇合口 → 交接塔");
      return band("示范记录",a?"箱号、批次对应　·　送出一箱，另两箱复查":"核对箱号、泊位　·　留下一箱，另两箱送出");
    }
    const length={pair:2,set:2,order:4,path:4,rows:3}[model.kind];
    function paint(activeToken){
      const code=entered.join(""), full=entered.length===length;
      const done=final||ctx.valid.includes(code);
      const who=mentor?0:trade?1:((n===0)!==a?2:3);
      const response=done?model.good:entered.length&&!full&&model.react?model.react():full?(typeof model.failure==="function"?model.failure():model.failure):model.opening;
      const label=final?"交接回执":game?"亲手操作":"过程演示";
      const tracked=box.querySelector(":focus")?.dataset?.soc;
      box.innerHTML='<div class="so-call"><div class="so-person">'+portrait(who,done)+'<div><strong>'+people[who][0]+'</strong><span>'+people[who][1]+'</span></div><i aria-hidden="true"></i></div>'+
        '<div class="so-speech" aria-live="polite">'+response+'</div><div class="so-link"><span>●</span> '+(final?"回执已收":"通讯中")+'　'+(mentor?"现场连线":trade?"邻舱频道":"联席频道")+'</div></div>'+
        '<div class="so-work"><div class="so-title"><b>'+model.title+'</b><span>'+label+'</span></div>'+
        (final?logStrip():'<div class="so-prompt">'+model.prompt+'</div>')+
        '<div class="so-board">'+model.board()+'</div></div>';
      if(tracked)box.querySelector('[data-soc="'+tracked+'"]')?.focus({preventScroll:true});
      if(activeToken&&playing)box.querySelector('[data-soc="'+activeToken+'"]')?.classList.add("so-pulse");
      if(!final&&!playing){
        const fail={rows:"可以改选每行的处理方式。",path:"点要修改的地标，从那里重画。",order:"点已选项，可重新安排顺序。",set:"请调整提议，照顾双方需求。",pair:"再核对一下要点亮的位置。"};
        ctx.set(done?code:"", done?model.note:full?fail[model.kind]:("已设置 "+entered.length+" / "+length));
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
  window.ArkLab.social={html,mount};
})();
