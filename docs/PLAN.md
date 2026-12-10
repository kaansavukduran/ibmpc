# PC Topla · Plan v0.2

Tarih: 2026-12-10 · Uygulama sürümü: 1.0.0 · Durum: v1.0 — Katman A tamam; Katman B, kalibrasyon ve oyun FPS v1.x (§16) · Önceki sürüm: v0.1 (SUPERSEDED)

## v0.2 kararları (Kaan, 2026-12-09, CONFIRMED)

1. Ad: **PC Topla**.
2. Kapsam: **2006–2026**. Katman A (2016–2026) önce, Katman B (2006–2015) sonra.
3. FPS tablosu: **gerçek oyun adları**. Her oyun için kaynaklı ölçüm gerekir (§8.2).

Ek karar (Kaan, 2026-12-09, CONFIRMED): **Sınav yok; her şey görsel öğretilir.** Oyuncu sınanmaz, soru ve puan yoktur. Parçalar 3B gösterilir: içi açılır, çalışırken izlenir. Kurs soruları ve arıza laboratuvarındaki tanı seçme kaldırıldı (v0.13.0). Bu karar §9'daki "hatırlama sorusu" ve "otomatik kontrol" maddelerinin yerine geçer.

Ek karar (Kaan, 2026-12-09, CONFIRMED): **Dönemler katmanı** eklenir. Zaman çizelgesi 1981'den başlar; 1981 IBM PC projesine bağlanır (§9.1). Katman A ve B kapsamı değişmez.

## v0.2 ilerleme

