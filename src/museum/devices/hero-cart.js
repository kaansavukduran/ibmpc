import { benchLesson } from "./bench-lesson.js";
import { T } from "./mechanism.js";
import { content, cartAt } from "../q/hero-cart.js";

export default benchLesson({
  model:content,input:"driver",output:"shaft",max:6,stops:[0,3,5,6],
  read(n){
    const {line,distance}=cartAt(n);
    const summary=T("Konum ","Position ")+distance.toFixed(2)+" cm";
    return {summary,line,distance,report:[summary,T("Çözülen ip ","Line released ")+line.toFixed(2)+" cm",
      ["→","→","→","←","←","→"].map((a,i)=>n===i+1?"["+a+"]":a).join(" ")].join("\n")};
  },
  views:{genel:{pos:[15,14,21],target:[0,5,0]},ic:{pos:[1,10,15],target:[0,6,0]}},
  title:T("İple yazılan komut","Instructions in thread"),
  steps:[
    {text:T("3. adımda konumu oku. İlk pimde yön değişecek.","Read the position at step 3. The first peg reverses direction."),value:3,check:s=>s.distance===6*Math.PI},
    {text:T("5. adımda ip çözülmeye devam ederken arabanın geri gelişini izle.","At step 5 watch the cart reverse as the line continues to unwind."),value:5,check:s=>s.distance===2*Math.PI&&s.line>7},
    {text:T("Son sarımı da çözmek için 6’yı seç.","Choose 6 to unwind the last section."),value:6,check:s=>s.position===6&&s.distance===4*Math.PI},
  ],
  recap:T("İp hep çözülür. Arabanın yönünü pimin çevresindeki sarım belirler.","Line is always released. Winding around a peg determines the direction of travel."),
});
