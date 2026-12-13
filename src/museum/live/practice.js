// Use the device's own display, keyboard and operating system in free play.
// No second emulation state, scripted lesson advances or saved progress here.
export function practice({en,start,finish,cancel,tip,actions=[]}){
  const stage=document.querySelector(".model-stage");
  const launch=document.createElement("button");
  launch.className="practice-open";
  launch.textContent=en?"Try it":"Kendin dene";
  stage.append(launch);
  const panel=document.createElement("section");
  panel.className="practice-panel";
  panel.hidden=true;
  const copy=document.createElement("p");
  copy.textContent=tip;
  panel.append(copy);
  const nav=document.createElement("div");
  for(const [text,click] of actions){
    const button=document.createElement("button");
    button.textContent=text;
    button.onclick=click;
    nav.append(button);
  }
  const close=document.createElement("button");
  close.className="primary-next";
  close.textContent=en?"Back to lesson":"Derse dön";
  nav.append(close);
  panel.append(nav);
  document.querySelector(".study").append(panel);
  function exit(){
    if(panel.hidden)return;
    panel.hidden=true;
    document.body.classList.remove("practising");
    finish?.();
  }
  close.onclick=()=>{exit();launch.focus();};
  launch.onclick=()=>{
    if(stage.classList.contains("wide"))stage.querySelector(".expand-model").click();
    document.body.classList.add("practising");
    panel.hidden=false;
    close.focus();
    start();
  };
  for(const el of document.querySelectorAll(".desk-tabs, #btn-lessons, #btn-inside"))el.addEventListener("click",exit,true);
  document.addEventListener("keydown",e=>{if(e.key==="Escape")exit();});
  if(cancel){
    const takeOver=()=>{if(!panel.hidden)cancel();};
    for(const el of document.querySelectorAll("#scene, #screen2d, .typebar, #screen, #v86"))
      el.addEventListener("pointerdown",takeOver,true);
    document.addEventListener("keydown",e=>{
      if(!e.ctrlKey&&!e.metaKey&&!["Tab","Shift","Escape"].includes(e.key))takeOver();
    },true);
  }
  if(new URLSearchParams(location.search).get("demo")==="1"&&!matchMedia("(prefers-reduced-motion: reduce)").matches)
    queueMicrotask(()=>launch.click());
  return {get active(){return !panel.hidden;},exit};
}
