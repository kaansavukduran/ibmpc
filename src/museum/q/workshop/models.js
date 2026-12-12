export const recipes = {};
import { stock } from "./stock.js";

const glue=["Beyaz tutkal","PVA glue"];
const pin=["Kâğıt perçini, 15 mm","15 mm paper fastener"];
const card=["İnce kartonları lif yönleri çapraz olacak şekilde katlayıp yapıştır.","Laminate thin card with alternating grain directions."];
const dowelShop=["Maketçi veya ahşap hobi malzemecisi","Model or woodworking shop"];
const printNotice=["Masaüstü maketi için önerilen ölçüler. A4 kalıbı %100 bas, önce 50 mm çizgiyi ölç. Parçaları yapıştırmadan prova et.",
  "Proposed tabletop model dimensions. Print the A4 pattern at actual size, check the 50 mm line and dry-fit before gluing."];
function pattern(c,T,id,finish) {
  c.workshop={intro:T(...printNotice),template:"./patterns/"+id+".svg",finish:T(...finish)};
}
function lever(c,T,bucket=false) {
  const [base,post,beam,effort,load]=c.parts;
  const length=bucket?100:130;
  stock(base,T,["180 × 70 × 8 mm mukavva","180 × 70 × 8 mm board"],
    ["İki kat 4 mm mukavvayı düz bir ağırlığın altında kurut.","Dry two 4 mm sheets under a flat weight."],
    ["Kaide oynarsa eğri katı değiştir.","Replace a warped layer if the base rocks."],
    {extra:[glue],alt:card,join:["Soldan 60 mm, arka kenardan 22,5 mm ölç. Dikmenin merkezini burada işaretle.","Mark the post centre 60 mm from the left and 22.5 mm from the back edge."]});
  stock(post,T,["40 × 14 × 10 mm mukavva dikme","40 × 14 × 10 mm laminated post"],
    ["Üstten 5 mm aşağıda, enin ortasına perçin gövdesi kadar delik aç.","Punch a hole matching the fastener shank, centred 5 mm below the top."],
    ["Dikme yatıyorsa iki yanına üçgen karton destek yapıştır.","Brace a leaning post with two triangular card gussets."],
    {extra:[glue],join:["Tabana dik yapıştır. Delik öne baksın. Tutkal kuruyana kadar gönye ile destekle.","Glue upright with the hole facing forward. Hold against a square until dry."]});
  stock(beam,T,[length+" × 8 × 2 mm sert karton",length+" × 8 × 2 mm stiff card"],
    ["Soldan 35 mm’deki deliği perçinden biraz geniş aç. Kolun iki ucundan 5 mm içeriyi işaretle.","Make the hole 35 mm from the left slightly wider than the fastener. Mark both ends 5 mm in."],
    ["Kol sıkışırsa perçinin kanatlarını biraz gevşet. Eğiliyorsa hafif bir ikinci kat ekle.","If it binds, ease the fastener legs. Add a light backing strip if the beam bends."],
    {extra:[pin],join:["Perçini kirişten ve dikmeden geçir. Arkada kanatlarını aç, kirişe bastırma. Eklemde tutkal kullanma.","Pass the fastener through beam and post. Spread its legs behind the post without clamping the beam. Keep glue off the joint."]});
  stock(effort,T,bucket?["Boş kâğıt yüksük","Empty paper thimble"]:["10 × 8 mm karton tutamak","10 × 8 mm card pad"],
    ["Hafif bir parça seç. Ağırlığı tek tarafa yığma.","Keep the piece light and centred."],
    ["Uzun uç tabana değerse hareketi küçült.","Limit travel if the long end hits the base."],
    {join:bucket?["Küçük boş kabı sağdaki işaretin altına kâğıt bantla tuttur. Su doldurma.","Tape a small empty cup under the right mark. Keep it dry."]:["Sağdaki işaretin üzerine tutamağı yapıştır. Parmağınla yavaşça bastır.","Glue the pad over the right mark. Press gently with a fingertip."]});
  stock(load,T,["12 mm boş kâğıt kutu ve bant","12 mm empty paper box and tape"],
    ["Kâğıt şeridi dört eşit yüzden katla. Dikişi bantla.","Fold a paper strip into four equal faces and tape the seam."],
    ["Kutu yalpalarsa askıyı kısalt. Kaideyi sabit tut.","Shorten the hanger if the box swings. Hold the base steady."],
    {join:["Kısa ucun işaretine bantla. Kutu merkezi perçinden 30 mm solda kalsın.","Tape beneath the short end mark, 30 mm left of the pivot."]});
  pattern(c,T,bucket?"shaduf":"lever",bucket?
    ["Boş kovayı 10 mm indir. Karşı uç yaklaşık 5 mm yükselir.","Lower the empty bucket 10 mm. The other end rises about 5 mm."]:
    ["Uzun ucu 15 mm indir. Kısa uç yaklaşık 5 mm yükselir. Mesafeleri perçinden itibaren ölç.","Lower the long end 15 mm. The short end rises about 5 mm. Measure each arm from the pivot."]);
}
recipes.lever=lever;

