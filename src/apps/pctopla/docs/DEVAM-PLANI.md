# PC Topla — v1.x devam planı

Tarih: 2026-12-10 · Başlangıç noktası: PC Topla v1.0.0 (`main` = 23fbcbd) · Hazırlayan: Claude (PC Topla oturumu)

Bu belge tek başına okunur. PC Topla işini devralacak oturum (ibmpc projesinde veya başka yerde) başka bir bağlama gerek duymadan bu belgeyle başlar.

---

## 1. Amaç

PC Topla, bilgisayar toplamayı **3B ve görsel olarak öğreten** bir web uygulamasıdır. Kullanıcı parçaları yakından görür, sahnede toplar ve söker, BIOS'u kurar, benchmark çalıştırır. Kural motoru uyumsuzluğu açıklar ve ilgili parçayı 3B'de kırmızı gösterir.

v1.x'in amacı:

1. Zaman çizgisini 2006'ya kadar geri götürmek (Katman B: 2006–2015).
2. 1995–2005 ATX dönemini ders ve 3B görsellerle tamamlamak, böylece IBM PC projesindeki 1981–1994 dönemine kesintisiz bağlanmak.
3. v1.0'da açık kalan sınırları kapatmak (bölüm 6).

Sonuç: 1981'den 2026'ya kadar kesintisiz bir "PC nasıl toplanır" çizgisi. 1981–1994 IBM PC projesinde, 1995–2026 PC Topla'da.

---

## 2. Değişmez kurallar (Kaan'ın kararları, CONFIRMED)

1. **Sınav yok.** Oyuncu test edilmez; puan, quiz ve doğru/yanlış sorusu yok. Her şey gösterilir ve denenir. (Kaan: "sınav yapmak değil amaç".)
2. **Her şey görsel.** Yeni bir konu önce 3B veya animasyonla gösterilir; metin onu destekler.
3. **Gerçek oyun adları** yalnız kaynaklı ölçümle kullanılır. Kaynak yoksa oyun adı yok.
4. **Lisanslar:** `data/` CC BY-SA 4.0, kod MIT.
5. **Veri kaynağı kuralı:**
   - Wikipedia sayfaları kalıcı revizyon bağlantısıyla (`oldid`) kullanılır.
   - TechPowerUp verisi kullanılmaz.
   - NVIDIA yalnız bağlantı olarak verilir, veri kopyalanmaz.
   - Intel sitesi 403 verir. Bu engel aşılmaz (sahte tarayıcı kimliği yok).
   - AMD ve Intel kullanım koşulları okunmadan üretici verisi kopyalanmaz.
6. **Her değer etiketlidir:** SOURCED (kaynaklı), ASSUMED (varsayım, gerekçesiyle), UNKNOWN. Tahmin, kaynaklı gibi gösterilmez.
7. **Yayın:** her sürüm `main` dalına gider. GitHub Pages `main` dalından otomatik yayınlar. Sürüm numarası her adımda artar.
8. **Dil:** arayüz TR + EN. Kullanıcıya yazılan metin kısa ve sadedir (ASD-STE100 tarzı).
9. **Wikipedia'ya nazik erişim:** istekler arasında en az 15 sn bekle; 429 gelirse dur, sonra tekrar dene.

---

## 3. v1.0.0'da ne var (CONFIRMED)

