import { uses } from "./uses.js";

// This is another view of the same lesson. Keep the lesson mounted, at its
// original height and step, so changing eras never reframes the 3D camera.
export function applications(id,en,mechanical,guide){
  const examples=uses(id,en);
  const T=(tr,eng)=>en?eng:tr;
  const open=document.createElement("button");
  open.type="button";
  open.className="uses-open";
  open.textContent=T("Örnekler","Examples");
  open.setAttribute("aria-controls","uses");
  open.setAttribute("aria-expanded","false");
  const panel=document.createElement("section");
  panel.id="uses";
  panel.hidden=true;
  panel.ariaLabel=T("Gerçek hayatta","In real life");
  panel.innerHTML=`<div class="uses-head">
      <button type="button">${T("Eskiden","Then")}</button>
      <button type="button">${T("Bugün","Today")}</button>
      <button type="button" aria-label="${T("Derse dön","Back to lesson")}">×</button>
    </div>
    <div class="uses-copy" aria-live="polite"><h2></h2><p></p></div>
    ${mechanical?'<div class="uses-sketch"><canvas aria-hidden="true"></canvas></div>':'<button class="try-example primary-next"></button>'}`;
  guide.after(panel);
  const [past,today,close]=panel.querySelectorAll(".uses-head button");
  const practice=panel.querySelector(".try-example");
  let current=1,draw,range,last;
  const requested=new URLSearchParams(location.search).get("ornek");
  let pending=["eskiden","bugun"].includes(requested);
  function refresh(){
    const header=guide.querySelector(".g-head");
    if(!header||open.parentNode===header)return;
    header.querySelector(".g-title").after(open);
    if(pending){
      pending=false;
      show(requested==="bugun"?1:0,false);
    }
  }
  function show(index,focus=true){
    current=index;
    open.setAttribute("aria-expanded","true");
    guide.inert=true;
    panel.hidden=false;
    past.setAttribute("aria-pressed",String(!current));
    today.setAttribute("aria-pressed",String(!!current));
    panel.querySelector("h2").textContent=examples[index].title;
    panel.querySelector("p").textContent=examples[index].body;
    if(practice){
      const action=document.querySelector(".practice-panel button:first-child")?.textContent;
      practice.textContent=T("Cihazda dene","Try on device")+(action?" · "+action:"")+" →";
    }
    if(focus)(current?today:past).focus({preventScroll:true});
    last=undefined;
  }
  function exit(focus=false){
    if(panel.hidden)return;
    guide.inert=false;
    panel.hidden=true;
    open.setAttribute("aria-expanded","false");
    if(focus)open.focus({preventScroll:true});
  }
  open.onclick=()=>show(current);
  past.onclick=()=>show(0);
  today.onclick=()=>show(1);
  close.onclick=()=>exit(true);
  if(practice)practice.onclick=()=>document.querySelector(".practice-open").click();
  for(const el of document.querySelectorAll(".desk-tabs,#btn-lessons,#btn-inside"))
    el.addEventListener("click",()=>exit(),true);
  document.addEventListener("click",e=>{
    if(e.target.closest(".practice-open"))exit();
  },true);
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape"&&!panel.hidden)exit(true);
  });
  new MutationObserver(refresh).observe(guide,{childList:true});
  refresh();
  return {
    connect({render,min,max,seek,add}){
      draw=render(panel.querySelector("canvas"),id);
      const strip=panel.querySelector(".uses-sketch");
      if(add){
        const click=document.createElement("button");
        click.textContent=T("+1 say","+1 count");
        click.onclick=add;
        strip.append(click);
      }else{
        range=document.createElement("input");
        range.type="range";
        range.min=min;range.max=max;range.step="any";
        range.ariaLabel=T("Hareketi sürükleyerek dene","Drag to move the mechanism");
        range.oninput=()=>seek(range.valueAsNumber);
        range.onkeydown=e=>{
          const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:1,ArrowDown:-1}[e.key];
          if(!step)return;
          e.preventDefault();
          seek(Math.round(range.valueAsNumber)+step);
        };
        strip.append(range);
        const slide=e=>{
          const r=strip.getBoundingClientRect();
          seek(+range.min+(range.max-range.min)*Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)));
        };
        strip.onpointerdown=e=>{
          if(e.target===range||!e.isPrimary||e.button!==0)return;
          strip.setPointerCapture(e.pointerId);
          range.focus({preventScroll:true});
          slide(e);
        };
        strip.onpointermove=e=>{if(strip.hasPointerCapture(e.pointerId))slide(e);};
      }
    },
    frame(n,state){
      if(panel.hidden||last===n)return;
      last=n;
      draw(n,state,!!current);
      if(range){
        // A lesson can select dates outside the shorter demonstration window.
        range.min=Math.min(range.min,n);
        range.max=Math.max(range.max,n);
        range.value=n;
        range.setAttribute("aria-valuetext",state.summary);
      }
    },
    available(ok){
      if(open.hidden===!ok)return;
      open.hidden=!ok;
      if(!ok)exit();
      last=undefined;
    },
  };
}
