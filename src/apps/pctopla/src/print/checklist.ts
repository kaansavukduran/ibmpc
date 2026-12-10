// A4 build checklist (PLAN §9 and §15 v0.23): the guide steps with tick boxes, the front-panel pin map and the
// chosen build. Pure HTML + print CSS: the browser prints it or saves it as PDF. No three.js here.
import type { L } from "../data/schema";
import type { StepDef } from "../assembly/guide";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export interface PrintBuild {
  rows: [string, string][];
  findings: { level: string; text: string }[];
}

/** Intel-style 2 × 5 front-panel header (the common layout; boards differ, see the manual). */
export const PINS: { n: number; label: L; plus?: boolean }[] = [
  { n: 1, label: { tr: "HDD LED +", en: "HDD LED +" }, plus: true },
  { n: 2, label: { tr: "Güç LED +", en: "Power LED +" }, plus: true },
  { n: 3, label: { tr: "HDD LED −", en: "HDD LED −" } },
  { n: 4, label: { tr: "Güç LED −", en: "Power LED −" } },
  { n: 5, label: { tr: "Reset", en: "Reset" } },
  { n: 6, label: { tr: "Güç düğmesi", en: "Power switch" } },
  { n: 7, label: { tr: "Reset", en: "Reset" } },
  { n: 8, label: { tr: "Güç düğmesi", en: "Power switch" } },
  { n: 9, label: { tr: "Boş (NC)", en: "Not connected" } },
  { n: 10, label: { tr: "Pin yok", en: "No pin" } },
];

function pinSvg(lang: "tr" | "en"): string {
  // Odd pins in the bottom row, even pins in the top row; pin 10 is missing.
  const x = (n: number) => 40 + Math.floor((n - 1) / 2) * 120;
  const y = (n: number) => (n % 2 ? 150 : 70);
  const cells = PINS.map((p) => {
    const cx = x(p.n), cy = y(p.n);
    const pin = p.n === 10 ? `<rect x="${cx - 14}" y="${cy - 14}" width="28" height="28" fill="none" stroke="#999" stroke-dasharray="4 3"/>` : `<rect x="${cx - 14}" y="${cy - 14}" width="28" height="28" fill="${p.plus ? "#d33" : "#333"}"/>`;
    const ty = p.n % 2 ? cy + 36 : cy - 26;
    return `${pin}<text x="${cx}" y="${cy + 5}" font-size="13" text-anchor="middle" fill="#fff">${p.n === 10 ? "" : p.n}</text><text x="${cx}" y="${ty}" font-size="12" text-anchor="middle">${esc(p.label[lang])}</text>`;
  }).join("");
  return `<svg viewBox="0 0 560 210" width="100%" role="img" aria-label="${lang === "tr" ? "Ön panel pin haritası" : "Front panel pin map"}"><rect x="10" y="40" width="540" height="140" rx="8" fill="#f4f4f4" stroke="#bbb"/>${cells}</svg>`;
}

export function checklistHtml(lang: "tr" | "en", build: PrintBuild, buildSteps: StepDef[], date: string): string {
  const T = (tr: string, en: string) => (lang === "tr" ? tr : en);
  // Lines that only tell the app user where to click are left out on paper.
  const onPaper = (h: L) => h[lang].split(/(?<=\.)\s+/).filter((x) => !/tıkla|\bclick/i.test(x)).join(" ");
  const steps = buildSteps
    .map((s, i) => `<li><h3><span class="box"></span>${i + 1}. ${esc(s.title[lang])}</h3><ol>${s.how.map(onPaper).filter(Boolean).map((h) => `<li>${esc(h)}</li>`).join("")}</ol><p class="warn">${T("Sık hata", "Common mistake")}: ${esc(s.mistake[lang])}</p></li>`)
    .join("");
  const rows = build.rows.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join("");
  const finds = build.findings.length
    ? `<ul class="finds">${build.findings.map((f) => `<li><b>${esc(f.level)}</b> ${esc(f.text)}</li>`).join("")}</ul>`
    : `<p>${T("Uyumluluk sorunu bulunmadı.", "No compatibility problem found.")}</p>`;
  return `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"><title>PC Topla – ${T("Kurulum kontrol listesi", "Build checklist")}</title>
<style>
@page { size: A4; margin: 14mm 14mm 16mm; @bottom-center { content: counter(page) " / " counter(pages); font-size: 9pt; } }
body { font-family: "DejaVu Sans", "Noto Sans", "Segoe UI", Arial, sans-serif; font-size: 10pt; color: #111; line-height: 1.4; margin: 0; }
h1 { font-size: 18pt; margin: 0 0 2mm; } h2 { font-size: 13pt; margin: 6mm 0 2mm; border-bottom: 1px solid #999; }
h3 { font-size: 10.5pt; margin: 0 0 1mm; display: flex; gap: 6px; align-items: center; }
.box { width: 11px; height: 11px; border: 1.5px solid #111; display: inline-block; flex: none; }
ol.steps { list-style: none; padding: 0; margin: 0; } ol.steps > li { break-inside: avoid; margin: 0 0 3mm; }
ol.steps ol { margin: 0 0 1mm 18px; padding-left: 14px; } .warn { margin: 0 0 0 18px; color: #7a3d00; font-size: 9pt; }
table { border-collapse: collapse; width: 100%; } th, td { text-align: left; border-bottom: 1px solid #ddd; padding: 1.2mm 2mm; vertical-align: top; } th { width: 34%; color: #444; font-weight: 600; }
.finds { padding-left: 16px; } .meta { color: #555; font-size: 9pt; } .pins { break-inside: avoid; }
.screen-only { font-family: system-ui, sans-serif; margin: 10px 0; } @media print { .screen-only { display: none; } }
@media screen { body { max-width: 190mm; margin: 0 auto; padding: 10mm; background: #fff; } }
</style></head><body>
<p class="screen-only"><button onclick="print()">${T("Yazdır veya PDF olarak kaydet", "Print or save as PDF")}</button></p>
<h1>PC Topla – ${T("Kurulum kontrol listesi", "Build checklist")}</h1>
<p class="meta">${esc(date)} · ${T("Her adımı bitirince kutuyu işaretle. Model değerleri tahmindir; parçanın kılavuzu esastır.", "Tick the box when a step is done. Model values are estimates; the part's manual comes first.")}</p>
<h2>${T("Bu PC", "This PC")}</h2><table>${rows}</table>
<h3 style="margin-top:3mm">${T("Uyumluluk", "Compatibility")}</h3>${finds}
<h2>${T("Adımlar", "Steps")}</h2><ol class="steps">${steps}</ol>
<section class="pins"><h2>${T("Ön panel pin haritası (yaygın 2 × 5 düzen)", "Front panel pin map (common 2 × 5 layout)")}</h2>${pinSvg(lang)}
<p>${T("Kırmızı pinler LED'lerin artı (+) ucudur. Düğmelerde yön önemli değildir. Kartınızın düzeni farklı olabilir: kılavuzdaki şemaya bakın.", "Red pins are the LEDs' plus (+) side. Buttons have no direction. Your board may differ: see the diagram in its manual.")}</p></section>
<p class="meta">PC Topla · ${T("Bu proje Intel, AMD, NVIDIA veya herhangi bir anakart üreticisi ile bağlantılı değildir.", "This project is not affiliated with Intel, AMD, NVIDIA or any motherboard maker.")}</p>
</body></html>`;
}
