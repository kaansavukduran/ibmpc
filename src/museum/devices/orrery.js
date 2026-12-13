import { benchLesson } from "./bench-lesson.js";
import { T } from "./mechanism.js";
import { content, orbitAt } from "../q/orrery.js";

export default benchLesson({
  model:content,pose:(q,n)=>q.pose(n/2),input:"arm",output:"moon",max:24,stops:[0,1,6,12,24],
  read(n){
    const {earth,moon}=orbitAt(n/2);
    const summary=T("Dünya ","Earth ")+Math.round(-earth*180/Math.PI)+"°";
    return {earth,moon,summary,report:[summary,T("Ay ","Moon ")+(-moon/(2*Math.PI)).toFixed(1)+T(" tur"," turns"),T("Adım ","Step ")+n+" / 24"].join("\n")};
  },
  views:{genel:{pos:[10,17,18],target:[0,2,0]},ic:{pos:[1,21,4],target:[0,2,0]}},
  title:T("Dünya ile taşınan eksen","An axis carried by Earth"),
  steps:[
    {text:T("6. adımda Dünya bir çeyrek tur ilerler. Ay kolunu izle.","Earth travels a quarter turn at step 6. Watch the Moon arm."),value:6,check:s=>s.earth===-Math.PI/2},
    {text:T("24. adımda bir yılı bitir. Ay kaç tur attı?","Finish a year at step 24. How many turns did the Moon make?"),value:24,check:s=>s.moon===12*s.earth&&s.position===24},
  ],
  recap:T("Sabit tablaya göre iki kol aynı yönde döner. Eğitim modelinde bir Dünya turuna on iki Ay turu düşer.",
    "Both arms turn the same way relative to the plate. The model assigns twelve lunar turns to each Earth revolution."),
});
