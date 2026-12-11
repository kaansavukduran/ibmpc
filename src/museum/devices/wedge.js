import { mechanism, T } from "./mechanism.js";
import { content, inclineAt } from "../q/wedge.js";

export default mechanism({
  model:content,input:"sled",output:"load",min:0,max:4,increment:1,
  pose:(q,n)=>q.pose(n),
  read(n) {
    const p=inclineAt(n);
    const summary=T("Yol","Travel")+" "+p.distance+" cm · "+T("Yükselme","Rise")+" "+p.rise+" cm";
    const report=[summary,T("İdeal kuvvet kazancı","Ideal mechanical advantage")+" 12 / 3 = "+p.ratio,
      T("40 N yük için rampa boyunca 10 N gerekir.","A 40 N load requires 10 N along the ramp.")].join("\n");
    return {...p,summary,report};
  },
  views:{genel:{pos:[6,12,22],target:[0,2,0]},ic:{pos:[0,4,20],target:[0,2,0]}},
  controls:[0,1,2,3,4].map(n=>[n*2+" cm",()=>n]),
  first:{text:T("Kızağın kenarına dokun. Yük rampa boyunca ilerler.","Tap the edge of the sled. The load moves along the ramp."),target:"act:turn",value:1,check:s=>s.turns>0},
  lessons:[{title:T("Dört kat yol","Four times the travel"),steps:[
    {text:T("Araçlar → Mekanizma ile 4 cm seç. Düşeyde kaç santimetre kazandın?","Choose 4 cm in Tools → Mechanism. How far did the load rise?"),value:2,check:s=>s.rise===1},
    {text:T("8 cm seç. Hareket iki katına çıkınca yükselmeyi kontrol et.","Select 8 cm. Check the rise after doubling the travel."),value:4,check:s=>s.rise===2 && s.ratio===4},
  ],recap:T("Sürtünmesiz rampada dört kat yol, kuvveti dörtte bire indirir.","On a frictionless slope four times the travel reduces the required force to one quarter.")}],
});
