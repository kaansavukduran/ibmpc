import { mechanism, T } from "./mechanism.js";
import { rotationAt } from "../q/wheel.js";

export function axleKit(model,winch) {
  return mechanism({
    model,input:"driver",output:"shaft",min:0,max:8,increment:1,
    pose:(q,n)=>q.pose(n/4),
    read(n) {
      const p=rotationAt(n/4);
      const summary = T("Tur","Turns")+" "+n/4+" · "+(winch?T("Sarım","Wound"):T("Yol","Travel"))+" "+(winch?p.drum:p.rim).toFixed(2)+" cm";
      const report=[summary,T("4 cm kol","4 cm arm")+" · "+p.rim.toFixed(2)+" cm",
        T("1 cm mil","1 cm shaft")+" · "+p.drum.toFixed(2)+" cm",T("İdeal oran","Ideal ratio")+" · "+p.ratio].join("\n");
      return {...p,summary,report};
    },
    views:{genel:{pos:[21,15,16],target:[0,5,0]},ic:{pos:[23,7,1],target:[0,5,0]}},
    controls:[["−¼",n=>n-1],["+¼",n=>n+1],["0",()=>0],["½",()=>2],["1",()=>4],["2",()=>8]],
    first:{text:winch?T("Kolu çeyrek tur döndür.","Turn the handle one quarter turn."):T("Sağ tekeri çeyrek tur döndür.","Give the right wheel a quarter turn."),target:"act:turn",value:1,check:s=>s.turns>0},
    lessons:[{title:winch?T("İpi sar","Wind the rope"):T("Turdan yola","From turns to travel"),steps:[
      {text:T("Araçlar → Mekanizma içinde 1'i seç. Çevre ile milin aldığı yolları karşılaştır.","Choose 1 in Tools → Mechanism. Compare travel at the rim and shaft."),value:4,check:s=>s.position===4 && Math.abs(s.rim-8*Math.PI)<1e-8},
      {text:winch?T("2 turu seç. 1 cm yarıçaplı tambur kaç cm ip sarar?","Choose 2 turns. How much line winds onto the 1 cm drum?"):T("2 turu seç. Yolun iki katına çıktığını doğrula.","Choose 2 turns. Check that the distance doubles."),value:8,check:s=>s.position===8 && Math.abs(s.drum-4*Math.PI)<1e-8},
    ],recap:winch?T("Kol, tamburdan dört kat fazla yol alır. İdeal kuvvet kazancı dörttür.","The handle travels four times as far as the drum surface. Ideal mechanical advantage is four."):
      T("Çevre 2πr'dir. 4 cm yarıçaplı teker iki turda yaklaşık 50,27 cm ilerler.","Circumference is 2πr. A 4 cm radius wheel travels about 50.27 cm in two turns.")}],
  });
}
