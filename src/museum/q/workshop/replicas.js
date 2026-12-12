// The keys describe stock for each subassembly, in the model's own named
// part order. The construction steps and checks stay with its 3D source.
const materials={
 base:["Çift kat mukavva ve beyaz tutkal","Laminated board and PVA","İki katı düz bir yüzeyde kurut. Merkezleri tek yüzden aktar.","Dry flat and transfer centres from one face.","Eğrilik varsa iki katın lif yönünü çaprazla.","Cross the grain of successive layers to prevent bowing."],
 disk:["Sert karton disk, pul ve kâğıt perçini","Card disc, washer and split pin","Deliği merkezde aç. Perçini pul üzerinden gevşek kapat.","Punch centrally. Fasten loosely over a washer.","Kenar yalpalarsa perçini çıkarıp merkezi yeniden bul.","Re-centre the pin if the edge wobbles."],
 gear:["Sık dokulu karton, ara pul ve perçin","Dense card, spacer and split pin","Dişleri önce kâğıtta işaretle. Bölüm daireleri birbirine teğet olmalı.","Lay out teeth on paper first. Pitch circles should touch.","Çarkları tek tek çevir. Sıkışan noktada diş arası boşluğu denetle.","Turn each gear by hand. Inspect tooth gaps where it sticks."],
 strip:["Sert karton şerit ve kâğıt bant","Stiff card strip and paper tape","Şeridi düz bir cetvel boyunca kes, kat yerini önce işaretle.","Mark folds first and cut along a straight edge.","Uç sürtüyorsa eğri katı açıp yeniden hizala.","If an end drags, straighten and realign the fold."],
 slider:["Kaygan karton ve iki kılavuz şerit","Smooth card and two guide strips","Hareketli yüzü bantla kapla. Rayların arasına sıkıştırma.","Tape the sliding face. Leave clearance between the rails.","Takılıyorsa rayları uçlarda ve ortada eşit aralığa getir.","Make the rails equally spaced at both ends and in the middle."],
 shaft:["Küt ahşap çubuk ve kâğıt pipet","Blunt dowel and paper straw","Çubuk pipetin içinde zorlanmadan dönmeli.","Choose a dowel that turns freely in the straw.","Yataklara tutkal kaçmışsa pipeti yenile.","Replace a sleeve if glue entered the bore."],
 pointer:["İnce renkli karton ve kalem","Thin coloured card and marker","Okun ucunu kadran çizgilerine göre hizala.","Align the tip to the dial marks.","Kadrana değerse araya ince bir karton pul koy.","Add a card washer if it touches the dial."],
 drum:["Kâğıt tüp ve iki karton kapak","Paper tube and two card end caps","Dikişi tek kat bantla düzleştir. Kapakları aynı merkezden del.","Flatten the seam with tape. Pierce both caps together.","Tambur yalpalarsa kapakları eksende yeniden ortala.","Centre both caps again if the drum wobbles."],
 block:["Katlanmış mukavva ve yapıştırıcı","Folded board and glue","Dik yüzleri gönye ile karşılaştır. Ek yerlerine kulak bırak.","Check upright faces with a square. Leave tabs at joints.","Tabana oturmuyorsa karşılıklı kenarların boylarını eşitle.","Level opposite edges if it rocks."],
 arm:["Çift kat karton kol ve kâğıt perçini","Laminated card arm and split pin","Boyu delik merkezleri arasında ölç. Uçta yırtılma payı bırak.","Measure between hole centres. Leave material around each hole.","Eklem sıkıysa perçini biraz gevşet.","Loosen the fastener slightly if the pivot binds."],
 ribbon:["İnce kâğıt şeritler ve renkli kalem","Paper strips and coloured pencil","Önce tek örnekte çizgi aralığını kontrol et.","Check spacing on a single sample first.","İşaret kaçarsa aynı başlangıç çizgisinden yeniden ölç.","Measure from the same datum if marks drift."],
 cord:["İnce pamuk ip ve bant","Cotton thread and tape","Kılavuzda takılmayan, az esneyen ip kullan.","Use low-stretch thread that slides through the guide.","İp üst üste biniyorsa gevşetip tek kat sar.","Unwind crossed turns and wind in one layer."],
 ball:["Hafif kâğıt küre ve bant","Light paper ball and tape","Kâğıdı hafifçe yuvarlayıp merkezi işaretle.","Roll the paper lightly and mark the centre.","Kol eğiliyorsa kâğıt miktarını azalt.","Use less paper if the arm bends."],
 blades:["Karton çark ve eşit kâğıt kanatlar","Card rotor and matching paper blades","Kanat boylarını tek bir kalıptan aktar. Kuru çalıştır.","Trace blades from one template. Operate dry.","Denge bozulursa karşılıklı kanatları eşleştir.","Match opposite blades to restore balance."],
 counter:["Kâğıt tüpler ve basamak şeritleri","Paper tubes and digit bands","Bir çevreyi on eşit aralığa böl. Sıfırları aynı çizgiye getir.","Divide each circumference into ten equal spaces. Align zeros.","Bir rakam kayıyorsa bant ekini ve sıfır çizgisini eşleştir.","Align the seam and zero mark if digits drift."],
 card:["Delikli kart için sert kâğıt","Stiff paper for punched cards","Köşeyi yön işaretiyle belirt. Delik sıralarını aynı kalıptan aktar.","Mark the feed corner. Copy hole rows from one template.","Kartı ters çevirmeden kılavuz çizgisine geri getir.","Return the card to its guide without flipping it."],
 signal:["Karton pano ve iki renkli boncuk","Card panel and two colours of beads","Bir rengi açık, diğerini kapalı durum için ayır.","Use one colour for on and another for off.","Renk sırası karışırsa soldan sağa konumları numarala.","Number positions left to right if colours get mixed up."]
};
export const layouts={};
export function replicaGuide(id,c,T){
 const layout=layouts[id];
 if(!layout)return;
 const [keys,tr,en]=layout;
 const rows=keys.split(" ");
 if(rows.length!==c.parts.length)throw Error("Workshop layout mismatch: "+id);
 const shop=T("Kırtasiye ve maket malzemecisi","Stationery and model shop");
 c.parts.forEach((p,i)=>{
   const m=p.make,k=rows[i];
   const [a,b,s,t,r,u]=materials[k];
   const item=T(a,b);
   const rotary=["gear","disk","arm","shaft","drum","blades"].includes(k);
   if(!m.source?.names?.length){
     if(id!=="antikythera" && !(id==="hero-cart" && m.materials.length>1))m.materials=[item];
     m.source={names:m.materials,where:[shop],search:m.materials,spec:T(s,t),alt:rotary?
       T("Hareketi önce kâğıt şablonda perçinle prova et.","Try the motion with a paper pattern and split pin first."):
       T("Kuru ve düz ambalaj kartonu da kullanılabilir.","Dry flat packaging card can also be used.")};
     m.tools=[...new Set([...m.tools,T("Gönye","Square"),...(rotary?[T("Pergel ve delgeç","Compass and punch")]:[])])];
   }
   m.remedy??=T(r,u);
 });
 c.workshop={intro:T("Masaüstü eğitim maketi. Hareketi göstermek için parçaları önce kâğıtta prova et. Gerçek boyut ve yükleri uygulama.",
   "Tabletop teaching model. Dry-fit the paper parts to study the motion. Use model dimensions and no real load."),finish:T(tr,en)};
 if(id==="pascaline")c.workshop.template="./patterns/carry.svg";
}
Object.assign(layouts,{
 ctesibius:["base ribbon slider gear pointer","Su seviyesini mavi şeritle yükselt. Kremayerin dişleri pinyonu ve ibreyi sürükler.","Raise the blue level strip. The rack drives the pinion and hand."],
 "archimedes-screw":["base block block drum arm","Alt uçtan başlayıp sarmalın bir aralığını işaretle. Kolu çevirirken cebin çıkışa gidişini izle.","Mark one pocket near the lower end. Turn the crank and follow its progress towards the outlet."],
 saqiya:["base block gear shaft blades","Bir kovayı renklendir. Yatay ve düşey millerin farklı eksenlerde döndüğünü izle.","Colour one bucket and follow the two perpendicular axes."],
 antikythera:["base gear gear gear pointer","Yıl ve Ay çarklarının aynı anda başlangıç çizgisinden ayrılışını izle. İnce dişler için önce büyük bir kâğıt kopya kullan.","Watch the year and Moon indicators leave their marks. Try an enlarged paper copy before fine teeth."],
 "water-mill":["base blades gear gear disk","60 dişli çarkı bir tur çevir. 12 dişli çıkış ters yönde beş tur atar.","One turn of the 60-tooth driver gives five reverse turns at the 12-tooth output."],
 odometer:["base shaft disk gear pointer","Tek ağızlı vidayı bir tur çevirince sayaç bir diş ilerler. 40 adımda başlangıcı bulur.","One worm turn advances one tooth. Forty steps bring the counter home."],
 "trip-hammer":["base blades disk arm block","Kamdaki en uzak noktayı işaretle. Kâğıt başın hangi anda yükseldiğini izle. Ek ağırlık koyma.","Mark the high spot on the cam. Observe when the paper head rises. Add no weight."],
 "hero-cart":["base block drum disk disk","İpin pim çevresindeki sarım yönünü izle. Yön değişince aynı çekiş tekerleri tersine döndürür.","Trace the winding at each peg. A change of wrap reverses the wheels during the same pull."],
 "south-pointing":["base block disk disk gear pointer","Tekerlerin aldığı yollar farklılaştığında okun gövdeye göre açısını izle. Başlangıç yönünü elle belirle.","Set the initial heading by hand. Watch the pointer relative to the body as the wheels travel different distances."]
});

