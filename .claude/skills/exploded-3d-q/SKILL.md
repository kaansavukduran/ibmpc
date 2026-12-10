---
name: exploded-3d-q
description: exploded-3d'nin eğitim sürümü. Nesneyi döndürülebilir, parçalara ayrılan, fiziğe uygun 3B model olarak kurar; altında her parça için ne işe yaradığını, kendin yapılabilir mi, nasıl yapılır (malzeme, araç, adım), yapılamıyorsa piyasadaki adını ve nereden temin edileceğini, nasıl bağlandığını ve güvenliği anlatır. Malzeme listesi ve adım adım montaj sırası verir. "Kendin yap", "nasıl yapılır", "parçaları nereden bulurum", "malzeme listesi", "montaj sırası", "kendim üretmek/birleştirmek istiyorum", "eğitim amaçlı 3B", "exploded-3d-q" isteklerinde kullan. Sadece tanıtım ve görsel anlatım istenirse exploded-3d, düz izometrik SVG istenirse anatomy skill'ini kullan.
---

# exploded-3d-q

Bu skill, bir nesneyi gerçek bir 3B model olarak kurar ve onu **yapmayı** öğretir. Üstte model durur: kullanıcı onu döndürür, parçalara ayırır, parçayı seçer. Altta açıklama durur: seçilen parçanın ne işe yaradığı, kendin yapılıp yapılamayacağı, nasıl yapılacağı ya da nereden alınacağı ve neye nasıl bağlandığı.

Amaç eğitimdir: öğrenci parçaları tanır, yapar ya da doğru adla bulur, sonra birleştirip nesneyi kendisi üretir.

Bu skill `exploded-3d` skill'inin üstüne kuruludur. 3B motor, fizik denetimi ve görsel kurallar aynıdır. Ek olarak her parçada `make` alanı, altta açıklama paneli, "Malzeme listesi" ve "Montaj sırası" sekmeleri vardır. Örnek kaynak: `kaansavukduran/ibmpc` projesindeki IBM PC 5150 modeli (`src/pc-model.js`, `src/museum/kit3d.js`, `src/main.js`, `src/tour.js`).

Model fiziğe uymak zorundadır. Gerçekte olamayacak bir şey (iç içe geçen parça, havada duran kart, kayan ayak) yanlış öğretir. Her model `scripts/audit.js` denetiminden hatasız geçmeden bitmiş sayılmaz.

Hazır örnekler:

- `assets/starter.html`: masaüstü bilgisayar; 8 parça. Üç yolun hepsi var: kasa ve kapak kendin yap, SSD braketi uyarla, çipli parçalar hazır al. Yeni model için başlangıç.
- `examples/spider-robot.html`: altı bacaklı temizlik robotu; 17 parça, ters kinematikli bacaklar, üçlü yürüyüş. Kendin yap ağırlıklı örnek: servo tork hesabı, batarya ve güç dağıtımı, I2C adres ayarı, 3B baskı parçalar. Yapım verisi `MAKE` nesnesinde durur ve `PARTS` ile birleşir.

## Ne zaman hangi skill

- **exploded-3d-q (bu skill):** 3B model + her parçanın yapımı, temini, bağlantısı, malzeme listesi, montaj sırası. Amaç kendin üretmek.
- **exploded-3d:** sadece 3B model ve parça tanıtımı. Yapım bilgisi yok.
- **anatomy:** sabit açılı izometrik SVG çizim, makale ya da doküman figürü. Döndürme yok.
- İkisi birlikte istenirse: önce bu skill ile 3B modeli kur, sonra anatomy ile statik figür çiz.

## Temel fikir

Model, anlatımın kendisidir. Her öğrenilecek ad bir **parçadır**. Her parçanın bir rengi, bir yeri, bir ayrılma yönü, kısa bir öğretici metni ve bir **yapım yolu** vardır. Kullanıcı bir parçaya dokununca o parça öne çıkar, diğerleri solar, alttaki kart açılır.

Üç yapım yolu vardır. Her parça tam olarak birini alır:

