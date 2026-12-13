// Pairs describe a shared principle. The modern example can implement it
// differently. Avoid implying that it contains the historical machine.
const pairs={};
function pair(ids,oldTR,nowTR,oldEN,nowEN){
  for(const id of ids.split(" "))pairs[id]=[[oldTR,nowTR],[oldEN,nowEN]];
}

pair("lever",
 "Taş ustası|Usta, çubuğun kısa ucunu taşın altına sokar. Uzun uca basınca taş yükselir.",
 "Şişe açacağı|Açacak kapağa dayanır. Uzun sapı kaldırınca kısa uç kapağın kenarını büker.",
 "Stone yard|A mason slips the short end under a stone and presses the long end down to lift it.",
 "Bottle opener|The opener rests on the cap. Lifting the long handle bends the rim with the short end.");
pair("wedge",
 "Yükleme tahtası|Hamallar fıçıyı kaldırmak yerine bir tahta üzerinde arabaya yuvarlardı.",
 "Tekerlekli sandalye rampası|Aynı yüksekliğe daha uzun yoldan çıkarsın. Eğim azaldıkça gereken itme kuvveti azalır.",
 "Loading plank|Porters rolled a barrel up a plank to load it onto a cart.",
 "Wheelchair ramp|A longer ramp reaches the same height with a gentler slope. It takes less force to push uphill.");
pair("bow-drill",
 "Boncuk atölyesi|Yay ileri geri giderken ip, boncuğu delen mili iki yönde döndürürdü.",
 "El matkabı|Kuyumcunun yaylı matkabında da ip mili döndürür. Uç her gidiş gelişte yön değiştirir.",
 "Bead workshop|A bow moved back and forth, turning the spindle both ways to drill a bead.",
 "Jeweller’s bow drill|A cord still turns the shaft on a hand bow drill. The bit reverses on every stroke.");
pair("potters-wheel",
 "Çömlekçi tezgâhı|Usta ağır çarkı ayağıyla hızlandırırdı. Çark dönmeyi sürdürürken iki eliyle kile biçim verirdi.",
 "Pasta sıvama tablası|Spatulayı aynı yerde tutup alt tablayı çevirirsin. Krema tüm çevreye eşit yayılır.",
 "Potter’s bench|A kick spun a heavy wheel. It kept turning while the potter used both hands to shape the clay.",
 "Cake turntable|Hold the spatula still and rotate the stand. Icing spreads evenly around the cake.");
pair("wheel",
 "Kağnı|Öküzler arabayı çekerken tekerlekler döner. Yük, zeminde sürüklenmeden ilerler.",
 "Bisiklet sayacı|Sensör tekerin her turunu sayar. Tur sayısı ile teker çevresini çarparak yolu bulur.",
 "Ox cart|As oxen pulled the cart, the wheels rolled and carried the load clear of the ground.",
 "Bike computer|A sensor counts wheel turns. Multiply the count by the wheel circumference to get distance.");
pair("shaduf",
 "Nil kıyısında sulama|Çiftçi kovayı suya indirirdi. Öteki uçtaki taş, dolu kovayı kanala kaldırmaya yardım ederdi.",
 "Otopark bariyeri|Bazı uzun bariyerlerde kısa uçtaki ağırlık, kolu yukarı kaldırırken motora yardım eder.",
 "Irrigation on the Nile|A farmer lowered the bucket. A stone on the other end helped lift the water to a channel.",
 "Car park barrier|Some long barriers have a weight on the short arm. It helps the motor lift the boom.");
pair("pulley",
 "Yelkenli gemi|Tayfalar halatı birden çok makaradan geçirerek ağır yelkeni daha az kuvvetle çekerdi.",
 "İnşaat vinci|Kancayı dört halat kolu taşıyorsa ideal durumda 4 m halat çekildiğinde yük 1 m yükselir.",
 "Sailing ship|Sailors ran a rope through several pulleys to hoist a heavy sail with less effort.",
 "Construction crane|With four rope sections supporting the hook, hauling in 4 m raises the load 1 m in an ideal system.");
