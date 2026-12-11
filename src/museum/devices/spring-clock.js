import { mechanism, T } from "./mechanism.js";
import { clockAt, content, ticks } from "../q/spring-clock.js";

export default mechanism({
  model:content, input:"barrel", output:"cord", min:0, max:ticks, increment:1,
  pose:(q,n)=>q.pose(n),
  read(n) {
    const p = clockAt(n);
    const summary = T("Vuruş","Beat")+" "+n+"/24 · "+T("Kalan enerji","Energy left")+" "+Math.round(100*p.energy)+"%";
    const report = [summary,T("Fuzesiz tork","Torque without fusee")+" "+p.input.toFixed(2),
      T("Yarıçap","Radius")+" "+p.radius.toFixed(2)+" cm · "+T("Fuzeli tork","Compensated torque")+" "+p.output.toFixed(2),
      n===ticks ? T("Son vuruş tamamlandı. Yeniden kur.","Last beat completed. Wind again.") : T("Tork değerleri başlangıca göredir.","Torque is relative to the start.")].join("\n");
    return {...p,summary,report};
  },
  views:{ genel:{pos:[11,16,22],target:[0,3,0]},ic:{pos:[0,24,9],target:[0,3,0]} },
  controls:[[T("Kur","Wind"),()=>0],["+1",n=>n+1],["12",()=>12],["23",()=>23],["24",()=>24]],
  first:{text:T("Tambura dokun. Sağ çarkın bir diş ilerlediğine dikkat et.","Tap the barrel. Watch the right wheel advance a tooth."),target:"act:turn",value:1,check:s=>s.turns>0},
  lessons:[
    {title:T("Enerji ve kaçış","Energy and release"),steps:[
      {text:T("Araçlar → Mekanizma içinde 12'yi seç. Kalan enerjiye bak.","Choose 12 in Tools → Mechanism. Check the stored energy."),value:12,check:s=>s.energy===0.5},
      {text:T("23'ü seç. Son vuruş için ne kadar enerji kaldı?","Choose 23. How much energy remains for the last beat?"),value:23,check:s=>s.position===23},
      {text:T("+1 ile son dişi ilerlet.","Use +1 to advance the last tooth."),value:24,check:s=>s.energy===0},
    ]},
    {title:T("Torku dengele","Balance the torque"),steps:[
      {text:T("Kur ile başlangıç yarıçapını bul.","Choose Wind to read the initial radius."),value:0,check:s=>s.radius===1},
      {text:T("24'ü seç. Fuzeli ve fuzesiz torkları karşılaştır.","Choose 24. Compare the two torque readings."),value:24,check:s=>s.input===0.5 && s.output===1},
    ],recap:T("Çekiş yarıya inerken yarıçap iki katına çıkar. Çarpımları son vuruşa kadar sabittir.","As the pull halves, the radius doubles. Their product stays constant through the final beat.")},
  ],
});
