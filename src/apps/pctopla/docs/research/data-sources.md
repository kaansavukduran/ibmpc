# Veri kaynakları ve lisans kontrolü (Faz 0)

Tarih: 2026-12-09 · Okuma yöntemi: `curl`, bu oturumun ağı (`pctopla` ortamı).

## Sonuç

| Kaynak | Okundu mu | Bulgu (sayfadan) | Karar |
|---|---|---|---|
| Wikidata | Evet · https://www.wikidata.org/wiki/Wikidata:Licensing | "All structured data (i.e. the main, Property, Lexeme, and EntitySchema namespaces) is released into the public domain under Creative Commons Zero." | **Birincil, toplu kullanım serbest.** Ama kapsam dar (aşağıda). |
| Wikipedia | Evet · https://en.wikipedia.org/wiki/Wikipedia:Reusing_Wikipedia_content | Metin CC BY-SA 4.0. "Each copy or modified version that you distribute must include a licensing notice stating that the work is released under CC BY-SA ..." | **Kullanılabilir, şartlı:** Wikipedia'dan türeyen veri dosyaları CC BY-SA 4.0 olur, kaynak makale adı ve bağlantısı yazılır. |
| TechPowerUp | Evet · https://www.techpowerup.com/robots.txt | "Use of any device, tool, or process designed to data mine or scrape the content using automated means is prohibited without prior written permission." Ayrılmış kullanımlar arasında "the development of any software". | **Kullanılmaz.** Veri kaynağı da kalibrasyon kaynağı da değil. |
| NVIDIA | Evet · https://www.nvidia.com/en-us/about-nvidia/terms-of-service/ | "(f) use any robot, spider, scraper, crawler, data mining tool ... or any similar or equivalent manual process, to access, acquire, copy or monitor any portion of the Site" yasak. | **Yalnız kaynak bağlantısı.** Değer kopyalanmaz; değer Wikidata/Wikipedia'dan gelir, NVIDIA sayfası doğrulama bağlantısı olarak verilir. |
| AMD | Hayır | Sayfa indirilemedi (boş yanıt). | UNKNOWN. Elle okunacak. |
| Intel | Hayır | Site otomatik isteğe 403 veriyor. Engel aşılmaya çalışılmadı. | UNKNOWN. Elle okunacak. |

## Wikidata kapsamı (ölçüldü)

SPARQL sorgusu: üretici AMD (Q128896) veya Intel (Q248), sınıfa göre sayım.

| Sınıf | Kayıt |
|---|---|
| CPU model | 147 |
| graphics card model | 32 |
| chipset | 31 |
| CPU socket | 27 |

Hedef: yaklaşık 950 CPU, 450 GPU (PLAN §4.1). Wikidata hedefin yaklaşık %15'ini taşır. Bu yüzden ana kaynak Wikipedia model tabloları olur.

## Karar (CONFIRMED, Kaan 2026-12-09)

1. Kod: MIT. `data/` klasörü: **CC BY-SA 4.0**. Her kayıt kaynak makaleyi ve bağlantıyı taşır.
2. Kaynak sırası: Wikidata (CC0) > Wikipedia tabloları (CC BY-SA) > üretici sayfası (yalnız doğrulama bağlantısı).
3. Benchmark kalibrasyonu: TechPowerUp dışındaki inceleme sitelerinin koşulları ayrıca okunur. Okunana kadar kalibrasyon verisi girilmez.
4. Durum etiketleri (gearsgears biçimi): `SOURCED` (kaynakta var), `CROSSCHECKED` (iki kaynak aynı), `DISPUTED` (kaynaklar farklı), `ASSUMED`.

## Wikipedia erişimi (gözlem)

- `action=parse` API'si ve özel istemci adı (User-Agent) ile yapılan istekler hız sınırına takıldı ("too many requests").
- REST adresi (`/api/rest_v1/page/html/<başlık>`) varsayılan istemciyle çalıştı. Yine de sık istek sınırlandı. Bu yüzden istekler 20 saniye arayla yapıldı.
- Kaydedilen sayfalar yalnız ayrıştırılır (`tools/wp_cpus.py`), çalıştırılmaz.

## Çıkarım yöntemi

1. Model tabloları: AMD için "List of AMD Ryzen processors", Intel için her mimari makalesi.
2. Aile bilgisi (soket, bellek, PCIe): mimari makalesindeki "Common features" cümlesi. Cümle `data/families/*.json` içinde alıntı olarak durur; test, alıntının soketi ve bellek hızını içerdiğini denetler.
3. Eksik değer tahmin edilmez: satır atlanır ve listelenir. Tarih yoksa aile yılı yazılır ve alan `ASSUMED` olur.