| Faz | Durum | Kanıt |
|---|---|---|
| 0 · veri kaynakları ve lisans | Kısmen CONFIRMED | `docs/research/data-sources.md`: Wikidata, Wikipedia, TechPowerUp, NVIDIA koşulları okundu. AMD ve Intel okunamadı (OPEN). Şema: `src/data/schema.ts`, `tests/schema.test.ts`. |
| 1 · iskelet | CONFIRMED | Vite + TS + Three.js, 25 test geçer, `tsc` temiz, build geçer. Playwright ekran görüntüsü: ATX, ITX, telefon (390 px); konsol hatası 0. |
| 3 · Katman A verisi, ilk dilim (CPU) | Kısmen CONFIRMED | 256 CPU: AM4 99, AM5 49, LGA1700 86, LGA1851 22. `data/cpu/*.json`, aile alıntıları `data/families/*.json`, kaynak listesi `data/SOURCES.md`. ASSUMED alanlar: çıkış tarihi 41 (Alder Lake tablosunda tarih yok), bellek hızı 27 (Raptor Lake Refresh), PCIe hattı 9 (Picasso). Eksik: Athlon masaüstü, Threadripper, Gorgon Point AM5. |
| 3 · Katman A verisi, ikinci dilim (GPU) · v0.3.0 | Kısmen CONFIRMED | 135 masaüstü ekran kartı: NVIDIA 67 (GeForce 10, GTX 16, RTX 20–50), AMD 60 (RX 400–9000, Vega, Radeon VII), Intel 8 (Arc A, Arc B). `data/gpu/*.json`, ayıklayıcı `tools/wp_gpus.py`, seri ayarları `data/families/*-gpu.json`. ASSUMED alanlar: PCIe nesli ve hat sayısı 14 (GTX 16 ve RTX 20 tablolarında veri yolu sütunu yok), çıkış tarihi 1. Kart uzunluğu, yuva genişliği, güç fişi ve çıkışlar kaynak tablolarda yok: kullanıcı uzunluğu girer. Atlananlar: farklı mimarideki OEM yeniden adlandırmaları (R5/R7 430–450, RX 455, Radeon 520/530), aynı bellek boyutlu sonraki çip varyantları (en eski satır tutulur). Bellek boyutu iki değerli satırlarda yalnız ilk değer alınır (ör. RX 9060 XT 16 GB yok). |
| 3 · Katman A verisi, üçüncü dilim (yonga seti) · v0.4.0 | Kısmen CONFIRMED | 34 yonga seti: AM4 10, AM5 10, LGA1700 9, LGA1851 5. `data/chipset/chipsets.json`, ayıklayıcı `tools/wp_chipsets.py`, ayar `data/families/chipsets.json`. Tablo dipnotları okunur: "BIOS update" geçen destek hücresi `bios` olur (AM4 300 serisi + Zen 2/3, 400/500 serisi + Zen 3, AM5 600 serisi + Zen 5, Intel 600 serisi + Raptor Lake). ASSUMED: AM4 ekran kartı yuvası nesli 10 kayıt (tabloda yok: X570/B550 4.0, diğerleri 3.0). Atlanan: Pro 500 (çıkmadı). |
| 4 · Uyumluluk motoru | Başladı | `src/engine/compat.ts`: 9 kural (soket, RAM türü, CPU bellek türü, RAM hızı türe göre, çift kanal, form faktör, görüntü çıkışı, GPU boyu, PCIe nesli). v0.3.0: GPU boyu kuralı kullanıcı uzunluğunu kullanır; uzunluk yoksa BİLGİ, sınıra 10 mm yakınsa UYARI. Arayüzde ekran kartı seçimi, kart uzunluğu ve kasa sınırı girişi. v0.4.0: 3 yeni kural (yonga seti soketi, yonga seti CPU desteği ve BIOS güncellemesi = §5 kural 2 ve 3, K işlemci + kilitli yonga seti); RAM hızı kuralı, bellek hız aşırtmasına izin vermeyen yonga setinde UYARI verir. Toplam 12 kural. `tests/compat.test.ts`. Arayüzde canlı panel. |
| 5 · Rehberli toplama, ilk dilim · v0.6.0 | Kısmen CONFIRMED | `src/assembly/guide.ts`: §6.3 adım 1, 3–7, 11, 12 ve 15 (anakart masada). Kullanıcı 3B sahnede doğru yere tıklar (telefonda dokunur); hedef yeşil yanıp söner; yanlış tıklamada koç nedenini söyler (ör. A1 yerine A2+B2, ikinci x16 yuvası). Takılan parçalar 3B çizilir: işlemci, bellek, M.2 SSD, macun, 6 soğutucu sınıfı, ekran kartı (kullanıcının girdiği uzunlukla), EPS/24 pin/ön panel fişleri. Rehber dışında tıklanan parçanın adı ve görevi gösterilir. Anakart yerleşimine CPU_FAN başlığı eklendi. `tests/guide.test.ts` 6 test. v0.7.0: sökme modu (§6.4): önce elektrik kesilir (şalter, fiş, güç düğmesine 5 sn basma), sonra 10 adım ters sırada; soğutucu işlemciden önce, ısıtma notu, eski macun temizliği, Intel soket kapağı. `tests/guide.test.ts` 8 test. Eksik: kasa adımları (8–10, 13–14, 16–20), sürükle-bırak, mandal animasyonu. |
| 7 · BIOS, ilk dilim · v0.8.0 | Kısmen CONFIRMED | `src/bios/model.ts`, `src/bios/view.ts`. Akış: "Bilgisayarı aç" → POST (hata ayıklama LED'leri CPU, DRAM, VGA, BOOT sırayla yanar) → Del/F2 ile kurulum → F10 onay penceresi (değişiklik listesi) → yeniden açılış sonucu. Hata: uyumluluk motorundaki hata LED'e eşlenir (soket, CPU desteği, EPS → CPU; RAM türü → DRAM; görüntü çıkışı yok → VGA). BIOS güncellemesi gereken yonga setinde POST CPU LED'inde durur; "BIOS Flashback" düğmesi güncelleme sonrası açılışı açar. Bip metinleri genel (üreticiye göre değişir). Kurulum: 5 sekme (hız aşırtma, gelişmiş, güvenlik, önyükleme, izleme), 13 ayar; her ayarın yardım metni; kilitli ayarın nedeni (ör. H610'da XMP kilitli, K olmayan Intel'de güç limiti). Klavye (oklar, Enter, +/−, F5, F10, Esc) ve fare/dokunma. Etkiler (§7.3): XMP/EXPO → bellek hızı (kapalıyken JEDEC = min(kit, CPU resmî hızı)); CSM, TPM, Secure Boot → Windows 11 hazır mı; ReBAR + Above 4G; önyükleme sırası (USB/PXE → "önyüklenebilir aygıt yok"); SATA RAID notu. Modül başına 16 GB ASSUMED. `tests/bios.test.ts` 7 test. Playwright: açılış, EXPO, F10, PXE hatası, A620 + Ryzen 9000 → CPU LED → Flashback → açılış; 390 px telefonda tam ekran; konsol hatası 0. Eksik: EZ modu, 3B monitöre basma, canlı izleme değerleri ve fan eğrisi (termal model gerekir), üç dönem teması, kalıcılık (`localStorage`), kararsız XMP çökme simülasyonu. |
| 8 · Performans modeli, ilk dilim · v0.9.0 | Kısmen CONFIRMED | `src/engine/perf.ts`, `src/bench/view.ts`. Kendi ölçek (PCT puanı); her sonuç "model tahmini" etiketli. Kalibre EDİLMEDİ: hata payı bilinmiyor ve ekranda yazılı (§8.1 kural 4 karşılanmadı). İşlemci: tek çekirdek = IPC × en yüksek saat × 100; çok çekirdek = P çekirdekleri (SMT) + E çekirdekleri / Zen 4c, BIOS güç modu (tasarruf, en yüksek) dahil. IPC zinciri üretici açıklamalarından (Wikipedia sürüm bağlantılı): Zen+ ×1,03, Zen 2 ×1,15, Zen 3 ×1,19, Zen 4 ×1,13, Cypress Cove ×1,19 (Skylake tabanlı çekirdeğe göre, "kadar"; v0.11.1), Golden Cove ×1,19 (Cypress Cove'a göre), Lion Cove ×1,09, Gracemont = Skylake, Skymont ×1,32. ASSUMED: Zen 5 = Zen 4 (okunan sayfada oran yok), Skylake = Zen (iki üreticiyi bağlayan halka), Raptor Cove = Golden Cove, SMT +%25, tüm çekirdek saati %90, E saati %80, güç modu ±. Ekran kartı: kuramsal FP32 TFLOPS, bellek bant genişliği, VRAM, PCIe bağlantısı (Wikipedia "PCI Express" hat başına GB/s tablosu). Bellek: MT/s × 8 bayt × kanal; XMP/EXPO kapalıyken JEDEC hızı (BIOS'tan gelir). Ekran: ölçüt başına ayrı ölçek (çift eksen yok), A kurulumu ile karşılaştırma ve yüzde fark, katsayı tablosu ve kaynakları; renkler doğrulandı (#338ced, #e76624, koyu yüzey). Oyun FPS: liste BOŞ, çünkü kaynaklı ölçüm noktası yok (karar gereği uydurma FPS yok). `tests/perf.test.ts` 7 test. Playwright: değerler, A karşılaştırması, BIOS'ta EXPO açılınca bellek 83,2 → 96 GB/s; 390 px telefon; konsol hatası 0. Eksik: kalibrasyon seti ve sapma, oyun FPS (lisansı uygun ölçüm kaynağı gerekir), darboğaz, güç/ısı/gürültü, depolama testi, monitörde görsel test sahnesi. |
| 9 · Arıza laboratuvarı · v0.10.0 | Kısmen CONFIRMED | `src/lab/faults.ts`, `src/lab/view.ts`. PC gizli bir arızayla gelir. Belirtiler: bekleme ışığı, fanlar, hata ayıklama LED'i, ekran, ek not. 11 kontrol; yalnız doğru kontrol bulguyu gösterir, diğerleri "normal" der. Tanı listeden seçilir; yanlış tanı kapanır ve yeni kontrol istenir. Çözünce onarım, neden ve kontrol/yanlış sayısı gösterilir. 10 arıza: PSU anahtarı, güç düğmesi yanlış pin, EPS yok, gevşek RAM, ekran kartı güç kablosu, monitör anakart çıkışında, eski BIOS, ters fan, kararsız XMP, tek kanal. Aynı belirtili arızalar (CPU LED: EPS yok ve eski BIOS) farklı kontrollerle ayrılır. Metinler genel bilgidir; LED/bip anlamı karta göre değişir notu ekranda. `?fault=<id>` ile belli arıza açılır (test). `tests/lab.test.ts` 5 test. Playwright (TR): yanlış tanı, kontrol, doğru tanı, yeni arıza; 390 px; konsol hatası 0. Eksik: kurs bölümleri ve dersler (§9), bölüm görevleri, 3B sahnede arızanın gösterilmesi, A4 PDF. |
| 9 · Kurs, ilk dilim · v0.11.0 | Kısmen CONFIRMED | `src/course/lessons.ts`, `src/course/view.ts`. 8 ders, 6 bölüm (1, 2, 3, 5, 7, 8). Her ders: hedef, numaralı adımlar, "gerçekte" notu, bir soru (yanlışta açıklama), "uygulamada dene" düğmesi (rehber, BIOS, benchmark, arıza laboratuvarı). İlerleme `localStorage`'da (`pctopla.course.v1`); gizli modda yalnız o ziyaret. Güç dersi sayısı güç modeliyle test edilir (150 W). `tests/course.test.ts` 3 test. Playwright (TR): yanlış ve doğru cevap, BIOS'a geçiş, yenilemeden sonra ilerleme; konsol hatası 0. Eksik: §9'daki 51 dersin 43'ü, bölüm görevleri (bütçe ve FPS hedefi; FPS verisi gerektirir), 3B işaretçi, A4 PDF. |
| 9.1 · Dönemler katmanı · v0.12.0 | Kısmen CONFIRMED | `src/eras/eras.ts`, `src/eras/view.ts`. Zaman çizelgesi: 1981 IBM PC, 1984 AT, 1995 ATX, 2006 Katman B, 2016 Katman A. 9 kaynaklı olgu (Wikipedia "IBM Personal Computer" rev 1389407539, "IBM Personal Computer AT" rev 1374134447, "ATX" rev 1389040985). 1981 kartı IBM PC projesinin `ibm-pc.html` ve `lab.html` sayfalarına bağlanır; 1984 ve 2006 kartları Atölye'ye. Bu sayfaların ibmpc `main` dalında var olduğu git ile CONFIRMED; canlı adres bu ortamdan açılamadı (ağ izni yok), erişim UNKNOWN. `tests/eras.test.ts` 3 test. Playwright (TR): 5 kart, bağlantılar yeni sekmede, 390 px; konsol hatası 0. Eksik: 1995–2005 dersleri (Socket 7, Slot 1, AGP, IDE, jumper), Altair 8800 öncesi notu. |
| 9.2 · Parçaları 3B tanı, sınavsız öğretim · v0.13.0 | Kısmen CONFIRMED | `src/explore/models.ts`, `src/explore/view.ts` (ayrı yüklenir). 4 parça: SSD (M.2 2280), ekran kartı, işlemci, bellek (DDR5). Her parçada 5–10 numaralı bölüm; işarete veya modele tıklayınca bölüm mavi parlar ve açıklaması çıkar. "Parçalarına ayır" bölümleri ayırır; "Çalışırken göster" veri, güç, görüntü ve ısı yollarını hareketli noktalarla gösterir, fanları döndürür, yongaları ısıtır. Anakartta socket, bellek yuvası, M.2 veya PCIe x16'ya tıklayınca "Bu parçayı 3B'de yakından gör" çıkar. Kurs: sorular kaldırıldı; 5 derste "3B'de göster"; açılan ders ✓ alır. Arıza örnekleri: tanı seçme ve puan kaldırıldı; "Nedenini göster" → "Onarımı göster". Model görünümü genel (ASSUMED); M.2 ve DIMM ölçüleri standart. `tests/explore.test.ts` 3, `tests/course.test.ts` 4 test (geliştirici testleri). Playwright (TR): 4 parça, ayırma, çalışma, anakarttan geçiş, kurstan geçiş; 390 px; konsol hatası 0. Eksik: güç kaynağı, anakart, soğutucu, kasa modelleri; ana sahnede animasyonlu takma. |
| 15 · v0.14 3B tanıtım | Bitti (v0.14.0) | 9 yeni model: anakart, güç kaynağı, kule soğutucu, AIO, kasa fanı, HDD (dönen plak, salınan kol), SATA SSD, monitör (değişen ekran), termal macun (taban iner, macun yayılır, büyütülmüş kesitte boşluklar dolar). Kamera parçayı otomatik çerçeveler. Toplam 13 parça. Görünüm genel (ASSUMED); dış ölçüler form faktöre göre. |
| 15 · v0.15 3B kasa | Bitti (v0.15.0) | Yan yatık orta kule (`src/scene/parts/case.ts`): cam kapak açılır ve arkada durur, ayakçıklar, G/Ç açıklığı, yuva kapakları, güç kaynağı bölmesi, disk kafesi, fan yerleri. Rehber 17 adım: kasayı aç, kartı masada doldur, ayakçık, G/Ç kalkanı, kartı kasaya indir, güç kaynağı, ekran kartı, güç ve ön panel kabloları, 3 kasa fanı, kablo düzeni, kapağı kapat. Sökme: kapak açılır, kart kasadan çıkar, sonra masada sökülür. Kasa ölçüleri genel (ASSUMED). |
| 15 · v0.16 Takma animasyonları | Bitti (v0.16.0) | `src/scene/anim.ts` (tween). Parça yukarıdan süzülüp yerine iner; işlemci kolu iner; RAM mandalları kapanır; M.2 SSD 30° açıyla girip yatar; soğutucu ve ekran kartı iner; anakart masadan kalkıp kasaya iner; cam kapak kalkıp arkaya geçer; sökmede parça kalkar. Her yeni adımda kamera tıklanacak yere yumuşakça yaklaşır. Sürükle-bırak yok (tıkla-tak kaldı; ertelendi). |
| 15 · v0.17 Kablolar | Bitti (v0.17.0) | `src/scene/parts/cables.ts`: 24 pin, EPS, PCIe (ekran kartına), ön panel ve kasa fanı kabloları güç kaynağından tablaya, oradan fişe tüp eğrisiyle gider; takılınca uçtan uca büyüyerek çizilir. Yollar genel düzen (ASSUMED). Yeni 3B tanıtım: ön panel başlığı (2 × 5 pin, yaygın Intel düzeni; fişler iner, düğmeye basılır, ışıklar yanar). Kablo adımı kendi onay düğmesini aldı. |
| 15 · v0.18 Açılış ve arızalar 3B | Bitti (v0.18.0) | 3B monitör (canvas ekran), monitör kablosu, kasa güç düğmesi, anakartta debug LED (CPU/DRAM/VGA/BOOT), açılış sırası, POST ekranı; rehber 21 adım (monitör, şalter, güç düğmesi); arıza laboratuvarında '3B sahnede göster': arızalı PC toplanır, açılır, arıza yeri kırmızı işaretlenir |
| 16 · v0.19 Kurs izle dersleri (1. dilim) | Bitti (v0.19.0) | Derslerde ▶ izleme: yakın plan kamera turu (parça, bölüm seçimi, ayırma, çalışma, altyazı) ve rehberli toplamanın kendi kendine oynaması (adım altyazısı, duraklat); Bölüm 1, 3, 4 tam; 25 ders, 5 bölüm |
| 17 · v0.19 Kurs izle dersleri (2. dilim) | Bitti (v0.19.1) | 52 ders, 10 bölüm (PLAN §9); her derste ▶ izleme: yakın plan tur, kendi kendine toplama, sökme izleme (önce PC toplanır, sonra sökme oynar) veya arıza 3B'de; Bölüm 10 Dönemler ekranına bağlanır |
| 18 · v0.20 Kalan kurallar ve 3B uyarı | Bitti (v0.20.0) | 9 yeni kural, toplam 26 kural fonksiyonu, PLAN §5 kural 1–22'nin hepsi: bellek yüksekliği (8), montaj kiti (14), M.2–SATA paylaşımı (15), M.2–x16 paylaşımı (16), monitör–çıkış–kablo (18), kablo bant genişliği (19; DisplayPort SOURCED, HDMI ASSUMED), Windows 11 (20; SOURCED: TPM 2.0, Zen+ / 8. nesil Core), fan başlığı (21), ARGB 5 V – RGB 12 V (22; ASSUMED). Temsilci anakart sınıfları (giriş/orta/üst, `src/data/boards.ts`, ASSUMED), monitör ve kablo sınıfları. HATA ve UYARI bulguları sahnede kırmızı yanıp söner; her bulguda '3B'de göster' |
| 19 · v0.22 Serbest mod, senaryolar, paylaşım | Bitti (v0.22.0) | Serbest toplama: bütün adımlar açık, parlayan her yere tıklanır; bekleyen adım nedenini söyler (`NEEDS`); kapak kapanınca içeride iş yapılmaz. Yükseltme senaryoları (puan yok): ekran kartını değiştir, M.2 SSD ekle, termal macunu yenile; PC hazır toplanır, sökme ve takma adımları oynar, sonunda PC yeniden açılır. Kayıtlı PC'ler (yalnız bu tarayıcıda, en çok 20) ve paylaşım bağlantısı (#pc=…; bilinmeyen anahtar ve yanlış tür atılır) |
| 20 · v0.23 Telefon, erişilebilirlik, düşük detay, A4 | Bitti (v0.23.0) | Hata düzeltmesi: telefonda sahne 50 px idi (sonraki bir CSS kuralı telefon kuralını eziyordu); şimdi 390 px'te sahne tam genişlik (Playwright ölçümü 390 × 506), sayfa kayar, dokunma hedefleri ≥ 40 px. Playwright denetimi: adsız düğme 0, etiketsiz giriş 0 (ana ekran, kurs, yakın plan, BIOS, laboratuvar). Düşük detay modu (piksel oranı 1, kenar yumuşatma ve gölge kapalı, ≤ 30 kare/sn). Azaltılmış hareket isteğinde animasyonlar kısalır. A4 kontrol listesi: bu PC'nin özeti, uyumluluk, 21 adım kutucuklu, ön panel pin haritası; ?print=checklist; hazır PDF TR/EN (Türkçe harfler ve sayfa numarası kontrol edildi). Orta telefonda 30 kare/sn ölçülmedi (UNKNOWN: gerçek cihaz yok) |
| v0.24.0 · ATX dönemi 3B | Bitti | Eski ATX anakart (AGP, PCI, ISA, IDE, disket, kuzey/güney köprüsü, jumper) ve AT/ATX güç fişleri 3B modelleri; Dönemler kartından açılır; yeni ders c10-atx, güç dersine AT/ATX çekimleri. Genel bilgi, tarihsiz (ASSUMED görünüm). |
| v0.25.0 · BIOS EZ ve izleme | Bitti | EZ modu (tek sayfa: bellek profili, önyükleme sırası, Windows 11 hazırlığı, fan profili), F7 ile gelişmiş mod; canlı donanım izleme (sıcaklık, güç, fan, ses; yük seçimi; fan eğrisi grafiği; 95 °C sınırında throttling); BIOS ayarları tarayıcıda kalır. Isı modeli ASSUMED öğretim modeli. |
| v0.26.0 · Benchmark: sistem | Bitti | Benchmark'a sistem bölümü: tam yükte güç (işlemci, ekran kartı, diğer; güç kaynağı çizgisi; sıcaklık, ses, throttling), 50 GB oyunu okuma süresi (NVMe 5/4/3, SATA SSD, HDD; bu PC işaretli), işlemci–ekran kartı dengesi (katalog yüzdeliği). FPS yok. Palet doğrulandı (koyu yüzey). Değerler ASSUMED. |
| v0.27.0 · BIOS: metin teması, bellek eğitimi | Bitti | Eski metin BIOS görünümü (mavi zemin, gri çubuklar; F8 ile geçiş, tarayıcıda kalır; genel görünüm, üretici kopyası değil). XMP/EXPO resmî hızın ≥ 1,15 katıysa ilk açılışta uzun bellek eğitimi: DRAM ışığı uzun yanar, uyarı metni çıkar; aynı kurulumda bir kez. Eşik ASSUMED. |
| v0.28.0 · Uçtan uca denetim | Bitti | `npm run e2e`: gerçek tarayıcıda 8 denetim — 25 adımlı tam kurulum ve tam sökme (Faz 5), BIOS POST/EZ/gelişmiş/kaydet, 16 3B parça, kurs izle, Dönemler → eski ATX, benchmark sistem bölümü, 390 px denetimi (adsız düğme 0, etiketsiz giriş 0; Faz 11), kare hızı bilgisi. Gerçek telefonda FPS: UNKNOWN (burada yazılım çizimi). |
| v0.29.0 · Kasa ve kablolar 3B | Bitti | Yakından gör: orta kule kasa (cam kapak, tepsi ve ayakçıklar, arka G/Ç, PSU örtüsü, disk kafesi, ön/üst fanlar, ön panel; hava akışı) ve kablolar (24 pin, EPS 4+4, PCIe 6+2, 12V-2x6, SATA güç ve veri, fan 4 pin, ARGB/RGB). Güç değerleri SOURCED (classes.ts). Yeni ders c4-plugs; c3-prep, c4-power, c4-fans turlarına kasa ve fiş çekimleri. 18 parça, 54 ders. |
| v0.30.0 · Intel LGA1151 ve LGA1200 | Bitti | Wikipedia tablolarından 182 yeni işlemci (Skylake, Kaby Lake, Coffee Lake, Coffee Lake Refresh, Comet Lake, Rocket Lake; toplam 438) ve 28 yonga seti (100–500 serisi; toplam 62). Aynı LGA1151 soketi, iki uyumsuz kuşak: Coffee Lake 200 serisi kartta açılmaz (hata); Kaby Lake 100 serisinde, 9. nesil Z370'te, Rocket Lake Z490'da BIOS güncellemesi ister (uyarı). Windows 11 kuralı artık 6./7. nesil Intel'i de işaretler. ASSUMED: Comet Lake çıkış ayı (yalnız yıl), Comet Lake PCIe hat sayısı, 400/500 serisi yonga seti hatlarının nesli (tabloda yalnız sayı). Eski kayıtlar değişmedi (CONFIRMED: 34 yonga seti, 256 işlemci aynı). e2e 9 denetim. |
| v0.31.0 · Yerel grafik ve Athlon | Bitti | 13 Athlon masaüstü işlemci (Zen ve Zen+ tablolarından; toplam 451). İşlemci kaydına yerel grafik (iGPU) değerleri: gölgelendirici, CU/EU, saat, FP32. AMD tablolardan; Intel 'List of Intel graphics processing units' masaüstü satırlarından (120/236 model; kalan modellerin satırı yok, değer gösterilmez). Ekran kartı yoksa benchmark grafik birimini ölçer ve paylaşılan belleği anlatır. 3B işlemcide yeni parça: grafik birimi ve görüntü akışı. Yeni ders: Ekran kartı olmadan görüntü (55 ders). ASSUMED: Ryzen 7000/9000 grafik birimi gölgelendirici sayısı (2 CU × 64). e2e 10 denetim. |
| v0.32.0 · Ekran kartı bellek sürümleri ve güç fişi | Bitti | AMD tablolarında tek hücrede yazan bellek boyutları ('8 GB 16 GB') ayrı kayıt oldu: 17 yeni kart (toplam 152). Bant genişliği, güç, veri yolu ve fiyat aynı sırayla eşlenir (ör. RX 9060 XT 8 GB 150 W $299, 16 GB 160 W $349). Eski kayıtların hepsi aynı kaldı; eski paylaşım bağlantısı kartın ilk bellek sürümünü açar. Güç fişi: RTX 50 12V-2x6 (SOURCED, Wikipedia '12VHPWR'), RTX 40 12VHPWR (ASSUMED), diğerleri 8 pin sayısı güçten (ASSUMED). Yeni bulgu: 16 pinli kart + 16 pin kablosu olmayan güç kaynağı → çevirici notu. |
| v0.33.0 · Anakart sınıfı görünür | Bitti | Anakart sınıfının tipik değerleri (M.2, SATA, fan başlığı, ARGB/RGB, görüntü çıkışı) kart bilgisinde ASSUMED etiketiyle görünür. Sınıf artık yonga seti kaydını kullanır: SATA sayısı yonga setinin girişini aşmaz (SOURCED); PCIe 3.0 hattı olmayan yonga setinde (ör. H110) M.2 SSD için uyarı ve SATA SSD önerisi. |
| v0.34.0 · Düzeltme turu | Bitti | Her ekran TR ve EN dilinde, 390 px ve 1280 px'te tarandı: eksik metin, 'undefined', hata ve yana taşma yok (3B parça sekmeleri telefonda bilerek yana kayar). e2e'ye iki dilde 12 ekran denetimi eklendi (11 denetim). Testi olmayan tek kural (cpuMem) için test eklendi: 26 kuralın hepsinin testi var. README durum bölümü bugünkü sayılarla yeniden yazıldı. |
| v1.0.0 · Katman A tamam | Bitti | §16 kabul tablosu: fazlar 1–6, 8, 9 ve 11 bitti; faz 0 ve 7 kısmen (koşullar okunamadı; kalibrasyon kaynağı yok); faz 10 (Katman B) v1.x'e taşındı. 152 test, 11 e2e denetimi geçer. |
| 2 · 3B kit | Başladı | `src/scene/kit.ts`, `src/scene/parts/motherboard.ts`. Yerleşim testi: parçalar kart içinde ve çakışmıyor (`tests/board-layout.test.ts`). |

v0.5.0: form faktör boyutları ve yuva sayısı SOURCED (Wikipedia "ATX" rev 1389040985, "Variants" tablosu). Not: Wikipedia bu bölümü "doğruluğu tartışmalı" olarak işaretli; ATX belirtim belgesi okunmadı. Yuva aralığı ve DIMM çentik konumları hâlâ ASSUMED (JEDEC belgeleri okunmadı).

| 4 · Uyumluluk motoru, güç ve soğutma · v0.5.0 | Kısmen CONFIRMED | Kasa (4 sınıf), soğutucu (6 sınıf) ve güç kaynağı (9 güç, 2 standart, kablo sayısı) sınıfları: `src/data/classes.ts`, değerler ASSUMED. 5 yeni kural: güç kaynağı gücü + %30 pay (§5 kural 11), güç fişleri (kural 12), soğutucu kapasitesi ve kutu soğutucusu (kural 13), soğutucu yüksekliği (kural 8), radyatör yeri (kural 9). 12V-2x6 = 600 W SOURCED (Wikipedia "ATX"); PCIe 8 pin 150 W, 6 pin 75 W, x16 yuva 75 W SOURCED (Wikipedia "PCI Express" rev 1390177536, v0.6.0'da eklendi). Toplam 17 kural. |

Faz 0 bulguları: `docs/research/data-sources.md`. Kısa özet: Wikidata CC0 ama dar; Wikipedia CC BY-SA 4.0; TechPowerUp ve NVIDIA otomatik kopyalamayı yasaklar.
Örnek depolar (yalnız okundu): `kaansavukduran/gearsgears`, `kaansavukduran/ibmpc`.

Etiketler: CONFIRMED (kodda var ve test edildi) · PLANNED · PROPOSED · ASSUMED · UNKNOWN · OPEN.

---

## 0. Karar özeti

1. **Kapsam: 20 yıl (2006–2026), iki derinlik katmanında.** Önce son 10 yıl (2016–2026) tam derinlikte yayınlanır. Sonra 2006–2015 aynı şemaya eklenir.
2. **Platform: tarayıcı, GitHub Pages.** Vite + TypeScript + Three.js. Kurulum gerekmez. Telefonda da açılır.
3. **3D model: kodla üretilir.** Marka logosu ve telifli model kullanılmaz. ibmpc `kit3d.js` yöntemi temel alınır.
4. **Benchmark: dürüst bir performans modeli.** Sanal parçalar gerçekten çalışmaz. Skorlar, yayımlanmış ölçümlerle kalibre edilmiş bir modelden gelir. Her skor "model tahmini" etiketi taşır.
5. **BIOS: markasız, öğretici bir UEFI.** Gerçek anakart BIOS'larının düzenini öğretir, ama hiçbir üreticinin arayüzünü kopyalamaz.
6. **Öğretim: adım adım.** Her adımda 3D işaretçi, kontrol, hata açıklaması ve "gerçekte" notu vardır. Sökme de takma kadar öğretilir.

### 0.1 Neden 20 yıl, neden 10 yılla başla

| Seçenek | Artı | Eksi |
|---|---|---|
| Yalnız 10 yıl (2016–2026) | Veri az, hızlı yayın. Bugün satılan parçaların çoğu burada. | İkinci el ve eski PC yükseltme öğretilemez. DDR3/DDR4 farkı gibi önemli dersler eksik kalır. |
| Yalnız 20 yıl, hepsi birden | Tam tarih. | İlk yayın çok gecikir. Veri doğrulama yükü yaklaşık 2 katı. |
| **20 yıl, katmanlı (öneri)** | 10 yıl ile hızlı yayın. Şema baştan 20 yılı taşır. 2006 sonrası kurulum yöntemi bugünkü ile aynıdır: ATX, 24 pin, PCIe, SATA. | İki katmanlı veri disiplini gerekir. |

Neden 2006 sınırı: 2006 öncesi AGP, IDE ve AT dönemidir. O dönem ibmpc deposundaki müzede zaten var (`src/museum/lab.js`, 1981 ve 1993 dönemleri). 2006'dan sonra kurulum adımları değişmez, yalnız parçalar değişir.

| Katman | Yıllar | Derinlik |
|---|---|---|
| A | 2016–2026 | Tam: tüm masaüstü CPU ve GPU modelleri, ayrıntılı 3D, kalibre benchmark, BIOS sürüm uyumu |
| B | 2006–2015 | Katalog + uyumluluk + model benchmark. 3D, sınıf modellerinden üretilir. |

---

## 1. Amaç ve başarı cümlesi

Sıfır bilgiyle gelen biri parçaları seçer. Uyumsuzluğun nedenini öğrenir. PC'yi 3D olarak adım adım toplar. Monitörü, klavyeyi ve fareyi bağlar. PC'yi açar ve BIOS'a girer. Doğru ayarları yapar. Benchmark çalıştırır ve darboğazı görür. Kursun sonunda gerçek bir PC'yi tek başına toplar ve söker.

---

## 2. Örnek depolardan alınacaklar

| Kaynak | Ne alınır | Nasıl |
|---|---|---|
| ibmpc `src/museum/kit3d.js` | Kodla 3D parça kiti: `box`, `cyl`, `dip`, `squareChip`, `board`, `label`, `textTexture` | TypeScript'e taşınır ve PC parçalarıyla genişletilir |
| ibmpc `src/museum/kits/pc3d.js` | `pcBoard`, `buildPC`, `hddObj`, `lcdMonitor`, `pcKeyboard`, `mouse` | Parametrik parça üreticilerinin başlangıcı |
| ibmpc `src/museum/kits/bios.js` | POST ekranı, önyükleme sırası, Secure Boot, sanallaştırma, kaydet/çık | UEFI motorunun çekirdeği |
| ibmpc `src/museum/lab.js` | Dönem bazlı uyumluluk kuralları ve "neden olmaz" açıklamaları (`why`) | Uyumluluk motorunun ilk kural kümesi |
| ibmpc `src/tutor.js`, `src/lessons.js` | Adım takibi, koç, 3D işaretçi, hatırlama soruları | Kurs motoru |
| ibmpc `src/crt.js`, `screenSurface` | Ekranı 3D monitöre doku olarak basmak | BIOS ve benchmark ekranı monitörde görünür |
| gearsgears `src/data/sources.json` | Her kaydın kaynak listesi ve durum etiketi (`SOURCED`, `DISPUTED`, `ASSUMED`) | Her parça verisi aynı biçimde kaynak taşır |
| gearsgears `src/i18n/` | TR + EN JSON, i18n testi | Aynı yapı |
| gearsgears `tests/` + Vitest | Motor, içerik ve i18n testleri | Aynı yapı |
| gearsgears `#/print/...` | A4 yazdırma sayfaları | Kurulum kontrol listesi PDF'i |
| İki depo `.github/workflows/pages.yml` | `main` push → test → build → Pages | Aynı iş akışı |

---

## 3. Mimari

```
index.html (Vite, TypeScript, GitHub Pages)
├─ data/                 parça veritabanı (JSON, şema ile doğrulanır)
│   ├─ cpu, gpu, chipset, motherboard, ram, storage, psu, case, cooler, fan
│   ├─ peripherals: monitör, klavye, fare, kulaklık, hoparlör, kablo
│   └─ sources.json     her kayıt: kaynak, yıl, bağlantı, durum etiketi
├─ engine/
│   ├─ compat.ts         uyumluluk motoru (hata / uyarı / bilgi + neden)
│   ├─ assembly.ts       kurulum durum makinesi (hangi adım, hangi sırada)
│   ├─ power.ts          güç bütçesi, PSU yükü, kablo/konnektör sayımı
│   ├─ thermal.ts        ısı modeli: TDP, soğutucu kapasitesi, hava akışı, kısma
│   ├─ perf.ts           performans modeli (CPU, GPU, RAM, depolama, oyun FPS)
│   └─ bios.ts           UEFI durum modeli ve ayarların performansa etkisi
├─ scene/ (Three.js)
│   ├─ kit/              kodla parça üreticileri (ibmpc kit3d tabanı)
│   ├─ parts/            parametrik modeller: anakart, kart, RAM, kasa, soğutucu...
│   ├─ snap.ts           sürükle-bırak, yuva yakalama, yön kontrolü
│   ├─ cables.ts         kablo çizimi (tüp eğrisi), fiş-soket eşleşmesi
│   └─ camera.ts         adıma göre kamera odağı, patlatılmış görünüm
├─ screens/              monitöre basılan tuvaller: POST, UEFI, OS kurulum, benchmark
├─ course/               dersler, adımlar, sorular (TR + EN)
├─ ui/                   parça seçici, karşılaştırma, rapor, ayarlar
└─ tests/                Vitest + Playwright ekran görüntüsü
```

Kalıcılık: `localStorage` ile toplanan PC'ler, BIOS ayarları ve kurs ilerlemesi saklanır. Paylaşım bağlantısı: kurulum URL'de kodlanır (gearsgears Atölye yöntemi).

---

## 4. Parça kataloğu

### 4.1 Parça sınıfları

"Tüm parçalar" sözünün gerçek karşılığı: her **çip modeli** tek tek girer. Her marka varyantı (ör. aynı GPU'nun 30 farklı kartı) girmez. Varyant farkı (boy, fan sayısı, güç konnektörü) parametre ile verilir.

| Sınıf | Kapsam | Tahmini kayıt (ASSUMED) |
|---|---|---|
| CPU | Intel ve AMD masaüstü işlemcileri, tüm modeller | A: ~450 · B: ~500 |
| Anakart yonga seti | Her masaüstü yonga seti | ~120 |
| Anakart | Her yonga seti × form faktör (ATX, mATX, ITX, E-ATX) için temsilci model | ~400 |
| GPU | NVIDIA, AMD, Intel masaüstü çipleri + entegre grafik | A: ~200 · B: ~250 |
| RAM | DDR2, DDR3, DDR4, DDR5; hız × kapasite × kit sınıfı | parametrik |
| Depolama | HDD, SATA SSD, M.2 SATA, NVMe PCIe 3/4/5 | sınıf + temsilci ~80 |
| PSU | 300–1600 W; verim sınıfı; ATX 2.x / 3.x; 12VHPWR / 12V-2x6 | parametrik |
| Kasa | ITX, mATX, Mid tower, Full tower; GPU boyu, soğutucu yüksekliği, radyatör yeri | sınıf ~30 |
| Soğutucu | Stok, kule hava, çift kule, AIO 120–420 mm, düşük profil | sınıf ~40 |
| Kasa fanı | 80/92/120/140/200 mm, 3 pin / 4 pin PWM, ARGB | parametrik |
| Termal macun / ped | Macun türleri, uygulama yöntemi | ~5 |
| Çevre birimi | Monitör (çözünürlük, Hz, panel, giriş), klavye, fare, kulaklık, hoparlör, web kamerası | sınıf |
| Kablo | HDMI, DisplayPort, DVI, VGA, USB-A/C, SATA veri/güç, PCIe 6+2, EPS 4+4, 24 pin, ön panel, ses, fan, ARGB | tam liste |
| Genişleme kartı | Wi-Fi, ses kartı, ağ kartı, yakalama kartı, M.2 adaptörü | sınıf |
| İşletim sistemi | Windows 10/11, Linux; TPM 2.0 ve Secure Boot şartı | ~5 |

### 4.2 Her kaydın alanları

Örnek (CPU): ad, üretici, çıkış tarihi, soket, mimari, çekirdek/iş parçacığı, taban/turbo saat, önbellek, TDP/PL1/PL2, entegre grafik, desteklenen bellek türü ve hızı, PCIe sürümü ve hat sayısı, kutuda soğutucu var mı, çıkış fiyatı (USD, tarih etiketli), kaynaklar, durum.

Örnek (anakart): yonga seti, soket, form faktör, bellek yuvası sayısı ve türü, en yüksek bellek, M.2 yuvaları (hangi hattan beslenir, hangi SATA bağlantısını kapatır), PCIe yuvaları, arka panel G/Ç, fan başlıkları, ARGB başlıkları, ön panel başlıkları, BIOS sürüm listesi (hangi sürüm hangi CPU'yu ekledi), BIOS Flashback var mı.

### 4.3 Veri kaynağı kuralı

1. Öncelik: üretici özellik sayfaları (Intel ARK, AMD ürün sayfaları, NVIDIA ve kart üreticisi sayfaları, JEDEC, PCI-SIG, ATX belirtimi).
2. İkincil: bağımsız inceleme siteleri. Yalnız benchmark kalibrasyonu için.
3. Her kayıt `sources.json` içinde kaynak, kurum, yıl, bağlantı ve durum taşır (gearsgears biçimi).
4. Toplu veri sitelerinden kopyalama yok. Kullanım koşulu ve lisans önce okunur. Durum: UNKNOWN, Faz 0'da kontrol edilir.
5. Canlı fiyat yok. Yalnız çıkış fiyatı ve tarihi gösterilir. Kullanıcı kendi bütçesini girer.

---

## 5. Uyumluluk motoru

Her kural üç düzeyden birini verir: **HATA** (çalışmaz), **UYARI** (çalışır ama sorun var), **BİLGİ** (öğretici not). Her sonuç bir "neden" cümlesi ve ilgili 3D parçayı vurgulama taşır.

| # | Kural | Örnek açıklama |
|---|---|---|
| 1 | CPU soketi = anakart soketi | "Ryzen 7 7800X3D AM5 soketi ister. Bu anakart AM4." |
| 2 | Yonga seti CPU nesli destekliyor mu | "B450 Ryzen 5000'i destekler, ama BIOS güncellemesi gerekir." |
| 3 | BIOS sürümü yeni CPU'yu tanıyor mu | Kutudan çıkan BIOS sürümü ASSUMED en eski sürüm. Güncelleme dersi açılır. |
| 4 | Bellek türü (DDR4/DDR5) ve çentik | "DDR5 çentiği farklı yerde. DDR4 yuvasına girmez." |
| 5 | Bellek hızı ve kapasite sınırı | Desteklenenin üstü: UYARI, BIOS'ta XMP/EXPO gerekir. |
| 6 | Çift kanal yuva seçimi | Tek modül veya yanlış yuva: UYARI, performans cezası. |
| 7 | GPU boyu ≤ kasa sınırı | "Kart 336 mm. Kasa en çok 320 mm alır." |
| 8 | Soğutucu yüksekliği ≤ kasa sınırı; RAM yüksekliği çakışması | |
| 9 | Radyatör boyu ve yeri kasada var mı | |
| 10 | Form faktör: anakart kasaya sığar mı | ITX kasaya ATX anakart: HATA. |
| 11 | PSU gücü ≥ tepe yük × pay | Önerilen pay: %30 (ASSUMED, kaynakla doğrulanacak). |
| 12 | PSU konnektörleri yeter mi | 8 pin EPS sayısı, PCIe 6+2 sayısı, 12V-2x6. |
| 13 | Soğutucu TDP kapasitesi ≥ CPU güç limiti | Yetersiz: kısma (throttle) uyarısı. |
| 14 | Soğutucu soket montaj kiti uyumu | |
| 15 | M.2 hat paylaşımı | "M2_2 kullanılırsa SATA5-6 kapanır." |
| 16 | PCIe hat paylaşımı | İkinci M.2 bazı kartlarda x16'yı x8'e düşürür. |
| 17 | Entegre grafik yoksa ve GPU yoksa görüntü yok | "F" serisi Intel ve çoğu eski Ryzen: HATA. |
| 18 | Monitör girişi ↔ kart çıkışı ↔ kablo | DVI-D kartı + VGA monitör: adaptör gerekir. |
| 19 | Monitör Hz ve çözünürlük ↔ kablo bant genişliği | HDMI 1.4 ile 1440p 144 Hz: UYARI. |
| 20 | İşletim sistemi şartı | Windows 11: TPM 2.0 ve Secure Boot; BIOS'ta açılmalı. |
| 21 | Fan başlığı sayısı ↔ fan sayısı | Yetmezse çoklayıcı (hub) önerisi. |
| 22 | ARGB 5 V ↔ RGB 12 V | Yanlış başlık: parça hasarı uyarısı. |

Kural kümesi ibmpc `lab.js` içindeki `why` alanı ile başlar. Her kural için en az bir Vitest testi vardır.

---

## 6. 3D toplama ve sökme

### 6.1 Sahne

- Masa, antistatik mat, açık kasa, parça kutuları, tornavida, termal macun, kablo bağı.
- Kasa yan kapağı açılır. Patlatılmış görünüm vardır.
- Her parça kodla üretilir. Boyutlar verideki mm değerlerinden gelir. Bu yüzden "sığar mı" kontrolü gözle de görülür.
- Yuvalar ve fişler yönlüdür. Yanlış yön: parça oturmaz ve koç nedenini söyler.

### 6.2 Etkileşim

1. Parçayı tutup sürükle. Uygun yuva yeşil, uygunsuz yuva kırmızı yanar.
2. Yakalama (snap) sadece doğru yön ve doğru sırayla olur.
3. Kilit ve mandal animasyonu vardır: RAM mandalı, PCIe mandalı, CPU kolu, M.2 vidası.
4. Kablolar fişten tutulup sokete taşınır. Kablo tüp eğrisi ile çizilir.
5. Telefonda: dokun-seç, dokun-yerleştir.

### 6.3 Kurulum adımları (rehberli mod)

| # | Adım | Kontrol | Sık hata (koç açıklar) |
|---|---|---|---|
| 1 | Hazırlık: statik boşaltma, alet, alan | Kullanıcı antistatik adımı onaylar | Halı üstünde çalışmak |
| 2 | Anakartı kutu üstünde hazırla | | |
| 3 | CPU'yu tak | Üçgen işaret ↔ soket işareti | Pimleri bükmek, kolu kapatmadan bırakmak |
| 4 | RAM'i tak | Doğru yuva (ör. A2 + B2), çentik | Tek kanal, yarım oturma |
| 5 | M.2 SSD'yi tak | Doğru yuva, ped filmi çıkarıldı | Isı pedi plastiğini bırakmak |
| 6 | Termal macun + soğutucu | Miktar, yöntem, montaj kiti | Fazla macun, koruma filmini bırakmak |
| 7 | CPU fan kablosu → CPU_FAN | | SYS_FAN'a takmak (BIOS uyarısı) |
| 8 | Kasa hazırlığı: G/Ç kalkanı, ayakçıklar (standoff) | Ayakçık sayısı = anakart deliği | Fazla ayakçık: kısa devre |
| 9 | Anakartı kasaya yerleştir ve vidala | | |
| 10 | PSU'yu tak, fan yönü | | Fan yönü yanlış |
| 11 | 24 pin ve EPS 8 pin | | EPS'i takmamak: açılmaz |
| 12 | GPU: yuva kapağı, PCIe x16, güç kabloları | Tam oturma | Papatya zinciri (daisy chain) uyarısı |
| 13 | Depolama: SATA veri + güç | | |
| 14 | Kasa fanları: hava akış yönü | Önden giriş, arkadan çıkış | Hepsi içeri veya hepsi dışarı |
| 15 | Ön panel: güç düğmesi, reset, LED, USB, ses | Pin haritası | En sık hata; ayrı mini ders |
| 16 | ARGB/RGB bağlantısı | 5 V ↔ 12 V | |
| 17 | Kablo düzeni | Hava akışı skoru | |
| 18 | Monitör kablosu | **GPU'ya** takılı mı, anakarta mı | Kabloyu anakarta takmak |
| 19 | Klavye, fare, ses, ağ | Arka panel | |
| 20 | Güç kablosu, PSU şalteri | | Şalter kapalı |
| 21 | İlk açılış ve POST | | Debug LED: CPU, DRAM, VGA, BOOT |
| 22 | BIOS ilk ayar | Bölüm 7 | |
| 23 | İşletim sistemi kurulumu (simülasyon) | USB önyükleme | |
| 24 | Sürücü ve güncelleme | | |
| 25 | Benchmark ve sıcaklık testi | Bölüm 8 | |

### 6.4 Sökme modu

Aynı adımlar ters sırayla çalışır. Ek kurallar:

1. Önce güç kablosu çıkar, şalter kapanır, düğmeye basılıp kalan enerji boşaltılır.
2. GPU mandalı açılmadan kart çekilemez.
3. Soğutucu çıkarmadan önce kısa ısınma notu: macun yapışır, CPU sokete yapışık çıkabilir.
4. Parça değiştirme görevleri: "GPU'yu yükselt", "RAM'i 32 GB'a çıkar", "HDD'den SSD'ye geç".

### 6.5 Serbest mod

Tüm parçalar açık. Kural motoru çalışır, ama koç yalnız sorulunca konuşur. Hatalı PC de toplanabilir ve açılmaya çalışılabilir. Sonuç gerçekçi olur: POST yok, bip kodu, debug LED, kısma.

---

## 7. BIOS / UEFI

### 7.1 Ekranlar

ibmpc `bios.js` temel alınır ve şu ekranlarla genişletilir. Görüntü 3D monitöre basılır. Tam ekran da açılabilir.

| Ekran | İçerik |
|---|---|
| POST | Logo yerine markasız açılış, CPU adı, bellek, "Del/F2 ile Setup" |
| Kolay mod (EZ) | CPU/RAM sıcaklığı, voltaj, bellek hızı, XMP/EXPO düğmesi, önyükleme sırası, fan durumu |
| Gelişmiş: Ai/OC | Bellek profili, CPU oranı, güç limiti, PBO / Turbo |
| Gelişmiş: CPU | Sanallaştırma (VT-x / SVM), çekirdek ayarları, C-states |
| Gelişmiş: Yonga seti | PCIe hızı, Resizable BAR, Above 4G Decoding, M.2 modu |
| Gelişmiş: Depolama | SATA modu (AHCI / RAID), sürücü listesi |
| Güvenlik | TPM (fTPM / PTT), Secure Boot, yönetici parolası |
| Önyükleme | Sıra, CSM aç/kapa, hızlı açılış |
| Donanım izleme | Sıcaklık, fan devri, voltaj; canlı değer (termal modelden) |
| Fan eğrisi | Sürüklenebilir eğri; ses seviyesi ve sıcaklık sonucu |
| Araç: BIOS güncelleme | USB'den güncelleme ve BIOS Flashback simülasyonu; "güç kesilmesin" uyarısı |
| Kaydet ve çık | Değişiklik listesi (F10 onay penceresi) |

### 7.2 Görünüm

- Üç tema: "metin BIOS" (2006–2010 dönemi), "erken UEFI", "modern UEFI". Seçim anakartın yılından gelir.
- Hiçbir üreticinin logosu, renk düzeni veya ekran yerleşimi kopyalanmaz. Menü adları genel terimlerdir.

### 7.3 Ayarların etkisi (BIOS → model bağlantısı)

| Ayar | Etki |
|---|---|
| XMP/EXPO kapalı (varsayılan) | Bellek JEDEC hızında; benchmark düşer. Ders: "XMP'yi aç" |
| XMP/EXPO açık, kararsız hız | Model kararlılık riski; rastgele çökme simülasyonu (UYARI) |
| Resizable BAR | Destekleyen GPU'da küçük FPS artışı |
| CSM açık | Windows 11 kurulumu engellenir |
| TPM / Secure Boot kapalı | Windows 11 kurulumu engellenir |
| Güç limiti / PBO | Çok çekirdek skoru ↑, sıcaklık ↑, güç ↑ |
| Fan eğrisi | Sıcaklık ve ses değişir; sınırda kısma |
| Önyükleme sırası | Yanlış sıra: "işletim sistemi bulunamadı" |
| SATA modu RAID | Kurulumda disk görünmez (sürücü dersi) |

---

## 8. Benchmark ve performans

### 8.1 Dürüstlük kuralı

1. Sanal PC gerçekten çalışmaz. Tüm sonuçlar **model tahminidir**.
2. Model, yayımlanmış ölçümlerle kalibre edilir. Her kalibrasyon noktası kaynak taşır.
3. Ticari benchmark adları (ör. Cinebench, 3DMark) skor adı olarak kullanılmaz. Uygulamanın kendi ölçekleri vardır. Gerçek benchmarklar yalnız kalibrasyon kaynağı olarak anılır.
4. Model hatası ölçülür ve gösterilir: "Bu modelin kalibrasyon verisine ortalama sapması: %X".

### 8.2 Model katmanları

| Katman | Girdi | Çıktı |
|---|---|---|
| CPU tek çekirdek | Mimari IPC katsayısı × efektif saat | Tek çekirdek skoru |
| CPU çok çekirdek | Çekirdek türleri (P/E), SMT, güç limiti, sıcaklık kısması, bellek bant genişliği | Çok çekirdek skoru |
| GPU | Mimari katsayısı × gölgelendirici sayısı × saat; bellek bant genişliği; VRAM sınırı; PCIe hattı | Rasterizasyon skoru, ışın izleme skoru |
| Bellek | Tür, hız, zamanlama, kanal sayısı | Bant genişliği, gecikme |
| Depolama | Arayüz, tür | Sıralı/rastgele hız, açılış ve yükleme süresi |
| Oyun FPS | Oyun profili (CPU ağırlığı, GPU ağırlığı, VRAM ihtiyacı) × çözünürlük × ayar | Ortalama FPS, %1 alt FPS tahmini |
| Darboğaz | min(CPU FPS, GPU FPS) | "Darboğaz: CPU / GPU" ve oranı |
| Güç | Bileşen yükleri | Duvar gücü, PSU yük yüzdesi, verim |
| Isı | Güç, soğutucu, kasa hava akışı, fan eğrisi | Sıcaklık eğrisi, kısma süresi |
| Gürültü | Fan devri | dB(A) tahmini (ASSUMED) |

Oyun profilleri gerçek oyun adlarıdır (v0.2 kararı). Her oyun profili: CPU ağırlığı, GPU ağırlığı, VRAM ihtiyacı, kaynaklı ölçüm noktaları. Ölçüm noktası olmayan oyun tabloya girmez.

### 8.3 Benchmark ekranları

1. **İşlemci testi:** Monitörde render ilerlemesi (kodla üretilmiş sahne), çekirdek kullanımı ve sıcaklık grafiği.
2. **Grafik testi:** Three.js ile çizilen bir demo sahnesi. FPS sayacı modelden gelir, sahnenin gerçek FPS'inden değil.
3. **Oyun FPS tablosu:** 1080p / 1440p / 4K × düşük / yüksek / ultra.
4. **Stres testi (10 dk simüle):** Sıcaklık, saat, güç eğrisi; kısma anı işaretli.
5. **Depolama testi:** Sıralı ve rastgele okuma/yazma.
6. **Bellek testi:** Bant genişliği ve gecikme; tek kanal / çift kanal karşılaştırması.
7. **Karşılaştırma:** İki veya üç kurulum yan yana. "Bu yükseltme FPS'i ne kadar artırır?"

Grafikler `dataviz` kuralına göre çizilir.

---

## 9. Öğretim (kurs)

| Bölüm | Konu | Ders sayısı (PROPOSED) |
|---|---|---|
| 1 | PC neden bu parçalardan oluşur: CPU, RAM, depolama, GPU, PSU | 5 |
| 2 | Parça seçimi: soket, yonga seti, form faktör, bütçe dengesi | 6 |
| 3 | Rehberli kurulum (Bölüm 6.3) | 8 |
| 4 | Kablolar ve bağlantılar: ön panel, fan, ARGB, monitör, çevre birimleri | 5 |
| 5 | İlk açılış ve BIOS | 6 |
| 6 | İşletim sistemi ve sürücü | 3 |
| 7 | Benchmark, darboğaz ve sıcaklık okuma | 4 |
| 8 | Arıza bulma: açılmıyor, görüntü yok, bip, debug LED, çökme | 6 |
| 9 | Yükseltme ve sökme | 4 |
| 10 | Dönemler: DDR2'den DDR5'e, 20 yılda ne değişti | 4 |

Her derste: hedef, adımlar, 3D gösterim, "gerçekte" notu. Soru ve sınav yoktur (v0.13.0 kararı). Her bölüm sonunda görev vardır. Örnek görev: "Bütçe 1000 USD. 1440p'de açık dünya profilinde 60 FPS hedefle."

Arıza örnekleri: sistem bir hata ile gelir (gevşek RAM, takılmamış EPS, yanlış monitör girişi, ters fan). Kullanıcı belirtiyi görür; isterse kontrollere tıklar; "Nedenini göster" nedeni ve onarımı adım adım gösterir. Puan yoktur.

Ek: A4 kurulum kontrol listesi ve ön panel pin haritası PDF'i (gearsgears yazdırma yöntemi).

---

### 9.1 Dönemler katmanı

Amaç: "PC toplamak" fikrinin 1981'den bugüne nasıl değiştiğini göstermek. Parça kataloğu 2006 öncesine genişletilmez. Eski dönemler IBM PC projesinde öğretilir; PC Topla oraya bağlantı verir, içeriği kopyalamaz.

| Dönem | Yıllar | Ne değişti | Nerede öğretilir |
|---|---|---|---|
| IBM PC | 1981–1983 | Hazır makine; kullanıcı yalnız kart ve sürücü ekler (8 bit, beş yuva) | IBM PC projesi: `ibm-pc.html` (5150 kullanımı), `lab.html` (Atölye, 1981) |
| AT ve klonlar | 1984–1994 | 16 bit ISA yuvası, 80286; anakart, kasa ve güç kaynağı ayrı satılır | IBM PC projesi: `lab.html` (Atölye, 1993) |
| ATX | 1995–2005 | Kasa, anakart ve güç kaynağı tek standartta; düğme anakarta bağlanır | Planlı (dönem kartı var; ders yok) |
| Katman B | 2006–2015 | Bugünkü adımlar; DDR2–DDR3, PCIe, SATA | Planlı; IBM PC projesi `lab.html` (Atölye, 2006) |
| Katman A | 2016–2026 | Tam uygulama | PC Topla |

Kurallar:
1. Her tarihli bilgi Wikipedia sürüm bağlantısı taşır (`src/eras/eras.ts`, `data/SOURCES.md`).
2. "Toplarken" maddeleri genel bilgidir; kaynaklı olgu olarak sunulmaz.
3. IBM PC projesi bağlantıları yeni sekmede açılır. Adres: `https://kaansavukduran.github.io/ibmpc/` (o deponun `main` dalı yayımlanır).

## 10. Yasal ve etik sınırlar

1. Marka logoları, kutu tasarımları ve üretici BIOS arayüzleri kopyalanmaz.
2. Ürün adları ve teknik özellikler olgu olarak kullanılır, kaynak gösterilir.
3. Sitede not: "Bu proje Intel, AMD, NVIDIA veya herhangi bir anakart üreticisi ile bağlantılı değildir."
4. Benchmark sonuçları "model tahmini" etiketi taşır. Satın alma tavsiyesi olarak sunulmaz.
5. Lisans: MIT (iki örnek depo ile aynı). Kopyalanan kit dosyaları kendi lisanslarını korur.

---

## 11. Fazlar ve kabul ölçütleri

| Faz | İş | Kabul ölçütü | Tahmini süre (ASSUMED) |
|---|---|---|---|
| 0 | Veri kaynakları ve lisans kontrolü; şema (JSON Schema + TS türleri) | Şema testi geçer; her kaynak türü için kullanım koşulu okunmuş | 6–10 sa |
| 1 | Proje iskeleti: Vite + TS + Three.js + Vitest + Pages iş akışı; i18n | `npm test` ve `npm run build` geçer; Pages'te boş sahne açılır | 3–5 sa |
| 2 | 3D kit: anakart, CPU, RAM, GPU, M.2, PSU, kasa, soğutucu, fan; parametrik boyut | Her parça ölçüden üretilir; ekran görüntüsü kontrolü | 20–30 sa |
| 3 | Katman A verisinin ilk dilimi: AM4, AM5, LGA1200, LGA1700, LGA1851; güncel GPU'lar | ≥ 150 CPU, ≥ 80 GPU, kaynaklı; şema testleri geçer | 20–30 sa |
| 4 | Uyumluluk motoru (22 kural) | Her kural için ≥ 1 test; `why` metni TR + EN | 10–15 sa |
| 5 | Sürükle-bırak, yakalama, kablolar, rehberli 25 adım, sökme modu | Tam kurulum ve tam sökme uçtan uca Playwright testi geçer | 30–45 sa |
| 6 | POST, debug LED, bip kodu, UEFI ekranları, ayar → model bağlantısı | XMP, TPM, CSM, önyükleme sırası testleri | 20–30 sa |
| 7 | Performans modeli + kalibrasyon + benchmark ekranları | Kalibrasyon setinde ortalama sapma hedefi ≤ %10 (PROPOSED); sapma sitede gösterilir | 30–45 sa |
| 8 | Kurs (51 ders), arıza laboratuvarı, görevler | Her ders adımı otomatik kontrolle tamamlanır | 30–40 sa |
| 9 | Katman A tamamlama (2016–2026 tüm masaüstü modelleri) | Kapsam listesine göre eksik model sayısı 0 | 20–30 sa |
| 10 | Katman B (2006–2015): DDR2/DDR3, LGA775–LGA1151, AM2–AM3+, FM1/FM2 | Aynı testler; metin BIOS teması | 30–40 sa |
| 11 | Telefon uyumu, erişilebilirlik, A4 PDF, performans optimizasyonu | Playwright denetimi: adsız düğme 0, etiketsiz giriş 0; orta telefonda ≥ 30 FPS sahne | 10–15 sa |

Toplam tahmin: 230–335 saat (ASSUMED). Her faz kendi başına yayınlanabilir.

İlk yayınlanabilir sürüm (MVP): Faz 0–6 + Faz 7'nin CPU/GPU kısmı + Faz 8'in Bölüm 3–5 dersleri.

---

## 12. Riskler

| Risk | Etki | Önlem |
|---|---|---|
| Veri hacmi ve doğrulama yükü | Gecikme | Katmanlı kapsam; önce soket ailesi dilimleri |
| Toplu veri sitelerinin lisansı | Yasal | Faz 0'da okunur; elle girilen kaynaklı veri |
| Performans modelinin yanlış güven vermesi | Yanlış karar | "Model tahmini" etiketi, sapma gösterimi |
| Telefonda 3D performans | Kötü deneyim | Düşük detay modu, örnekleme sayısı ayarı |
| Bu oturumun ağının üretici sitelerine kapalı olması | Faz 0 bloklanır | gearsgears'ta yaşandı (OPEN). Önce ağ izni kontrol edilir. |
| Kapsam şişmesi (dizüstü, sunucu, Mac) | Gecikme | Kapsam dışı (Bölüm 13) |

---

## 13. Kapsam dışı (v1)

- Dizüstü bilgisayar, sunucu (Xeon/EPYC çoklu soket), Mac.
- Canlı fiyat ve mağaza bağlantısı.
- Gerçek işletim sistemi emülasyonu. İşletim sistemi kurulumu simülasyondur. (ibmpc'deki v86 yaklaşımı modern sistemleri taşımaz.)
- Gerçek hız aşırtma kararlılık testi.

---

## 14. Açık sorular

v0.1 soruları kapandı (v0.2 kararları).

1. ~~`data/` lisansı~~: CC BY-SA 4.0 (Kaan, 2026-12-09, CONFIRMED). `data/LICENSE.md`.
2. AMD ve Intel kullanım koşulları otomatik okunamadı. Elle okunmalı.

---

## 15. Eksikler ve yapım planı (2026-12-10)

Yöntem: §4–§11 hedefleri v0.13.0 koduyla karşılaştırıldı. Sayılar koddan ve veriden okundu (CONFIRMED). Süreler yoktur; büyüklük S/M/L tahmindir (ASSUMED).

### 15.1 Eksikler

**A. Görsel öğretim (Kaan'ın önceliği)**

| Alan | Var | Eksik |
|---|---|---|
| 3B parça tanıtımı | 4 parça: SSD, ekran kartı, işlemci, bellek | Anakart, güç kaynağı, hava soğutucu, AIO sıvı soğutucu, kasa fanı, HDD, SATA SSD, kasa, monitör, klavye ve fare, kablolar, termal macun |
| Ana 3B sahne | Masa, mat, anakart; tıklayınca parça belirir | Kasa yok. Parçalar hareketle yerine inmiyor. Mandal, CPU kolu, M.2 vidası animasyonu yok. Kablo yok. |
| Rehberli toplama (§6.3) | 25 adımın 10'u (1, 3–7, 11, 12, 15 ve hazırlık) | Adım 8–10 (kasa, ayakçık, anakartı vidalama), 13–14 (SATA, kasa fanları), 16–20 (ARGB, kablo düzeni, monitör, çevre birimleri, şalter); 21–25 akışa bağlı değil (POST, BIOS ve benchmark ayrı ekranda) |
| Etkileşim (§6.2) | Tıklayarak takma | Sürükle-bırak, yakalama, yönlü yuva, telefonda dokun-yerleştir |
| 3B monitör | Yok | BIOS ve benchmark ekranı 3B monitörde değil, düz katmanda |
| Kurs (§9) | 51 dersin 8'i; metin + 3B düğmesi | 43 ders; derslerin "izle" animasyonu (kamera turu, parça hareketi) |
| Arıza örnekleri | 10 örnek, metinle | Arıza 3B sahnede görünmüyor (ör. kalkık RAM, boş EPS girişi) |
| Serbest mod (§6.5), yükseltme senaryoları (§6.4) | Yok | İkisi de |
| Dönemler | 5 kart; 1981, 1984 ve 2006 IBM PC projesine bağlı | 1995–2005 için ders ve görsel yok |

**B. Veri**

| Alan | Var | Eksik |
|---|---|---|
| İşlemci | 451: AM4 112 (13 Athlon dahil, v0.31), AM5 49, LGA1151 113, LGA1200 69, LGA1700 86, LGA1851 22 (v0.30). Yerel grafik (iGPU) değeri: AMD 76/76, Intel 120/236 | Threadripper (HEDT: kapsam dışı). Intel iGPU değeri olmayan 116 model: Wikipedia listesinde satırı yok (9., 10., 13., 14. nesil, Arrow Lake) |
| Ekran kartı | 152 (2016-05'ten): AMD bellek sürümleri ayrı kayıt (v0.32); güç fişi türü (RTX 50 SOURCED, diğerleri ASSUMED kural); yerel grafik işlemci kaydında (v0.31) | Ortak (partner) kartların fiş ve uzunluk farkları |
| Yonga seti | 62: + Intel 100/200/300 (LGA1151) ve 400/500 (LGA1200) serisi (v0.30) | İş istasyonu C2xx/W4xx/W5xx (Xeon katalogda yok) |
| Anakart | Yonga seti + form faktörden üretilen genel kart; sınıf değerleri (M.2, SATA, fan, ARGB/RGB, görüntü çıkışı) arayüzde görünür (v0.33). SATA üst sınırı yonga setinden (SOURCED); PCIe 3.0 hattı olmayan yonga setinde M.2 yok (ASSUMED kural) | Gerçek ürün kartları yok (bilerek: sınıf yeter). Bilinen sınır: 3B kartta her zaman bir M.2 yuvası çizilir, M.2'siz eski kartlarda da |
| Depolama, monitör, kasa fanı, kablo, genişleme kartı, işletim sistemi | Yok | Sınıf verisi |
| Katman B (2006–2015) | Yok | Tamamı |
| Oyun FPS ve kalibrasyon | Yok | Lisansı uygun ölçüm kaynağı (ENGEL: kaynak bulunmadı) |
| AMD ve Intel kullanım koşulları | Okunamadı | Elle okunmalı (OPEN) |

**C. Uyumluluk kuralları (§5)**

22 kuraldan 13'ü tam: 1, 2, 4, 5, 6, 7, 9, 10, 11, 12, 13, 17 ve 8'in soğutucu kısmı. Kural 3 (BIOS sürümü) ve 20 (Windows 11) yalnız BIOS ekranında var, kural panelinde yok. Eksik: 8'in bellek yüksekliği kısmı, 14 (soğutucu montaj kiti), 15 (M.2 paylaşımı), 16 (PCIe paylaşımı), 18 (monitör girişi ve kablo), 19 (kablo bant genişliği), 21 (fan başlığı sayısı), 22 (ARGB 5 V / RGB 12 V). Kurallar 3B'de ilgili parçayı göstermiyor.

**D. BIOS (§7)**: EZ modu, 3B monitörde gösterim, canlı sıcaklık ve fan eğrisi, üç dönem teması, ayarların kalıcılığı, kararsız XMP çökmesi eksik.

**E. Benchmark (§8)**: Kalibrasyon, oyun FPS, darboğaz, güç, ısı ve gürültü, depolama testi, 3B grafik test sahnesi eksik.

**F. Genel**: Telefon sayfa düzeni (yan panel sahneyi daraltıyor), erişilebilirlik denetimi, düşük detay modu, toplanan PC'yi saklama ve paylaşım bağlantısı, A4 PDF kontrol listesi eksik.

### 15.2 Yapım planı

Sıra Kaan'ın v0.13.0 kararına göre: önce görsel öğretim, sonra veri ve kurallar. Her sürüm `main`'e gönderilir ve yayınlanır.

| Sürüm | İş | Bitti sayılır (görsel kabul) | Büyüklük |
|---|---|---|---|
| 0.14 | 3B tanıtım: anakart, güç kaynağı, kule soğutucu, AIO, kasa fanı, HDD (dönen plak, hareket eden kafa), SATA SSD, monitör; termal macun sürme animasyonu | 12 parça tanıtımda; her birinde ayırma ve "çalışırken göster" | L |
| 0.15 | 3B kasa: orta kule, yan kapak açılır; ayakçık, G/Ç kalkanı, güç kaynağı ve fan yerleri; anakart kasaya iner | Anakart kasada; kapak açılıp kapanır | L |
| 0.16 | Animasyonlu takma: parça yukarıdan süzülüp yuvaya oturur; RAM mandalı, CPU kolu, M.2 vidası, PCIe mandalı hareket eder. Rehber 25 adıma çıkar (kasa adımları dahil). Sürükle-bırak isteğe bağlı. | 25 adım uçtan uca oynar | L |
| 0.17 | Kablolar: 24 pin, EPS, PCIe, SATA, ön panel, fan, ARGB; eğri kablolar; ön panel pin haritası animasyonu | Tüm kablolar kendi girişine gider | M |
| 0.18 | 3B monitör ve açılış zinciri: güç düğmesi → debug LED kartta yanar → POST ve BIOS monitörde. Arıza örnekleri 3B sahnede görünür. | Bilgisayar 3B sahnede açılır | M |
| 0.19 | Kurs "izle" dersleri: kamera turu + animasyon. Önce Bölüm 1, 3 ve 4 (18 ders), sonra kalanlar | 51 ders | L |
| 0.20 | Kalan kurallar (8 bellek yüksekliği, 14, 15, 16, 18–22); temsilci anakart sınıfları; monitör ve kablo sınıfları; kural uyarısı 3B'de parçayı kırmızı gösterir | 22 kural, her biri 3B'de görünür | M |
| 0.21 | Veri: Intel LGA1151 ve LGA1200 işlemcileri ve yonga setleri; entegre grafik; GPU varyantları | Katman A'da soket boşluğu yok | M |
| 0.22 | Serbest mod; yükseltme senaryoları ("GPU'yu değiştir", "HDD'den SSD'ye geç"; puan yok); toplanan PC'yi saklama ve paylaşım bağlantısı | Senaryo uçtan uca oynar | M |
| 0.23 | Telefon düzeni, erişilebilirlik, düşük detay modu, A4 kontrol listesi PDF | 390 px'te sahne tam genişlik; adsız düğme 0 | M |
| 0.24+ | Katman B (2006–2015); 1995–2005 dönem görselleri; benchmark kalibrasyonu ve oyun FPS (kaynak bulunursa) | §11 kabul ölçütleri | L |

Engeller: oyun FPS ve kalibrasyon için lisansı uygun ölçüm kaynağı yok. AMD ve Intel koşulları elle okunmalı. Wikipedia sık 429 verir; veri sürümleri yavaş ilerleyebilir.

---

## 16. v1.0 kabul durumu (2026-12-10)

Tanım (Kaan'ın "v1.0'a kadar devam et" isteği ile): v1.0 = Katman A (2015/2016–2026) tam ve her şey görsel. Katman B, kalibrasyon ve oyun FPS v1.x'e taşındı, çünkü engelleri bu oturumda çözülemez. Kanıt: `npm test` 152 test, `npm run e2e` 11 denetim, `npm run build`; hepsi geçti (CONFIRMED, v0.34.0).

| Faz (§11) | Durum | Kanıt veya engel |
|---|---|---|
| 0 Veri kaynakları, şema | Kısmen | Şema testleri geçer. AMD ve Intel kullanım koşulları okunamadı (OPEN): bu yüzden üretici verisi kullanılmaz, yalnız Wikipedia (CC BY-SA 4.0) ve NVIDIA bağlantısı. |
| 1 İskelet | Bitti | Vite + TS + Three.js + Vitest; Pages `main` dalından yayınlanır. |
| 2 3B kit | Bitti | 18 parça yakından + ATX dönemi kartı ve güç fişleri; ana sahnede kasa, kablolar, monitör. |
| 3 Katman A ilk dilim | Bitti | 451 işlemci (hedef ≥ 150), 152 ekran kartı (hedef ≥ 80), 62 yonga seti. |
| 4 Uyumluluk motoru | Bitti | §5'in 22 kuralı 26 kural işlevinde; her işlevin testi var; metinler TR + EN; 3B'de kırmızı. |
| 5 Toplama ve sökme | Bitti | Rehberli tam kurulum ve tam sökme e2e'de geçer. Sürükle-bırak yok: tıkla-yerleştir seçildi (telefonda daha kolay). |
| 6 POST ve BIOS | Bitti | POST, debug LED, bip, EZ/gelişmiş/metin teması, XMP, TPM, CSM, önyükleme sırası testleri. |
| 7 Performans ve kalibrasyon | Kısmen, ENGEL | Kuramsal model ve benchmark ekranı var, "model tahmini" etiketli. Kalibrasyon ve oyun FPS: lisansı uygun ölçüm kaynağı yok → v1.x. |
| 8 Kurs | Bitti (değişti) | 55 ders, 10 bölüm, ▶ ile 3B'de oynar. Kaan'ın kararı (2026-12-09): sınav ve otomatik kontrol yok; ders izlenir ve uygulamada denenir. |
| 9 Katman A tamamlama | Bitti, sınırlarla | Soket boşluğu yok (AM4, AM5, LGA1151, LGA1200, LGA1700, LGA1851). Kapsam dışı: Threadripper/HEDT, iş istasyonu yonga setleri. Wikipedia tablosunda eksik hücreli birkaç model atlandı (araç çıktısında SKIPPED). Intel iGPU değeri 120/236 modelde. |
| 10 Katman B (2006–2015) | v1.x'e taşındı | Büyük veri işi; Wikipedia sık 429 veriyor. Dönemler katmanı ve ATX dönemi 3B kartı bu yılları görsel olarak tanıtıyor. |
| 11 Telefon, erişilebilirlik, A4 | Bitti, bir ölçüt UNKNOWN | 390 px'te adsız düğme 0, etiketsiz giriş 0, yana kayma yok; A4 kontrol listesi ve PDF. Orta telefonda ≥ 30 FPS: gerçek telefonda ölçülmedi (UNKNOWN); yazılım çizimde düşük detay 60 sayfa karesi. |

**v1.x sırası (PLANNED):** 1) Katman B verisi, soket soket (LGA775, AM2/AM3, LGA1155/1150, FM1/FM2; DDR2/DDR3). 2) Kaynak bulunursa kalibrasyon ve oyun FPS. 3) Gerçek telefonda FPS ölçümü (Kaan'ın telefonunda). 4) AMD ve Intel koşulları elle okunduktan sonra üretici verisi.