- **Kendin yap (`diy`):** evde ya da atölye hizmetiyle (lazer kesim, 3B baskı, CNC) yapılır.
- **Hazırı uyarla (`mod`):** çekirdeği hazır alınır; tutucu, kol, braket ya da kod kendin yapılır.
- **Hazır al (`buy`):** evde yapmanın pratik yolu yoktur (çip, pil hücresi, lazer, şebeke gerilimi). Kart piyasadaki adı, alırken neye bakılacağını, arama terimlerini ve satıcı türlerini verir.

Ayrıntılı kurallar: `references/making.md`. `make` alanını yazmadan önce o dosyayı oku.

## İş akışı

1. **Parça listesini çıkar.** Nesneyi 5–15 adlandırılabilir parçaya böl. Bir öğrencinin adını öğrenmesi gereken her şey bir parçadır. Vida, kanatçık gibi süsler parçanın içinde kalır. 15'ten fazla parça varsa grupla (`group` alanı) ya da alt montajlara böl.
2. **Tanıtım içeriğini yaz.** Her parça için `plain` (tek sade cümle), `like` (gündelik benzetme), `without` (bu parça yoksa ne olur), `detail` (açılır ayrıntı). Sayı, tarih ve teknik iddiaları kaynaktan doğrula. Emin olmadığın bilgiyi yazma.
3. **Yapım içeriğini yaz.** `references/making.md` dosyasını oku. Her parça için yolu seç (`diy` / `mod` / `buy`). Kendin yap ve uyarla için malzeme, araç, en az 3 adım ve "doğru oldu mu" testi yaz. Hazır al ve uyarla için piyasadaki adı, alırken bakılacak özellikleri, arama terimlerini ve satıcı türlerini yaz. Her parçaya `joins` (nasıl bağlanır) yaz. Web araması varsa model kodlarını ve sayıları veri sayfasından doğrula. Mağaza adı, fiyat ve bağlantı uydurma.
4. **Şablonu kopyala.** `assets/starter.html` dosyasını başlangıç yap. Eklemli ya da hareketli bir nesne ise `examples/spider-robot.html` dosyasından başla. Sadece `CONTENT` bölümünü değiştir: `TITLE`, yardımcı yapıcılar ve `PARTS`. `ENGINE` bölümüne yalnızca yeni bir özellik gerekince dokun.
5. **Geometriyi kur.** Her `build()` parçayı **monte hâlindeki yerinde** döndürür. Birim cm, y yukarı, nesne y = 0 üstünde durur, izleyici +z tarafındadır. Gerçek ölçüleri kullan; oranlar yanlışsa model oyuncak gibi görünür. Her parçanın neye dayandığını baştan düşün: vida, dikme, yuva, braket. İçi boş parçayı (kapak, kasa) kabuk olarak kur, dolu kutu olarak değil.
6. **Ayrılma yönlerini ver.** Kurallar aşağıda.
7. **Renkleri ver.** Kurallar aşağıda.
8. **Montaj sırasını denetle.** Motor sırayı sökme sırasının tersi olarak çıkarır. Gerçek sıra farklıysa `order` alanı ver.
9. **Fiziği ve içeriği denetle.** `scripts/check.mjs` fizik denetimini ve içerik denetimini çalıştırır, ekran görüntüsü alır. Hata varsa düzelt ve yeniden çalıştır. Hata sıfır olana kadar teslim etme (Test bölümü).
10. **Teslim et.** Tek dosya HTML'i artifact olarak yayınla. Kullanıcının repo'su varsa (Vite + npm `three`) modeli o yapıya modül olarak ekle.

## Parça veri biçimi

