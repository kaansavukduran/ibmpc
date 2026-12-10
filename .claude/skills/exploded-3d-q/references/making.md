# exploded-3d-q: yapım ve temin içeriği

Bu dosya `make` alanını nasıl dolduracağını anlatır. Amaç: öğrenci parçayı tanır, sonra onu yapar ya da doğru adla bulur, sonra birleştirir.

## İçindekiler

1. Üç yol: kendin yap, uyarla, hazır al
2. `make` alanları
3. Kaynak ve dürüstlük kuralları
4. Yazım kuralları
5. Güvenlik
6. Montaj sırası
7. Örnek: üç yolun birer örneği

## 1. Üç yol

Her parça için bir yol seç. Karar sırası:

1. **Kendin yap (`diy`).** Evde ya da bir atölye hizmetiyle (lazer kesim, 3B baskı, CNC) yapılabiliyorsa. Ölçüt: sıradan araçlarla, makul sürede, güvenli olarak yapılabilir mi?
2. **Hazırı uyarla (`mod`).** Çekirdeği hazır alınır ama tutucusu, kolu, braketi, kodu kendin yapılır. Çoğu robot ve elektronik parçası bu yoldadır.
3. **Hazır al (`buy`).** Evde yapmanın pratik yolu yoksa. Tipik nedenler: yarı iletken çip, pil hücresi, lazer ve optik, şebeke gerilimi (230 V), basınçlı ya da yakıtlı sistem, sertifika isteyen güvenlik parçası.

`buy` seçince `why` alanında nedeni tek cümleyle yaz. "Neden yapamam?" sorusu da öğreticidir.

Bir parça iki yolla da yapılabiliyorsa en öğretici ve en güvenli olanı seç. Diğerini `source.alt` alanına yaz.

## 2. `make` alanları

```js
make: {
  mode: "diy" | "mod" | "buy",   // zorunlu
  difficulty: 1-5,               // 1: tornavida yeter · 3: ölçü, kesim, lehim · 5: uzmanlık
  time: "2 saat",                // gerçekçi, aralık olabilir
  qty: "2",                      // birden çoksa
  why: "...",                    // neden bu yol; buy için zorunlu sayılır
  materials: ["..."],            // diy/mod: zorunlu; ölçü ve kalınlıkla
  tools: ["..."],                // diy/mod: zorunlu
  steps: ["..."],                // diy/mod: en az 3 adım; her adım tek iş, emir kipinde
  check: "...",                  // "doğru oldu mu" testi: gözle ya da ölçerek
  joins: "...",                  // zorunlu: neye, neyle bağlanır (vida, dikme, fiş, kablo)
  connects: ["id", ...],         // bağlandığı parçalar; kartta tıklanır düğme olur
  source: {                      // buy/mod: names ve where zorunlu; diy: malzeme için isteğe bağlı
    names: ["piyasadaki adı", "İngilizce adı", "Örnek: model kodu"],
    spec: "alırken neye bakılır: uyumluluk, ölçü, gerilim, tork",
    search: ["arama terimi"],    // kartta kopyalanır çip olur
    where: ["satıcı türü"],      // mağaza adı değil, satıcı türü
    alt: "alternatif yol",
    links: [{ t: "ad", url: "https://..." }],  // sadece doğrulanmış resmî sayfa
    priceDate: "2026-12"         // fiyat yazdıysan zorunlu
  },
  safety: "..."                  // risk varsa zorunlu say
}
```

`scripts/check.mjs` bu kuralları denetler. Zorunlu alan eksikse çıkış kodu 1 olur.

## 3. Kaynak ve dürüstlük kuralları

- **Mağaza adı, fiyat ve bağlantı uydurma.** `where` alanına satıcı türü yaz: "Elektronik komponent mağazaları", "RC model ve hobi mağazaları", "Hırdavat", "Lazer kesim atölyeleri", "Büyük çevrim içi pazar yerleri", "İkinci el parça satıcıları", "Eski cihazdan sökülen parça".
- **Model kodu yaz ama "Örnek:" de.** HC-SR04, PCA9685, MG996R gibi yaygın kodlar aramayı kolaylaştırır. Tek doğru seçenek gibi sunma.
- **Web araması varsa doğrula.** Model kodu, kanal sayısı, tork, gerilim gibi sayıları üreticinin veri sayfasından kontrol et. Doğrulayamadığın sayıyı "yaklaşık" diye sınırla ya da yazma.
- **Bağlantı sadece doğrulanmış resmî sayfaya.** Üretici veri sayfası, standart kuruluşu, resmî dokümantasyon. Arama sonucundan gelmeyen URL yazma.
- **Fiyat yazma.** Fiyat hızlı eskir. Kullanıcı isterse kaynak ve tarih ile (`priceDate`) yaz.
- **Uyumluluğu öğret.** `spec` alanı, yanlış parça almayı önleyen bilgidir: soket, bellek türü, gerilim, tork, ölçü, arayüz (I2C, UART).
- **Hesap göster.** Seçim bir hesaba dayanıyorsa (servo torku, batarya akımı, güç kaynağı gücü) hesabı adım olarak yaz. Örümcek örneğindeki tork adımına bak.
- **Sınırı söyle.** Model gerçek cihazdan zayıfsa (küçük fan gerçek süpürge kadar emmez) bunu `why` alanında yaz.

