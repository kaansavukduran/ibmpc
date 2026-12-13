import {lessonTopics} from "./assembly.js";
import {openDemo} from "./demo.js";

// The picker holds the assembly order. The footer turns text pages, then
// moves to the next instruction and finally to the next physical part.
export function lessonBench({S,P,ORDER,lang,workshop,select,showTab,overview,stopMotion,focusPart,
  note,motion,scrub,replay,preview,reduced,inspect}){
  const $=s=>document.querySelector(s);
  const T=(tr,en)=>lang==="en"?en:tr;
  const electronic=ORDER.every(key=>P.get(key).def.make.mode==="buy");
  const deck=$("#lesson");
  deck.innerHTML=`
    <div class="pick-part"><select id="choosePart" aria-label="${T("Parça seç","Select a part")}"></select><span id="partIndex"></span></div>
    <div class="progress"><i></i></div>
    <button id="preview" aria-label="${T("Parçayı tek göster","Show part alone")}"><canvas width="560" height="300"></canvas><span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 18 18 6M7 6h11v11"/></svg></span></button>
    <div id="topics"></div>
    <div id="leaf" aria-live="polite"></div>
    <div id="extras"></div>
    <div class="turn"><button id="previous"></button><span id="leafCount"></span><button id="forward" class="primary"></button></div>`;
  const picker=$("#choosePart"),leaf=$("#leaf"),back=$("#previous"),next=$("#forward");
  const topics=$("#topics"),extras=$("#extras"),sample=$("#preview");
  const solo=$("#solo"),spread=$("#btnExplode");
  const whole=T("Bütün model","Whole model");
  for(const key of ORDER)picker.add(new Option(P.get(key).def.name,key));
  picker.add(new Option(whole,""));
  const make=key=>P.get(key).def.make;
  const study=key=>!!(make(key).inspect||make(key).label);
  if(ORDER.every(study))$("#tabBom").textContent=T("Bileşenler","Components");
  let needsFit=false,page=0,total=1,topic=0,items=[],index=0,finished=false;

  function layout(){
    if(!leaf.clientWidth)return;
    const stride=leaf.clientWidth+16;
    total=Math.max(1,Math.round((leaf.scrollWidth+16)/stride));
    page=Math.max(0,Math.min(page,total-1));
    leaf.scrollLeft=page*stride;
    $("#leafCount").textContent=total>1?(page+1)+" / "+total:"";
    back.textContent=T("‹ Geri","‹ Back");
    back.disabled=!page&&!topic&&!index&&!finished;
    const build=S.tab==="build";
    next.disabled=build && needsFit && page===total-1 && topic>=items.findIndex(item=>item.kind==="fit");
    next.textContent=page<total-1?T("Devam ›","More ›"):
      finished?(build && workshop?.lesson ? T("Kullanıma geç →","Use it →"):T("Baştan başla","Start over")):
      build&&items[topic+1]?items[topic+1].title+" ›":
      index<ORDER.length-1?T("Sonraki parça ›","Next part ›"):build?T("Bütünü gör","View whole"):T("Montaja başla","Start assembly");
  }
  new ResizeObserver(layout).observe(leaf);
  document.fonts.ready.then(layout);
  function choose(key){
    if(S.tab==="build")showTab("build",key?ORDER.indexOf(key):null);
    else{
      stopMotion();
      if(!key){S.isolate=false;overview(!!S.explodeGoal);}
      select(key||null,!!key);
    }
  }
  picker.onchange=()=>choose(picker.value);
  function advance(dir){
    if(dir>0&&next.disabled || dir<0&&back.disabled)return;
    if(page+dir>=0 && page+dir<total){page+=dir;layout();return;}
    if(S.tab==="build" && items[topic+dir]){
      activate(topic+dir,dir>0);
      if(dir<0){page=total-1;layout();}
    }else if(dir===1 && finished){
      if(S.tab==="build" && workshop?.lesson) location.assign(workshop.lesson);
      else choose(ORDER[0]);
    }else if(dir===1 && index===ORDER.length-1 && S.tab!=="build")showTab("build",0);
    else{
      choose(ORDER[finished?ORDER.length-1:index+dir]);
      if(dir<0&&S.tab==="build"&&items.length){activate(items.length-1,false);page=total-1;layout();}
    }
  }
  back.onclick=()=>advance(-1);
  next.onclick=()=>advance(1);

  function tools(){
    separate.hidden=finished||S.tab!=="card"||S.isolate||!!S.explodeGoal;
    separate.setAttribute("aria-pressed",String(S.apart));
    separate.textContent=S.apart?T("Yerinde gör","See in place"):T("Ayrı göster","Separate");
    solo.hidden=finished;
    sample.setAttribute("aria-label",S.isolate?T("Yerinde gör","Show in place"):T("Parçayı tek göster","Show part alone"));
    solo.textContent=S.isolate?T("Yerinde gör","In place"):T("Tek göster","Isolate");
    solo.setAttribute("aria-pressed",String(S.isolate));
    spread.textContent=S.explodeGoal?T("Birleştir","Assemble"):T("Parçalara ayır","Explode");
    spread.setAttribute("aria-pressed",String(!!S.explodeGoal));
  }
  const separate=$("#separate");
  separate.onclick=()=>{
    stopMotion();
    S.apart=!S.apart;
    if(S.apart)inspect(S.sel);
    tools();
  };
  solo.onclick=()=>{
    if(!S.sel)return;
    stopMotion();
    S.isolate=!S.isolate;
    S.apart=false;
    if(S.explodeGoal)spread.click();
    if(S.isolate)focusPart(S.sel);
    else overview(false);
    tools();
  };
  sample.onclick=()=>{
    if(S.tab!=="card")showTab("card");
    solo.click();
  };
  const sampleSize=new ResizeObserver(()=>{if(sample.clientWidth&&S.sel)preview(S.sel);});
  sampleSize.observe(sample);

  function button(parent,name,fn,id){
    const b=document.createElement("button");
    b.textContent=name;b.onclick=fn;
    if(id)b.id=id;
    parent.append(b);
    return b;
  }
  function link(parent,name,href){
    const a=document.createElement("a");
    a.textContent=name;a.href=href;a.target="_blank";a.rel="noopener";
    parent.append(a);
  }
  function activate(n,animate=true){
    topic=n;
    page=0;
    topics.querySelectorAll("button").forEach((b,i)=>b.setAttribute("aria-pressed",String(i===topic)));
    const current=items[n];
    leaf.replaceChildren();
    const m=S.sel&&make(S.sel);
    for(const text of current.lines){
      const p=document.createElement("p");
      p.textContent=text;
      if(text===m?.safety)p.className="care";
      leaf.append(p);
    }
    if(current.kind==="links")for(const id of m.connects||[]){
      if(P.has(id))button(leaf,P.get(id).def.name,()=>choose(id));
    }
    if(current.kind==="sources" && m.source){
      if(!study(S.sel))for(const q of m.source.search||[]){
        button(leaf,q,async e=>{
          const b=e.currentTarget;
          try{await navigator.clipboard.writeText(q);b.textContent=T("Kopyalandı","Copied");setTimeout(()=>b.textContent=q,1300);}catch{/* The text stays selectable. */}
        });
      }
      for(const l of m.source.links||[])link(leaf,l.t,l.url);
    }
    if(!reduced)leaf.animate([{transform:"translateY(5px)"},{transform:"none"}],{duration:210,easing:"ease-out"});
    if(current.kind==="fit"&&animate)replay(true);
    layout();
  }
  leaf.onfocusin=e=>{
    const shift=e.target.getBoundingClientRect().left-leaf.getBoundingClientRect().left;
    page=Math.floor((leaf.scrollLeft+shift+2)/(leaf.clientWidth+16));
    layout();
  };

  function render(){
    const build=S.tab==="build",card=S.tab==="card",bom=S.tab==="bom";
    finished=build?S.step===null:!S.sel;
    index=finished?ORDER.length:ORDER.indexOf(S.sel);
    picker.value=finished?"":S.sel;
    picker.options[ORDER.length].textContent=bom?T("Tüm liste","Full list"):whole;
    for(const option of picker.options){
      if(!option.value)continue;
      const name=P.get(option.value).def.name;
      const label=bom&&study(option.value)?(make(option.value).label||T("Model","Model")):"";
      option.dataset.supply=String(!study(option.value));
      option.textContent=label?name+" · "+label:name;
    }
    $("#partIndex").textContent=finished?"":(index+1)+" / "+ORDER.length;
    $(".progress i").style.width=(finished?100:100*(index+1)/ORDER.length)+"%";
    sample.hidden=finished;
    if(!finished&&sample.clientWidth)preview(S.sel);
    tools();
    topics.replaceChildren();
    extras.replaceChildren();
    items=[];
    if(bom && finished){
      const supply=ORDER.filter(key=>!study(key));
      const onBoard=ORDER.filter(study);
      const tools=[...new Set(supply.flatMap(key=>make(key).tools||[]))];
      const stock=supply.map(key=>{
        const m=make(key);
        const names=m.mode==="buy"?m.source?.names:m.materials;
        return [P.get(key).def.name,m.qty&&m.qty+" ×",names?.join(" · ")||m.source?.spec].filter(Boolean).join(" ");
      });
      items=[
        {title:T("Malzeme","Supplies"),lines:stock},
        {title:T("Araçlar","Tools"),lines:tools},
        {title:T("Modelde","Model"),lines:onBoard.map(key=>[P.get(key).def.name,make(key).label].filter(Boolean).join(" · "))}
      ].filter(item=>item.lines.length);
      if(items.length>1)items.forEach(({title},i)=>button(topics,title,()=>activate(i)));
      if(workshop?.template)link(extras,T("A4 kalıp","A4 pattern"),workshop.template);
      activate(0);
      return;
    }
    if(finished){
      if(build){
        if(motion&&!reduced)button(extras,T("Çalıştır","Play"),e=>{
          $("#btnMotion").click();
          e.currentTarget.textContent=S.playing?T("Durdur","Pause"):T("Çalıştır","Play");
        },"playModel");
        if(motion){
          const range=document.createElement("input");
          range.type="range";range.id="cycle";range.value="0";
          range.ariaLabel=T("Hareketi izle","Trace motion");
          range.oninput=()=>{
            scrub(Number(range.value)/100);
            const play=$("#playModel");
            if(play)play.textContent=T("Çalıştır","Play");
          };
          topics.append(range);
        }
        button(extras,T("Baştan kur","Rebuild"),()=>choose(ORDER[0]),"rebuild");
      }else button(extras,T("İlk parçayı gör","First part"),()=>choose(ORDER[0]));
      items=[{lines:[(build?workshop?.finish:workshop?.purpose)||note||T("Modeli döndürüp bağlantıları incele.","Rotate the model and inspect its connections.")]}];
      activate(0);
      return;
    }
    items=lessonTopics({part:P.get(S.sel).def,P,ORDER,workshop,tab:S.tab,T,electronic,note})
      .filter(item=>item.lines.length || item.kind==="sources"&&make(S.sel).source?.links?.length);
    items.forEach(({title},i)=>button(topics,title,()=>activate(i)));
    if(bom)button(extras,T("Tüm liste","Full list"),()=>choose(""),"fullList");
    if(card)button(extras,T("Montajda gör →","Show fit →"),()=>showTab("build",index),"assembleSelected");
    if(build&&workshop?.gauge)button(extras,T("Dene","Try"),()=>openDemo(workshop.gauge,lang==="en"),"tryModel");
    if(!card&&workshop?.template){
      link(extras,T("A4 kalıp","A4 pattern"),workshop.template);
      if(bom)link(extras,T("Tüm kalıplar · PDF","All patterns · PDF"),"./ibmpc-kaliplar.pdf");
    }
    if(!items.length)items=[{lines:[P.get(S.sel).def.plain]}];
    activate(0);
  }
  function sync(){
    if(S.tab!=="build"&&!S.sel)select(ORDER[0]);
    else render();
  }
  return {render,sync,tools,advance,placement(needed){if(needed!==needsFit){needsFit=needed;layout();}}};
}
