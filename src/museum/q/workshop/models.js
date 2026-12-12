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

recipes["bow-drill"]=(c,T)=>{
  const [base,pad,shaft,cap,bow]=c.parts;
  stock(base,T,["160 × 90 mm mukavva","160 × 90 mm board"],["İki katın toplam kalınlığı yaklaşık 7 mm olsun.","Use two layers about 7 mm thick in total."],
    ["Tabla kayarsa kaymaz örtü üzerinde çalış.","Use a non-slip mat under a sliding board."],{qty:2,alt:card});
  stock(pad,T,["Ø32 mm kâğıt disk","Ø32 mm paper disc"],["Ortaya çift taraflı bantla değiştirilebilir bir iz pedi koy.","Use removable tape under the marking pad."],
    ["Disk buruşursa değiştir.","Replace a creased disc."],{join:["Diski tablanın merkezine bantla. Üst yüzü kuru kalsın.","Tape the disc at the centre. Keep its face dry."]});
  stock(shaft,T,["Ø10 × 60 mm küt ahşap silindir","Ø10 × 60 mm blunt wooden cylinder"],
    ["Düz, kıymıksız iki uç ve pürüzsüz çevre seç. Dönüşü görmek için yanına çizgi çek.","Choose smooth, flat ends and a splinter-free side. Add a visible stripe."],
    ["Mil kaçıyorsa basıncı azaltıp işarete dik getir.","Ease pressure and realign if the spindle wanders."],
    {mode:"mod",where:dowelShop,alt:["Aynı çapta sıkı sarılmış kâğıt rulo","Tightly rolled paper of the same diameter"]});
  stock(cap,T,["Ø24 mm kalın karton disk","Ø24 mm card disc"],["Alttaki iki diskin merkezinde Ø11 mm boşluk bırak. Üst disk kapalı kalsın.","Leave an 11 mm opening in the lower two discs and keep the top one solid."],
    ["Mil dönmüyorsa içteki tutkal taşmasını temizle.","Remove excess glue inside if the spindle binds."],
    {qty:3,join:["Yatağı milin üstüne geçir ve elinle hafifçe tut. Mil serbest dönsün.","Slip over the spindle and hold lightly by hand. Allow free rotation."]});
  stock(bow,T,["Kavisli karton tutamak ve 180 mm pamuk ip","Curved card handle and 180 mm cotton thread"],
    ["Uçları 100 mm aralıklı tut. İpin gevşek ucunu mil çevresinden bir kez dola.","Keep the ends 100 mm apart. Loop the loose end of the cord around the spindle once."],
    ["Kayarsa ipi biraz kısalt. Takılırsa gevşet. Hızlı sürtme yapma.","If it slips, shorten the cord slightly. If it sticks, loosen it. Keep motion slow."],
    {join:["Tek sarımdan sonra ikinci ucu bağla. Tutamağı yatay ve yavaşça iki yana kaydır.","After one wrap, tie the second end. Move the handle slowly from side to side."]});
  bow.make.steps=[T("Kalıptaki kavisli karton tutamağı kes.","Cut the curved card handle from the pattern."),T("İpin bir ucunu tutamağa bağla, mil çevresinde tek tur dola.","Tie one end to the handle and loop once around the spindle."),bow.make.joins];
  bow.make.safety=T("Yalnızca yavaş dönüşü gözle. Küt uç kullan, delme ve ısıtma yapma. Kesimleri yetişkin yapsın.","Observe slow rotation only. Use blunt ends, avoid drilling or heating and ask an adult to cut the parts.");
  pattern(c,T,"bow-drill",["İpi 31,4 mm kaydırınca işaret yaklaşık bir tur döner. Geri çekerken yön değişir.","Slide the cord 31.4 mm for about one turn. Reverse the stroke to reverse rotation."]);
};

import { wheelGauge } from "./clearance.js";
recipes["potters-wheel"]=(c,T)=>{
  c.workshop.gauge=wheelGauge;
  c.workshop.intro+=" "+T("Önerilen ölçülerle önce tutkalsız prova yap.","Dry-fit the proposed dimensions before gluing.");
  for(const p of c.parts) p.make.source.search=p.make.materials;
};

