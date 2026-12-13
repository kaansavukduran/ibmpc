// Visible runs of an ideal four-part tackle. Return bends are implicit.
import { Vector3 } from "three";
import { TAU, group, box, cylinder, wood, brass, bronze, iron, workbench } from "./mechanics.js";
import { simpleMA, LOAD_N } from "../pre/engine/simple.ts";

export function hoist(pull) {
  const ma=simpleMA("pulley-block",{strands:4});
  return {rise:pull/ma,effort:LOAD_N/ma,load:LOAD_N};
}
function block() {
  const g=group();
  for (const z of [-0.8,0.8]) {
    const sheave=group(cylinder(1.25,0.7,bronze),cylinder(0.96,0.78,brass),cylinder(0.22,1.6,iron),
      box(0.18,0.84,0.75,iron,0,0,0.52));
    sheave.rotation.x=Math.PI/2;
    sheave.position.z=z;
    g.add(sheave);
  }
  return g;
}
export function content(lang) {
  const T=(tr,en)=>lang==="en"?en:tr;
  const title=T("Dört kollu palanga","Four-part tackle");
  const {parts,joints,add}=workbench(lang,title,T("Mukavva, ip, çubuk ve tutkal","Card, thread, dowel and glue"));
  add("base",T("Askı çerçevesi","Hanging frame"),T("Üst makaraları sabit tutar.","Holds the upper pulleys in place."),
    0.75,wood,[0,0,0],4,["fixed"],
    [T("10 × 7 cm taban kes.","Cut a 10 × 7 cm base."),T("İki dikme hazırla.","Prepare two posts."),T("Dikmeleri üstte bir kirişle bağla.","Join the posts with a crossbar.")],
    T("Kiriş yere paralel kalmalı.","The crossbar should stay level."),
    ()=>group(box(10,0.7,7,wood,0,0.35),...[-4,4].map(x=>box(0.9,10.8,1.2,iron,x,6.1)),
      box(9,0.8,2.8,wood,0,11.9),...[-0.8,0.8].map(z=>cylinder(0.39,0.75,iron,0,11.125,z))));
  add("fixed",T("Sabit makaralar","Fixed pulleys"),T("İpin yönünü değiştirir. Üst eksen yerinden oynamaz.","Redirect the cord while the upper axle stays still."),
    0.14,bronze,[0,0,-5],2,["base","left","right"],
    [T("2,5 cm çaplı iki disk kes.","Cut two 2.5 cm discs."),T("Ortalarından bir mil geçir.","Thread a dowel through their centres."),T("Üst kirişe as.","Hang from the crossbar.")],
    T("İki disk ayrı ayrı dönebilmeli.","Each disc should turn freely."),block);
  add("moving",T("Hareketli makaralar","Moving pulleys"),T("Yükle birlikte yükselirler. Dört ip kolu birlikte yük taşır.","Rise with the load. Four runs share its weight."),
    0.14,brass,[0,0,5],2,["left","right","load"],
    [T("Üsttekilerle aynı iki disk kes.","Cut two discs matching the top pair."),T("Merkezlerinden ortak mil geçir.","Fit them on a common axle."),T("İpin iki halkasını alttan geçir.","Pass the two loops under the discs.")],
    T("Alt eksen üst eksene paralel kalmalı.","Keep the lower axle parallel to the upper one."),block);
  for (const side of [-1,1]) add(side<0?"left":"right",side<0?T("Sol ip kolları","Left runs"):T("Sağ ip kolları","Right runs"),T("Çekilen ip her kola eşit dağılır. 8 cm çekişte her kol 2 cm kısalır.","Travel is shared equally. An 8 cm pull shortens each run by 2 cm."),
    0.008,0xe5bb79,[side*1.6,0,0],0,["fixed","moving"],
    [T("Bir pamuk ip kes.","Cut a cotton cord."),T("Bir ucunu üst kirişe sabitle.","Anchor one end at the crossbar."),T("Alttan başlayarak sırayla alt ve üst makaralara dola.","Starting below, route alternately under and over the sheaves.")],
    T("Alt bloğu dört dik ip kolu taşır.","Four vertical runs carry the lower block."),
    ()=>group(...[-0.8,0.8].map(z=>cylinder(0.06,1,0xe5bb79,side*1.315,0,z))));
  add("load",T("Deney yükü","Test load"),T("Bu blok, palanganın kaldıracağı ağırlığı temsil eder. Dört ip kolu 300 N yükü eşit paylaşırsa her birine 75 N düşer.","This block represents the load to lift. Four rope sections share a 300 N load equally at 75 N each."),
    0.1,0x4a8278,[0,0,9],0,["moving"],
    [T("Küçük bir kâğıt kutu katla.","Fold a small paper box."),T("İçini boş bırak.","Leave it empty."),T("Alt bloğun altına tak.","Fix beneath the moving block.")],
    T("Yalnızca boş kâğıt kutuyu kaldır.","Only lift the empty paper box."),
    ()=>group(box(1.8,0.72,2.2,0x4a8278,0,-0.1),...[-0.8,0.8].map(z=>cylinder(0.26,0.2,iron,0,0.36,z))));
  parts.at(-1).without=T("Ölçüm için kâğıt yükü tak.","Refit the paper box to measure the lift.");
  function pose(pull) {
    const {rise}=hoist(pull);
    joints.fixed.position.y=9.5;
    joints.moving.position.y=3.5+rise;
    joints.load.position.y=3.5+rise-1.71;
    for (const key of ["left","right"]) for (const r of joints[key].children) {
      r.position.y=6.5+rise/2;
      r.scale.y=6-rise;
    }
    for(let i=0;i<2;i++){
      joints.fixed.children[i].rotation.z=-rise*(2+2*i)/1.25;
      joints.moving.children[i].rotation.z=rise*(1+2*i)/1.25;
    }
  }
  return {title,parts,pose,outFirst:{},
    outDir(name){
      if (name==="left" || name==="right") return {dir:new Vector3(name==="left"?-1:1,0,0),dist:1.5};
      return {dir:new Vector3(0,0,name==="fixed"?-1:1),dist:6};
    },
    note:T("İlk makara örneklerinden yola çıkan modern bir palanga deneyi. İpin dönüş kısımları, sürtünme ve alt bloğun ağırlığı hesaba katılmadı. 300 N yalnız hesap örneğidir.",
      "Modern tackle illustrating early pulley principles. Return bends, friction and block weight are omitted. The 300 N load is a numerical example only."),
    motions:[{name:T("Çek","Pull"),duration:6,apply(t){pose(4-4*Math.cos(t*TAU));}}]};
}
