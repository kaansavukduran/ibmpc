import { benchLesson } from "./bench-lesson.js";
import { T } from "./mechanism.js";
import { content } from "../q/pendulum-clock.js";
import { tickAt } from "../q/su-song.js";

export default benchLesson({
  model:content,input:"control",output:"wheel",max:30,stops:[0,2,15,30],
  read(n){
    const {angle,seconds}=tickAt(n,true);
    const summary=n+T(" vuruş"," beats")+" · "+seconds.toFixed(2)+" s";
    return {summary,angle,seconds,report:summary+"\nL = 994 mm · "+Math.round(angle*180/Math.PI)+"°"};
  },
  views:{genel:{pos:[10,12,25],target:[0,7,0]},ic:{pos:[0,9,21],target:[0,7,0]}},
  title:T("Tik ve tak","Tick and tock"),
  steps:[
    {text:T("2 vuruş ile tam bir salınım yap. Süreyi oku.","Choose 2 beats for one full oscillation. Read the elapsed time."),value:2,check:s=>Math.abs(s.seconds-2)<.001},
    {text:T("30 vuruş seçerek çarkı bir tur ilerlet.","Select 30 beats to turn the wheel once."),value:30,check:s=>Math.abs(s.angle-2*Math.PI)<1e-8},
  ],
  recap:T("Küçük açılarda T = 2π√(L/g). Her tam salınımda iki diş ilerler.","At small angles T = 2π√(L/g). Each oscillation advances two teeth."),
});
