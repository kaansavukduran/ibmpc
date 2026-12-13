// A flat teaching layout for parallel spur trains. For the mill, the axes are
// shown parallel to isolate the speed ratio from the original right-angle drive.
import { TAU, group, box, cylinder, gear, wood, brass, bronze, iron, workbench } from "./mechanics.js";

export function train(teeth,mod=0.2) {
  const length=teeth.reduce((n,z)=>n+z*mod,0);
  let edge=-length/2;
  return teeth.map((z,i)=>{
    const x=edge+z*mod/2;
    edge+=z*mod;
    return {teeth:z,x,turns:(i%2?-1:1)*teeth[0]/z};
  });
}
/** @param {string} lang @param {boolean} [mill] @param {number[] | null} [custom] */
export function content(lang,mill=false,custom=null) {
  const T=(tr,en)=>lang==="en"?en:tr;
  const title=custom?T("Dişli tezgâhı","Gear bench"):mill?T("Vitruvius su değirmeni","Vitruvian water mill"):T("İlk dişli çarklar","The first gears");
  const {parts,joints,add}=workbench(lang,title,T("Karton, kâğıt perçin, kalem ve tutkal","Card, split pins, pencil and glue"));
  const mod=custom?0.3:mill?0.15:0.2;
  const wheels=train(custom ?? (mill?[60,12]:[36,20,12]),mod);
  const ids=wheels.map((_,i)=>i===0?"driver":i===wheels.length-1?"output":i===1?"idler":"idler"+i);
  const width=custom?2+custom.reduce((s,z)=>s+z*mod,0):16;
  const h=mill?3.35:1.05;
  const diameter=custom?Math.max(...custom)*mod:mill?10:8;
  add("base",T("Mil yatağı","Bearing plate"),T("Tabla milleri doğru aralıkta tutar. Böylece dişler birbirine takılmadan kavraşır.","The plate holds the shafts at the right spacing so the teeth mesh without binding."),
    0.58,wood,[0,0,0],4,ids,
    [T("Tabla ölçüleri ","Plate dimensions ")+width.toFixed(1)+" × "+(diameter+2).toFixed(1)+" cm.",
      T("Soldan mil konumları ","Shaft positions from left ")+wheels.map(w=>(width/2+w.x).toFixed(2)).join(" · ")+" cm.",
      T("İşaretlerin üzerine yatakları yapıştır.","Glue the bearing seats over the marks.")],
    T("Miller aynı doğru üzerinde olmalı.","The shafts should be collinear."),
    ()=>group(box(width,0.8,diameter+2,wood,0,0.4),...wheels.map(w=>cylinder(0.45,0.25,iron,w.x,0.925))));
  if(mill) {
    add("wheel",T("Su çarkı","Water wheel"),T("Paletlerin üzerindeki akış, büyük çarkın milini döndürür.","Flow over the paddles turns the large gear shaft."),
      0.25,bronze,[0,3,0],3,["base","driver"],
      [T("8 cm çaplı bir disk kes.","Cut an 8 cm disc."),T("Çevreye 12 palet yapıştır.","Glue 12 paddles to the rim."),T("Sol yatak üzerine oturt.","Fit it on the left bearing.")],
      T("Paletler tablaya sürtmemeli.","Paddles should clear the bed."),
      ()=>{
        const g=group(cylinder(0.43,2.3,iron,0,2.2),cylinder(4,0.4,wood,0,2.15));
        for(let i=0;i<12;i++) {
          const a=TAU*i/12;
          const blade=box(0.88,1.75,0.16,bronze,4.25*Math.cos(a),2.15,-4.25*Math.sin(a));
          blade.rotation.y=a; g.add(blade);
        }
        g.position.x=wheels[0].x;
        return g;
      });
  }
  wheels.forEach(({x,teeth},i)=>{
    const id=ids[i];
    const name=id==="driver"?T("Sürücü","Driver"):id.startsWith("idler")?T("Ara dişli ","Idler ")+i:T("Çıkış","Output");
    const text=id==="driver"?T("Her turda diş sayısı kadar adım aktarır.","Each turn transmits one step per tooth."):
      id.startsWith("idler")?T("Bir defa daha yönü tersine çevirir. Toplam oranı değiştirmez.","Adds a second reversal while keeping the overall speed ratio."):
      T("Aktarılan diş sayısı aynı olduğundan küçük çark daha hızlı döner.","The smaller wheel turns faster because the same number of teeth pass.");
    const color=i===0?brass:id==="output"&&!mill?0x388675:bronze;
    const joins=[id==="driver"&&mill?"wheel":"base",...ids.filter((_,j)=>Math.abs(i-j)===1)];
    if (id==="output" && mill) joins.push("stone");
    if (id==="driver" && !mill) joins.push("handle");
    add(id,name+" · "+teeth,text,teeth*0.004,color,[0,5+i,0],2,joins,
      [T("Bölüm dairesi çapı ","Pitch diameter ")+(teeth*mod).toFixed(1)+" cm.",
        T("Çevreyi şu sayıda eşit adıma böl ","Divide into this many equal pitches ")+teeth+".",
        T("Dişleri kesip mile oturt.","Cut the teeth and seat it on the shaft.")],
      T("Komşu çark karşı yöne dönmeli.","The neighbouring wheel should turn the other way."),
      ()=>{
        const g=group(gear(teeth,mod,h,i%2?0.5:0,color),cylinder(0.42,0.32,iron,0,h+0.48),
          cylinder(0.11,0.08,iron,teeth*mod*0.42,h+0.36));
        if(mill && id==="output") g.add(cylinder(0.36,2.3,iron,0,2.2));
        g.position.x=x;
        return g;
      });
  });
  if(mill) {
    add("stone",T("Değirmen taşı","Millstone"),T("Küçük dişli ile aynı milde döner.","Shares the shaft of the pinion."),
      0.18,iron,[0,11,0],0,["output"],
      [T("4 cm çaplı daire kes.","Cut a 4 cm circle."),T("Dönüşü izlemek için bir çizgi çiz.","Draw a line to track its turns."),T("Sağ milin üstüne tak.","Attach to the right shaft.")],
      T("Su çarkı bir turda taşı beş tur döndürür.","One wheel turn gives five stone turns."),
      ()=>{ const g=group(cylinder(2,0.6,iron,0,h+0.94),box(1.8,0.06,0.15,brass,0.9,h+1.27)); g.position.x=wheels[1].x; return g; });
  } else {
    add("handle",T("Çevirme kolu","Handle"),T("Elinle çevirdiğin bu kol ilk dişliyi döndürür. Tutamak her turda başlangıç noktasına döner.","Turning the handle drives the first gear. The grip returns to its starting point once per turn."),
      0.05,iron,[0,10,0],0,["driver"],
      [T("2 cm kol kes.","Cut a 2 cm arm."),T("Uca bir tutamak ekle.","Add a grip to the tip."),T("Sürücüye sabitle.","Attach to the driver.")],
      T("Kol ve sürücü birlikte döner.","The arm and driver should turn together."),
      ()=>{const g=group(box(2,0.2,0.4,iron,0.8,h+0.74),cylinder(0.27,0.7,wood,1.6,h+1.19));g.position.x=wheels[0].x;return g;});
  }
  parts.at(-1).without=mill?T("Taşı yerine tak.","Refit the stone."):T("Kolu yeniden tak.","Refit the handle.");
  function pose(turns) {
    wheels.forEach((w,i)=>{joints[ids[i]].rotation.y=-TAU*w.turns*turns;});
    if(mill) {
      joints.wheel.rotation.y=joints.driver.rotation.y;
      joints.stone.rotation.y=joints.output.rotation.y;
    } else joints.handle.rotation.y=joints.driver.rotation.y;
  }
  return {title,parts,pose,outFirst:mill?{wheel:["driver","stone"],driver:["stone"],output:["stone"]}:{driver:["handle"]},
    note:custom?T("Ders çarkları, modül 3 mm. Sürtünme ve diş boşluğu hesaba katılmaz. Diş sayıları ",
      "Teaching gears with a 3 mm module. Friction and backlash are omitted. Teeth ")+custom.join(" → "):mill?T("Öğretim için eksenler paralel yerleştirildi. Gerçek değirmende akış ve dik açılı aktarım bulunur. 60/12 örnek orandır.","Axes laid parallel for teaching. An actual mill involves water flow and a right-angle drive. 60/12 is illustrative."):
      T("Modelde diş profilleri basitleştirildi. 36, 20 ve 12 diş ders için seçildi.","Simplified tooth profiles. The counts 36, 20 and 12 are teaching choices."),
    motions:[{name:T("Çevir","Turn"),duration:8,apply(t){pose(t);}}]};
}
