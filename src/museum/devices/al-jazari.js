import { mechanism, T } from "./mechanism.js";
import { content, linkage } from "../q/al-jazari.js";

export default mechanism({
  model: content, input:"crank", output:"rod", min:0, max:360, increment:15,
  pose:(q,n)=>q.pose(n),
  read(n) {
    const { travel, tilt } = linkage(n);
    const summary = T("Krank","Crank")+" "+n+"° · "+T("Piston konumu","Piston position")+" "+travel.toFixed(2)+" cm";
    const report = summary+"\n"+T("Biyel açısı","Rod angle")+" "+(tilt*180/Math.PI).toFixed(1)+"°\n"+T("Strok","Stroke")+" 4 cm";
    return { summary, report, travel };
  },
  views:{ genel:{ pos:[9,19,20], target:[0,1,0] }, ic:{ pos:[0,25,3],target:[0,1,0] } },
  controls:[["−15°",n=>n-15],["+15°",n=>n+15],...[0,90,180,270,360].map(n=>[n+"°",()=>n])],
  first:{ text:T("Krank diskini döndür. Pirinç renkli biyeli izle.","Turn the crank disc and follow the brass rod."),target:"act:turn",value:15,check:s=>s.turns>0 },
  lessons:[
    { title:T("Dönüşten düz harekete","From rotation to sliding"),steps:[
      { text:T("Araçlar → Mekanizma içinde 180° seç. Piston sol uca gelir.","In Tools → Mechanism select 180°. The piston reaches its left limit."),value:180,check:s=>s.position===180 && s.travel===0 },
      { text:T("360° seç. Piston sağ uca kaç santimetre gitti?","Choose 360°. How far did the piston move to the right?"),value:360,check:s=>s.position===360 && s.travel===4,
        why:T("Mil ile pim arasındaki 2 cm, yarım turda iki kez kat edilir.","The 2 cm crank radius gives a 4 cm stroke over half a turn.") },
    ] },
    { title:T("Çeyrek tur","Quarter turn"),steps:[
      { text:T("90° seç. Pistonu tam ortadan uzaklaştıran açıyı oku.","Choose 90°. Read the angle that pulls the piston off the midpoint."),value:90,check:s=>s.position===90 && s.travel<2 },
      { text:T("270° seç. Açı tersine dönerken konumun aynı kaldığını gör.","Choose 270°. Watch the angle reverse at the same piston position."),value:270,check:s=>s.position===270 && s.travel<2 },
    ],recap:T("8 cm biyel eğildiğinde yatay izdüşümü kısalır. Piston 1,75 cm civarında kalır.","Tilting the 8 cm rod shortens its horizontal reach. The piston sits near 1.75 cm.") },
  ],
});
