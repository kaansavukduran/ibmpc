# exploded-3d: fizik kuralları ve denetim

Model bir oyuncak değil, gerçek bir nesnenin anlatımıdır. Gerçekte olamayacak bir şeyi göstermek yanlış öğretir. Bu dosya kuralları ve `scripts/audit.js` denetiminin her kuralı nasıl ölçtüğünü anlatır.

## İçindekiler

1. Katı cisim: iç içe geçme yok
2. Yerçekimi: her parça bir yere dayanır
3. Zemin
4. Denge: ağırlık merkezi ve destek alanı
5. Ayrılma yolu: parça gerçekten o yoldan çıkabilir mi
6. Hareket: eklem, bağlantı, ayak kayması
7. Kütle
8. Denetim seçenekleri ve hata türleri
9. Bilinen sınırlar

## 1. Katı cisim: iç içe geçme yok

- İki farklı parçanın katı hacmi kesişmez. Yüzeyler birbirine **değebilir**; içine **giremez**.
- Denetim: her parça çiftinde üçgenler kesişiyor mu diye bakar (`three-mesh-bvh`). Değme sayılsın diye ikinci parçayı her yönden `eps` (varsayılan 0,05 cm) küçültür.
- Bir parça diğerinin tamamen içindeyse üçgenler kesişmez. Denetim bunu ayrıca ışın sayımıyla bulur (`inside`).
- Gerçek bir delik ya da geçme varsa (vida deliği, kablo deliği, sıkı geçme) ve model deliği oymuyorsa, iki parçadan birine `allowOverlap: { digerId: "neden" }` yaz. Denetim bunu hata saymaz, `allowedOverlaps` listesinde gösterir. Nedeni olmayan izin yazma.
- İçi boş parçayı (kapak, kubbe, kasa) dolu kutu olarak yapma. İçindeki parçalar ona gömülü sayılır. Kapalı profil ile `LatheGeometry` ya da ayrı duvar kutuları kullan.
- Aynı parçanın kendi alt mesh'leri birbirine girebilir (kaynaklı, yapıştırılmış tek parça). Denetim bunları karşılaştırmaz.

## 2. Yerçekimi: her parça bir yere dayanır

- Her parça, değdiği parçalar zinciriyle zemine ulaşmalıdır. Havada duran kart, boşlukta duran sensör yanlıştır.
- Asılı parça da geçerlidir (batarya şasinin altına vidalı). Ama arada gerçekten bir temas olmalı: vida başlığı, dikme, braket, mesafe parçası.
- Denetim: `contact` (varsayılan 0,12 cm) içindeki her parça çiftini bağlı sayar. Zemine değen parçalardan başlayarak grafı gezer. Ulaşılamayan parça `floating` hatasıdır.
- Gerçekten serbest kalan şey (bilgi etiketi, ışık konisi) için parçaya `floating: true` ya da mesh'e `userData.noCollide = true` yaz.
- Sık düzeltme: mesafe parçası (standoff), yuvaya giren kenar konnektörü, braket, dikme ekle. Parçayı rastgele kaydırma; gerçek bağlantıyı modelle.

## 3. Zemin

- Zemin y = 0. Hiçbir parça zeminin altına inmez: ne dururken, ne ayrılırken, ne hareket ederken.
- Yerde duran parçanın alt yüzü y = 0'dadır (top ayak için merkez y = yarıçap).
- Yumuşak temas (fırça kılı, kumaş) ağırlık taşımıyorsa zeminden 0,15 cm yukarıda bırak ve metinde "değer ama ağırlık taşımaz" de.

## 4. Denge: ağırlık merkezi ve destek alanı

- Ağırlık merkezinin (AM) yere izdüşümü, yere değen noktaların dışbükey zarfının içinde olmalıdır. Dışındaysa nesne devrilir.
- Denetim: her parçanın kütlesini ve kutu merkezini kullanarak AM'yi bulur. Yere değen köşelerden zarfı çizer. `margin` = AM'nin zarf kenarına uzaklığı (cm). Negatif = devrilir (hata). 1 cm altı = zayıf denge (uyarı).
- Ağır parçayı (batarya, motor) aşağıya ve ortaya koy. Bu AM'yi indirir ve dengeyi artırır. Bunu öğretici metinde de söyle.

## 5. Ayrılma yolu