pair("windlass",
 "Kuyu çıkrığı|Kolu çevirince ip ahşap tambura sarılır, kuyu kovası yükselirdi.",
 "Çekici vinci|Motor çelik halatı tambura sarar. Dışarıdaki halat kısaldıkça otomobil çekiciye yaklaşır.",
 "Well crank|Turning the handle wound rope around a wooden drum and lifted the bucket.",
 "Tow truck winch|A motor winds cable onto a drum. As the exposed cable shortens, the car approaches the truck.");
pair("first-gears",
 "Saat atölyesi|Usta diş sayılarını seçerek bir milin diğerinden kaç kat hızlı döneceğini ayarlardı.",
 "El mikseri|Dişliler motorun dönüşünü çırpıcılara iletir. Küçük çark aynı sürede daha çok tur atar.",
 "Clock workshop|A clockmaker chose tooth counts to set how many times one shaft turned for each turn of another.",
 "Hand mixer|Gears transmit rotation from motor to beaters. A smaller driven gear turns more often in the same time.");
pair("ctesibius",
 "Su saati|Düzenli akış kabı doldurur. Yükselen şamandıra geçen zamanı ibreye aktarırdı.",
 "Depo göstergesi|Mekanik yakıt göstergesinde de şamandıra ibreyi oynatır. Bu kez ibre kalan sıvı miktarını gösterir.",
 "Water clock|A steady flow filled a vessel. A rising float moved a pointer to indicate elapsed time.",
 "Tank gauge|A float moves the needle in a mechanical fuel gauge too. Here it tells you how much liquid remains.");
pair("archimedes-screw",
 "Tarla sulama|Eğik vidayı çeviren çiftçi suyu küçük cepler içinde üst kanala taşırdı.",
 "Arıtma tesisi|Büyük bir motorlu vida, atık suyu giriş kanalından daha yüksek bir havuza çıkarır.",
 "Field irrigation|Turning an inclined screw carried small pockets of water up to an irrigation ditch.",
 "Treatment plant|A large motorised screw lifts wastewater from the inlet channel into a higher basin.");
pair("saqiya",
 "Kuyu başı|Çarkın kapları sırayla dolar ve en üstte sulama oluğuna boşalırdı.",
 "Tahıl silosu|Kovalı elevatörün kapları buğdayı alttan alır, yukarıda ters dönüp siloya döker.",
 "At the well|Buckets on a wheel filled in turn and emptied into the irrigation trough at the top.",
 "Grain silo|A bucket elevator scoops up wheat at the bottom and tips it into a silo at the top.");
pair("antikythera",
 "Tutulma takvimi|Bir Saros döngüsündeki 223 ayı işaretleyen kadran, olası tutulma aylarını gösterirdi.",
 "Astronomi uygulaması|Yazılım Ay ile Güneş’in konumlarını hesaplar. Tutulmanın nereden görüleceğini de gösterebilir.",
 "Eclipse calendar|A dial marked 223 months of a Saros cycle and indicated possible eclipse months.",
 "Astronomy app|Software calculates the positions of the Sun and Moon. It can also map where an eclipse is visible.");
pair("water-mill",
 "Dere değirmeni|Su çarkı döndürür, dişliler bu hareketi buğdayı ezen taşa aktarırdı.",
 "Hidroelektrik santrali|Akan su türbini çevirir. Bu kez mil bir jeneratörü döndürür ve elektrik üretilir.",
 "Stream mill|Water turned a wheel. Gears carried the motion to a stone that crushed wheat.",
 "Hydroelectric plant|Flowing water spins a turbine. Its shaft turns a generator to produce electricity.");
pair("odometer",
 "Yol ölçüm arabası|Teker belirli sayıda döndüğünde mekanizma bir taş düşürür, taşlar mesafeyi kaydederdi.",
 "Otomobil kilometre sayacı|Sensör dönüşleri elektrik darbelerine çevirir. Bilgisayar darbeleri sayarak toplam yolu bulur.",
 "Measuring cart|After a set number of wheel turns the mechanism dropped a pebble. The pebbles recorded distance.",
 "Car odometer|A sensor turns rotations into electrical pulses. A computer counts them to calculate total distance.");
