// A right-angle crown and pinion on a shared teaching stand. Tooth counts
// and the choice of driver differ between a water lift and a windmill.
import { TAU, group, box, cylinder, gear, wood, bronze, brass, iron, workbench } from "./mechanics.js";

export function axesAt(n,wind=false) {
  return wind ? {horizontal:n,vertical:4*n} : {horizontal:2*n,vertical:n};
}
function disc(r,d,c,z) {
  const m=cylinder(r,d,c,0,0,z);
  m.rotation.x=Math.PI/2;
  return m;
}
function rotor(wind) {
  const g=group(disc(0.62,0.65,bronze,0.325));
  if(!wind) g.add(disc(3.3,0.38,wood,0.32),disc(2.9,0.42,bronze,0.32));
  for(let i=0; i<(wind?4:8); i++) {
    const a=TAU*i/(wind?4:8);
    const arm=group(box(0.23,4.2,0.28,wood,0,2.1,0.6));
    if(wind) {
      arm.add(box(1,2.95,0.12,0xe2ceb0,0.46,2.65,0.56));
      for(let j=0;j<5;j++) arm.add(box(1.04,0.07,0.12,bronze,0.46,1.4+j*0.6,0.66));
    } else {
      arm.add(box(0.91,0.86,0.75,0x448e86,0,3.68,0.73),box(1.03,0.13,0.87,brass,0,4.08,0.73));
    }
    arm.rotation.z=a;
    g.add(arm);
  }
  return g;
}
export function content(lang,wind=false) {
  const T=(tr,en)=>lang==="en"?en:tr;
  const title=wind?T("Direkli yel değirmeni","Post windmill"):T("Saqiya su dolabı","Saqiya water lift");
  const {parts,joints,add}=workbench(lang,title,T("Karton, ince çubuklar ve tutkal","Card, thin dowels and glue"));
  const horizontal=wind?48:16, vertical=wind?12:32, mod=0.14;
  const h=5.6, z=-3, offset=mod*vertical/2, top=h-horizontal*mod/2-0.73;
  add("base",T("Mil tablası","Shaft bed"),T("İki milin eksenleri dik açıyla kesişir.","The shaft axes intersect at right angles."),
    0.78,wood,[0,0,0],4,["support","crown"],
    [T("14 × 13 cm taban kes.","Cut a 14 × 13 cm base."),T("Düşey mili işaretle.","Mark the vertical axis."),T("Mil için yuvarlak bir yatak yapıştır.","Glue on a circular seat.")],
    T("Düşey mil tabana dik olur.","Check the shaft is upright."),
    ()=>group(box(14,0.7,13,wood,0,0.35),cylinder(0.53,0.2,iron,0,0.8,z),box(2.4,0.2,1.7,bronze,0,0.8,1.8)));
  add("support",T("Yatak direği","Bearing post"),T("Çarkın yatay milini taşır.","Supports the horizontal rotor shaft."),
    0.2,bronze,[4,0,0],2,["base","shaft"],
    [T("4 cm dikme kes.","Cut a 4 cm post."),T("Üste bir yatak ekle.","Add a bearing seat on top."),T("Tablada ortala.","Centre the post on its mount.")],
    T("Mil merkezi tabandan 5,6 cm yukarıdadır.","The shaft centre sits 5.6 cm above the bed bottom."),
    ()=>group(box(1.45,4,1.2,wood,0,2.9,1.8),cylinder(0.52,0.3,iron,0,5.05,1.8)));
  add("crown",T("Taç çark","Crown wheel"),wind?T("Kanatların bir turunu dört taş turuna dönüştürür.","One revolution of the sails produces four stone revolutions."):
    T("Yavaş dönen düşey mil, küçük dişliyi hızlandırır.","The slow vertical shaft speeds up the smaller gear."),
    0.15,brass,[0,0,-5],1,["base","shaft"],
    [T("Çark çapı ","Wheel diameter ")+(2*offset).toFixed(2)+" cm.",T("Üst yüze eşit aralıkla pim yerleştir. Adet ","Space pins evenly around the upper face. Count ")+vertical+".",
      T("Düşey milin üstüne tak.","Fit to the vertical shaft.")],
    T("Pimler yukarı bakmalı.","The pins should point up."),
    ()=>{
      const g=group(cylinder(0.35,top-0.9,iron,0,0.9+(top-0.9)/2),cylinder(offset+0.2,0.26,bronze,0,top-0.13));
      for(let i=0;i<vertical;i++) {
        const a=TAU*i/vertical;
        g.add(cylinder(0.09,0.51,i===0?iron:brass,offset*Math.cos(a),top+0.255,offset*Math.sin(a)));
      }
      g.position.z=z;
      return g;
    });
  add("shaft",wind?T("Fren çarkı ve mil","Brake wheel and shaft"):T("Pinyon ve mil","Pinion and shaft"),
    T("Yatay mildeki diş sayısı ","Teeth on the horizontal shaft ")+horizontal+".",
    0.17,iron,[0,5,0],1,["rotor","support","crown"],
    [T("Daireye eşit dişler çiz. Adet ","Mark equal teeth around a disc. Count ")+horizontal+".",T("Merkezi del.","Pierce the centre."),T("Mile tak ve yatağa yerleştir.","Fit to the shaft and set in the bearing.")],
    T("Çark ekseni yatay olmalı.","Check the wheel axis is horizontal."),
    ()=>{
      const wheel=gear(horizontal,mod,0,0,brass); wheel.rotation.x=Math.PI/2; wheel.position.z=z+offset-0.16;
      const from=z+offset-0.25;
      const g=group(wheel,disc(0.4,3.6-from,iron,(3.6+from)/2));
      g.position.y=h;
      return g;
    });
  add("rotor",wind?T("Dört kanat","Four sails"):T("Sekiz kovalı çark","Eight-bucket wheel"),
    wind?T("Rüzgâr, kanatları ve yatay mili döndürür.","Wind drives the sails and horizontal shaft."):
      T("Kovalar suyu aşağıdan yukarı taşır.","The buckets carry water from the bottom to the top."),
    0.19,0x438c81,[0,0,5],0,["shaft"],
    [T("4 cm uzunluğunda kollar kes.","Cut arms 4 cm long."),wind?T("Dört kanadı kâğıtla kapla.","Cover four sails in paper."):T("Sekiz küçük kâğıt kova ekle.","Attach eight small paper buckets."),
      T("Merkezi yatay milin ucuna sabitle.","Fix the centre to the end of the shaft.")],
    T("Tabana çarpmadan bir tam tur dönmeli.","It should clear the base through a full turn."),
    ()=>{const g=rotor(wind);g.position.set(0,h,3.6);return g;});
  parts.at(-1).without=T("Ön çarkı mile geri tak.","Fit the front rotor back on its shaft.");
  function pose(n) {
    const a=axesAt(n,wind);
    joints.crown.rotation.y=a.vertical*TAU;
    joints.rotor.rotation.z=joints.shaft.rotation.z=a.horizontal*TAU;
  }
  return {title,parts,pose,outFirst:{support:["shaft"],crown:["shaft"]},
    note:T("Örnek dik açılı aktarım. Diş profilleri arasında açıklık bırakıldı. Akış, yük ve kayıplar hesaplanmaz.",
      "Illustrative right-angle drive with clearance between tooth profiles. Flow, loads and losses are omitted."),
    motions:[{name:T("Döndür","Rotate"),duration:8,apply(t){pose(t);}}]};
}
