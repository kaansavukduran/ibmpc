// A one-digit cutaway shared by four calculators. The register wheel shows
// the digit in the active column, with the complete carry in the readout.
import { DEVICES } from "../catalog.js";
import { drumTeethEngaged, multiplyPlan } from "../pre/engine/masterpieces.ts";
import { TAU, group, box, cylinder, gear, wood, bronze, brass, iron, workbench } from "./mechanics.js";

const settings = { leibniz:7, arithmometer:5, odhner:3, curta:9 };
const multiplier = 23;
export const models = Object.keys(settings);
export function reckoning(id,n) {
  const k = drumTeethEngaged(settings[id]);
  const {plan,turns} = multiplyPlan(k,multiplier);
  const ones = plan[0].turns;
  // Position 4 shifts the register without a crank revolution.
  const revolutions = Math.min(n,ones) + Math.max(0,n-ones-1);
  const total = Math.min(n,ones)*k + Math.max(0,n-ones-1)*k*10;
  return { k, total, turns, revolutions, shift:Math.min(1,Math.max(0,n-ones)) };
}

function drive(pinwheel,k,finish) {
  const rotor = group(cylinder(0.42,4.2,iron,0,3),cylinder(1.65,pinwheel?0.85:3.95,finish,0,2.975));
  for(let i=0;i<9;i++) {
    const a = TAU*(i+1)/16;
    const height = pinwheel ? 0.32 : (9-i)*0.4;
    const r = pinwheel && i>=k ? 1.42 : 1.81;
    const tooth = box(0.36,height,0.22,i<k ? brass : iron,r*Math.cos(a),pinwheel?2.975:1.1+height/2,-r*Math.sin(a));
    tooth.rotation.y = a;
    rotor.add(tooth);
  }
  return rotor;
}

