# Birleşik müze planı: ibmpc + Terminal Kadıköy + PC Topla + GearsGears

Sürüm 1.0 · 2026-12-10 · Sahibi: Kaan · Yazan: Claude (plan, uygulama Kaan'ın 'onay bekleme, devam et' yetkisiyle)

## 1. Amaç

Dört ayrı öğretim sitesini tek bir müzede birleştirmek:

- **Ziyaretçi açısından:** tek adres, tek dil ayarı, tek görünüm, tek ilerleme ve rozet sistemi.
- **Zaman çizgisi:** kaldıraçtan (GearsGears) IBM PC'ye, terminale (Terminal Kadıköy) ve bugünün PC'sini toplamaya (PC Topla) kadar kesintisiz.
- **Yazılım açısından:** tek depo, tek derleme, tek CI, tek 3D kiti, tek test zinciri.
- **Ölçüt:** bir ziyaretçi müzede Pascaline'den Panther Lake'e yürürken hiçbir yerde başka bir siteye geçtiğini hissetmez. Her uygulamanın bugünkü bütün özellikleri ve testleri yeni yerinde de çalışır.

### 1.1 Tek bütün (Kaan'ın yönü, 2026-12-10, CONFIRMED)

Kaan: "Pctopla ibmpc'nin devamı, gearsgears öncesi, terminalkadıkoy de parçamız. Bunlar bir arada tek bir bütün olmalı, ibmpc reposunda, ama uyumlu olmalı. ibmpc ana iskeletimiz, onun tarzı, kodu vesaire önemli. Öncesi sonrası bir bütün olmalı. Bilgisayar müzesi ama aynı zamanda öğretici, eğitici."

Bundan çıkan kurallar (bütün B aşamalarına uygulanır):

1. **Omurga müzenin zaman çizgisidir.** Sıra: **önce** Dişliler (GearsGears: kaldıraçtan mekanik hesap makinesine), **orta** ibmpc müzesi (1972–1994 cihazları, IBM PC), **sonra** PC Topla (1995–2026: PC'yi parça parça toplamak). Terminal Kadıköy ayrı bir dönem değil, bir **parçadır**: her çağın komut satırı (cihaz terminalleri, 'Komut satırı' kavram yolu).
2. **Uygulama adası yok.** Her uygulama ana sayfanın zaman çizgisinden, kavram yollarından ve cihaz sayfalarından girilir. Her uygulamada 'öncesi' ve 'sonrası' bağlantısı vardır (ör. PC Topla 1995 kartı ← IBM PC/AT; Dişliler Curta → Altair).
3. **İskelet ibmpc'dir.** Ortak katman (`src/shared`: dil, menü, ilerleme, tema, 3D kiti) ibmpc'nin yaklaşımını izler. Uygulamalar müzenin renklerini, menüsünü, rozet sistemini ve 3D kurallarını (exploded-3d) alır; kendi görünümlerini müzeninkine yaklaştırır (B5.6).
4. **Öğretici.** Her yeni bağlantı bir şey öğretir: 'neden bu sonra geldi?' sorusuna bir cümle ve bir görsel (3D, animasyon ya da kart).

### 1.2 Baştan sona tamamlama planı (sürüm 1.0, 2026-12-10)

Bu bölüm bütün işin tek sıralı planıdır. Aşağıdaki B tabloları ayrıntıdır. Sıra çelişirse bu bölüm geçerlidir. Kaynaklar şunlardır:

- Kaan'ın yönü (1.1).
- PC Topla devam planı: `src/apps/pctopla/docs/DEVAM-PLANI.md`.
- GearsGears devir talimatı (Kaan'ın 2026-12-10 mesajı, E0–E9): ayrıntısı `docs/PLAN-ONCESI.md` içinde, E0'da yazılır.
- Müzenin kendi planı: `docs/PLAN-MUZE.md`.

#### Hedef: ziyaretçinin göreceği bütün

```
BİLGİSAYARDAN ÖNCE          BİLGİSAYAR ÇAĞI                     PC'Yİ KENDİN TOPLA
(GearsGears içeriği)        (müze: 50 cihaz, 1972–2026)          (PC Topla, 1995–2026)
kaldıraç → Pascaline →      Alto, Altair → IBM PC → Windows →    ATX → DDR2/3 → bugün
Fark Makinesi → Curta       iPhone → Panther Lake                3B montaj, BIOS, kıyas
        └──────────── Komut satırı katmanı (Terminal Kadıköy): her çağın terminali ────────────┘
```

**Bitiş ölçütü (bütünün kabulü):** ziyaretçi ana sayfadan başlar. Kaldıraçtan Panther Lake'e kadar her durağa ulaşır. Her durakta şu üçü vardır:
- 'öncesi' bağlantısı;
- 'sonrası' bağlantısı;
- bir görsel öğretim (3B, animasyon ya da kart).

Tek dil ayarı, tek menü, tek rozet kaydı vardır. Hiçbir yerde başka bir siteye geçilmez. Bütün testler ve denetimler CI'da yeşildir.

#### Değişmez kurallar (bütün aşamalar)

1. **İskelet ibmpc'dir.** Yeni içerik müzenin kalıplarını kullanır:
   - katalog kaydı;
   - `device.html` + `player.js`;
   - cihaz sözleşmesi: `build`, `createOS`, `tour`, `lessons`, `check(S)`;
   - `i18n.js` düzeni;
   - `muze-*` anahtarları.

   Bir uygulama ancak bütün bir araç ise (PC Topla montaj tezgâhı, Terminal Kadıköy ders uygulaması) kendi sayfasında yaşar. O zaman da müze menüsü, dili ve renkleri ondadır.
2. **Dürüstlük.**
   - Her sayı ve tarih kaynaklıdır ve etiketlidir: SOURCED / CONFIRMED, ASSUMED / ESTIMATED, UNKNOWN; GearsGears'ta ayrıca DISPUTED ve rivayet.
   - Yapılmayan şey yapıldı diye yazılmaz. Ölçülmeyen kazanç iddia edilmez.
3. **Kaynak erişimi.**
   - Wikipedia'ya `oldid` ile erişilir; istekler arasında en az 15 sn beklenir.
   - TechPowerUp kullanılmaz.
   - Intel 403'ü aşılmaz.
   - Üretici verisi, P7 kararı gelmeden kopyalanmaz.
4. **Lisans.**
   - Kod MIT'tir. PC Topla `data/` CC BY-SA 4.0'dır. Terminal Kadıköy lab dosyaları GPL/LGPL'dir.
   - Logo ya da marka kopyası, ticari ROM ve GPL test dosyası depoya girmez.
5. **3B standardı: exploded-3d (Kaan'ın talimatı, 2026-12-10, CONFIRMED).** Plandaki her 3B iş exploded-3d skill'iyle yapılır; var olan 49 cihaz, IBM PC sayfası ve PC Topla keşif görünümü de bu standarda göre revize edilir. Her model:
   - 5–15 adlandırılmış parça; her parçada `group`, `color`, `explode`, `stage`, `mass` ve dört öğretici metin (`plain`, `like`, `without`, `detail`), sayılar kaynaklı;
   - iki görünüm: gerçek malzeme ve renk kodu (grup başına renk ailesi, komşu parçalar ayırt edilir);
   - kademeli ayırma (yön = gerçek sökme yönü, sıra = sökme sırası, uzaklık parça boyunun 0,5–1,5 katı, taşıyıcı yerinde);
   - etkileşim sözleşmesi: sürükle döndür, 6 px altı tık, üzerine gelince ipucu, seçilince diğerleri %28 solar, 'sadece seçili', liste onay kutuları, etiketler %35 ayrılmadan sonra, `E` `C` `L` `I` `R` `Esc`, azaltılmış hareket, telefon düzeni;
   - fizik denetimi 0 hata: iç içe geçme, zemin, yerçekimi zinciri, denge (ağırlık merkezi destek zarfında), 24 adımlı ayrılma yolu, hareket (iç içe geçme, ayak kayması). `floating` ya da `allowOverlap` yalnız gerçek gerekçeyle;
   - beş ekran görüntüsü (monte, ayrılmış, renk kodu, seçili, telefon) açılıp bakılır.
6. **PC Topla'da sınav yok.** Puan ve quiz yoktur; gösterilir ve denenir. Müzenin cihaz dersleri durumdan kendiliğinden tamamlanır, bu da sınav değildir.
7. **Her adım bir sürüm.**
   - Müze sürümü artar (PLAN-MUZE değişiklik geçmişi). `package.json` sürümü müze sürümüyle aynı olur (4.10.0'dan başlar).
   - `CHANGELOG.md` dosyasına iki dilli bir satır eklenir.
   - PC Topla kendi numarasını da sürdürür (1.0.x, 1.1…).
8. **Her adımın denetimi:** derleme, tip denetimi, `npm test`, müze duman testi, a11y, 3B denetim, ilgili e2e. Ayrıca masaüstü ve 390 px ekran görüntüsü alınır, açılıp bakılır. Konsol hatası 0 olur.
9. **Git.** Kaan'ın verdiği yetkiyle `claude/admiring-cannon-hhoamx` ve `main` dallarına doğrudan gönderilir. GearsGears talimatındaki 'her aşama ayrı PR' maddesi Kaan isterse uygulanır (karar K6). Force-push yapılmaz.
10. **Eski depolara bu oturumdan yazılmaz.** Terminal Kadıköy, PC Topla ve GearsGears salt okunurdur.

#### Sıralı aşamalar

Aynı anda tek aşama açık tutulur. Her satır bir ya da birkaç sürümdür. Büyüklük göreli tahmindir (ASSUMED): S küçük, M orta, L büyük.

| Sıra | Kimlik | İş | Kabul ölçütü | Büyüklük | Bağımlılık |
|---|---|---|---|---|---|
| ✓ | B1 | 3B fizik: 49 cihazda iç içe geçme yok | Denetim 0 hata, CI'da | — | Bitti (4.7) |
| ✓ | B0 | Ortak dil, menü, ilerleme, TS, Vitest 5, iskelet sayfalar | 380 test, axe 0 ciddi | — | Bitti (4.8) |
| ✓ | B3.1–B3.5 | PC Topla geçmişiyle müzede; `pc-topla.html`; iki yönlü dönem bağlantıları | 152 test, e2e 11/11, CI'da | — | Bitti (4.9, 4.10) |
| 1 | O1 | **Omurga.** Ana sayfa üç bölüm: 'Bilgisayardan önce' (şimdilik 6 çağ başlığı + 'Hazırlanıyor'), 'Bilgisayar çağı' (bugünkü onyıllar), 'PC'yi kendin topla' (PC Topla dönem şeridi). Menüde 'Dişliler' yerine 'Bilgisayardan önce'. `src/shared/theme.css` renk ve yazı belirteçleri; `package.json` 4.10.0; `CHANGELOG.md` | Ana sayfa iki dilde, 390 px taşma yok, ana sayfa paketi büyümez (ölçülür) | S | yok |
| 1b | D1 | **Tasarım sistemi (Kaan'ın tasarım yönergesi, 2026-12-10).** '1981 IBM teknik başvuru kılavuzu' görünüşü: krem kâğıt `#E8E2D0` üstünde koyu yazı `#1F1F1D`, çizgi ve ikincil yazı `#4A4A46`, tek vurgu CGA cyan `#55FFFF` (yalnız dolgu, yazı rengi değil), ekranlar `#0A0F0A` üstünde fosfor `#33FF66`. Yazı: IBM Plex Sans (arayüz), IBM Plex Mono (teknik etiket), PxPlus IBM VGA 8x16 / MDA / CGA (ekran içi; Türkçe harfler denetlendi). 8 px ızgara, 0–2 px köşe, ince düz çizgi, gölge ve gradyan yok, numaralı bölümler, teknik değerler tabloda. IBM logosu ve reklam karakterleri yok. Renkler yaklaşık (PROPOSED). Alt adımlar: **D1a** ortak belirteçler, yazı tipleri, ana sayfa, Atölye, menü; **D1b** cihaz oynatıcısı ve IBM PC sayfası; **D1c** PC Topla | Her metin çifti ≥ 4,5:1 (ölçülür); axe 0 ciddi; 390 px taşma yok; yazı tipleri yerel (CDN yok); lisans bildirimi altbilgide ve `public/fonts/int10h/README.md` | M | O1 |
| 2 | E0 | GearsGears envanteri ve karar kaydı: `docs/PLAN-ONCESI.md`. Dil kararı: motorlar `.ts` kalır (müze zaten TS derliyor, tip denetimi ve Vitest hazır), cihaz modülleri JS | İki deponun durumu tabloda, her varsayım ASSUMED | S | O1 |
| 3 | E1 | Katalog: `mekanik` türü (renk kontrastı ≥ 4,5:1), 39 istasyon TR/EN, 6 çağ başlığı, MÖ tarihleri onluğa bölünmez, filtre düğmesi, kaynak listesi ve durum etiketi | 39 kart iki dilde; hazır olmayan 'Hazırlanıyor'; konsol 0 hata | M | E0 |
| 4 | E2 | Saf motorlar `src/museum/pre/engine/` (model, solve, masterpieces, check, presets) ve GearsGears'ın 62 testi | Testler müzede geçer; tip denetimi temiz | S | E1 |
| 4a | X0 | **exploded-3d katmanı oynatıcıda** (`src/museum/kits/exploded.js` + `player.js`): parça kaydı (`group`, `color`, `explode`, `stage`, `mass`, dört metin), eski cihazlar için türetilmiş varsayılan (tur `t` → `plain`, `out` → `without`, `outDir` → `explode`, ASSUMED etiketli), 'Ayır' kaydırıcısı ve kademeli ayırma, renk kodu, etiketler, seçim ve soldurma, sadece seçili, parça listesi, `E C L I R Esc`, azaltılmış hareket, telefon düzeni; `window.__exploded` denetim arayüzü. Bugünkü 'tek parça sökme' ve tur korunur | 49 cihazda gerileme yok (duman 341/341), konsol 0 hata, axe 0 ciddi, IBM PC sayfası değişmez | M | D1 |
| 4b | X1 | **Fizik denetimi exploded-3d düzeyine** (`tools/museum-3d-audit.mjs`): zemin, yerçekimi zinciri, denge, 24 adımlı ayrılma yolu, hareket denetimi; skill'in `audit.js` ölçütleriyle aynı eşikler. İlk tam koşunun bulguları cihaz başına tabloya yazılır (X3'ün iş listesi) | Denetim 49 cihazda koşar, bulgular kayıtlı; CI'da yeni denetim yalnız uyarı, X3 bitince hata | S | X0 |
| 5 | E3 | Şablon cihaz Pascaline (`devices/pascaline.js`), **exploded-3d standardında ilk yeni cihaz**: 3B model (0,1 ölçek), 8–12 parça (grup: kasa, giriş, hesap, elde, gösterge), dişli hareketi `MOTIONS` ile, tur ≥ 8 parça, 3 ders, parça sökülünce açıklanan arıza; gerçeklik seviyesi 'M · Mekanizma modeli' | 999 + 1 = 1000 elde zinciri 3B'de; dersler kendiliğinden tamamlanır; exploded-3d denetimi 0 hata; beş ekran görüntüsü | M | E2, X1 |
| 5a | X2 | IBM PC 5150 sayfası (`main.js`, `pc-model.js`, `tour.js`) exploded-3d standardında: renk kodu, etiket, seçim ve soldurma, kademeli ayırma, denetim | IBM PC dersleri ve bütün duman adımları geçer; denetim 0 | M | X1 |
| 5b | X3.1–X3.5 | **49 cihazın revizyonu**, kit kit: X3.1 PC'ler (20), X3.2 konsollar (12), X3.3 el cihazları (11), X3.4 ev bilgisayarları (Altair, Apple II, PET, C64, TRS-80, Spectrum, Mac 128K, Amiga, Atari ST), X3.5 kalanlar. Her cihazda parçalar 5–15'e indirilir ya da gruplanır, metinler kaynakla denetlenir, renk aileleri, gerçek sökme yönleri ve kütleler girilir. Her toplu iş bir sürüm | Her toplu işte denetim 0 hata, duman geçer, her cihazdan beş görüntü; X3.5 sonunda yeni denetim CI'da hata düzeyine geçer | L | X1 |
| 6 | P6 | PC Topla küçük işler: M.2'siz kartta M.2 yuvası yok, rehberde SATA adımı; iGPU boşlukları yalnız kaynakla; ortak kart fiş seçimi; `?fps` göstergesi (P5 için) | PC Topla testleri + e2e; 1.0.1 | S | yok |
| 7 | E4 | Kalan 9 başyapıt (her biri bir sürüm): Antikythera, Güneyi gösteren araba, Fark Makinesi, Diferansiyel Analizör, fuze saat, kademeli silindir (Leibniz → Curta), Jacquard, müzik kutusu, Kelvin gelgit | Her birinde GearsGears PLAN ölçütü (ör. MÖ 208 Ay tutulması doğru Saros hücresinde); exploded-3d denetimi 0 hata, dişli hareketleri `MOTIONS` ile | L | E3 |
| 8 | P1.1–P1.4 | PC Topla Katman B, birinci yarı: LGA1155, LGA1150, AM3/AM3+, FM1/FM2 (+ yonga setleri, IPC katsayıları kaynaklı ya da ASSUMED) | Her sürümde soket boşluğu 0, her kayıt kaynaklı, eski kayıtlar değişmez | L | P6 |
| 9 | E5 | Kalan 26 istasyon: hafif cihaz sayfası (exploded-3d standardında model, en az 5 parça + kısa tur + 1 ders). Gerekçe: oynatıcı tek kalır, her istasyon aynı yerden açılır | 39 istasyonun hepsi açılır, her birinde kaynak listesi | L | E4 |
| 10 | P1.5–P1.8 | Katman B ikinci yarı: LGA1156, LGA775 (DDR2/DDR3), AM2/AM2+, ekran kartları 2006–2015; 2006–2015 dönem kartı 'planlı'dan 'bu uygulamada'ya geçer | Aynı ölçüt; müzedeki core ve athlon64 cihazları doğru döneme bağlanır | L | P1.1–1.4 |
| 11 | E6 | Atölye 'Dişli tezgâhı' (GearsGears dişli editörü, `lab.html` içinde, müze kartı düzeninde; kurulan düzenek exploded-3d görünümünde açılır) | 5 parçalı düzenek, oran ve yön doğru, kilitlenme uyarısı | M | E2 |
| 12 | E7 | Oynatıcıya kalan genel özellikler: klavyeyle döndürme (ok tuşları), PNG görüntü. Parçalara ayırma X0'a taşındı | Eski cihazlarda gerileme yok, konsol 0 hata, 3B denetim 0 | S | E4 |
| 13 | P2 | 1995–2005 ATX dönemi: Slot 1, Socket 7/A, SDRAM/DDR, AGP, IDE + jumper 3B (exploded-3d standardında); 'ATX dönemi' kurs bölümü (4–6 ders). Müzedeki pentium, win95, winxp, athlon64 cihazlarıyla tek anlatım | 1981–2026 her yılda 3B ya da müze bağlantısı, kopuk yıl yok | M | P1 |
| 13a | X4 | PC Topla keşif ve yakından parça görünümü exploded-3d etkileşim sözleşmesine uyar (renk kodu, etiket, seçim ve soldurma, ayırma, klavye). Alt ağaçta en az değişiklik | PC Topla e2e 11/11, testler geçer, denetim 0 | M | X1, P2 |
| 14 | B3.2 / B3.4 / B3.6 | Tek 3B kiti (`src/shared/kit3d`), Atölye PC toplama 2006 ve 2026'yı PC Topla verisiyle yapar, 'Bir PC toplayabilirim' rozeti (montaj + POST) | Görsel fark yok (ekran görüntüsü karşılaştırması); rozet ana sayfada | M | P2 |
| 15 | B2 | Terminal Kadıköy: `git subtree` (o günkü son sürüm), Vite 6→8, Vitest 3→5, `src/vendor/tk` kalkar, `terminal.html`, `public/tk-lab/`, PWA kapsamı yalnız `terminal.html`, cihaz terminallerinde 'Bu kabuğu derslerle öğren' | TK testlerinin hepsi + e2e yeni yerde; müze çözücüsü linux, macosx, win95, win11, steamdeck'te 0 hata | L | Terminal Kadıköy oturumunun durulması ya da Kaan'ın kararı (K5) |
| 16 | F1 | **Öğretici bütün.** Kavram yolları üç bölümü bağlar: 'Hesaplamanın tarihi' (Pascaline → Jacquard → Fark Makinesi → Altair → IBM PC), 'Komut satırı' (müze terminalleri → Terminal Kadıköy dersleri), 'PC toplama' (1981 Atölye → 1993 → ATX → 2006 → bugün). Her durakta 'neden sonra geldi' tek cümle + görsel. Uygulama rozetleri ana sayfada | Her yol durağı gerçek bir derse ya da cihaza gider (duman testi) | M | E5, P2, B2 |
| 17 | B5 | Kalite ve yayın: tek CI (tip, birim, eşlik, duman, a11y, 3B, e2e'ler, boyut bütçesi), `docs/LISANSLAR.md`, B1.6 kalan estetik görüntüler, son tarama 50 + 39 cihaz, 4× CPU yavaşlatma ile TBT ölçümü, kontrast ≥ 4,5:1 | CI yeşil; ölçümler PLAN'a yazılı | M | hepsi |
| 18 | E8 / B5.5 | Eski siteler: 'Müzeye taşındı' notu ya da birlikte yaşama | **Kaan karar verir** (K1); not eski depoya Kaan yazar | S | K1 |

**Sıranın gerekçesi:**
- **X önce (Kaan'ın 3B talimatı):** yeni cihazlar (Pascaline ve sonrası) baştan exploded-3d ile yapılır; standart önce oynatıcıya ve denetime girer ki her model aynı motoru kullansın. Eski 49 cihaz E3'ten hemen sonra kit kit revize edilir; E4, E5, P1–P2 ve sonraki her 3B iş aynı standarda tabidir.
- **O1 önce:** 'tek bütün' ilk bakışta görünür olur. Sonraki her iş bu iskelete takılır.
- **GearsGears ile PC Topla dönüşümlü:** P1, Wikipedia'ya 15 sn arayla erişir ve uzun sürer. Bekleme zamanları başka işle değerlendirilir.
- **Terminal Kadıköy sonra:** başka bir oturumda hâlâ değişiyor (v1.25 → v1.27 aynı gün). Erken almak çift bakım yaratır.

#### Kaan'ın kararları (varsayılan, cevap gelene kadar uygulanır)

| No | Karar | Varsayılan |
|---|---|---|
| K1 | Eski siteler (GearsGears E8, PC Topla, Terminal Kadıköy) | Açık kalır, değişmez; yönlendirme Kaan'ın onayıyla |
| K2 | P5 telefon FPS ölçümü | `?fps` hazırlanır; ölçümü Kaan yapar |
| K3 | P7 AMD/Intel kullanım koşulları | Okunana kadar üretici verisi yok |
| K4 | P4 kalibrasyon kaynağı | Kaynak yok; 'model tahmini' etiketi kalır |
| K5 | Terminal Kadıköy ne zaman alınır | Sıra 15'te, o günkü son sürümle |
| K6 | Her aşama ayrı PR mı | Hayır; doğrudan `main` (bugünkü yetki). Kaan isterse PR akışına geçilir |
| K7 | GearsGears PDF'leri | Derlemede yok; baskı sayfası tarayıcıda üretir |

#### Riskler (ek)

| Risk | Erken işaret | Karşılık |
|---|---|---|
| Ana sayfa paketi büyür (39 istasyon + PC Topla) | Derleme çıktısı ölçümü | İstasyon metni tembel yüklenir; boyut bütçesi CI'da |
| İki 3B ölçeği karışır (GearsGears mm, müze cm) | 3B denetimde dev ya da minik parça | Tek ölçek fonksiyonu; denetim her cihazda |
| Wikipedia 429 | P1 sırasında 429 | Dur, bekle, kaydedilmiş sayfayı yeniden kullan |
| Terminal Kadıköy'ün uzak değişiklikleri | Üst akışta yeni commit | `git subtree pull` ile alınır; yerel değişiklik az tutulur |
| Uzun iş, bağlam kaybı | — | Her adım sonunda bu tablo ve 11. bölüm güncellenir |

#### İlk uygulanabilir adım

O1: ana sayfayı üç bölüme ayır, menüde 'Bilgisayardan önce', `theme.css`, `package.json` 4.10.0, `CHANGELOG.md`.

## 2. Mevcut durum (gözlenen, 2026-12-10)

| Depo | Ne yapar | Dil, yapı | Boyut | Test | Lisans | Plan durumu |
|---|---|---|---|---|---|---|
| **ibmpc** (bu depo) | Kronolojik bilgisayar müzesi: 50 cihaz, 3D oynatıcı, dersler, Atölye (PC toplama, BIOS lab, zaman yolculuğu, serbest terminal), IBM PC gerçek emülasyon (v86) | Düz JS, Vite 8, three 0.187, çok sayfalı (index, ibm-pc, device, lab) | ~16.500 satır müze kodu | duman testi 341, erişilebilirlik (axe), çözücü (49 kurs), 6502/Z80 birim, `tests/tk` 373 eşlik | MIT | PLAN-MUZE.md 4.5, Faz 6 |
| **terminalkadikoy** | Terminal öğretimi: 15 iz, ~164 ders, gerçek görünümlü kabuklar (bash, sh, zsh, fish, nu, tcsh, cmd, PowerShell 5/7), xterm.js, gerçek Linux lab (v86 + i686 çekirdek), tekrar sistemi | TS 7 strict, Vite 6, xterm 6 | ~36.000 satır kaynak, 5.967 test satırı | 38 vitest dosyası, e2e (dersler, a11y), Windows altın dosya iş akışı | MIT (lab: GPL/LGPL parçaları) | PLAN.md v1.25: hepsi bitti; pwsh çıktı eşliği kısmen |
| **pctopla** | 2006-2026 PC toplama: 675 kaynaklı parça kaydı, 26 uyum kuralı, 3D montaj ve sökme, BIOS/POST, kıyas modeli, 55 ders, arıza lab (10 vaka) | TS 7 strict, Vite 8, three 0.187 | 8.935 satır kaynak, 30.924 satır veri | 21 vitest dosyası (152 test), e2e 11 | Kod MIT, veri CC BY-SA 4.0 | v1.0.0 Tier A tam; Tier B (2006-2015 verisi) v1.x'e ertelendi |
| **gearsgears** | Kaldıraçtan mekanik bilgisayara 39 istasyon, dişli atölyesi (çözücülü), 10 başyapıt figürü (Pascaline, Fark Makinesi...), yapım atlası, A4 baskı | TS 7 strict, Vite 8, bağımlılık yok, SVG izometrik kit (Anatomy) | ~9.200 satır kaynak, 3.150 kit | 6 vitest dosyası (49 test) | MIT (kit ayrıca MIT) | v0.5: Faz 1-10 bitti; Faz 0 (155 kaynağın tam okunması) açık |

**Bugünkü bağlantılar:**
- **ibmpc → Terminal Kadıköy:** ibmpc, Terminal Kadıköy'ün yalnız kabuk motorlarını 4b2c83d'den kopyaladı (`src/vendor/tk`). Kopyada tek yerel değişiklik var: `cmd/commands.ts` dönemin disk boş alanı.
- **Terminal Kadıköy'ün o tarihten sonraki değişiklikleri:** üst akış 75 commit ilerledi. `src/shell` +3.699 satır büyüdü. `shell/setup.ts` artık `src/engines` kayıt defterine bağlı; bu yüzden güncellemek için `engines`, `nu` ve `tcsh` da gelmeli.
- **PC Topla ↔ ibmpc:** PC Topla'nın `src/scene/kit.ts` dosyası, ibmpc `kit3d.js`'nin TS çevirisi. Dönem kartları ibmpc'ye mutlak bağlantı veriyor.
- **GearsGears ↔ ibmpc:** henüz bağlantı yok. ibmpc'de Babbage, Pascal ya da Curta geçmiyor.

**Bilinen açıklar (taşınırken kaybolmamalı):**
- **GearsGears:** kaynakların tam okunması (155 kaynak), Lighthouse ve kontrast ölçümü, Antikythera Saros ölçütü.
- **PC Topla:** AMD/Intel kullanım şartları okunamadı. Kıyas modeli kalibre edilmedi. Telefonda 30 FPS ölçülmedi.
- **Terminal Kadıköy:** pwsh çıktı eşliği kısmen yapıldı.

## 3. Temel kararlar

1. **Tek depo, çok sayfa.** Her uygulama müzede kendi giriş sayfasıyla yaşar: `terminal.html`, `pc-topla.html`, `disliler.html`. Bugünkü `index.html`, `device.html`, `lab.html` ve `ibm-pc.html` yanlarında kalır. Gerekçe: üç uygulama da `#app`'i ve `location.hash`'i kendi yönetiyor ve global CSS kullanıyor. Ayrı sayfa, çakışmayı sıfır maliyetle önler. Ortak olan her şey (dil, tema, üst menü, ilerleme) paylaşılan modülden gelir.
2. **Kaynak düzeni.**
   - `src/museum/` müzenin kendisi olarak kalır (JS).
   - Uygulamalar `src/apps/terminal/`, `src/apps/pctopla/` ve `src/apps/gears/` altına TypeScript olarak gelir.
   - Ortak katman `src/shared/` altında olur: `lang`, `nav`, `progress`, `kit3d`, `theme`.
   - Gerekçe: üç uygulama da strict TS ve testleri TS'e dayanıyor. JS'e çevirmek 54.000 satırlık riskli bir yeniden yazım olur. Vite TS'i doğrudan derler; tip denetimi ayrı bir CI adımı olur.
3. **Geçmişi koru.**
   - Uygulamalar `git subtree add --prefix=src/apps/<ad>` ile, commit geçmişiyle birlikte alınır. Geçmiş, sığ klon yerine tam fetch ile çekilir.
   - `git log -- src/apps/pctopla` kaynağın kimden ve ne zaman geldiğini göstermeye devam eder.
   - Eski depolara bu oturumdan yazılmaz. Terminal Kadıköy salt okunur kuralı sürer.
4. **Tek 3D kiti.**
   - `src/museum/kit3d.js` ile PC Topla'nın `src/scene/kit.ts` dosyası tek bir `src/shared/kit3d` modülünde birleşir. Birleşik modül TS ve tip bildirimli olur; JS müze de içe aktarır.
   - GearsGears'ın SVG izometrik kiti ayrı kalır, çünkü başka bir iş yapıyor: 2D figür ve baskı.
5. **Tek dil, tek ilerleme.**
   - Dil anahtarı `muze-dil` olur. Bugün dört ayrı anahtar var: `muze-dil`, `pctopla.lang`, Terminal Kadıköy ayarı ve GearsGears önceliği. Eski anahtarlar ilk açılışta okunup taşınır.
   - Rozetler ve ilerleme tek kayıtta toplanır (`muze-ilerleme`). Uygulamaların kendi kayıtları ad alanlı kalır ve silinmez.
6. **Varlıklar.**
   - Terminal Kadıköy lab dosyaları (~6 MB, GPL/LGPL bildirimleriyle) `public/tk-lab/` altına gider. Gerekçe: ibmpc'nin `lab.html`'i ile ad çakışmasın.
   - GearsGears'ın iki PDF'i (~21 MB) derlemeye girmez. Baskı sayfası (`#/print/all`) PDF'i tarayıcıda üretir. Hazır PDF'ler, Kaan isterse GitHub sürüm eki olur.
7. **Bağımlılık birliği.**
   - three 0.187 ve Vite 8 zaten ortak.
   - Vitest 5'e çıkılır. Terminal Kadıköy ve ibmpc 3.2'de; Terminal Kadıköy testleri 5'te koşturulup doğrulanır.
   - Terminal Kadıköy Vite 6'dan 8'e geçer. Özel `preload-app` eklentisi ve `@xterm/headless` takma adı taşınır.
   - TypeScript 7 geliştirme bağımlılığı olur.
8. **3D fizik kuralı.** Müzedeki her 3D model `exploded-3d` fizik kurallarına uyar:
   - parçalar iç içe geçmez;
   - parça, sökme yolunda başka bir şeyin içinden geçmez;
   - havada kalan parça olmaz.
   Denetim `tools/museum-3d-audit.mjs` ile yapılır ve CI'da koşar.

## 4. Kapsam

**İçinde:**
- Üç uygulamanın bütün özellikleri.
- Testleri, kaynak ve lisans dosyaları.
- Müzeyle karşılıklı bağlantılar: zaman çizgisi, cihaz sayfaları, Atölye, kavram yolları, rozetler.
- 3D modellerin fizik düzeltmesi.

**Dışında:**
- Üç uygulamanın kendi açık borçlarının kapatılması (GearsGears Faz 0, PC Topla kalibrasyonu ve Tier B). Bunlar taşınır ve izlenir ama bu planın kabul ölçütü değildir.
- Eski depoların silinmesi veya yönlendirilmesi: Kaan'ın kararı (bölüm 9).

## 5. Aşamalar ve iş paketleri

Büyüklük birimi: **1 F = PLAN-MUZE'deki bir Faz (4-5 iş paketi)**. Bu bir göreli tahmindir, takvim sözü değildir. Her aşama kendi başına yayına çıkabilir. Bir aşama yeşil CI ile bitmeden bir sonraki yayına girmez.

### B1 · 3D fizik (önce, Kaan'ın doğrudan isteği)

| Kimlik | İş | Çıktı | Kabul ölçütü |
|---|---|---|---|
| B1.1 | Denetim aracı | `tools/museum-3d-audit.mjs` | Her cihazda kasa açıkken bütün parça çiftleri ve sökme yolu denetlenir; JSON rapor |
| B1.2 | El cihazı kiti | Gövde kabuk olur (içi boş: arka kapak, çerçeve, ön cam); çipler karta, kart gövdeye oturur | El cihazlarında (11 cihaz) 0 hata |
| B1.3 | Konsol kiti | Aynı: kasa kabuk, anakart dikmeli, parçalar yuvalarında | Konsollarda (11 cihaz) 0 hata |
| B1.4 | PC kasası kiti | Güç kaynağı, sürücü yuvaları, ekran kartı ve CPU soğutucusu birbirine girmez; kapak açıkken sökme yolu temiz | PC'lerde (17 cihaz) 0 hata |
| B1.5 | Tek tek modeller | Altair, Apple II, C64, Spectrum, Mac 128K, Amiga, DynaTAC, Odyssey | 49 cihazda 0 hata |
| B1.6 | Estetik geçiş | Yuvarlatılmış kenar, gerçek oranlar, renk kodu uyumu; ekran görüntüsüyle göz denetimi | Her cihazın kasa açık görüntüsünde gömülü ya da havada parça yok |
| B1.7 | CI | Denetim museum-test iş akışında | Yeni bir model hatası CI'ı kırmızı yapar |

### B0 · Ortak altyapı

| Kimlik | İş | Çıktı | Kabul ölçütü |
|---|---|---|---|
| B0.1 | TS altyapısı | `tsconfig.json` (`allowJs`, `checkJs: false`, `include: src/apps, src/shared`), `npm run typecheck` | Boş `src/apps` ile tip denetimi ve derleme yeşil |
| B0.2 | Vitest birliği | Vitest 5, tek `vitest.config` (`tests/**`, `src/apps/*/tests/**`) | `tests/tk` 373 test Vitest 5'te geçer |
| B0.3 | Ortak dil | `src/shared/lang.js`: `muze-dil` + eski anahtarlardan taşıma + `?lang=` | Dört uygulamada dil düğmesi aynı anahtarı değiştirir (e2e) |
| B0.4 | Ortak üst menü | `src/shared/nav.js`: Müze · Atölye · Terminal · PC Topla · Dişliler, TR/EN, klavye ve ekran okuyucu uyumlu | Her sayfada aynı menü; axe 0 ciddi hata |
| B0.5 | Ortak ilerleme | `src/shared/progress.js`: rozet ve tamamlanan iş kaydı, uygulamalardan olay alır | Bir uygulamada kazanılan rozet ana sayfada görünür |
| B0.6 | Çok sayfa derleme | `vite.config` girişleri ve sayfa başına CSS kapsamı | Dört yeni giriş boş iskelet olarak yayında |

### B2 · Terminal Kadıköy (zaten yarı birleşik, önce o)

| Kimlik | İş | Çıktı | Kabul ölçütü |
|---|---|---|---|
| B2.1 | Geçmişiyle alma | `git subtree add --prefix=src/apps/terminal` (640a7b9 ve öncesi) | `git log -- src/apps/terminal` 4b2c83d ve v1.25'i gösterir |
| B2.2 | Motor birleşmesi | `src/vendor/tk` kalkar; müze cihazları (linux, macosx, win95, win11, steamdeck) ve Atölye serbest terminali `src/apps/terminal` motorlarını kullanır; `diskFree` değişikliği yeniden uygulanır | Müze çözücüsü bu cihazlarda 0 hata; `tests/tk` yerine Terminal Kadıköy'ün bütün test takımı geçer |
| B2.3 | Uygulama sayfası | `terminal.html`: dersler, kum havuzu, gerçek Linux lab; lab dosyaları `public/tk-lab/` | Terminal Kadıköy e2e (dersler, a11y) yeni adreste geçer |
| B2.4 | Müze bağlantısı | Cihaz terminallerinde 'Bu kabuğu derslerle öğren' bağlantısı; Atölye serbest terminaline yeni kabuklar (nu, tcsh); ders izleri cihazlara eşlenir (linux→linux, macosx→mac, win95→cmd, win11→windows, steamdeck→arch) | Bağlantılar duman testinde açılır |
| B2.5 | Rozet ve yol | 'Komut satırı' kavram yolu Terminal Kadıköy derslerine uzanır; 'bash' rozeti tek yerde | Yol durakları gerçek derslere gider (duman testi) |
| B2.6 | PWA kararı | `sw.js` ya kapsamı `terminal.html` ile sınırlanır ya da kaldırılır | Müze sayfaları servis çalışanı tarafından önbelleğe alınmaz |

### B3 · PC Topla

| Kimlik | İş | Çıktı | Kabul ölçütü |
|---|---|---|---|
| B3.1 | Geçmişiyle alma | `src/apps/pctopla`, `data/` lisansıyla (`LICENSE.md`, `SOURCES.md`) | 152 test ve 11 e2e yeni yerde geçer |
| B3.2 | Tek 3D kiti | `kit.ts` ve `kit3d.js` → `src/shared/kit3d`; iki taraf da onu kullanır | Müze duman testi ve PC Topla 3D testleri geçer; görsel fark yok (ekran görüntüsü karşılaştırması) |
| B3.3 | Uygulama sayfası | `pc-topla.html`, veri tembel yüklenir (ilk yükte JSON yok) | İlk açılış paketi bugünkünden büyük değil |
| B3.4 | Atölye birleşmesi | Atölye PC toplama: 1981 ve 1993 müzenin (el yazımı), 2006 ve 2026 PC Topla verisi ve kurallarıyla; 'Tam PC Topla'yı aç' bağlantısı | Her dönemde uyumsuz seçim reddedilir, uyumlu makine açılır (e2e) |
| B3.5 | Müze bağlantısı | 2006-2026 PC cihazlarında (core, athlon64, win10, win11, m1, copilotpc, pantherlake) 'Bu dönemin PC'sini topla' hazır ayarla; PC Topla dönem kartları göreli bağlantıya döner | Bağlantılar doğru hazır ayarı açar |
| B3.6 | Rozet | 'Bir PC toplayabilirim' rozeti PC Topla'da başarılı montaj + POST ile kazanılır | Rozet ana sayfada görünür |

#### B3 devam: PC Topla DEVAM-PLANI eşlemesi (Kaan'ın 2026-12-10 talimatı)

PC Topla'nın kendi devam planı (`src/apps/pctopla/docs/DEVAM-PLANI.md`) B3 içinde uygulanır. Onun değişmez kuralları PC Topla için geçerlidir: sınav yok (puan ve quiz yok, her şey gösterilir ve denenir); her şey görsel; her değer SOURCED / ASSUMED / UNKNOWN; TechPowerUp yok; Intel 403 aşılmaz; Wikipedia `oldid` ile ve istekler arası en az 15 sn; `data/` CC BY-SA 4.0. Sürüm: PC Topla kendi numarasını sürdürür (1.0.x, 1.1…), müze sürümü de artar.

| DEVAM | B3 karşılığı | Not |
|---|---|---|
| P6 küçük işler | B3.7 | M.2'siz kartta M.2 yuvası çizilmez; iGPU boşlukları yalnız kaynakla |
| P1 Katman B (2006–2015) | B3.8 (1.1 LGA1155 → 1.8 GPU'lar) | Müzedeki 2006–2015 cihazları (core, athlon64) PC Topla verisine bağlanır |
| P2 1995–2005 ATX | B3.9 | Müzedeki 1993–2005 cihazlarıyla (pentium, win95, win98…) aynı dönem: tek anlatım, iki tekrar yok |
| P3 IBM PC bağlantısı | B3.5 + B3.10 | Kaan'ın kararı: tek site (bu depo). Bağlantılar artık aynı sitede göreli; 'öncesi/sonrası' her iki yönde |
| P4 kalibrasyon | engelli | Lisanslı ölçüm kaynağı yok; 'model tahmini' etiketi kalır |
| P5 telefon FPS | Kaan gerekir | `?fps` göstergesi eklenir; ölçümü Kaan yapar |
| P7 kullanım koşulları | Kaan gerekir | Karar gelene kadar üretici verisi kopyalanmaz |

### B4 · GearsGears

| Kimlik | İş | Çıktı | Kabul ölçütü |
|---|---|---|---|
| B4.1 | Geçmişiyle alma | `src/apps/gears`, Anatomy kiti kendi lisansıyla | 49 test geçer |
| B4.2 | Uygulama sayfası | `disliler.html`; temel yol `import.meta.env.BASE_URL` ile `./` altında çalışır; PDF'ler derlemede yok, baskı sayfası çalışır | Baskı sayfası A4 yüksekliğine sığar (GearsGears'ın kendi ölçümü) |
| B4.3 | Zaman çizgisinin başı | Müze ana sayfasında 'Mekanik çağ' kanadı: 39 istasyon özet kartı, istasyona bağlantı; 26-39 (Schickard'dan Curta'ya) 'hesaplayan makineler' olarak vurgulu | Ana sayfa kart sayısı 50 + 39; kart başına kaynak |
| B4.4 | Kavram yolu | 'Hesaplamanın tarihi': Pascaline (taşıma = taşma), Jacquard (kart = saklı program), Analitik Makine (ambar ve değirmen = bellek ve işlemci), Altair, IBM PC | Yol durakları gerçek istasyon ve derslere gider |
| B4.5 | Atölye | Dişli atölyesi Atölye sayfasından açılır; görevleri rozet verir | Görev tamamlanınca ortak ilerlemeye yazılır |
| B4.6 | 3D köprüsü (isteğe bağlı) | GearsGears'ın çözücüsü (`solve.ts`, DOM'suz) Three.js dişli ağıyla bir müze 'cihazı' olur: Pascaline 3D, exploded-3d kurallarıyla | Pascaline 999+1 taşıması 3D'de doğru (GearsGears testi aynı sonucu verir); fizik denetimi 0 hata |

### B5 · Kalite ve yayın (sürekli, her aşamada)

| Kimlik | İş | Kabul ölçütü |
|---|---|---|
| B5.1 | Tek CI: tip denetimi, bütün birim testleri, eşlik (bash, dash, fish), müze duman, a11y, 3D denetim, uygulama e2e'leri, Pages | Tek iş akışı, yeşil |
| B5.2 | Windows eşlik iş akışı (Terminal Kadıköy `win-parity.yml`) taşınır | `golden.json` yeni yola yazılır |
| B5.3 | Lisans kaydı: `docs/LISANSLAR.md` her alt sistemi listeler (MIT, CC BY-SA veri, GPL lab, v86, jsnes, gameboy-emulator, Anatomy kiti) | Her paketin lisans dosyası derlemede |
| B5.4 | Performans: ana sayfa ilk yükte uygulama kodu indirmez | Ana sayfa paketi bugünkünden büyük değil |
| B5.6 | Görünüm birliği: uygulamalar müzenin renk ve yazı belirteçlerini (`src/shared/theme.css`) kullanır; menü, düğme ve kart dili aynı | Yan yana ekran görüntüsünde aynı aile; axe 0 ciddi |
| B5.5 | Eski adresler: her eski sitede 'Müzeye taşındı' notu (Kaan'ın kararıyla, bölüm 9) | Not eski depoda Kaan tarafından ya da yetki verilirse yayınlanır |

## 6. Sıra ve bağımlılıklar

```
B1 (3D fizik) ─────────────► (bağımsız, hemen)
B0 (ortak altyapı) ─► B2 (Terminal) ─► B3 (PC Topla) ─► B4 (GearsGears)
                              B5 her aşamanın sonunda
```

- **Sıra değişikliği (0.3):** B3 (PC Topla) B2'den önce yapılır. Gerekçe: PC Topla oturumu işi devretti (`src/apps/pctopla/docs/DEVAM-PLANI.md`, Kaan bu planla entegre edilmesini istedi) ve PC Topla zaten Vite 8 / Vitest 5 / three 0.187 üzerinde. Terminal Kadıköy ise başka bir oturumda hâlâ gelişiyor (v1.25 → v1.27 aynı gün); B2 onun hızı yavaşlayınca alınır, sonraki değişiklikler `git subtree pull` ile gelir.
- **B1 önce:** Kaan'ın doğrudan isteği ve diğerlerinden bağımsız.
- **B2, B3'ten önce:** motorlar zaten müzede kullanılıyor; eski kopyayı kaldırmak teknik borcu ilk sırada kapatır.
- **B3, B4'ten önce:** 3D kiti birleşmesi B4.6'nın (Pascaline 3D) önkoşulu.
- Aynı anda tek bir aşama açık tutulur: aynı dosyaları (`vite.config`, `package.json`, CI) değiştirdikleri için paralel iş çakışır.

## 7. Büyüklük (göreli tahmin)

| Aşama | Büyüklük | Dayanak |
|---|---|---|
| B1 | 1 F | 49 cihaz, 292 bulgu; çoğu 3 ortak kitte (el cihazı, konsol, PC kasası), düzeltme kit başına |
| B0 | 0,5 F | Yeni kod az; çoğu yapılandırma ve taşıma |
| B2 | 1 F | 36.000 satır ama kod hazır; iş motor yolları, sayfa, test birliği, Vite 6→8 |
| B3 | 1 F | 3D kit birleşmesi ve Atölye entegrasyonu asıl iş |
| B4 | 1-1,5 F | Ana sayfa kanadı ve kavram yolu yeni içerik; B4.6 (Pascaline 3D) ayrı |
| B5 | Sürekli | Her aşamada CI ve lisans |

## 8. Riskler

| Risk | Etki | Erken işaret | Karşılık |
|---|---|---|---|
| Vitest 3→5 ya da Vite 6→8 geçişinde Terminal Kadıköy testleri kırılır | B2 gecikir | `npm run test:tk` kırmızı | Önce Vitest 5'i yalnız `tests/tk` ile dene (B0.2); kırılırsa geçici iki yapılandırma |
| Global CSS sızıntısı | Görsel bozulma | Duman testinde düzen hatası | Ayrı sayfa (karar 1), sayfa başına CSS; ortak menü kendi önekiyle (`mz-`) |
| Paket boyutu büyür | Telefonda yavaş açılış | Derleme çıktısında giriş paketi büyür | Tembel yükleme, veri JSON'u dinamik `import()` |
| Lisans karışması (CC BY-SA veri, GPL lab) | Yasal | Lisans dosyası eksik | B5.3 kaydı; veri ve lab dosyaları kendi lisanslarıyla ayrı klasörde |
| Tek 3D kitine geçişte görsel değişiklik | Model bozulur | Ekran görüntüsü farkı | Önce ekran görüntüsü referansı al, sonra birleştir; B1 denetimi yeniden koşar |
| İlerleme kaydı taşımasında veri kaybı | Kullanıcı ilerlemesi gider | Eski anahtar okunamaz | Eski anahtarlar silinmez, yalnız okunur |
| GearsGears'ın okunmamış 155 kaynağı müzeye 'doğrulanmış' gibi geçer | Yanlış bilgi | Kaynak kartında durum yok | İstasyon kartları kaynak durumunu (`ASSUMED`/`SOURCED`) gösterir |
| Sığ klonla geçmiş eksik kalır | Kaynak izi kopar | `git log` 1 commit gösterir | Subtree öncesi tam fetch |

## 9. Kaan'ın vereceği kararlar (varsayılanlarla, cevap gelene kadar varsayılan uygulanır)

1. **Eski siteler:** açık kalsın mı, müzeye yönlendirsin mi? Varsayılan: açık kalır. Bu oturum o depolara yazamaz; not Kaan tarafından eklenir.
2. **TS:** uygulamalar TS kalsın mı? Varsayılan: evet. Müze JS kalır, ortak katman TS + JS uyumlu olur.
3. **GearsGears PDF'leri:** depoda kalsın mı? Varsayılan: derlemede yok, baskı sayfası var.
4. **Terminal Kadıköy PWA:** kalsın mı? Varsayılan: kapsamı `terminal.html` ile sınırlı.
5. **Adlar:** üst menüdeki adlar. Varsayılan: 'Terminal Kadıköy', 'PC Topla', 'Dişliler (GearsGears)' markaları korunur.

## 10. İlk uygulanabilir adım

B1.2: el cihazı kitinde gövdeyi kabuk yapmak. El cihazlarının bulguları tek kitte toplanıyor (gövde içi dolu kutu, çipler gömülü). Düzeltme kit başına ve denetimle hemen ölçülebilir.

## 11. Gerçek ilerleme

| Kimlik | Durum | Kanıt |
|---|---|---|
| B1.1 | Bitti | `tools/museum-3d-audit.mjs`: ilk tam koşu 49 cihaz, 292 bulgu (2 cihaz temiz: tabletpc, core) |
| B1.2 | Bitti | El cihazları (11): kabuk gövde, tepsi arka kapak, arkadan çıkış; 0 hata |
| B1.3 | Bitti | Konsollar (12): tepsi + üst kabuk, kartuş yuvası, disk mili; 0 hata |
| B1.4 | Bitti | PC'ler (20): panel kasa, sürücü açıklıkları, PSU yerleşimi, monitör kenara; 0 hata |
| B1.5 | Bitti | Altair, Apple II, PET, C64, TRS-80, Spectrum, Mac 128K, Amiga, Atari ST (içi boş kama); tam tarama 49 cihaz 0 hata |
| B1.6 | Kısmen | Kasa açık görüntüleri: Atari 2600, iPhone, Nokia 9000, PS2, IBM PC/AT, Windows 95 göz denetiminden geçti; kalanlar sırada |
| B1.7 | Bitti | `.github/workflows/museum-test.yml` denetimi koşar |
| B0.1 | Bitti | `tsconfig.json` (allowJs, checkJs kapalı, strict; `src/shared`, `src/apps`, `tests/shared`), `npm run typecheck` yeşil, CI'da |
| B0.2 | Bitti | Vitest 5.1, tek `vitest.config.js`; `npm test` 380 test (tk 373 + ortak 7), CI'da |
| B0.3 | Bitti | `src/shared/lang.ts`: `?lang=` → `muze-dil` → eski anahtarlar (`pctopla.lang`, `gearsgears.lang`, `terminal-kadikoy.v1`) → tarayıcı; `setLang` hepsini yazar. Müze `i18n.js` bunu kullanır. Dört uygulamada e2e, uygulamalar gelince (B2–B4) |
| B0.4 | Bitti (sapma) | `src/shared/nav.ts` + `nav.css`: ana sayfa, Atölye ve üç iskelet sayfada. Cihaz ve IBM PC sayfaları tam ekran; onlarda eski "‹ Müze" bağı ve dil düğmesi kalır |
| B0.5 | Bitti | `src/shared/progress.ts`: `muze-ilerleme` (rozet + uygulama başına tamamlanan iş), `muze-rozet`ten taşıma, `muze:progress` olayı; ana sayfa uygulama rozetlerini canlı gösterir |
| B3.1 | Bitti | `git subtree add --prefix=src/apps/pctopla` (pctopla main 5652e10, 42 commit; geçmiş `git log 9b9b73d^2`); 152 test kökten geçer, tip denetimi temiz |
| B3.3 | Bitti | `pc-topla.html` uygulamayı çalıştırır (ortak menü üstte, sayfa kaymaz); PC Topla e2e 11/11 müze adresinde, CI'da; axe 0 ciddi (TR, EN) |
| B3.5 | Bitti | İki yön: ana sayfada 11 PC cihazında 'Bu dönemin PC'sini topla' (`pc-topla.html?view=eras&era=`); PC Topla dönemlerinde 'Müzede' cihaz bağlantıları; e2e 11/11 |
| O1 | Bitti (4.11) | Ana sayfa üç bölüm (Bilgisayardan önce: 6 çağ, 39 durak listesi; Bilgisayar çağı; PC'yi kendin topla: PC Topla `eras.ts`'ten 5 dönem). Menü zaman sırasında, `disliler.html` kalktı (içerik ana sayfada ve E6'da Atölye'de). `src/shared/theme.css`. Ana sayfa giriş paketi 4,70 → 5,48 kB gzip (metin + çizim kodu); istasyon ve dönem verisi ayrı parçada (5,97 + 3,16 kB). 532 test, axe 0 ciddi, 390 px taşma yok |
| D1a | Bitti (4.14) | `src/shared/theme.css` (belirteçler), `fonts.css` (Plex @fontsource ile, PxPlus `public/fonts/int10h`, CC BY-SA bildirimi), müze CSS'i kılavuz görünüşünde (numaralı bölümler, 2 px köşe, gölgesiz), menü. PC ekranları (BIOS, DOS, cmd) PxPlus VGA 8x16 ile, karakter genişliği eskisiyle aynı (0,8 ölçek). Kontrast ölçümü: yazı/kâğıt 12,75; ikincil 6,88; yazı/cyan 13,47; fosfor/CRT 14,40. 578 test, axe 0 ciddi |
| D1b | Bitti (4.15) | `src/style.css` ve `src/museum/player.css` kılavuz görünüşünde: kâğıt kartlar (`--paper-2`, üstte 3 px mürekkep çizgi), düğmeler 2 px köşe, basılı düğme cyan dolgu, birincil düğme mürekkep dolgu; bulanıklık, gölge, yuvarlak hap yok. 3B sahne arka planı kâğıt tonu `#D9D2BE`. "Buraya tıkla" etiketi cyan, yazma çubuğu ve assembly kutusu fosfor ekran (PxPlus). Metinlerdeki "sarı" vurgu anlatımları "camgöbeği" oldu. Durum satırı İngilizcede tam çevrili. 578 test, duman 341/341 (D1a yapısı), axe 0 ciddi, 390 px taşma yok |
| D1c | Bitti (4.16) | PC Topla için ayrı deri `src/museum/pctopla-skin.css`, yalnız `pc-topla.html` yükler; alt ağaçta tek değişiklik: 3B sahne arka planı `--scene-bg` değişkenini okur (yoksa eski koyu renk). Kaplamalar (benchmark, arıza, kurs, çağlar, yakından parçalar) kâğıt sayfası; BIOS koyu ekran olarak kalır. Seri renkleri kâğıtta ölçüldü: #1F5FA8 4,97 · #B5481A 4,15 · #00806A 3,78. Uyarı metni #6B4E00 5,97 |
| E1 | Bitti (4.17) | `src/museum/pre-view.js`: 39 kart, 6 çağ `<details>` bölümü (1.1–1.6, ilk çağ açık), durum süzgeci (Hepsi 39 · kaynaklı 27 · tartışmalı 10 · doğrulanmadı 2) ve etiket açıklaması. Teknik değerler tabloda. Uzun metinler (`pre/content`, 34 kB gzip) yalnız kart açılınca yüklenir; ana sayfa girişi 5,29 kB gzip. `KINDS.mekanik` #d9a55b (#111 ile 8,53:1); cihaz filtresinde, o türden cihaz olunca görünür. `gearsgears.done` bir kez `done.gears`a taşınır (eski anahtar dokunulmaz). Hazır olmayan duraklar "Hazırlanıyor" + GearsGears sitesindeki istasyona bağlantı (K1). Testler 580, axe (tüm kartlar açık) 0 ihlal, 390 px taşma yok |
| X | Planlandı (4.18) | Kaan'ın talimatıyla 3B standardı exploded-3d oldu; X0–X4 plana girdi, E3/E4/E5/E6/E7/P2 ölçütleri güncellendi. E3 hazırlığı: `pascalAdd` kırık elde kolu parametresi (+2 test), oynatıcıda `mech` seviyesi ve `mechanical` cihazlarda güç düğmesi gizli |
| E0 | Bitti (4.12) | `docs/PLAN-ONCESI.md`: iki deponun durumu, kararlar (motor TS, cihaz JS, `mech` seviyesi, kaynak etiketleri), 39 istasyonun dağılımı (10 başyapıt = 13 istasyon, 26 hafif) |
| B0.6 | Bitti | `terminal.html`, `pc-topla.html`, `disliler.html` iskelet ("Hazırlanıyor") + vite girişleri; a11y taramasında |

## Değişiklik geçmişi

- 0.1 · 2026-12-10 · İlk plan.
  - Kaynak: üç deponun incelemesi (pctopla 23fbcbd, gearsgears d5a182c, terminalkadikoy 640a7b9) ve ibmpc 4.5.
  - 3D fizik denetiminin ilk sonucu.
- 0.2 · 2026-12-10 · B1 (B1.6 hariç) ve B0 bitti; gerçek ilerleme tablosu güncellendi.
- 1.1 · 2026-12-10 · D1 tasarım sistemi eklendi (Kaan'ın yönergesi); D1a bitti.
- 1.2 · 2026-12-10 · D1b bitti (cihaz oynatıcısı, IBM PC sayfası).
- 1.3 · 2026-12-10 · D1c bitti (PC Topla derisi); D1 tamam.
- 1.4 · 2026-12-10 · E1 bitti (39 istasyon kartı).
- 1.5 · 2026-12-10 · Kaan'ın talimatı: plandaki bütün 3B işler exploded-3d skill'iyle; X0–X4 eklendi (oynatıcı katmanı, denetim, IBM PC, 49 cihaz revizyonu, PC Topla keşif). E3 X1'e bağlandı; E7'nin ayırma kısmı X0'a taşındı.
- 1.0 · 2026-12-10 · Baştan sona tamamlama planı (1.2): GearsGears devir talimatı (E0–E9) ve PC Topla devam planı tek sıraya alındı; B4 yerine E aşamaları (GearsGears arayüzü taşınmaz, içerik ve motorlar müze iskeletine girer).
- 0.3 · 2026-12-10 · Kaan'ın yönü (1.1 Tek bütün) ve PC Topla devam planının eşlemesi eklendi; B3, B2'den önceye alındı (gerekçe bölüm 6); B5.6 görünüm birliği.