pair("trip-hammer",
 "Pirinç dibekleri|Çarktaki çıkıntı kolu kaldırırdı. Kol serbest kalınca tokmak pirincin üstüne düşerdi.",
 "Müzik kutusu|Silindirdeki çıkıntı metal dili önce kaldırır, sonra bırakır. Serbest kalan dil titreşerek ses çıkarır.",
 "Rice pounder|A projection on a wheel lifted a lever. Once released, the pestle fell onto the rice.",
 "Music box|A pin on the cylinder lifts a metal tine, then lets go. The free tine vibrates and makes a sound.");
pair("hero-cart",
 "Otomatik tiyatro|İpin sarım yönü değişince araba geri giderdi. Gösterinin hareketleri önceden planlanırdı.",
 "Robot süpürge|Motorların ileri ve geri dönüş sırasını yazılım belirler. Sensörler rotayı değiştirebilir.",
 "Automatic theatre|Reversing the winding of the cord reversed the cart. Its movements were planned before the show.",
 "Robot vacuum|Software tells the motors when to turn forwards or backwards. Sensors can change the route.");
pair("south-pointing",
 "Yön arabası|Ok başta güneye ayarlanırdı. Tekerlerin yol farkı, oku gövdeye göre ters yönde çevirirdi.",
 "İki tekerli robot|Robot iki tekerin aldığı yol farkından dönüş açısını bulur. Teker kayarsa yön hesabı şaşar.",
 "Direction cart|The pointer was set south. The difference in wheel travel turned it back relative to the cart.",
 "Two-wheel robot|The robot uses the difference in wheel travel to estimate its turn. Wheel slip introduces an error.");
pair("su-song",
 "Saat kulesi|Su dolan kap ağırlaşınca kilit açılır, çark bir adım ilerler ve yeniden tutulurdu.",
 "Devrilen kovalı yağmurölçer|Küçük kap dolunca devrilir. Her devrilme belli miktarda yağışı sayaca ekler.",
 "Clock tower|A filling bucket released the lock. The wheel stepped forward and latched again.",
 "Tipping bucket rain gauge|A small cup tips when full. Each tip adds a known amount of rainfall to the count.");
pair("windmill",
 "Un değirmeni|Rüzgâr kanatları döndürür, dişliler bu dönüşü değirmen taşına iletirdi.",
 "Rüzgâr türbini|Kanatlar mili çevirir. Jeneratör, milin dönme hareketini elektrik enerjisine dönüştürür.",
 "Flour mill|Wind spun the sails and gears transmitted the rotation to the millstone.",
 "Wind turbine|Blades turn a shaft. A generator converts this rotation into electrical energy.");
pair("al-jazari",
 "Sulama pompası|Su çarkının çevirdiği krank pistonu ileri geri sürerdi. Piston sırayla su çeker ve basardı.",
 "Pistonlu kompresör|Motor krankı çevirir. Piston bir yönde hava alır, geri dönerken havayı sıkıştırır.",
 "Irrigation pump|A waterwheel turned a crank, driving a piston back and forth to draw in and expel water.",
 "Piston compressor|A motor turns a crank. The piston draws air in on one stroke and compresses it on the return.");
pair("verge-clock",
 "Kule saati|Dişli sıraları hızlı dönen milin hareketini yavaşlatıp akrebe iletirdi.",
 "Duvar saati|Yelkovan on iki tur atarken akrep bir tur atar. İki ibreyi birbirine dişliler bağlar.",
 "Tower clock|A train of gears slowed the input shaft’s rotation to drive the hour hand.",
 "Wall clock|Gears link the two hands. The minute hand turns twelve times while the hour hand turns once.");
pair("astrarium",
 "Gezegen saati|Tek bir tahrik mili farklı dişli oranlarıyla gök cisimlerinin göstergelerini döndürürdü.",
 "Çok kadranlı kol saati|Ortak bir mekanizma, saat ve takvim göstergelerini farklı hızlarda ilerletir.",
 "Planetary clock|Different gear ratios let one drive shaft turn indicators for several celestial bodies.",
 "Multi-dial watch|One movement advances the time and calendar displays at different rates.");
