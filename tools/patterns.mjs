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
