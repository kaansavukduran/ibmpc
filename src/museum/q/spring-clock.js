import * as THREE from "three";
import { fuseeOutput, fuseeRadius, springTorque } from "../pre/engine/masterpieces.ts";
import { TAU, group, solid, box, cylinder, gear, wood, brass, iron, bronze, workbench } from "./mechanics.js";

export const ticks = 24;
// With T(u) = 1 - u/2, the energy delivered up to u is u - u²/4.
// Equal output work per tooth gives u - u²/4 = (3/4) n/24.
export function clockAt(n) {
  const turn = Math.min(1, Math.max(0, n / ticks));
  const u = 2 - Math.sqrt(4 - 3*turn);
  return { turn, u, energy:1-turn, radius:fuseeRadius(u), input:springTorque(u), output:fuseeOutput(u,true) };
}

function drum() {
  const spiral = Array.from({length:129},(_,i)=>{
    const a = TAU*i/32, r = 0.24+1.55*i/128;
    return new THREE.Vector3(r*Math.cos(a),4.89,r*Math.sin(a));
  });
  return group(cylinder(2,4,bronze,0,2.8),cylinder(0.24,0.5,brass,0,5.05),
    solid(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiral),180,0.09,8,false),iron,0,0,0));
}
function cone() {
  const section = [new THREE.Vector2(0,0.8)];
  for (let i=0;i<=40;i++) {
    const u = 1-i/40;
    section.push(new THREE.Vector2(fuseeRadius(u),1+3.6*(1-u)));
  }
  section.push(new THREE.Vector2(0,4.6));
  return group(solid(new THREE.LatheGeometry(section,64),brass,0,0,0),
    cylinder(0.32,1,iron,0,5.1),gear(ticks,0.2,5.6,0,bronze));
}
export function content(lang) {
  const T = (tr,en) => lang === "en" ? en : tr;
  const title = T("Yaylı saat ve fuze","Spring clock and fusee");
  const {parts,joints,add} = workbench(lang,title,T("Karton, iplik, çubuk ve tutkal","Card, thread, dowels and glue"));
  add("base",T("Mil tablası","Bearing plate"),T("Tambur ve iki çarkın millerini dik tutar.","Holds the barrel and both wheel axes upright."),
    0.7,wood,[0,0,0],4,["barrel","fusee","escape","index"],
    [T("17 × 9 cm tabla kes.","Cut a 17 × 9 cm plate."),T("Orta çizgide soldan 3,3, 8,5 ve 13,3 cm işaretle.","Mark 3.3, 8.5 and 13.3 cm from the left on the middle line."),T("Mil yuvalarını işaretlere aç.","Pierce the marked shaft seats.")],
    T("Çark merkezleri arası 4,8 cm olmalı.","Wheel centres should be 4.8 cm apart."),
    ()=>group(box(17,0.6,9,wood,0,0.3),box(0.8,0.2,0.8,iron,4.8,0.7,3.35),
      ...[-5.2,0,4.8].map(x=>cylinder(0.85,0.2,iron,x,0.7))));
  add("barrel",T("Zemberek tamburu","Spring barrel"),T("Kurulu yay enerji depolar. Gevşedikçe ipin çekişi azalır.","The wound spring stores energy. Its pull weakens as it unwinds."),
    0.38,bronze,[-4,4,0],2,["base","cord"],
    [T("4 cm çaplı tüp sar.","Roll a tube 4 cm across."),T("Üstüne kâğıt sarmal koy.","Place a paper spiral on top."),T("Tüpü sol mile tak.","Fit the tube on the left shaft.")],
    T("Yayı kâğıtla temsil et. Mili elle çevir.","Use paper for the spring and turn the shaft by hand."),drum);
  add("fusee",T("Fuze konisi","Fusee cone"),T("İp geniş tabana indikçe kuvvetin uygulandığı kol uzar.","The lever arm grows as the line runs down towards the broad base."),
    0.3,brass,[0,6,0],2,["base","cord","escape"],
    [T("Yarıçapı 1–2 cm arası diskler kes.","Cut discs with radii from 1 to 2 cm."),T("Geniş disk altta kalacak şekilde diz.","Stack them with the widest at the bottom."),T("Üstüne 24 dişli çark ekleyip orta mile geçir.","Add a 24-tooth wheel and mount on the middle shaft.")],
    T("İpin alt koldaki uzaklığı üsttekinin iki katı.","The bottom radius should be twice the top one."),cone);
  add("escape",T("Kaçış çarkı","Escape wheel"),T("Her vuruşta bir diş ilerler. Çarkın dönüşü 24 eşit adıma bölünür.","The wheel advances one tooth per beat, dividing a turn into 24 steps."),
    0.17,0x549f8d,[4,6,0],2,["base","fusee","index"],
    [T("24 eşit dilim çiz.","Draw 24 equal sectors."),T("Dişleri kesip birini boya.","Cut the teeth and mark one."),T("Sağ mile fuze çarkıyla aynı yükseklikte tak.","Fit to the right shaft level with the fusee wheel.")],
    T("Her adım 15° ilerler.","Each step advances 15°."),()=>group(cylinder(0.4,4.8,iron,0,3.2),gear(ticks,0.2,5.6,0.5,0x549f8d),
      cylinder(0.22,0.16,brass,0,6,2.05)));
  add("index",T("Sabit gösterge","Fixed index"),T("İşaretli dişi bu uçtan takip ederek vuruşları say.","Count beats by watching the marked tooth pass this tip."),
    0.09,iron,[0,9,0],0,["base","escape"],
    [T("6 cm dikme hazırla.","Make a 6 cm post."),T("Ucuna kısa ok yapıştır.","Glue a short pointer to its tip."),T("Sağ çarkın önüne sabitle.","Fix it in front of the right wheel.")],
    T("Ok dişlerin üstünde boşluk bırakır.","Leave clearance above the teeth."),()=>group(box(0.45,5.6,0.45,iron,4.8,3.6,3.35),box(0.3,0.28,1.6,brass,4.8,6.54,2.68)));
  add("cord",T("Bağ ipi","Drive line"),T("Tamburun kuvvetini koniye aktarır. Gösterilen bölüm iki yüzeye de teğettir.","Transmits the barrel pull to the cone. The visible span is tangent to both surfaces."),
    0.01,0xeec878,[0,0,6],0,["barrel","fusee"],
    [T("Bir parça ip kes.","Cut a length of thread."),T("Bir ucunu tambura sar.","Wind one end round the barrel."),T("Diğer ucu koninin ince ucuna bağla.","Attach the other end to the narrow end of the cone.")],
    T("İp yüzeye teğet olmalı.","The line should run tangent to the surface."),()=>group(cylinder(0.055,1,0xeec878)));
  parts.at(-1).without = T("İpi tak. Tamburun kuvveti fuze konisine ulaşmıyor.","Refit the cord so the barrel can drive the fusee.");
  function pose(n) {
    const {turn,u,radius} = clockAt(n);
    joints.barrel.position.x = -5.2;
    joints.barrel.rotation.y = TAU*u/1.5;
    joints.fusee.rotation.y = TAU*turn;
    joints.escape.position.x = 4.8;
    joints.escape.rotation.y = -TAU*turn;
    // External common tangent. Offset the cord centre by its own thickness.
    const nx = (2-radius)/5.2, nz = Math.sqrt(1-nx*nx), mid = (2+radius)/2+0.06;
    joints.cord.position.set(-2.6+mid*nx,4.6-3.6*u,mid*nz);
    joints.cord.children[0].scale.y = 5.2*nz;
    joints.cord.rotation.set(0,Math.asin(nx),-Math.PI/2);
  }
  return { title, parts, pose, outFirst:{ barrel:["cord"], fusee:["cord"], escape:["index"] },
    note:T("İdeal bir çevrimde depolanan kullanılabilir enerji 24 vuruşta biter. Eşapman adım adım hesaplanır. Paletler, sarılı ip ve sürtünme gösterilmez.",
      "In this ideal cycle the usable energy runs out after 24 beats. The escapement is simulated in steps. Pallets, wound cord and friction are omitted."),
    motions:[{ name:T("Çalıştır","Run"),duration:12,apply(t){
      const n=t*ticks;
      pose(Math.floor(n)+Math.min(1,(n%1)*4));
    } }] };
}