Object.assign(layouts,{
 "su-song":["base shaft blades strip arm","Kepçenin konumu değişince tutucu kolun çarkı hangi anda bıraktığına bak. Suyu kâğıt işaretle temsil et.","Use a paper mark for water. Watch the catch release the wheel as a scoop advances."],
 windmill:["base block gear shaft blades","Bir kanadı izle. Milin dönüşünü taç çark üzerinden düşey eksene aktar.","Follow one blade through the crown gear to the vertical shaft."],
 "al-jazari":["base strip disk slider arm","Krankı bir tur yavaşça çevir. Piston iki uçtan geçip başladığı konuma döner. Raylarla biyel arasında boşluk bırak.","One crank turn moves the piston to both extremes and back. Leave clearance between rod and guides."],
 "verge-clock":["base gear gear gear pointer","Giriş ve akrep çarkında birer diş boya. Ara milin hızı nasıl düşürdüğünü izle.","Colour a tooth on input and hour gears. Observe the speed reduction at the compound shaft."],
 astrarium:["base gear gear gear drum","Ortak giriş bir tur döndüğünde 36 dişli çark 2/3, 48 dişli çark 1/2 tur döner.","One input turn drives the 36-tooth wheel through 2/3 turn and the 48-tooth wheel through 1/2 turn."],
 "spring-clock":["base drum disk gear pointer cord","İpin koniye temas ettiği yarıçapı izle. Karton makette yayı elle çevirme hareketi temsil eder. Gerçek zemberek kullanma.","Observe the changing cord radius. Turn by hand to represent the spring. Use no wound spring."]
});

