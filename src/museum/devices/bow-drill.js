import { mechanism, T } from "./mechanism.js";
import { content, spindleAt } from "../q/bow-drill.js";

export default mechanism({
  model:content,input:"bow",output:"bow",min:0,max:8,increment:1,
  pose:(q,n)=>q.pose(n),
  read(n) {
    const p=spindleAt(n);
    const summary=T("Toplam yol","Travel")+" "+n+" cm · "+T("Toplam tur","Total turns")+" "+p.rotations.toFixed(2);
    const report=[summary,T("İleri konum","Forward position")+" "+p.distance+" cm",
      T("Net açı","Net angle")+" "+p.angle.toFixed(2)+" rad"].join("\n");
    return {...p,summary,report};
  },
  views:{genel:{pos:[8,12,19],target:[0,3,0]},ic:{pos:[1,16,9],target:[0,3,0]}},
  controls:[[T("Başlangıç","Start"),()=>0],["+1 cm",n=>n+1],[T("İleri","Forward"),()=>4],[T("Geri","Return"),()=>8]],
  first:{text:T("Yayı hareket ettir ve üstteki işarete bak.","Move the bow and watch the top marker."),target:"act:turn",value:1,check:s=>s.turns>0},
  lessons:[{title:T("Yön değiştir","Reverse direction"),steps:[
    {text:T("Araçlar → Mekanizma içinde İleri seç. 4 cm çekişin kaç tur verdiğini oku.","Select Forward in Tools → Mechanism. Read how many turns a 4 cm stroke produces."),value:4,check:s=>s.position===4 && s.angle===8},
    {text:T("Geri seç. Mil başlangıç açısına döndü. Toplam yol neden sıfır olmadı?","Select Return. The spindle is back at its initial angle. Why is travel still positive?"),value:8,check:s=>s.position===8 && s.angle===0},
  ],recap:T("Her yönde yaklaşık 1,27 tur oldu. Net açı sıfır, toplam dönüş yaklaşık 2,55 tur.","Each stroke made about 1.27 turns. The net angle is zero after about 2.55 turns of travel.")}],
});
