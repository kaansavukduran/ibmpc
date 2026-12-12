import { Vector3 } from "three";

// Constrain the gesture to the projected assembly axis. Only take ownership
// of a pointer that started on the current part, leaving empty space to Orbit.
export function manualFit({canvas, camera, controls, pick, current, boundsOf, read, write, en}) {
  const panel=document.createElement("div");
  panel.id="manualFit";
  panel.hidden=true;
  panel.innerHTML=`<label><span>${en?"Apart":"Ayrı"}</span><input type="range" min="0" max="100" value="100"
    aria-label="${en?"Slide part into place":"Parçayı yerine sürükle"}"><span>${en?"Fitted":"Takılı"}</span></label>
    <small>${en?"Drag the part or slider. Drag empty space to rotate.":"Parçayı veya sürgüyü kaydır. Boş alanda modeli döndür."}</small>`;
  document.querySelector(".bench-tabs, #tabs").before(panel);
  const slider=panel.querySelector("input");
  let drag=null;
  const set=value=>write(Math.max(0,Math.min(1,value)));
  slider.oninput=()=>set(1-Number(slider.value)/100);
  function finish() {
    if(!drag) return;
    const {id,enabled}=drag;
    drag=null;
    if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
    controls.enabled=enabled;
  }
  canvas.addEventListener("pointerdown",e=>{
    if(panel.hidden||!e.isPrimary||e.button!==0||drag)return;
    const part=current();
    if(!part||pick(e)!==part.def.id)return;
    const rect=canvas.getBoundingClientRect();
    const a=boundsOf(part.obj).getCenter(new Vector3());
    const b=a.clone().add(part.dir.clone().normalize()).project(camera);
    a.project(camera);
    let dx=(b.x-a.x)*rect.width,dy=(a.y-b.y)*rect.height;
    if(Math.hypot(dx,dy)<0.001){dx=0;dy=-1;}
    const norm=Math.hypot(dx,dy);
    const px=Math.max(40,Math.min(92,rect.height*0.18));
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,dx:dx/norm/px,dy:dy/norm/px,start:read(),enabled:controls.enabled};
    controls.enabled=false;
    canvas.setPointerCapture(e.pointerId);
    e.stopImmediatePropagation();
    set(drag.start);
  },true);
  canvas.addEventListener("pointermove",e=>{
    if(e.pointerId!==drag?.id)return;
    e.stopImmediatePropagation();
    set(drag.start+(e.clientX-drag.x)*drag.dx+(e.clientY-drag.y)*drag.dy);
  },true);
  for(const type of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(type,e=>{
    if(e.pointerId!==drag?.id)return;
    if(type==="pointerup"&&read()<0.12)set(0);
    finish();
  },true);
  return {
    show(on){finish();panel.hidden=!on;},
    sync(value){if(!panel.hidden)slider.value=String(Math.round((1-value)*100));}
  };
}
