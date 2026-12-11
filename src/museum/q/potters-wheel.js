import * as THREE from "three";
import { TAU, solid, group, box, cylinder, wood, bronze, iron, brass, workbench } from "./mechanics.js";

// Compare two ideal thin rims under the same opposing torque. SI units.
export function coast(seconds,mass) {
  const inertia=mass*0.04**2, torque=0.0004;
  const acceleration=torque/inertia, stop=4/acceleration;
  const t=Math.min(seconds,stop);
  return {speed:Math.max(0,4-acceleration*t),angle:4*t-acceleration*t*t/2,stop};
}
export function content(lang) {
  const T=(tr,en)=>lang==="en"?en:tr;
  const title=T("Çömlekçi çarkı","Potter’s wheel");
  const {parts,joints,add}=workbench(lang,title,T("Karton, pipet, çubuk, oyun hamuru ve tutkal","Card, straw, dowel, modelling clay and glue"));
  add("base",T("Alt yatak","Lower bearing"),T("Düşey mili ve dönen kütleyi taşır.","Supports the vertical shaft and rotating mass."),
    0.7,wood,[0,0,0],4,["rim"],
    [T("12 cm kare taban kes.","Cut a 12 cm square base."),T("Köşegenlerle merkezi bul.","Find the centre with diagonals."),T("Merkeze yuvarlak yatak yapıştır.","Glue on a round central bearing.")],
    T("Yatak ortada durmalı.","Check the bearing is centred."),
    ()=>group(box(12,0.8,12,wood,0,0.4),cylinder(1.1,1,iron,0,1.3)));
  add("rim",T("Volan","Flywheel"),T("Çevresinde kütle taşır. Aynı hız ve aynı fren torkunda ağır çember daha geç durur.","Carries mass at the rim. At the same speed and braking torque a heavier rim stops later."),
    0.5,bronze,[0,3,0],3,["base","shaft"],
    [T("8 cm çaplı disk kes.","Cut an 8 cm disc."),T("Dış kenara karton halkalar ekle.","Layer card rings around the edge."),T("Alt yatağa ortalayarak tak.","Centre it on the lower bearing.")],
    T("Kenar yalpalamamalı.","The rim should not wobble."),
    ()=>group(cylinder(4,0.8,bronze,0,2.2),cylinder(3.55,0.12,wood,0,2.66),box(0.3,0.05,0.3,brass,0,2.625,3.77)));
  add("shaft",T("Düşey mil","Spindle"),T("Volanı üst tablaya bağlar.","Joins the flywheel to the upper plate."),
    0.08,iron,[0,6,0],2,["rim","plate"],
    [T("Kısa bir çubuk kes.","Cut a short dowel."),T("Dik durması için pipet kılıf yap.","Make an upright straw sleeve."),T("Çubuğu volanın ortasına yerleştir.","Seat it at the centre of the flywheel.")],
    T("Mil dik durur.","The spindle should be vertical."),()=>group(cylinder(0.55,1.48,iron,0,3.46)));
  add("plate",T("Şekillendirme tablası","Throwing plate"),T("Kil ile aynı açıda döner. Kenar işareti hızı görünür kılar.","Turns with the clay. A rim marker makes speed visible."),
    0.11,brass,[0,9,0],1,["shaft","clay"],
    [T("7 cm çaplı disk kes.","Cut a 7 cm disc."),T("Bir yarıçap çiz.","Mark a radius."),T("Düşey milin üstüne yapıştır.","Glue it to the spindle top.")],
    T("Tabla ve volan birlikte dönmeli.","The plate and flywheel should turn together."),
    ()=>group(cylinder(3.5,0.52,brass,0,4.46),box(0.2,0.05,1.4,iron,0,4.745,2.65)));
  add("clay",T("Kil kap","Clay pot"),T("Merkeze yerleştirilen kil, sabit bir elin önünden her turda tekrar geçer.","Centred clay passes a stationary hand once per turn."),
    0.12,0xb45838,[0,13,0],0,["plate"],
    [T("Küçük bir hamur topu yap.","Roll a small ball of clay."),T("Merkezini çukurlaştırıp kenarlarını yükselt.","Hollow its centre and raise the walls."),T("Üst tablanın merkezine oturt.","Centre it on the top plate.")],
    T("Ağız dönüş eksenini çevreler.","The lip should be concentric with the spindle."),
    ()=>group(solid(new THREE.LatheGeometry([[0,0],[1.2,0],[1.38,0.26],[1.86,1.2],[1.82,1.8],[1.42,2.3],[1.29,2.8],[1.5,3],[1.28,3],[1.08,2.8],[1.2,2.2],[1.63,1.65],[1.64,1.2],[1.1,0.28],[0,0.28]].map(([x,y])=>new THREE.Vector2(x,y)),48),0xb45838,0,4.72,0)));
  parts.at(-1).without=T("Deneyi başlatmak için kabı ortala.","Centre the pot to begin.");
  function pose(seconds) {
    const {angle}=coast(seconds,0.5);
    for(const id of ["rim","shaft","plate","clay"]) joints[id].rotation.y=angle;
  }
  return {title,parts,pose,outFirst:{rim:["shaft","plate","clay"],shaft:["plate","clay"],plate:["clay"]},
    note:T("Hızlı çarkı temsil eden maket. İdeal ince çemberler, sabit fren torku. Mil, kil ve tablanın ataleti hız hesabına katılmadı.",
      "Model of a fast wheel. Ideal thin rims under constant braking torque. The speed estimate omits spindle, plate and clay inertia."),
    motions:[{name:T("Döndür","Spin"),duration:9,apply(t){pose(t*9);}}]};
}
