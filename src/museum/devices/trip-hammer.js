import { benchLesson } from "./bench-lesson.js";
import { T } from "./mechanism.js";
import { content, camAt } from "../q/trip-hammer.js";

export default benchLesson({
  model:content,input:"wheel",output:"head",max:8,stops:[0,2,4,6,8],
  read(n){
    const {rise}=camAt(n/8);
    const summary=n*45+"° · "+(10*rise).toFixed(1)+" mm";
    return {summary,rise,report:summary+"\n"+T("Tam çevrim","Full cycle")+" × "+Math.floor(n/8)};
  },
  views:{genel:{pos:[10,11,22],target:[0,4,0]},ic:{pos:[0,5,18],target:[0,4,0]}},
  title:T("Kamın izi","Trace the cam"),
  steps:[
    {text:T("4. adımda çekicin yükseldiği mesafeyi oku.","Read the lift at step 4."),value:4,check:s=>s.rise===1.4},
    {text:T("8. adımda başı örse geri getir.","Return the head to the anvil at step 8."),value:8,check:s=>s.position===8&&s.rise<1e-8},
  ],
  recap:T("7 mm eksantriklik iki uç arasında 14 mm fark üretir.","A 7 mm offset gives a 14 mm stroke between extremes."),
});