```js
{ id: "cpu", name: "İşlemci", group: "Kartlar", color: "#e76f51",
  explode: [12, 6, 0],   // tam ayrılmada yer değiştirme (cm)
  stage: 2,              // ayrılma sırası: 0 önce gider
  mass: 0.05,            // kg; denge denetimi için
  plain: "...", like: "...", without: "...", detail: "...",
  make: { mode: "buy", difficulty: 2, time: "20 dk takma", why: "...",
    materials: [], tools: [], steps: [], check: "...",   // diy/mod için zorunlu
    joins: "...", connects: ["board"],
    source: { names: [], spec: "...", search: [], where: [], alt: "...", links: [] }, // buy/mod: names + where zorunlu
    safety: "..." },
  order: 3,              // isteğe bağlı: montaj sırası (yoksa motor hesaplar)
  build: () => Object3D }
// isteğe bağlı: floating: true, allowOverlap: { board: "vida deliği" }
// mesh düzeyinde: userData.foot = true (ayak/tekerlek), userData.noCollide = true (etiket, ışık)
```

Hareket için `MOTIONS` dizisi: `{ name: "Yürü", duration: 9, apply(t, ctx) }`. `t` 0–1 arasıdır. `apply` eklem açılarını ve gerekirse `ctx.base` konumunu ayarlar. `apply(0)` dinlenme pozudur. Araç çubuğunda düğme ve `M` tuşu kendiliğinden çıkar.

Motor her mesh'e `userData.part = id` yazar ve malzemeyi parça başına kopyalar. Böylece vurgu ve soldurma yalnızca o parçaya etki eder. Birden çok parçanın aynı malzeme nesnesini paylaşması bu yüzden sorun değildir.

## Fizik kuralları (özet)

Ayrıntı ve her hatanın düzeltmesi: `references/physics.md`. Bir hata çıkınca o dosyayı oku.

1. **İç içe geçme yok.** İki parça birbirine değebilir, girmez. Gerçek bir delik varsa `allowOverlap: { digerId: "neden" }` yaz.
2. **Yerçekimi.** Her parça, değdiği parçalar zinciriyle zemine ulaşır. Havada kalan parça yok.
3. **Zemin.** Hiçbir şey y = 0'ın altına inmez: dururken, ayrılırken, hareket ederken.
4. **Denge.** Ağırlık merkezi yere değen noktaların zarfı içinde kalır. Her parçaya `mass` (kg) yaz.
5. **Ayrılma yolu.** Parça gerçekte çıkabileceği yönden çıkar ve yolda hiçbir parçanın içinden geçmez.
6. **Hareket.** Eklemler iç içe gruptur, bağlantı boyu değişmez. Açılar ters kinematikle bulunur. Yerdeki ayak kaymaz. Yürürken her an AM destek alanının içindedir.

Bir kuralı denetimden geçirmek için modeli bozma. Örneğin havada kalan kartı `floating: true` ile susturma; gerçek mesafe parçasını ekle.

## Ayrılma (explode) kuralları

- **Yön, sökme yönüdür.** Parça gerçekte hangi yönde çıkıyorsa o yöne git: kapak yana, kart yuvasından dışarı, vida ekseni boyunca. Rastgele dağıtma.
- **Sıra, sökme sırasıdır.** Dıştaki parça `stage: 0`. İçe doğru sayı büyür. Motor bir aşama yarıya gelince sonrakini başlatır.
- **Çakışma olmasın.** Ne yolda ne son hâlde iki parça iç içe girmez. Denetim bunu 24 adımda ölçer.
- **Uzaklık ölçülü olsun.** Parçanın kendi boyunun 0,5–1,5 katı yeterlidir. Çok uzak giden parça ilişkisini kaybeder.
- **Taşıyıcı yerinde kalır.** Gövde, şasi ya da iskelet `explode: [0,0,0]` olur; diğerleri ondan uzaklaşır.
- Motor tam ayrılmış sınırları önceden hesaplar ve "Ayır" basınca kamerayı geri çeker. Parçalar kadrajdan taşıyorsa uzaklıkları azalt.

## Renk kodu kuralları

