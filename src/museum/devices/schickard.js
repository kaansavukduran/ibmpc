import { benchLesson } from "./bench-lesson.js";
import { T } from "./mechanism.js";
import { content, carryAt } from "../q/schickard.js";

export default benchLesson({
  model:content,input:"units",output:"tens",max:8,stops:[0,2,3,8],
  read(n){
    const {sum,carry}=carryAt(n);
    const summary="7 + "+n+" = "+sum;
    return {sum,carry,summary,report:summary+"\n"+T("Onlar · Birler","Tens · Units")+"\n"+carry+" · "+sum%10};
  },
  views:{genel:{pos:[3,8,18],target:[0,2,0]},ic:{pos:[0,2.6,12],target:[0,2.6,0]}},
  title:T("Bir dişle elde","Single-tooth carry"),
  steps:[
    {text:T("2 ekleyip 09 değerini oku.","Add 2 to read 09."),value:2,check:s=>s.sum===9&&s.carry===0},
    {text:T("3’ü seç. Birler sıfırlanırken onlar ilerler.","Choose 3. Tens advance as units wrap."),value:3,check:s=>s.sum===10&&s.carry===1},
    {text:T("8’i seçip toplamı tamburlardan oku.","Choose 8 and read the total on the drums."),value:8,check:s=>s.sum===15&&s.carry===1},
  ],
  recap:T("7 + 8 işleminde tambur tek kez 9’dan 0’a geçer. Bir elde oluşur.","In 7 + 8 the drum passes from 9 to 0 once. This generates one carry."),
});
