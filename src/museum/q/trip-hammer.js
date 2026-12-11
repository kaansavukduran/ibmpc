import { Vector3 } from "three";
import { TAU, group, box, cylinder, wood, iron, bronze, brass, workbench } from "./mechanics.js";

export function camAt(turn) {
  const angle=TAU*turn;
  return {angle,rise:0.7*(1-Math.cos(angle))};
}
function disc(r,h,c,x,y,z) {
  const m=cylinder(r,h,c,x,y,z);
  m.rotation.x=Math.PI/2;
  return m;
}
export function content(lang) {
  const T=(tr,en)=>lang==="en"?en:tr;
  const title=T("Kamlı su çekici","Cam-driven trip hammer");
  const {parts,joints,add}=workbench(lang,title,T("Mukavva, kâğıt tüp, çubuk ve tutkal","Card, paper tube, dowel and glue"));
  add("base",T("Çerçeve","Frame"),T("Teker milini ve çekicin altındaki örsü taşır.","Carries the shaft and the anvil beneath the hammer."),
    0.8,wood,[0,0,0],4,["wheel","cam","head"],
    [T("14 × 10 cm tabla kes.","Cut a 14 × 10 cm bed."),T("Solda mil yerini işaretle.","Mark a shaft position on the left."),T("Sağa karton bir örs yapıştır.","Glue a card anvil on the right.")],
    T("Vuruş noktası başın altında kalır.","The strike point must lie below the head."),
    ()=>group(box(14,0.7,10,wood,0,0.35),box(1.6,2.9,0.9,wood,-2,2.15,-1.25),cylinder(0.42,0.1,bronze,-2,3.65,-1.25),
      box(2.8,1.7,2.4,iron,3.1,1.55),box(3.2,0.3,2.8,bronze,3.1,2.55)));
  add("wheel",T("Paletli çark","Paddle wheel"),T("Su akışı çarkın milini sürekli döndürür.","A stream turns the paddle shaft continuously."),
    0.2,bronze,[0,0,-5],2,["base","cam"],
    [T("5 cm çaplı disk kes.","Cut a 5 cm disc."),T("Çevresine sekiz palet yapıştır.","Glue eight paddles around it."),T("Ortadan mil geçirip yatağa oturt.","Pass a shaft through the centre and seat it in the bearing.")],
    T("Paletler yere sürtmez.","Paddles should clear the floor."),
    ()=>{
      const g=group(disc(2.5,0.32,wood,0,0,-3),disc(0.3,2.65,iron,0,0,-1.675));
      for(let i=0;i<8;i++){
        const a=i*TAU/8;
        const b=box(0.74,0.14,1.5,bronze,2.65*Math.cos(a),2.65*Math.sin(a),-3);
        b.rotation.z=a;g.add(b);
      }
      g.position.set(-2,4,0); return g;
    });
  add("cam",T("Eksantrik kam","Eccentric cam"),T("Dönme merkezi diskin merkezinden 7 mm uzakta olduğu için üst yüz yükselip alçalır.","An axle 7 mm off centre makes the top of the disc rise and fall."),
    0.15,brass,[0,0,6],1,["wheel","follower"],
    [T("3,6 cm çaplı disk kes.","Cut a 3.6 cm disc."),T("Merkezden 7 mm uzağa delik aç.","Make a hole 7 mm from the centre."),T("Çarkın miline sabitle.","Fix to the wheel shaft.")],
    T("En alt ve en üst konum arasında 14 mm var.","The two extremes are 14 mm apart."),
    ()=>{const g=group(disc(1.8,0.7,brass,0,-0.7,0),disc(0.34,0.2,iron,0,0,0.45));g.position.set(-2,4,0);return g;});
  add("follower",T("Kam izleyicisi","Cam follower"),T("Kamın en yüksek noktasına oturur. Kılavuz, hareketi düşey doğrultuda tutar.","Rests on the highest point of the cam. A guide restricts it to vertical travel."),
    0.09,wood,[0,5,0],0,["cam","head"],
    [T("8 cm kiriş kes.","Cut an 8 cm beam."),T("Sol uca düz bir pabuç ekle.","Add a flat shoe at the left."),T("Pabucu kamın tepesine yerleştir.","Rest the shoe on top of the cam.")],
    T("Kam döndükçe kiriş yatay kalır.","The beam stays horizontal during the cycle."),
    ()=>group(box(3,0.3,1,bronze,-2,5.25),box(8,0.5,0.76,wood,0.5,5.65)));
  add("head",T("Çekiç başı","Hammer head"),T("Her turda bir kez örse yaklaşır.","Returns to the anvil once per turn."),
    0.12,iron,[4,0,0],0,["follower","base"],
    [T("Hafif kâğıt kutu katla.","Fold a light paper box."),T("Üste karton bir boyun ekle.","Add a card neck on top."),T("Kiriş altında örsün üstüne yerleştir.","Fit below the beam above the anvil.")],
    T("Yalnızca yumuşak ve boş bir kâğıt kutu kullan.","Use only an empty soft paper box."),
    ()=>group(box(1.7,1.15,1.6,iron,3.1,3.275),box(0.6,1.55,0.66,bronze,3.1,4.625)));
  parts.at(-1).without=T("Çekiç başını yerine koy.","Refit the hammer head.");
  function pose(turn) {
    const {angle,rise}=camAt(turn);
    joints.cam.rotation.z=joints.wheel.rotation.z=angle;
    joints.head.position.y=joints.follower.position.y=rise;
  }
  return { title,parts,pose,outFirst:{wheel:["follower"],cam:["follower"]},
    outDir(id){ if(id==="head") return {dir:new Vector3(1,0,0),dist:5}; },
    note:T("Kaldırma çevrimi için dairesel eksantrik ve düşey izleyici kullanıldı. Kılavuz, serbest düşüş ve darbe kuvveti gösterilmez.",
      "An eccentric disc and vertical follower demonstrate the lift cycle. The guide, free fall and impact force are omitted."),
    motions:[{name:T("Döndür","Rotate"),duration:5,apply(t){pose(t);}}]};
}
