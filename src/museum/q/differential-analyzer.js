// One wheel-and-disc integrator with negative feedback. Distances are in cm.
// Disk rotation is x radians. The rolling contact radius is 2.6 y.
import { integrate } from "../pre/engine/masterpieces.ts";
import { group, box, cylinder, wood, iron, bronze, brass, workbench } from "./mechanics.js";

const dx = 0.002;
const curve = integrate("decay",4,dx);
export function decayAt(x) {
  const sample=Math.max(0,Math.min(curve.length-1,x/dx)), i=Math.floor(sample);
  const start=curve[i].y;
  const y=start+(sample-i)*((curve[i+1]?.y??start)-start);
  return {y, radius:2.6*y, angle:2*(1-y)};
}

export function content(lang) {
  const T=(tr,en)=>lang==="en"?en:tr;
  const title=T("Diferansiyel Analizör","Differential analyzer");
  const {parts,joints,add} = workbench(lang,title,T("Karton, kâğıt perçin, pipet ve çubuk","Card, split pins, straw and dowel"));
  add("base",T("İntegratör tablası","Integrator bed"),T("Döner disk ile gösterge rayını aynı ölçekte tutar.","Holds the rotating disc and readout rail on one scale."),
    0.75,wood,[0,0,0],4,["disc","rail"],
    [T("14 × 12 cm tabla kes.","Cut a 14 × 12 cm bed."),T("Merkeze mil yerini çiz.","Mark the central bearing."),T("Mil yatağını ortaya sabitle.","Attach the bearing at the centre.")],
    T("Tabla düz, mil dik durur.","The bed lies flat and the shaft stands upright."),
    ()=>group(box(14,0.7,12,wood,0,0.35),cylinder(0.91,0.5,iron,0,0.95)));
  add("disc",T("Giriş diski","Input disc"),T("Giriş x arttıkça disk döner. Bir radyanlık giriş diski bir radyan çevirir.","The input x turns the disc. One input radian rotates it one radian."),
    0.27,bronze,[0,5,0],2,["base","roller"],
    [T("8 cm çaplı disk kes.","Cut an 8 cm disc."),T("Kenara dönüş işareti çiz.","Draw a rotation mark at the rim."),T("Merkezden tablaya perçinle.","Pin it to the bed through its centre.")],
    T("Disk düzlemden çıkmadan döner.","It should turn without wobbling."),
    ()=>group(cylinder(4,0.52,bronze,0,1.46),box(0.15,0.05,0.6,iron,0,1.745,3.6)));
  add("roller",T("Temas tekeri","Contact wheel"),T("Merkezden uzakta daha çok yol alır. Biriken dönüş, temas yarıçapının giriş boyunca integraline bağlıdır.","It travels farther near the rim. Its accumulated rotation depends on the integral of contact radius over the input."),
    0.09,brass,[0,9,0],0,["disc","pointer"],
    [T("2,6 cm çaplı iki disk kes.","Cut two 2.6 cm circles."),T("Birleştirip yan yüzüne işaret koy.","Glue them together and mark the side."),T("Yatay milden geçirip giriş diskine dik tut.","Slide onto a horizontal axle and hold upright on the input disc.")],
    T("Temas merkezi başlangıçta eksenden 2,6 cm uzakta.","Initial contact is 2.6 cm from the axis."),
    ()=>{
      const rim=group(cylinder(1.3,0.42,iron),cylinder(1.1,0.46,brass),cylinder(0.22,0.85,iron),box(0.86,0.52,0.15,0x9b4625,0.6));
      rim.rotation.z=Math.PI/2;
      return group(rim);
    });
  add("rail",T("Ölçüm rayı","Readout scale"),T("Ölçekte 0 solda ve 1 sağdadır. On eşit aralık çıkış değerini gösterir.","The scale runs from 0 at the left to 1 at the right in ten intervals."),
    0.14,iron,[0,3,3],2,["base","pointer"],
    [T("11 cm şerit kes.","Cut an 11 cm strip."),T("1 cm aralıkla 11 çizgi çek.","Mark 11 lines 1 cm apart."),T("Ön kenara yapıştır.","Glue it to the front edge.")],
    T("Uç çizgiler arasında 10 cm olmalı.","Allow 10 cm between the end marks."),
    ()=>group(box(11.5,0.45,1,iron,0,0.925,5.1),...Array.from({length:11},(_,i)=>box(0.08,0.05,0.34,brass,i-5,1.175,5.39))));
  add("pointer",T("Geri besleme göstergesi","Feedback pointer"),T("1’den birikmiş integrali çıkardıkça y azalır. Teker de merkeze yaklaşır.","Subtracting the accumulated integral from 1 reduces y and draws the wheel inwards."),
    0.03,0xce5534,[0,6,3],0,["rail","roller"],
    [T("Küçük bir ok kes.","Cut a small arrow."),T("Ortaya okuma çizgisi çiz.","Mark the centreline."),T("Ok ucunu ölçeğin sağ ucuna koy.","Place the pointer at the right of the scale.")],
    T("Başlangıçta y = 1 okunur.","It should initially read y = 1."),
    ()=>group(box(0.38,0.25,0.58,0xce5534,0,1.275,4.94)));
  parts.at(-1).without=T("Geri besleme için göstergeyi tak.","Refit the feedback pointer.");
  function pose(x) {
    const p=decayAt(x);
    joints.disc.rotation.y=x;
    joints.roller.position.set(p.radius,3.02,0);
    joints.roller.rotation.x=p.angle;
    joints.pointer.position.x=10*p.y-5;
  }
  return { title,parts,pose,outFirst:{disc:["roller"],rail:["pointer"]},
    note:T("MIT makinesinden tek bir integratör ilkesi. Kayma ve sürtünme kaybı yok. Geri besleme ve mil desteği şematik. Sayısal çözüm Euler yöntemiyle, adım 0,002.",
      "One integrator principle from the MIT machine. No slip or friction losses. Feedback and shaft support are schematic. Euler solution with step 0.002."),
    motions:[{name:T("İntegral al","Integrate"),duration:10,apply(t){pose(4*t);}}]};
}