recipes.shaduf=(c,T)=>lever(c,T,true);
function axle(c,T,winch) {
  const [base,bearings,shaft,left,right]=c.parts;
  stock(base,T,["160 × 100 mm mukavva","160 × 100 mm board"],
    ["Orta çizgide soldan 40 ve 120 mm’yi işaretle.","Mark 40 and 120 mm along the centre line."],
    ["İki ayak aynı çizgide değilse tutkallamadan düzelt.","Align both posts before gluing."],{alt:card});
  stock(bearings,T,["47 mm karton ayak ve kısa pipet","47 mm card post and short straw"],
    ["İki yatağa da 6 mm uzunlukta, iç çapı 5 mm pipet kullan.","For both bearings use a 6 mm straw section with a 5 mm bore."],
    ["Mil takılırsa iki pipeti düz bir çubuk üstünde hizala.","Align the sleeves on a straight rod if it sticks."],
    {qty:2,extra:[glue],join:["Pipetleri iki ayağın tepesine yatay yapıştır. İki açıklık karşı karşıya baksın.","Glue the sleeves horizontally atop the posts with their openings facing each other."]});
  stock(shaft,T,["Ø4 × 100 mm çubuk ve Ø20 × 50 mm tüp","Ø4 × 100 mm dowel and Ø20 × 50 mm tube"],
    ["Tüpün iki ucuna ortası delik kapak ekle. Çubuğun iki ucundan 25 mm boş kalsın.","Cap both ends of the tube with centred holes. Leave 25 mm of rod free at either end."],
    ["Tambur kaçık dönüyorsa iki kapağın merkezini yeniden işaretle.","Re-centre the two caps if the drum wobbles."],
    {mode:"mod",where:dowelShop,join:["Çubuğu ilk pipetten, tamburdan ve ikinci pipetten geçir. Yalnız tambur kapaklarını çubuğa yapıştır.","Thread the rod through one sleeve, the drum and the other sleeve. Glue only the end caps to the rod."]});
  for(const p of [left,right]){
    const crank=winch&&p===right;
    stock(p,T,crank?["50 mm karton kol ve kâğıt tutamak","50 mm card crank and paper grip"]:
      [winch?"Ø33 mm karton disk":"Ø80 mm karton teker",winch?"Ø33 mm card disc":"Ø80 mm card wheel"],
      ["Mil için 4 mm delik aç. Yatakla parça arasında yaklaşık 1 mm boşluk bırak.","Punch a 4 mm shaft hole. Leave about 1 mm clearance to the bearing."],
      ["Sürtüyorsa parçayı dışarı kaydır. Mili yatağa yapıştırma.","Slide outwards if it rubs. Do not glue the axle to its bearing."],
      {extra:[glue],alt:card});
  }
  c.workshop={intro:T(...printNotice),template:"./patterns/"+(winch?"windlass":"wheel")+".svg",finish:winch?
    T("Tambura ipi bantla. Kolu bir tur çevir. Yaklaşık 63 mm ip sarılır. Yük bağlama.","Tape thread to the drum. One turn winds about 63 mm. Keep it unloaded."):
    T("İki tekeri aynı çizgide işaretle. Birini çevirince öteki aynı açıyla dönmeli.","Mark both wheels in line. Both should turn by the same angle.")};
}
recipes.wheel=(c,T)=>axle(c,T,false);
recipes.windlass=(c,T)=>axle(c,T,true);
recipes.pulley=(c,T)=>{
  const [frame,top,bottom,first,last,load]=c.parts;
  const alignment=["İki milin paralelliğini düzelt. Disklerin yanaklara sürtmediğine bak.","Realign the axles parallel and check for rubbing at the cheeks."];
  stock(frame,T,["100 × 70 mm taban ve iki dikme","100 × 70 mm base and two uprights"],
    ["Hafif karton çerçeveye çapraz destek ekle.","Brace the light card frame diagonally."],alignment,{extra:[glue]});
  for(const p of [top,bottom])stock(p,T,["Ø25 mm karton makara","Ø25 mm card pulley"],
    ["İki yana biraz büyük birer disk ekle. Ortada ip için kanal kalsın.","Add slightly larger discs to either side, leaving a groove for the thread."],
    alignment,{qty:2,extra:[["Küt mil ve pipet","Blunt axle and straw"]]});
  stock(first,T,["Tek parça pamuk ip","One continuous cotton cord"],
    ["Üst kirişe bağlamadan önce yolu prova et.","Trace the route before tying the upper end."],
    ["İp atlarsa yanakları genişlet.","Enlarge the cheek discs if the thread slips off."],
    {join:["Üstte sabitle, ilk alt makaranın altından ve ilk üst makaranın üzerinden geçir.","Anchor at the top, go under lower wheel 1 and over upper wheel 1."]});
  stock(last,T,["Aynı ipin serbest ucu","Free end of the same cord"],
    ["İkinci bir ip kesme.","Use the same continuous cord."],alignment,{qty:"—",
      join:["İkinci alt makarayı alttan, son üst makarayı üstten dola. Serbest ucu aşağı sarkıt.","Go under lower wheel 2 and over upper wheel 2. Let the free end hang down."]});
  last.make.steps=[T("İlk üst makaradan çıkan ipi izle.","Trace the thread leaving upper wheel 1."),T("Kolları çaprazlama.","Keep the runs uncrossed."),last.make.joins];
  stock(load,T,["Boş kâğıt kutu","Empty paper box"],["Yalnız boş kutu kullan.","Use an empty box only."],
    ["Kutu eğikse alt milin ortasına taşı.","Centre the box on the lower block if tilted."]);
  c.workshop={template:"./patterns/pulley.svg",intro:T("Dört ip kolu aynı ipin parçaları. Sayısal yük yalnız simülasyon içindir.","Four runs share one thread. The numerical load is simulated only."),
    finish:T("İpi yavaşça 8 cm çek. Alt blok yaklaşık 2 cm yükselir.","Pull 8 cm slowly. The lower block rises about 2 cm."),
    section:`<svg viewBox="0 0 320 190" role="img" aria-label="${T("İp yolu","Cord path")}"><path d="M25 20H290" stroke="currentColor" stroke-width="4"/>
      ${[75,125,175,225].map((x,i)=>`<circle cx="${x}" cy="${i%2?55:134}" r="22" fill="#b5773e"/>`).join("")}
      <path d="M50 20V134a25 25 0 0 0 50 0V55a25 25 0 0 1 50 0V134a25 25 0 0 0 50 0V55a25 25 0 0 1 50 0V140m-7 -9l7 9 7 -9" stroke="#289e99" stroke-width="4" fill="none"/>
      <g fill="currentColor" font-size="13"><text x="60" y="105">1</text><text x="110" y="105">2</text><text x="160" y="105">3</text><text x="210" y="105">4</text><text x="260" y="140">8 cm</text><text x="50" y="182">${T("Açılmış ip yolu","Unfolded path")} · ↑ 2 cm</text></g></svg>`};
};
recipes["first-gears"]=(c,T)=>{
  for(const [i,p] of c.parts.entries()){
    const z=[0,36,20,12,0][i];
    stock(p,T,z?[z+" dişli karton disk",z+" tooth card disc"]:i?["Kâğıt kol","Paper handle"]:["160 × 100 mm taban","160 × 100 mm base"],
      z?["Şablondaki dış çizgiyi kes. + işaretinde perçin için delik aç.","Cut the outer profile. Pierce at + for the fastener."]:["İşaretleri A4 çizimden aktar.","Transfer the marks from the A4 drawing."],
      ["Sıkışırsa mil aralığını ve diş diplerini kontrol et. Zorlamadan tek tek döndür.","Check axle spacing and tooth roots. Turn each wheel gently."],{extra:[z?pin:glue]});
  }
  pattern(c,T,"first-gears",["36 dişliyi bir tur döndür. Ara dişli yönü ters çevirir. 12 dişli çıkış üç tur döner.","Turn the 36-tooth wheel once. The idler reverses direction. The 12-tooth output turns three times."]);
};
