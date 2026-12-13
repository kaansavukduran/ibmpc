import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from "three";
import { TAU, box, cylinder, brass, iron, wood, group } from "../q/mechanics.js";
import { score } from "../q/music-box.js";
import { decayAt } from "../q/differential-analyzer.js";
import { leverAt } from "../q/lever.js";

const teal=0x2abcb4, orange=0xff7445;
const series=(count,make)=>Array.from({length:count},(_,i)=>make(i));

// The strip advances only while the pin engages a slot. Its aperture stays fixed.
function film(root,parts){
  const sheet=document.createElement("canvas");
  sheet.width=1000;
  sheet.height=160;
  const g=sheet.getContext("2d");
  const map=new CanvasTexture(sheet);
  map.colorSpace=SRGBColorSpace;
  const strip=new Mesh(new PlaneGeometry(14,2.24),new MeshBasicMaterial({map}));
  strip.position.set(0,1.75,4.5);
  strip.rotation.x=-.84;
  root.add(strip);
  let previous;
  return {update(){
    const step=(parts.cross.children[0].rotation.y+Math.PI/4)/(Math.PI/2);
    if(step===previous)return;
    previous=step;
    g.fillStyle="#231e1b";g.fillRect(0,0,1000,160);
    for(let i=Math.floor(step)-3;i<=Math.ceil(step)+3;i++){
      const x=500+200*(i-step);
      g.fillStyle="#f8e8c5";
      for(let j=-2;j<=2;j++)for(const y of [5,143])g.fillRect(x+j*40-10,y,20,12);
      if(i<0)continue;
      g.fillRect(x-94,21,188,118);
      g.fillStyle="#146862";g.fillRect(x-94,120,188,10);
      g.fillStyle="#c64421";
      g.beginPath();g.arc(x-42+28*(i%4),99-55*Math.sin(i*Math.PI/3)**2,20,0,TAU);g.fill();
      g.fillStyle="#231e1b";g.font="bold 36px monospace";g.fillText(String(i+1),x-84,64);
    }
    g.fillStyle="#17171799";g.fillRect(0,0,400,160);g.fillRect(600,0,400,160);
    g.lineWidth=9;g.strokeStyle="#ffc64d";g.strokeRect(400,5,200,150);
    map.needsUpdate=true;
  }};
}

function scale(root,x,y,z,height,steps){
  root.add(box(.34,height+.38,.17,iron,x,y+height/2,z));
  root.add(...series(steps+1,i=>box(i%2?.25:.48,.045,.09,brass,x,y+height*i/steps,z+.1)));
  const mark=box(.72,.12,.16,orange,x,y,z+.22);
  root.add(mark);
  return h=>mark.position.y=y+h;
}

export function outputs(id,root,parts){
  if(id==="geneva")return film(root,parts);
  if(id==="lever"){
    const up=scale(root,-5.2,4.5,1.35,leverAt(4).rise,4);
    const down=scale(root,9.42,4.5-leverAt(4).drop,.2,leverAt(4).drop,12);
    return {update(n){const p=leverAt(n);up(p.rise);down(leverAt(4).drop-p.drop);}};
  }
  if(id==="pulley"){
    const up=scale(root,2.15,1.79,1.2,2,8);
    root.add(box(2.72,.28,2.58,wood,0,.94,0));
    return {update(){up(parts.load.children[0].position.y-1.79);}};
  }
  if(id==="wedge"){
    const up=scale(root,5.86,2.3+1.425*Math.sqrt(15)/4-1,1.98,2,4);
    const guide=box(1,.055,.07,orange,0,0,2.15);
    root.add(guide);
    return {update(n){
      const x=(2*n-4)*Math.sqrt(15)/4-1.425/4;
      up(n/2);
      guide.scale.x=5.86-x;
      guide.position.set((5.86+x)/2,1.3+1.425*Math.sqrt(15)/4+n/2,2.15);
    }};
  }
  if(id==="first-gears"){
    // A take-up reel on the small gear. Each turn lays one coloured winding.
    const shaft=parts.output.children[0];
    const reel=group(cylinder(.68,1.6,wood,0,2.35),cylinder(.92,.14,brass,0,3.15),
      box(.8,.1,.19,orange,.4,3.28));
    reel.position.x=shaft.position.x;
    const coils=series(6,i=>cylinder(.76,.18,teal,reel.position.x,1.79+i*.21));
    const thread=box(5,.08,.08,teal,reel.position.x-2.5,1.79,.74);
    root.add(reel,thread,...coils);
    return {update(){
      reel.rotation.y=shaft.rotation.y;
      const turns=Math.abs(shaft.rotation.y)/TAU;
      coils.forEach((m,i)=>m.visible=i<turns);
      thread.position.y=1.79+Math.min(5,turns)*.21;
    }};
  }
  if(id==="music-box"){
    const keys=series(5,i=>box(1.08,.14,.6,teal,(i-2)*1.35,3.76,4.15));
    root.add(...keys);
    return {update(n){
      keys.forEach((m,i)=>{
        m.visible=score[Math.round(n)-1]===i;
        m.position.y=3.76+.19*Math.abs(Math.cos(n*TAU*3));
      });
    }};
  }
  if(id==="south-pointing"){
    // Fixed reference on the ground, independent of the chassis.
    for(let i=-1;i<=1;i++){
      const mark=box(.45,.12,i?2.1:4.6,i?orange:brass,i*.67,.1,i?10:8.5);
      mark.rotation.y=-i*.75;
      root.add(mark);
    }
  }
  if(id==="verge-clock"){
    root.add(...series(12,i=>{
      const a=i*TAU/12;
      const tick=box(.18,.11,i%3?.46:.85,i%3?brass:teal,4.8+5.1*Math.sin(a),.86,-5.1*Math.cos(a));
      tick.rotation.y=-a;
      return tick;
    }));
  }
}

