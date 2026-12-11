import { Shape, ExtrudeGeometry } from "three";
import { genevaFn } from "../pre/engine/solve.ts";
import { GENEVA_C, GENEVA_PIN } from "../pre/engine/model.ts";
import { TAU, group, box, cylinder, solid, gear, wood, brass, bronze, iron, workbench } from "./mechanics.js";

// The input makes one turn in 24 subdivisions. Start in the dwell between slots.
export function genevaAt(n){
  const input=TAU*n/24, driver=Math.PI-3*input;
  const output=genevaFn(driver);
  return {input,driver,output,steps:(output+Math.PI/4)/(Math.PI/2)};
}
const r=GENEVA_PIN/6, c=GENEVA_C/6;
function cross(){
  const outline=new Shape();
  for(let i=0;i<4;i++){
    const a=i*TAU/4;
    for(const [x,z] of [[.92,-.26],[.92,.26],[2.85,.26],[2.85,.55],[1.55,1.55],[.55,2.85],[.26,2.85]]){
      const u=x*Math.cos(a)-z*Math.sin(a),v=x*Math.sin(a)+z*Math.cos(a);
      if(!i&&z<0)outline.moveTo(u,v);else outline.lineTo(u,v);
    }
  }
  outline.closePath();
  const mesh=new ExtrudeGeometry(outline,{depth:.35,bevelEnabled:false});
  mesh.rotateX(-Math.PI/2);
  return solid(mesh,bronze,0,2.52,0);
}
export function content(lang) {
  const T=(tr,en)=>lang==="en"?en:tr;
  const title=T("Malta haçı","Geneva drive");
  const {parts,joints,add}=workbench(lang,title,T("Karton, çubuk, perçin ve tutkal","Card, dowels, split pins and glue"));
  const left=-5.12;
  add("base",T("Üç yataklı tabla","Three-bearing stand"),T("Pim ve çark merkezlerinin arası pim yarıçapının √2 katıdır.","Pin and wheel centres are separated by √2 times the crank radius."),
    .92,wood,[0,0,0],4,["input","pinion","cross"],
    [T("19 × 10 cm tabla kes.","Cut a 19 × 10 cm plate."),T("Merkezden sola 5,12 cm, sağa 4,24 cm işaretle.","Mark 5.12 cm left and 4.24 cm right of centre."),T("Yatakları bağla.","Attach the bearings.")],
    T("Pim düzlemi çarkla aynı yükseklikte.","Pin reaches the slot plane."),
    ()=>group(box(19,.8,10,wood,0,.4),cylinder(.45,.4,iron,left,1),cylinder(.45,.4,iron,0,1),cylinder(.49,1.72,iron,c,1.66)));
  for(const [i,z] of [48,16].entries()){
    add(i?"pinion":"input",i?T("Pinyon","Pinion"):T("Giriş çarkı","Input gear"),
      i?T("Her giriş turunda üç ters tur yapar.","Makes three reverse turns per input turn."):T("48 diş, pinyona üç kez 16 diş aktarır.","Passes three sets of 16 teeth to the pinion."),
      z*.004,brass,[0,4,0],2,i?["base","input","pin"]:["base","pinion"],
      [T("Bölüm çapı ","Pitch diameter ")+(z*.16).toFixed(2)+" cm.",T("Diş sayısı ","Teeth ")+z+".",T("Mil üzerine tak.","Mount on the shaft.")],
      T("İki çark ters döner.","The gears turn opposite ways."),()=>{
        const g=group(gear(z,.16,1.2,i/2,brass),cylinder(.33,.42,iron,0,1.73),box(.12,.06,z*.07,iron,0,1.55,-z*.035));
        g.position.x=i?0:left;return g;
      });
  }
  add("pin",T("Sürücü pimi","Drive pin"),T("Pim yuvaya girdiği sürede çıkış çarkını çevirir.","Turns the output wheel while it is inside a slot."),
    .07,iron,[0,6,0],1,["pinion","cross"],
    [T("3 cm kol kes.","Cut a 3 cm arm."),T("Uca 3 mm çaplı pim yerleştir.","Fit a 3 mm pin at the tip."),T("Pinyona bağla.","Attach to the pinion.")],
    T("Pim, yuva kenarlarına sürtmez.","Pin clears the slot edges."),
    ()=>group(box(r+.4,.3,.47,iron,r/2,2.09),cylinder(.15,.9,brass,r,2.65)));
  add("cross",T("Dört yuvalı haç","Four-slot wheel"),T("Pim çıkınca çark bir sonraki geçişe kadar bekler.","When the pin leaves the slot the wheel dwells until the next pass."),
    .14,bronze,[0,10,0],0,["base","pin"],
    [T("5,8 cm çaplı disk al.","Take a 5.8 cm disc."),T("90° arayla 5,2 mm genişlikte dört yarık kes.","Cut four 5.2 mm slots at 90° intervals."),T("Sağ mile oturt.","Fit to the right shaft.")],
    T("Bir pim turu bir çeyrek tur verir.","One pin turn gives a quarter turn."),()=>{
      const g=group(cross(),cylinder(.49,.25,iron,0,2.995),cylinder(.18,.08,brass,1,2.91,1));
      g.position.x=c;return g;
    });
  parts.at(-1).without=T("Haçı tak.","Refit the slotted wheel.");
  function pose(n){
    const {input,driver,output}=genevaAt(n);
    joints.input.rotation.y=input;
    joints.pinion.rotation.y=driver-Math.PI;
    joints.pin.rotation.y=driver;
    joints.cross.rotation.y=output;
  }
  return {title,parts,pose,outFirst:{pinion:["cross","pin"],pin:["cross"]},
    note:T("48/16 ara aktarımı ve dört yuvalı örnek. Beklemede kilit diski gösterilmez. İlk kullanım tarihi belirsiz.",
      "48/16 gear pair and four slots. The locking disc is omitted during dwell. The date of first use is uncertain."),
    motions:[{name:T("Adımla","Step"),duration:9,apply(t){pose(24*t);}}]};
}
