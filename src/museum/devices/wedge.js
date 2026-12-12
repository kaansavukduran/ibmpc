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
  views:{genel:{pos:[-7,12,18],target:[0,1.95,0]},ic:{pos:[0,4,20],target:[0,2,0]}},
  controls:[0,1,2,3,4].map(n=>[n*2+" cm",()=>n]),
  first:{text:T("2 cm’ye ya da kızağın kenarına dokun. Yük rampa boyunca ilerler.","Tap 2 cm or the edge of the sled. The load moves along the ramp."),target:"act:turn",value:1,check:s=>s.turns>0},
  lessons:[{title:T("Dört kat yol","Four times the travel"),steps:[
    {text:T("4 cm’ye dokun. Kızak rampada 4 cm ilerlerken yük 1 cm yükselir.","Tap 4 cm. The sled travels 4 cm along the ramp and the load rises 1 cm."),value:2,check:s=>s.rise===1},
    {text:T("4 cm yol, yükü 1 cm yükseltir. Şimdi 8 cm’yi seç ve yükün ne kadar yükseldiğine bak.","At 4 cm the load rises 1 cm. Select 8 cm and watch how far it rises."),value:4,check:s=>s.rise===2 && s.ratio===4},
  ],recap:T("Sürtünmesiz rampada dört kat yol, kuvveti dörtte bire indirir.","On a frictionless slope four times the travel reduces the required force to one quarter.")}],
});
