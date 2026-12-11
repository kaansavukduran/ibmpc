import { benchLesson } from "./bench-lesson.js";
import { T } from "./mechanism.js";
import { content, counterAt } from "../q/odometer.js";

export default benchLesson({
  model:content,input:"wheel",output:"pointer",max:40,stops:[0,4,20,39,40],
  read(n){
    const {digit,laps}=counterAt(n);
    const summary=n+T(" tur · sayaç "," turns · digit ")+digit;
    return {summary,digit,laps,report:summary+"\n"+T("Tam devir ","Complete revolutions ")+laps};
  },
  views:{genel:{pos:[9,21,14],target:[0,2,0]},ic:{pos:[0,18,3],target:[0,3,0]}},
  title:T("Tek dişten onlu sayaca","From single teeth to decimal counts"),
  steps:[
    {text:T("4 turu seç. Sayaç ilk bölmeye gelsin.","Choose 4 turns to advance one division."),value:4,check:s=>s.digit===1},
    {text:T("20 turda göstergeyi 5’e getir.","Bring the reading to 5 at 20 turns."),value:20,check:s=>s.digit===5},
    {text:T("39’dan 40’a geçişi incele. Sıfıra dönünce tam devir sayısı artar.","Inspect the change from 39 to 40. The revolution count increases on rollover."),value:40,check:s=>s.laps===1&&s.digit===0},
  ],
  recap:T("Bir diş 1/40 tur eder. On bölmeli ölçekte dört diş bir birimdir.","A tooth spans 1/40 turn. Four teeth make one division on the ten-part scale."),
});
