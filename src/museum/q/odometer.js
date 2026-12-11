import { Vector3, CatmullRomCurve3, TubeGeometry } from "three";
import { TAU, group, solid, box, gear, cylinder, iron, wood, brass, bronze, workbench } from "./mechanics.js";

export function counterAt(n) {
  return {turns:n/40, digit:Math.floor(n/4)%10, laps:Math.floor(n/40)};
}
export function content(lang) {
  const T=(tr,en)=>lang==="en"?en:tr;
  const title=T("Heron odometresi","Hero’s odometer");
  const {parts,joints,add}=workbench(lang,title,T("Mukavva, ip, çubuk ve tutkal","Card, string, dowel and glue"));
  add("base",T("Sayaç tablası","Counter bed"),T("Giriş miliyle sayacın eksenini dik tutar.","Holds the input perpendicular to the counter."),
    .72,wood,[0,0,0],4,["worm","dial"],
    [T("15 × 12 cm taban kes.","Cut a 15 × 12 cm bed."),T("Ortaya sayaç yatağını koy.","Place the dial support in the middle."),T("Öne iki eşit ayak yapıştır.","Glue two equal posts at the front.")],
    T("Mil yatay oturmalı.","The shaft should sit level."),
    ()=>group(box(15,.7,12,wood,0,.35),cylinder(.52,2.14,iron,0,1.77,-1),
      ...[-4,4].map(x=>box(.7,1.98,1.1,bronze,x,1.69,4.13)),box(.4,.2,.52,brass,0,.8,-5.6)));
  add("worm",T("Tek ağızlı vida","Single-start worm"),T("Milin her tam turu karşı çarkı bir diş ilerletir.","Each shaft revolution advances the wheel by one tooth."),
    .18,brass,[0,0,5],1,["base","dial","wheel"],
    [T("10 cm çubuk kes.","Cut a 10 cm dowel."),T("İpi 6,28 mm adımla sekiz kez sar.","Wind thread eight times at a 6.28 mm pitch."),T("Mili ayaklara yerleştir.","Place the shaft on the posts.")],
    T("Tek turda bir diş geçer.","One tooth passes per turn."),()=>{
      const m=cylinder(.32,10,iron);m.rotation.z=Math.PI/2;
      const line=Array.from({length:257},(_,i)=>{
        const a=i*TAU/32;return new Vector3(.1*(a-4*TAU),.63*Math.cos(a),.63*Math.sin(a));
      });
      const core=cylinder(.58,5.2,bronze);core.rotation.z=Math.PI/2;
      const g=group(m,core,solid(new TubeGeometry(new CatmullRomCurve3(line),256,.12,8,false),brass,0,0,0));
      g.position.set(0,3,4.13);return g;
    });
  add("wheel",T("Yol tekeri","Road wheel"),T("Tekerlek ve vida aynı mil üzerinde birlikte döner.","Wheel and worm turn on the same shaft."),
    .11,wood,[5,0,0],0,["worm"],
    [T("4 cm çaplı daire kes.","Cut a 4 cm diameter circle."),T("Üzerine bir çizgi çek.","Draw a line on it."),T("Sağ uca sabitle.","Fix it to the right end.")],
    T("İşaret her turda başa döner.","The line returns once per turn."),()=>{
      const m=cylinder(2,.5,wood);m.rotation.z=Math.PI/2;
      const g=group(m,box(.08,1.95,.16,brass,.29,.975));g.position.set(5.25,3,4.13);return g;
    });
  add("dial",T("40 dişli sayaç","40-tooth counter"),T("Dört dişte bir çizgi geçer. On çizgiden sonra sayaç başa döner.","One mark passes every four teeth. The count wraps after ten marks."),
    .17,bronze,[0,5,0],1,["base","worm","pointer"],
    [T("8 cm bölüm dairesi çiz.","Draw an 8 cm pitch circle."),T("40 diş ve on çizgi ekle.","Add 40 teeth and ten marks."),T("Merkez yatağına oturt.","Seat it on the central support.")],
    T("İbre bir turda on bölme tarar.","The hand spans ten divisions in a turn."),()=>{
      const g=group(gear(40,.2,2.84,.5,bronze),cylinder(.48,.32,iron,0,3.32));
      for(let i=0;i<10;i++){
        const a=TAU*i/10;
        const m=box(.09,.06,.6,brass,3.46*Math.sin(a),3.19,-3.46*Math.cos(a));
        m.rotation.y=-a;g.add(m);
      }
      g.position.z=-1;return g;
    });
  add("pointer",T("Sayaç ibresi","Counter hand"),T("Turun kesrini arka kenardaki sabit işarete göre gösterir.","Shows a fraction of a turn relative to the fixed mark at the rear."),
    .035,brass,[0,8,0],0,["dial"],
    [T("3,8 cm şerit kes.","Cut a 3.8 cm strip."),T("Ucu renklendir.","Colour its tip."),T("Çarkın merkezine tak.","Attach to the centre of the wheel.")],
    T("Başlangıçta arkaya bakar.","Initially points to the back."),()=>{const g=group(box(.2,.14,3.8,brass,0,3.55,-1.9));g.position.z=-1;return g;});
  parts.at(-1).without=T("Sayaç ibresini tak.","Fit the counter hand.");
  function pose(n) {
    joints.worm.rotation.x=joints.wheel.rotation.x=TAU*n;
    joints.dial.rotation.y=joints.pointer.rotation.y=-TAU*counterAt(n).turns;
  }
  return {title,parts,pose,outFirst:{worm:["wheel"],dial:["pointer"]},
    outDir(id){if(id==="wheel")return {dir:new Vector3(1,0,0),dist:5};},
    note:T("Ders için 40 diş ve 10 bölme kullanılır. Vitruvius’un 400 dişli taş sayacından farklıdır. Vida ile çark arasında kesit boşluğu bırakıldı.",
      "The exercise uses 40 teeth and ten divisions. Vitruvius described a 400-tooth pebble counter. A cutaway gap separates worm and wheel."),
    motions:[{name:T("Say","Count"),duration:8,apply(t){pose(t*4);}}]};
}
