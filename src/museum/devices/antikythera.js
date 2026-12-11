import { mechanism, T } from "./mechanism.js";
import { content } from "../q/antikythera.js";
import { antikytheraAt, sarosMonthDate, sarosGlyph, MONTHS_PER_YEAR } from "../pre/engine/masterpieces.ts";

function read(month) {
  const a = antikytheraAt(month / MONTHS_PER_YEAR);
  const glyph = sarosGlyph(month);
  const { y,m,d } = sarosMonthDate(month);
  const summary = `Meton ${a.metonic+1}/235 · Saros ${a.saros+1}/223`;
  const event = [glyph.lunar && T("Ay","lunar"), glyph.solar && T("Güneş","solar")].filter(Boolean).join(" + ");
  const report = [T("Ay","Month") + " " + month, summary,
    T("Yaklaşık dolunay","Approximate full Moon") + " · " + d + "/" + m + T(" MÖ "," · ") + (1-y) + T("", " BCE"),
    T("Tutulma olasılığı","Possible eclipse") + " · " + (event || T("işaret yok","no mark"))].join("\n");
  return { summary, report, lunar: glyph.lunar, solar: glyph.solar, saros: a.saros, metonic: a.metonic };
}

export default mechanism({
  model: content, input: "year", output: "moon", min: -223, max: 470, increment: 1, read,
  pose: (q, month) => q.pose(month / MONTHS_PER_YEAR),
  views: { genel: { pos: [3,34,28], target: [0,1,1] }, ic: { pos: [0,40,8], target: [0,1,0] } },
  controls: [["−1",n=>n-1],["+1",n=>n+1],[T("Başlangıç","Epoch"),()=>0],
    [T("19 yıl","19 years"),()=>235],["−40",()=>-40],["+223",n=>n+223]],
  first: { text: T("Soldaki yıl çarkına dokun. Bir kavuşum ayı ilerle.", "Tap the year wheel on the left to advance one synodic month."),
    target: "act:turn", value: 1, check: s => s.turns > 0 },
  lessons: [
    { title: T("Meton döngüsü", "Metonic cycle"), steps: [
      { text: T("Araçlar → Mekanizma altında Başlangıç düğmesine bas.", "In Tools → Mechanism press Epoch."), value: 0, check: s => s.position === 0 },
      { text: T("19 yılı seç. Meton ilk hücreye dönerken Saros 13'e gelir.", "Select 19 years. Meton returns to cell 1 and Saros reaches cell 13."),
        value: 235, check: s => s.position === 235 && s.metonic === 0 && s.saros === 12,
        why: T("Dişli oranı 254/19. Ay 254 tur atarken Güneş 19 tur ilerler. Fark 235 aydır.", "The ratio is 254/19. Subtract 19 solar turns from 254 lunar turns to get 235 months.") },
    ] },
    { title: T("MÖ 208 ve Saros", "208 BCE and the Saros"), steps: [
      { text: T("Mekanizma panelinde −40'ı seç. MÖ 208 Şubatındaki Ay tutulması işareti 184. hücrede.", "Choose −40 in the Mechanism panel. The February 208 BCE lunar eclipse mark is in cell 184."),
        value: -40, check: s => s.position === -40 && s.saros === 183 && s.lunar },
      { text: T("+223 ile bir Saros ilerle. Aynı hücre yeniden işaretli.", "Add 223 months. The same cell is marked again."),
        value: 183, check: s => s.position === 183 && s.saros === 183 && s.lunar },
    ], recap: T("Saros bir olasılık verir. Gözlem yerini veya kesin saati belirtmez.", "The Saros indicates a possibility. Visibility and exact time depend on other factors.") },
  ],
});
