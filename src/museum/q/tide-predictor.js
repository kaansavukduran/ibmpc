// Kelvin's summing principle. Five harmonic wheels with illustrative amplitudes.
// All phases start at zero. Never use these figures for navigation.
import { TIDE, tideLevel, beatPeriod } from "../pre/engine/masterpieces.ts";
import { TAU, group, box, cylinder, wood, iron, bronze, brass, workbench } from "./mechanics.js";

const amplitudes = TIDE.map(c=>c.amp);
export const beatDays = beatPeriod(TIDE[0].period,TIDE[1].period)/24;
export function tideAt(hour) {
  const terms = TIDE.map(c=>c.amp*Math.cos(TAU*hour/c.period));
  return {terms, level:tideLevel(hour,amplitudes)};
}
const frontDisc = (r,h,c,x,y,z)=>{
  const m = cylinder(r,h,c,x,y,z);
  m.rotation.x = Math.PI/2;
  return m;
};
const xOf = i => -11.25+4.8*i;
const colors = [0x357d78,bronze,iron,0x669b94,0xb5683d];
export function content(lang) {
  const T=(tr,en)=>lang==="en"?en:tr;
  const title=T("Kelvin gelgit tahmin makinesi","Kelvin’s tide predictor");
  const {parts,joints,add} = workbench(lang,title,T("Karton, kâğıt perçin, cetvel ve tutkal","Card, split pins, ruler and glue"));
  add("base",T("Sıfır çizgisi","Datum frame"),T("Beş çarkın merkezlerini aynı seviyeye yerleştirir.","Aligns the five wheel centres on the same level."),
    1.1,wood,[0,0,0],3,[...TIDE.map(c=>c.id),"sum"],
    [T("28 × 9 cm dik pano kes.","Cut a 28 × 9 cm upright board."),T("Ortaya 4,8 cm aralıklı beş işaret koy.","Mark five centres 4.8 cm apart on the midline."),T("Panoyu 8 cm derinliğinde bir tabana sabitle.","Glue the panel to a base 8 cm deep.")],
    T("Beş merkez yatay bir çizgi üzerinde olmalı.","The centres must lie on one horizontal line."),
    ()=>group(box(28,0.8,8,wood,0,0.4),box(28,9,0.5,0x334b49,0,5.3,-0.75),
      ...TIDE.map((_,i)=>frontDisc(0.52,0.5,iron,xOf(i),5.3,-0.25)),
      box(0.55,7.6,0.5,brass,11.4,5.3,-0.25),
      ...Array.from({length:7},(_,i)=>box(0.72,0.07,0.14,brass,12.4,2.3+i,-0.43))));
  const labels = T(["Ana Ay yarı günlük","Ana Güneş yarı günlük","Eliptik Ay yarı günlük","Ay ve Güneş günlük","Ana Ay günlük"],
    ["Principal lunar semidiurnal","Principal solar semidiurnal","Elliptic lunar semidiurnal","Lunisolar diurnal","Principal lunar diurnal"]);
  TIDE.forEach(({id,amp,period},i)=>{
    add(id,id+" · "+labels[i],T("Her devirde bir tam yükselme ve alçalma olur. Dönem ","Each revolution gives one rise and fall. Period ")+period+T(" saat."," hours."),
      0.12,colors[i],[0,0,4+i*0.45],1,["base","sum"],
      [T("4 cm çaplı çark kes.","Cut a 4 cm wheel."),T("Merkezden şu kadar uzağa bir pim koy ","Set a pin at this distance from the centre ")+(15*amp).toFixed(2)+" mm.",
        T("Soldan sayarak şu yatağa geçir ","Pin it to this bearing counting from the left ")+(i+1)+"."],
      T("Başlangıçta pim üstte olmalı.","At the start the pin points up."),
      ()=>{
        const g = group(frontDisc(2,0.38,colors[i],0,0,0.19),frontDisc(0.28,0.18,iron,0,0,0.47),
          box(0.11,1.5*amp,0.08,brass,0,0.75*amp,0.42),frontDisc(0.14,0.44,brass,0,1.5*amp,0.6));
        g.position.set(xOf(i),5.3,0);
        return g;
      });
  });
  add("sum",T("Toplam göstergesi","Sum pointer"),T("Beş pimin düşey katkısının toplamını ayrı bir ölçekte gösterir.","Displays the sum of all five vertical contributions on a separate scale."),
    0.04,0xd65a39,[3,0,4],0,["base",...TIDE.map(c=>c.id)],
    [T("Üçgen bir gösterge kes.","Cut a triangular pointer."),T("Sağ kenara eşit aralıklar çiz.","Mark equally spaced divisions at the right."),T("İşaretçiyi sağdaki dik ray üzerine koy.","Place the pointer on the vertical rail.")],
    T("Beş genlik başlangıçta 2,35 eder.","The five amplitudes initially add to 2.35."),
    ()=>group(box(1.7,0.24,0.26,0xd65a39,11.6,0,0.13),frontDisc(0.24,0.22,brass,11.4,0,0.37)));
  parts.at(-1).without = T("Toplamı okuyabilmek için göstergeyi tak.","Refit the pointer to read the total.");
  function pose(hour) {
    TIDE.forEach(c=>{joints[c.id].rotation.z=-TAU*hour/c.period;});
    joints.sum.position.y=5.3+tideAt(hour).level;
  }
  return {title,parts,pose,note:T("Beş harmonikli kesit. İple toplama sayısal olarak hesaplanır. Genlikler örnektir, başlangıç fazları sıfırdır. Seyirde kullanılmaz.",
    "Five-harmonic cutaway with numerical cord summation. Amplitudes are illustrative and all starting phases are zero. Unsuitable for navigation."),
    motions:[{name:T("Bir gün","One day"),duration:12,apply(t){pose(24*t);}}]};
}
