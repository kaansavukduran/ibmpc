import { benchLesson } from "./bench-lesson.js";
import { T } from "./mechanism.js";
import { content, hourTrain } from "../q/verge-clock.js";

export default benchLesson({
  model:content,input:"drive",output:"hand",max:12,stops:[0,3,6,9,12],
  read(n){
    const [,middle,hand]=hourTrain(n);
    const summary=n+T(" tur"," turns")+" · "+Math.round(hand*360)+"°";
    return {summary,middle,hand,report:summary+"\n"+T("Ara mil ","Intermediate shaft ")+middle.toFixed(2)+"\n12/36 × 12/48 = 1/12"};
  },
  views:{genel:{pos:[8,23,17],target:[0,1,0]},ic:{pos:[1,21,3],target:[0,1,0]}},
  title:T("İki kavrama","Two meshes"),
  steps:[
    {text:T("3 giriş turunda ara milin işaretini oku.","Read the sign of the intermediate shaft after 3 turns."),value:3,check:s=>s.middle===-1},
    {text:T("12 giriş turu seç. Akrep hangi yönde döndü?","Choose 12 input turns. Which way did the hour hand turn?"),value:12,check:s=>s.hand===1},
  ],
  recap:T("İki yön değişimi birbirini götürür. Hız önce üçe, sonra dörde bölünür.","The two reversals cancel. Speed is divided first by three and then by four."),
});
