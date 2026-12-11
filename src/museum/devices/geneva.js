import { benchLesson } from "./bench-lesson.js";
import { T } from "./mechanism.js";
import { content, genevaAt } from "../q/geneva.js";

export default benchLesson({
  model:content,input:"input",output:"cross",max:24,stops:[0,3,4,5,8,16,24],
  read(n){
    const {steps}=genevaAt(n);
    const summary=n*15+"° → "+Math.round(steps*90)+"°";
    return {summary,steps,report:summary+"\n"+T("Çıkış adımı ","Output steps ")+steps.toFixed(2)};
  },
  views:{genel:{pos:[3,21,16],target:[0,1,0]},ic:{pos:[2,16,1],target:[2,2,0]}},
  title:T("Hareket ve bekleme","Motion and dwell"),
  steps:[
    {text:T("3. konumda pim yuvaya girer. 5’i seçerek bir adımı bitir.","At position 3 the pin enters the slot. Select 5 to finish one step."),value:5,check:s=>s.position===5&&Math.abs(s.steps-1)<1e-8},
    {text:T("8’i seç. Pim dönse de haç aynı yerde bekler.","Choose 8. The pin turns while the cross stays still."),value:8,check:s=>s.position===8&&Math.abs(s.steps-1)<1e-8},
    {text:T("24 ile tam turu bitir. Üç adet 90° adımı say.","Select 24 to complete a turn. Count three steps of 90°."),value:24,check:s=>Math.abs(s.steps-3)<1e-8},
  ],
  recap:T("Giriş pimi üç tur döndürür. Her geçiş haça çeyrek tur ekler.","The input turns the pin three times. Each pass adds a quarter turn to the cross."),
});