recipes.wedge=(c,T)=>{
  const [base,wedge,ramp,sled,load]=c.parts;
  stock(base,T,["160 × 80 × 4 mm mukavva","160 × 80 × 4 mm board"],
    ["İki katı aynı boyda kes, toplam 8 mm olsun.","Cut two matching layers for 8 mm total thickness."],
    ["Tabla eğilirse iki düz kitap arasında kurut.","Dry the base between flat books if it warps."],{qty:2,extra:[glue],alt:card});
  stock(wedge,T,["30 × 116,19 mm dik kenarlı karton üçgen","Card triangle with 30 and 116.19 mm legs"],
    ["Eğik kenar 120 mm. İki yan duvarın dış yüzleri arasında 54 mm bırak.","Slope length 120 mm. Space the outer faces of the two side walls 54 mm apart."],
    ["Rampa sallanıyorsa üçgenlerin tabanlarını üst üste getirip eşitle.","If the track rocks, stack the triangles and trim the bases to match."],
    {qty:2,extra:[glue],join:["Üçgenleri merkez çizgisinin iki yanına paralel ve dik yapıştır. Yüksek uçları aynı hizaya getir.","Glue both triangles upright, parallel on either side of the centreline. Align the high ends."]});
  stock(ramp,T,["120 × 50 × 3 mm sert karton","120 × 50 × 3 mm stiff card"],
    ["Ölçeği eğim boyunca 0–120 mm işaretle. Yatay izdüşümü ölçme.","Mark 0–120 mm along the slope. Measure on the track itself."],
    ["Yol çökerse ortaya üçüncü bir destek ekle.","If it sags, add a third support in the middle."],
    {join:["İki yan duvarın iç yüzüne taşan karton şeritleri katla. Rampayı şeritlere ortalayarak yapıştır.","Fold card strips into inward ledges on both side walls. Centre and glue the ramp to these ledges."]});
  stock(sled,T,["20 × 28 × 3 mm kaygan yüzlü karton","20 × 28 × 3 mm smooth card"],
    ["20 mm’lik kenar hareket yönünde olsun. Bir kenarına gösterge çiz.","Put the 20 mm side along the motion. Mark an index on one edge."],
    ["Sürtünüyorsa altına tek kat düz bant yapıştır.","Cover the underside with smooth tape if it drags."],
    {alt:["Düz ambalaj kartonu","Smooth packaging card"],join:["Alçak taraftaki kenarı sıfır çizgisine koy. Kızağı rampaya yapıştırma.","Align the downhill edge with zero. Keep the sled free."]});
  stock(load,T,["16 mm kâğıt küp","16 mm paper cube"],["İçi boş, hafif bir küp kullan.","Use a hollow lightweight cube."],
    ["Küp yana kayarsa tabanını yeniden ortalayıp bantla.","Re-centre and tape the cube if it slips sideways."],
    {join:["Küpü kızağın ortasına bantla. Kızağın alt kenarını 40 mm çizgisine kadar it.","Tape the cube to the sled centre. Push the lower edge to the 40 mm line."]});
  pattern(c,T,"wedge",["Aynı köşenin yüksekliğini önce sıfırda, sonra 40 mm’de ölç. Fark 10 mm olmalı.","Measure the same corner at zero and 40 mm. Its height should increase by 10 mm."]);
};