pair("spring-clock",
 "Taşınabilir saat|Kurma anahtarı yayı gererdi. Yay gevşedikçe dişlileri döndürür, saat çalışırdı.",
 "Kurmalı oyuncak|Anahtarı çevirince yay enerji depolar. Bıraktığında yay çözülür ve tekerlekler döner.",
 "Portable clock|A winding key tightened a spring. As the spring unwound it drove the gears of the clock.",
 "Wind-up toy|Turning the key stores energy in a spring. Release it and the spring unwinds to drive the wheels.");
pair("schickard pascaline",
 "Hesap masası|Birler çarkı 9’dan 0’a geçerken onlar çarkını bir adım ilerletirdi.",
 "Mekanik el sayacı|Kapıdaki görevli her girişte bir kez basar. 99’dan 100’e geçerken üç rakam birden değişir.",
 "Counting desk|When the units wheel rolled from 9 to 0 it advanced the tens wheel by one step.",
 "Hand tally counter|A gate attendant clicks once per visitor. Three digits change together when 99 becomes 100.");
pair("leibniz arithmometer odhner curta",
 "Ticaret hesabı|23 ürünün bedeli için birim fiyatı üç kez ekle, bir basamak kaydır ve iki kez daha ekle.",
 "Yazılı çarpma|Kâğıtta da aynı fikri kullanırsın. Önce 3 ile, sonra 20 ile çarpar ve iki sonucu toplarsın.",
 "Merchant’s ledger|To price 23 items, add the unit price three times, shift one place and add twice more.",
 "Long multiplication|Use the same idea on paper. Multiply by 3 and by 20, then add the two partial products.");
pair("geneva",
 "Film projektörü|Malta haçı filmi bir kare ilerletip durdurur. Kare sabitken ışık perdeye düşer.",
 "Dolum makinesi|Malta haçlı döner tabla şişeyi bir adım taşır. Tabla durunca doldurma başlığı çalışır.",
 "Film projector|A Geneva drive advances the film one frame and stops it. Light passes through the stationary frame.",
 "Filling machine|A Geneva indexing table moves a bottle one position. The filling head works during the pause.");
pair("orrery",
 "Gökbilim dersi|Öğretmen kolu çevirerek Dünya’nın Güneş çevresinde, Ay’ın da Dünya çevresinde dolaşmasını gösterirdi.",
 "Sayısal gökevi|Yazılım her gök cisminin konumunu zamana göre günceller. Bir yılı birkaç saniyede izleyebilirsin.",
 "Astronomy class|Turning a crank showed Earth orbiting the Sun while the Moon travelled around Earth.",
 "Digital planetarium|Software updates the positions of celestial bodies over time. You can watch a year in seconds.");
pair("music-box",
 "Kurmalı müzik kutusu|Silindirdeki her pim bir dili kaldırıp bırakırdı. Pimlerin sırası melodiyi belirlerdi.",
 "Piyano rulosu|Müzik yazılımında notanın satırı sesi, yatay konumu ne zaman çalınacağını belirler.",
 "Wind-up music box|Each pin on the cylinder plucked one tine. The order of the pins determined the melody.",
 "Piano roll|In music software, the row sets the pitch of a note and its horizontal position sets when it plays.");
pair("jacquard",
 "Desenli ipek|Her delikli kart, bir sırada hangi ipliklerin yukarı kalkacağını seçerdi.",
 "Elektronik dokuma tezgâhı|Desen dosyasındaki her satır, o sırada kaldırılacak iplikleri elektronik olarak seçer.",
 "Patterned silk|Each punched card selected the threads to lift for one row of cloth.",
 "Electronic loom|Each row in a pattern file electronically selects the threads to raise for that pass.");
