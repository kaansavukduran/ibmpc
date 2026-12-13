import { LatheGeometry, TubeGeometry, Vector2, Vector3, CatmullRomCurve3 } from "three";
import { TAU, solid, group, box, cylinder, wood, iron, brass, bronze, workbench } from "./mechanics.js";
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
  add("base",T("Kaide","Base"),T("Geniş taban, direği dik tutar ve kol hareket ederken düzeneğin devrilmesini önler.","The broad base keeps the post upright so the moving arm does not tip the model over."),
    0.55,wood,[0,0,0],4,["support"],
    [T("18 × 7 cm taban kes.","Cut an 18 × 7 cm base."),T("Soldan 6 cm ölç.","Measure 6 cm from the left."),T("Direk yerini işaretle.","Mark the post seat.")],
    T("Taban sallanmamalı.","The base should sit flat."),
    ()=>group(box(18,0.8,7,wood,2,0.4),box(2,0.2,1.6,bronze,-1,0.9,-1.25)));
  add("support",T("Dayanak","Fulcrum"),T("Direğin üstündeki mil, kirişin döndüğü noktadır. Dayanak, kirişin yükünü tabana aktarır.","The beam turns on the pin at the top of this post. The post carries the load down to the base."),
    0.16,iron,[0,2,-3],3,["base","beam"],
    [T("4 cm direk kes.","Cut a 4 cm post."),T("Üst uca mil deliği aç.","Pierce a pivot hole near the top."),T("Direği tabana dik yapıştır.","Glue the post upright to the bed.")],
    T("Mil yatay durur.","The pivot should be horizontal."),
    ()=>{
      const pin=cylinder(0.45,0.35,brass,-1,4.5,-0.575);
      pin.rotation.x=Math.PI/2;
      return group(box(1.4,4,1,iron,-1,3,-1.25),pin);
    });
  add("beam",T("Kiriş","Beam"),bucket?T("Kiriş, kovayla karşı ağırlığı birbirine bağlayan uzun çubuktur. Kova inerken çubuk milin üzerinde döner ve ağırlığı kaldırır.","The beam joins the bucket to the counterweight. As the bucket descends, the beam pivots and lifts the weight."):T("Kiriş, bir uca uyguladığın kuvveti öteki uca taşır. Uzun kol daha fazla yol alır.","The beam transmits your push to the other end. The longer arm travels farther."),
    0.11,bronze,[0,5,0],2,["support","effort","load"],
    [T("Kiriş uzunluğu ","Beam length ")+(arm+4)+" cm.",T("Soldan 3,5 cm ileride mil deliği aç.","Pierce a pivot hole 3.5 cm from the left."),T("Kirişi dayanağa perçinle.","Pin the beam to the post.")],
    T("Kısa kolun etkin uzunluğu 3 cm.","The short arm has 3 cm effective length."),
    ()=>group(...[-3,arm].map(x=>{ const pad=cylinder(0.29,0.14,iron,x,0,0.51); pad.rotation.x=Math.PI/2; return pad; }),box(arm+4,0.76,0.8,wood,(arm-3)/2),...Array.from({length:arm+4},(_,i)=>box(0.06,0.45,0.04,brass,i-3,0,0.42))));
  function hook(x) {
    const pin=cylinder(0.18,0.46,brass,x,0,0.81);
    pin.rotation.x=Math.PI/2;
    return pin;
  }
  function cup(){
    // A hollow vessel and curved bail share the pin on the long arm.
    const section=[[0,0],[.5,0],[.69,.84],[.73,.87],[.73,.93],[.62,.93],[.44,.09],[0,.09]];
    const vessel=solid(new LatheGeometry(section.map(([r,h])=>new Vector2(r,h)),48),brass,arm,-1.8,1.48);
    // The ends sit on the Z axis of the tipping joint. The hook stays put
    // while the pail pours to the left.
    const arc=[[0,-1,.78],[0,-.42,.68],[0,.07,.96],[0,-.1,1.8],[0,-.5,2.26],[0,-1,2.18]];
    const bail=new CatmullRomCurve3(arc.map(([x,y,z])=>new Vector3(arm+x,y,z)));
    const hanger=group(solid(new TubeGeometry(bail,32,.065,10,false),iron,-arm,0,0));
    hanger.position.x=arm;
    hanger.name="hanger";
    const pail=group(vessel);
    pail.name="pail";
    pail.position.set(0,-1,1.48);
    vessel.position.set(0,-.8,0);
    hanger.add(pail);
    return group(hook(arm),hanger);
  }
  add("effort",bucket?T("Kova ve askısı","Bucket and hanger"):T("Kuvvet noktası","Effort point"),
    bucket?T("Kova suyu toplar ve taşır. Askı, kovanın ağırlığını kirişin uzun ucuna aktarır.","The bucket collects and carries water. Its hanger transfers the weight to the long end of the beam."):T("Tutamak, elinin kuvvetini uzun kola aktarır. Aşağı bastığında yük yükselir.","The grip transfers your push to the long arm. Press down to raise the load."),
    0.05,brass,bucket?[3,0,4]:[3,7,0],0,["beam"],
    bucket?[T("Boş kâğıt kabın iki yanına ince bir kâğıt şerit bantla.","Tape a narrow paper strip to both sides of an empty paper cup."),T("Askının ortasını uzun uçtaki işarete getir.","Line up the centre of the hanger with the mark on the long arm."),T("Askıyı kirişe tuttur.","Fix the hanger to the beam.")]:[T("Küçük bir tutamak kes.","Cut a small grip."),T("Kirişte uzun ucun yerini bul.","Locate the long end of the beam."),T("Tutamak merkezini uç çizgisine sabitle.","Attach the grip at the end mark.")],
    T("Dayanaktan uzaklık ","Distance from pivot ")+arm+" cm.",
    ()=>bucket?cup():group(box(1.25,0.45,0.86,brass,arm,0.605)));
  add("load",bucket?T("Karşı ağırlık","Counterweight"):T("Yük","Load"),
    bucket?T("Kısa uca asılan bu ağırlık aşağı inerken uzun ucu yukarı iter. Böylece dolu kovayı kaldırmak için daha az kuvvet harcarsın.","As this weight on the short arm falls, the long arm rises. You need less effort to lift the full bucket."):T("Kısa uç daha az yol alırken daha büyük kuvvet uygular.","The short end travels less and delivers more force."),
    0.12,iron,[-3,0,4],0,["beam"],
    [T("Küçük bir karton kutu katla.","Fold a small card box."),T("Kısa ucu işaretle.","Mark the short end."),T("Kutuyu kısa kolun altına sabitle.","Fix the box below the short end.")],
    T("Kutu tabana değmemeli.","The box must clear the bed."),
    ()=>group(hook(-3),box(1.3,1.28,0.8,iron,-3,-0.4,1.25)));
  parts.at(-1).without=bucket?T("Karşı ağırlık olmadan dolu kovayı kaldırmak için daha çok kuvvet gerekir.","Without the counterweight, lifting a full bucket takes more effort."):T("Yük olmayınca uzun kola bastırmak kolaylaşır.","Without the load, the long arm is easier to press down.");
  function pose(step) {
    for (const id of ["beam","effort","load"]) {
      joints[id].position.set(-1,4.5,0);
      joints[id].rotation.z=leverAt(step,bucket).angle;
    }
  }
  return { title,parts,pose,outFirst:{support:["beam"],beam:["effort","load"]},
    note:bucket?T("Sanal suyla çalışan maket. Karton modeli kuru tut. 2 kat kazanç kovadan karşı ağırlığa doğrudur. Kova kaldırılırken kuvvet oranı tersine döner.",
      "Simulated water. Keep the cardboard model dry. The 2× advantage acts from bucket to counterweight. Raising the bucket reverses the ratio."):
      T("Kiriş ağırlığı ve sürtünme hesaba katılmıyor. Ölçüler ders maketine ait.","Neglects beam weight and friction. Dimensions refer to the teaching model."),
    motions:[{name:T("Kaldır","Lift"),duration:6,apply(t){pose(2-2*Math.cos(t*TAU));}}] };
}
