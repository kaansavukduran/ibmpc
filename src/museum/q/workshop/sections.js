import { cableMap, piMap } from "./ibm.js";
// Enlarged schematic views. Each value is a physical quantity or a discrete
// phase, independent of the camera and the 3D part's insertion distance.
const teal="#309a94", brass="#cd903e", blue="#618dcc", coral="#d47155";
const path=(d,color="currentColor",w=2)=>`<path d="${d}" stroke="${color}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const circle=(x,y,r,color)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
const text=(x,y,s,size=14)=>`<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" fill="currentColor">${s}</text>`;
const turn=(x,y,angle,body)=>`<g transform="rotate(${angle} ${x} ${y})">${body}</g>`;
function arm(n,T,bucket){
  const ratio=bucket?2:3;
  const y=n/ratio, scale=2.1;
  const angle=Math.asin(y/30)*180/Math.PI;
  const draw=path("M16 129H315M69 129L95 66L121 129",teal,6)+
    turn(95,66,angle,path(`M22 66h${(ratio+1)*63+20}`,brass,12)+
      circle(32,66,5,coral)+circle(95+63*ratio,66,5,blue)+
      text(62,49,"30 mm")+text(95+31.5*ratio,49,ratio*30+" mm"))+
    circle(95,66,8,"currentColor")+circle(95,66,4,brass)+
    text(95,17,T("Perçin","Pivot"))+text(32,97-scale*y,"↑")+
    text(95+63*ratio,87+scale*n,"↓");
  return [draw,T("Uzun kol","Long arm")+" ↓ "+n+" mm · "+T("Kısa kol","Short arm")+" ↑ "+Number(y.toFixed(2))+" mm"];
}
function ramp(n,T){
  const dx=Math.sqrt(15)*5*n;
  return [path("M29 117H261.38V57Z",brass,4)+
    turn(29,117,-Math.asin(.25)*180/Math.PI,
      Array.from({length:13},(_,i)=>path(`M${29+20*i} 117v-6`)).join("")+
      `<rect x="${29+20*n}" y="91" width="40" height="24" fill="${teal}"/>`+
      path(`M${29+20*n} 115v-30`,coral,3))+
    path(`M${29+dx} ${117-5*n}V117`,coral,3)+
    text(285,92,"3 cm")+text(146,49,T("Rampa · 12 cm","Slope · 12 cm")),
    T("Yol","Travel")+" "+n+" cm · "+T("Yükselme","Rise")+" "+n/4+" cm"];
}
function winding(n,T,winch){
  const r=winch?10:5;
  const length=2*Math.PI*r*n/360;
  const cord=winch
   ? path("M154 73V138",coral,3)+`<circle cx="114" cy="73" r="40" fill="none" stroke="${coral}" stroke-width="4" stroke-dasharray="${n*40*Math.PI/180} 300" transform="rotate(${-n} 114 73)"/>`
   : path("M15 113H114a40 40 0 1 0 -3 -0.1L207 113",coral,3)+path("M161 129h37m-6 -5l6 5 -6 5",teal,3);
  const shaft=circle(114,73,38,brass)+cord+turn(114,73,winch?-n:n,path("M114 73h37",teal,6)+circle(151,73,6,"currentColor"));
  return [shaft+text(114,19,"Ø "+2*r+" mm")+
    (winch?text(236,67,T("Bantlı uç ●","Taped end ●"))+text(236,90,T("İpi sar ↶","Wind ↶")):
      path("M236 81V34H290V81",teal,7)+path("M263 44v64",brass,28)+text(263,19,T("Üst yatak","Top bearing"))+text(263,132,"Ø11 / Ø10")),
    n+"° · "+T("İp","Cord")+" "+length.toFixed(1)+" mm"];
}
function axle(n,T){
  return [path("M80 77V116H246V77",teal,6)+path("M80 77H246",brass,9)+
    [80,246].map(x=>path(`M${x-7} 65h14m-14 24h14`,blue,7)).join("")+
    [54,272].map(x=>path(`M${x} 35v84`,brass,9)+circle(x,77+36*Math.sin(n*Math.PI/180),4,coral)).join("")+
    text(163,28,T("Sabit yatak · Ø5","Fixed bearing · Ø5"))+path("M110 37L80 57",blue)+
    text(163,66,T("Mil · Ø4","Axle · Ø4"))+text(164,138,T("Yan boşluk · 1 mm","Side clearance · 1 mm")),
    n+"° · "+T("Çap farkı 1 mm","Diameter difference 1 mm")];
}
function reeve(n,T){
  // 1 cm = 8 drawing units. Four supporting runs shorten equally.
  const y=114-2*n, end=61+8*n;
  const cord=[teal,brass,blue,coral].map((col,i)=>{
    const x=44+46*i;
    return path(`M${x} ${i?38:8}V${y}`,col,4)+text(x+12,79,i+1);
  }).join("");
  return [path("M16 8H278",teal,4)+
    [67,113,159,205].map((x,i)=>circle(x,i%2?38:y,20,brass)+circle(x,i%2?38:y,5,"currentColor")).join("")+
    path(`M67 ${y}H159M113 38H205`,"currentColor",3)+cord+
    path(`M44 ${y}a23 23 0 0 0 46 0M90 38a23 23 0 0 1 46 0M136 ${y}a23 23 0 0 0 46 0M182 38a23 23 0 0 1 46 0V${end}m-5 -6l5 6 5 -6`,"currentColor",3)+
    text(273,50,T("Çek ↓","Pull ↓"))+text(273,84,n+" cm"),
    T("Tek ip · 4 kol","One cord · 4 runs")+" · ↑ "+n/4+" cm"];
}
function carry(n,T,curta){
  const dial=(x,k,name)=>circle(x,75,42,teal)+circle(x,75,37,"var(--scene-bg)")+
   turn(x,75,k*36,Array.from({length:10},(_,i)=>turn(x,75,i*36,path(`M${x} 39v6`,brass,3))).join("")+circle(x,47,3,coral))+
   text(x,85,k,28)+text(x,21,name);
  const stage=[T("09 · Birler 9","09 · Units at 9"),T("Birler 0 · Elde 1","Units at 0 · Carry 1"),"09 + 1 = 10"];
  return [dial(68,n===2?1:0,T("Onlar","Tens"))+dial(252,n?0:9,T("Birler","Units"))+
    turn(160,75,n===1?-18:0,path("M107 75H213",brass,6)+circle(160,75,6,coral))+
    text(160,49,n===1?"← 1":"·",18)+text(160,137,curta?T("Elde aktarımı · şema","Carry · schematic"):T("Elde kolu","Carry lever")),stage[n]];
}
export function addSection(id,c,T){
  const config={
    ibmpc:[3,1,cableMap],rpi4:[5,1,piMap],
    lever:[15,1,arm],shaduf:[10,1,n=>arm(n,T,true)],wedge:[10,1,ramp],
    "bow-drill":[360,5,winding],windlass:[360,5,n=>winding(n,T,true)],wheel:[360,5,axle],
    pulley:[8,1,reeve],pascaline:[2,1,carry],curta:[2,1,n=>carry(n,T,true)]
  }[id];
  if(!config)return;
  const [max,step,draw]=config;
  const name=id==="ibmpc"?T("Kablo yolu","Cable map"):id==="rpi4"?T("Bağlantılar","Connections"):max===2?T("Elde aktarımı","Carry"):max===360?T("Dönüş","Rotation"):T("Hareket","Travel");
  c.workshop.sectionName=name;
  c.workshop.section=`<svg viewBox="0 0 320 146" aria-hidden="true"></svg>
    <output for="sectionRange"></output><input id="sectionRange" type="range" aria-label="${name}" min="0" max="${max}" step="${step}" value="0">`;
  c.workshop.setupSection=panel=>{
    const slider=panel.querySelector("input");
    function update(){
      const [drawing,label]=draw(Number(slider.value),T);
      panel.querySelector("svg").innerHTML=drawing;
      panel.querySelector("output").textContent=label;
      slider.setAttribute("aria-valuetext",label);
    }
    slider.addEventListener("input",update);
    update();
  };
}