pair("difference-engine",
 "Sayı cetvelleri|Ardışık farkları ekleyerek kareler tablosu hazırlanırdı. Her satır için yeniden çarpmak gerekmezdi.",
 "Bilgisayar grafiği|Bazı çizim algoritmaları bir önceki noktaya küçük farklar ekleyerek eğriyi adım adım çizer.",
 "Number tables|Adding successive differences produced a table of squares without multiplying for each entry.",
 "Computer graphics|Some drawing algorithms trace a curve by adding small differences to the previous point.");
pair("analytical-engine",
 "Babbage’ın tasarımı|Tasarıda kartlar sayıların depodan alınmasını, işlenmesini ve geri yazılmasını yönetiyordu.",
 "İşlemci|Bir program bellekteki sayıları alır, işlem biriminde toplar ve sonucu geri yazar.",
 "Babbage’s design|In the proposed machine, cards directed the transfer of numbers to the mill and back to storage.",
 "Processor|A program fetches numbers from memory, adds them in an arithmetic unit and writes the result back.");
pair("tide-predictor",
 "Liman cetveli|Farklı hızlarda dönen kolların hareketleri toplanır, su yüksekliği kâğıda çizilirdi.",
 "Gelgit uygulaması|Yazılım aynı yerdeki farklı gelgit bileşenlerini toplar. Tekneci sığ limana giriş saatini seçer.",
 "Harbour tables|Motions of arms turning at different speeds were added together to plot water height on paper.",
 "Tide app|Software adds tidal components for a location. A skipper uses the forecast to time entry to a shallow port.");
pair("differential-analyzer",
 "Analog hesap laboratuvarı|Disk ile tekerin temas noktası değiştikçe çıkış hızı değişir. Kalem çözüm eğrisini çizerdi.",
 "Elektronik devre simülasyonu|Yazılım bir kondansatörün boşalmasını küçük zaman adımlarıyla hesaplar. Gerilim giderek azalır.",
 "Analogue computing lab|Moving the wheel’s contact point on the disc varied the output speed. A pen traced the solution.",
 "Circuit simulation|Software calculates a capacitor’s discharge in small time steps. Its voltage gradually falls.");

pair("hollerith",
 "Nüfus sayımı|Karttaki her delik bir yanıtı temsil ederdi. Okuyucu ilgili sayacı ilerletirdi.",
 "Market kasası|Okuyucu barkodu sayıya çevirir. Kasa bu numarayla ürünü bulur ve satışa ekler.",
 "Census|Each punch on a card stood for an answer. A reader advanced the corresponding counter.",
 "Checkout|A scanner reads a barcode as a number. The till looks up the product and adds it to the sale.");
pair("z3",
 "Röleli hesap|Bir rölenin açık veya kapalı olması bir bit bilgiyi temsil ederdi.",
 "Cep hesap makinesi|Çip içindeki elektronik anahtarlar iki durumla çalışır. Sayılar bu bitlerden oluşur.",
 "Relay calculator|An open or closed relay contact represented one bit of information.",
 "Pocket calculator|Electronic switches in a chip have two states. Groups of bits represent numbers.");
pair("colossus",
 "Delikli şerit|Işık algılayıcıları hareket eden şeridin deliklerini elektrik sinyallerine çevirirdi.",
 "Yazıcı|Optik algılayıcı çizgili şeridi okur. Yazıcı kafanın konumunu bu işaretlerden bulur.",
 "Paper tape|Light sensors converted the holes in moving tape into electrical signals.",
 "Printer|An optical sensor reads an encoder strip. The printer uses the marks to locate its moving head.");
pair("eniac",
 "Elektronik sayaç|Bir tüp dizisinde etkin konum 9’dan 0’a dönerken sonraki basamağa bir darbe giderdi.",
 "Sayısal gösterge|Dijital kronometrede bir basamak dolunca bir sonraki basamak ilerler.",
 "Electronic counter|When a ring of tubes rolled from 9 to 0 it sent a pulse to the next decimal place.",
 "Digital display|On a digital stopwatch, a digit rolling over advances the next place.");
