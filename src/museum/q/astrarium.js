import { TAU, group, box, cylinder, gear, wood, bronze, brass, iron, workbench } from "./mechanics.js";

const teeth=[36,24,48];
export function dialsAt(n) {
  return teeth.map((z,i)=>(i===1?1:-1)*n*teeth[1]/z);
}
export function content(lang) {
  const T=(tr,en)=>lang==="en"?en:tr;
  const title=T("De Dondi Astrarium","De Dondi’s Astrarium");
  const {parts,joints,add}=workbench(lang,title,T("Karton, perçinler, kalem ve tutkal","Card, split pins, pencil and glue"));
  const mod=.18, x=[-5.4,0,6.48], ids=["fast","driver","slow"];
  add("base",T("Kadran tablası","Dial plate"),T("Ortadaki mil iki ayrı göstergeye hareket verir.","The central shaft drives two separate indicators."),
    .82,wood,[0,0,0],4,ids,
    [T("22 × 11 cm tabla kes.","Cut a 22 × 11 cm plate."),T("Soldan 4,1, 9,5 ve 15,98 cm işaretle.","Mark 4.1, 9.5 and 15.98 cm from the left."),T("Yatakları yapıştır.","Glue on the bearings.")],
    T("Üç merkez aynı doğru üzerinde.","The three centres are on one line."),
    ()=>{
      const g=group(box(22,.8,11,wood,1.5,.4),...x.map(a=>cylinder(.53,.42,iron,a,1.01)));
      for(const i of [0,2])for(let j=0;j<12;j++){
        const a=TAU*j/12,r=teeth[i]*mod/2+.63;
        const tick=box(.09,.08,j%3===0?.55:.26,brass,x[i]+r*Math.sin(a),.84,-r*Math.cos(a));
        tick.rotation.y=-a;g.add(tick);
      }
      return g;
    });
  const labels=[T("Hızlı gösterge","Fast dial"),T("Ortak giriş","Common input"),T("Yavaş gösterge","Slow dial")];
  const notes=[T("Üç giriş turunda iki tur döner.","Turns twice per three input turns."),
    T("Her turda iki çıkışa da 24 diş aktarır.","Passes 24 teeth to each output on every turn."),
    T("İki giriş turunda bir tur döner.","Turns once per two input turns.")];
  ids.forEach((id,i)=>{
    const z=teeth[i],r=z*mod/2,c=[0x579da3,brass,bronze][i];
    add(id,labels[i]+" · "+z,notes[i],.005*z,c,[0,4+i,0],1,
      i===1?["base","fast","slow","knob"]:["base","driver"],
      [T("Bölüm dairesi çapı ","Pitch diameter ")+(2*r).toFixed(2)+" cm.",
        T("Eşit aralıklı diş sayısı ","Equally spaced teeth ")+z+".",T("Çarkı yatağa tak.","Seat the gear on the bearing.")],
      T("Çizgi başlangıçta tepeye bakar.","The line starts at twelve o’clock."),()=>{
        const g=group(gear(z,mod,1.22,i===1?0:.5,c),cylinder(.49,.36,iron,0,1.72),
          box(.15,.09,r-.1,iron,0,1.585,-(r-.1)/2));
        g.position.x=x[i];return g;
      });
  });
  add("knob",T("Çevirme düğmesi","Turning knob"),T("İki göstergeyi tek bir zaman ekseninde ilerletir.","Advances both indicators along one time axis."),
    .06,wood,[0,8,0],0,["driver"],
    [T("1 cm çaplı tüp al.","Use a 1 cm tube."),T("Üstüne çizgi çek.","Mark the top."),T("Orta mile bağla.","Fix it to the middle shaft.")],
    T("İki gösterge de girişin tersine döner.","Both hands turn opposite the input."),
    ()=>group(cylinder(.5,.8,wood,0,2.3),box(.12,.06,.45,brass,0,2.73,-.225)));
  parts.find(p=>p.id==="slow").without=T("Yavaş göstergeyi tak.","Fit the slow dial.");
  function pose(n){
    dialsAt(n).forEach((r,i)=>{joints[ids[i]].rotation.y=-r*TAU;});
    joints.knob.rotation.y=joints.driver.rotation.y;
  }
  return {title,parts,pose,outFirst:{driver:["knob"]},
    note:T("İki farklı hız için dairesel öğretim çarkları kullanıldı. Asıl saatin oval dişlileri ve gök konumları hesaplanmaz.",
      "Round teaching gears demonstrate two rates. The original oval wheels and celestial positions are omitted."),
    motions:[{name:T("Çevir","Turn"),duration:6,apply(t){pose(t);}}]};
}