export function forModel(id) {
  const meta = DEVICES.find(d=>d.id===id);
  if (!meta || !models.includes(id)) throw new Error("Unknown calculator "+id);
  return { content:lang=>content(lang,meta) };
}
function content(lang,meta) {
  const {id,year} = meta;
  const T = (tr,en) => lang==="en" ? en : tr;
  const title = T(meta.name,meta.nameEn)+" · "+year;
  const pin = id==="odhner", compact = id==="curta";
  const {k} = reckoning(id,0);
  const finish = { leibniz:bronze, arithmometer:0x347765, odhner:iron, curta:0x30363b }[id];
  const driveId = pin ? "pinwheel" : "drum";
  const {parts,joints,add} = workbench(lang,title,T("Mukavva, kâğıt şerit, tahta çubuk ve tutkal","Card, paper strip, dowels and glue"));
  add("base",T("Hesap tablası","Reckoner bed"),T("İki milin aralığını ve basamak yolunu sabit tutar.","Maintains the shaft spacing and the carriage track."),
    0.45,wood,[0,0,0],4,[driveId,"register","carriage"],
    [T("10 × 9 cm tabla kes.","Cut a 10 × 9 cm bed."),T("3,55 cm aralıklı iki nokta işaretle.","Mark two points 3.55 cm apart."),T("İki dik mili ve ön rayı tablaya sabitle.","Fix the two shafts and front rail to the bed.")],
    T("Mil merkezlerini aynı çizgide tut.","Check the shafts share a centreline."),
    ()=>group(box(10,0.6,9,compact?iron:wood,0,0.3),...[-1.3,2.25].map(x=>cylinder(0.72,0.3,bronze,x,0.75)),
      box(7,0.3,1,iron,0,0.75,3.15),...[-1,1].map(x=>box(0.12,0.05,0.48,brass,x,0.625,3.96))));
  add(driveId,pin?T("Pimli çark","Pinwheel"):compact?T("Merkez tambur","Central drum"):T("Kademeli tambur","Stepped drum"),
    pin?T("Dokuz pimden yalnız seçilenler dışarı çıkar.","Only the selected pins project from the nine positions."):
      T("Farklı boydaki dokuz dişten yalnız sayaç yüksekliğine ulaşanlar sayılır.","Of nine teeth of unequal length, only those reaching the counter height are counted."),
    0.22,finish,[-4,4,0],2,["base","crank","register"],
    [T("3,3 cm çaplı silindir yap.","Make a cylinder 3.3 cm across."),
      pin?T("Çevresine dokuz delik açıp üç pim çıkar.","Pierce nine holes and extend three pins."):T("4 mm aralıkla kısalan dokuz şerit yapıştır.","Glue on nine strips decreasing in length by 4 mm each."),
      T("Sol mile tak ve serbest dönüşü dene.","Mount on the left shaft and check free rotation.")],
    T("Bir turdaki etkin diş sayısı ","Active teeth per turn ")+k,
    ()=>drive(pin,k,finish));
  add("register",T("Sayaç çarkı","Counter wheel"),T("Geçen her etkin diş, sayacı onda bir tur ilerletir.","Each active tooth advances the counter one tenth of a turn."),
    0.12,0x498e86,[4,4,0],2,[driveId,"base"],
    [T("On dilimli bir disk kes.","Cut a disc with ten sectors."),T("İlk dilime işaret koy.","Mark the first sector."),T("Sağ mile etkin dişler düzeyinde geçir.","Fit to the right shaft at the level of the active teeth.")],
    T("On adımda başa döner.","Ten steps return it to the start."),
    ()=>{
      const h = pin ? 2.815 : 1.14+(9-k)*0.4;
      return group(cylinder(0.26,4.45,iron,0,3.125),gear(10,0.25,h,0.5,0x498e86),cylinder(0.12,0.12,brass,0,h+0.38,0.95));
    });
  add("carriage",T("Basamak taşıyıcısı","Place carriage"),T("Soldaki işaret onlar, sağdaki birler basamağını seçer.","The left mark selects tens and the right mark selects units."),
    0.08,bronze,[0,2,4],1,["base"],
    [T("2 cm genişliğinde bir sürgü kes.","Cut a 2 cm slider."),T("Uca bir işaret çiz.","Draw an index near the front."),T("Sürgüyü ön rayın üzerine oturt.","Place it on the front track.")],
    T("İşaretler arası 2 cm.","The two marks are 2 cm apart."),
    ()=>group(box(2,0.45,1,bronze,0,1.125,3.15),box(0.18,0.09,0.88,brass,0,1.395,3.15)));
  add("crank",T("Çevirme kolu","Crank"),T("Her tam tur, seçilen sayıyı etkin basamağa bir kez ekler.","Each revolution adds the setting once at the selected place."),
    0.07,brass,[0,8,0],0,[driveId],
    [T("3 cm uzunluğunda kol kes.","Cut a 3 cm arm."),T("Dış uca tutamak ekle.","Add a handle at the outer end."),T("İç ucu sürücü mile sabitle.","Fasten the inner end to the driving shaft.")],
    T("Tur sonunda kol başlangıca döner.","The handle returns to the start after a turn."),
    ()=>group(box(2.9,0.35,0.55,brass,1.2,5.275),cylinder(0.3,1.1,finish,2.35,6)));
  parts.at(-1).without = T("Sayı eklemek için çevirme kolunu tak.","Replace the crank to add a number.");
  function pose(n) {
    const {shift,revolutions:r} = reckoning(id,n);
    for(const key of [driveId,"crank"]) {
      joints[key].position.x = -1.3;
      joints[key].rotation.y = -TAU*r;
    }
    joints.carriage.position.x = 1-2*shift;
    joints.register.position.x = 2.25;
    const whole = Math.floor(r);
    const passed = Math.max(0,Math.min(k,(r-whole)*16-0.5));
    joints.register.rotation.y = TAU*(k*whole+passed)/10;
  }
  return { title,parts,pose,outFirst:{[driveId]:["crank"],register:["crank"]},
    note:T("Tek haneli ders maketi. Dişler arasındaki boşluk görünür bırakıldı. Taşıma ve basamak seçimi hesaplanır. Özgün kasa ve çıkarma düzeneği gösterilmiyor.",
      "Single-digit teaching model with visible clearance between teeth. Carry and place selection are computed. The original case and subtraction mechanism are omitted."),
    motions:[{name:T("Bir tur","One turn"),duration:6,apply(t){pose(t);} }] };
}