Object.assign(layouts,{
 schickard:["base counter counter pointer","Birleri 9 konumuna al. Tek dişin, onlar tamburunu yalnız sıfıra geçişte ilerlettiğini izle.","Set units to 9. Watch the single tooth advance tens only at rollover."],
 pascaline:["block strip disk shaft shaft slider drum arm gear","Önce iki kadranla çalış. Birlerde 9 üzerine bir adım ekle. Birler 0 olurken elde kolu onlar çarkını bir adım ilerletir.","Start with two dials. Advance units from 9 by one. Watch the carry lever advance tens as units return to 0."],
 "pendulum-clock":["base shaft gear arm","Sarkacı küçük bir açıdan bırak. Sağ ve sol uçta kaçış çarkının serbest kalan dişini izle.","Release the pendulum at a small angle. Watch which tooth escapes at either end."],
 leibniz:["base drum counter slider arm","Taşıyıcıyı bir basamak kaydır. Tambur aynı turu yaparken etki ettiği basamak değişir.","Shift the carriage one position. The same drum turn now acts on another place."],
 geneva:["base gear gear arm disk","Sürücü piminin yuvaya girişini ve çıkışını ayrı ayrı izle. Haç, pim dışarıdayken bekler.","Track the pin entering and leaving the slot. The cross dwells between engagements."],
 orrery:["base arm ball arm ball","Dünya kolu Güneş çevresinde ilerlerken Ay kolunu Dünya merkezinden izle. Boyutlar ölçekli değildir.","Follow the Moon arm from Earth as Earth orbits the Sun. Sizes are schematic."],
 "music-box":["base block drum arm strip","İlk pimin hangi tarak diline değdiğini izle. Karton tarak sıralamayı gösterir, gerçek ses için ayarlı tarak gerekir.","Observe which tine meets the first pin. Card shows timing. A tuned comb is needed for sound."]
});