## 4. Yazım kuralları

- Bir cümle tek iş anlatır. Adımlar emir kipinde ve numaralıdır.
- Her ölçü birimle yazılır: "3 mm", "7,4 V", "10 kg·cm".
- Teknik terimi ilk kullanımda aç: "UBEC (servolar için ayrı gerilim düzenleyici)".
- Piyasadaki adı ve İngilizce adı birlikte ver; satıcılar çoğunlukla İngilizce adı kullanır.
- `check` alanı gözle ya da ölçüyle yapılabilen bir test olmalı: "Multimetre 5 V gösterir".

## 5. Güvenlik

Aşağıdaki konularda `safety` alanı zorunlu say ve kartta kırmızı kutuda göster:

- Şebeke gerilimi (230 V): kullanıcıya açtırma, kurdurma. Hazır ve sertifikalı ürün öner.
- Lityum batarya (LiPo, Li-ion): kısa devre, şarj, şişme, düşük gerilim.
- Lazer: sınıfı, göze bakma.
- Döner parça: fan, pervane, dişli.
- Isı: havya, sıcak tutkal, ısıtıcı.
- Kesim: gözlük, eldiven, çapak. Lazerde PVC kesme (zehirli gaz).
- Statik elektrik: çipli kartlar.

Silah, patlayıcı, basınçlı kap, yüksek gerilim üreteci ya da benzeri tehlikeli bir nesnenin yapım adımlarını verme. Bu durumda sadece parçaların adını ve işlevini anlat; `make.mode` alanını `buy` yap ve `why` alanında "Bu parçanın yapımı bu rehberin kapsamı dışında." yaz.

## 6. Montaj sırası

Motor montaj sırasını kendisi çıkarır: taşıyıcı (`explode: [0,0,0]`) önce, sonra büyük `stage` değerinden küçüğe. Bu, sökme sırasının tersidir.

Gerçek sıra farklıysa parçaya `order: 0, 1, 2 …` yaz. Örnek: kablolar kart takıldıktan sonra, kapak en son. "Montaj sırası" sekmesinde her adım o adıma kadar takılan parçaları gösterir; `joins` metni adımın altında görünür. Bu yüzden `joins` metnini montaj talimatı gibi yaz.

## 7. Örnek

```js
// hazır al
make: { mode: "buy", difficulty: 1, time: "5 dk takma",
  why: "Bellek çipleri yarı iletken fabrikasında üretilir.",
  joins: "Yuvaya dik bastırılır; mandal kendiliğinden kapanır.", connects: ["board"],
  source: { names: ["Masaüstü bellek modülü (DIMM)", "DDR4 RAM"], spec: "Tür anakartla aynı olmalı.",
    search: ["DDR4 DIMM 2x8 GB"], where: ["Bilgisayar parça mağazaları"] } }

// hazırı uyarla
make: { mode: "mod", difficulty: 1, time: "1 saat",
  why: "Sensör hazır alınır; tutucusunu kendin basarsın.",
  materials: ["Ultrasonik sensör", "3B baskı tutucu"], tools: ["3B yazıcı", "Tornavida"],
  steps: ["Sensörü ölç.", "Tutucuyu çiz ve bas.", "Sensörü tak ve şasiye vidala."],
  check: "Elini önüne tutunca okunan mesafe değişir.",
  joins: "Şasinin ön kulakçığına 2 vida.", source: { names: ["HC-SR04"], where: ["Elektronik komponent mağazaları"] } }

// kendin yap
make: { mode: "diy", difficulty: 2, time: "2 saat",
  materials: ["3 mm akrilik levha", "M3 vida"], tools: ["Lazer kesim hizmeti", "Matkap"],
  steps: ["Ölç.", "Kes.", "Del.", "Vidala."], check: "Kapak boşluksuz oturur.",
  joins: "Yan kenara 4 vida.", safety: "Lazerde PVC kesme." }
```
