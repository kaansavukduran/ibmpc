import { mechanism, T } from "./mechanism.js";
import { leverAt } from "../q/lever.js";

export function leverKit(model,bucket) {
  const k=leverAt(0,bucket).ratio;
  return mechanism({
    model,input:"effort",output:"load",min:bucket?-15:0,max:4,increment:1,
    pose:(q,n)=>q.pose(n),
    read(n) {
      const p=leverAt(n,bucket);
      const summary=n<0?T("Kova","Bucket")+" ↑ "+(-p.drop).toFixed(2)+" cm · "+T("Ağırlık","Weight")+" ↓ "+(-p.rise).toFixed(2)+" cm":T("Uzun kol","Long arm")+" ↓ "+p.drop.toFixed(2)+" cm · "+T("Kısa kol","Short arm")+" ↑ "+p.rise.toFixed(2)+" cm";
      const report=[summary, T("Kol oranı","Arm ratio")+"  "+(k*3)+" / 3 = "+k,
        bucket ? T("Dolu kovaya 10 N yukarı kuvvet için karşı ağırlık 20 N gerekir.","A 20 N counterweight provides 10 N of lift at the bucket.") :
          T("Uzun kola 10 N uygulandığında kısa uçtaki kuvvet 30 N olur.","10 N at the long end gives 30 N at the short end.")].join("\n");
      return {...p,summary,report};
    },
    views:{genel:bucket?{pos:[6,11,21],target:[1,4.4,0]}:{pos:[7,13,22],target:[1,3,0]},ic:{pos:[2,4,21],target:[2,3,0]}},
    controls:[0,1,2,3,4].map(n=>[n*3+"°",()=>n]),
    first:{text:bucket?T("Kovayı suya indir. Dolunca yukarı sürükle ve oluğa dökülüşünü izle.","Drag the bucket down to fill it, then up to pour into the trough."):T("Uzun ucun tutamağına bas.","Press the handle at the long end."),target:"act:turn",value:1,check:s=>s.turns>0},
    lessons:[{title:T("Kuvvet ve yol","Force and distance"),steps:[
      {text:T("6° seç. İki ucun aldığı yolu karşılaştır.","Select 6°. Compare the distances travelled."),value:2,check:s=>s.position===2 && Math.abs(s.drop/s.rise-k)<1e-8},
      {text:T("12° seç. İki ucun hareket oranı değişmez.","Select 12°. The ratio between the two distances stays the same."),value:4,check:s=>s.position===4 && s.ratio===k,
        why:bucket?T("Kova iki kat yol alır. Kaldırmak için kısa kolda iki kat kuvvet gerekir.","The bucket moves twice as far. Lifting it requires twice the force on the short arm."):
          T("Uzun uç üç kat yol alır. Kısa uçtaki kuvvet üç kat büyür.","The long end moves three times as far. The force at the short end triples.")},
    ]}],
  });
}
