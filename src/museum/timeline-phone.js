import { turnPages } from "./reading.js";
// Use the actual catalogue entries, including their links and open state.
export function phoneTimeline(en){
  const media=matchMedia("(max-width:900px)");
  const timeline=document.querySelector("#timeline");
  const bar=document.createElement("nav");
  bar.className="stop-nav";
  bar.ariaLabel=en?"Timeline":"Zaman çizgisi";
  bar.innerHTML='<button>‹</button><select></select><button>›</button>';
  const [prev,picker,next]=bar.children;
  picker.id="stop-picker";
  picker.ariaLabel=en?"Device by year":"Yıla göre cihaz";
  prev.ariaLabel=en?"Previous device":"Önceki cihaz";
  next.ariaLabel=en?"Next device":"Sonraki cihaz";
  timeline.after(bar);
  const list=document.createElement("button");
  list.className="stop-list";
  document.querySelector(".m-head h1").after(list);
  const picture=document.createElement("img");
  picture.className="stop-model";
  picture.alt="";
  function draw(){
    if(!current || expanded || !media.matches){picture.remove();return;}
    picture.src="./models/"+current.id.slice(3)+".webp";
    current.querySelector(".m-actions").before(picture);
  }
  let cards=[],current,expanded=false,closeNotes;
  timeline.addEventListener("toggle",event=>{
    const notes=event.target;
    if(!notes.matches(".m-body>details"))return;
    if(!notes.open || expanded || !media.matches){
      if(notes===current?.querySelector(".note-open"))closeNotes?.();
      return;
    }
    closeNotes?.();
    const copy=document.createElement("div");
    const footer=document.createElement("div");
    copy.className="info-copy";
    footer.className="info-tools";
    const close=document.createElement("button");
    close.textContent=en?"Close":"Kapat";
    close.onclick=()=>{notes.open=false;notes.querySelector("summary").focus();};
    footer.append(close);
    copy.append(...[...notes.children].slice(1));
    notes.append(copy,footer);
    notes.classList.add("note-open");
    const detach=turnPages(notes,copy,footer,en);
    closeNotes=()=>{
      detach();
      notes.classList.remove("note-open");
      notes.append(...copy.children);
      copy.remove();
      footer.remove();
      notes.open=false;
      closeNotes=null;
    };
  },true);
  function show(target){
    closeNotes?.();
    current?.classList.remove("current-stop");
    current=target?.matches(".m-card")?target:target?.querySelector(".m-card")||cards[0];
    if(!current)return;
    current.classList.add("current-stop");
    draw();
    picker.value=current.id;
    prev.disabled=current===cards[0];
    next.disabled=current===cards.at(-1);
  }
  function select(card){
    show(card);
    history.replaceState(history.state,"","#"+current.id);
  }
  prev.onclick=()=>select(cards[picker.selectedIndex-1]);
  next.onclick=()=>select(cards[picker.selectedIndex+1]);
  picker.onchange=()=>select(cards[picker.selectedIndex]);
  function mode(){
    closeNotes?.();
    document.body.classList.toggle("one-stop",media.matches && !expanded);
    list.textContent=expanded?(en?"One device":"Tek cihaz"):(en?"Full list":"Tüm liste");
    draw();
    if(expanded)current?.scrollIntoView();
  }
  list.onclick=()=>{expanded=!expanded;mode();};
  media.addEventListener("change",mode);
  mode();
  function refresh(){
    cards=[...timeline.querySelectorAll(".m-card")];
    picker.replaceChildren(...cards.map((card,i)=>new Option(
      (i+1)+"/"+cards.length+" · "+card.querySelector("h3").textContent,card.id)));
    show(cards[0]);
  }
  return {refresh,show};
}
