import * as THREE from "three";
import { TAU, group, box, solid, wood, brass, iron, bronze, workbench } from "./mechanics.js";
import { simpleMA } from "../pre/engine/simple.ts";

const length=12, height=3, angle=Math.asin(height/length), run=length*Math.cos(angle);
export function inclineAt(n) {
  const distance=n*2, ratio=simpleMA("incline",{length,height});
  return {distance,ratio,rise:distance/ratio};
}
export function content(lang) {
  const T=(tr,en)=>lang==="en"?en:tr;
  const title=T("Kama ve eğik düzlem","Wedge and inclined plane");
  const {parts,joints,add}=workbench(lang,title,T("Karton, cetvel ve tutkal","Card, ruler and glue"));
  add("base",T("Alt tabla","Baseboard"),T("Kamanın yatay tabanını destekler.","Supports the level underside of the wedge."),
    0.52,wood,[0,0,0],4,["wedge"],
    [T("16 × 8 cm tabla kes.","Cut a 16 × 8 cm board."),T("Orta ekseni çiz.","Draw the centreline."),T("İkinci katla güçlendir.","Glue on a second layer.")],
    T("Tabla düz kalmalı.","Check that the board stays flat."),()=>group(box(16,0.8,8,wood,0,0.4)));
  add("wedge",T("Kama","Wedge"),T("Kalınlığı giderek artan bu parça rampaya eğimini verir.","The top face of the wedge forms the inclined plane."),
    0.22,bronze,[0,3,0],3,["base","ramp"],
    [T("Eğik kenarı 12 cm, yüksekliği 3 cm olan bir dik üçgen çiz.","Draw a right triangle 3 cm high with a 12 cm hypotenuse."),T("Aynı üçgenden katlar kes.","Cut matching layers."),T("Katları yapıştırıp yatay yüzü tabana oturt.","Glue the layers and place the flat side on the board.")],
    T("Yatay kenar yaklaşık 11,62 cm.","The horizontal side should be about 11.62 cm."),
    ()=>{
      const shape=new THREE.Shape();
      shape.moveTo(-run/2,0); shape.lineTo(run/2,0); shape.lineTo(run/2,height); shape.closePath();
      return group(solid(new THREE.ExtrudeGeometry(shape,{depth:5.4,bevelEnabled:false}),bronze,0,0.8,-2.7));
    });
  add("ramp",T("Rampa","Ramp"),T("Rampa, kızağı yukarı yönlendirir. Dört santimetre yol, bir santimetre yükselme sağlar.","The ramp guides the sled upwards. Four centimetres of travel give one centimetre of rise."),
    0.13,iron,[0,6,0],2,["wedge","sled"],
    [T("12 × 5 cm yol kes.","Cut a 12 × 5 cm track."),T("Her 2 cm için bir çizgi çiz.","Mark every 2 cm."),T("Kamanın eğik yüzüne yapıştır.","Glue to the slope of the wedge.")],
    T("Rampada altı eşit aralık bulunmalı.","The ramp should have six equal intervals."),
    ()=>group(box(length,0.3,5,iron,0,0.15),...Array.from({length:7},(_,i)=>box(0.08,0.04,0.72,brass,2*i-6,0.32,1.93))));
  add("sled",T("Kızak","Sled"),T("Yükü rampada taşır. Sürtünmeyi sıfır kabul ediyoruz.","Carries the load up the ramp. Assume zero friction."),
    0.06,brass,[0,9,0],1,["load","ramp"],
    [T("2 × 2,8 cm kızak kes.","Cut a 2 × 2.8 cm sled."),T("Alt yüzünü düzleştir.","Smooth the underside."),T("Alt işarete yerleştir.","Set it at the first mark.")],
    T("Kızak kenarlardan taşmamalı.","The sled must stay on the track."),
    ()=>group(box(2,0.3,2.8,brass)));
  add("load",T("Yük","Load"),T("Bu blok yukarı taşınacak cismi temsil eder. Kaldırma kuvveti azalırken yol aynı oranda uzar.","This block represents the object being raised. As the lifting force decreases, travel increases by the same factor."),
    0.16,0x468579,[0,12,0],0,["sled"],
    [T("Küçük bir küp katla.","Fold a small cube."),T("Tabanını işaretle.","Mark its base."),T("Kızağın ortasına sabitle.","Attach to the centre of the sled.")],
    T("Küp kızaktan kaymaz.","The cube should stay on the sled."),
    ()=>group(box(1.65,1.65,1.65,0x468579)));
  parts.at(-1).without=T("Ölçüm için yükü geri koy.","Replace the load for the measurement.");
  function pose(n) {
    for (const [id,offset] of [["ramp",0],["sled",0.45],["load",1.425]]) {
      const x=id==="ramp"?0:inclineAt(n).distance-4;
      const g=joints[id];
      g.rotation.z=angle;
      g.position.set(x*Math.cos(angle)-offset*Math.sin(angle),2.3+x*Math.sin(angle)+offset*Math.cos(angle),0);
    }
  }
  return {title,parts,pose,outFirst:{wedge:["ramp","sled","load"],ramp:["sled","load"],sled:["load"]},
    note:T("Kama sabit, hareket eden parça kızak. Sürtünme ve hızlanma hesaba katılmadı.","The wedge stays fixed as the sled moves. Friction and acceleration are omitted."),
    motions:[{name:T("Yükselt","Raise"),duration:6,apply(t){pose(2-2*Math.cos(t*TAU));}}]};
}
