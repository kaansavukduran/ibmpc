// Reference cards only. Keep them outside DEVICES until a working player
// exists so a catalogue entry cannot masquerade as a lesson or save target.
export const queued=[];
export function referenceCards(year,filter,lang,exact=false){
  const items=queued.filter(d=>(exact ? d.year : Math.floor(d.year/10)*10)===year && (filter==="hepsi"||filter===d.kind));
  if(!items.length)return "";
  const en=lang==="en";
  return `<details class="m-queue" data-year="${year}"><summary>${year} · ${en?"Research notes":"Araştırma notları"} (${items.length})</summary>
    <p class="l-dim">${en?"Preliminary references. Dates and revisions await review. No interactive model yet.":"Ön kaynaklar. Tarih ve sürüm doğrulaması bekliyor. Henüz çalışan model yok."}</p>
    <ul>${items.map(d=>`<li>${d.year} · <a href="${d.url}" target="_blank" rel="noopener">${d.name} ↗</a> · ${d.hardware}</li>`).join("")}</ul></details>`;
}
