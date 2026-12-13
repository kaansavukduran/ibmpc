import { mechanism, T } from "./mechanism.js";
import { content, waterClockAt } from "../q/ctesibius.js";

export default mechanism({
  model:content,input:"water",output:"hand",min:0,max:12,increment:1,
  pose:(q,n)=>q.pose(n),
  read(n) {
    const {angle,rise}=waterClockAt(n);
    const summary=n+T(" saat"," h")+" · "+Math.round(angle*180/Math.PI)+"°";
    const report=[summary,T("Şamandıra","Float")+" ↑ "+(rise*10).toFixed(1)+" mm",T("Dişli çevresi","Pitch circumference")+" 3π cm"].join("\n");
    return {summary,report,angle,rise};
  },
  views:{genel:{pos:[4,13,28],target:[0,10,0]},ic:{pos:[0,12,24],target:[0,12,0]}},
  controls:[["−1",n=>n-1],["+1",n=>n+1],...[0,3,6,9,12].map(n=>[n+T(" sa"," h"),()=>n])],
  first:{text:T("Suyu aç. Akış hızını değiştir ve şamandıranın ibreyi nasıl çevirdiğine bak.","Open the tap. Change the flow rate and watch the float turn the hand."),target:"act:turn",value:1,check:s=>s.turns>0},
  lessons:[{title:T("Şamandıradan ibreye","From float to hand"),steps:[
    {text:T("İbreyi altıya çevir. Yarım turda şamandıra 47,1 mm yükselir.","Turn the hand to six. Half a turn raises the float 47.1 mm."),value:6,check:s=>Math.abs(s.angle-Math.PI)<1e-8},
    {text:T("Suyu yeniden aç. İbre tam turu bitirdiğinde çubuk 94,2 mm yükselir.","Open the tap again. One full turn lifts the rack 94.2 mm."),value:12,check:s=>Math.round(s.rise*100)===942},
  ],recap:T("30 mm bölüm çapında bir tur yaklaşık 94,2 mm doğrusaldır. Sabit debi sayesinde bunu zamana çevirebiliriz.","With a 30 mm pitch diameter, one revolution takes about 94.2 mm of travel. A steady flow lets us measure time with that distance.")}],
});
