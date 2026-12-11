import * as THREE from "three";
import { TAU, group, box, cylinder, gear, wood, bronze, brass, iron, workbench } from "./mechanics.js";

const pitchRadius=1.5, hoursPerTurn=12;
export function waterClockAt(hour) {
  const angle=TAU*hour/hoursPerTurn;
  return {angle,rise:angle*pitchRadius};
}
function front(r,h,c,x,y,z) {
  const m=cylinder(r,h,c,x,y,z);
  m.rotation.x=Math.PI/2;
  return m;
}
export function content(lang) {
  const T=(tr,en)=>lang==="en"?en:tr;
  const title=T("Ktesibios su saati","Ctesibius’ water clock");
  const {parts,joints,add}=workbench(lang,title,T("Karton, mavi kâğıt, perçin ve tutkal","Card, blue paper, split pin and glue"));
  add("base",T("Kadran desteği","Dial support"),T("Dişli merkezini sabit tutar. Üstteki çizgi başlangıçtır.","Holds the gear centre still. The top mark is the start."),
    0.69,wood,[0,0,0],4,["water","pinion"],
    [T("12 × 8 cm taban kes.","Cut a 12 × 8 cm base."),T("Kadrana eşit 12 işaret çiz.","Draw 12 equal marks on the dial."),T("Merkezi 12 cm yukarıya sabitle.","Fix its centre 12 cm above the table.")],
    T("Kadran dik olmalı.","The dial should stand upright."),
    ()=>group(box(12,0.8,8,wood,0,0.4),cylinder(1.14,0.2,iron,-1.18,0.9,1),box(1.5,11.2,1.2,wood,2,6.4,-1.5),
      front(3.45,0.5,iron,2,12,-0.75),front(0.43,0.5,bronze,2,12,-0.25),
      ...Array.from({length:12},(_,i)=>front(i===0?0.22:0.12,0.14,brass,2+3.05*Math.sin(TAU*i/12),12+3.05*Math.cos(TAU*i/12),-0.43))));
  add("water",T("Su sütunu","Water column"),T("Sabit debi ve sabit kesit, her saatte aynı yükselmeyi verir.","Constant inflow and a constant cross-section give equal rises in equal times."),
    0.2,0x3a899d,[0,0,4],3,["base","float"],
    [T("Mavi kâğıttan şerit kes.","Cut a blue paper strip."),T("Her 7,85 mm için bir işaret koy.","Mark divisions every 7.85 mm."),T("Kadranın soluna yerleştir.","Place it left of the dial.")],
    T("12 aralık yaklaşık 94,2 mm.","Twelve intervals should measure about 94.2 mm."),
    ()=>group(cylinder(1,1,0x3a899d,-1.18,0,1)));
  add("float",T("Şamandıra ve kremayer","Float and rack"),T("Şamandıra, düz dişli çubuğu yukarı iter.","The rising float pushes the straight toothed rack up."),
    0.08,bronze,[-5,0,0],1,["water","pinion"],
    [T("Yüzer parçayı bir karton diskle temsil et.","Represent the float with a card disc."),T("Çubuğa 9,42 mm aralıkla dişler çiz.","Mark teeth 9.42 mm apart on a strip."),T("Çubuğu diske dik bağla.","Attach the strip upright to the disc.")],
    T("10 diş geçişi bir tur yapar.","Ten tooth pitches give a full turn."),
    ()=>group(cylinder(1.1,0.4,bronze,-1.18,1.4,1),box(0.55,0.2,0.95,bronze,-0.4,1.5,0.52),box(0.45,11.2,0.38,brass,-0.27,7.2,0.22),
      ...Array.from({length:12},(_,i)=>box(0.26,0.24,0.34,bronze,0.085,12-i*TAU*pitchRadius/10,0.22))));
  add("pinion",T("On dişli pinyon","Ten-tooth pinion"),T("Çubuğun doğrusal hareketini saat yönünde dönüşe çevirir.","Converts upward rack motion to clockwise rotation."),
    0.13,brass,[0,0,5],1,["base","float","hand"],
    [T("Bölüm çapı 3 cm olan bir daire çiz.","Draw a pitch circle 3 cm across."),T("On eşit diş kes.","Cut ten equal teeth."),T("Kadranın merkezine perçinle.","Pin to the dial centre.")],
    T("Bir tam turun çevresi 3π cm.","One turn covers a pitch circumference of 3π cm."),
    ()=>{
      const wheel=gear(10,0.3,0,0.5);
      wheel.rotation.x=Math.PI/2;
      const g=group(wheel,front(0.34,0.36,bronze,0,0,0.5));
      g.position.set(2,12,0);
      return g;
    });
  add("hand",T("Saat ibresi","Hour hand"),T("Şamandıra yükselirken geçen süreyi kadranda gösterir.","Shows elapsed time as the float rises."),
    0.025,0xd05a41,[0,0,9],0,["pinion"],
    [T("3 cm ibre kes.","Cut a 3 cm hand."),T("Ucu boya.","Paint the tip."),T("Başlangıçta yukarı bakacak şekilde mile bağla.","Attach to the spindle pointing up at the start.")],
    T("6 saatte yarım tur olmalı.","Six hours should give half a turn."),
    ()=>{const g=group(box(0.24,3.15,0.16,0xd05a41,0,1.38,0.76),front(0.31,0.18,brass,0,0,0.77));g.position.set(2,12,0);return g;});
  parts.at(-1).without=T("Saati okumak için ibreyi tak.","Fit the hand to tell the time.");
  function pose(n) {
    const {rise,angle}=waterClockAt(n);
    joints.water.scale.y=0.2+rise;
    joints.water.position.y=1.1+rise/2;
    joints.float.position.y=rise;
    joints.pinion.rotation.z=joints.hand.rotation.z=-angle;
  }
  return {title,parts,pose,outFirst:{water:["float"],pinion:["hand"]},
    outDir(id){return id==="float"?{dir:new THREE.Vector3(-1,0,0),dist:6}:{dir:new THREE.Vector3(0,0,1),dist:5};},
    note:T("Düz akışlı öğretim kesiti. Sabit seviye vanası, sıcaklık farkları ve mevsimsel saatler modellenmedi. Dişler arasında gösterim boşluğu var.",
      "Constant-flow teaching cutaway. The regulator, temperature effects and seasonal hours are omitted. Teeth are shown with clearance."),
    motions:[{name:T("Doldur","Fill"),duration:12,apply(t){pose(12*t);}}]};
}
