import { Vector3 } from "three";
import { pendulumPeriod } from "../pre/engine/model.ts";
import { TAU, group, box, cylinder, gear, wood, brass, bronze, iron, workbench } from "./mechanics.js";

// Last fifth of each beat releases one tooth. The physical pendulum is
// represented at one tenth scale. Water steps have no calibrated time base.
export function tickAt(n,pendulum=false) {
  const whole=Math.floor(n), f=n-whole;
  const release=Math.max(0,5*f-4);
  const progress=whole+release*release*(3-2*release);
  return {angle:TAU*progress/(pendulum?30:36), swing:.15*Math.cos(Math.PI*n),
    lift:.55*Math.sin(Math.PI*release), seconds:pendulum?n*pendulumPeriod(994)/2:null};
}
function disc(r,w,c,x,y,z) {
  const m=cylinder(r,w,c,x,y,z);
  m.rotation.x=Math.PI/2;return m;
}
export function content(lang,pendulum=false) {
  const T=(tr,en)=>lang==="en"?en:tr;
  const title=pendulum?T("Sarkaçlı saat","Pendulum clock"):T("Su Song saat kulesi","Su Song’s clock tower");
  const {parts,joints,add}=workbench(lang,title,T("Mukavva, kâğıt perçinler, çubuk ve tutkal","Card, split pins, dowel and glue"));
  add("base",T("Saat kasnağı","Clock frame"),T("Çarkı ve üstteki düzenleyiciyi aynı düşey düzleme paralel taşır.","Supports the wheel and regulator in parallel vertical planes."),
    1.2,wood,[0,0,0],4,["axle","control"],
    [T("14 × 9 cm taban yap.","Make a 14 × 9 cm base."),T("12 cm yükseklikte iki dikme kes.","Cut two 12 cm posts."),T("Üst ve orta kayıtları yapıştır.","Glue in the top and middle rails.")],
    T("Mil merkezi yerden 7 cm yukarıda.","Shaft centre is 7 cm above the floor."),
    ()=>group(box(14,.8,9,wood,0,.4),...[-5,5].map(x=>box(.9,12,1,wood,x,6.8,-1.7)),
      box(9.1,1,1,wood,0,7,-1.7),box(11,1.1,1,bronze,0,13.35,-1.7)));
  add("axle",T("Ana mil","Wheel shaft"),T("Tek bir turu adımlara bölen çarkın merkezini tutar.","Centres the wheel that divides a revolution into steps."),
    .12,iron,[0,0,3],3,["base","wheel"],
    [T("1 cm çubuk kes.","Cut a 1 cm pin."),T("Bir ucuna pul koy.","Fit a washer on one end."),T("Orta kayda sabitle.","Attach to the middle rail.")],
    T("Mil öne bakar.","The pin points forward."),()=>group(disc(.34,1,iron,0,7,-.7),disc(.8,.18,bronze,0,7,-1.11)));
  add("wheel",pendulum?T("30 dişli kaçış çarkı","30-tooth escape wheel"):T("36 kepçeli çark","36-scoop wheel"),
    pendulum?T("Her yarım salınımda bir diş serbest kalır.","One tooth is released per half swing."):
      T("Her dolum bir kepçeyi aşağı indirir. Çark on derece ilerler.","Each fill lowers a scoop, advancing the wheel by ten degrees."),
    .32,bronze,[0,0,6],1,["axle","control"],
    [T("8 cm çaplı disk kes.","Cut an 8 cm disc."),pendulum?T("Çevreye 30 diş kes.","Cut 30 rim teeth."):T("Çevreye 36 katlı kâğıt kepçe koy.","Fit 36 folded paper scoops around the rim."),
      T("Çarkı mile geçir.","Fit the wheel to the shaft.")],
    T("Çizgi bir tam turda tepeye döner.","The line returns to the top after a full turn."),()=>{
      const g=group(disc(.62,.62,iron,0,0,.11),box(.13,3.5,.05,brass,0,1.75,.16));
      if(pendulum) {
        const w=gear(30,.26,-.2,0,bronze);w.rotation.x=Math.PI/2;g.add(w);
      } else {
        g.add(disc(3.84,.32,wood,0,0,-.04));
        for(let i=0;i<36;i++){
          const a=-i*TAU/36;
          const scoop=group(box(.5,.12,.75,bronze,0,3.87),box(.1,.48,.75,brass,.2,4.08));
          scoop.rotation.z=a;g.add(scoop);
        }
      }
      g.position.y=7;return g;
    });
  add("control",pendulum?T("Sarkaç","Pendulum"):T("Su oluğu","Water chute"),
    pendulum?T("994 mm etkin uzunlukta bir tam salınım yaklaşık iki saniye sürer.","A 994 mm effective length gives a period close to two seconds."):
      T("Oluk sağdaki kepçelere su taşır. Dolan kepçenin ağırlığı bırakma anını belirler.","Feeds the scoops on the right. The weight of the filled scoop determines the release."),
    .16,brass,[0,1,11],0,["base","wheel"],
    [pendulum?T("9,94 cm merkez aralığı işaretle.","Mark 9.94 cm between centres."):T("3 cm oluk katla.","Fold a 3 cm chute."),
      pendulum?T("Alt uca kâğıt disk yapıştır.","Glue a paper disc at the lower end."):T("Akış için mavi şerit ekle.","Add a blue strip for the flow."),
      T("Üst kayda tuttur.","Attach to the upper rail.")],
    T("Çarkın önünde açıklık bırak.","Leave clearance in front of the wheel."),()=>{
      if(pendulum) {
        const g=group(disc(.23,2.8,iron,0,0,-1.4),box(.16,9.94,.15,brass,0,-4.97),
          disc(1,.42,brass,0,-9.94,0),disc(.36,.25,bronze,0,0,.1));
        g.position.set(0,13.35,1.6);return g;
      }
      return group(box(3,.52,1.8,bronze,3.8,13.35,-.3),box(2.9,.09,.6,0x3388b5,3.8,13.65),
        cylinder(.12,2.67,0x3388b5,3.5,11.76));
    });
  if(!pendulum) add("catch",T("Durdurma kolu","Stop lever"),T("Dolum bitince çarkın yolunu kısa süre açar.","Briefly opens the path after a fill."),
    .07,iron,[4,2,0],0,["base","wheel"],
    [T("2 cm şerit kes.","Cut a 2 cm strip."),T("Ucu kıvır.","Bend the tip."),T("Sağ dikmeye yasla.","Rest it against the right post.")],
    T("Uç kepçelere bakar.","Tip faces the scoops."),()=>group(box(.56,.48,1.6,iron,5.1,7,-.4),box(.64,.25,.5,brass,4.76,7,0)));
  parts.find(p=>p.id==="wheel").without=T("Çarkı yerine tak.","Refit the wheel.");
  function pose(n){
    const s=tickAt(n,pendulum);
    joints.wheel.rotation.z=-s.angle;
    if(pendulum) joints.control.rotation.z=s.swing;
    else joints.catch.position.x=s.lift;
  }
  return {title,parts,pose,outFirst:{axle:["wheel","control"],wheel:["control"]},
    outDir(id){if(["control","wheel","axle"].includes(id))return {dir:new Vector3(0,0,1),dist:8};},
    note:pendulum?T("1/10 ölçekli sarkaç ve örnek 30 diş. Küçük açı yaklaşımı kullanılır. Ağırlık ve çapa bağlantısı gösterilmez.",
      "One-tenth scale pendulum with a sample 30-tooth wheel. Small-angle approximation. Drive weight and anchor linkage omitted."):
      T("36 kepçeli çarkın adımları gösterilir. Su debisi ve kuledeki üst aktarmalar modellenmedi. Kilit hareketi şematiktir.",
      "Steps of a 36-scoop wheel. Flow rate and upper tower gearing are omitted. The stop motion is schematic."),
    motions:[{name:T("Adımla","Step"),duration:8,apply(t){pose(4*t);}}]};
}
