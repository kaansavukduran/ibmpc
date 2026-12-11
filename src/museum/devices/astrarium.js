import { benchLesson } from "./bench-lesson.js";
import { T } from "./mechanism.js";
import { content, dialsAt } from "../q/astrarium.js";

export default benchLesson({
  model:content,input:"knob",output:"slow",max:6,stops:[0,1,2,3,6],
  read(n){
    const [fast,,slow]=dialsAt(n);
    const summary=T("Giriş ","Input ")+n+" · "+T("tur","turns");
    return {summary,fast,slow,report:[summary,"24/36 → "+fast.toFixed(2),"24/48 → "+slow.toFixed(2)].join("\n")};
  },
  views:{genel:{pos:[4,22,18],target:[1,1,0]},ic:{pos:[1,23,2],target:[1,1,0]}},
  title:T("İki kadran","Two dials"),
  steps:[
    {text:T("2 tur seç. Sağ kadran başa döndüğünde sol kadranın konumunu oku.","Choose 2 turns. As the right dial returns, read the left one."),value:2,check:s=>s.slow===-1&&s.fast<-1},
    {text:T("6 tur seç. İki işareti yeniden hizala.","Choose 6 turns. Align both marks again."),value:6,check:s=>s.fast===-4&&s.slow===-3},
  ],
  recap:T("Aynı giriş solda dört, sağda üç ters tur üretir. Eksi işareti yönü gösterir.","The same input makes four reverse turns on the left and three on the right. Minus means reverse."),
});
