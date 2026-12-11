import { TAU, group, box, cylinder, iron, brass, bronze, wood, workbench } from "./mechanics.js";
import { column } from "./difference-engine.js";

// A teaching deck. Repeat LOAD A, ADD B, STORE A four times. Each row
// exposes the state *after* the named card. No retroactive writes to A.
export function runDeck(count=4) {
  const rows=[{a:0,b:3,mill:0,op:0}];
  for(let i=0;i<count;i++){
    const a=rows.at(-1).a,b=rows.at(-1).b;
    rows.push({a,b,mill:a,op:1},{a,b,mill:a+b,op:2},{a:a+b,b,mill:a+b,op:3});
  }
  return rows;
}
export const deck=runDeck();
export function content(lang) {
  const T=(tr,en)=>lang==="en"?en:tr;
  const title=T("Babbage Analitik Makine","Babbage’s Analytical Engine");
  const {parts,joints,add}=workbench(lang,title,T("Kâğıt tüpler, karton, çubuklar ve tutkal","Paper tubes, card, dowels and glue"));
  const ids=["a","b","mill"];
  add("base",T("Bellek ve işlem tablası","Store and mill bed"),T("Soldaki iki yatak belleği, sağdaki işlem birimini taşır.","The two left seats hold memory. The right one supports the mill."),
    .92,wood,[0,0,0],4,[...ids,"reader"],
    [T("20 × 9 cm taban kes.","Cut a 20 × 9 cm base."),T("Soldan 2,8, 7 ve 11,6 cm ölç.","Measure 2.8, 7 and 11.6 cm from the left."),T("Üç yatak yapıştır.","Glue on three bearings.")],
    T("Sağ kenar kartlara ayrılır.","Leave the right side free for cards."),
    ()=>group(box(20,.7,9,wood,0,.35),...[-7.2,-3,1.6].map(x=>cylinder(.84,.2,bronze,x,.8))));
  const names=[T("Bellek A","Store A"),T("Bellek B","Store B"),T("İşlem birimi","Mill")];
  const notes=[T("Ara toplam yalnızca yazma kartı okunduğunda değişir.","The subtotal changes only on a store card."),
    T("Her toplamada tekrar kullanılan 3 sayısını saklar.","Holds the value 3 for every addition."),
    T("A’yı okur, B’yi ekler. Sonuç bir sonraki kartta A’ya yazılır.","Reads A and adds B. The next card writes the result back to A.")];
  ids.forEach((id,i)=>{
    const color=[0x408578,bronze,brass][i];
    add(id,names[i],notes[i],.31,color,[0,5+i,0],1,i===2?["base","a","b","reader"]:["base","mill"],
      [T("Üç tüp sar.","Roll three tubes."),T("Her birine 0–9 yaz.","Write 0–9 around each."),T("Alttan birlerle başla. İlk değer ","Stack units first. Initial value ")+String(deck[0][id]).padStart(3,"0")+"."],
      T("Sayıları önden oku.","Read from the front."),()=>column([-7.2,-3,1.6][i],color));
  });
  add("reader",T("Kart okuyucu","Card reader"),T("Üç konum sırayla oku, topla ve yaz komutunu seçer.","Three positions select load, add and store in order."),
    .23,iron,[4,1,0],2,["base","mill","cards"],
    [T("5 × 6 cm sehpa yap.","Make a 5 × 6 cm stand."),T("Ortaya çizgi çek.","Draw a centreline."),T("Sağ kenara sabitle.","Attach at the right.")],
    T("Kartlar ortadaki çizgiden geçer.","Cards pass the centreline."),
    ()=>group(box(5,2.6,6,iron,6.7,2),box(.25,.1,6.2,brass,6.7,3.35)));
  add("cards",T("Komut kartları","Operation cards"),T("Bir, iki ve üç işaret sırasıyla oku, topla ve yaz anlamına gelir. Deste dört kez geçer.","One, two and three marks denote load, add and store. The deck runs through four times."),
    .04,brass,[0,5,0],0,["reader"],
    [T("Üç eşit sıra çiz.","Draw three equal rows."),T("Sıralara 1, 2 ve 3 nokta koy.","Add one, two and three dots."),T("Şeridi okuyucuya yerleştir.","Lay the strip on the reader.")],
    T("Her kartta bir sıra ilerlet.","Advance one row on each card."),()=>{
      const g=group(box(4.5,.1,4.5,0xf4db9c,6.7,3.45));
      for(let i=0;i<3;i++)for(let j=0;j<=i;j++)g.add(cylinder(.19,.04,iron,5.5+j*1.2,3.52,(i-1)*1.5));
      return g;
    });
  parts.at(-1).without=T("Komut kartlarını tak.","Refit the operation cards.");
  function pose(n){
    const a=Math.floor(n),t=n-a,from=deck[a],to=deck[a+1]??from;
    const mix=(x,y)=>x+(y-x)*t;
    for(const id of ids){
      const g=joints[id];
      g.children[1].rotation.y=-mix(from[id],to[id])*TAU/20;
      for(let i=0;i<3;i++){
        const place=v=>Math.floor(v/10**i);
        g.children[i+3].rotation.y=-(mix(place(from[id]),place(to[id]))+.5)*TAU/10;
      }
    }
    joints.cards.position.z=(2-mix(from.op||1,to.op))*1.5;
  }
  return {title,parts,pose,outFirst:{reader:["cards"]},
    note:T("Tasarımı anlatan üç sütunlu örnek. İşaretler ders kodudur. Kart seçimi ve elde sayısaldır. Babbage’ın tam makinesi inşa edilmedi.",
      "Three-column teaching model of the design. Marks are a classroom code. Card selection and carry are calculated. Babbage’s complete machine was never built."),
    motions:[{name:T("İşle","Run"),duration:18,apply(t){pose(12*t);}}]};
}
