// Making: dividing plate and temper colours. Pure part of GearsGears src/widgets/making.ts.
/** Örnek bölme plakası: delik daireleri (adet). */
export const PLATE_CIRCLES = [48, 60, 72, 84, 96, 100, 120, 144];

/** N diş için uygun daire ve diş başına delik adımı. */
export function divide(n: number) {
  for (const c of PLATE_CIRCLES) if (c % n === 0) return { circle: c, step: c / n };
  return null;
}

/** Menevişleme renkleri: yaklaşık atölye değerleri (°C). */
export const TEMPER = [
  { c: 220, tr: "Açık saman", en: "Light straw", hex: "#e8d9a0", use: { tr: "Kesici takım, eğe", en: "Cutting tools, files" } },
  { c: 240, tr: "Koyu saman", en: "Dark straw", hex: "#d2b062", use: { tr: "Zımba, matkap", en: "Punches, drills" } },
  { c: 255, tr: "Kahverengi", en: "Brown", hex: "#a8743f", use: { tr: "Keski", en: "Chisels" } },
  { c: 270, tr: "Mor", en: "Purple", hex: "#7d4a8c", use: { tr: "Bıçak, balta", en: "Knives, axes" } },
  { c: 290, tr: "Koyu mavi", en: "Dark blue", hex: "#2f4f9a", use: { tr: "Yay, zemberek", en: "Springs, mainsprings" } },
  { c: 310, tr: "Açık mavi", en: "Light blue", hex: "#5f8ccf", use: { tr: "Yumuşak yay, tel", en: "Soft springs, wire" } },
];

export function temperAt(c: number) {
  let best = TEMPER[0]!;
  for (const x of TEMPER) if (c >= x.c) best = x;
  return best;
}