pair("baby edsac pdp8",
 "Bellekteki program|Bir işlem bittiğinde makine sıradaki komutu bellekten okuyarak devam ederdi.",
 "Çamaşır makinesi|Denetleyici bellekteki programı izler. Sensörlerden gelen bilgilere göre bir sonraki işlemi seçer.",
 "Stored program|After each operation the machine read its next instruction from memory.",
 "Washing machine|A controller follows a program in memory. Sensor readings help it decide what to do next.");
pair("i4004 kim1 altair",
 "Ön panel|Anahtar veya tuşlarla bir sayı girilir, sonuç lambalardan ya da rakam göstergesinden okunurdu.",
 "Asansör paneli|Denetleyici düğmelerin durumunu okur, seçilen katı belleğe alır ve ışığını yakar.",
 "Front panel|An operator entered a number using switches or keys and read the result on lamps or digits.",
 "Lift panel|The controller reads the buttons, remembers the selected floor and lights its indicator.");
pair("apple1 atari800 vic20 zx81 bbcmicro pc9801 msx cpc464",
 "Karakter ekranı|Bellekteki kod, ekranda hangi harfin ya da işaretin çizileceğini seçerdi.",
 "Otobüs tabelası|Denetleyici yazı kodlarını nokta desenlerine çevirir. LED’ler durak adını gösterir.",
 "Character display|A code in memory selected which letter or symbol to draw on the screen.",
 "Bus sign|A controller turns character codes into dot patterns. LEDs display the name of the stop.");
pair("apple2 pet trs80 c64 spectrum",
 "Ev bilgisayarı|BASIC satırındaki işlemi yorumlayıcı okur ve sonucu ekrana yazardı.",
 "Hesap tablosu|Hücreye =6*7 yazınca yazılım formülü yorumlar ve 42 gösterir. Sayıları değiştirince yeniden hesaplar.",
 "Home computer|A BASIC interpreter read a calculation on a line and printed its result.",
 "Spreadsheet|Enter =6*7 in a cell. The software evaluates the formula and shows 42. Editing the numbers recalculates it.");
pair("ibmpc ibmpcxt ibmpcat deskpro",
 "DOS ve disket|DIR komutu diskin dizinini okur, dosya adlarını ve boyutlarını ekrana yazardı.",
 "Dosya yöneticisi|Klasör açıldığında işletim sistemi yine dizini okur. Dosyalar adları ve simgeleriyle görünür.",
 "DOS and floppy disks|The DIR command read the disk directory and listed file names and sizes.",
 "File manager|Opening a folder still reads a directory. The files appear with names and icons.");
pair("alto mac128 win1 win3 win95 winxp win10 win11",
 "Fareyle çizim|Fare hareketi ekrandaki işaretçinin konumunu değiştirirdi. Düğme basılıyken piksel izleri kalırdı.",
 "Dijital çizim tableti|Kalemin dokunduğu noktalar çizgiye dönüşür. Basınç algılayan modellerde çizginin kalınlığı da değişir.",
 "Mouse drawing|Moving the mouse moved a pointer. Holding the button down left a trail of pixels.",
 "Drawing tablet|Successive pen positions become a line. A pressure-sensitive pen can also change its width.");
pair("amiga",
 "Hareketli grafik|Topun konumu her karede değişirken arka plandaki desen sabit kalırdı.",
 "Telefon animasyonu|Uygulama simgeyi ayrı bir katmanda kaydırır. Arka plan aynı yerde kalabilir.",
 "Moving graphics|The ball changed position in each frame while the background pattern stayed in place.",
 "Phone animation|An app moves an icon on a separate layer while leaving the background in place.");
pair("atarist iphone18",
 "Elektronik klavye|Bir tuşa basmak hangi notanın çalınacağını seçerdi. Nota bilgisi MIDI ile de taşınabilirdi.",
 "Telefon piyanosu|Ekranda dokunduğun tuş bir notayı seçer. Ses devresi örnekleri hoparlöre gönderir.",
 "Electronic keyboard|A key press selected a note. MIDI could carry that note information to another instrument.",
 "Phone piano|The key you touch selects a note. An audio circuit sends the sound to the speaker.");
