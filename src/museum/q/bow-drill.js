import * as THREE from "three";
import { TAU, solid, group, box, cylinder, wood, bronze, brass, iron, workbench } from "./mechanics.js";

const radius=0.5;
export function spindleAt(n) {
  const distance=n<=4?n:8-n;
  return { distance,angle:distance/radius, travel:n, rotations:n/(radius*TAU) };
}
export function content(lang) {
  const T=(tr,en)=>lang==="en"?en:tr;
  const title=T("Yay matkabı","Bow drill");
  const {parts,joints,add}=workbench(lang,title,T("Mukavva, iplik, tutkal ve küt uçlu çubuk","Card, thread, glue and a blunt dowel"));
  add("base",T("Deney tablası","Practice board"),T("Dönmenin izini taşır.","Carries the mark left by the spindle."),
    0.5,wood,[0,0,0],4,["pad"],
    [T("16 × 9 cm tabla kes.","Cut a 16 × 9 cm bed."),T("Merkezde dönme noktasını belirle.","Mark the pivot at the centre."),T("İki katı yapıştır.","Glue two layers together.")],
    T("Kenarlar masaya basar.","All edges should rest on the table."),()=>group(box(16,0.7,9,wood,0,0.35)));
  add("pad",T("İz pedi","Marking pad"),T("Milin alt ucunu ortalar.","Centres the lower end of the spindle."),
    0.04,bronze,[0,2,0],3,["base","spindle"],
    [T("Bir kâğıt disk kes.","Cut a paper disc."),T("Ortaya nokta koy.","Mark the centre."),T("Tablaya yapıştır.","Glue to the bed.")],
    T("Dönüş noktası kaymamalı.","The centre should stay fixed."),()=>group(cylinder(1.6,0.25,bronze,0,0.825)));
  add("spindle",T("Mil","Spindle"),T("İpin doğrusal hareketini dönüşe çevirir.","Converts linear travel of the cord to rotation."),
    0.1,brass,[0,5,0],2,["pad","bow","cap"],
    [T("1 cm çaplı küt bir çubuk seç.","Choose a blunt dowel 1 cm across."),T("Üst uca bir işaret ekle.","Add a mark at the upper end."),T("Pede dik oturt.","Set upright on the pad.")],
    T("π cm ip hareketi bir tam tur verir.","A travel of π cm gives a full turn."),
    ()=>group(cylinder(0.5,6,wood,0,3.95),cylinder(0.82,0.32,brass,0,5.92),box(0.2,0.06,0.22,iron,0,6.11,0.66)));
  add("cap",T("Üst yatak","Top bearing"),T("Düşey mili dengeler. Çubuk bu yatak altında döner.","Keeps the spindle upright as it turns underneath."),
    0.08,iron,[0,8,0],0,["spindle"],
    [T("Üç küçük disk kes.","Cut three small discs."),T("Üst üste yapıştır.","Glue them in a stack."),T("Milin üstünde tut.","Hold above the spindle.")],
    T("Mil serbestçe döner.","The shaft turns freely."),()=>group(cylinder(1.2,0.78,iron,0,7.34)));
  add("bow",T("Yay ve ip","Bow and cord"),T("İpi ileri geri hareket ettirince mil iki yönde sırayla döner.","Moving the string back and forth alternates the spindle direction."),
    0.09,bronze,[0,0,6],0,["spindle"],
    [T("Karton bir yay çizip kes.","Cut a curved strip of card."),T("İki ucu iplikle bağla.","Join its ends with thread."),T("İpliği mile bir kez dola.","Loop the thread once around the spindle.")],
    T("İp yön değiştirdiğinde mil de ters döner.","The spindle reverses with the string."),
    ()=>{
      const curve=new THREE.QuadraticBezierCurve3(new THREE.Vector3(-5,0,0.57),new THREE.Vector3(0,0,6.3),new THREE.Vector3(5,0,0.57));
      return group(solid(new THREE.TubeGeometry(curve,32,0.2,8,false),bronze,0,0,0),box(10,0.12,0.12,brass,0,0,0.57));
    });
  parts.at(-1).without=T("Mili döndürmek için yayı tak.","Refit the bow to turn the spindle.");
  function pose(n) {
    const {distance,angle}=spindleAt(n);
    joints.spindle.rotation.y=angle;
    joints.bow.position.set(distance-2,3.8,0);
  }
  return {title,parts,pose,outFirst:{pad:["spindle","cap"],spindle:["cap"]},
    outDir(id){if (id==="bow") return {dir:new THREE.Vector3(0,0,1),dist:6};},
    note:T("Kaymasız temas modeli. İpin sarılı bölümü ve malzeme aşınması gösterilmez. Erken tarihler dolaylı bulgulara dayanır.",
      "No-slip model. The wound section of cord and surface wear are omitted. Early dates rely on indirect evidence."),
    motions:[{name:T("İleri geri","Stroke"),duration:5,apply(t){pose(8*t);}}]};
}
