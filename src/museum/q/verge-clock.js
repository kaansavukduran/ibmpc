import { TAU, group, box, cylinder, gear, iron, brass, bronze, wood, workbench } from "./mechanics.js";

// Compound reduction. Both wheels on the middle arbor have the same angle.
export function hourTrain(n) {
  const middle=-n*12/36;
  return [n,middle,-middle*12/48];
}
export function content(lang) {
  const T=(tr,en)=>lang==="en"?en:tr;
  const title=T("Verge-foliot kule saati","Verge-and-foliot tower clock");
  const {parts,joints,add}=workbench(lang,title,T("Karton, perçin, çubuk ve tutkal","Card, split pins, dowel and glue"));
  const x=[-6,-1.2,4.8], ids=["drive","middle","hour"];
  add("base",T("Yatak tablası","Bearing plate"),T("İki dişli çifti farklı yüksekliklerde çalışır.","The two gear pairs work at different heights."),
    .85,wood,[0,0,0],4,ids,
    [T("22 × 12 cm taban kes.","Cut a 22 × 12 cm plate."),T("Soldan 5, 9,8 ve 15,8 cm ölç.","Measure 5, 9.8 and 15.8 cm from the left."),T("Mil yuvalarını tak.","Mount the bearing seats.")],
    T("Merkezler arası 4,8 ve 6 cm.","The centre distances are 4.8 and 6 cm."),
    ()=>group(box(22,.8,12,wood,0,.4),...x.map(a=>cylinder(.42,.4,iron,a,1))));
  const names=[T("Giriş pinyonu","Input pinion"),T("Bileşik mil","Compound shaft"),T("Akrep çarkı","Hour wheel")];
  const notes=[T("Saatte bir kez dönen örnek giriş.","Sample input of one turn per hour."),
    T("36 dişli çarkla üstündeki 12 dişli pinyon birlikte döner.","The 36-tooth gear and its 12-tooth pinion turn as one."),
    T("İkinci kavrama hızı tekrar düşürür ve ilk yönü geri getirir.","The second mesh slows the motion again and restores the original direction.")];
  ids.forEach((id,i)=>{
    const z=[12,36,48][i];
    add(id,names[i],notes[i],.05+z*.004,i===1?bronze:brass,[0,i===2?7:4,0],i===2?1:2,
      ["base",...ids.filter((_,j)=>Math.abs(i-j)===1),...(i===2?["hand"]:[])],
      [T("Bölüm dairesi çapı ","Pitch diameter ")+(z*.2).toFixed(1)+" cm.",
        i===1?T("36 dişin üstüne 12 dişli pinyon sabitle.","Fit a 12-tooth pinion above the 36-tooth wheel."):T("Diş sayısı ","Tooth count ")+z+".",
        T("Mile oturt.","Fit to its shaft.")],T("Her kavrama yönü değiştirir.","Each mesh reverses direction."),()=>{
        const g=group(gear(z,.2,i===2?2.2:1.2,i===1?.5:0,i===1?bronze:brass),
          cylinder(.34,i===0?.56:1.56,iron,0,i===0?1.48:1.98),
          cylinder(.07,.06,iron,.08*z,i===2?2.55:1.55));
        if(i===1)g.add(gear(12,.2,2.2,.5,brass));
        g.position.x=x[i];return g;
      });
  });
  add("hand",T("Akrep","Hour hand"),T("On iki giriş turunda başlangıç çizgisine döner.","Returns to the starting mark after twelve input turns."),
    .04,iron,[0,10,0],0,["hour"],
    [T("4,5 cm şerit kes.","Cut a 4.5 cm strip."),T("Ucu sivrilt.","Taper the tip."),T("Büyük çarka tak.","Attach to the large wheel.")],
    T("Başlangıçta arkaya bakar.","Initially points to the rear."),()=>{
      const g=group(box(.26,.13,4.5,iron,0,2.825,-2.25));g.position.x=x[2];return g;
    });
  parts.at(-1).without=T("Akrebi tak.","Fit the hour hand.");
  function pose(n){
    hourTrain(n).forEach((r,i)=>{joints[ids[i]].rotation.y=-r*TAU;});
    joints.hand.rotation.y=joints.hour.rotation.y;
  }
  return {title,parts,pose,outFirst:{hour:["hand"],middle:["hour","hand"]},
    note:T("Kesit akrep aktarımını gösterir. Ağırlık, taç çarkı ve foliot gösterilmez. Diş sayıları ders için seçildi.",
      "Cutaway of the hour train. Weight, crown wheel and foliot omitted. Tooth counts chosen for the exercise."),
    motions:[{name:T("İlerle","Advance"),duration:6,apply(t){pose(t);}}]};
}