pair("linux rpi4 steamdeck deckoled macosx",
 "Unix terminali|Bir kullanıcı pwd ile bulunduğu dizini, ls ile dosyalarını görürdü.",
 "Geliştirici bilgisayarı|Aynı komutlar bugün de terminalde çalışır. Komutları bir dosyaya yazarak işleri tekrarlayabilirsin.",
 "Unix terminal|A user ran pwd to see the working directory and ls to list its files.",
 "Developer workstation|The same commands still run in a terminal. A script can repeat a sequence of commands.");
pair("pentium athlon64 m1",
 "Masaüstü işlemcisi|İşlemci bir programın makine komutlarını belleğe yazıldıkları biçimde okurdu.",
 "Uygulama kurulumu|İndirilen programın işlemciye uygun sürümü gerekir. Farklı komut kümeleri için ayrı sürümler olabilir.",
 "Desktop processor|A CPU read a program’s machine instructions from memory.",
 "App installation|Software needs to match the processor. Different instruction sets may require separate builds.");
pair("core pantherlake",
 "Çift çekirdek|İki çekirdek aynı anda iki farklı iş parçacığını çalıştırabilirdi.",
 "Video işleme|Yazılım görüntüyü parçalara böler. Birden fazla çekirdek farklı parçaları aynı anda işler.",
 "Dual core|Two cores could execute two separate threads at the same time.",
 "Video processing|Software divides an image into regions. Multiple cores process different regions in parallel.");
pair("copilotpc",
 "Özel hesap devresi|Grafik kartı, çok sayıda benzer hesabı ana işlemciden devralırdı.",
 "Görüntülü görüşme|Uygun cihazlarda sinir ağı işlemcisi görüntüyü işler ve arka planı ayırmaya yardım eder.",
 "Specialised hardware|A graphics card took over large groups of similar calculations from the main processor.",
 "Video call|On supported devices a neural processor helps separate the subject from the background.");
pair("dynatac",
 "İlk cep telefonu|Bir baz istasyonu konuşmayı sabit telefon şebekesine aktarırdı.",
 "Mobil görüşme|Ses sayısal paketlere çevrilir. Hareket ettikçe bağlantı başka bir baz istasyonuna geçebilir.",
 "Early mobile phone|A base station connected the call to the fixed telephone network.",
 "Mobile call|Speech travels as digital packets. As you move, the call can switch to a different base station.");
pair("simon gridpad newton tabletpc ipad ipadpro",
 "Kalemli el bilgisayarı|Kalemle işaretlenen noktalar bellekte saklanır, ekran el yazısının izini gösterirdi.",
 "Teslimat imzası|Kurye tabletinde parmağın veya kalemin geçtiği konumlar birleştirilerek imza çizilir.",
 "Pen computer|The computer stored pen positions and displayed the trail as handwriting.",
 "Delivery signature|A courier’s tablet joins successive positions of your finger or pen to draw a signature.");
pair("palm nokia9000",
 "Cep düzenleyicisi|Takvim, rehber ve hesap makinesi aynı küçük bilgisayarın belleğini paylaşırdı.",
 "Akıllı telefon|Sipariş tutarını hesaplayıp takvime dönebilirsin. İşletim sistemi uygulamaların durumunu yönetir.",
 "Pocket organiser|A calendar, address book and calculator shared one small computer’s memory.",
 "Smartphone|Calculate an order total and return to your calendar. The operating system manages app state.");
pair("iphone htcdream",
 "Sayısal fotoğraf makinesi|Görüntü algılayıcısı ışığı ölçer, işlemci bu ölçümlerden fotoğraf üretirdi.",
 "Belge tarama|Telefon kamerası sayfayı görüntüler. Yazılım kenarları bulur ve eğik görünen sayfayı düzeltir.",
 "Digital camera|An image sensor measured light and a processor converted those readings into a picture.",
 "Document scanner|A phone photographs a page. Software finds its edges and straightens the perspective.");
