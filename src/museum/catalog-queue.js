// Reference cards only. Keep them outside DEVICES until a working player
// exists so a catalogue entry cannot masquerade as a lesson or save target.
export const queued=[
  [1981,"ZX81","Z80 · 1 KB","ZX81"],
  [1981,"BBC Micro","MOS 6502 · Model A / B","BBC_Micro"],
  [1982,"NEC PC-9801","8086 · 16 bit","PC-98"],
  [1983,"MSX","Z80 · TMS9918","MSX"],
  [1984,"Amstrad CPC 464","Z80 · 64 KB","Amstrad_CPC"],
].map(([year,name,hardware,reference])=>({year,name,hardware,kind:"pc",url:"https://en.wikipedia.org/wiki/"+reference}));

export function referenceCards(year,filter,lang,exact=false){
  const items=queued.filter(d=>(exact ? d.year : Math.floor(d.year/10)*10)===year && (filter==="hepsi"||filter===d.kind));
  if(!items.length)return "";
  const en=lang==="en";
  return `<details class="m-queue" data-year="${year}"><summary>${year} · ${en?"Research notes":"Araştırma notları"} (${items.length})</summary>
    <p class="l-dim">${en?"Preliminary references. Dates and revisions await review. No interactive model yet.":"Ön kaynaklar. Tarih ve sürüm doğrulaması bekliyor. Henüz çalışan model yok."}</p>
    <ul>${items.map(d=>`<li>${d.year} · <a href="${d.url}" target="_blank" rel="noopener">${d.name} ↗</a> · ${d.hardware}</li>`).join("")}</ul></details>`;
}