Object.assign(layouts,{
 jacquard:["base card strip block ribbon","Bir kartı ışığa tut. Deliklerin karşısına renkli şeritleri diz. İkinci kartı kaydırınca seçilen şeritlerin değişimini izle.","Hold one card up to the light. Match strips to holes. Slide in another card to change the selection."],
 arithmometer:["base drum counter slider arm","Aynı değeri iki tur ekle. Aktarım tamamlanmadan taşıyıcıyı kaydırma.","Add the same value over two turns. Wait for the carry before moving the carriage."],
 "difference-engine":["base counter counter counter arm","0, 1 ve 2 ile başla. Önce birinci farkı sonuca, sonra 2’yi birinci farka ekle. Sonuçlar 1, 4, 9 olur.","Begin at 0, 1 and 2. Add first difference to result, then 2 to first difference. Results are 1, 4, 9."],
 "analytical-engine":["base counter counter counter block card","A ve B değerlerini kâğıda yaz. Bir komut kartı seç. İşlemi ve sonucun belleğe geri dönüşünü izle.","Write A and B on paper. Choose an instruction card. Trace the operation and return to storage."],
 "tide-predictor":["base disk disk disk disk disk pointer","Her çarkın merkez çizgisinden yukarı ve aşağı sapmasını ayrı renklerle işaretle. Toplam gösterge işaretli sapmaların toplamını izler.","Mark positive and negative heights in different colours. The pointer follows their signed sum."],
 odhner:["base drum counter slider arm","Pim sayısını değiştir. Tek turda sayaçtaki artışı iki ayar için karşılaştır.","Vary the pin count. Compare one-turn increments for two settings."],
 hollerith:["base card signal counter","Bir karttaki açık delikleri say. Boncukları aynı sütunlara taşı. İkinci kartta toplanan değeri izle.","Count open holes. Move beads to those columns and accumulate a second card."],
 "differential-analyzer":["base disk disk slider pointer","Temas tekerini diskin merkezine getir. Merkezde hız sıfıra yaklaşır. Karşı tarafa geçince yön değişir.","Move the roller to the disc centre. Speed approaches zero and reverses across the centre."]
});
Object.assign(layouts,{
 z3:["base ribbon signal signal","0101 + 0101 işlemini röle maketinde renklerle takip et. Sonuç 1010.","Trace 0101 + 0101 on the relay model. The result is 1010."],
 colossus:["base ribbon signal counter","1011 ile 1010 şeritlerini üst üste koy. Eşleşen üç konumu işaretle.","Overlay 1011 and 1010 and mark the three matching positions."],
 eniac:["base signal counter counter","8 + 7 için birler göstergesini 5 konumuna getir. Ayrı bir renkle elde 1’i göster.","Set units to 5 for 8 + 7. Mark carry 1 with a different colour."],
 curta:["base drum counter slider arm","Bir basamak seç. Ortadaki kademeli tamburun bir turda hangi sayacı ilerlettiğini izle.","Choose a digit. Follow the central drum to the register it advances in a turn."],
 baby:["base signal signal signal","Bellekteki başlangıç bitlerini kâğıda kaydet. İşlem sonrası değişen konumları işaretle.","Copy initial memory bits onto paper. Mark positions changed by execution."],
 edsac:["base ribbon signal signal","Komut şeridini bir satır ilerlet. Çıkış ile toplayıcının durumunu karşılaştır.","Advance the instruction strip a row. Compare the output with the accumulator."],
 pdp8:["base signal signal signal","On iki anahtarı dörder değil üçer bitlik gruplara ayır. Her üçlü bir sekizlik rakamı gösterir.","Group the twelve switches into threes. Each triple represents an octal digit."],
 i4004:["base card signal signal","Dört bitlik akümülatörde 15 üzerine 1 eklenince sıfıra dönüşü ve elde bitini izle.","Observe wraparound and carry when adding 1 to 15 in a four-bit accumulator."]
});
