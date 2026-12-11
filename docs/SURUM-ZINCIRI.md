# Bilgisayar Müzesi · Denetim ve sürüm zinciri

11 Aralık 2026 · İncelenen temel `4.26.0`, commit `8a4ea2c`. Sürüm numaraları ve yeni sergi adayları öneridir. Bu belge, birleşik plandaki E/X/P/B/U işlerinin güncel durumunu ve yayın sırasını verir.

**İlerleme.** [4.29.0 IBM PC 5150](IBM-5150.md) ortak model, iki dilli dersler ve kalıcı disket kontrolüyle uygulandı. `4.27.0` denetim ve POST düzeltmeleriyle, `4.28.0` Pascaline bağlantıları ve çağ filtresiyle uygulandı. PC Topla tarayıcı paketi 11/11 geçti. Aşağıdaki tarihsel temel, ilk 4.26.0 incelemesinin bulgularını saklar. Güncel değişiklikler [sürüm notlarında](../CHANGELOG.md) ve [birleşik planda](PLAN-BIRLESIK.md#11-gerçek-ilerleme).

## 1. Karar özeti

1. **4.27–4.29 ile temeli doğrula.** Kapağın tam açıldığını kanıtlayarak fizik denetimini tekrarlanabilir yap. Pascaline'i referans örnek olarak tamamla. IBM PC 5150'yi parça ve montaj standardına geçir. Katalog, mekanik durak, cihaz ve PC Topla arasındaki gezinmeyi doğrula.
2. **4.30–4.34 ile tarihsel yolu tamamla.** GearsGears'tan gelen 39 durağı müzedeki gerçek sayfalara bağla. Mekanik hesap ile 1970'lerin kişisel bilgisayarı arasına elektromekanik ve elektronik hesaplama zincirini ekle. Mevcut 8/16 bit ev sistemlerini ve ilk PC toplama tezgâhlarını dönemine göre düzelt.
3. **4.35–4.39 ile PC toplama ve konsol nesillerini derinleştir.** ATX, PCIe/SATA ve güncel kasa montajını çalışan senaryolara bağla. Konsollarda kartuş, optik disk, hareket, dijital dağıtım, SSD ve hibrit el konsolu çizgilerini tamamla. Taşınabilir ve yükseltilebilir platformları ayrı işle.
4. **4.40 ile yayın adayı çıkar.** Her durakta ilan edilen özellik, kaynak ve test sonucu aynı sürümde tutarlı olsun. Sürüm ilerlemesi kurtarılabilen bir yayın ve geri dönüş noktası üretsin.

Burada “kapsamlı” hedef, bir teknoloji adımını temsil eden cihazı çalışma biçimi, donanım, ders ve mümkünse montajıyla göstermek. Tüm ticari modelleri numaralarına kadar sıralama işi sürekli bir katalog kuyruğu olarak yürütülür. Aynı cihazın farklı anakart, bölge ve seri revizyonları varyant olarak tutulur.

## 2. Claude’un teslim ettikleri

| Sürüm çizgisi | Depoda karşılığı | Açık iş |
|---|---|---|
| 4.11–4.13 | Üç kanat, ortak gezinme/tema, PC Topla alt ağacı ve GearsGears motor/verisi. GearsGears matematik, kaynak ve yapım verisi `src/museum/pre` altında. | Terminal Kadıköy kabukları ile bağımsız kursu ayrı olgunluklarda. Dişli tezgâhı ve durak ilerlemesi uçtan uca tamamlanmamış. |
| 4.14–4.17 | 1981 teknik kılavuz biçimi, IBM Plex arayüz fontları, PxPlus ekran fontları, PC Topla teması ve 6 çağda 39 mekanik durak kartı. | Kart, etkileşimli cihaz, kaynak doğrulaması ve yapım rehberi durumları birbirine karışabiliyor. |
| 4.18–4.22 | Exploded-3d-q standardı, ayrı parça sayfası, otomatik fizik/içerik testi, montaj ve malzeme sekmeleri. Cihazlarda tek yol ders rehberi, araçlar menüsü ve geniş ekranda yan yana düzen. | `Q_LOADERS` yalnız Pascaline'i yükler. Eski cihazlar, IBM PC ve PC Topla görselleri farklı motor ve veri sözleşmelerinde. |
| 4.23–4.25 | Varsayılan koyu tema, hareketle yeniden döşenen çevre birimi kabloları ve 5150'de 32 derslik tek yol. | Kablo görseli elektriksel doğruluk kanıtı vermiyor. Çıkış bağlantıları, sapma, bükülme ve sökmeden önce ayırma cihaz bazında denetlenmeli. |
| 4.26 | Pascaline canlı cihazı ile parça sayfası aynı geometriyi kullanıyor. Elde zinciri, tümleyen, parça çıkarınca arıza ve beş ders. | Geri dönüşü kesen kilit tırnağı açıkça model dışı. Dış ölçüler yaklaşık. Dokuz parça grubunun fizik kontrolü, tarihsel modelin birebir doğruluğunu belgelemiyor. |

Dayanak: [commit özeti ve sürümler](../CHANGELOG.md), [birleşik planın gerçekleşen işleri](PLAN-BIRLESIK.md#11-gerçek-ilerleme), [mekanik taşıma planı](PLAN-ONCESI.md), [PC Topla devam planı](../src/apps/pctopla/docs/DEVAM-PLANI.md).

## 3. Kronolojik kapsam ve boşluklar

**51 cihaz kaydı** = 50 genel cihaz yükleyicisi + özel 5150 sayfası. Bunun içinde 11 konsol, 14 PC, 8 yazılım, 6 telefon, 6 tablet/PDA, 5 işlemci ve 1 mekanik kayıt var. **39 mekanik durağın** biri Pascaline ile örtüşüyor. 39 duraktan 27’si kaynak bağlantılı, 10’u tartışmalı, 2’si varsayım statüsünde. Katalogda farklı ürünleri tek kayıtta birleştiren kartlar da var. Tek exploded-3d-q rotası Pascaline. IBM PC'de x86 emülasyonu, Altair'de işlemci emülasyonu, Apple II/PET/TRS-80/C64/Spectrum'da işlemci emülasyonlu kod alanı, NES ve Game Boy'da ROM emülasyonu var. Diğer 41 kayıt katalogda öğretici simülasyon düzeyinde. Pascaline mekanizma modeli sınıfında.

| Dönem | Bugünkü kapsam | Açık, hedef ve doğrulama konusu |
|---|---|---|
| Tarih öncesi–1300 | Kaldıraç, kama, makara, çark, su saatleri, Antikythera, güneyi gösteren araba, El-Cezeri dahil kart ve kaynak verisi. | Güç, oran, düzenleme ve geri beslemeyi çalışan modellerle göster. Antikythera ve güney arabasında yeniden kurma varsayımlarını sergile. Abaküs ve hesap çubuklarıyla mekanik hesap dışındaki sayma geleneğini ekle. |
| 1300–1850 | Eşapman, Astrarium, fuze, Schickard, Pascaline, sarkaç, Leibniz, Jacquard, Arithmometre ve iki Babbage tasarımı. | Pascaline dışındaki duraklarda yerel 3B deneyim eksik. Napier çubukları ve sürgülü cetveli aday yap. Jacquard'da kart/desen deneyimi, Fark Makinesi'nde sonlu fark, Analitik Makine'de bellek/işlem ayrımı. Prototip, tasarım ve sonradan yapılmış rekonstrüksiyon tarihlerini ayır. |
| 1850–1950 | Kelvin gelgit makinesi, Odhner, Diferansiyel Analizör, Curta kartları. | Hollerith, röle mantığı (Z3), Colossus, ENIAC, saklı program (Manchester Baby veya EDSAC) eksik. Analog, elektromekanik ve elektronik hatlar örtüşür. Bir darbe sayacı, delikli kart veya küçük saklı program görevi ile aralarındaki farkı öğret. |
| 1950–1976 | Odyssey (1972), Alto (1973), Altair (1975). | Kurumsal bilgisayar ve mikroişlemci arasında boşluk: UNIVAC I, transistörlü bir örnek, System/360, PDP-8/PDP-11, 4004 ve 8008; kitler için Kenbak-1, Mark-8, KIM-1, Apple I/IMSAI uygun adaylar. Çekirdek bellek, teyp, terminal, veri yolu ve ön panel için yeniden kullanılabilir küçük deneyler. |
| 1977–1989 | Apple II, PET, TRS-80, Atari 2600, 5150, C64, Spectrum, Famicom/NES, AT, Mac, Amiga, ST, Windows 1.0, Game Boy ve GRiDPad. | IBM 5160 XT, klon uyumluluğu için Compaq Portable veya Columbia, Tandy 1000, PS/2 ve VGA/MCA, Compaq 386. Ev hattında Atari 8-bit, VIC-20, ZX81, BBC Micro, MSX, Amstrad CPC, PC-98 ve dönemin kit örnekleri. Atari 2600'de 6507/TIA ile Odyssey'deki işlemcisiz devreyi, Famicom ile bölgesel NES donanımını ayrı ele al. |
| 1990–2005 | 386/W3.0, Linux, Pentium, Win95/XP, Mac OS X, Athlon 64, PS1/PS2/Xbox, PDA ve telefonlar. | 486, PCI/ISA, Socket 7/Slot 1/Socket A, AGP/IDE/SATA geçişleri; grafik hızlandırıcı ve ses kartı. Konsollarda 1988’de Japonya’da başlayan Mega Drive hattı, SNES, Neo Geo/PC Engine, Saturn, N64, Dreamcast, GameCube, GBA, DS ve PSP boşluğu. Her yeni kasa ve dönem için bir çalışan ders seç. |
| 2006–2015 | Intel Core, iPhone/Android/iPad, PS4 ve Xbox One kartı, Windows 10. Atölyede sabit 2006 senaryosu. | PC Topla Katman B gerçek seçilebilir aileleri eksik. Xbox 360, PS3, Wii, Wii U, 3DS, Vita ve Xbox One/PS4 ayrımı. UEFI/Secure Boot, çok çekirdek, HDD→SSD, PCIe nesilleri ve mobil SoC hattı. |
| 2016–2026 | Güncel PC Topla, Switch/Switch 2, PS5 ve Xbox Series kartı, Steam Deck, M1 Mac/iPad, Win11, Copilot+ ve Panther Lake. | PS5, Series X ve Series S ayrı revizyonlar. Ayrı hatlarda AM4/AM5 ve Intel DDR4/DDR5, Mini-ITX/SFX, modüler dizüstü/SBC, lehimli dizüstü ve telefon, birleşik bellekli SoC. Steam Deck LCD/OLED varyantları, güncel el PC'leri ve son yılların kayıtlarında üretici doğrulaması. |

Dönem tablosuna paralel izlenecek üç hat var. **Taşınabilir bilgisayar** hattına Osborne 1/IBM Portable, Toshiba T1100/ThinkPad ve PowerBook, netbook, hibrit ve modüler dizüstü adayları girer. **İş istasyonu ve sunucu** hattı PDP/VAX, Sun/SGI ve daha sonra tek soketli masaüstü ile sunucu donanımının ayrıldığı örnekleri kapsar. **Tek kart bilgisayar ve eğitim kiti** hattı KIM-1 gibi kitle başlayıp Raspberry Pi gibi bir güncel örnekle devam eder. Konsol hattında Fairchild Channel F, ilk Pong benzeri sabit işlevli makineler ve arcade platformu için kaynaklı karşılaştırma kartları ayrı adaylardır.

Aday listesi yayın vaadi olarak kullanılmaz. Yeni sergi açmadan önce nesne/ülke/seri revizyonu, tarih türü (tasarım, prototip, duyuru, satış), birincil kaynak ve önerilen simülasyon düzeyi karara bağlanır. Örneğin `iphone18` ve `pantherlake` mevcut kartlar. Bu denetimde teknik özelliklerinin tamamı birincil kaynaktan doğrulanmadı. Bir iddia sayfa bağlantısı bulunup okununcaya kadar inceleme kuyruğunda kalır.

## 4. Parça, montaj ve uyumluluk öncelikleri

| Sistem | Gözlenen veya koddan saptanan durum | İstenen parça denetimi |
|---|---|---|
| Pascaline | Kasa, üst plaka, kadran, durdurucu, kalem, sürgü, rakam silindirleri, elde kolları ve sayma çarkları. Q testi 9 grupta yeşil. Cihaz sayfasındaki tur parçaları bu grupları farklı ayrıntıda sunar. | Kilit tırnağı, mil ve taşıyıcılar, gerçek kadran–tambur aktarımı ve plaka menteşesi; seçilen tarihsel örneğe göre boşluk/ölçü ve model kabulü. Tam tur, 999+1, altı hane taşması, tümleyen, söküm arızası ve montaj sırasını karşılaştır. |
| Odyssey/Atari 2600 ve ilk PC'ler | Legacy audit, açılmış kasa ve sökme güzergâhını dar kapsamda tarar. İlk çalıştırmada sabit gecikmeyle çarpışma satırları üretildi. Tam açık konum şartıyla 50 cihazda bu bulgular tekrarlanmadı. | Odyssey'de oyunu değiştiren kart, analog kart, pil/güç ve kasa kapağı. Atari 2600'de TIA/RIOT, kartuş konektörü ve RF. Alto'da portre CRT, fare, kart rafı ve disk; Altair'de S-100 backplane, panel, kart rayı ve PSU. Apple II, PET, TRS-80, C64 ve Spectrum'da kart/klavye/kaset bağları. Genel PC geometrisine düşen örnekleri model bazında karşılaştır. |
| IBM PC 5150 | `src/pc-model.js` ve 13 girişli `src/tour.js` donanım turu. DOS boot doğrulandı. Mevcut sayfa v86/SeaBIOS/FreeDOS ve 1,44 MB sanal disket farkını “Hakkında” bölümünde açıklar. Genel müze fizik taraması `page` alanı olan 5150'yi atlar. | 1981 hedef örneğini seç. Anakart/standoff, ISA kart/vida, DIN klavye, MDA/CGA ve uygun monitör, ilk 160 KB ile Atölye’nin 360 KB seçeneği arasındaki dönem farkı, FDC şerit kablosu, sürücü rayı, PSU ve disklerle eşleştir. Dönem farkını kullanıcının gördüğü sahnede anlat. 4,77 MHz'i “saniyede 4,77 milyon adım” diye öğretme. Frekans ve gerçek komut süresi ayrımı gerekli. |
| XT/AT ve 1993 Atölye | 5150, 1993, 2006 ve 2026 Atölyesi beş seçenek grubuyla çalışıyor. `lab.js` ATX/AT form, soket, RAM türü, yuva ve depolama yolu kontrol ediyor. 1993 POST metni disket seçilse dahi IDE birincil disk satırı basıyor. 2026'da ayrı ekran kartı olmama seçeneği genel CPU modeline dayanıyor. | XT ve 5170 varyantı, MFM devre/kabloları, AT P8/P9, 8/16 bit ISA, PCI, DIP/SIMM bankaları, gerçek BIOS/yonga seti desteği ve güç hatlarını modelle. Aynı soket tek başına uyum belgesi sayılmasın. POST çıktısı takılan gerçek aygıttan türesin. Döneme özgü geçerli ve hatalı örnekleri sabitle. |
| ATX ve güncel PC Topla | Modern seçim ve montaj, BIOS/POST, arıza, keşif ve sentetik performans var. `compat.ts` soket/yonga seti, RAM, fiziksel ölçü, güç/konektör, soğutma, M.2 paylaşımı, görüntü ve fan gibi kuralları içeriyor. `lab.js` ayrıca küçük bir uyumluluk hesabı yapıyor. | Dönem varyantına göre anakart modeli/BIOS, anakart dikmeleri, RAM kiti, GPU kalınlığı/uzunluğu, radyatör ve RAM açıklığı, M.2 hat paylaşımı, PSU kabloları, ön panel pinleri ve fan yönü. Belirli anakart veya kasa verisi eksikse “kontrol gerekli” çıkar. İki motorda aynı referans senaryoyu çalıştır. Genişletilebilirlik ve tam uyumluluk ayrı sonuç olsun. |
| Konsol ve taşınabilir | 11 konsol kartı, ikişer model içeren PS4/Xbox One ve PS5/Xbox Series sergileri. NES/GB açık demo ROM'larla çalışabiliyor. `ps5.js` aynı sistem panelinde 825 GB PS5 ve 1 TB Series X özelliklerini veriyor. | Kartuş yolu, CD/DVD mili/optik blok, hafıza kartı, kontrolcü/radyo, disk ve soğutma alt montajları. PS5/Series X/Series S'nin kasa, disk ve depolama farklarını ayrı göster. SSD veya microSD yükseltmesini model ve işlem yeriyle sınırla. Lehimli SoC/RAM ve kapalı batarya için güvenli eğitim/servis sınırı koy. |

Atölye’nin mevcut seçimleri, kendi `check()` fonksiyonuyla toplu tarandı. **414 ham kombinasyonun 20’sini motor kabul ediyor**. Bu sayı, uygulamanın kendi kurallarıdır. Örneğin 1993 disket/IDE hatası ve profil ayrıntısının sınırlı olması nedeniyle fiziksel veya tarihsel uyumluluk ayrıca doğrulanmalı.

| Sabit Atölye profili | Ham seçim | Motor kabulü | Kabul içinde uyarı |
|---|---:|---:|---:|
| 1981 · IBM 5150 sınıfı | 108 | 8 | 0 |
| 1993 · Socket 4 Pentium PC | 162 | 4 | 0 |
| 2006 · LGA775 Core 2 Duo | 72 | 2 | 1 |
| 2026 · AM5 masaüstü | 72 | 6 | 0 |
| **Toplam** | **414** | **20** | **1** |

PC Topla JSON verisinde ayrıca 451 CPU, 152 GPU ve 62 yonga seti kaydı, arayüzünde 18 keşif modeli var. Desteklenen ürün kaydı, motorun kabul ettiği yapı ve elle doğrulanmış montaj/POST profili ayrı sayılmalı. Hazır şablonlara binlerce birebir kasa modeli eşlemek yerine doğrulanmış form/yuva geometrileri ve parça varyantları kullanılabilir.

### Parça yayın koşulu

- **Tarihsel doğruluk.** Her modelin temsil ettiği varyant, servis kılavuzu/fotoğrafı/veri sayfası ve ölçü kaynağı. “Yaklaşık”, “temsili”, “yeniden kurma” veya “doğrulandı” durumları parça ve cihaz düzeyinde. Zorunlu veya işlevi değiştiren parçayı gerekçesiz bir alt mesh içine saklama.
- **Fizik.** cm, y yukarı, montaj boşluğu, destek zinciri, ağırlık merkezi, zemin ve ayrılma yolu. Kapak/vida/fiş çıkarılmadan kapalı hacimden parça geçmez. Cihaz sayfasından ve parça sayfasından aynı monte hâl ve parça kimlikleri. Her izin, temas türü ve ölçüyle belgelenir. Hareketli dişli, kol, kam ve optik mekanizmalar için hareket uçları ve ara örnekler. Tolerans, kablo gibi esnek parça ve instanced mesh kapsamı görünür olsun.
- **Exploded-3d-q.** Her grup için işlev, benzetme, yokluğunun sonucu, ayrıntı, montaj bağlantısı, yapım yolu ve gerekli yerde güvenlik. Kendin yap/uyarla için malzeme, ölçü, araç, en az üç adım, doğrulama. Hazır al/uyarla için parça adı, özellik, uyumluluk, arama terimi ve satıcı türü. Sökümün tersi olmayabilen yerlerde gerçek montaj sırasını ayrıca belirt. CRT, şebeke PSU, lazer ve lityum alt montajları için güvenli servis sınırı.
- **Kabul.** Beklenen 3B ve Q rotaları test listesinde. TR/EN yedi görsel, seçili parça, montaj ve BOM dahil. Test tıklaması seçimin, montajın ve telefon düzeninin gerçekten gerçekleştiğini doğrular. Sıfır çarpışma, açıklamasız istisna veya ciddi erişilebilirlik hatası. Kaynaklar, ders ve uyumluluk için elle örnek onayı.

## 5. Arayüz denetimi ve tasarım kararı

Chromium’da ana sayfa, Pascaline parça sayfası (masaüstü ve 390 px), IBM PC, Atölye, PC Topla ve Terminal girişleri açıldı. Bakılan ilk ekranlarda yatay belge taşması ölçülmedi. Masaüstünde yan yana 3B ve kart düzeni çalışıyor. Koyu 1981 kılavuz görünümü, tek görünür ders eylemi ve istenirse geçilebilen adımlar korunmalı. Bunlar birleşik planda kayda geçen kullanıcı kararları. Bu turda yeni görsel kimlik seçimi veya tasarım sorgusu açılmadı.

| Alan | Gözlem ve yapılacak iş |
|---|---|
| Ana sayfa ve zaman | İngilizce ana sayfanın filtresinde “Mekanik” kaldı. Mekanik kanadı çağ, ana cihaz listesi on yıl, PC Topla ise beş aralık kullanıyor. Pascaline mekanik kartında “Hazırlanıyor” ve harici site bağlantısı görülüyor, canlı cihaz ayrı katalogda. Ana girişte tarih yoluna doğrudan atla. Tek varlık kimliğinden tüm görünümleri türet. Yıl/yıl aralığı, kanat, kategori, deneyim türü ve hazır olma durumu filtrelensin. Bir endüstriyel bilgisayarla aynı yıldaki mekanik makine yan yana görünebilsin. |
| Cihaz ve dil | Yeni İngilizce browser oturumunda IBM PC ekranı Türkçe kaldı. Ayrı IBM sayfasının dersleri, ilk kullanım ve menüsü ortak dil seçiminden tam beslenmiyor. Ders, simülatörün orijinal dili ve uygulama dili birbirinden ayırt edilsin. Etkin kayıt ve ders kimliği geçişlerde korunsun. |
| Parça sayfası | Q'da Başla, üç sekme ve kısa araç çubuğu gözlendi. 390 px'te gezinme üç satıra yayılıyor ve model sağ kenara çok yakın. Açılmış Pascaline’de elde kolu ile sayma çarkı etiketleri üst üste gelebiliyor. Açılmış ve seçilmiş modelin kamera sınırlaması da ölçülsün. Mobilde birincil ders adımı ve kart erişimi için sıkıştırılmış gezinme, aynı sırayı izleyen DOM ve klavye ile seçilebilir parça listesi. |
| PC Topla ve Atölye | Hızlı Atölye seçimi ile ayrıntılı PC Topla farklı işlere yarıyor. Kartta, hangi dönemde gerçekten seçim ve montaj yapılabildiğini, hangisinde parça inceleme veya sabit örnek olduğunu göster. Derin bağlantı kullanıcının aradığı dönem veya montaj adımıyla açılsın. |
| Terminal | Ana menüden açılıyor ve “yakında” yazıyor. Müze cihazlarında kabuk simülasyonları mevcut. Bağımsız uygulama hazır olana kadar görünür durum ve çalışan derslere doğrudan rota. |

**Tipografi ve tema kararı.** Arayüzde yerel IBM Plex Sans, teknik etiketlerde IBM Plex Mono, sanal ekranlarda dönem piksel fontu. Mevcut Fontsource Latin Extended paketleri denetimin temelini oluşturur. Yayın kabulünde iki ağırlıkta gerçek tarayıcıda `ğüşıöçİĞŞ` ve gerektiğinde bitmap dizisi, font fallback, iki tema kontrastı, azaltılmış hareket, klavye girdisi ve dokunma hedefi çalıştırılır. Dosya düzeyinde Plex 400/600 ve üç PxPlus fontunun tümünde örnek dizi bulundu. Tarayıcı içi doğru font seçimi ayrıca kontrol edilir. Koyu/açık iki rol paleti, 4/8 px boşluk ölçeği, tek ikon dili, metin ve simgeyle okunur durum. Temel metin kontrastı en az 4,5:1. Yeni font veya referans görsel eklenirse önce lisans ve kaynak envanteri. Plex ve PxPlus için depodaki OFL ve CC BY-SA bildirimleri doğrulama girdisidir.

## 6. Artımlı yayın planı

| Sürüm | Yapılacak iş ve bağımlılık | Sürümün çıkış kanıtı |
|---|---|---|
| **4.27.0 · Denetim ve kaynak sicili** | Birleşik plan B1.6/B5. Sabit bekleme yerine model durumuna göre denetim, 5150/Q/PC Topla kapsama listesi, gerçek CSS/varlık 404 kaydı. Temiz kurulumla gerekli test araçlarının çözümlenmesi. Atölye’deki disket/IDE POST ve favicon düzeltmeleri. Cihaz/istasyon/işletim sistemi/ürün revizyonu için ortak tarih ve kanıt alanları. İlk sürüm için mevcut 51 + 39 kayıt, yol, kaynak ve parça kimliğini çıkar. | Yüklenmeyen ve sıfır parçalı cihazlar geçemez. Kapağı yavaş açılan örnek doğru pozda denetlenir. Açık hatalar cihaz ve parça kimliğine kadar raporlanır. Tarih ve düzey alanları bilinmiyorsa açıkça işaretlenir. |
| **4.28.0 · Pascaline referansı ve zaman yolu** | E3/U devamı. Canlı Pascaline bağlantısını mekanik karta taşı, tekrar eden girişi aynı kimliğe bağla. Antik tarih aralığı ve çağ filtresi. Q kural kapsamını genişlet, kilit tırnağı ve mil desteğini seçilen referansa göre düzelt veya ayrıntı sınırını açıkla. EN etiketler ve mobil odak. | 39 durak adresi doğrulanır. Pascaline'in iki görünümü aynı parça kimlikleriyle açılır, 999+1, geri dönüş kontrolü, tümleyen, arıza ve montaj kanıtı iki dilde. |
| **4.29.0 · IBM PC 5150 referansı** | X2. En çok kullanılan 5150'yi Q tabanına geçir, ilk kasa ve kart temsili için referans seti. 3B tarihsel donanım ve FreeDOS çalıştırma profilini birlikte belgele. Ortak dil ve ders durumu, kablo bağlantıları, kasa/anakart ve kart sökümü. | İki dilde 32 ders rotası ve ilerleme korunur. FreeDOS boot + DOS komutu ve kaydet/aç doğrulaması; güç, RAM, video, sürücü arızaları ve Q montaj sırası ayrı testler. |
| **4.30.0 · Antik ve ortaçağ mekanizmaları** | E4 ilk paket. Antikythera, güneyi gösteren araba, yaylı saat/fuze. El-Cezeri için bir kam/krank gösterimi; basit makinelerden bu cihazlara bağlanan dersler. | Doğru aktarım yönü ve örnek oranlar, saat için enerji/kaçış, mekanizma için poz ve hareket denetimi. Kesinlik düzeyi ile rekonstrüksiyon alternatifi görünür. |
| **4.31.0 · Programı ve hesabı mekanikleştir** | E4 ikinci paket. Kademeli silindir ailesi (Leibniz/Arithmometre/Odhner/Curta), müzik kutusu, Jacquard, Fark Makinesi, Kelvin ve Diferansiyel Analizör. Varyant temelinde tek ortak aktarım modeli kullan. | Varyant seçimi doğru parça ve tarih çıkarır. Kart→desen, sonlu fark, gelgit toplamı ve integral görevleri beklenen örnek sonucunu verir. |
| **4.32.0 · 39 durak ve ilk elektronik köprü** | E5/E6/E7. Kalan 26 hafif durağı model + kısa görev biçiminde gruplar halinde yayınla. Dişli atölyesine oran, yön, kilitlenme ve kayıt. Hollerith, Z3, ENIAC, Baby/EDSAC için önce kaynaklı kartlar, sonra birer giriş/işlem/çıktı deneyimi. | 39 durak müze içinde açılır. Beş parçalı dişli test dizisi ve geri yüklenen ilerleme çalışır. Elektromekanik ve elektronik tarihler mekanik çağın üstüne doğru yerleşir. |
| **4.33.0 · Ana bilgisayar, mikroişlemci ve ev bilgisayarı** | X3 ilk dalga. System/360 veya PDP-8, 4004, Alto/Altair, Apple II/PET/TRS-80, C64/Spectrum için parça ve bağlantı profili. Ön panel, işlemci, GPU/ses ve kasetin farklı rolleri. Eksik 8-bit aileleri önce katalogda sıraya al. | Bir ana/mini bilgisayar örneği, bir kit ve bir ev bilgisayarı uçtan uca. Mevcut 6502/Z80/8080 kod deneyleri ve öğrenci kayıtları çalışır. |
| **4.34.0 · XT, AT, 386/486 ve ilk Pentium** | X2 ve Atölye. 5160, bir klon, 5170 ve bir 386/486. 1981 ve 1993 Atölyesi için doğru POST, ISA/PCI, DIMM öncesi bellek, video ve depolama. Fiziksel boyut ve tarihsel uyumluluk. | Her referans yılda bir doğrulanmış yapı, bir yükseltme ve bir hatalı seçim. Yanlış veri yolu/ROM/PSU kurulumunda anlaşılır sonuç. Statik kart, gerçek emülasyon ve öğretici BIOS ekranı ayrı bildirilir. |
| **4.35.0 · ATX ve 1995–2005** | P2 ve X4 pilotu. AT/ATX, Socket 7/Slot 1/Socket A, AGP, IDE ve ilk SATA. PC Topla'nın 18 keşif modelinden bir anakart, güç fişi ve sürücü için ortak Q/montaj adaptörü. | Çalışan bir ATX montaj profili, doğru jumper ve bağlantı kontrolü, AT/ATX karşılaştırması ve dönem başına kaynaklı 4–6 ders. |
| **4.36.0 · 2006–2015 PC toplama** | P1/B3.2/B3.4. Dönem kaynak verisi, DDR2/DDR3, PCIe, SATA, güç fişi ve soğutucu. Alt katmanları yıl ve kullanım amacına göre aç. 2006 Atölyesi ile PC Topla aynı referansa bağlanır. | En az bir Intel ve bir AMD doğrulanmış dönem profili, uyumsuz BIOS ve soket örneği, çalışan montaj ve POST. Dönem kartı gerçek seçime açılır. |
| **4.37.0 · 2016–2026 güncel ve kompakt PC** | X4/B3.6. ATX ve SFF örneği, DDR4/DDR5, PCIe/NVMe, UEFI, soğutma ve kablo ilişkileri. PC Topla keşif ve montajı ortak parça kimlikleriyle bağla. Testli kombo sayacı. | Montaj, POST, arıza/onarım ve söküm için iki doğrulanmış profil. Yapı toplama rozeti uyumluluk + montaja bağlanır. İzinli ölçüm gelene dek puan “model tahmini” olarak gösterilir. |
| **4.38.0 · Kartuş, optik disk ve el konsolu** | X3 konsol dalgası. Önce Odyssey/2600/NES/GB düzeltmeleri. Ardından Mega Drive/SNES, N64/Saturn, PlayStation ve Dreamcast, PS2/Xbox/GameCube. GBA/DS/PSP dalı. | Her medya türünde bir derin cihaz, özgün demo veya lisansı belgeli içerik, kontrolcü ve kayıt davranışı. Kapalı cihazda gösterilen bileşenler dönem/revizyonla uyuşur. |
| **4.39.0 · HD, hibrit, SSD ve taşınabilirlik** | X3 modern konsol ve el cihazı dalgası. 360/PS3/Wii, Wii U/3DS/Vita; PS4/Xbox One, PS5/Series ayrımı, Switch 1/2 ve Steam Deck varyantları. Telefon/tablet/SBC, sökülebilir ve servisli cihaz farkı. | Bir diskli ve dijital model, bir hibrit ve bir el PC'sinde parça ve depolama yolu doğrulanır. Donanım simülasyonu, gerçek ROM desteği ve yükseltilebilirlik kartta doğru işaretlenir. |
| **4.40.0 · Birleşik yayın adayı** | B2/F1/E9/B5. Terminal bağımsız uygulaması hazırsa ortak menü ve ilerlemeye bağla; PWA kapsamı ayrıca test edilir. Eski kayıt göçü, beş kanaldaki ders yolları, veri/lisans ve yayın denetimi. | Temiz CI, üretim alt dizininde tüm derin bağlar, platforma uygun test sonuçları, TR/EN ve iki tema, üç telefon boyutu, gerçek cihazda performans. Açık ve ertelenmiş işlerin sahibi, kabul kanıtı ve geri dönüş yolu belgeli. |

Yeni kapsam mevcut kalite işini bloke etmesin. Tarih araştırması, 3B kaynak doğrulaması ve modelleme ayrı iş kuyrukları olarak hazırlanabilir. Yayın sırası `4.27 → 4.28 → 4.29` ile başlar. Modern PC verisi ve konsol kaynak toplama da bu süre içinde hazırlanabilir. Katalogdaki açık maddeler için önce kaynaklı kart, sonra çalışan deneyim, sonra fizik/öğretim/yapım kanıtı gerekir. Bir model vardığında o dönemin bütün ailesi tamamlandı sayılmaz.

### Her sürümde uygulanacak sıra

1. Sürüm kapsamını eski E/X/P kimlikleriyle eşle. Var olan URL, kayıt ve model kimliklerinin geçişini yaz.
2. Cihaz veya parça başına tarih, varyant, ölçü, kaynak, lisans ve simülasyon iddiasını kaydet. Kaynağı okuma ve uygulamadaki iddiayla karşılaştırma durumunu belgele.
3. Bir referans modelde ders, arıza veya montaj davranışını tamamla. Aynı yaklaşımı gerekçesiz kopyalamadan kardeş modellere uygula.
4. Tip/birim testleri, en az bir olumlu ve olumsuz öğrenci yolculuğu, 3B/Q ve görseller, tema/dil/klavye, 390 px ve gerçek telefon kontrolü. Yayımlanan yeni model için görsel + servis kılavuzu karşılaştırması. HEAD ile aynı SHA'yı ölç.
5. İki dilli CHANGELOG, manifest sürümü, dağıtım ve geçmiş kayıt göçü. Uyumlu son yayın noktasına geri dönüş denemesi. Paket, tarayıcı ve gerçek cihaz ölçümlerini ayrı yaz.

## 7. Kayıt bazında mevcut envanter

Sıra katalogdaki tarihe göredir. Düzey, kaydın bugünkü uygulama iddiasını gösterir. Cihaz türü ve Q işareti koddan çıkarıldı. Tarih aralıklarında mevcut katalog adları kullanıldı.

| Yıl | Cihaz veya yazılım | Kimlik | Deneyim | Q |
|---|---|---|---|---|
| 1642 | Pascaline | `pascaline` | Mekanizma modeli | Var |
| 1972 | Magnavox Odyssey | `odyssey` | Öğretici simülasyon | — |
| 1973 | Xerox Alto | `alto` | Öğretici simülasyon | — |
| 1975 | Altair 8800 | `altair` | İşlemci emülasyonu | — |
| 1977 | Apple II | `apple2` | Simülasyon + kod için CPU | — |
| 1977 | Commodore PET 2001 | `pet` | Simülasyon + kod için CPU | — |
| 1977 | TRS-80 Model I | `trs80` | Simülasyon + kod için CPU | — |
| 1977 | Atari 2600 | `atari2600` | Öğretici simülasyon | — |
| 1981 | IBM PC 5150 | `ibmpc` | x86 emülasyonu | — |
| 1982 | Commodore 64 | `c64` | Simülasyon + kod için CPU | — |
| 1982 | ZX Spectrum | `spectrum` | Simülasyon + kod için CPU | — |
| 1983 | Motorola DynaTAC 8000X | `dynatac` | Öğretici simülasyon | — |
| 1983 | Famicom / NES | `nes` | Simülasyon + ROM emülasyonu | — |
| 1984 | IBM PC/AT | `ibmpcat` | Öğretici simülasyon | — |
| 1984 | Apple Macintosh 128K | `mac128` | Öğretici simülasyon | — |
| 1985 | Amiga 1000 | `amiga` | Öğretici simülasyon | — |
| 1985 | Atari ST | `atarist` | Öğretici simülasyon | — |
| 1985 | Windows 1.0 | `win1` | Öğretici simülasyon | — |
| 1989 | Game Boy | `gameboy` | Simülasyon + ROM emülasyonu | — |
| 1989 | GRiDPad | `gridpad` | Öğretici simülasyon | — |
| 1990 | 386 PC + Windows 3.0 | `win3` | Öğretici simülasyon | — |
| 1991 | Linux | `linux` | Öğretici simülasyon | — |
| 1993 | Apple Newton | `newton` | Öğretici simülasyon | — |
| 1993 | Intel Pentium PC | `pentium` | Öğretici simülasyon | — |
| 1994 | IBM Simon | `simon` | Öğretici simülasyon | — |
| 1994 | PlayStation | `ps1` | Öğretici simülasyon | — |
| 1995 | Windows 95 | `win95` | Öğretici simülasyon | — |
| 1996 | Palm Pilot | `palm` | Öğretici simülasyon | — |
| 1996 | Nokia 9000 Communicator | `nokia9000` | Öğretici simülasyon | — |
| 2000 | PlayStation 2 | `ps2` | Öğretici simülasyon | — |
| 2001 | Windows XP | `winxp` | Öğretici simülasyon | — |
| 2001 | Mac OS X | `macosx` | Öğretici simülasyon | — |
| 2001 | Xbox | `xbox` | Öğretici simülasyon | — |
| 2002 | Windows XP Tablet PC | `tabletpc` | Öğretici simülasyon | — |
| 2003 | AMD Athlon 64 | `athlon64` | Öğretici simülasyon | — |
| 2006 | Intel Core | `core` | Öğretici simülasyon | — |
| 2007 | iPhone | `iphone` | Öğretici simülasyon | — |
| 2008 | HTC Dream (Android) | `htcdream` | Öğretici simülasyon | — |
| 2010 | iPad | `ipad` | Öğretici simülasyon | — |
| 2013 | PS4 ve Xbox One | `ps4` | Öğretici simülasyon | — |
| 2015 | Windows 10 | `win10` | Öğretici simülasyon | — |
| 2017 | Nintendo Switch | `switch` | Öğretici simülasyon | — |
| 2020 | Apple M1 Mac | `m1` | Öğretici simülasyon | — |
| 2020 | PS5 ve Xbox Series | `ps5` | Öğretici simülasyon | — |
| 2021 | Windows 11 | `win11` | Öğretici simülasyon | — |
| 2021 | M1 iPad Pro | `ipadpro` | Öğretici simülasyon | — |
| 2022 | Steam Deck | `steamdeck` | Öğretici simülasyon | — |
| 2024 | Copilot+ PC | `copilotpc` | Öğretici simülasyon | — |
| 2025 | Nintendo Switch 2 | `switch2` | Öğretici simülasyon | — |
| 2026 | Intel Panther Lake | `pantherlake` | Öğretici simülasyon | — |
| 2026 | iPhone 18 Pro / iPhone Duo | `iphone18` | Öğretici simülasyon | — |

### Bilgisayardan önce kanadı

Kartta görünen tarih, var olan istasyon verisidir. Grubun sırası GearsGears müfredatını izler. Tarih aralıklarının kesiştiği veya sıra ile tarihin ayrıştığı yerler ortak zaman çizelgesinde ayrı alanlar olarak korunmalı.

| Çağ | İstasyonlar ve yerel durum |
|---|---|
| 1 | Kaldıraç, Kama ve eğik düzlem, Yay matkabı, Tekerlek ve dingil, Çömlekçi çarkı, Şaduf, Makara |
| 2 | Bocurgat (ırgat), Arşimet vidası, Ktesibios su saati, İlk dişli çarklar, Saqiya (dişli su dolabı), Antikythera düzeneği, Vitruvius su değirmeni, Kamlı su çekici, Heron odometresi, Heron'un programlanabilir arabası |
| 3 | Güneyi gösteren araba, Su Song saat kulesi, Yel değirmeni, El-Cezeri düzenekleri |
| 4 | Verge-foliot kule saati, De Dondi Astrarium, Yaylı saat ve fuze, Malta haçı, Schickard hesap saati, Pascaline (ayrı cihaz ve Q sayfası var) |
| 5 | Sarkaçlı saat, Leibniz hesap makinesi, Orrery, Müzik kutusu, Jacquard tezgâhı, Arithmometre, Babbage Fark Makinesi, Analitik Makine |
| 6 | Kelvin gelgit tahmin makinesi, Odhner hesap makinesi, Diferansiyel Analizör, Curta |

### Pascaline için parça bazında kapanış listesi

| Parça grubu | Mevcut durum | Tarihsel ve fiziksel kabul için açık kontrol |
|---|---|---|
| Kasa | Taşıyıcı, 3B kabuk, kendin yap kartı | Referans kasanın iç açıklığı, taşıyıcı konumu ve ölçek. |
| Üst plaka | Oynatıcıda menteşeli, Q'da ayrılan plaka | Menteşe yönü, ayrılmadan önceki bağlantı ve plaka üzerindeki grupların sırası. |
| Kadranlar | Altı giriş, kalemle ilişki | Mil, kadran işareti ve tambura gerçek aktarım. |
| Durdurucular | Ayrı öğrenme grubu | Kalemin durduğu nokta ve kalan hareket payı. |
| Kalem | Harici kullanım aracı | Katalogda dayandığı yer, kavrama ve kadran deliği uyumu. |
| Sürgü | Toplama/tümleyen görünümü | Açık ve kapalı durumdaki ray, geçiş hareketi ve pencere hizası. |
| Rakam silindirleri | Altı hane, hareketli | Mil desteği, rakam yönü, pencere hizası. |
| Elde kolları | Fizik görselleştirmesi, çıkarınca arıza | Ağırlık merkezinin ve bırakma anının kaynakla karşılaştırması. |
| Sayma çarkları | Hareketli, sayma işlevi | Kilit tırnağını ve geri hareket engelini modelleme. Çark–kadran aktarımının temsili kısmını işaretleme. |

### IBM PC 5150 için mevcut 13 tur parçası

Aşağıdaki maddeler `TOUR` ve `REMOVABLE` karşılaştırmasından gelir. Fizik onayı için 5150’ye özel çalıştırıcı 4.29 kapsamındadır.

| Parça | Tıklama / çıkarma | 4.29 onay konusu |
|---|---|---|
| Güç kaynağı | Tur + söküm | Kasa montajı, şalter bağlantısı, fan ve sürücü güç uçları. |
| 8088 | Tur + söküm | Soket, pin 1, kaldırma yönü, saat/komut ayrımı. |
| RAM | Tur + söküm | DIP sıraları, banka ve anakart revizyonuna göre kapasite. |
| BIOS ROM | Tur + söküm | Ayrı ROM grubu, çip sırası, emülatör firmware farkı. |
| Kristal | Tur | Kristal ve 8284 ayrımı. İşlemci frekansına bölme ilişkisi. |
| Yardımcı çipler | Tur | Saat, kesme ve DMA işlevlerinin ayrı etiketleri. |
| 8087 soketi | Tur | Boş soket ve isteğe bağlı takılı profil. |
| DIP anahtarları | Tur | Doğru anakart revizyonu için örnek ayar seti. |
| Genişleme yuvaları | Tur | Beş yuva, kart kenarı, arka braket ve vida hizası. |
| CGA | Tur + söküm | Konektör konumu, rötuşsuz söküm, seçilen monitörün dönem profili. |
| Disket kartı/kablosu | Tur + söküm | Kart ve şerit kablonun ayrı bağlantı ve çıkarma sırası. |
| Disket sürücüsü | Tur + A: sürücüsü sökümü | Ray, ön panel, B: ile fark, gerçek ve sanal medya profili. |
| Hoparlör | Tur + söküm | Şasi bağlantısı, fiş ve ses arızası kontrolü. |

## 8. Açık kararlar ve bağımlılıklar

- **Tarihsel derinlik.** Her teknoloji ailesi için bir derin örnek, akraba cihazlar için kaynaklı kart ve varyant. Yüksek talep alan ikinci model ancak ayrı bir öğrenme hedefi getiriyorsa sıraya alınır.
- **Ölçüm verisi.** PC Topla’nın sentetik puanları ile gerçek FPS ölçümü için ayrı kaynak ve görünüm. Mevcut `GAMES` dizisi boş. Yeniden yayımlama izni ve ölçüm koşulları gelince P4 açılır.
- **Terminal ve dış siteler.** Bağımsız Terminal Kadıköy sürümü ve eski GearsGears/PC Topla adreslerinin yaşam döngüsü ayrı yayın kararı gerektirir. Eski rotalara ve kayıt anahtarlarına geçiş test edilene kadar bunlar yayın zincirinin erken adımlarını durdurmaz.
- **Birincil kaynaklar.** Mekanik için koleksiyon/rekonstrüksiyon çizimi, eski PC için teknik referans ve servis kılavuzu, yeni PC ve konsol için üretici teknik dokümanı ve model etiketi. Wiki, medya ve depo içi özetler kaynak bulmaya yarar. İddianın geçtiği bölüm, sayfa ve revizyon ayrıca kaydedilir. GearsGears’daki `SOURCED` tam metin doğrulaması olana kadar mevcut anlamını korur.

## 9. 4.27.0 ilk uygulama sırası

| Sıra | Değişiklik yeri | Teslim ve bitiş koşulu |
|---|---|---|
| 1 | `tools/museum-3d-audit.mjs`, `tools/q-check.mjs`, kök manifest ve CI | Genel oyuncu denetimi kapağın tam açık konumunu bekler ve zamanaşımını cihaz hatasından ayırır. Beklenen cihaz kimlikleri, parça sayısı ve test sonucu raporlanır. Q çalıştırıcısının paketleme bağımlılığı temiz kurulumda bulunur. |
| 2 | `src/museum/lab.js`, `pc-topla.html` | 1993 disket ve IDE disk seçimleri farklı doğru POST satırı üretir. İngilizce/Türkçe üretim sayfasında tarayıcı favicon isteği 404 vermez. Derlemenin kendi dağıtım yolunda PC Topla testi tekrarlanır. Bir senaryo hata verdiğinde tarayıcı bağlamı kapatılarak sonraki senaryoların sonucu yalıtılır. |
| 3 | `src/museum/catalog.js`, `src/museum/pre/data/stations.ts`, PC Topla dönem verisi | Varlık–durak–deneyim eşlemesi ve yönlendirme testi. Eski adres ve ilerleme anahtarları yerinde. İlk kaynak kayıtları için kesin/tahminî tarih ve varyant alanı. |
| 4 | `docs/LISANSLAR.md`, mevcut CI ve değişiklik günlüğü | Bileşen/lisans listesi, ölçüm ortamı, hatalı ve atlanan kontroller, sonraki Pascaline ve 5150 işleri. Test sayılarının değişmesi beklenen bir içerik ilavesiyle açıklanır. |

Çalışma sırası içindeki düşük riskli düzeltmeler ve denetim altyapısı, 4.27’nin bağımsız yayımlanabilir kapsamıdır. Yeni cihaz, yeni görsel tema veya mevcut kayıt biçimini kıran göç gerektirmez.

Başlıca kod dayanakları: [cihaz kataloğu](../src/museum/catalog.js), [cihaz yükleyicileri](../src/museum/devices/index.js), [mekanik duraklar](../src/museum/pre/data/stations.ts), [Q yükleyicileri](../src/museum/q/index.js), [Pascaline modeli](../src/museum/q/pascaline.js), [Atölye kuralları](../src/museum/lab.js), [PC Topla uyumluluğu](../src/apps/pctopla/src/engine/compat.ts), [dönemler](../src/apps/pctopla/src/eras/eras.ts), [CI](../.github/workflows/museum-test.yml).

## 10. Bu incelemenin test kanıtı

| Kontrol | Bu incelemede görülen sonuç |
|---|---|
| Derleme ve tip kontrolü | Vite üretim derlemesi ve `npm run typecheck` geçti. |
| Birim ve işlemci testleri | Vitest 470 geçti, 119 atlandı. Bu makinede `/usr/bin/fish` bulunmadığı için Fish eşlik paketi çalışmadı. 6502 48/48, Z80 38/38. |
| 5150 | Üretim sayfasında Chromium üzerinden FreeDOS `A>` açıldı. Emülatörün giriş arayüzünden `DIR` gönderildi ve `IBMPC5150` disket dizini okundu. |
| Genel 3B | İlk koşudaki çarpışmalar sabit kapak bekleme süresine duyarlıydı. Test çalıştırıcısı geçici olarak tam açık konumu bekleyecek şekilde çalıştırılınca 50 cihaz, 325 sökülebilir parça grubu ve 0 bulgu raporlandı. Bu denetim açık kasada kesişim ve sökme güzergâhını kapsıyor. 5150’nin ayrı sahnesi ve PC Topla bu taramaya girmiyor. |
| Pascaline Q | TR ve EN fizik/içerik/konsol 0 hata, 390 px sayfada yatay taşma yok. 9 parça grubu. Model kütlesi 1,91 kg, denge payı 6,44 cm ve elde hareketi sırasındaki en düşük pay 6,44 cm. Kütle ve ölçüler model girdisi. Test, tarihî nesnenin gerçek tartımını veya dinamik sürtünmesini ölçmez. `esbuild` geçici konumdan sağlandı ve sistem Chromium’u kullanıldı. |
| Atölye | 414 kombinasyon, 20 motor kabulü. 1993 disket seçiminde “IDE birincil ana” yazısı tarayıcıda yeniden üretildi. |
| Arayüz | Altı ana rota açıldı, ilk ekranlarda 390 px’te belge taşması yok. Ana sayfa EN etiketinde “Mekanik”, 5150 girişinde TR metin, Pascaline’de çakışan parça etiketleri gözlendi. Font dosyası karakter eşlemeleri tarandı. |
| PC Topla uçtan uca | Değiştirilmemiş derleme `/favicon.ico` isteğinde 404 verdi. Geçici derleme dizinine ikon eklenen teşhis koşusunda rehberli montaj/söküm, BIOS/POST ve 18 parça görünümü geçti. Teşhis amaçlı toplu paket 3/11 geçti, diğer 8 adım zaman aşımına uğradı. İşlemcinin içi turu ve eski ATX anakartı, ayrı taze tarayıcı sayfalarında çalıştı. Kalan senaryoların temiz, ayrı tarayıcı bağlamlarında tekrar çalıştırılması 4.27’ye kaydedildi. |
