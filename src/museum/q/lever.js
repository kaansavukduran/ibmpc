import { TAU, group, box, cylinder, wood, iron, brass, bronze, workbench } from "./mechanics.js";
import { simpleMA } from "../pre/engine/simple.ts";

export function leverAt(step,bucket=false) {
  const load=3,effort=bucket?6:9,angle=-step*TAU/120;
  return { angle, rise:-load*Math.sin(angle), drop:-effort*Math.sin(angle), ratio:simpleMA("lever",{load,effort}) };
}
export function content(lang,bucket=false) {
  const T=(tr,en)=>lang==="en"?en:tr;
  const title=bucket?T("Şaduf","Shaduf"):T("Kaldıraç","Lever");
  const arm=bucket?6:9;
  const {parts,joints,add}=workbench(lang,title,T("Karton, kâğıt perçin, tahta çubuk ve tutkal","Card, split pins, dowel and glue"));
  add("base",T("Kaide","Base"),T("Kaldıracın dönme eksenini yerinde tutar.","Holds the pivot in place."),
    0.55,wood,[0,0,0],4,["support"],
    [T("18 × 7 cm taban kes.","Cut an 18 × 7 cm base."),T("Soldan 6 cm ölç.","Measure 6 cm from the left."),T("Direk yerini işaretle.","Mark the post seat.")],
    T("Taban sallanmamalı.","The base should sit flat."),
    ()=>group(box(18,0.8,7,wood,2,0.4),box(2,0.2,1.6,bronze,-1,0.9,-1.25)));
  add("support",T("Dayanak","Fulcrum"),T("Kuvvet kolu ve yük kolu bu eksenden ölçülür.","Both distances are measured from this pivot."),
    0.16,iron,[0,2,-3],3,["base","beam"],
    [T("4 cm direk kes.","Cut a 4 cm post."),T("Üst uca mil deliği aç.","Pierce a pivot hole near the top."),T("Direği tabana dik yapıştır.","Glue the post upright to the bed.")],
    T("Mil yatay durur.","The pivot should be horizontal."),
    ()=>{
      const pin=cylinder(0.45,0.35,brass,-1,4.5,-0.575);
      pin.rotation.x=Math.PI/2;
      return group(box(1.4,4,1,iron,-1,3,-1.25),pin);
    });
  add("beam",T("Kiriş","Beam"),T("İki uç aynı açıyla döner. Uzun kol daha fazla yol alır.","Both ends rotate through the same angle. The longer arm travels farther."),
    0.11,bronze,[0,5,0],2,["support","effort","load"],
    [T("Kiriş uzunluğu ","Beam length ")+(arm+4)+" cm.",T("Soldan 3,5 cm ileride mil deliği aç.","Pierce a pivot hole 3.5 cm from the left."),T("Kirişi dayanağa perçinle.","Pin the beam to the post.")],
    T("Kısa kolun etkin uzunluğu 3 cm.","The short arm has 3 cm effective length."),
    ()=>group(...[-3,arm].map(x=>{ const pad=cylinder(0.29,0.14,iron,x,0,0.51); pad.rotation.x=Math.PI/2; return pad; }),box(arm+4,0.76,0.8,wood,(arm-3)/2),...Array.from({length:arm+4},(_,i)=>box(0.06,0.45,0.04,brass,i-3,0,0.42))));
  function hook(x) {
    const pin=cylinder(0.18,0.46,brass,x,0,0.81);
    pin.rotation.x=Math.PI/2;
    return pin;
  }
  add("effort",bucket?T("Kova bağlantısı","Bucket attachment"):T("Kuvvet noktası","Effort point"),
    bucket?T("Uzun uçtaki boş kovayı aşağı indir.","Lower the empty bucket at the long end."):T("Bu noktaya aşağı yönde kuvvet uygula.","Apply a downward force here."),
    0.05,brass,bucket?[3,0,4]:[3,7,0],0,["beam"],
    [T("Küçük bir tutamak kes.","Cut a small grip."),T("Kirişte uzun ucun yerini bul.","Locate the long end of the beam."),T("Tutamak merkezini uç çizgisine sabitle.","Attach the grip at the end mark.")],
    T("Dayanaktan uzaklık ","Distance from pivot ")+arm+" cm.",
    ()=>group(...(bucket?[hook(arm),box(0.25,0.9,0.56,iron,arm,-0.42,1.29),cylinder(0.7,0.91,brass,arm,-1.325,1.5)]:[box(1.25,0.45,0.86,brass,arm,0.605)])));
  add("load",bucket?T("Karşı ağırlık","Counterweight"):T("Yük","Load"),
    bucket?T("Kısa koldaki ağırlık, dolu kovayı yukarı çekerken yardım eder.","The short-arm weight helps lift the full bucket."):T("Kısa uç daha az yol alırken daha büyük kuvvet uygular.","The short end travels less and delivers more force."),
    0.12,iron,[-3,0,4],0,["beam"],
    [T("Küçük bir karton kutu katla.","Fold a small card box."),T("Kısa ucu işaretle.","Mark the short end."),T("Kutuyu kısa kolun altına sabitle.","Fix the box below the short end.")],
    T("Kutu tabana değmemeli.","The box must clear the bed."),
    ()=>group(hook(-3),box(1.3,1.28,0.8,iron,-3,-0.4,1.25)));
  parts.at(-1).without=T("Dengeyi incelemek için yükü tak.","Refit the load to examine balance.");
  function pose(step) {
    for (const id of ["beam","effort","load"]) {
      joints[id].position.set(-1,4.5,0);
      joints[id].rotation.z=leverAt(step,bucket).angle;
    }
  }
  return { title,parts,pose,outFirst:{support:["beam"],beam:["effort","load"]},
    note:bucket?T("Kova boşken indirme deneyi. Kova kirişe sabit. 2 kat kazanç kovadan karşı ağırlığa doğrudur. Kova kaldırılırken kuvvet oranı tersine döner.",
      "Lowering an empty, rigidly mounted bucket. The 2× advantage acts from bucket to counterweight. Raising the bucket reverses the ratio."):
      T("Kiriş ağırlığı ve sürtünme hesaba katılmıyor. Ölçüler ders maketine ait.","Neglects beam weight and friction. Dimensions refer to the teaching model."),
    motions:[{name:T("Kaldır","Lift"),duration:6,apply(t){pose(2-2*Math.cos(t*TAU));}}] };
}
