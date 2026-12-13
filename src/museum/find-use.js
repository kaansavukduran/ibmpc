import { DEVICES, deviceUrl } from "./catalog.js";
import { label, dateLabel } from "./chronology.js";
import { uses } from "./live/uses.js";

const fold=s=>s.toLowerCase().normalize("NFD").replace(/\p{M}/gu,"").replace(/ı/g,"i");

export function findUse(en){
  const T=(tr,eng)=>en?eng:tr;
  const dialog=document.createElement("dialog");
  dialog.className="use-finder";
  dialog.setAttribute("aria-labelledby","finder-title");
  dialog.innerHTML=`<header><h2 id="finder-title">${T("Nerede kullanılır?","Where is it used?")}</h2>
    <button aria-label="${T("Kapat","Close")}">×</button></header>
    <input type="search" autofocus autocomplete="off" aria-label="${T("Cihaz veya örnek ara","Find a device or example")}"
      placeholder="${T("Bariyer, bisiklet, vinç, IBM…","Barrier, bike, crane, IBM…")}">
    <div class="use-results"></div><footer>
    <button aria-label="${T("Önceki sonuçlar","Previous results")}">‹</button>
    <span role="status"></span>
    <button aria-label="${T("Sonraki sonuçlar","Next results")}">›</button></footer>`;
  document.body.append(dialog);
  const open=document.createElement("button");
  open.className="find-use";
  open.ariaLabel=T("Ara · cihaz veya örnek","Find a device or example");
  open.title=open.ariaLabel;
  open.innerHTML=`<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="m15 15 7 7"/></svg> ${T("Ara","Find")}`;
  document.querySelector(".m-pickers").append(open);
  const input=dialog.querySelector("input"), results=dialog.querySelector(".use-results");
  const [close,prev,next]=dialog.querySelectorAll("button");
  const records=DEVICES.map(d=>{
    const examples=uses(d.id,en);
    return {d,examples,name:fold(label(d)+" "+dateLabel(d)),keys:examples.map(e=>fold(e.title+" "+e.body))};
  });
  let page=0;
  function render(){
    const height=window.visualViewport?.height||innerHeight;
    const size=Math.min(6,Math.max(1,Math.floor((height-204)/62)));
    const words=fold(input.value.trim()).split(/\s+/);
    const list=[];
    for(const {d,examples,name,keys} of records){
      // Keep the chronology. If a single device matches twice prefer the
      // title match, then the present-day example.
      const matches=[1,0].filter(i=>words.every(w=>(name+" "+keys[i]).includes(w)));
      if(!matches.length)continue;
      const index=matches.find(i=>words.every(w=>fold(examples[i].title).includes(w)))??matches[0];
      list.push({d,index,title:examples[index].title});
    }
    page=Math.max(0,Math.min(page,Math.ceil(list.length/size)-1));
    results.replaceChildren();
    for(const {d,index,title} of list.slice(page*size,(page+1)*size)){
      const a=document.createElement("a");
      const url=new URL(deviceUrl(d),location.href);
      url.searchParams.set("ornek",index?"bugun":"eskiden");
      url.searchParams.set("lang",en?"en":"tr");
      a.href=url.href;
      const b=document.createElement("strong"),sub=document.createElement("span");
      b.textContent=title;
      sub.textContent=dateLabel(d)+" · "+label(d);
      a.append(b,sub);
      results.append(a);
    }
    prev.disabled=page===0;
    next.disabled=(page+1)*size>=list.length;
    dialog.querySelector("[role=status]").textContent=list.length?
      (page*size+1)+"–"+Math.min((page+1)*size,list.length)+" / "+list.length:
      T("Başka bir kelime dene","Try another word");
  }
  open.onclick=()=>{page=0;input.value="";render();dialog.showModal();};
  close.onclick=()=>dialog.close();
  prev.onclick=()=>{page--;render();};
  next.onclick=()=>{page++;render();};
  input.oninput=()=>{page=0;render();};
  input.onkeydown=e=>{
    if(e.key==="Enter"&&!e.isComposing)results.firstElementChild?.click();
    if(e.key==="ArrowDown"){e.preventDefault();results.firstElementChild?.focus();}
  };
  (window.visualViewport||window).addEventListener("resize",()=>{if(dialog.open)render();});
}
