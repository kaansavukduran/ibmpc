import { benchLesson } from "./bench-lesson.js";
import { T } from "./mechanism.js";
import { content, deck } from "../q/analytical-engine.js";

const ops=[T("Hazır","Ready"),T("A’yı oku","Load A"),T("B’yi ekle","Add B"),T("A’ya yaz","Store A")];
export default benchLesson({
  model:content,input:"reader",output:"cards",max:12,stops:[0,1,2,3,6,9,11,12],
  read(n){
    const row=deck[n];
    const summary=n+"/12 · "+ops[row.op];
    return {...row,summary,report:summary+"\nA = "+row.a+" · B = "+row.b+"\n"+T("İşlem birimi","Mill")+" = "+row.mill};
  },
  views:{genel:{pos:[6,13,29],target:[0,3,0]},ic:{pos:[0,4,22],target:[0,3,0]}},
  title:T("Kartlarla 4 × 3","Compute 4 × 3 with cards"),
  steps:[
    {text:T("2. kartta 3’ü ekle. A hâlâ sıfırdır.","Add 3 at card 2. A is still zero."),value:2,check:s=>s.a===0&&s.mill===3},
    {text:T("3. kartta sonucu A’ya yaz.","Store the result in A on card 3."),value:3,check:s=>s.a===3&&s.op===3},
    {text:T("11. kartta belleği işlem birimiyle karşılaştır.","Compare the store with the mill at card 11."),value:11,check:s=>s.a===9&&s.mill===12},
    {text:T("12. kartta son toplamı belleğe yaz.","Write the final total to memory with card 12."),value:12,check:s=>s.a===12&&s.b===3},
  ],
  recap:T("Oku, topla ve yaz dizisi dört kez çalıştı. Bellekteki B değişmedi.","Load, add and store ran four times. B stayed unchanged in memory."),
});