- İki görünüm var: **gerçek malzeme** (metal, plastik, PCB) ve **renk kodu** (her parça tek düz renk). `C` tuşu ya da "Renk kodu" düğmesi geçiş yapar.
- Aynı gruptaki parçalar aynı renk ailesinden, farklı gruplar farklı ton ailesinden olsun. Örnek: güç = kırmızılar, veri = maviler, hesap = turuncular.
- Komşu iki parça birbirine benzer renk almasın. Koyu arka planda çok koyu renk (lacivert, siyah) kullanma.
- Listedeki renk kutucuğu, etiket kenarı ve vurgu hep aynı `color` değerini kullanır. Renk tek başına anlam taşımaz: ad her zaman yanında yazılıdır.
- Konuya özel gelenek varsa ona uy (anatomi: atardamar kırmızı, toplardamar mavi, sinir sarı).

## Etkileşim sözleşmesi (şablonda hazır)

Yerleşim: üstte 3B sahne (masaüstünde ekranın %62'si, telefonda %52'si), altta öğrenme paneli. Panelde solda parça listesi (her satırda yol etiketi), sağda üç sekme vardır:

- **Parça:** seçili parçanın kartı. Bölümler: Ne işe yarar · Yapılabilir mi · Nasıl yapılır / Nasıl uyarlanır (malzeme, araç, adımlar, doğru oldu mu) · Nereden temin edilir (piyasadaki adı, alırken bak, kopyalanır arama terimleri, satıcı türleri, alternatif) · Nasıl bağlanır (komşu parçalar düğme olarak) · Güvenlik (kırmızı kutu) · Önceki / Sonraki parça.
- **Malzeme listesi:** bütün parçalar tek tabloda: yol, adet, piyasadaki adı ya da ana malzeme. Altında bütün iş için araç listesi. Satıra dokununca kart açılır.
- **Montaj sırası:** numaralı adımlar. Bir adım seçilince modelde sadece o adıma kadar takılan parçalar kalır; son takılan öne çıkar, kamera bütün modeli gösterir. Önceki / Sonraki adım düğmeleri.

Modelde bir parçaya tıklayınca kart alttan güncellenir. Kart ekran dışındaysa sahnede "Açıklamaya in" düğmesi çıkar. Klavyede `←` / `→` önceki ve sonraki parçayı seçer.

Diğer davranışlar exploded-3d ile aynıdır:

- Sürükle: döndür. Tekerlek / iki parmak: yakınlaştır. Kamera masanın altına inmez.
- 6 pikselden kısa sürükleme tıklamadır; uzun sürükleme döndürmedir. Bu ayrım yanlış seçimi önler.
- Üzerine gelince: ipucu + hafif parlama. Tıklayınca: seç, kamerayı parçaya kaydır, kartı aç, diğerlerini %28 soldur.
- "Sadece seçili": diğerlerini tamamen gizle. Listedeki onay kutusu: parçayı gizle ya da göster.
- Etiketler: ayrılma %35'i geçince ya da üzerine gelince görünür.
- Klavye: `E` ayır, `C` renk kodu, `L` etiket, `I` sadece seçili, `R` sıfırla, `Esc` seçimi kaldır. Liste düğmeleri Tab ile gezilir.
- `prefers-reduced-motion` açıksa geçişler anında olur.
- Telefon: alt panel düzeni, kısa araç çubuğu.

## Görsel kalite

- Işık: yarım küre ışığı + gölgeli bir ana ışık + `RoomEnvironment` yansıması. Zemine yalnızca gölge düşür.
- Kenarları hafif yuvarlat (`RoundedBoxGeometry`). Keskin kutu ucuz görünür.
- Metal: `metalness 0.6–0.9`, `roughness 0.3–0.45`. Plastik: `metalness 0`, `roughness 0.5–0.7`.
- Tekrarlanan küçük parçalar (pim, tuş, vida) için `InstancedMesh` kullan.
- Yazılı yüzeyler (çip etiketi, tuş harfi) için canvas dokusu kullan. Bkz. `references/advanced.md`.

## Gelişmiş özellikler

Yapım yolu, temin, güvenlik ve montaj sırası kuralları: `references/making.md`. Her `make` alanını yazmadan önce oku.

Şu durumlarda `references/advanced.md` dosyasını oku:

