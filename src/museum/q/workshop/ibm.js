// Logical paths, not a pinout or a depiction of internal mains wiring.
export function cableMap(T){
  const nodes=[[55,30,"PSU"],[55,145,T("Anakart","Board")],[280,30,"A:"],[280,145,"B:"],[165,145,"FDC"]];
  return `<svg viewBox="0 0 340 200" role="img" aria-label="${T("IBM 5150 güç ve veri yolları","IBM 5150 power and data paths")}">
    <g fill="none" stroke-width="3"><path stroke="#c48b39" d="M55 145V30H280M55 72H305V145"/>
      <path stroke="#369fa6" d="M55 145H280M165 145V95H264V30"/></g>
    <g font-size="11" fill="currentColor"><text x="63" y="112">P8 / P9</text><text x="154" y="24">DC</text>
      <text x="314" y="112">DC</text><text x="215" y="112">34</text><text x="215" y="139">34</text><text x="102" y="139">ISA</text></g>
    ${nodes.map(([x,y,name])=>`<rect x="${x-39}" y="${y-15}" width="78" height="30" rx="5" fill="var(--hover)" stroke="var(--ink-2)"/><text text-anchor="middle" x="${x}" y="${y+4}" font-size="13" fill="currentColor">${name}</text>`).join("")}
    <text x="15" y="186" font-size="12" fill="currentColor">${T("Sarı · Güç     Turkuaz · Veri     34 · Şerit kablo","Gold · Power     Teal · Data     34 · Ribbon")}</text></svg>`;
}
