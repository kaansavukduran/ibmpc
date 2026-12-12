// Logical routes, not a pinout or a depiction of internal mains wiring.
const box=(x,y,w,h,color,width=2)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="var(--scene-bg)" stroke="${color}" stroke-width="${width}"/>`;
const label=(x,y,s)=>`<text x="${x}" y="${y}" text-anchor="middle" font-size="13" fill="currentColor">${s}</text>`;

export function cableMap(n,T){
  const board=T("Anakart","Board");
  const nodes=[[47,26,"PSU"],[47,118,board],[269,26,"A:"],[269,118,"B:"],[158,118,"FDC"]];
  const paths=[
    ["M47 26V118",T("P8 / P9 · Anakart beslemesi","P8 / P9 · Board power")],
    ["M47 26H269M47 53H300V118",T("DC · İki sürücünün beslemesi","DC · Power to both drives")],
    ["M47 118H158",T("ISA · Disket denetleyicisi","ISA · Floppy controller")],
    ["M158 118V79H247V26M158 118H269",T("34 damarlı şerit · A: ve B:","34-wire ribbon · A: and B:")]
  ];
  return [paths.map(([d],i)=>`<path opacity="${n===i?1:.35}" d="${d}" stroke="${i<2?"#cd903e":"#309a94"}" stroke-width="${n===i?5:2}" fill="none"/>`).join("")+
    label(83,87,"P8 / P9")+label(144,20,"DC")+label(207,73,"34")+label(103,110,"ISA")+
    nodes.map(([x,y,name])=>box(x-36,y-13,72,26,"var(--ink-2)",1)+label(x,y+4,name)).join(""),
    (n+1)+"/4 · "+paths[n][1]];
}

export function piMap(n,T){
  // USB-C on the lower edge, GPIO at the top. The card slot is underneath.
  const ports=[
    [60,9,213,115,"",T("Kasayı kartla hizala","Align case and board")],
    [18,56,80,29,"microSD",T("Alt yuva · microSD","Underside · microSD")],
    [113,107,62,30,"HDMI0",T("Ekran · micro HDMI","Display · micro HDMI")],
    [235,16,64,59,"USB-A",T("Klavye ve fare · USB-A","Keyboard and mouse · USB-A")],
    [235,84,64,30,"LAN",T("İsteğe bağlı · Ethernet","Optional · Ethernet")],
    [49,107,57,30,"USB-C",T("Son adım · 5,1 V / 3 A · USB-C","Last step · 5.1 V / 3 A · USB-C")]
  ];
  const drawing=ports.map(([x,y,w,h,name],i)=>box(x,y,w,h,i===n?"#cd903e":"#309a94",n===i?5:1)+label(x+w/2,y+h/2+4,name)).join("");
  return [drawing+label(148,31,"GPIO")+label(161,68,"Pi 4 B")+box(181,107,48,30,"#309a94",1)+label(205,126,"HDMI1"),(n+1)+"/6 · "+ports[n][5]];
}
