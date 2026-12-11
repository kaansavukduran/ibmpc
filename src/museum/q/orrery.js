import { SphereGeometry, Vector3 } from "three";
import { TAU, group, solid, box, cylinder, wood, brass, bronze, iron, workbench } from "./mechanics.js";

export function orbitAt(months) {
  const earth=-TAU*months/12,moon=-TAU*months;
  return {earth,moon,x:5.5*Math.cos(earth),z:-5.5*Math.sin(earth)};
}
const globe=(r,c,y)=>solid(new SphereGeometry(r,32,20),c,0,y,0);
export function content(lang) {
  const T=(tr,en)=>lang==="en"?en:tr;
  const title=T("Orrery · Dünya ve Ay","Orrery · Earth and Moon");
  const {parts,joints,add}=workbench(lang,title,T("Karton, kâğıt toplar, tüp ve tutkal","Card, paper balls, tube and glue"));
  add("base",T("Yıl halkası","Year scale"),T("On iki işaret Dünya kolunun bir turunu eşit aralıklara böler.","Twelve marks divide a revolution of the Earth arm evenly."),
    1,wood,[0,0,0],4,["arm"],
    [T("17 cm çaplı tabla kes.","Cut a 17 cm diameter plate."),T("Her 30° için bir çizgi çek.","Draw a mark every 30°."),T("Ortaya bir yatak yapıştır.","Glue on a central bearing.")],
    T("On iki eşit aralık say.","Count twelve equal intervals."),()=>{
      const g=group(cylinder(8.5,.8,wood,0,.4),cylinder(.66,.4,iron,0,1));
      for(let i=0;i<12;i++){
        const tick=box(i%3===0?1.2:.65,.05,.09,brass,7.7*Math.cos(i*TAU/12),.825,7.7*Math.sin(i*TAU/12));
        tick.rotation.y=-i*TAU/12;g.add(tick);
      }
      return g;
    });
  add("arm",T("Dünya kolu","Earth arm"),T("Uçtaki ikinci ekseni Güneş çevresinde taşır.","Carries a second axis around the Sun."),
    .2,bronze,[0,3,0],3,["base","sun","moon"],
    [T("Merkezler arası 5,5 cm ölç.","Mark the centres 5.5 cm apart."),T("İki uca yatak koy.","Fit a bearing at either end."),T("İç ucu tablaya sabitle.","Fasten the inner end to the plate.")],
    T("Dış uç bütün işaretleri dolaşır.","The outer end passes every mark."),
    ()=>group(cylinder(.65,.78,bronze,0,1.59),box(5.5,.3,.55,brass,2.75,1.55),cylinder(.42,.78,iron,5.5,1.59)));
  add("sun",T("Güneş","Sun"),T("Merkez modelin sabit referansıdır.","The centre is the fixed reference."),
    .11,brass,[0,8,0],0,["arm"],
    [T("2,6 cm çaplı top yap.","Make a 2.6 cm ball."),T("Sarıya boya.","Paint it yellow."),T("Merkez dikmesine yerleştir.","Fit to the central post.")],
    T("Kollar küreye çarpmamalı.","The arms should clear the sphere."),
    ()=>group(cylinder(.32,1.22,iron,0,2.59),globe(1.3,0xffb736,4.5)));
  add("moon",T("Ay kolu","Moon arm"),T("Açısı sabit tablaya göre ölçülür. Merkezi Dünya ile birlikte hareket eder.","Its angle is measured against the fixed plate. Its centre travels with Earth."),
    .06,bronze,[0,6,0],1,["arm","earth"],
    [T("2 cm kol kes.","Cut a 2 cm arm."),T("Uca küçük gri top ekle.","Add a small grey ball to the end."),T("İç ucu Dünya yatağına tak.","Fit the inner end to Earth’s bearing.")],
    T("Dünya çevresinde serbestçe döner.","Turns freely around Earth."),()=>{
      const ball=globe(.31,0xcbd5d5,3.8);ball.position.x=2;
      const g=group(cylinder(.36,.6,bronze,0,2.28),box(2,.2,.28,brass,1,2.28),cylinder(.1,1.3,iron,2,2.93),ball);
      g.position.x=5.5;return g;
    });
  add("earth",T("Dünya","Earth"),T("Mavi küre Ay kolunun dönme merkezini gösterir.","The blue sphere marks the centre of the lunar orbit."),
    .05,0x469abf,[0,10,0],0,["moon"],
    [T("1,4 cm çaplı top yap.","Make a 1.4 cm ball."),T("Maviye boya.","Paint it blue."),T("Dış dikmeye tak.","Fit to the outer post.")],
    T("Ay küresi Dünya’ya değmez.","The Moon clears Earth."),()=>{
      const g=group(cylinder(.18,.82,iron,0,2.99),globe(.7,0x469abf,4.1));
      g.position.x=5.5;return g;
    });
  parts.find(p=>p.id==="moon").without=T("Ay kolunu tak.","Fit the Moon arm.");
  function pose(n){
    const {earth,moon,x,z}=orbitAt(n);
    joints.arm.rotation.y=earth;
    joints.moon.rotation.y=moon;
    for(const id of ["earth","moon"])joints[id].position.set(x,0,z);
  }
  return {title,parts,pose,outFirst:{arm:["sun","earth","moon"],moon:["earth"]},
    outDir(){return {dir:new Vector3(0,1,0),dist:8};},
    note:T("Ders oranı 12:1, sabit tablaya göre ölçülür. Gerçek yörünge süreleri, uzaklıklar, boyutlar ve iç dişli dizisi modellenmez.",
      "The 12:1 exercise ratio uses the fixed plate as reference. Actual orbital periods, distances, sizes and internal gears are omitted."),
    motions:[{name:T("Dolandır","Orbit"),duration:12,apply(t){pose(t*12);}}]};
}
