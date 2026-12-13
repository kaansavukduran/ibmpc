// Two horizontal-axis exhibits use the same shaft and bearing stand.
import { TAU, group, box, cylinder, wood, brass, bronze, iron, workbench } from "./mechanics.js";
import { simpleMA } from "../pre/engine/simple.ts";

export function rotationAt(turns) {
  const wheel=4, axle=1;
  return {rim:turns*TAU*wheel, drum:turns*TAU*axle, ratio:simpleMA("wheel-axle",{wheel,axle})};
}
function hub(r,w,c,x) {
  const m=cylinder(r,w,c,x);
  m.rotation.z=Math.PI/2;
  return m;
}
export function content(lang,winch=false,buildDrum=null) {
  const T=(tr,en)=>lang==="en"?en:tr;
  const title=winch?T("Bocurgat","Windlass"):T("Tekerlek ve dingil","Wheel and axle");
  const {parts,joints,add}=workbench(lang,title,T("Mukavva, ahşap çubuk, ip ve tutkal","Card, dowel, thread and glue"));
  add("base",T("Sehpa","Stand"),T("Mili havada tutar. Tekerlek masaya sürtmeden döner.","Raises the shaft so the rotating parts clear the table."),
    0.65,wood,[0,0,0],4,["bearings"],
    [T("16 × 10 cm taban kes.","Cut a 16 × 10 cm base."),T("Merkezden iki yana 4 cm ölç.","Measure 4 cm each way from the centre."),T("Ayak yerlerini işaretle.","Mark the support positions.")],
    T("Ayak merkezleri arası 8 cm.","The posts should be 8 cm apart."),()=>group(box(16,0.8,10,wood,0,0.4)));
  add("bearings",T("Yatak çifti","Bearing pair"),T("Aynı yükseklikteki iki yatak mili yatay tutar.","Bearings at equal height keep the shaft level."),
    0.21,iron,[0,3,0],3,["base","shaft"],
    [T("İki adet 4,7 cm dikme yap.","Make two 4.7 cm posts."),T("Üst uçlara eşit yataklar koy.","Add matching bearing seats at the tops."),T("Ayakları işaretlere yapıştır.","Glue the posts at the marks.")],
    T("Yataklar aynı hizada durmalı.","The bearing seats should line up."),
    ()=>group(...[-4,4].flatMap(x=>[box(1,4.4,1.4,iron,x,3),cylinder(0.57,0.3,bronze,x,5.35)])));
  add("shaft",winch?T("Sarma tamburu","Winding drum"):T("Dingil","Axle"),
    winch?T("Bir tam turda yarıçapı 1 cm olan tambur yaklaşık 6,28 cm ip sarar.","A drum of radius 1 cm winds about 6.28 cm of line per turn."):
      T("İki tekeri aynı açıda döndürür.","Turns both wheels through the same angle."),
    0.16,bronze,[0,6,0],2,["bearings","driver","end"],
    [T("10 cm çubuk kes.","Cut a 10 cm dowel."),T("Ortasına 2 cm çapında bir tüp sar.","Wrap a 2 cm diameter tube around the middle."),T("Çubuğu yataklara oturt.","Rest the dowel in the bearings.")],
    T("Çubuğun iki ucu eşit taşar.","Both ends should project equally."),
    buildDrum ?? (()=>group(hub(0.5,10,bronze,0),hub(1,5,wood,0),box(4.9,0.06,0.16,brass,0,1))));
  for (const side of [-1,1]) {
    const drive=side>0;
    const name = winch ? (drive?T("Çevirme kolu","Crank arm"):T("Tutucu disk","Retaining disc")) :
      (drive?T("Sağ teker","Right wheel"):T("Sol teker","Left wheel"));
    const r = winch && !drive ? 1.65 : 4;
    const crank=winch && drive;
    add(drive?"driver":"end",name,
      crank?T("Kol, elinin kuvvetiyle tamburu döndürür. Tutamak milin 4 cm uzağındadır.","The handle turns the drum when you move your hand. The grip is 4 cm from the shaft."):
        winch?T("Milin yataktan yana kaçmasını sınırlar.","Limits sideways shaft movement."):
          T("Kaymadan yuvarlanırken bir turda çevresi kadar ilerler.","One turn without slipping covers one circumference."),
      crank?0.09:0.14,drive?brass:bronze,[side*5,0,0],0,["shaft"],
      [crank?T("5 cm kol kes.","Cut a 5 cm arm."):T("Disk çapı ","Disc diameter ")+2*r+" cm.",
        crank?T("Milden 4 cm uzağa tutamak koy.","Place the handle 4 cm from the axis."):T("Merkezi ve kenarı işaretle.","Mark the centre and the rim."),
        drive?T("Sağ uca sabitle.","Secure to the right end."):T("Sol uca sabitle.","Secure to the left end.")],
      T("İşaret bir tur sonunda başa döner.","The mark returns to its starting point after one turn."),
      ()=>{
        if(crank) {
          const grip=hub(0.37,1.3,wood,6.25);
          grip.position.y=4;
          return group(hub(0.75,0.6,bronze,5.3),box(0.54,4.6,0.64,brass,5.33,2),grip);
        }
        return group(hub(r,0.7,wood,side*5.35),hub(r*0.87,0.74,bronze,side*5.39),
          hub(r*0.76,0.77,wood,side*5.41),box(0.08,r*0.9,0.26,brass,side*5.83,r*0.45),hub(0.64,0.3,iron,side*5.95));
      });
  }
  parts.find(p=>p.id==="shaft").without=T("Tahrik için mili yerleştir.","Fit the shaft to transmit the rotation.");
  function pose(turns) {
    for (const id of ["shaft","driver","end"]) {
      joints[id].position.y=6;
      joints[id].rotation.x=-turns*TAU;
    }
  }
  return { title,parts,pose,outFirst:{bearings:["shaft"]},
    note:winch?T("Tek kat ipin sarım boyu hesaplanır. Ders ekranında ipin düşey yolu kısaltıldı. Sürtünme yok.","Single-layer winding is calculated. Suspension travel is shortened in the lesson view. No friction."):
      T("Tekerler deney sehpasında serbest döner. Yol hesabında kayma yok. Bu model bir öğretim kesitidir.","The wheels turn freely on the stand. Travel assumes no slip. This is a classroom cutaway."),
    motions:[{name:T("Döndür","Rotate"),duration:5,apply(t){pose(t);}}]};
}