| Alan | Durum |
|---|---|
| 3B parça tanıtımı | 18 parça (SSD, ekran kartı, işlemci + grafik birimi, bellek, anakart, PSU, hava/sıvı soğutucu, kasa fanı, HDD, SATA SSD, monitör, termal macun, ön panel, kasa, kablolar) + ATX dönemi anakartı + AT/ATX güç fişleri |
| Toplama | Rehberli 25 adım, serbest mod, yükseltme senaryoları, sökme; tıkla-yerleştir |
| Kurallar | 26 kural işlevi (PLAN §5'in 22 kuralı), hepsinin testi var, 3B'de kırmızı |
| BIOS | POST, debug LED, bip, Flashback, EZ / gelişmiş / eski metin teması, XMP/EXPO, TPM, Secure Boot, CSM, ReBAR, önyükleme sırası, canlı sıcaklık ve fan eğrisi, bellek eğitimi |
| Benchmark | Kuramsal model ("model tahmini" etiketli): işlemci, bellek, GPU veya iGPU, PCIe, güç, disk, denge. Oyun FPS yok. |
| Kurs | 10 bölüm, 55 ders; ▶ ile 3B'de oynar |
| Arıza laboratuvarı | 10 örnek |
| Dönemler | 1981'den bugüne kartlar; 1981–1994 IBM PC projesine bağlı; 1995–2005 ATX dönemi 3B |
| Veri | 451 masaüstü işlemci (AM4, AM5, LGA1151, LGA1200, LGA1700, LGA1851), 152 masaüstü ekran kartı (2016–2026), 62 yonga seti |
| Diğer | Kaydet ve paylaş bağlantısı, A4 kontrol listesi ve PDF, telefon düzeni, düşük detay modu |
| Denetim | `npm test` 152 test, `npm run e2e` 11 tarayıcı denetimi |

### 3.1 Depo ve araçlar

- Depo: `kaansavukduran/pctopla`. Yığın: Vite 8, TypeScript, Three.js 0.187, Vitest. Pages taban yolu `/pctopla/`.
- Komutlar:
  - `npm test`
  - `npx tsc --noEmit`
  - `npm run build`
  - `npm run e2e` (önce build; port 4321).
- Veri ayarı `data/families/*.json` dosyalarındadır. Her aile şunları verir: sayfa, başlık, soket, bellek, PCIe ve kaynak cümlesi (`quote`).
- Ayıklayıcılar `tools/` klasöründedir:
  - `wp_cpus.py`: düzenler `default`, `intel`, `classic`, `apu-rows`; ayrıca Intel iGPU eşlemesi.
  - `wp_gpus.py`: bellek sürümlerini ayırır.
  - `wp_chipsets.py`: şekiller `rows`, `columns`, `legacy`.
  - `sources_md.py`: `data/SOURCES.md` dosyasını üretir.
- Sayfa dosyaları: Wikipedia `index.php?title=T&oldid=REV&action=render` çıktısıdır, `<html about=".../revision/REV">` ile sarılır. Revizyon numarası `api.php?action=query&prop=revisions` ile alınır. `action=info` eski revizyon verebilir; kullanma.
- Testte `?test` adresi `window.__pick(id)` ve `window.__guide()` işlevlerini açar.

---

## 4. İş paketleri

Sıra önemlidir. Her paket kendi sürümünü yayınlar. Büyüklük: S küçük, M orta, L büyük (ASSUMED tahmin).

### P1 · Katman B verisi (2006–2015) — L

**Amaç:** 2006–2015 masaüstü işlemcileri, ekran kartları ve yonga setleri. Kullanıcı o yıllarda bir PC toplayabilsin. Uyumsuzlukları görsün: DDR2/DDR3, LGA775 → LGA1156 → LGA1155 → LGA1150, AM2 → AM3+, FM1/FM2.

**Sıra (her satır bir sürüm):**

| Sürüm | Soket / seri | Wikipedia sayfaları (başlangıç) |
|---|---|---|
| 1.1 | LGA1155 (Sandy Bridge, Ivy Bridge) + 6/7 serisi yonga setleri | Sandy Bridge, Ivy Bridge (microarchitecture), LGA 1155 |
| 1.2 | LGA1150 (Haswell, Broadwell) + 8/9 serisi | Haswell (microarchitecture), Broadwell (microarchitecture), LGA 1150 |
| 1.3 | AM3 / AM3+ (Phenom II, Athlon II, FX) + 700/800/900 serisi | List of AMD FX processors, List of AMD Phenom processors, Socket AM3+ |
| 1.4 | FM1 / FM2 / FM2+ (A serisi APU) | List of AMD accelerated processing units, Socket FM2+ |
| 1.5 | LGA1156 (Lynnfield, Clarkdale) + 5 serisi | Lynnfield, Clarkdale, LGA 1156 |
| 1.6 | LGA775 (Core 2, Pentium D/Dual-Core) + 3/4 serisi; DDR2/DDR3 | Conroe, Wolfdale, Kentsfield, Yorkfield, LGA 775 |
| 1.7 | AM2 / AM2+ (Athlon 64 X2, Phenom) | Socket AM2, Socket AM2+ |
| 1.8 | Ekran kartları 2006–2015: GeForce 8–900, Radeon HD 2000 – R9 300 | List of Nvidia GPUs, List of AMD GPUs (mevcut sayfalar) |

**Adımlar (her sürüm için):**

1. Sayfaları güncel revizyonla al (bölüm 3.1 yöntemi, 15 sn ara).
2. Tablo düzenine bak. Mevcut düzenlerden biri uyuyorsa yalnız aile ayarı ekle. Uymuyorsa yeni bir `layout` yaz.
3. Her aileye soket, bellek ve PCIe bilgisini içeren gerçek bir kaynak cümlesi (`quote`) koy. Katalog testi bunu ister.
4. Yonga seti ayarı ekle: `cpuSupport` anahtarı, ailenin `chipsetKey` değeriyle aynı olmalı.
5. Veriyi yeniden üret. Eski kayıtların değişmediğini karşılaştırarak doğrula.
6. Test ekle: bilinen bir modelin değerleri, bir uyumsuzluk örneği, bir BIOS güncellemesi örneği.
7. `npm test`, `tsc`, `build`, `e2e` çalıştır. Sonra yayınla.

**Kod değişiklikleri (ilk Katman B sürümünde):**

- Şema: `MemType` içinde DDR2 ve DDR3 var mı, kontrol et. 3B anakart DDR2–DDR5'i zaten çiziyor.
- PCIe 1.x / 2.x hat hızları `PCIE_LANE_GBS` içinde olmalı.
- Performans modeli (IPC zinciri, `src/engine/perf.ts`): Core 2, Nehalem, Sandy Bridge, Haswell, K10, Bulldozer ailesi için katsayı gerekir. Her katsayı kaynaklı olmalı; değilse ASSUMED etiketi alır.
- Windows 11 kuralı: bu yılların hepsi resmî listenin dışındadır. Uygun işletim sistemi seçeneklerini (Windows 7/10) ekle; kaynakla.
- Soğutucu: LGA775/115x itme pimli (push-pin) montaj; AM2/AM3 klipsli montaj. Bunlar 3B'de gösterilir.
- 24+4 pin güç: EPS 4 pin dönemi. Kablo modelinde zaten 4+4 var.
- BIOS: eski metin teması var; bu dönem için varsayılan tema olabilir.

**Kabul:**
- Seçilen dönemde soket boşluğu yok.
- Her kayıt kaynaklı.
- Eski kayıtlar değişmedi.
- Testler ve e2e geçer.
- Dönemler katmanındaki 2006–2015 kartı uygulamadaki gerçek veriye bağlanır.

**Engel:** Wikipedia 429. Çözüm: yavaş al, sayfaları kaydet, tekrar alma.

### P2 · 1995–2005 ATX dönemi içeriği — M

**Amaç:** IBM PC projesindeki 1981–1994 ile PC Topla'daki 2006 sonrası arasındaki boşluğu görsel olarak doldurmak.

**Şimdi var:** eski ATX anakart 3B modeli (ZIF soket, AGP, PCI, ISA, IDE, disket, ATX 20 pin, kuzey ve güney köprü) ve AT/ATX güç fişleri. 1995 dönem kartı bunlara bağlı.

**Yapılacaklar:**
1. 3B: Slot 1 kartuş işlemci, Socket 7 / Socket A, SDRAM/DDR modülü, AGP ekran kartı, IDE disk ve ribbon kablo takma animasyonu, jumper ile ana/yardımcı (master/slave) ayarı.
   - Kayıtlı sayfalar: Slot 1, Socket 7, AGP, ISA.
2. Kurs: "ATX dönemi" bölümü (4–6 ders). Örnek dersler:
   - AT'den ATX'e: yazılımla kapanma.
   - Kuzey/güney köprü neden kalktı.
   - IDE'den SATA'ya.
   - AGP'den PCIe'ye.
3. Dönemler katmanı: 1995, 1999, 2003 kartları ve her kartta 3B bağlantı.

**Kabul:** Dönemler katmanında 1981'den 2026'ya her kart bir 3B görsel veya IBM PC projesi bağlantısı açar. Kopuk yıl kalmaz.

### P3 · IBM PC projesiyle bağlantı — S–M (önce ibmpc deposu okunur)

**Amaç:** İki proje kullanıcıya tek bir yolculuk gibi görünsün.

Bu bölüm ASSUMED'dir: ibmpc deposunun bugünkü yapısını bu oturum okumadı. İşi alan oturum önce `kaansavukduran/ibmpc` deposunu okur, sonra karar verir.

1. Ortak zaman çizgisi: her iki uygulamada da aynı dönem listesi. PC Topla'da kaynak `src/eras/eras.ts`; `EraLink` içinde `where: "ibmpc" | "app"` ve `explore` alanları var.
2. Karşılıklı bağlantı:
   - ibmpc'den "1995 ve sonrası → PC Topla Dönemler".
   - PC Topla'dan "1981–1994 → IBM PC".
   - Bağlantılar her iki sitenin Pages adresine gider.
3. Görsel tutarlılık: renkler, etiket stili ve "parçalarına ayır / çalışırken göster" düğmeleri iki projede aynı adla ve aynı davranışla olsun.
4. İsteğe bağlı: ortak bir 3B parça kiti. Bu ancak iki projenin Three.js sürümü ve yapısı uyuyorsa yapılır; uymuyorsa yapılmaz.

**Kabul:** Bir kullanıcı 1981'den 2026'ya iki site arasında kaybolmadan gezer. Her geçişte geri dönme bağlantısı var.

### P4 · Kalibrasyon ve oyun FPS — ENGELLİ

**Amaç:** Benchmark'ın kuramsal puanlarını gerçek ölçümlerle karşılaştırmak; gerçek oyun adlarıyla FPS göstermek.

**Engel:** Lisansı uygun ölçüm kaynağı bulunmadı. TechPowerUp yasak.

**Kaynak kabul ölçütü:**
- Kullanım izni açık olmalı (CC lisans veya yazılı izin).
- Ölçüm koşulları yazılı olmalı: çözünürlük, ayar, sürücü, işlemci.
- Kalıcı bağlantı olmalı.

**Kaynak bulunursa:**
1. `data/bench/` klasörüne ölçüm noktaları ekle: işlemci, GPU, oyun, çözünürlük, ayar, FPS ve kaynak.
2. Model ile ölçüm arasındaki sapmayı hesapla.
3. Sapmayı ekranda göster. Hedef ortalama sapma ≤ %10 (PROPOSED).
4. `perf.ts` içindeki `GAMES` listesi bilerek boş. Yalnız kaynaklı ölçümle doldur.

**Kaynak yoksa:** hiçbir şey değişmez. "Model tahmini" etiketi kalır.

### P5 · Gerçek telefonda kare hızı — S, Kaan gerekir

**Amaç:** "Orta telefonda ≥ 30 FPS" ölçütünü doğrulamak. Şimdi bu değer UNKNOWN; yalnız yazılımla çizim ölçüldü.

1. Sayfaya `?fps` adresiyle açılan küçük bir FPS göstergesi ekle (ortalama ve en düşük, 10 sn).
2. Kaan uygulamayı kendi telefonunda açar: normal ve düşük detay modu.
3. Sonucu PLAN §16'ya yaz: telefon modeli, tarayıcı, iki değer.
4. 30'un altındaysa düşük detay modunu güçlendir: gölgeyi kapat, çözünürlük ölçeğini düşür, parça sayısını azalt.

### P6 · v1.0'da açık kalan küçük işler — S

| İş | Ayrıntı |
|---|---|
| Intel iGPU değerleri | 236 modelin 116'sında değer yok (9. ve 10. nesil, 13. ve 14. nesil, Arrow Lake). Wikipedia listesinde satırı yok. Başka bir Wikipedia sayfası (ör. ilgili mimari sayfası) değer veriyorsa ekle; yoksa değer gösterme. |
| M.2 yuvası 3B | 3B anakart her zaman bir M.2 yuvası çizer, M.2'siz eski kartlarda (H110 vb.) da. Sınıfta `m2 = 0` ise yuvayı çizme. Rehberli kurulumda M.2 adımı yerine SATA SSD adımı gelsin. |
| Ortak (partner) kartlar | Güç fişi ve kart uzunluğu ortak kartlarda değişir. Şimdi referans tasarım ve kural var (ASSUMED). Kullanıcı kart uzunluğunu zaten girebiliyor; fiş türü için de seçim ekle. |
| Sürüm etiketi | `v1.0.0` etiketi GitHub'a gönderilemedi (bağlantı kesildi). Kaan GitHub arayüzünden 23fbcbd üzerine ekleyebilir. |
| Örnek PDF | `public/pctopla-checklist-*.pdf` örnek PC ile üretildi. Katman B'den sonra yeniden üret. |
| Threadripper / HEDT | Kapsam dışı. Kaan isterse ayrı paket olur. |

### P7 · AMD ve Intel kullanım koşulları — Kaan gerekir

1. Kaan AMD ve Intel sitelerinin kullanım koşullarını okur.
2. Bu soruyu yanıtlar: "Ürün özellik tablosundaki değerler CC BY-SA bir veri setine kopyalanabilir mi?"
3. Evetse: üretici verisi, Wikipedia'da eksik olan alanlar için ek kaynak olur (ör. Intel iGPU saati).
4. Hayırsa: yalnız bağlantı verilir (NVIDIA gibi).

---

## 5. Sıra ve kabul özeti

| Sıra | Paket | Sürüm | Kabul | Bağımlılık |
|---|---|---|---|---|
| 1 | P6 küçük işler (M.2 3B, iGPU) | 1.0.x | Testler ve e2e geçer | yok |
| 2 | P1 Katman B | 1.1–1.8 | Dönemde soket boşluğu 0; her kayıt kaynaklı | Wikipedia erişimi |
| 3 | P2 ATX dönemi | 1.9 | 1981–2026 arasında kopuk yıl yok | P1 kısmen |
| 4 | P3 IBM PC bağlantısı | 1.10 | İki site arasında gidiş-dönüş bağlantısı | ibmpc deposu okunmalı |
| 5 | P5 telefon FPS | 1.10.x | Ölçüm PLAN'da | Kaan'ın telefonu |
| — | P4 kalibrasyon | — | Sapma ≤ %10 gösterilir | Kaynak bulunmalı |
| — | P7 kullanım koşulları | — | Karar yazılı | Kaan okumalı |

---

## 6. Kaan'dan beklenenler

1. P5: uygulamayı telefonda açmak ve FPS değerini yazmak.
2. P7: AMD ve Intel kullanım koşullarını okumak ve karar vermek.
3. P3: ibmpc ile PC Topla'nın nasıl birleşeceğini seçmek. Seçenekler:
   - iki ayrı site + karşılıklı bağlantı (önerilen, en az risk);
   - tek site.
4. İsteğe bağlı: `v1.0.0` etiketini GitHub'da eklemek.

---

## 7. İşi alacak oturum için kısa talimat (kopyala-yapıştır)

```
PC Topla (kaansavukduran/pctopla) v1.0.0'dan devam et. Önce docs/DEVAM-PLANI.md ve docs/PLAN.md §16'yı oku.
Kurallar: sınav yok, her şey 3B ve görsel; her değer SOURCED/ASSUMED/UNKNOWN etiketli; TechPowerUp yok;
Intel 403'ü aşma; Wikipedia'ya 15 sn arayla, oldid ile eriş; data/ CC BY-SA 4.0.
Her sürümde: npm test, npx tsc --noEmit, npm run build, npm run e2e; sonra sürümü artır ve main'e gönder.
Sıra: P6 → P1 (1.1 LGA1155'ten başla) → P2 → P3 (önce kaansavukduran/ibmpc deposunu oku).
Kaan'a kısa Türkçe ilerleme yaz; onay bekleme.
```