// A magnified readout next to the numeric result keeps small mechanisms legible
// on a phone. Read the same register / shaft as the model, including on rewind.
export function readout(id,parts,s,en){
  const canvas=document.createElement("canvas");
  canvas.width=320;canvas.height=88;
  const g=canvas.getContext("2d");
  const ink="#ffedc7", cyan="#79e4dc", gold="#ffbf68";
  function label(str,x,y,size=36,color=ink){
    g.font="bold "+size+"px monospace";g.fillStyle=color;g.fillText(str,x,y);
  }
  function line(x,y,u,v,color=cyan,width=5){
    g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
  }
  function circle(x,y,r,color){
    g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=color;g.fill();
  }
  function dial(x,turns,count){
    circle(x,44,40,ink);circle(x,44,36,"#284745");
    for(let i=0;i<count;i++)circle(x+31*Math.sin(TAU*i/count),44-31*Math.cos(TAU*i/count),count>12?1.8:3,ink);
    line(x,44,x+31*Math.sin(TAU*turns),44-31*Math.cos(TAU*turns),gold,6);
    circle(x,44,5,ink);
  }
  let render;
  if(id==="differential-analyzer"){
    render=n=>{
      for(let x=10;x<=310;x+=75)line(x,7,x,80,"#516463",2);
      line(10,80,310,80,ink,2);
      const y=x=>80-72*decayAt(x/10).y;
      for(let i=0;i<n;i++)line(10+7.5*i,y(i),10+7.5*Math.min(i+1,n),y(Math.min(i+1,n)));
      circle(10+n*7.5,y(n),7,gold);
    };
  }else if(id==="hero-cart"){
    render=()=>{
      const x=36-parts.driver.children[0].rotation.x*160/Math.PI;
      line(12,70,308,70,ink);
      for(let i=0;i<4;i++)line(36+i*80,71,36+i*80,82,gold);
      g.fillStyle=cyan;g.fillRect(x-27,22,54,26);
      for(const dx of [-17,17])circle(x+dx,56,11,gold);
    };
  }else if(id==="orrery"){
    render=n=>{
      circle(50,44,17,gold);
      const a=n*TAU/24,x=50+31*Math.cos(a),y=44+31*Math.sin(a);
      circle(x,y,8,cyan);circle(x+12*Math.cos(a*12),y+12*Math.sin(a*12),4,ink);
      label((n/2).toLocaleString(en?"en":"tr",{maximumFractionDigits:1})+(en?" months":" ay"),98,56,30);
    };
  }else if(id==="antikythera"){
    render=()=>{
      circle(38,44,28,gold);circle(196,44,28,ink);
      if(s.solar)circle(42,44,24,"#162e31");
      if(s.lunar)circle(202,44,24,"#a55736");
      label(en?"Sun":"Güneş",73,53,26);label(en?"Moon":"Ay",232,53,26);
    };
  }else if(id==="astrarium"){
    render=n=>{dial(44,-2*n/3,12);dial(276,-n/2,12);label("4 : 3",102,56);};
  }else if(id==="spring-clock"){
    render=n=>{
      dial(44,n/24,24);
      g.fillStyle=cyan;g.fillRect(102,65,200*(1-n/24),10);
      label((en?"Spring ":"Yay ")+Math.round(100*(1-n/24))+"%",101,48,30);
    };
  }else if(id==="verge-clock"||id==="pendulum-clock"){
    const pend=id==="pendulum-clock";
    render=n=>{
      const turns=pend?-parts.wheel.children[0].rotation.z/TAU:n/12;
      dial(48,turns,pend?30:12);
      if(pend)label(Math.round(30*turns)+" / 30",114,59);
      else dial(264,n,12);
      if(!pend)label("1:12",112,57);
    };
  }else if(id==="analytical-engine"){
    render=()=>{
      for(const [i,v] of [s.a,s.mill,s.b].entries()){
        const x=53+107*i;
        label(["A","+", "B"][i],x-11,34,32,[3,2,1][i]===s.op?gold:cyan);
        label(v,x-String(v).length*10,76);
      }
    };
  }else if(id==="difference-engine"){
    render=()=>{
      // Print consecutive rows of the square table.
      for(let i=0;i<3;i++){
        const x=s.position-2+i;
        if(x<0)continue;
        label(x+"²",10+i*107,34,31,cyan);
        label(x*x,10+i*107,75,36,i===2?gold:ink);
      }
    };
  }else if(["pascaline","schickard","leibniz","arithmometer","odhner","curta"].includes(id)){
    const multiply=id!=="pascaline"&&id!=="schickard";
    render=()=>{
      const value=s.total??s.sum??s.value;
      const digits=String(value).padStart(multiply?3:6,"0");
      if(multiply)label(s.k+"×"+(s.position<=3?s.position:3+10*(s.position-4)),10,55,30,cyan);
      for(let i=0;i<digits.length;i++){
        const x=264-(digits.length-1-i)*51;
        const active=i===digits.length-1-(s.shift||0);
        g.fillStyle=active?gold:ink;g.fillRect(x,11,45,66);
        label(digits[i],x+7,62,50,"#193333");
      }
    };
  }
  if(!render)return;
  canvas.className="live-reading";
  canvas.setAttribute("aria-hidden","true");
  document.querySelector(".study").append(canvas);
  let last;
  return {show(on){canvas.hidden=!on;},update(n){
    if(n===last)return;
    last=n;
    g.fillStyle="#162e31";g.fillRect(0,0,320,88);
    render(n);
  }};
}
