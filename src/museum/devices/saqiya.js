import { mechanism, T } from "./mechanism.js";
import { content, axesAt } from "../q/saqiya.js";

export default mechanism({
  model:content,input:"crown",output:"rotor",min:0,max:8,increment:1,
  pose:(q,n)=>q.pose(n/4),
  read(n) {
    const p=axesAt(n/4);
    const summary=T("Tahrik","Drive")+" "+p.vertical+" · "+T("Kova çarkı","Bucket wheel")+" "+p.horizontal;
    const report=[summary,"32 / 16 = 2",T("Üstten geçen kova sayısı","Bucket passes at the top")+" "+p.horizontal*8].join("\n");
    return {...p,summary,report};
  },
  controls:[["−¼",n=>n-1],["+¼",n=>n+1],["0",()=>0],["½",()=>2],["1",()=>4],["2",()=>8]],
  views:{genel:{pos:[18,15,23],target:[0,4,0]},ic:{pos:[18,13,-7],target:[0,4,0]}},
  first:{text:T("Arkada yatay duran taç çarkı çevir. Öndeki kovaları izle.","Turn the horizontal crown wheel at the back. Watch the buckets in front."),target:"act:turn",value:1,check:s=>s.turns>0},
  lessons:[{title:T("Kovaları say","Count the buckets"),steps:[
    {text:T("Araçlar → Mekanizma ile ½ tur seç. Kovalar tam tur attı mı?","Select ½ turn in Tools → Mechanism. Have the buckets made one full turn?"),value:2,check:s=>s.horizontal===1},
    {text:T("1 tur seç. İki turda sekiz kovadan kaçı üstten geçer?","Select 1 turn. Count the passes of eight buckets in two revolutions."),value:4,check:s=>s.horizontal===2},
  ],recap:T("Düşey mil bir turda 32 pim ilerletir. Yatay mil iki tur ve 16 kova geçişi yapar.","The vertical shaft advances 32 pegs per turn. The horizontal shaft turns twice for 16 bucket passes.")}],
});
