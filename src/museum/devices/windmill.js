import { mechanism, T } from "./mechanism.js";
import { content } from "../q/windmill.js";
import { axesAt } from "../q/saqiya.js";

export default mechanism({
  model:content,input:"rotor",output:"rotor",min:0,max:8,increment:1,
  pose:(q,n)=>q.pose(n/4),
  read(n) {
    const p=axesAt(n/4,true);
    const summary=T("Kanat mili","Sail shaft")+" "+p.horizontal+" · "+T("Taş mili","Stone shaft")+" "+p.vertical;
    return {...p,summary,report:summary+"\n48 / 12 = 4"};
  },
  controls:[["−¼",n=>n-1],["+¼",n=>n+1],["0",()=>0],["½",()=>2],["1",()=>4],["2",()=>8]],
  views:{genel:{pos:[14,12,23],target:[0,5,0]},ic:{pos:[18,12,-12],target:[0,4,0]}},
  first:{text:T("Öndeki kanatları çeyrek tur döndür.","Give the front sails a quarter turn."),target:"act:turn",value:1,check:s=>s.turns>0},
  lessons:[{title:T("Kanattan taşa","From sail to stone"),steps:[
    {text:T("Araçlar → Mekanizma içinde ½ tur seç. Taş milini kontrol et.","Choose ½ turn in Tools → Mechanism. Check the stone shaft."),value:2,check:s=>s.vertical===2},
    {text:T("Kanat milini 1 tura getir. Küçük çark kaç tur döndü?","Set the sail shaft to 1 turn. How many turns did the small wheel make?"),value:4,check:s=>s.vertical===4},
  ],recap:T("Yatay milde 48 diş, düşey milde 12 pim var. Taş mili dört kat hızlı döner.","48 horizontal teeth drive 12 vertical pegs. The stone shaft turns four times as fast.")}],
});
