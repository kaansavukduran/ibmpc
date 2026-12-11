import { mechanism, T } from "./mechanism.js";
import { content, rows } from "../q/difference-engine.js";

export default mechanism({
  model:content,input:"crank",output:"crank",min:0,max:20,increment:1,
  pose:(q,n)=>q.pose(n),
  read(n) {
    const [value,first,second]=rows[n], summary="x = "+n+" · x² = "+value;
    const report=[summary,"Δ = "+first+" · Δ² = "+second,
      T("Sonraki satır","Next row")+" · "+value+" + "+first+" = "+(value+first),
      "Δ → "+first+" + "+second+" = "+(first+second)].join("\n");
    return {summary,report,value,first,second};
  },
  controls:[[T("Başa dön","Reset"),()=>0],["−1",n=>n-1],["+1",n=>n+1],...[3,9,10,20].map(n=>["x = "+n,()=>n])],
  views:{genel:{pos:[4,10,23],target:[0,3,0]},ic:{pos:[0,3,20],target:[0,3,0]}},
  first:{text:T("Sağdaki kolu çevir. Soldaki sütuna ortadaki sayı eklenir.","Turn the crank on the right. The middle number is added to the left column."),target:"act:turn",value:1,check:s=>s.turns>0},
  lessons:[
    {title:T("Kareleri toplayarak bul","Build squares by addition"),steps:[
      {text:T("Araçlar → Mekanizma ile x = 3 seç. Birinci farkı oku.","Select x = 3 in Tools → Mechanism. Read the first difference."),value:3,check:s=>s.value===9 && s.first===7},
      {text:T("+1 ile bir tur çevir. 9 + 7 sonucunu bul.","Choose +1 to turn once. Read the result of 9 + 7."),value:4,check:s=>s.value===16 && s.first===9,
        why:T("Önceki 7 sonuca eklenirken yeni fark 7 + 2 olur.","The previous 7 is added to the result while the new difference becomes 7 + 2.")},
    ]},
    {title:T("Yüzlere elde","Carry to hundreds"),steps:[
      {text:T("x = 9 seç. Sonuç ve farkı topla.","Choose x = 9. Add the result and the difference."),value:9,check:s=>s.value===81 && s.first===19},
      {text:T("+1 ile 100'e ulaş. En üst çark ilerler.","Choose +1 to reach 100. The top wheel advances."),value:10,check:s=>s.value===100 && s.second===2},
      {text:T("x = 20 seç. İkinci farkın hâlâ 2 olduğunu doğrula.","Choose x = 20. Verify that the second difference is still 2."),value:20,check:s=>s.value===400 && s.second===2},
    ]},
  ],
});
