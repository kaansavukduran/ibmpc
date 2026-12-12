// A4 dimensions are physical millimetres. Regenerate with node tools/patterns.mjs.
import { mkdirSync,writeFileSync } from "node:fs";
mkdirSync("public/patterns",{recursive:true});
const rect=(x,y,w,h)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}"/>`;
const circle=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}"/>`;
const label=(x,y,msg)=>`<text x="${x}" y="${y}" font-size="3.8" stroke="none" fill="#153f42">${msg}</text>`;
const mark=(x,y)=>`<path stroke="#167779" d="M${x-2} ${y}h4m-2 -2v4"/>`;
const line=(d,dash="")=>`<path d="${d}" ${dash?'stroke-dasharray="1.5 1.5"':""}/>`;
function page(id,title,body){
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="297mm" viewBox="0 0 210 297" font-family="sans-serif">
 <title>${title}</title><rect width="210" height="297" fill="white"/>
 <text x="14" y="17" font-weight="bold" font-size="5.5">${title}</text>
 <g fill="none" stroke="#23201c" stroke-width=".25">
 ${label(14,26,"A4 · 100% · mm · Gerçek boyut / Actual size")}
 ${line("M145 21h50m-50 -2v4m50 -4v4")}${label(149,28,"Ölç / Check 50 mm")}
 ${body}
 ${line("M14 263H196")}${label(14,271,"+ Merkez / Centre     ·     Kesik çizgi / Dashed line = Katlama veya hizalama / Fold or align")}
 ${label(14,279,"Kalıbı kartona aktar. Kesimi yetişkin yapsın. / Trace on card. An adult should cut the parts.")}
 ${label(14,286,"Bilgisayar Müzesi  /  "+id)}
 </g></svg>`;
 writeFileSync("public/patterns/"+id+".svg",svg);
}
for(const bucket of [false,true]){
 const w=bucket?100:130;
 page(bucket?"shaduf":"lever",bucket?"Şaduf / Shaduf":"Kaldıraç / Lever",
 rect(15,39,180,70)+mark(75,61.5)+label(22,48,"Taban / Base   180 × 70")+label(81,63,"Dikme merkezi / Post centre")+
 rect(15,130,w,8)+[20,50,15+w-5].map(x=>mark(x,134)).join("")+label(15,125,"Kiriş / Beam   "+w+" × 8")+
 label(15,147,"Yük / Load")+label(46,147,"Eksen / Pivot")+label(99,147,bucket?"Kova / Bucket":"Kuvvet / Effort")+
 rect(15,169,14,40)+mark(22,174)+label(15,216,"Dikme / Post")+
 rect(66,169,54,12)+[78,90,102,114].map(x=>line("M"+x+" 169v12",true)).join("")+label(66,190,"Kutu / Box  ·  6 mm yapıştırma payı / glue tab")+
 rect(66,202,10,8)+label(81,208,"Tutamak / Pad")+label(15,236,"Perçine göre del. Hafifçe dönebilsin. / Size the hole for your fastener. Allow free rotation."));
}
page("wedge","Eğik düzlem / Inclined plane",
 rect(20,35,160,80)+line("M20 75h160",true)+label(26,45,"2 × Taban / Base  160 × 80")+
 [120,155].map(y=>line("M20 "+(y+30)+"h116.1895v-30z")+label(97,y+24,"120 mm")).join("")+
 label(143,143,"2 × Yan / Side")+label(143,151,"h = 30")+
 rect(20,199,120,50)+Array.from({length:7},(_,i)=>line("M"+(20+i*20)+" 199v5")+label(19+i*20,210,20*i)).join("")+
 label(27,230,"Rampa / Track   120 × 50")+rect(154,199,20,28)+label(154,235,"Kızak / Sled"));
page("bow-drill","Dönüş maketi / Spindle model",
 rect(20,38,160,90)+mark(100,83)+label(26,48,"2 × Taban / Base   160 × 90")+
 circle(36,161,16)+mark(36,161)+label(20,184,"Ped / Pad")+
 [83,115,147].map((x,i)=>circle(x,161,12)+(i<2?circle(x,161,5.5):"")).join("")+
 label(71,184,"Üst yatak / Top bearing   2 + 1")+
 line("M20 200 Q70 260 120 200 L120 210 Q70 270 20 210Z")+mark(23,206)+mark(117,206)+
 label(23,245,"Karton tutamak / Card handle")+rect(147,197,10,60)+label(162,225,"Mil / Dowel")+label(162,233,"Ø10 × 60"));
for(const winch of [false,true]){
 page(winch?"windlass":"wheel",winch?"Bocurgat / Windlass":"Tekerlek ve dingil / Wheel and axle",
 rect(20,38,160,100)+mark(60,88)+mark(140,88)+label(25,47,"Taban / Base   160 × 100")+
 [55,150].map((x,i)=>winch&&i?rect(125,180,50,10)+mark(130,185)+mark(170,185):circle(x,188,winch?16.5:40)+mark(x,188)).join("")+
 line("M18 240h100m-100 -3v6m100 -6v6")+label(20,252,"Mil / Axle   100")+label(135,252,"Dikme / Post   47"));
}
function teeth(x,y,n){
 const points=[];
 for(let i=0;i<n;i++)for(const [u,delta] of [[-.5,-2.24],[-.12,1.72],[.12,1.72],[.5,-2.24]]){
  const a=(i+u)*2*Math.PI/n;
  points.push([(x+(n+delta)*Math.cos(a)).toFixed(3),(y+(n+delta)*Math.sin(a)).toFixed(3)]);
 }
 return line("M"+points.join("L")+"Z")+mark(x,y)+label(x-3,y+8,n);
}
page("first-gears","Dişli dizisi / Gear train",
 rect(20,38,160,100)+[68,124,156].map(x=>mark(x,88)+label(x-5,99,x-20)).join("")+
 label(25,46,"Mil merkezleri / Axle centres   48 · 104 · 136")+
 teeth(59,196,36)+teeth(128,196,20)+teeth(175,196,12)+
 label(15,249,"Ders profili / Teaching profile   ·   36 → 20 → 12"));
const rowOfDiscs=(y,r)=>[33,81,129,177].map(x=>circle(x,y,r)+mark(x,y)).join("");
page("pulley","Palanga / Block and tackle",
 rect(17,38,100,70)+label(22,48,"Taban / Base   100 × 70")+
 rect(131,38,14,100)+rect(154,38,14,100)+rect(177,38,14,100)+
 label(125,146,"2 dikme + kiriş / Posts + beam")+
 label(17,118,"4 × Ø25   ·   İç disk / Core")+
 label(17,127,"8 × Ø30   ·   Yanak / Cheek")+
 label(17,136,"Mil için del. / Pierce to fit the axle.")+
 rowOfDiscs(165,12.5)+rowOfDiscs(199,15)+rowOfDiscs(233,15)+
 label(17,257,"Ø30 + Ø25 + Ø30   ·   Dış yüzleri yapıştır. / Glue the cheeks to the core."));
function dial(cx){
 return circle(cx,171,31)+mark(cx,171)+Array.from({length:10},(_,n)=>{
   const angle=-n*36;
   return `<g transform="rotate(${angle} ${cx} 171)">${line("M"+cx+" 140v4")}${label(cx-1,150,n)}</g>`;
 }).join("");
}
page("carry","Pascaline  ·  İki basamaklı elde maketi / Two-digit carry model",
 rect(23,38,164,90)+[67,143].map(x=>mark(x,85)+line("M"+(x-3)+" 47h6l-3 5z")).join("")+
 label(58,96,"Onlar / Tens")+label(130,96,"Birler / Units")+dial(67)+dial(143)+
 label(18,216,"Kadranları kartona aktar. Her merkezi bir kâğıt perçiniyle tabana tuttur.")+
 label(18,223,"09 ile başla. Sağ kadranı saat yönünde bir çizgi çevir. 9’dan 0’a geçerken solu bir çizgi ilerlet.")+
 label(18,230,"Sonuç 10. Elde aktarımını burada elle yapıyorsun. Asıl makinede bu işi bir kol yapar.")+
 label(18,240,"Mount each card dial on the base with a split pin. Start at 09. Turn the right dial one tick clockwise.")+
 label(18,247,"As 9 rolls to 0, advance the left dial one tick. Read 10. A lever performs this carry in the machine."));