pair("odyssey atari2600 nes megadrive snes n64",
 "Salon konsolu|Oyun kolundaki düğmenin durumu okunur, oyuncunun hareketi sonraki görüntüye yansırdı.",
 "Oyun kumandası|Kablosuz kumanda tuş durumlarını paketler hâlinde yollar. Oyun gelen bilgiyle konumu günceller.",
 "Living room console|The game read the controller buttons and updated the player’s position in the next frame.",
 "Game controller|A wireless controller sends button states in packets. The game updates position using those inputs.");
pair("gameboy gba switch switch2",
 "Taşınabilir konsol|Kartuş oyun kodunu taşırdı. Konsol bu kodu okuyup kendi ekranında çalıştırırdı.",
 "Oyun kartı|Bazı kartlar oyunun tamamını taşır. Bazıları indirmeyi gerektirir. Kayıtlar cihazda saklanabilir.",
 "Portable console|A cartridge held program code. The console read it and ran the game on its own display.",
 "Game card|Some cards hold the entire game. Others require a download. Save data can stay on the device.");
pair("ps1 saturn dreamcast ps2 xbox gamecube psp xbox360 ps3 ps4 xboxone ps5disc seriesx",
 "Optik oyun diski|Dönen diskteki izler lazerle okunur, oyun verisi belleğe aktarılırdı.",
 "Disk sürücülü konsol|Birçok oyunda veri dahili depolamaya kurulur. Disk, oyun açılırken kullanım hakkını doğrular.",
 "Optical game disc|A laser read tracks on a spinning disc and transferred game data to memory.",
 "Disc console|Many games install data on internal storage. The disc verifies ownership at launch.");
pair("nds n3ds wiiu",
 "İki ekranlı oyun|Bir ekranda oyun sürerken diğerinde harita veya komutlar görünürdü.",
 "İkinci ekran|Bir yayıncı bir ekranda oyunu oynar, diğerinde yayın ayarlarını yönetir.",
 "Dual-screen play|The game ran on one screen while the other displayed a map or controls.",
 "Second display|A streamer plays on one screen and manages broadcast controls on another.");
pair("wii",
 "Hareket kumandası|İvmeölçer eldeki hareketi elektrik sinyaline çevirirdi.",
 "Telefonla oyun|Telefonu eğdiğinde sensör verisi değişir. Oyun bu veriyi direksiyon komutuna çevirebilir.",
 "Motion controller|An accelerometer converted movements of the hand into electrical signals.",
 "Mobile game|Tilting a phone changes sensor readings. A game can use them to steer a car.");
pair("vita",
 "Dokunmatik oyun|El konsolu, parmağın yüzeydeki konumunu oyuna bir komut olarak iletirdi.",
 "Dizüstü dokunmatik yüzeyi|Parmağını kaydırınca yüzey değişen konumu okur. İşaretçi ekranda ilerler.",
 "Touch game|The handheld passed a finger’s position on a touch surface to the game.",
 "Laptop touchpad|Sliding your finger changes the position read by the pad. The pointer moves on screen.");
pair("ps5 seriess",
 "İndirilen oyun|Oyun dosyaları ağdan alınıp cihazın diskine kaydedilirdi.",
 "SSD’li konsol|Oyun açıldığında gereken bölüm hızlı depolamadan belleğe aktarılır. İndirme ve oynama ayrı işlerdir.",
 "Downloaded games|Game files travelled over a network and were stored on the device’s drive.",
 "SSD console|At launch, the console loads the level from fast storage into memory. Downloading and playing are separate steps.");

pair("pendulum-clock",
 "Sarkaçlı duvar saati|Sarkaç her geçişte mekanizmanın bir diş ilerlemesine izin verirdi. Dişler zamanı sayardı.",
 "Mekanik metronom|Sarkaç düzenli vuruşlarla müzisyene tempo verir. Ağırlığın yerini değiştirince tempo değişir.",
 "Pendulum clock|Each swing released a tooth of the escape wheel. The gear train counted the beats.",
 "Mechanical metronome|A swinging arm gives a musician a steady beat. Sliding the weight changes the tempo.");

export function uses(id,en){
  return pairs[id][Number(en)].map(text=>{
    const [title,body]=text.split("|");
    return {title,body};
  });
}
