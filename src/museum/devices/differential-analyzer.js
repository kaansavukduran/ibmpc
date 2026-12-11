import { mechanism, T } from "./mechanism.js";
import { content, decayAt } from "../q/differential-analyzer.js";
import { exactOf } from "../pre/engine/masterpieces.ts";

export default mechanism({
  model:content,input:"disc",output:"pointer",min:0,max:40,increment:1,
  pose:(q,n)=>q.pose(n/10),
  read(n) {
    const x=n/10, {y,radius}=decayAt(x), exact=exactOf("decay",x);
    const summary = "x = "+x.toFixed(1)+" · y ≈ "+y.toFixed(5);
    const report = [summary,"y′ = −y · y(0) = 1", "e⁻ˣ = "+exact.toFixed(5)+" · "+T("Hata","Error")+" "+Math.abs(y-exact).toFixed(5),
      T("Yarıçap","Radius")+" "+radius.toFixed(3)+" cm · ∫y dx ≈ "+(1-y).toFixed(5)].join("\n");
    return {summary,report,y,radius,exact};
  },
  controls:[["−0.1",n=>n-1],["+0.1",n=>n+1],...[0,1,2,3,4].map(x=>["x = "+x,()=>10*x])],
  views:{genel:{pos:[11,13,19],target:[0,2,0]},ic:{pos:[0,22,4],target:[0,2,0]}},
  first:{text:T("Diske dokun. Tekerin merkezden uzaklığını izle.","Tap the disc. Watch the wheel’s distance from the centre."),target:"act:turn",value:1,check:s=>s.turns>0},
  lessons:[
    {title:T("Negatif geri besleme","Negative feedback"),steps:[
      {text:T("Araçlar → Mekanizma içinde x = 0 seç. Başlangıç yarıçapını oku.","Choose x = 0 in Tools → Mechanism. Read the initial radius."),value:0,check:s=>s.radius===2.6},
      {text:T("x = 1 seç. Teker merkeze yaklaşırken y yaklaşık 0,368 olur.","Choose x = 1. As the wheel approaches the centre, y falls to about 0.368."),value:10,check:s=>s.position===10 && Math.abs(s.y-Math.exp(-1))<0.001},
    ]},
    {title:T("Sayısal hatayı ölç","Measure numerical error"),steps:[
      {text:T("x = 2 seç. Hesaplanan y değerini e⁻² ile karşılaştır.","Choose x = 2. Compare the calculated y with e⁻²."),value:20,check:s=>s.position===20 && s.y<s.exact},
      {text:T("x = 4 seç. Biriken integrali oku. Teker merkeze ne kadar yaklaştı?","Choose x = 4. Read the accumulated integral. How close is the wheel to the centre?"),value:40,check:s=>s.radius<0.05},
    ],recap:T("Disk aynı hızda dönerken temas yarıçapı küçülür. Teker daha az yol alır ve y daha yavaş azalır.","At a fixed disc speed, a smaller contact radius shortens the rolling distance and slows the decay of y.")},
  ],
});