- Patlatılmış görünüm bir sökme sırasıdır. Her parça, gerçekte çıkabileceği yönde hareket eder ve yolda başka bir parçanın içinden geçmez.
- Önce önü kapatan parçalar gider (`stage` küçük). Kapak çıkmadan içteki kart çıkmaz. Lidar kapağın üstündeyse kapaktan önce gider.
- Kasa gibi bir taraftan açılan nesnelerde parçalar hep açık taraftan çıkar.
- Denetim: ayırmayı 24 adımda oynatır. Her adımda yeni bir kesişme ya da zemin altına inme olursa `explode-path` / `explode-floor` hatası verir ve ilk anı (`t`) bildirir.
- Ayrılmış son hâlde destek aranmaz; o bir şemadır.

## 6. Hareket

- Eklemli parçayı iç içe `Group` olarak kur: her eklem bir grup, dönme noktası grubun orijini. Böylece bağlantı boyları değişmez (katı bağlantı).
- Açıları elle tahmin etme. Ayağın ya da ucun hedef yerini seç, açıları ters kinematikle hesapla (`examples/spider-robot.html` içinde `solveLeg`).
- Eklem açısına gerçek sınır koy. Diz ters bükülmez.
- **Ayak kayması yok:** yerde duran ayak, yerde kaldığı sürece kıpırdamaz. Gövde ilerler, ayak yerinde kalır. Denetim `userData.foot = true` olan mesh'leri izler; yerdeyken iki örnek arasında `skate` (0,3 cm) üstü kayarsa `foot-skating` hatası verir. Tekerlek için de aynı kural geçerlidir: dönüş açısı × yarıçap = gidilen yol.
- Yürüme: her an en az üç ayak yerde olsun ve AM bu üçgenin içinde kalsın (altı bacakta üçlü yürüyüş).
- Hareketler sırasında da iç içe geçme ve denge denetlenir (72 örnek).
- Hızlar makul olsun: yürüyen küçük robot saniyede birkaç santimetre, insan kolu saniyede bir tur atmaz.

## 7. Kütle

- Her parçaya `mass` (kg) yaz. Bilinmiyorsa denetim hacimden tahmin eder ve raporda `massAssumed: true` der.
- Gerçek değer biliniyorsa kaynaktan al. Tahminse kod yorumunda "tahmini" yaz; öğretici metinde kesin sayı gibi sunma.
- Statik yük denetimi (elle): yerdeki ayak sayısı n, toplam ağırlık m·g. Bir eklemin taşıması gereken tork ≈ (m·g / n) × eklemden ayağa yatay uzaklık. Motorun tork değeri bundan büyük olmalı; yoksa robot çöker. Örnek: 1,6 kg, 3 ayak, 0,10 m → 1,6 × 9,81 / 3 × 0,10 ≈ 0,52 N·m.

## 8. Denetim seçenekleri ve hata türleri

`runAudit({ eps, contact, ground, skate, explodeSteps, motionSteps })`

| Hata | Anlamı | İlk düzeltme |
|---|---|---|
| `penetration` | İki parça iç içe | Boyut veya konumu düzelt; gerçek delikse `allowOverlap` |
| `inside` | Parça diğerinin katı içinde | İçi boş parçayı kabuk olarak kur |
| `floor` | Zeminin altına iniyor | Alt yüzü y = 0'a çek |
| `floating` | Zemine bağlı değil | Gerçek bağlantıyı ekle (vida, dikme, yuva) |
| `stability` | Devrilir | Ağır parçayı ortala ve indir, destek alanını genişlet |
| `explode-path` | Ayrılırken içinden geçiyor | Yönü sökme yönüne çevir, `stage` sırasını değiştir |
| `explode-floor` | Ayrılırken zeminin altına iniyor | Yönü yukarı ya da yana çevir |
| `motion-penetration` | Hareket sırasında çarpışma | Eklem sınırı, adım boyu, bacak açıları |
| `foot-skating` | Yerdeki ayak kayıyor | Gövdeyi ilerlet, ayak hedefini dünya koordinatında sabitle |

Rapor `stats` içinde toplam kütle, dururken AM ve denge payı, her hareket için en kötü denge anını verir. Bunları kullanıcıya özetle.

## 9. Bilinen sınırlar

- `InstancedMesh` (pim, tuş dizisi) denetlenmez; rapor uyarı verir. Önemli bir çarpışma olasılığı varsa o parçayı normal mesh ile kur.
- Kütle merkezi parça kutusunun ortasından hesaplanır; çok düzensiz parçada küçük hata olur.
- Esnek cisim (kablo, kumaş, yay) katı sayılır. Kabloyu temas noktaları arasında sarkık bir eğri olarak çiz ve gerekirse `noCollide` yap.
- Denetim dinamik değildir: sürtünme, hız, eylemsizlik hesaplanmaz. Yavaş, dengeli hareketler için yeterlidir.
