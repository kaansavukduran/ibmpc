# Birleşik müze planı: ibmpc + Terminal Kadıköy + PC Topla + GearsGears

Sürüm 1.6 · 2026-12-10 · Sahibi: Kaan · Yazan: Claude (plan, uygulama Kaan'ın 'onay bekleme, devam et' yetkisiyle)

## 0. 3B standardı: exploded-3d-q (Kaan'ın talimatı, 2026-12-10, CONFIRMED)

Bu projede her 3B model, her döndürülebilir görsel ve her "parçaları göster" işi **exploded-3d-q** skill'iyle yapılır (`.claude/skills/exploded-3d-q/`, repoda). anatomy skill'i yalnız düz, sabit açılı SVG figür için kalır; 3B istenen yerde kullanılmaz. Bugün projede anatomy figürü yok (envanter, bölüm 0.3).

### 0.1 Kurallar

1. **Parçalar.** Model 5–15 adlandırılmış parçadan oluşur; her parçada `group`, `color`, `explode` (gerçek sökme yönü), `stage` (sökme sırası), `mass` (kg) ve dört öğretici metin (`plain`, `like`, `without`, `detail`). Sayılar kaynaklıdır; doğrulanamayan yazılmaz ya da "yaklaşık" denir.
2. **Yapım verisi (`make`).** Her parçada tam bir yol: **kendin yap** (`diy`), **hazırı uyarla** (`mod`) ya da **hazır al** (`buy`). Alanlar: malzeme, araç, en az 3 adım, "doğru oldu mu" testi, piyasadaki adı, alırken bakılacaklar, arama terimleri, satıcı türü, nasıl bağlanır (`joins`, `connects`), güvenlik. Tarihî cihazlarda `buy` genelde "ikinci el ya da eski cihazdan sökülen parça" olur; replika kasa, panel, braket gibi işler `diy`/`mod` olur.
3. **Dürüstlük.** Mağaza adı, fiyat ve bağlantı uydurulmaz; `where` satıcı türüdür. Bağlantı yalnız doğrulanmış resmî sayfaya verilir. Şebeke gerilimi, lityum pil, CRT yüksek gerilimi gibi işlerde yapım adımı yok: `buy` + `safety`.
4. **Sayfa.** Üstte 3B sahne, altta öğrenme paneli; panelde üç sekme: **Parça**, **Malzeme listesi**, **Montaj sırası**. Etkileşim sözleşmesi: sürükle döndür, 6 px altı tık, ipucu, seçimde diğerleri %28 solar, sadece seçili, liste onay kutuları, etiketler %35 ayrılmadan sonra, `E C L I R Esc ← →`, azaltılmış hareket, telefon düzeni.
5. **Montaj sırası.** Motor sökmenin tersini çıkarır; gerçek sıra farklıysa `order` alanı. PC Topla'da Montaj sırası sekmesi rehberin (`assembly/guide.ts`) adımlarıyla aynı sıradadır: hazırlık, kasa, işlemci, RAM, M.2, macun, soğutucu, fan kablosu, dikmeler, G/Ç paneli, anakart, PSU, ekran kartı, güç kabloları, ön panel, fanlar, kablolar, kapak.
6. **Fizik.** Denetim (`scripts/audit.js`): iç içe geçme, zemin, yerçekimi zinciri, denge, 24 adımlı ayrılma yolu, hareket (72 örnek, ayak kayması). `floating` ve `allowOverlap` yalnız gerçek gerekçeyle.
7. **Sadelik (Kaan, 2026-12-10, CONFIRMED: "çok karışık, basit olmalı, adım adım olmalı").** İlk görünüm az şey gösterir: model, tek bir "Başla" düğmesi. Parça kartında üstte yalnız Geri / "Parça n / N" / İleri, parçanın adı, tek sade cümle ve benzetme. Nasıl yapılır, nereden bulunur, neye bağlanır ve "bu parça olmazsa" kapalı çekmecelerdedir (açılanlar sonraki parçada açık kalır). Araç çubuğunda yalnız Ayır, hareket, Sıfırla ve "Diğer araçlar" (kaydırıcı, renk kodu, etiketler, sadece seçili, listedeki onay kutuları onun içinde). Telefonda parça listesi gizlenir; İleri yeter. Montaj sırasında yalnız seçili adımın bağlantı metni görünür. Bu ilke bütün müze sayfalarına uygulanır (adım U1).

### 0.2 Kabul ölçütleri (her 3B iş)

| Ölçüt | Hedef | Nasıl ölçülür |
|---|---|---|
| Fizik denetimi | 0 hata | `audit.json` (`node tools/q-check.mjs <id>`; skill'in `audit.js` dosyası aynen) |
| İçerik denetimi | 0 hata | `content.json` (skill'in `check.mjs` kuralları aynen) |
| Konsol hatası | 0 | aynı koşu |
| Yedi görüntü | denetlendi | monte, ayrılmış, renk kodu, seçili kart, malzeme listesi, montaj adımı, telefon; kartta boş bölüm yok, telefonda yatay taşma yok |
| Gerileme | yok | müze duman testi, a11y (axe 0 ciddi), ilgili e2e |

Rapor her işte: hata sayısı, toplam kütle (kg), denge payı (cm), hareket varsa en kötü an. Test çalıştırılamazsa bu açıkça yazılır; "fiziğe uygun" denmez.

### 0.3 Envanter (2026-12-10, taranan: `three` içe aktaran dosyalar, `*.html`, SVG üreten kod, plan maddeleri)

| Dosya | Ne gösteriyor | Şu anki yöntem | Yapılacak |
|---|---|---|---|
| `ibm-pc.html` · `src/main.js`, `src/pc-model.js`, `src/tour.js`, `src/crt.js` | IBM PC 5150, monitör, klavye; 13 duraklı tur, 8 sökülür parça | three.js, elle kurulmuş model; tur ve sökme | exploded-3d-q ile yeniden kur (X2); bağlantılar ve dosya adları korunur |
| `device.html` · `src/museum/player.js`, `src/museum/kit3d.js` | 49 cihazın ortak oynatıcısı | three.js; tur, sökme, ders kartı | exploded-3d-q motoru ve `parca.html` sayfası (X0); her cihaz ayrı içerikle (X3) |
| `src/museum/kits/pcdevice.js` + `pc3d.js` | 20 cihaz: alto, ibmpcat, mac128, amiga, atarist, pentium, athlon64, core, m1, pantherlake, copilotpc, tabletpc, linux, win1, win3, win95, winxp, macosx, win10, win11 | three.js kit | X3.1 |
| `src/museum/kits/console.js` | 12 cihaz: odyssey, atari2600, nes, gameboy, ps1, ps2, xbox, ps4, switch, ps5, switch2, steamdeck | three.js kit | X3.2 |
| `src/museum/kits/handdevice.js` + `handheld.js` | 11 cihaz: dynatac, simon, nokia9000, iphone, htcdream, iphone18, gridpad, newton, palm, ipad, ipadpro | three.js kit | X3.3 |
| `src/museum/kits/retro3d.js` + cihaz dosyaları | altair, apple2, pet, trs80, c64, spectrum (+ amiga, atarist, mac128 parçaları) | three.js kit | X3.4 |
| `src/museum/devices/pascaline.js` | Pascaline | oynatıcı, geometri `q/pascaline.js` parçalarından | revize edildi (E3, 4.26) |
| `pc-topla.html` · `src/apps/pctopla/src/scene/*` | PC toplama tezgâhı (kasa, anakart, kablolar) | three.js, rehberli montaj | exploded-3d-q sözleşmesi; Montaj sırası = rehber sırası (X4) |
| `src/apps/pctopla/src/explore/*` | Keşif: dönem modelleri, yakından parçalar | three.js | X4 |
| `lab.html` · `src/museum/lab.js` | Atölye (terminal, metin) | 3B yok | değişmez |
| `src/apps/pctopla/src/bios/view.ts`, `print/checklist.ts` | BIOS ekranı, yazdırma listesi | SVG/HTML, figür değil | değişmez (3B değil, anatomy figürü değil) |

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
3. **İskelet ibmpc'dir.** Ortak katman (`src/shared`: dil, menü, ilerleme, tema, 3D kiti) ibmpc'nin yaklaşımını izler. Uygulamalar müzenin renklerini, menüsünü, rozet sistemini ve 3B kurallarını (exploded-3d-q, bölüm 0) alır; kendi görünümlerini müzeninkine yaklaştırır (B5.6).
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
5. **3B standardı: exploded-3d-q.** Bölüm 0'daki kurallar ve kabul ölçütleri her 3B işe uygulanır.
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
| 4a | X0 | **exploded-3d-q motoru müzede, exploded-3d-q ile**: `src/museum/q/engine.js` (skill'in ENGINE bölümü, müze görünüşünde: kâğıt, Plex, cyan), `parca.html?d=<id>` sayfası (üstte sahne, altta Parça · Malzeme listesi · Montaj sırası), içerik dosyaları `src/museum/q/<id>.js` (`TITLE`, `PARTS` + `make`, `MOTIONS`). Cihaz oynatıcısında 'Parçalar ve yapım' bağlantısı. `window.__exploded` skill'in beklediği biçimde | Sayfa iki dilde açılır; konsol 0; axe 0 ciddi; 390 px yatay taşma yok | M | D1 |
| 4b | X1 | **Denetim aracı** `tools/q-check.mjs`: skill'in `audit.js` dosyası aynen + `check.mjs` içerik kuralları aynen + 7 görüntü, Vite derlemesi üstünde; `--all` bütün içerik dosyalarını koşar. CI'da | Pascaline'de 0 / 0 / 0; araç hatalı içerikte 1 döner (test) | S | X0 |
| 5 | E3 | Şablon cihaz Pascaline, **exploded-3d-q ile**: `src/museum/q/pascaline.js` tek kaynak (oynatıcı ve `parca.html` aynı parçaları kullanır), 8–12 parça (kasa, giriş, hesap, elde, gösterge), her parçada `make` (replika: kasa ve kadranlar kendin yap, dişliler 3B baskı ya da lazer kesim), dişli hareketi `MOTIONS`; tur ≥ 8 parça, 3 ders, parça sökülünce açıklanan arıza; seviye 'M · Mekanizma modeli' | 999 + 1 = 1000 elde zinciri 3B'de; dersler kendiliğinden; bölüm 0.2 ölçütleri (audit 0, içerik 0, konsol 0, 7 görüntü) | M | E2, X1 | **Bitti (4.26)**: cihaz `kind: "mekanik"`, `level: "mech"` olarak kayıtlı; geometri q parçalarının aynısı (üst plaka menteşeli). Fizik denetimi 0, q-check audit/içerik/konsol 0, çözücü 5/5 ders, tur 8 parça, axe 0, duman 347/347. Kilit tırnağı modelde yok: tur metnine "çizilmedi" diye yazıldı |
| 5a | X2 | IBM PC 5150, **exploded-3d-q ile**: `src/museum/q/ibmpc.js` (kasa, anakart, işlemci, bellek, ROM, kartlar, disket sürücüsü, PSU, hoparlör, monitör, klavye); `ibm-pc.html` adresi, tur ve sökme dersleri korunur; `parca.html?d=ibmpc` | Bölüm 0.2 ölçütleri; IBM PC dersleri ve duman adımları geçer | M | X1 |
| 5b | X3.1–X3.4 | **49 cihazın revizyonu, exploded-3d-q ile**, kit kit: X3.1 PC'ler ve işletim sistemi makineleri (20, `pcdevice`), X3.2 konsollar (12), X3.3 telefon ve tabletler (11), X3.4 ev bilgisayarları (altair, apple2, pet, trs80, c64, spectrum). Her cihazda içerik dosyası (`PARTS` + `make`), oynatıcı modeli o parçalardan kurulur, tur parçaları eşlenir. Her cihaz ayrı commit, her toplu iş bir sürüm | Her cihazda bölüm 0.2 ölçütleri; duman ve a11y geçer | L | X1 |
| 6 | P6 | PC Topla küçük işler: M.2'siz kartta M.2 yuvası yok, rehberde SATA adımı; iGPU boşlukları yalnız kaynakla; ortak kart fiş seçimi; `?fps` göstergesi (P5 için) | PC Topla testleri + e2e; 1.0.1 | S | yok |
| 7 | E4 | Kalan 9 başyapıt (her biri bir sürüm): Antikythera, Güneyi gösteren araba, Fark Makinesi, Diferansiyel Analizör, fuze saat, kademeli silindir (Leibniz → Curta), Jacquard, müzik kutusu, Kelvin gelgit | Her biri exploded-3d-q ile (dişli hareketleri `MOTIONS`, replika yapım verisi). GearsGears PLAN ölçütü (ör. MÖ 208 Ay tutulması doğru Saros hücresinde) + bölüm 0.2 ölçütleri | L | E3 |
| 8 | P1.1–P1.4 | PC Topla Katman B, birinci yarı: LGA1155, LGA1150, AM3/AM3+, FM1/FM2 (+ yonga setleri, IPC katsayıları kaynaklı ya da ASSUMED) | Her sürümde soket boşluğu 0, her kayıt kaynaklı, eski kayıtlar değişmez | L | P6 |
| 9 | E5 | Kalan 26 istasyon: hafif cihaz sayfası (exploded-3d-q ile model, en az 5 parça ve `make` + kısa tur + 1 ders). Gerekçe: oynatıcı tek kalır, her istasyon aynı yerden açılır | 39 istasyonun hepsi açılır, her birinde kaynak listesi; bölüm 0.2 ölçütleri | L | E4 |
| 10 | P1.5–P1.8 | Katman B ikinci yarı: LGA1156, LGA775 (DDR2/DDR3), AM2/AM2+, ekran kartları 2006–2015; 2006–2015 dönem kartı 'planlı'dan 'bu uygulamada'ya geçer | Aynı ölçüt; müzedeki core ve athlon64 cihazları doğru döneme bağlanır | L | P1.1–1.4 |
| 11 | E6 | Atölye 'Dişli tezgâhı' (GearsGears dişli editörü, `lab.html` içinde, müze kartı düzeninde; kurulan düzenek exploded-3d-q ile açılır: parça, malzeme listesi, montaj sırası) | 5 parçalı düzenek, oran ve yön doğru, kilitlenme uyarısı; bölüm 0.2 ölçütleri | M | E2 |
| 12 | E7 | Oynatıcıya kalan genel özellikler: klavyeyle döndürme (ok tuşları), PNG görüntü. Parçalara ayırma X0'a (exploded-3d-q) taşındı | Eski cihazlarda gerileme yok, konsol 0 hata, 3B denetim 0 | S | E4 |
| 13 | P2 | 1995–2005 ATX dönemi: Slot 1, Socket 7/A, SDRAM/DDR, AGP, IDE + jumper 3B (exploded-3d-q ile; Montaj sırası rehber adımlarıyla aynı); 'ATX dönemi' kurs bölümü (4–6 ders). Müzedeki pentium, win95, winxp, athlon64 cihazlarıyla tek anlatım | 1981–2026 her yılda 3B ya da müze bağlantısı, kopuk yıl yok; bölüm 0.2 ölçütleri | M | P1 |
| 13a | X4 | PC Topla, **exploded-3d-q ile**: tezgâh ve keşif modelleri için içerik (`make`: bugünkü PC parçaları çoğunlukla `buy`, kablo düzeni ve braketler `mod`); Montaj sırası sekmesi `assembly/guide.ts` adımlarıyla aynı sırada. Alt ağaçta en az değişiklik | PC Topla e2e 11/11, testler geçer; bölüm 0.2 ölçütleri | M | X1, P2 |
| 14 | B3.2 / B3.4 / B3.6 | Tek 3B kiti (`src/shared/kit3d`, exploded-3d-q motoruyla), Atölye PC toplama 2006 ve 2026'yı PC Topla verisiyle yapar, 'Bir PC toplayabilirim' rozeti (montaj + POST) | Görsel fark yok (ekran görüntüsü karşılaştırması); rozet ana sayfada | M | P2 |
| 15 | B2 | Terminal Kadıköy: `git subtree` (o günkü son sürüm), Vite 6→8, Vitest 3→5, `src/vendor/tk` kalkar, `terminal.html`, `public/tk-lab/`, PWA kapsamı yalnız `terminal.html`, cihaz terminallerinde 'Bu kabuğu derslerle öğren' | TK testlerinin hepsi + e2e yeni yerde; müze çözücüsü linux, macosx, win95, win11, steamdeck'te 0 hata | L | Terminal Kadıköy oturumunun durulması ya da Kaan'ın kararı (K5) |
| 16 | F1 | **Öğretici bütün.** Kavram yolları üç bölümü bağlar: 'Hesaplamanın tarihi' (Pascaline → Jacquard → Fark Makinesi → Altair → IBM PC), 'Komut satırı' (müze terminalleri → Terminal Kadıköy dersleri), 'PC toplama' (1981 Atölye → 1993 → ATX → 2006 → bugün). Her durakta 'neden sonra geldi' tek cümle + görsel. Uygulama rozetleri ana sayfada | Her yol durağı gerçek bir derse ya da cihaza gider (duman testi) | M | E5, P2, B2 |
| 17 | B5 | Kalite ve yayın: tek CI (tip, birim, eşlik, duman, a11y, 3B, e2e'ler, boyut bütçesi), `docs/LISANSLAR.md`, B1.6 kalan estetik görüntüler, son tarama 50 + 39 cihaz, 4× CPU yavaşlatma ile TBT ölçümü, kontrast ≥ 4,5:1 | CI yeşil; ölçümler PLAN'a yazılı | M | hepsi |
| 18 | E8 / B5.5 | Eski siteler: 'Müzeye taşındı' notu ya da birlikte yaşama | **Kaan karar verir** (K1); not eski depoya Kaan yazar | S | K1 |

**Sıranın gerekçesi:**
- **X önce (Kaan'ın 3B talimatı):** yeni cihazlar (Pascaline ve sonrası) baştan exploded-3d-q ile yapılır; standart önce oynatıcıya ve denetime girer ki her model aynı motoru kullansın. Eski 49 cihaz E3'ten hemen sonra kit kit revize edilir; E4, E5, P1–P2 ve sonraki her 3B iş aynı standarda tabidir.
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
8. **3D fizik kuralı.** Müzedeki her 3D model `exploded-3d-q` kurallarına (bölüm 0) uyar:
   - parçalar iç içe geçmez;
   - parça, sökme yolunda başka bir şeyin içinden geçmez;
   - havada kalan parça olmaz.
   Denetim `tools/museum-3d-audit.mjs` (eski, X3 bitince kalkar) ve `tools/q-check.mjs` (exploded-3d-q: fizik, içerik, 7 görüntü) ile yapılır ve CI'da koşar.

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
| B4.6 | 3D köprüsü (isteğe bağlı) | GearsGears'ın çözücüsü (`solve.ts`, DOM'suz) Three.js dişli ağıyla bir müze 'cihazı' olur: Pascaline 3D, exploded-3d-q ile (E3) | Pascaline 999+1 taşıması 3D'de doğru (GearsGears testi aynı sonucu verir); fizik denetimi 0 hata |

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
| 4.64.1 | Uygulandı | Ara ve Find düğmelerinde görünen etiket ile erişilebilir ad eşleştirildi. |
| 4.64.0 | Uygulandı | 62 örnek çifti, Türkçe ve İngilizce. Ara ile doğrudan örnek açma, çizimden modele hareket aktarımı ve ders konumunu koruma. tools/museum-uses.mjs ve tools/museum-examples.mjs. |
| 4.63.0 | Uygulandı | 39 mekanizma, 89 cihaz simülatörü ve bağımsız IBM PC 5150. tools/museum-examples.mjs, tools/museum-live.mjs ve DOS DIR kontrolü. |
| 4.62.1 | Uygulandı | Ktesibios ve Su Song saatlerinde görünür hız değeri ile ekran okuyucu etiketi aynı. İlk değer ve hız değişimi tools/museum-live.mjs ile denetlenir. |
| 4.62.0 | Uygulandı | 39 mekanik modelde doğrudan hareket, 90 elektronik cihazda serbest kullanım. tools/museum-live.mjs iki su aktarımını, saat ibresi ile şamandıra ilişkisini ve kızak sürüklemeyi dokunma olaylarıyla doğrular. |
| 4.61.0 | Uygulandı | 129 cihazda iki dilli ilk tanıtım. Şadufun beş parçası ve sabit ileri düğmesi için masaüstü ve telefon kontrolü. |
| 4.60.0 | Uygulandı | Parçalar ve montaj bilgisayarda ve telefonda tek ekrana sığar. Parçayı önizle, takılışını duraklatıp sürdür ve uzun anlatımları adım adım oku. |
| 4.59.3 | Uygulandı | Telefonda dişli takımından atölyeye dön. Donanım turunda bağlantıyı izlerken odak yeni parçanın adında kalır. |
| 4.59.2 | Uygulandı | IBM 5150 montajında mobil parça seçimini ve masaüstü adım listesini ayrı ayrı doğrula. Çark ve 5150 görsellerini canlı yayın doğrulamasına ekle. |
| 4.59.1 | Uygulandı | Küçük ekranlarda Windows kurulumu ve pencere başlığı ekrana sığar. Cihazın çalışma notları ve kaynakları sayfa düğmeleriyle okunur. |
| 4.59.0 | Uygulandı | Zaman çizgisinde 129 modelin görseli, tek cihaz ve yıl sırasıyla gezinme. Telefon dersinde sayfaları değiştirirken sahne ve ölçüm tuşları yerinde kalır. |
| 4.58.0 | Uygulandı | Telefonda parçayı tek başına incele, malzemeyi ve yapım adımlarını oku, Kendin kur ile parçayı sürükle ve kullanıma geç. Terminal ayarları değişince eski profil bağlantısı temizlenir. |
| 4.57.0 | Uygulandı | Terminal Kadıköy 1.39.0 ile karşılaştırıldı. Sisteme uygun terminal seçimi, doğrudan profil bağlantısı ve telefonda sayfalı dersler. |
| 4.56.1 | Uygulandı | Dokunarak ilerletilen 11 şema, paylaşılabilir kesitler ve canlı A4 kalıp doğrulaması. |
| 4.56.0 | Uygulandı | 129 cihaz, 132 montaj sayfası ve 755 parça grubu için iki dilde içerik denetimi, ayrı malzeme listesi ve on sayfa A4 kalıp. |
| 4.55.0 | Uygulandı | 2010–2026 sistemleri, Raspberry Pi bağlantı desteği ve kavram modeli sınırları. |
| 4.54.0 | Uygulandı | 2000–2008 için 16 sistemde uyumluluk ve bağlantı rehberi, parçaya göre sorun giderme. |
| 4.53.0 | Uygulandı | 1985–1998 sistemleri, kartuş ve kayıt yolları, üç PC kesiti. |
| 4.52.0 | Uygulandı | ZX81, BBC Micro, PC-9801, MSX, CPC 464 ve IBM 5150 kablo haritası. |
| 4.51.0 | Uygulandı | KIM-1, Apple I, Atari 400/800 ve VIC-20 için bayt aktarım dersleri. İlk PC ve konsollarda parça vurgusu. |
| 4.50.0 | Uygulandı | İlk elektronik bilgisayarların yanında ayrı 3 V LED deneyi, deney tahtası çizimi ve etkileşimli yarım toplayıcı. |
| 4.49.0 | Uygulandı | Jacquard’dan diferansiyel analizöre kart, sayı şeridi ve analog hesap modelleri. |
| 4.48.0 | Uygulandı | Elde, sarkaç, kademeli tambur ve müzik kutusunda hareketi parçadan parçaya izle. |
| 4.47.0 | Uygulandı | Su Song, değirmen, El-Cezeri ve saatlerde mil, krank ve dişli hareketini ayrı izle. |
| 4.46.0 | Uygulandı | Su saatinden yön arabasına dokuz makette parça malzemesi ve izlenecek hareket. Birleşmiş düzeneğin hareketi elle ilerletilebilir. |
| 4.45.0 | Uygulandı | Tekerlek, şaduf, palanga, bocurgat ve ilk dişliler için yapım tarifleri, ip yolu ve kesim kalıpları. |
| 4.44.7 | Uygulandı | Telefon dokunuşunda parça hareketi, sabit kamera ve çark ölçüleri için tarayıcı denetimi. |
| 4.44.6 | Uygulandı | Kaldıraç, eğik düzlem ve dönüş maketi için A4 kesim kalıpları ve ölçek işaretleri. |
| 4.44.5 | Uygulandı | Montaj ekseninde fare, parmak ve klavyeyle yerleştirme. Modelin dışına dokunarak kamerayı döndür. |
| 4.44.4 | Uygulandı | Çarkta kendi ölçülerinle pim ve kovan boşluklarını hesapla. |
| 4.44.3 | Uygulandı | Yay matkabında karton dönüş maketi, küt mil ve ip sarımını göster. |
| 4.44.2 | Uygulandı | Eğik düzlemde 120 mm ray, sıfır işareti ve 40 mm yolun ölçümü. |
| 4.44.1 | Uygulandı | Kaldıraçta dayanak, perçin boşluğu, kol uzunluğu ve elle hareket ölçümü. |
| 4.44.0 | Uygulandı | Parça kartı, malzeme listesi ve montaj için tek yapım kaydı ve alım ölçütleri. |
| 4.43.1 | Uygulandı | Montajda kovan adımını yenileme ve model alanı erişilebilirliği · tools/museum-assembly.mjs |
| 4.43.0 | Uygulandı | Montaj rehberi · tools/museum-assembly.mjs · Çömlekçi çarkı ve Raspberry Pi 4 · public/potters-wheel.svg |
| 4.42.0 | Uygulandı | Terminal Kadıköy düzeni, ayrı model alanı, canlı ölçümler, büyütme ve kronolojik geçiş. tools/museum-touch.mjs, tools/release-check.mjs ve tools/music-box-test.mjs. |
| 4.41.0 | Uygulandı | Kronolojik gezinme, dokuz uygulamalı rehber, dokunarak mesafe seçimi ve sökme turu. tools/museum-touch.mjs, tools/release-check.mjs, tools/terminal-check.mjs. |
| 4.40.3 | Uygulandı | B5 · 4.40.2 İngilizce parça denetimi 65 dakika sınırına takıldı. Altı grup iki dilde 246 denetimi kapsıyor. Fizik ve yedi görüntü kontrolü korunuyor. Kamera ve PNG için yerelde altı turda 12 örnek geçti. |
| 4.40.2 | Uygulandı | B2/B5 · 4.40.1 Windows karşılaştırması ve canlı dosya kontrolü geçti. Vite önizlemesinde çevrimdışı betik hatası yeniden üretildi. Düzeltmeyle 390 px çevrimdışı ders, v86, dört pencere ve komşu önbellek sınandı. |
| 4.40.1 | Uygulandı | B2/B5 · 4.40.0 Windows karşılaştırmasında sekiz saat ve tarih farkı çıktı. Yeni test gün ve saat değişimini kabul ediyor, örnek dosyada tarih ve sütun sapmasını reddediyor. Pages iş akışına SHA-256 ile canlı içerik denetimi eklendi. |
| 4.40.0 | Uygulandı | F1/E9/B5 · 311 iç adres, 123 görünümde 710 parça kaydı, eski kayıttan göç ve 4.39.1 geri dönüş provası geçti. [Kabul ve açık doğrulamalar](YAYIN-4.40.md). |
| 4.40.0-rc.1 | Uygulandı | B2 · a6f8863 ikinci ebeveyn. Yerel terminal kümesinde 877 test geçti. Ölçülen 360, 390, 430 ve 1280 piksel örneklerinde axe kritik veya ciddi ihlal bulmadı. Çevrimdışı ders ve v86 açılışı sınandı. Linux laboratuvarı diski geçicidir. |
| 4.39.1 | Uygulandı | X3 · 120 cihazın tümü parça görünümüne bağlı. 12 kasa, 123 tarayıcı kontrolü, TR/EN parça denetimi geçti. Pi dosyası yeniden yüklemede korundu, SD, güç, RAM kesintileri sınandı. 2026 telefonunun doğrulanmamış tanıtım iddiaları kaldırıldı. Söküm eğitim amaçlıdır. |
| 4.39.0 | Uygulandı | X3 · 16 kart kesiti, 32 cihazda TR/EN kontrolcü, ortam yokluğu ve kayıt testi. PS4, PS5, Switch ve LCD Deck kimlikleri korundu. Kasa ve yükleme süreleri temsili, ROM desteği ayrı işaretli. Tam CI taraması ikiye ayrıldı. |
| 4.38.1 | Uygulandı | X3 · Dokuz ek profil. 20 konsolda TR/EN giriş, güç ve kayıt deneyi geçti. PSP’de pil ve UMD kesişimi düzeltildi. Denetlenen kesitlerde hata yok. Kart konumları yaklaşık, teknik kaynaklar kontrol bekliyor. |
| 4.38.0 | Uygulandı | X3 · İki dilde 11 konsolda giriş, medya çıkarma, kayıt ve güç döngüsü sınandı. Yedi kesitin fizik denetiminde hata yok. Özgün mini oyunların kayıtları gerçek ROM dosyasına yazılmaz. |
| 4.37.1 | Uygulandı | X3 · 13 kartın kesiti oyuncudaki geometriden üretilir. Eski ssd kayıt anahtarı korunur. Lehimli bellek ve NPU kavramsal ayrılır. Kılavuz ölçüleriyle doğrulama açık. |
| 4.37.0 | Uygulandı | B3.6 · Yazılımsal 3B sınamada Mini-ITX 24+14, ATX 25+15 adım. İki EPS arıza ve onarım döngüsü geçti. Kasa sınıfı ve kart uzunluğu varsayımsal, performans model tahmini. Rozet M.2 rehberi için. |
| 4.36.0 | Uygulandı | P1 · On yılın tümünde seçim ve öğretici POST. Örnek veriler ASSUMED, bağımsız ürün doğrulaması ve IPC ölçümü yok. Fiyat ve performans hesabından ayrı. Müze T7200 dizüstüsü korunur. |
| 4.35.1 | Uygulandı | P2 · Üç kayıtlı ATX profili, beş tur dersi ve okuma bağlantıları. Uyumsuz seçim, POST, bellek onarımı ve ters söküm. Yonga setleri öğretici örnekler, üretici belgesi denetimi açık. |
| 4.35.0 | Uygulandı | P2/X4 · 18 keşif modelinin üçünde ortak kesit. Üç fizik taramasında hata ve uyarı sıfır. ATA şeridi, yuva aralıkları, fişler ve HDD temasları düzeltildi. Plak ve kafa birlikte kalkar. ATX kaynağına tekrar erişim 403. |
| 4.34.2 | Uygulandı | X2 · Eski seçim indisleri korunur. museum-builds TR 390 ve EN 1200 geçti. 1981 için 160 KB disket, 1993 için 340 MB IDE ve 16 MB SIMM seçeneği. Yanlış bus, ROM, disk ve ATX sonrası kurtarma sınandı. |
| 4.34.1 | Uygulandı | X2 · 286 DIP, 386DX SIMM30, Pentium SIMM72 ve ISA/PCI. Geometrik denetimde iki pilin boşluğu düzeltildi, beş kart geçti. 486 ve Pentium 90 karşılaştırması anakart değişimini varsayar. |
| 4.34.0 | Uygulandı | X2 · 8088, 8086, 80286. Öğretici DOS ve POST, temsili DIP/ISA kesitleri. Üç profilin Q geometrisinde çakışma yok. Birebir ölçü ve servis belgesi doğrulaması açık. |
| 4.33.2 | Uygulandı | X3 · Alto, Altair, Apple II, PET, TRS-80, C64 ve Spectrum. Oyuncunun gerçek kart geometrileri ve yonga bacakları denetlenir. Kasa ile harici çevre birimleri kart görünümünden ayrı. Kütle ve yerleşimler eğitim tahmini. |
| 4.33.1 | Uygulandı | X3 · PDP-8, 4004, Alto, Altair, Apple II, PET, TRS-80, C64 ve Spectrum. Bağlantılar mevcut 3B parçalara gider. Yeni başvuru kartları oynatıcı veya ilerleme kaydı açmaz. Alto kasası hâlâ temsili. |
| 4.33.0 | Uygulandı | X3 · PDP-8 için 4096 girişte TAD ve DCA, 4004 için 16 girişte LDM, XCH ve ADD. Yalnızca ders programları yürütülür. Kasa kopyası ve tam emülasyon yok. Kaynaklar dış doğrulama bekliyor. |
| 4.32.15 | Uygulandı | Elektronik geçiş 2. Dört ayrı işlem 16 girişle sınandı. Ekranlar ders gösterimidir. Tam donanım emülasyonu yok. Kaynakların dış doğrulaması açık. |
| 4.32.14 | Uygulandı | Elektronik geçiş 1. 16 giriş için işaret sayımı ve iki katına çıkarma. Masa maketleri. Kaynak bağlantıları eklendi, dış sayfalar doğrulanmadı. |
| 4.32.13 | Uygulandı | E6 · Düz dişli dizisi. GearsGears çözücüsü ile 64 giriş/çıkış çifti, beş çarkta 3:1 hız ve yön, çakışma, boşluk ve kayıt. Serbest eksen yerleşimi ve kayış kapsam dışı. |
| 4.32.12 | Uygulandı | E5 · 39/39 kimlik. İşlem biriminde 12 oluştuğunda A hâlâ 9. Yazma kartından sonra A = 12. Modellerin kapsamı her cihazın notunda ayrı belirtilir. |
| 4.32.11 | Uygulandı | E5 · 38/39. Atölyenin genevaFn hesabı doğrudan 3B pimi ve haçı sürer. 07→09→10→15 geçişleri, ters numaralı tambur ve 9,5 ara konumu sınandı. |
| 4.32.10 | Uygulandı | E5 · 36/39. 24→36 ve 24→48 çıkışları altı turda hizalanır. Orrery’de 12:1 oranı sabit tablaya göredir. Astronomik doğruluk iddiası yok. |
| 4.32.9 | Uygulandı | E5 · 34/39. Dolum aralığı ve bırakma, iki yön değişimi, 994 mm sarkaç için küçük açı hesabı. Kulelerin yalnızca ders kesitleri. |
| 4.32.8 | Uygulandı | E5 · 31/39. 14 mm strok, 20 turda 5 ve 40 turda sıfıra dönüş, altı sarım adımında yön değişimi. Temsili ölçüler. |
| 4.32.7 | Uygulandı | Dik millerde 32/16 ve 48/12 oranları. Her biri 1,49 kg. Su dolabı en az 5,88 cm, yel değirmeni 5,99 cm (t=0). |
| 4.32.6 | Uygulandı | Su saati 1,125 kg, en az 3,69 cm (t=0). 12 saatte 94,2 mm kremayer hareketi. |
| 4.32.5 | Uygulandı | Arşimet vidası 1,20 kg, en az 3,46 cm (t=0,056). İdeal su cebi gösterimi. Ortak değişiklikler ve ana sürümlerde tam CI sürer. |
| 4.32.4 | Uygulandı | İlk dişliler 0,902 kg, en az 4,95 cm (t=0,236). Su değirmeni 1,298 kg, en az 6 cm (t=0). Eksenler öğretim için paralel, çıkışlar +3 ve −5. |
| 4.32.3 | Uygulandı | Yay matkabı 0,81 kg, en az 4,27 cm. Modern palanga 1,146 kg, en az 3,46 cm (t=0,125). İdeal iş ve net dönüş sınandı. |
| 4.32.2 | Uygulandı | E7. Klavye hareketi isteğe bağlı. PNG yalnızca 3B sahneyi içerir. Hareket azaltıldığında kapak, parça ve kamera hedeflerine anında geçilir. |
| 4.32.1 | Uygulandı | Tekerlek 1,30 kg / 5 cm, çömlekçi çarkı 1,51 kg / 6 cm, bocurgat 1,25 kg / 4,87 cm (en düşük, t=0,208). Bocurgatın dönemi Antik Çağ olarak verilir, kesin yıl bilinmiyor. |
| 4.32.0 | Uygulandı | Üç beş parçalı deney. Kaldıraç ve şaduf 0,99 kg, en az 3,47 ve 3,46 cm. Kama 1,09 kg, en az 4 cm (t=0). Tarih öncesi sıralama değeri tarih olarak gösterilmez. |
| 4.31.5 | Uygulandı | Tek integratör, 41 poz. Euler adımı 0,002, hata 0,001 altında. 1,28 kg, en az 5,33 cm denge payı (t=0). |
| 4.31.4 | Uygulandı | Beş pimin düşey izdüşümü 361 saatte toplam göstergesiyle karşılaştırılır. 1,74 kg, en az 3,85 cm denge payı (t=0). Genlikler örnektir. |
| 4.31.3 | Uygulandı | Üç sütun, dokuz sayı çarkı. 21 satırda gösterge değerleri ve farklar sınanır. 1,89 kg, hareket sırasında en az 3,44 cm denge payı (t=0,028). |
| 4.31.2 | Uygulandı | Jacquard. Sekiz kart, her kartta dört delik. İki tekrar, 16 çözgü. Düz açılmış okuma düzeneği. 1,27 kg, en az 4,42 cm denge payı (t=0). |
| 4.31.1 | Uygulandı | Müzik kutusu. Yedi pim ve beş tarak dişi. Web Audio ile sentez. 1,07 kg, en az 5,29 cm denge payı (t=0,611). |
| 4.31.0 | Uygulandı | Dört kesit aynı basamak ve çarpma hesabını paylaşır. Odhner pimli çark, diğer üçü kademeli tambur. Tek hane, sabit örnek ayar, sayısal elde. Her biri 0,94 kg. En düşük denge payı Odhner için 4,11 cm, diğerlerinde 4,15 cm (t=0,264). Sayaç çarkından önce kol çıkarılır. |
| 4.30.3 | Uygulandı | Fuze ve yaylı saat. İdeal modelde son vuruşta yarım çekiş ve iki kat yarıçap. Paletlerin görevi adım hesabıyla temsil edildi. Q TR/EN 0 hata, 1,65 kg, dururken ve hareket sırasında en az 4,34 cm (t=0). |
| 4.30.2 | Uygulandı | Beş parçalı tek piston deneyi. 2 cm krank, 8 cm biyel, 4 cm strok. 73 açıdaki uç konumları ve 4 ders doğrulandı. Q TR/EN 0 hata, 1,46 kg, dengede 4,50 cm, hareket sırasında en az 4,43 cm (t=0,208). Hidrolik ve valfler kapsam dışı. |
| 4.30.1 | Uygulandı | Güneyi gösteren araba, 6 grup. İki yönde ±180°, %90 aktarımda 18° sapma. Kutunun içindeki dişliler temsilî hesapla çalışır. Q TR/EN 0 hata, 1,83 kg, dururken ve dönerken en az 9,98 cm (t=0). Söküm ve 4 ders geçti. |
| 4.30.0 | Uygulandı | E4 · Antikythera. 5 grup, 3 dişli oranı, 4/4 ders, 42 tarayıcı kontrolü. 19 yılda 254 yıldız ayı ve 235 kavuşum ayı, −40 ve +183 için Saros hücresi 184. Plaka, dizilim, kütle ve ölçüler eğitim maketi tahminleri. Saros ve Meton kadranları sayısal. Kaynaklar durak 13 ve Freeth 2014. |
| 4.29.0 | X2 uygulandı | [5150](IBM-5150.md), 21 grup, 32 ders yolu ve 13 tur bağlantısı iki dilde. Sekiz eksik parça, FreeDOS açılışı, DIR, diske yazma ve yeniden yüklemeden sonra TYPE geçti. Kılavuzla ölçü doğrulaması ve gerçek telefon denemesi açık. |
| 4.27.0 | Bitti | Kasa animasyonu duruma göre beklenir. Yükleme, kapak ve geometri hataları cihaz bazında raporlanır. Q ve Playwright araçları kök kilit dosyasında. Atölye'de disket/IDE POST düzeltildi. PC Topla tarayıcı paketi 11/11, 472 birim testi geçti (119 Fish testi atlandı). |
| 4.28.0 | Bitti | Bilgisayardan önce kanadında çağ ve kaynak süzgeçleri. 39 durak korunuyor. Pascaline kartı aynı kimlikle cihaz ve Q sayfasına açılıyor. Q sayma çarkı kartı modelin sınırını açıklıyor. Süzgeçler, derin bağlantı ve 390 px düzen TR/EN doğrulandı. Pascaline 5/5 ders ve iki dilde Q geçti. Genel 3B taraması 50 cihaz, 325 parça grubu, 0 bulgu. |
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
| X0 | Bitti (4.20) | `src/museum/q/engine.js` (skill'in ENGINE bölümü, müze görünüşünde, iki dilde), `parca.html`, `src/museum/q/page.js`; oynatıcıda 'Parçalar ve yapım' bağlantısı (içerik dosyası olan cihazlarda). axe: Parça, Malzeme listesi, Montaj sırası sekmeleri, TR/EN, 1280 ve 390 px: 0 ciddi, yatay taşma yok |
| U0 | Bitti (4.21) | `parca.html` sadeleşti (kural 0.1.7): Başla düğmesi, kartın üstünde Geri / n / N / İleri, dört kapalı çekmece, araç çubuğunda 4 düğme, telefonda liste yok. q-check TR ve EN: audit 0, içerik 0, konsol 0, taşma yok; axe 12 görünümde (TR/EN × 1280/390 × 3 sekme, çekmeceler ve Diğer araçlar açık) ciddi/kritik 0 |
| U1 | Bitti (4.22) | arayuz-tasarim-sorgu skill'iyle Kaan'a soruldu (CONFIRMED): cihaz sayfası **tek yol rehber**, parça sayfası masaüstünde **yan yana**, İleri **hep açık**. Cihaz oynatıcısında üst araç çubuğu tek "Araçlar ▾" menüsü; ders kartında adımın tek eylem düğmesi (Aç, Ekrana yaklaş, İçini aç, CPU penceresi; adımdan çıkarılır), sessiz yardım bağlantıları, altta ‹ Geri / İleri ›. Atlanan adım varsa ders bitmiş sayılmaz. Parça sayfası ≥1000 px'te model solda, açıklama sağda. Duman 341/341, axe 0 + klavye turu, çözücü c64/altair/apple2/alto uçtan uca 0 hata, 586 test |
| U2 | Bitti (4.25) | `ibm-pc.html` tek yol rehber: Aç / Ekrana yaklaş / İçini aç / Dersler "Araçlar ▾" menüsünün ilk satırında; ders kartında adımın tek düğmesi (komut adımında "Benim yerime yaz", parça adımında araç çubuğundaki karşılığı: Aç, Monitör, A:/B: tak-çıkar; etiketi canlı), "Nerede?" kalktı, altta ‹ Geri / İleri ›. Geri sonrası adım kendiliğinden ilerlemez (kullanıcı bir şey yapana dek). Atlanan adımlı ders bitmiş sayılmaz. axe 0, duman 341/341, telefon taşma yok |
| U3 | Bitti (4.23) | Kaan (CONFIRMED): varsayılan karanlık tema; açık tema menüde ("Açık tema", `localStorage` "muze-tema"). `src/shared/theme.css` iki palet, `theme.ts` (getTheme/setTheme/onTheme); sahne arka planı ve ızgara temadan. axe TR/EN × iki tema ciddi/kritik 0 |
| E3 | Bitti (4.26) | Pascaline müzede cihaz: `devices/pascaline.js` geometrisini `q/pascaline.js`ten alır (parça sayfasıyla tek kaynak). 999 + 1 = 1000 elde zinciri, 9'a tümleyen penceresi, 8 parçalık tur, 5 ders |
| U4 | Bitti (4.24) | Kaan: "klavye kablo ile bağlı değil, gerçekçi yap". `kit3d.port()` + `cable()`: kablo porttan çıkar, masaya iner, uçlar oynayınca yeniden döşenir. Bütün PC'ler (buildPC), konsollar (buildConsole; PS4/PS5 kablosuz), Amiga, Atari ST, Mac, Apple II, C64, TRS-80. Fizik denetimi + duman yeniden geçti |
| X1 | Bitti (4.20) | `tools/q-check.mjs`: skill'in `audit.js` aynen (esbuild ile paketlenip sayfaya konur), içerik kuralları `tools/q-rules.mjs` (check.mjs'ten aynen), 7 görüntü, telefonda taşma ölçümü; CI'da TR ve EN. `tests/museum/q.test.ts`: kurallar bozuk içerikte 3 hata bulur. Pascaline: audit 0, içerik 0, konsol 0, 9 parça, 218 mesh, kütle 1,91 kg (tahmini), denge payı 6,44 cm, elde zinciri hareketinde en kötü pay 6,44 cm |
| X | Planlandı (4.18); exploded-3d-q'ya geçti (4.19) | Kaan'ın talimatıyla 3B standardı exploded-3d oldu; X0–X4 plana girdi, E3/E4/E5/E6/E7/P2 ölçütleri güncellendi. E3 hazırlığı: `pascalAdd` kırık elde kolu parametresi (+2 test), oynatıcıda `mech` seviyesi ve `mechanical` cihazlarda güç düğmesi gizli |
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
- 1.6 · 2026-12-10 · Kaan güncellenmiş skill'i verdi: 3B standardı **exploded-3d-q** (bölüm 0: kurallar, kabul ölçütleri, envanter). X0–X4, E3, E4, E5, E6, P2, B3.x adımları exploded-3d-q ile yeniden yazıldı; skill repoda `.claude/skills/exploded-3d-q/`.
- 1.5 · 2026-12-10 · Kaan'ın talimatı: plandaki bütün 3B işler exploded-3d skill'iyle; X0–X4 eklendi (oynatıcı katmanı, denetim, IBM PC, 49 cihaz revizyonu, PC Topla keşif). E3 X1'e bağlandı; E7'nin ayırma kısmı X0'a taşındı.
- 1.0 · 2026-12-10 · Baştan sona tamamlama planı (1.2): GearsGears devir talimatı (E0–E9) ve PC Topla devam planı tek sıraya alındı; B4 yerine E aşamaları (GearsGears arayüzü taşınmaz, içerik ve motorlar müze iskeletine girer).
- 0.3 · 2026-12-10 · Kaan'ın yönü (1.1 Tek bütün) ve PC Topla devam planının eşlemesi eklendi; B3, B2'den önceye alındı (gerekçe bölüm 6); B5.6 görünüm birliği.
