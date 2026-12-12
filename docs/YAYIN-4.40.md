# 4.40 yayın defteri

12 Aralık 2026 · Başlangıç sürümü [4.26.0](https://github.com/kaansavukduran/ibmpc/tree/8a4ea2c). [Kabul ölçütleri](SURUM-ZINCIRI.md#6-artımlı-yayın-planı), [ara sürümlerin kanıtı](PLAN-BIRLESIK.md), [cihaz ve parça sicili](ENVANTER.md), [lisanslar](LISANSLAR.md).

**120 cihaz, 123 parça sayfası ve 710 parça kaydı** bulunuyor. Üç ek sayfa PC Topla'nın anakart, güç ve disk örneklerine ait. Aynı işlev farklı modellerde tekrar sayılabilir. Katalog dışında dokuz araştırma kartı var. Başka revizyonların ve ticari ürünlerin tümünü temsil etmiyoruz.

## Ziyaretçi yolları

- [Beş bölümlü yol](https://kaansavukduran.github.io/ibmpc/index.html#paths) Pascaline, Jacquard ve Fark Makinesi'nden Altair ve 5150'ye gider. Atölye'de 1993 sistemini dene, PC Topla'da Mini-ITX montajı yap ve Terminal Kadıköy'de dosya sistemini incele.
- [Dişli atölyesinde](https://kaansavukduran.github.io/ibmpc/lab.html#gears) diş sayılarını değiştir. Yön ve oranı incele, diziyi parça sayfasında aç.
- [Konsol yolu](https://kaansavukduran.github.io/ibmpc/index.html#paths) kartuş, optik disk, UMD, hibrit ve dijital örnekleri karşılaştırır. Kayıt ortamı ile oyun ortamını ayrı dene.
- [Tek kartlı bilgisayarda](https://kaansavukduran.github.io/ibmpc/device.html?d=rpi4) bir dosya oluştur. Gücü kapatıp microSD'yi kaldır, açılışı dene, kartı geri tak. Linux komutları sanal dosya sisteminde çalışır. [Terminal laboratuvarında](https://kaansavukduran.github.io/ibmpc/terminal.html) v86 üzerinde gerçek Linux seçeneği bulunur. Laboratuvar oturumunun dosyaları sayfa yenilenince silinir.

## Sürüm kabul kaydı

Aşağıdaki denetimler işlevsel kapsamı bildirir. Her satırın tam sürümü, Türkçe ve İngilizce özeti [değişiklik günlüğünde](../CHANGELOG.md) yer alır. Her sürüm için GitHub Pages dağıtımını ve test çalışmasını ayrıca kontrol et.

| Aşama | Uygulanan ve sınanan | Kalan sınır |
|---|---|---|
| 4.27 | Kapağın tam açılmasını bekleyen geometri denetimi, disket ve IDE POST ayrımı, varlık yolları | Geometri denetimi imalat toleransı ölçmez. |
| 4.28 | Pascaline ortak parça kimlikleri, elde, geri hareket, tümleyen, çağ filtresi, 39 durak | Müze örneğindeki her milin ölçüsü doğrulanmadı. |
| 4.29 | [IBM 5150](IBM-5150.md) ortak model, 32 ders adresi, FreeDOS, kalıcı disk, sekiz arıza | Bütün derslerin elle bitirilmesi ve servis kılavuzuyla ölçü karşılaştırması açık. |
| 4.30 | Ay ve tutulma çevrimleri, yön arabası, krank ve fuze için hareket örnekleri | Tarihsel rekonstrüksiyonların alternatifleri var. |
| 4.31 | Hesap makinesi ailesi, müzik kutusu, karttan dokuma, farklar, gelgit ve integral örnekleri | Gelgit ve diferansiyel çözüm örnekleri sınırlı sayısal modeller. |
| 4.32 | 39 mekanik durak, 2–5 dişli, yön, sıkışma ve kayıt, Hollerith'ten EDSAC'a giriş ve sonuç deneyleri | Erken elektronik örnekleri seçilen işlemlerle sınırlı. |
| 4.33 | PDP-8, 4004, ev bilgisayarı kartları ve dokuz donanım turunda 33 bağlantı. 6502 ve Z80 deneyleri | Araştırma kuyruğundaki cihazlar etkileşimli kapsamın dışında. |
| 4.34 | XT, Deskpro, AT, 386 ve Pentium kartları. 1981 ve 1993 sistemlerinde doğru POST, hatalı ROM, yükseltme ve geri yükleme | Boyutlar ve kart yerleşimi temsili. |
| 4.35 | Üç ATX profili, beş ders, IDE köprüsü ve SATA. PC Topla'nın üç ortak parça görünümü | 18 keşif modelinin 15'inde bağımsız montaj sayfası henüz yok. |
| 4.36 | On bir sokette 12 DDR2 ve DDR3 yapısı. Önceki üç profille beraber 15 yapı TR/EN hata, onarım ve devam testinde | Dönem örneklerinin fiyatı veya performansı ölçülmedi. |
| 4.37 | ATX ve Mini-ITX için montaj, EPS kesintisi, POST, rozet ve söküm. PC Topla'da 13 senaryo, 18 keşif modeli | Yazılım çizimiyle kare hızı donanım kıyası olarak kullanılamaz. |
| 4.38 | 20 konsolda açılış ve kayıt. İkinci dalganın dokuz ders dizisinde tüm adımlar tamamlandı. | ROM desteği yalnız ilgili kartlarda. Yeni oyunlar müze demolarıdır. |
| 4.39 | 32 cihazda kumanda, depolama, güç ve yeniden açma. 16 modern ders dizisi, 12 telefon, tablet ve SBC kasası. microSD, RAM, güç arızaları | Hareket algılama ve ekran farkları sadeleştirildi. 2026 telefon profili kavramsal. |
| 4.40.0-rc.1 | Terminal Kadıköy 1.39.0 geçmişi, ortak motorlar, Windows karşılaştırması için iş akışı, sanal disk, ders, ilerleme, çevrimdışı kapsam ve Linux açılışı | Gerçek Windows çalışması GitHub'ın Windows işine bağlı. Terminal dışındaki sayfalar çevrimdışı kapsamda değil. |
| 4.40.0 | Sekiz duraklı ortak yol, TR/EN parça kimlikleri, alt dizin, eski kayıt göçü, sürüm geri dönüşü | Fiziksel telefon, tarihsel kaynak karşılaştırması ve doğrudan uzak site gözlemi aşağıda izlenir. |
| 4.40.1 | 4.40.0’da Windows testinin bulduğu sekiz tarih ve saat farkı için karşılaştırma düzeltildi. Dağıtımdan sonra yedi HTML dosyasının ve giriş modüllerinin SHA-256 değerleri üretim derlemesiyle karşılaştırılır. | Bu kontrol sunulan dosyaları doğrular. Fiziksel telefon ve ekran testi ayrıca yapılır. |
| 4.40.2 | Vite önizlemesinde çevrimdışı ders, komşu önbellek ve v86. PC Topla BIOS açılışında yavaş çizim için 45 saniye bekleme. | Terminalin önceden indirilmiş dosyaları gerekir. İlk ziyaret internet gerektirir. |
| 4.40.3 | 123 parça sayfasının her biri TR ve EN için birer kez seçilir. Dil başına üç ayrı iş çalışır. | Kamera kontrolü, hatayı GitHub kaydına ekler. Yerel tarama fiziksel telefonun yerini tutmaz. |

### 4.40.0 denetiminin sonucu

[Dağıtım](https://github.com/kaansavukduran/ibmpc/actions/runs/48911484510) başarılı oldu. [Windows karşılaştırmasında](https://github.com/kaansavukduran/ibmpc/actions/runs/48911484550) PowerShell ile yeni oluşturulan öğelerin ve cmd ile listelenen üst dizinin tarihi test gününe göre değişti. Yeni kontrol sadece bu alanlardaki değişken saati ve tarihi ayıklar. Sütun hizası, dosya adları, boyutlar ve hazır dosyaların zaman damgaları karşılaştırılır.

Yerel Chromium koşusunda 119 cihazda 786 işlev kontrolü geçti. 119 cihazın geometri denetimi sorun bildirmedi. 5150 ayrı sınandı. 123 parça sayfasının Türkçe ve İngilizce koşuları toplam 246 sonuç verdi, hata bulunmadı. Erişilebilirlik örneklerinde ciddi veya kritik ihlal çıkmadı. Temiz 4.40.0 kurulumunda 1.151 birim testi geçti, 239 test ortam koşulları nedeniyle atlandı.

### 4.40.1 doğrulaması

Temiz kurulumda 1.152 birim testi geçti, 239 test atlandı. Tip kontrolü, 6502 için 48 ve Z80 için 38 kontrol, üretim derlemesi ve sicil doğrulaması geçti. 4.40.0 ile 4.40.1 üretim dosyaları yerelde birebir aynı çıktı. Alt dizinde 311 adres ve kayıtları koruyan 4.40.0 geri dönüş provası yeniden sınandı. Dağıtım adımı yerel sunucuda yedi sayfa ve yedi giriş betiğini doğruladı, bilerek yanlış verilen SHA-256 değerini reddetti. GitHub sonucunu aynı sürümün [Pages](https://github.com/kaansavukduran/ibmpc/actions/workflows/pages.yml) ve [Museum tests](https://github.com/kaansavukduran/ibmpc/actions/workflows/museum-test.yml) kayıtlarından izle.

### 4.40.2 doğrulaması

[4.40.1 dağıtımında](https://github.com/kaansavukduran/ibmpc/actions/runs/48916750997) yedi sayfa ve yedi modülün SHA-256 değerleri canlı sunucuyla eşleşti. [Windows işi](https://github.com/kaansavukduran/ibmpc/actions/runs/48916750966) de geçti. Vite önizlemesinde çevrimdışı ders açılırken modül istekleri başarısız oluyordu. Sunucu yanıtındaki `Vary: Origin` nedeniyle modül isteğinin başlıkları ve dersin önceden indirdiği dosyanın başlıkları farklıydı. Terminalin servis çalışanı aynı kökenin statik varlıklarını bu durumda ilk indirme adresiyle de arar. Başka uygulamaların önbelleğine dokunmaz.

Üretim derlemesinde `npx vite preview --port 4173 --strictPort` ve ayrı bir kabukta `node tools/terminal-check.mjs` ile kontrol et. Hata düzeltmeden önce yerelde 390 pikselde tekrarlandı. Düzeltmeyle ders çevrimdışı açıldı ve 1280 pikselde v86 Linux başladı. Canlı dosya denetimine `tk-sw.js` ile `tk-manifest.webmanifest` de eklendi.

4.40.2 temiz derlemesinde 1.152 test geçti, 239 test atlandı. 6502 ve Z80 kontrolleri, sicil, tip denetimi, 311 adres ve PC Topla’nın 13 senaryosu geçti. BIOS açılışı ve ayar kaydı bu 13 senaryoya dahil. Yazılım çizimiyle iki ayrıntı ayarında da 6 kare/sn ölçüldü. 4.40.0 ile üretilen dosyalar karşılaştırıldığında yalnız servis çalışanı değişti.

### 4.40.3 doğrulaması

[4.40.2 dağıtımında](https://github.com/kaansavukduran/ibmpc/actions/runs/48918486435) 16 dosya eşleşti. [İlk test çalışmasında](https://github.com/kaansavukduran/ibmpc/actions/runs/48918486429/attempts/1) Windows, erişilebilirlik, geometri, Türkçe parça sayfaları ve çevrimdışı ders geçti. İngilizce parça işi 65 dakika sınırında durdu. Kamera komutu ayrıntı vermeden hata bildirdi. Aynı kodla 390 piksel Türkçe ve 1200 piksel İngilizce örnekleri yerelde altı tur boyunca geçti. İlk kamera hatasının nedeni kesinleşmedi.

`node tools/museum-scope.mjs` ile üretilen tam listede her dil için üçer grup var. `tests/museum/scope.test.ts` bunların parça diziniyle birebir örtüştüğünü sınar. Görüntü ve fizik kontrolleri aynı kalır. Kamera testi artık hatanın ayrıntısını GitHub kaydına yazar. Esc sonrasındaki açı farkı için kayan nokta toleransı bir milyarda bir radyan, klavye adımı 10 derecedir.

4.40.3 temiz kurulumunda 1.154 test geçti ve 239 test atlandı. Tip, 6502, Z80, sicil, kamera ve PNG denetimleri geçti. Altı grubun her biri 41 parça sayfası aldı. 4.40.2 ve 4.40.3 üretim dosyaları birebir eşleşti.

## Yeniden üretme

1. Temiz kurulum için `npm ci`, ardından `npm run typecheck`, `npm test`, `npm run test:6502`, `npm run test:z80` ve `npm run build` çalıştır. Başvuru sistemi Ubuntu 24.04 ve Fish 3.7. Diğer sistemlerde atlanan eşlik testlerini ayrıca bildir.
2. Chromium kurulu ortamda `node tools/inventory.mjs --check` iki dilin kimliklerini, içerik kurallarını ve sicilin güncelliğini sınar. Katalog bilinçli olarak değiştiğinde dosyayı `node tools/inventory.mjs` ile üret. Geometri için `tools/museum-3d-audit.mjs` ve `tools/q-check.mjs --all` ayrı kontrollerdir. İkinci dilde `QLANG=en` ve ayrı bir `OUT` dizini kullan.
3. Üretim dosyalarını yerel bir sunucunun `/ibmpc/` altına koy. `BASE=http://127.0.0.1:4491/ibmpc` ile `node tools/release-check.mjs`, `node tools/terminal-check.mjs`, `node tools/museum-sbc.mjs` ve `node src/apps/pctopla/e2e/run.cjs` çalışır. Ana sayfadaki ilk betikler, istasyonlar ve kaynaklar dahil yerel ölçümde gzip ile 87.051 bayt tuttu. 110 KiB eşiği bu ölçüme göre seçilen gerileme uyarısıdır.
4. Alt dizin deneyi 311 iç adresin HTML yanıtını ve modül yolunu kontrol etti. Cihazın açılması ve fizik ayrı tarayıcı işlerinde sınanır. 360, 390, 430 ve 1280 piksel, iki dil ve iki tema örneklendi. Dört örneğin her birinde ilerleme korundu. 390 pikselde çevrimdışı ders yeniden açıldı. Başka bir uygulamanın önbelleği korundu. Müzeye dönünce servis çalışanı denetimi sona erdi.
5. Ayrıntılı otomasyon [Museum tests](https://github.com/kaansavukduran/ibmpc/actions/workflows/museum-test.yml) içinde. [GitHub Pages](https://github.com/kaansavukduran/ibmpc/actions/workflows/pages.yml) ayrı çalışır. Geçmişte başarısız veya iptal edilmiş test koşuları vardır. Dağıtım onayı tek başına test başarısı sayılmaz.

## Açık doğrulamalar ve geri dönüş

| Sorumlu | Yapılacak doğrulama | Kabul kanıtı |
|---|---|---|
| Müze içerik sorumlusu | Kayıt başına teknik kılavuz ve koleksiyon fotoğraflarıyla revizyon, boyut, hareket, kablo ve tarih karşılaştırması | Kaynak, sayfa, örnek revizyon ve ölçü farkları sicilde kayıtlı. Bekleyen etiketi kontrol sonrası kaldırılır. |
| Cihaz testi sorumlusu | Fiziksel iOS ve Android cihazlarda dokunma, ses, bellek ve kare hızı | Cihaz, tarayıcı, çözünürlük ve SHA ile sonuç. Yerel Chromium yazılım çizimindeki 6 ve 1 kare/sn yalnız test koşusu bilgisidir. |
| Yayın sorumlusu | Her sürümün Pages işinde canlı HTML ve betik denetimini izle. Fiziksel tarayıcıda 5150, parça ve terminal bağlantılarını aç | Dağıtılan SHA ile aynı içerik. Bu ortamda Pages alan adına doğrudan HTTP isteği ağ geçidinde 403 aldı. 4.40.1 ile GitHub dağıtım işi canlı dosyaları bağımsız olarak denetler. |
| PC Topla sorumlusu | Geri kalan 15 keşif modeli ve gerçek kıyas verisinin kullanım izni | Parça kimliği, fizik denetimi, ölçüm yöntemi ve lisans. Mevcut tahminler ölçüm gibi sunulmamalı. |

**Geri dönüş provası** aynı tarayıcı kökeninde yeni sürümden [4.39.1](https://github.com/kaansavukduran/ibmpc/tree/e063124) derlemesine ve tekrar yeni sürüme geçilerek yapıldı. Rozet, üç mekanik durak, Altair, IBM kursu, Atölye, PC Topla ve Terminal kayıtları korundu. Canlı sitede geri alma yapılmadı.

Gerekirse son başarılı dağıtımın SHA'sını doğrula. Temiz bir dalda sorunlu sürümü `git revert` ile geri alan yeni kayıt hazırla. Terminal birleşmesi için ana ebeveyn 1'dir. İlgili testleri çalıştırıp olağan main ve Pages sırasını izle. Terminal önbelleğinin değiştirilmesi gerekirse yalnız `ibmpc-terminal-` önekli sürümü yenile. Tarayıcıdaki ders ve disk anahtarlarını koru. Diğer depoların adreslerini değiştirme.
