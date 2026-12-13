import { sketch } from "./scenes.js";
import { outputs, readout } from "./outputs.js";
import { Group, Vector3, MathUtils } from "three";
import { shaduf, waterClock } from "./water.js";
import { work } from "./work.js";

// Name the work the user can repeat, not just the control.
const actions={
  lever:["Yükü kaldır","Lift load"],wedge:["Yukarı it","Push uphill"],"bow-drill":["Delik aç","Drill"],
  "potters-wheel":["Kil şekillendir","Shape clay"],wheel:["Yuvarla","Roll"],shaduf:["Su taşı","Lift water"],
  pulley:["İpi çek","Pull rope"],windlass:["İpi sar","Wind rope"],"first-gears":["İplik sar","Wind thread"],
  ctesibius:["Suyu aç","Open tap"],"archimedes-screw":["Su yükselt","Raise water"],saqiya:["Su çek","Draw water"],
  antikythera:["Ayları izle","Track months"],"water-mill":["Tahıl öğüt","Mill grain"],odometer:["Yol ölç","Track distance"],
  "trip-hammer":["Tahıl döv","Pound grain"],"hero-cart":["Arabayı sür","Drive cart"],"south-pointing":["Yön değiştir","Turn cart"],
  "su-song":["Suyu aç","Open tap"],windmill:["Tahıl öğüt","Mill grain"],"al-jazari":["Su pompala","Pump water"],
  "verge-clock":["Saati işlet","Run clock"],astrarium:["Kolları çevir","Turn hands"],"spring-clock":["Yayı boşalt","Unwind"],
  schickard:["7 + 8","7 + 8"],pascaline:["999 + 1","999 + 1"],"pendulum-clock":["Sarkacı sal","Swing"],
  geneva:["Filmi ilerlet","Advance film"],orrery:["Bir yılı izle","Trace a year"],"music-box":["Melodi çal","Play tune"],
  jacquard:["Desen doku","Weave"],"difference-engine":["Kareleri yaz","Print squares"],
  "analytical-engine":["4 × 3","4 × 3"],"tide-predictor":["Gelgiti izle","Track tides"],
  "differential-analyzer":["Eğri çiz","Plot curve"],
};

const seconds={"su-song":24,ctesibius:12,"pendulum-clock":30,"verge-clock":15,
  odometer:24,"difference-engine":22,"music-box":5,"trip-hammer":12,"tide-predictor":18,
  "bow-drill":4,lever:4,wedge:5,"al-jazari":5,antikythera:14};
const dials={
  ctesibius:[2,12,.75,12],"su-song":[0,7,.3,36],"pendulum-clock":[0,7,.3,30],
  "verge-clock":[4.8,2.7,0,12],astrarium:[0,2,0,1],"spring-clock":[0,3,0,-24],
  "al-jazari":[-5,1.5,0,360],"first-gears":[-3.2,1.5,0,4],windmill:[0,5.6,4.2,-4],
  saqiya:[0,5.6,4.2,-2],"trip-hammer":[-2,4,0,-1],orrery:[0,2,0,24],
};
const tau=Math.PI*2;
const clamp=MathUtils.clamp;

