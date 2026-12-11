import { mechanism, T } from "./mechanism.js";
import { train } from "../q/first-gears.js";

export function gearKit(model,mill) {
  const teeth=mill?[60,12]:[36,20,12];
  const wheels=train(teeth);
  return mechanism({
    model,input:mill?"wheel":"handle",output:mill?"stone":"handle",min:0,max:8,increment:1,
    pose:(q,n)=>q.pose(n/4),
    read(n) {
      const turns=wheels.map(w=>n*w.turns/4);
      const summary=T("Giriş","Input")+" "+n/4+" · "+T("Çıkış","Output")+" "+turns.at(-1)+T(" tur"," turns");
      const report=[summary,T("Diş sayıları","Tooth counts")+" "+teeth.join(" → "),
        turns.map(v=>v.toFixed(2)).join(" → "),T("Eksi işareti ters yönü gösterir.","A minus sign indicates reverse motion.")].join("\n");
      return {summary,report,out:turns.at(-1)};
    },
    views:{genel:{pos:[8,17,19],target:[0,2,0]},ic:{pos:[0,23,2],target:[0,1,0]}},
    controls:[["−¼",n=>n-1],["+¼",n=>n+1],["0",()=>0],["½",()=>2],["1",()=>4],["2",()=>8]],
    first:{text:T("Soldaki sürücüyü çeyrek tur döndür.","Turn the driver on the left one quarter turn."),value:1,target:"act:turn",check:s=>s.turns>0},
    lessons:[{title:mill?T("Taşı hızlandır","Speed up the stone"):T("Yönü koru","Keep the direction"),steps:[
      {text:T("Araçlar → Mekanizma içinde 1'i seç. Sağdaki çarkın yönünü kontrol et.","Choose 1 in Tools → Mechanism. Check the right wheel’s direction."),value:4,check:s=>s.out===(mill?-5:3)},
      {text:T("2'yi seç. Giriş iki tur olunca çıkışın kaç tur olduğunu oku.","Choose 2. Find how many output turns follow two input turns."),value:8,check:s=>s.out===(mill?-10:6)},
    ],recap:mill?T("60 diş, 12 dişli çarkı beş tur ters yönde döndürür.","60 teeth drive a 12-tooth pinion five turns in reverse."):
      T("İki kavrama yönü iki kez tersine çevirir. 36/20 × 20/12 = 3.","Two meshes reverse rotation twice. 36/20 × 20/12 = 3.")}],
  });
}
