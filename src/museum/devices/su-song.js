import { benchLesson } from "./bench-lesson.js";
import { T } from "./mechanism.js";
import { content, tickAt } from "../q/su-song.js";

export default benchLesson({
  model:content,input:"control",output:"wheel",max:36,stops:[0,9,18,27,36],
  read(n){
    const {angle}=tickAt(n);
    const summary=n+T(" dolum"," fills")+" · "+Math.round(angle*180/Math.PI)+"°";
    return {angle,summary,report:summary+"\n"+n+" / 36"};
  },
  views:{genel:{pos:[9,13,26],target:[0,7,0]},ic:{pos:[1,9,20],target:[0,8,0]}},
  title:T("Su ile adım say","Count fills"),
  steps:[
    {text:T("9 dolumdan sonra çizgiyi sağa getir.","Move the line to the right after 9 fills."),value:9,check:s=>s.angle===Math.PI/2},
    {text:T("36 dolum ile bir turu tamamla.","Complete a revolution in 36 fills."),value:36,check:s=>s.angle===2*Math.PI},
  ],
  recap:T("Her kepçe 10° ilerler. Sabit süre için her seferinde aynı miktarda suyun aynı hızla akması gerekir.",
    "Each scoop advances 10°. Equal intervals depend on equal volumes at a steady flow."),
});