// The lesson, the panel and the live bench all use the same three-dimensional
// joints. Only the extra scenery lives outside the parts and picking tree.
export function liveBench({applications,id,built,scene,canvas,camera,pick,os,P,en,setStatus,missing}){
  const T=(a,b)=>en?b:a;
  const parts=built.studyParts || built.parts;
  const rig=new Group();
  scene.add(rig);
  const bucket=id==="shaduf", clock=id==="ctesibius", tower=id==="su-song", pascal=id==="pascaline";
  const effects=bucket?shaduf(rig,parts,en):clock||tower?waterClock(rig,parts,en,tower):work(id,rig,parts)??outputs(id,rig,parts);
  const instrument=readout(id,parts,os.state,en);
  const drive=built.drive;
  const {min,max}=drive||{min:0,max:10};
  const end=id==="antikythera"?12:id==="tide-predictor"?24:max;
  const stage=canvas.parentElement;
  const bar=document.createElement("div");
  bar.className="live-controls";
  const hint=document.createElement("span");
  hint.className="live-hint";
  const vertical=bucket||id==="lever"||id==="pulley";
  hint.textContent=bucket?T("↕ Kovayı tut ve sürükle","↕ Drag the bucket"):
    clock?T("↻ İbreyi çevir veya suyu aç","↻ Turn the hand or open the tap"):
    pascal?T("→ Kadranı sağa sürükle","→ Drag a dial right"):
    vertical?T("↕ Tut ve sürükle","↕ Hold and drag"):
    dials[id]?.[3]<0?T("↺ Sola çevir veya basılı tut","↺ Turn left or hold"):
    dials[id]?T("↻ Çevir veya basılı tut","↻ Turn or hold"):
    T("↔ Sürükle veya basılı tut","↔ Drag or hold");
  function button(label,title=label) {
    const el=document.createElement("button");
    el.textContent=label;
    el.title=title;
    el.setAttribute("aria-label",title);
    bar.append(el);
    return el;
  }
  const reset=button("↺",T("Başa al","Reset"));
  const start=actions[id]?T(...actions[id]):os.state.k+" × 23";
  const stop=clock||tower?T("Suyu kes","Close tap"):T("Duraklat","Pause");
  const play=button(start);
  play.className="live-play";
  let speed=1, paused=false, running=false, drag=null, leg=0, time=0, previous=0, lastStatus="", wasManual=false;
  if(clock||tower){
    const rate=button("1×",T("Akış hızı","Flow rate"));
    bar.classList.add("flow-control");
    function setRate(value){
      speed=value;
      rate.textContent=speed.toLocaleString(en?"en":"tr")+"×";
      rate.setAttribute("aria-label",rate.title+" "+rate.textContent);
    }
    setRate(1);
    rate.onclick=()=>setRate(speed===1 ? 2 : speed===2 ? .5 : 1);
  }
  stage.append(hint,bar);
  function run(on){
    running=on;
    play.textContent=(on?"Ⅱ  ":"▶︎  ")+(on?stop:start);
    play.setAttribute("aria-label",on?stop:start);
    play.setAttribute("aria-pressed",String(on));
  }
  const available=()=>!P.tourOn&&!P.caseOpen&&!missing();
  const seek=n=>drive.seek(os,n);
  function rewind(){
    run(false);
    paused=false;
    effects?.reset?.();
    if(pascal)os.reset();
    else seek(0);
    time=leg=previous=0;
  }
  applications?.connect({
    render:sketch,min:id==="antikythera"?0:min,max:end,
    seek(value){
      if(!available())return;
      run(false);
      paused=false;
      seek(value);
    },
    add:pascal?()=>{if(available()){run(false);os.dial(0);}}:null,
  });
  reset.onclick=rewind;
  play.onclick=()=>{
    if(!available())return;
    if(!running){
      if(pascal){if(!paused){rewind();os.add(999);}}
      else if(bucket&&!paused)leg=effects.full?1:0;
      else if(!bucket&&drive.current>=end)rewind();
    }
    paused=running;
    run(!running);
  };
  run(false);
  function advance(dt,held){
    if(pascal){
      time+=dt;
      if(time>=1.1){os.dial(0);run(false);time=0;}
      return;
    }
    const n=drive.current;
    if(bucket){
      // Wait for actual immersion and actual discharge, including after a pause.
      if(leg===0){
        seek(Math.min(max,n+4*dt));
        if(effects.full)leg=1;
      }else if(leg===1){
        seek(Math.max(min,n-6*dt));
        if(n===min&&!effects.full&&!effects.pouring)leg=2;
      }else{
        seek(Math.min(0,n+7*dt));
        if(n>=0){run(false);leg=0;}
      }
      return;
    }
    const next=Math.min(end,n+dt*speed*end/(seconds[id]||8));
    seek(next);
    if(next===end&&!held)run(false);
  }

  // Capture before OrbitControls. Background gestures still orbit the model.
  function point(x,y,z,rect){
    const v=new Vector3(x,y,z).project(camera);
    return [rect.left+(1+v.x)*rect.width/2,rect.top+(1-v.y)*rect.height/2];
  }
  function press(e){
    if(drag){e.stopImmediatePropagation();return;}
    if(!available()||e.button!==0||!e.isPrimary)return;
    const hit=pick(e);
    const rect=canvas.getBoundingClientRect();
    const x=e.clientX,y=e.clientY;
    const near=(a,b,c)=>{
      const [u,v]=point(a,b,c,rect);
      return Math.hypot(u-x,v-y)<20;
    };
    const angle=bucket?-drive.current*tau/120:0;
    // Keep the handle usable on narrow screens, even through the cutaway.
    const handle=bucket&&near(-1+6*Math.cos(angle),3.2+6*Math.sin(angle),1.48);
    const valve=clock&&near(-4.45,13.17,1);
    if(!hit&&!handle&&!valve)return;
    const data=hit?.object.userData||{};
    if(pascal&&!data.act?.startsWith("dial:"))return;
    const dial=dials[id];
    const [cx,cy]=dial?point(...dial.slice(0,3),rect):[0,0];
    let axis=vertical?"y":"x";
    let scale=(id==="antikythera"?12:id==="tide-predictor"?24:max-min)/Math.max(85,Math.min(rect.width*.58,350));
    if(vertical){
      const span=bucket?5.49:id==="lever"?1.87:2;
      const height=Math.abs(point(0,span,1,rect)[1]-point(0,0,1,rect)[1]);
      scale=(max-min)/Math.max(42,height);
      if((bucket||id==="lever")&&hit?.point.x< -1)scale*=bucket?-2:-3;
      if(id==="pulley"&&data.part==="load")scale*=-1;
    }
    if(clock && (valve||hit.point.x<-.5)){
      axis="y";
      scale=-12/Math.max(60,Math.abs(point(0,10.62,1,rect)[1]-point(0,1.2,1,rect)[1]));
    }else if(id==="pendulum-clock"&&data.act==="turn"){
      axis="swing";
      scale=point(1.5,3,1.6,rect)[0]-point(-1.5,3,1.6,rect)[0];
    }else if(dial && Math.hypot(x-cx,y-cy)>9)axis="angle";
    if(id==="wedge"){
      const start=point(-4,2,0,rect),finish=point(4,4,0,rect);
      scale=Math.sign(finish[0]-start[0])*4/Math.max(35,Math.abs(finish[0]-start[0]));
    }
    run(false);
    paused=false;
    drag={id:e.pointerId,x,y,axis,scale,cx,cy,angle:Math.atan2(y-cy,x-cx),data,
      start:drive?.current||0,moved:false,age:0,steps:0};
    canvas.setPointerCapture(e.pointerId);
    e.stopImmediatePropagation();
    canvas.focus({preventScroll:true});
    canvas.classList.add("handling");
  }
  function move(e){
    if(!drag||drag.id!==e.pointerId)return;
    e.stopImmediatePropagation();
    const d=drag,x=e.clientX,y=e.clientY;
    if(!d.moved && Math.hypot(x-d.x,y-d.y)<4)return;
    d.moved=true;
    if(pascal){
      const steps=clamp(Math.floor((x-d.x)/16),0,9);
      while(d.steps<steps){os.action(d.data.act);d.steps++;}
    }else if(d.axis==="swing"){
      const side=Math.cos(Math.PI*d.start)+2*(x-d.x)/(d.scale||1);
      const phase=Math.acos(clamp(side,-1,1))/Math.PI;
      const beat=Math.floor(d.start);
      seek(beat+(beat%2?1-phase:phase));
    }else if(d.axis==="angle"){
      const angle=Math.atan2(y-d.cy,x-d.cx);
      const delta=angle-d.angle;
      d.angle=angle;
      const turn=dials[id][3];
      // Clamp at the mechanical stops. Reversing an empty mechanism must
      // never teleport the model to a full revolution.
      d.start=clamp(d.start+Math.atan2(Math.sin(delta),Math.cos(delta))*turn/tau,min,max);
      seek(d.start);
    }else{
      seek(d.start+((d.axis==="y"?y-d.y:x-d.x)*d.scale));
    }
  }
  function release(e){
    if(!drag||e.pointerId!=null&&e.pointerId!==drag.id)return;
    const d=drag;
    drag=null;
    if(bucket)leg=effects.full?1:0;
    canvas.classList.remove("handling");
    if(canvas.hasPointerCapture(d.id))canvas.releasePointerCapture(d.id);
    if(e.type==="pointerup"&&!d.moved&&!d.held&&available()){
      if(clock||tower)play.click();
      else if(bucket)seek(effects.full?min:max);
      else if(d.data.act)os.action(d.data.act);
    }
  }
  canvas.addEventListener("pointerdown",press,true);
  canvas.addEventListener("pointermove",move,true);
  for(const type of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(type,release,true);
  window.addEventListener("blur",release);
  document.addEventListener("visibilitychange",()=>{if(document.hidden){release({});run(false);}});
  if(new URLSearchParams(location.search).get("demo")==="1"&&!matchMedia("(prefers-reduced-motion: reduce)").matches)play.click();

  return {
    before(dt){
      const active=available();
      if(bar.hidden===active)bar.hidden=hint.hidden=!active;
      rig.visible=active;
      applications?.available(active);
      instrument?.show(active);
      if(!active){
        lastStatus="";
        if(drag)release({});
        if(running)run(false);
        effects?.hide?.();
        return;
      }
      if(wasManual&&drive&&!drive.manual){run(false);paused=false;leg=0;}
      if(drag&&!drag.moved){
        drag.age+=dt;
        if(drag.age>.32){
          if(!drag.held&&drive&&!bucket&&drive.current>=end)rewind();
          drag.held=true;
          if(pascal){
            if(drag.age>=.32+drag.steps*.38){os.action(drag.data.act);drag.steps++;}
          }else{
            advance(dt,true);
            drag.start=drive.current;
          }
        }
      }else if(running)advance(dt,false);
      wasManual=drive?.manual;
    },
    after(dt){
      if(!rig.visible)return;
      const n=drive?.current??os.state.value;
      instrument?.update(n);
      applications?.frame(n,os.state);
      const rate=n>previous?(running||drag?.held?speed:1):0;
      const text=effects?.update(n,paused?0:dt,rate)??(pascal?String(n).padStart(6,"0"):os.state.summary);
      if(lastStatus!==text||previous!==n){
        setStatus(text);
        lastStatus=text;
      }
      previous=n;
    },
  };
}
