import { Vector3 } from "three";
import { profiles, execute } from "../early.js";
import { TAU, group, box, cylinder, wood, bronze, iron, brass, ink, workbench } from "./mechanics.js";

const paper=0xf0dbab, enamel=0x38665e;
function face(r,h,c,x,y,z){
  const m=cylinder(r,h,c,x,y,z);m.rotation.x=Math.PI/2;return m;
}
export function forModel(id) {
  const spec=profiles[id];
  return {content(lang){
    const T=(tr,en)=>lang==="en"?en:tr;
    const title=spec.title;
    const {parts,joints,add}=workbench(lang,title,T("Karton, kâğıt, boyalı boncuk ve tutkal","Card, paper, painted beads and glue"));
    const card=spec.feed==="card",switches=spec.feed==="switch",dial=spec.display==="dial",crt=spec.display==="crt";
    const labels=[spec.input,spec.core,spec.output].map(p=>T(...p));
    const ids=["input","core","output"];
    add("base",T("Deney tablası","Demonstration bed"),T("Üç bölümü soldan sağa izle.","Follow the three sections from left to right.")+" "+labels.join(" → ")+".",
      .95,wood,[0,0,0],4,ids,
      [T("22 × 9 cm tabla kes.","Cut a 22 × 9 cm plate."),T("7 cm aralıklı üç merkez çiz.","Mark three centres 7 cm apart."),T("Ayakları işaretlere yapıştır.","Glue the feet to the marks.")],
      T("Giriş solda kalır.","Input goes on the left."),
      ()=>group(box(22,.8,9,wood,0,.4),...[-7,0,7].map(x=>box(5.6,.35,5.2,iron,x,.975))));
    add("input",labels[0],T(...spec.steps),
      .14,bronze,[-5,2,0],1,["base","core"],
      [T("6 × 6 cm okuyucu tabanı yap.","Make a 6 × 6 cm reader bed."),
        switches?T("Dört anahtarı sırala.","Arrange four switches."):card?T("Dört sütunlu kart hazırla.","Prepare a four-column card."):T("İki makara arasına şerit sar.","Wind a strip between two spools."),
        T("Sol ayağa yapıştır.","Glue it to the left foot.")],
      T("Ortadaki dört işaret görünür kalmalı.","Keep the four central marks visible."),()=>{
        const g=group(box(6,1.05,6,enamel,0,1.675));
        g.add(box(5.2,.12,card?4.4:2.5,paper,0,2.26));
        if(!card&&!switches)for(const z of [-2,2]){
          const reel=cylinder(.68,5.3,bronze,0,2.88,z);reel.rotation.z=Math.PI/2;g.add(reel);
          for(const x of [-2.76,2.76]){
            const rim=cylinder(.83,.22,iron,x,2.88,z);rim.rotation.z=Math.PI/2;g.add(rim);
          }
        }
        for(let i=0;i<4;i++)g.add(switches?box(.6,.48,1.35,iron,(i-1.5)*1.12,2.56):cylinder(.27,.05,ink,(i-1.5)*1.12,2.345));
        g.position.x=-7;return g;
      });
    add("core",labels[1],T(...spec.explanation),
      .36,enamel,[0,7,0],2,["base","input","output"],
      [T("6 cm genişliğinde kutu katla.","Fold a 6 cm wide box."),T("Ön yüzde iki sıra işaretle.","Mark two rows on the front."),
        T("Kutu tabanını orta ayağa bağla.","Attach the box to the middle foot.")],
      T("Öğretim maketi elektriksizdir.","The classroom replica uses no electricity."),()=>{
        const g=group(box(6,.65,5.6,enamel,0,1.475),box(6,5.4,1.1,iron,0,4.5,-1.9));
        for(let i=0;i<8;i++){
          const x=1.35*(i%4-1.5),y=3.12+2.45*Math.floor(i/4);
          if(spec.logic==="pins")g.add(box(.89,.25,2.7,bronze,x,y+.68),cylinder(.13,1.28,brass,x,y,1.1));
          else if(spec.logic==="relay")g.add(box(1.02,1.85,1.8,ink,x,y,-.45),face(.36,.82,bronze,x,y,.84),box(.94,.12,1.48,brass,x,y+.72,.74));
          else g.add(box(1.14,.34,2,bronze,x,y-.8,-.35),cylinder(.43,1.54,0x885445,x,y+.14,.02),cylinder(.28,.19,brass,x,y+.98,.02));
        }
        return g;
      });
    add("output",labels[2],dial?T("Bir tam tur on birimdir. Çizginin yönünü oku.","One revolution is ten counts. Follow the hand."):
      T("Soldan sağa ağırlıklar 16, 8, 4, 2 ve 1. Yananları topla.","Weights from left to right are 16, 8, 4, 2 and 1. Add the lit positions."),
      .21,enamel,[5,2,0],1,["base","core"],
      [T("6 cm kutu yap.","Make a 6 cm box."),crt?T("Beş iz çiz.","Draw five traces."):dial?T("On eşit çizgi koy.","Draw ten equal marks."):T("Beş boncuğu sırala.","Arrange five beads."),
        T("Sağ ayağa sabitle.","Fasten to the right foot.")],
      T("Gösterge öne bakar.","Indicator faces forward."),()=>{
        const g=group(box(6,5.8,3.6,enamel,0,4.05));
        if(dial){
          g.add(face(2.48,.24,brass,0,4.1,1.92),face(2.24,.09,paper,0,4.1,2.085));
          for(let i=0;i<10;i++){
            const a=i*TAU/10;
            const tick=box(.09,.36,.06,ink,2*Math.sin(a),4.1+2*Math.cos(a),2.16);
            tick.rotation.z=-a;g.add(tick);
          }
          const hand=group(box(.13,1.75,.08,ink,0,.875),face(.18,.12,bronze,0,0,0));
          hand.position.set(0,4.1,2.23);g.add(hand);
        }else{
          g.add(box(5.6,1.6,.2,ink,0,4.8,1.9));
          for(let i=0;i<5;i++)g.add(crt?box(.67,.18,.14,brass,(i-2)*1.04,4.8,2.07):face(.38,.2,brass,(i-2)*1.04,4.8,2.1));
        }
        g.position.x=7;return g;
      });
    parts.find(p=>p.id==="core").without=T("İşlem için orta birimi tak.","Refit the centre unit to process input.");
    function pose(n,active=true){
      const value=active?execute(id,n).value:0;
      joints.input.children.slice(-4).forEach((m,i)=>{
        const bit=n&(8>>i);
        m.material.color.set(bit?ink:0xc2b794);
        if(switches)m.position.z=bit?-.45:.45;
      });
      if(dial)joints.output.children.at(-1).rotation.z=-value*TAU/10;
      else joints.output.children.slice(-5).forEach((m,i)=>{
        const on=value&(16>>i);
        m.material.color.set(on?(crt?0x5aff99:0xffca54):0x45423c);
        m.material.emissive.set(on?(crt?0x48ed84:0xe29a26):0);
      });
    }
    return {title,parts,pose,note:T(...spec.note)+" "+T("Ölçüler ve kütleler masa maketine aittir.","Dimensions and masses describe the desk model."),
      outDir(part){return {dir:new Vector3(part==="input"?-1:part==="output"?1:0,1,0).normalize(),dist:6};},
      motions:[{name:T("İşle","Process"),duration:6,apply(t){pose(Math.round(spec.example*t));}}]};
  }};
}
