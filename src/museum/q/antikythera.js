// A laid-out mean lunar train. The Saros and Metonic scales in the device panel
// are computed separately, without claiming to reconstruct their missing gearing.
import { MOON_TRAIN } from "../pre/engine/masterpieces.ts";
import { group, box, cylinder, gear, TAU, wood, bronze, brass, iron, ink, replica } from "./mechanics.js";

const moduleSize = 0.13;
const pairs = [[64,38],[48,24],[127,32]];
const ratios = MOON_TRAIN.reduce((a, r) => [...a, -a.at(-1)*r], [1]);
const centres = pairs.reduce((a, [l,r]) => [...a, a.at(-1)+(l+r)*moduleSize/2], [-10]);
const ids = ["year","first","second","moon"];
export function content(lang) {
  const T = (tr,en) => lang === "en" ? en : tr;
  const woodStock = T("32 × 20 cm çift kat mukavva", "32 × 20 cm double-layer card");
  const parts = [{
    id: "base", name: T("Yatak plakası","Bearing plate"), color: wood, order: 0, mass: 0.42,
    explode: [0,0,0], stage: 4, group: T("Taşıyıcı","Frame"),
    plain: T("Dört mil arasındaki uzaklığı sabit tutar.", "Keeps the spacing of the four shafts fixed."),
    make: replica(lang, T("Mil merkezlerini aynı doğruya yerleştir.", "Place all shaft centres on a line."), ids, woodStock,
      [T("İki katı yapıştır.", "Glue the two layers."), T("Merkezleri soldan 6,00 · 12,63 · 17,31 · 27,645 cm işaretle.", "Mark 6.00, 12.63, 17.31 and 27.645 cm from the left."), T("Dört mil yatağını dik aç.", "Make four perpendicular bearing holes.")],
      T("Mil araları 6,63 · 4,68 · 10,335 cm.", "Shaft spacing is 6.63, 4.68 and 10.335 cm.")),
    build() {
      const g = group(box(32,0.8,20,wood,0,0.4), box(31.6,0.12,19.6,0x36554e,0,0.86));
      for (const x of [-15,15]) for (const z of [-9,9]) g.add(cylinder(0.24,0.12,iron,x,0.98,z));
      for (const x of centres) g.add(cylinder(0.5,0.22,ink,x,1.03));
      return g;
    },
  }];
  const names = [T("Yıl çarkı","Year wheel"), T("İlk çift çark","First compound wheel"), T("127 dişli çark","127-tooth wheel"), T("Ay göstergesi","Moon pointer")];
  const texts = [
    T("64 dişli girişin bir turu bir yılı temsil eder.", "One revolution of the 64-tooth input represents one year."),
    T("38 dişli çark 64 dişli girişle ters yönde döner. Üstteki 48 diş aynı mili paylaşır.", "The 38 teeth counter-rotate against the 64. The 48-tooth wheel above shares the shaft."),
    T("24 diş 48 dişten hareket alır. Üstteki 127 diş Ay oranındaki asal çarpanı sağlar.", "The 48 drives the 24. The 127 teeth above supply the prime factor in the lunar ratio."),
    T("32 dişli çıkış 19 yılda 254 tur atar. Güneşe göre 235 kavuşum ayı geçer.", "The 32-tooth output turns 254 times in 19 years. Relative to the Sun this gives 235 synodic months."),
  ];
  const rotors = [];
  ids.forEach((id,i) => {
    const counts = [pairs[i-1]?.[1], pairs[i]?.[0]].filter(Boolean);
    const heights = [1.35,2.1,2.85];
    const top = heights[Math.min(i,2)] + 0.32;
    parts.push({
      id, name: names[i], order: i+1, stage: 3-i, mass: [0.09,0.095,0.29,0.045][i],
      color: [0xdea349,0x51b6bc,0xe68054,0xb2cdd3][i], group: T("Ay dizisi","Lunar train"),
      plain: texts[i], explode: [0,4+i*3,0],
      without: T("Aktarım kesilir. Girişten Ay konumu okunamaz.", "The train is broken. The input can no longer predict the Moon."),
      make: replica(lang, T("Soldan " + (i+1) + ". yatağa yerleştir. Diş sayıları " + counts.join(" / ") + ".", "Fit bearing " + (i+1) + " from the left. Tooth counts are " + counts.join(" / ") + "."),
        ["base",ids[i-1],ids[i+1]].filter(Boolean), T("Sert karton, ahşap mil, ara pul, tutkal", "Stiff card, dowel, washers, glue"),
        [T("Bölüm çaplarını çiz (mm). ", "Draw the pitch diameters in mm. ") + counts.map(n => (n*1.3).toFixed(1)).join(" / "),
          T("Dişleri eşit aralıklarla işaretleyip kes.", "Space the teeth evenly and cut the profiles."),
          T("Çarkları mile sabitle. Pullarla karşılıklı çarkları aynı yüksekliğe getir.", "Fix wheels to the shaft. Shim each pair to the same level.")],
        T("Yavaşça çevir. Komşu çark ters dönmeli ve sıkışmamalı.", "Turn slowly. Neighbours should turn in opposite directions without binding.")),
      build() {
        const g = group(cylinder(0.19,top-1.14,iron,0,(top+1.14)/2));
        g.position.x = centres[i];
        if (i) g.add(gear(pairs[i-1][1],moduleSize,heights[i-1],0.5,bronze));
        if (i<3) g.add(gear(pairs[i][0],moduleSize,heights[i]));
        g.add(cylinder(0.41,0.21,iron,0,top+0.105));
        const r = counts.at(-1)*moduleSize/2;
        g.add(box(0.12,0.055,r*0.9,ink,0,top+0.03,-r*0.45));
        if (!i) g.add(cylinder(0.32,1.1,wood,0,top+0.55,-2.5));
        if (i===3) g.add(cylinder(0.29,0.16,brass,0,top+0.13,-1.75));
        rotors[i] = g;
        return g;
      },
    });
  });
  function pose(years) { rotors.forEach((g,i) => { g.rotation.y = -TAU * ratios[i] * years; }); }
  return {
    outFirst: { year: ["first", "second"], first: ["second"] },
    title: T("Antikythera · Ay dizisi","Antikythera · Lunar train"),
    note: T("Düzleme açılmış eğitim maketi. Üç dişli oranı korunur. Özgün yerleşim ve Ay hızındaki değişimler modellenmez.",
      "A teaching model laid out in a line. It preserves three gear ratios and omits the original layout and variable lunar speed."),
    parts, pose,
    motions: [{ name: T("Çevir","Turn"), duration: 16, apply(t) { pose((1-Math.cos(t*TAU))/2); } }],
  };
}
