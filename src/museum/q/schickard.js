import { TAU, group, cylinder, gear, box, iron, brass, bronze, wood, workbench } from "./mechanics.js";
import { digits } from "./difference-engine.js";

// One tooth on the units drum drives the tens wheel only across 9 → 0.
export function carryAt(n) {
  const sum=7+n, carry=Math.max(0,Math.min(1,sum-9));
  return {sum,units:sum%10,carry};
}
export function content(lang){
  const T=(tr,en)=>lang==="en"?en:tr;
  const title=T("Schickard hesap saati","Schickard’s calculating clock");
  const {parts,joints,add}=workbench(lang,title,T("Karton, tüp, perçin ve tutkal","Card, tubes, split pins and glue"));
  add("base",T("Sayaç tablası","Counter plate"),T("Solda onlar, sağda birler okunur.","Read tens on the left and units on the right."),
    .76,wood,[0,0,0],4,["units","tens","index"],
    [T("12 × 7 cm taban yap.","Make a 12 × 7 cm base."),T("Mil aralığını 4,4 cm işaretle.","Mark a 4.4 cm shaft spacing."),T("İki yatağı tak.","Fit both bearings.")],
    T("Mil merkezleri ön kenardan eşit uzaklıkta.","Both bearings are equally far from the front."),
    ()=>group(box(12,.8,7,wood,0,.4),...[-2.2,2.2].map(x=>cylinder(.6,.4,iron,x,1))));
  for(const sign of [-1,1]){
    const unit=sign>0;
    add(unit?"units":"tens",unit?T("Tek dişli birler tamburu","Single-tooth units drum"):T("Onlar tamburu","Tens drum"),
      unit?T("7’den başlar. 9’dan 0’a geçerken tek diş komşu çarkı iter.","Starts at 7. Its tooth pushes the neighbour across the 9 to 0 transition."):
      T("Birler tam turu bitirince bir basamak ilerler. Sayılar ters yönde yazılıdır.","Advances once per units rollover. Its numbers run in reverse order."),
      .24,unit?brass:bronze,[0,5+sign,0],1,["base",unit?"tens":"units"],
      [T("3,6 cm çaplı tüp sar.","Roll a 3.6 cm diameter tube."),unit?T("0–9 yaz ve altına bir tırnak tak.","Label 0–9 and add a single tab below."):T("Rakamları ters yaz ve altına on diş ekle.","Reverse the numbers and add ten teeth below."),
        T("Tamburu mile geçir.","Slide the drum onto its shaft.")],
      T("Önden 07 okunmalı.","The initial reading is 07."),()=>{
        const drum=cylinder(1.8,1.6,0xffffff,0,2.6);
        drum.material.map=digits(!unit)??null;drum.material.metalness=0;
        const drive=unit?group(cylinder(1.65,.32,brass,0,1.36),box(.9,.31,.22,brass,-2,1.36)):gear(10,.44,1.2,0,bronze);
        const g=group(cylinder(.4,2.6,iron,0,2.5),drum,drive);
        g.position.x=sign*2.2;return g;
      });
  }
  add("index",T("Okuma işaretleri","Reading marks"),T("Bu işaretler, dönen çarkların hangi rakamlarını okuyacağını gösterir.","These marks indicate which digits to read on the rotating wheels."),
    .09,iron,[0,0,4],0,["base"],
    [T("7 cm şerit kes.","Cut a 7 cm strip."),T("Merkez aralığı 4,4 cm olan iki çizgi çiz.","Mark two lines 4.4 cm apart."),T("Ön kenara sabitle.","Fix to the front edge.")],
    T("İki işaret de kendi milini gösterir.","Each mark points to its shaft."),
    ()=>group(box(7,.36,.48,iron,0,.98,2.96),...[-2.2,2.2].map(x=>box(.12,.67,.22,brass,x,1.495,2.96))));
  parts.find(p=>p.id==="tens").without=T("Onlar tamburunu tak.","Refit the tens drum.");
  function pose(n) {
    const {sum,carry}=carryAt(n);
    joints.units.rotation.y=-(sum+.5)*TAU/10;
    joints.tens.rotation.y=(carry+.5)*TAU/10;
    joints.tens.children[2].rotation.y=-.5*TAU/10;
  }
  return {title,parts,pose,note:T("7 + 8 için iki haneli bir öğretim kesiti. Elde bir adım boyunca aktarılır. Özgün altı hane ve çarpma çubukları gösterilmez.",
    "A two-digit teaching cutaway for 7 + 8. Carry takes one step. The original six places and multiplication rods are omitted."),
    motions:[{name:T("Topla","Add"),duration:8,apply(t){pose(8*t);}}]};
}
