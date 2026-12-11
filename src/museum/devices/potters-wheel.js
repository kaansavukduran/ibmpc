import { mechanism, T } from "./mechanism.js";
import { content, coast } from "../q/potters-wheel.js";

export default mechanism({
  model:content,input:"plate",output:"clay",min:0,max:8,increment:1,
  pose:(q,n)=>q.pose(n),
  read(n) {
    const heavy=coast(n,0.5).speed, light=coast(n,0.25).speed;
    const summary=n+" s · 500 g → "+heavy.toFixed(2)+" rad/s";
    const report=[summary,"250 g → "+light.toFixed(2)+" rad/s",T("Ortak başlangıç hızı","Same initial speed")+" 4 rad/s"].join("\n");
    return {summary,report,light,heavy};
  },
  views:{genel:{pos:[11,13,17],target:[0,3,0]},ic:{pos:[4,18,9],target:[0,3,0]}},
  controls:[[T("Başlangıç","Start"),()=>0],["+1 s",n=>n+1],["4 s",()=>4],["6 s",()=>6],["8 s",()=>8]],
  first:{text:T("Üst tablanın kenarına dokun. Volanı izle.","Tap the top plate near the rim. Watch the flywheel."),target:"act:turn",value:1,check:s=>s.turns>0},
  lessons:[{title:T("Hangi çember önce durur?","Which rim stops first?"),steps:[
    {text:T("Araçlar → Mekanizma ile 4 s seç. İki çemberin hızlarını karşılaştır.","Choose 4 s in Tools → Mechanism. Compare both speeds."),value:4,check:s=>s.light===0 && s.heavy===2},
    {text:T("8 s seç. Ağır çember de durdu mu?","Choose 8 s. Has the heavy rim stopped too?"),value:8,check:s=>s.heavy===0},
  ],recap:T("Sabit fren torkunda aynı yarıçaplı çemberin kütlesini iki katına çıkarmak durma süresini iki katına çıkarır.","At equal radius and constant braking torque, doubling rim mass doubles the stopping time.")}],
});