- Parçayı tek tek sökme ve masaya koyma (kaldır → taşı → indir animasyonu).
- Adım adım rehberli tur.
- Parça yokken sistemin davranışı (ibmpc: güç kaynağı sökülünce PC açılmaz).
- Kesit / X-ışını görünümü, hareketli mekanizma, alt montaj.

Fizik hatası çıkınca ya da eklemli/yürüyen bir model kurarken `references/physics.md` dosyasını oku.
- Mevcut bir Vite/npm projesine modül olarak ekleme.

## Test

Shell CDN'e erişemeyebilir. Bu yüzden betik yerel `three` kopyası kullanır.

```bash
mkdir -p /tmp/e3 && cd /tmp/e3 && npm i three three-mesh-bvh playwright-core
node <skill>/scripts/check.mjs /path/page.html /tmp/e3/shots
```

Betik önce fizik denetimini (`shots/audit.json`), sonra içerik denetimini (`shots/content.json`) çalıştırır. İçerik denetimi her parçada `make` alanını, yola göre zorunlu alanları, `connects` kimliklerini, bağlantıların https olmasını ve fiyat-tarih kuralını kontrol eder. Sonra yedi görüntü alır: monte, ayrılmış, renk kodu, seçili parça kartı, malzeme listesi, montaj adımı, telefon. Denetim hatası, içerik hatası ya da konsol hatası varsa çıkış kodu 1 olur. Hata listesini oku, `references/physics.md` tablosuna göre düzelt, yeniden çalıştır. Kullanıcıya sonucu kısaca bildir: hata sayısı, toplam kütle, denge payı (cm), hareket varsa en kötü denge anı.

Denetimden geçti demek için gerçek çıktıyı gör. Denetimi hiç çalıştıramadıysan (tarayıcı yok, paket kurulamadı) bunu açıkça söyle; "fiziğe uygun" deme.

Sonra her görüntüye bak ve şunları denetle:

1. Monte görünümde nesne kadrajın ortasında ve tamamı görünüyor.
2. Ayrılmış görünümde hiçbir parça kadraj dışında değil ve parçalar çakışmıyor.
3. Renk kodunda komşu parçalar ayırt edilebiliyor.
4. Seçimde diğer parçalar soluk, kart dolu.
5. Telefonda araç çubuğu modeli tamamen kapatmıyor ve sayfa yatayda taşmıyor.
6. Kartta her bölüm dolu; boş başlık yok.
7. Montaj adımında takılmamış parça görünmüyor.

## Sık hatalar

- Parçayı havada bırakıp sonra `floating: true` ile denetimi susturmak. Gerçek bağlantıyı modelle.
- Kapak ya da kasa gibi içi boş bir parçayı dolu kutu yapmak: içindeki her şey gömülü görünür.
- Hareket ederken gövdeyi sabit tutup ayakları geriye kaydırmak: yerdeki ayak kayar. Gövdeyi ilerlet.
- `material.transparent` değişince `needsUpdate = true` yapılmazsa soldurma görünmez. Motor bunu yapar; motoru değiştirirken koru.
- Parçayı monte yerinde değil orijinde kurup sonra taşımak: ayrılma yönleri karışır.
- Çok parçayı tek mesh'e birleştirmek: seçim ve renk kodu çalışmaz.
- Telif: gerçek marka logosunu ya da korumalı bir karakteri modelleme. Genel nesne ve tarihi cihaz serbesttir.
- Mağaza adı, fiyat ya da bağlantı uydurmak. Satıcı türü yaz; bağlantıyı sadece doğruladığın resmî sayfaya ver.
- Her parçayı "hazır al" yapmak. Önce "bunun bir kısmını kendin yapabilir misin?" diye sor; çoğu parça `mod` yoluna girer.
- Seçimi hesapsız yazmak. Motor torku, batarya akımı, güç kaynağı gücü gibi seçimlerde hesabı adım olarak göster.
- Tehlikeli işi adımlarla anlatmak: şebeke gerilimi, LiPo onarımı, lazer modülü sökme. Bunlarda hazır ve sertifikalı ürün öner, `safety` yaz.
