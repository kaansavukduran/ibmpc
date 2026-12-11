import { mechanism, T } from "./mechanism.js";
import { content, hoist } from "../q/pulley.js";

export default mechanism({
  model:content,input:"right",output:"load",min:0,max:8,increment:1,
  pose:(q,n)=>q.pose(n),
  read(n) {
    const p=hoist(n);
    const summary=T("Çekiş","Pull")+" "+n+" cm · "+T("Yükselme","Rise")+" "+p.rise.toFixed(2)+" cm";
    const report=[summary,p.load+" N / 4 = "+p.effort+" N",
      T("İdeal iş","Ideal work")+" "+(n*p.effort/100).toFixed(2)+" J"].join("\n");
    return {...p,summary,report};
  },
  views:{genel:{pos:[12,12,22],target:[0,6,0]},ic:{pos:[0,7,22],target:[0,6,0]}},
  controls:[["−1 cm",n=>n-1],["+1 cm",n=>n+1],...[0,4,8].map(n=>[n+" cm",()=>n])],
  first:{text:T("Sağ ip kolunu seç veya Araçlar → Mekanizma ile 1 cm çek.","Select a right run or pull 1 cm in Tools → Mechanism."),target:"act:turn",value:1,check:s=>s.turns>0},
  lessons:[{title:T("Yükü paylaş","Share the load"),steps:[
    {text:T("Mekanizma panelinde 4 cm seç. Alt bloğun yükselmesini ölç.","Choose 4 cm on the Mechanism panel. Measure the rise of the lower block."),value:4,check:s=>s.rise===1 && s.effort===75},
    {text:T("8 cm seç. Yük 2 cm yükseldiğinde yapılan işi oku.","Select 8 cm. Read the work done when the load rises 2 cm."),value:8,check:s=>s.rise===2},
  ],recap:T("75 N × 0,08 m ile 300 N × 0,02 m aynı işi verir. İkisi de 6 J.","75 N × 0.08 m and 300 N × 0.02 m both give 6 J.")}],
});
