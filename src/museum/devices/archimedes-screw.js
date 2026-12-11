import { mechanism, T } from "./mechanism.js";
import { content, liftAt } from "../q/archimedes-screw.js";

export default mechanism({
  model:content,input:"crank",output:"crank",min:0,max:8,increment:1,
  pose:(q,n)=>q.pose(n/2),
  read(n) {
    const p=liftAt(n/2);
    const summary=T("Tur","Turns")+" "+n/2+" · "+T("Yükselme","Rise")+" "+p.rise.toFixed(2)+" cm";
    const report=[summary,T("Eksen boyunca","Along the shaft")+" "+p.travel.toFixed(2)+" cm",
      T("Adım","Pitch")+" 2.4 cm · sin θ = 0.25"].join("\n");
    return {...p,summary,report};
  },
  controls:[["−½",n=>n-1],["+½",n=>n+1],...[0,1,2,4].map(n=>[n+T(" tur"," turns"),()=>2*n])],
  views:{genel:{pos:[9,12,24],target:[0,4,0]},ic:{pos:[0,5,21],target:[0,4,0]}},
  first:{text:T("Kolu yarım tur döndür ve sarmalı izle.","Turn the handle half a revolution and follow the flight."),target:"act:turn",value:1,check:s=>s.turns>0},
  lessons:[{title:T("Suyun yükselişi","Lifting water"),steps:[
    {text:T("Araçlar → Mekanizma içinde 1 turu seç. Suyun mil boyunca ilerlemesini oku.","Select 1 turn in Tools → Mechanism. Read how far the water travels along the shaft."),value:2,check:s=>s.travel===2.4},
    {text:T("4 turu seç. Dört adım sonra su cebinin yükseldiği mesafeyi bul.","Select 4 turns. Read the rise of the water pocket after four pitches."),value:8,check:s=>s.rise===2.4},
  ],recap:T("Eksen boyunca 9,6 cm yolun dörtte biri düşeyde kazanılır.","One quarter of the 9.6 cm of travel along the shaft becomes vertical rise.")}],
});
