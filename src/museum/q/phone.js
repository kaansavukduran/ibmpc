// A single, reversible view onto the same ordered parts as the wide bench.
export function phoneBench({S,P,ORDER,lang,workshop,select,showTab,overview,stopMotion,focusPart}){
  const media=matchMedia("(max-width:999px)");
  const $=s=>document.querySelector(s);
  const T=(a,b)=>lang==="en"?b:a;
  const deck=document.createElement("div");
  deck.id="phoneDeck";
  $("#main").append(deck);
  deck.innerHTML=`
    <div class="pick-part"><select id="choosePart" aria-label="${T("Parça seç","Select a part")}"></select><span id="partIndex"></span></div>
    <div id="topics"></div>
    <div id="leaf" aria-live="polite"></div>
    <div class="turn"><button id="previous"></button><span id="leafCount"></span><button id="forward" class="primary"></button></div>`;
  const picker=$("#choosePart"), leaf=$("#leaf"), back=$("#previous"), next=$("#forward");
  const whole=T("Bütün model","Whole model");
  for(const key of ORDER)picker.add(new Option(P.get(key).def.name,key));
  picker.add(new Option(whole,""));
  const bom=$("#tabBom"),fullName=bom.textContent;
  const compactName=fullName===T("Malzeme listesi","Bill of materials")?T("Malzeme","Materials"):fullName;
  let needsFit=false;
  const controls=document.createElement("div");
  controls.id="partTools";
  controls.innerHTML=`<button id="solo">${T("Tek göster","Isolate")}</button>
    <button id="spread">${T("Parçalara ayır","Explode")}</button>`;
  $("#stage").append(controls);
  const solo=$("#solo"),spread=$("#spread");
  let page=0,total=1,topic=0,items=[],index=0,finished=false;
  const setText=(texts)=>{
    leaf.replaceChildren();
    for(const text of new Set(texts.filter(Boolean))){
      const p=document.createElement("p");
      p.textContent=text;
      leaf.append(p);
    }
    page=0;
    layout();
  };
  function layout(){
    if(!media.matches||!leaf.clientWidth)return;
    const stride=leaf.clientWidth+16;
    total=Math.max(1,Math.round((leaf.scrollWidth+16)/stride));
    page=Math.max(0,Math.min(page,total-1));
    leaf.scrollLeft=page*stride;
    $("#leafCount").textContent=total>1?(page+1)+" / "+total:"";
    back.textContent=page?T("‹ Geri","‹ Back"):finished?T("‹ Son adım","‹ Last step"):T("‹ Önceki","‹ Previous");
    back.disabled=!page&&!index&&!finished;
    const build=S.tab==="build";
    next.disabled=build && needsFit && page===total-1;
    next.textContent=page<total-1?T("Devam ›","More ›"):finished?(build && workshop?.lesson ? T("Kullanıma geç →","Use it →"):T("Baştan başla","Start over")):
      index<ORDER.length-1?T("Sonraki ›","Next ›"):build?T("Bütünü gör","View whole"):T("Montaja başla","Start assembly");
  }
  new ResizeObserver(layout).observe(leaf);
  function choose(key){
    if(S.tab==="build")showTab("build",key?ORDER.indexOf(key):null);
    else{
      stopMotion();
      if(!key){S.isolate=false;overview(false);}
      select(key||null,!!key);
    }
  }
  picker.onchange=()=>choose(picker.value);
  function advance(dir){
    if(page+dir>=0 && page+dir<total){page+=dir;layout();return;}
    if(dir===1 && finished){
      if(S.tab==="build" && workshop?.lesson) location.assign(workshop.lesson);
      else choose(ORDER[0]);
    }else if(dir===1 && index===ORDER.length-1 && S.tab!=="build")showTab("build",0);
    else choose(ORDER[finished?ORDER.length-1:index+dir]);
  }
  back.onclick=()=>advance(-1);
  next.onclick=()=>advance(1);
  function tools(){
    solo.hidden=finished;
    solo.textContent=S.isolate?T("Yerinde gör","In place"):T("Tek göster","Isolate");
    solo.setAttribute("aria-pressed",String(S.isolate));
    spread.textContent=S.explodeGoal?T("Birleştir","Assemble"):T("Parçalara ayır","Explode");
    spread.setAttribute("aria-pressed",String(!!S.explodeGoal));
  }
  solo.onclick=()=>{
    if(!S.sel)return;
    stopMotion();
    S.isolate=!S.isolate;
    if(S.explodeGoal)$("#btnExplode").click();
    if(S.isolate)focusPart(S.sel);
    else overview(false);
    tools();
  };
  spread.onclick=()=>{
    S.isolate=false;
    $("#btnExplode").click();
    tools();
  };
  function activate(n){
    topic=n;
    [...$("#topics").children].forEach((b,i)=>b.setAttribute("aria-pressed",String(i===topic)));
    setText(items[topic][1]);
  }
  function render(){
    if(!media.matches)return;
    const build=S.tab==="build",card=S.tab==="card";
    finished=build?S.step===null:!S.sel;
    index=finished?ORDER.length:ORDER.indexOf(S.sel);
    picker.value=finished?"":ORDER[index];
    picker.options[ORDER.length].disabled=S.tab==="bom";
    next.disabled=false;
    $("#partIndex").textContent=finished?"":(index+1)+" / "+ORDER.length;
    controls.hidden=build;
    tools();
    const topics=$("#topics");
    topics.replaceChildren();
    const action=(name,fn,id)=>{
      const b=document.createElement("button");
      b.textContent=name;b.onclick=fn;
      if(id)b.id=id;
      topics.append(b);
    };
    const link=(name,href)=>{
      const a=document.createElement("a");
      a.textContent=name;a.href=href;a.target="_blank";a.rel="noopener";
      topics.append(a);
    };
    if(finished){
      if(build){
        const play=$('#instruction [data-step="play"]');
        if(play)action(T("Çalıştır","Play"),e=>{
          play.click();
          e.currentTarget.textContent=S.playing?T("Durdur","Pause"):T("Çalıştır","Play");
        },"playModel");
        action(T("Baştan kur","Rebuild"),()=>choose(ORDER[0]),"rebuild");
        const cycle=$("#instruction #cycle");
        if(cycle){
          const range=cycle.cloneNode();
          range.id="phoneCycle";
          range.ariaLabel=T("Hareketi izle","Trace motion");
          range.oninput=()=>{
            cycle.value=range.value;
            cycle.dispatchEvent(new Event("input",{bubbles:true}));
            $("#playModel").textContent=T("Çalıştır","Play");
          };
          topics.append(range);
        }
      }else action(T("İlk parçayı gör","First part"),()=>choose(ORDER[0]));
      setText([workshop?.finish||T("Modeli döndürüp bağlantıları incele.","Rotate the model and inspect its connections.")]);
      return;
    }
    const d=P.get(S.sel).def,m=d.make,src=m.source||{};
    const inspect=m.inspect||!!m.label;
    const supply=(m.mode==="buy"?src.names:m.materials)?.join(" · ");
    const materials=[m.label, supply && (m.qty?m.qty+" × ":"")+supply,src.spec,
      !inspect&&src.where?.join(" · "),src.alt,m.tools?.join(" · "),m.safety];
    const prep=(m.steps||[]).filter(v=>v!==m.joins);
    const safety=$("#instruction .take-care")?.textContent;
    const scope=$("#instruction .scope")?.textContent;
    const joins=(m.connects||[]).filter(id=>ORDER.indexOf(id)>=0&&ORDER.indexOf(id)<index).map(id=>P.get(id).def.name);
    const steps=[inspect && (m.label||scope),safety,...prep,m.joins].filter(Boolean);
    const connection=[m.joins,joins.length && T("Bağlandığı parçalar · ","Connects to · ")+joins.join(", "),src.spec,scope];
    const how=inspect?T("Bağlantı","Connection"):T("Nasıl takılır?","Fit");
    const check=[m.check,m.remedy,d.without];
    items=card?[[T("Görevi","Role"),[d.plain,d.like,d.detail,d.without]],[T("Bağlantı","Connection"),[m.joins,m.check]]]:
      build?[[T("Adımlar","Steps"),steps],[how,connection],
        [T("Kontrol","Check"),check]]:
      [[inspect?T("Modelde","Model"):T("Gerekenler","Supplies"),materials],
        [T("Açıklama","Details"),[m.why,workshop?.intro,src.search?.join(" · ")]]];
    items=items.filter(([,rows])=>rows.some(Boolean));
    items.forEach(([name],i)=>action(name,()=>activate(i)));
    if(card)action(T("Montajda gör","Show fit"),()=>showTab("build",index),"assembleSelected");
    if(S.tab==="bom" && workshop?.template){
      link(T("Kalıp","Pattern"),workshop.template);
      link("PDF","./ibmpc-kaliplar.pdf");
    }
    if(build && workshop?.gauge)action(T("Dene","Try"),()=>{
      const dialog=document.createElement("dialog");
      dialog.className="bench-demo";
      dialog.innerHTML=`<button>${T("Kapat","Close")} ×</button><div></div>`;
      dialog.querySelector("button").onclick=()=>dialog.close();
      dialog.onclose=()=>dialog.remove();
      document.body.append(dialog);
      workshop.gauge(dialog.querySelector("div"),lang==="en");
      dialog.querySelector("details").open=true;
      dialog.showModal();
    },"tryModel");
    activate(0);
  }
  function sync(){
    bom.textContent=media.matches?compactName:fullName;
    if(!media.matches)return;
    if(S.tab!=="build"&&!S.sel)select(ORDER[0]);
    else render();
  }
  media.addEventListener("change",sync);
  return {render,sync,placement(needed){if(needed!==needsFit){needsFit=needed;layout();}}};
}
