import * as THREE from "three";
import { TAU, group, solid, box, cylinder, wood, bronze, brass, iron, workbench } from "./mechanics.js";

// Flights of a one-start screw. The local +X axis rises one unit per four.
const pitch = 2.4, tilt = Math.asin(0.25);
export function liftAt(turns) {
  return { travel:turns*pitch, rise:turns*pitch*Math.sin(tilt) };
}
function flight() {
  const positions=[], indices=[];
  const steps=4*64;
  for (let i=0;i<=steps;i++) {
    const t=i/64, x=(t-2)*pitch;
    for(const [r,d] of [[0.46,-0.06],[1.55,-0.06],[1.55,0.06],[0.46,0.06]])
      positions.push(x+d,r*Math.cos(t*TAU),r*Math.sin(t*TAU));
    const start=i*4;
    if(i===0) indices.push(0,2,1,0,3,2);
    else for(let j=0;j<4;j++){
      const a=start+j,b=start+(j+1)%4;
      indices.push(a-4,b-4,b,a-4,b,a);
    }
    if(i===steps) indices.push(start,start+1,start+2,start,start+2,start+3);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const m=solid(geometry,brass,0,0,0);
  m.material.side=THREE.DoubleSide;
  return m;
}
function shaft(x,r,w,color) {
  const m=cylinder(r,w,color,x);
  m.rotation.z=Math.PI/2;
  return m;
}
function tilted(...children) {
  const g=group(...children);
  g.rotation.z=tilt;
  g.position.y=4.5;
  return g;
}
export function content(lang) {
  const T=(tr,en)=>lang==="en"?en:tr;
  const title=T("Arşimet vidası","Archimedes’ screw");
  const {parts,joints,add}=workbench(lang,title,T("Kâğıt tüp, karton, mavi ip ve tutkal","Paper tube, card, blue thread and glue"));
  add("base",T("Alt tabla","Bed"),T("Alt ve üst yataklar arasındaki mesafeyi korur.","Keeps the lower and upper supports spaced apart."),
    0.6,wood,[0,0,0],4,["low","high"],
    [T("18 × 7 cm taban kes.","Cut an 18 × 7 cm base."),T("Ortadan bir çizgi geçir.","Draw the centreline."),T("İki direğin yerini işaretle.","Mark both support positions.")],
    T("Direkler arası yaklaşık 10,65 cm.","The posts should be about 10.65 cm apart."),
    ()=>group(box(18,0.7,7,wood,0,0.35)));
  for(const sign of [-1,1]){
    const bottom=sign<0, x=5.5*sign, y=4.5+x*Math.sin(tilt), px=x*Math.cos(tilt);
    const height=y-0.7-0.5/Math.cos(tilt);
    add(bottom?"low":"high",bottom?T("Emiş ucu","Intake"):T("Çıkış ucu","Discharge"),
      bottom?T("Suyun giriş yaptığı alçak ucu taşır.","Supports the lower end where water enters."):T("Suyun kanala döküleceği yüksek ucu taşır.","Supports the higher end where water leaves."),
      0.14,iron,[0,1,sign*3],3,["base","screw"],
      [T("Direk yüksekliği ","Post height ")+height.toFixed(2)+" cm.",T("Üstüne dar bir yatak aç.","Cut a narrow bearing seat."),T("İşaretli yere sabitle.","Fix it to the marked position.")],
      T("Mil merkezi tabla altından ","Shaft centre above bed bottom ")+y.toFixed(3)+" cm.",
      ()=>group(box(0.56,height-0.18,1.5,iron,px,0.7+(height-0.18)/2),cylinder(0.16,0.18,bronze,px,0.61+height)));
  }
  add("screw",T("Sarmal kanat","Helical flight"),T("Sarmalın ardışık kıvrımları arasındaki su her turda bir adım ilerler.","Water between successive flights advances by one pitch per turn."),
    0.24,brass,[0,6,0],1,["low","high","crank"],
    [T("12 cm uzunluğunda tüp al.","Use a 12 cm tube."),T("Ortasına 2,4 cm aralıkla dört tur sarmal sar.","Wrap four flights at 2.4 cm pitch around the centre."),T("Tüpü iki yatağa oturt.","Rest the tube on the two seats.")],
    T("Uçlarda sarmalsız mil kalmalı.","Leave both bearing ends clear of the flight."),
    ()=>tilted(group(shaft(0,0.5,12,wood),flight())));
  add("crank",T("Döndürme kolu","Crank"),T("Girişten çıkışa ilerleme yönünü dönüş yönü belirler.","The direction of rotation determines the direction of transport."),
    0.08,bronze,[4,1,0],0,["screw"],
    [T("2 cm kol kes.","Cut a 2 cm arm."),T("Bir ucuna tutamak koy.","Add a grip at one end."),T("Diğer ucu üst mile tak.","Attach the other end to the upper shaft.")],
    T("Kolu çevirince sarmal da dönmeli.","The flight should turn with the handle."),
    ()=>{
      const grip=shaft(6.86,0.26,1,wood); grip.position.y=1.5;
      return tilted(group(shaft(6.18,0.52,0.36,bronze),box(0.34,1.8,0.45,bronze,6.18,0.75),grip));
    });
  parts.at(-1).without=T("Kolu takıp tekrar çevir.","Refit the crank and turn again.");
  function pose(n) {
    for(const id of ["screw","crank"]) joints[id].children[0].rotation.x=-TAU*n;
  }
  return {title,parts,pose,outFirst:{low:["screw"],high:["screw","crank"],screw:["crank"]},
    note:T("Açık kesitte dış kılıf yok. Kapalı kanaldaki bir su cebinin ideal hareketi hesaplanır. Sızıntı ve debi modellenmez.",
      "The outer tube is removed for viewing. The calculation tracks an ideal pocket in a closed channel. Leakage and flow rate are omitted."),
    motions:[{name:T("Çevir","Turn"),duration:8,apply(t){pose(4*t);}}]};
}
