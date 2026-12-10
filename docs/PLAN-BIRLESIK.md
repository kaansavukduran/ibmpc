# Birleşik müze planı: ibmpc + Terminal Kadıköy + PC Topla + GearsGears

Sürüm 0.1 · 2026-12-10 · Sahibi: Kaan · Yazan: Claude (plan, uygulama Kaan'ın 'onay bekleme, devam et' yetkisiyle)

## 1. Amaç

Dört ayrı öğretim sitesini tek bir müzede birleştirmek:

- **Ziyaretçi açısından:** tek adres, tek dil ayarı, tek görünüm, tek ilerleme ve rozet sistemi.
- **Zaman çizgisi:** kaldıraçtan (GearsGears) IBM PC'ye, terminale (Terminal Kadıköy) ve bugünün PC'sini toplamaya (PC Topla) kadar kesintisiz.
- **Yazılım açısından:** tek depo, tek derleme, tek CI, tek 3D kiti, tek test zinciri.
- **Ölçüt:** bir ziyaretçi müzede Pascaline'den Panther Lake'e yürürken hiçbir yerde başka bir siteye geçtiğini hissetmez. Her uygulamanın bugünkü bütün özellikleri ve testleri yeni yerinde de çalışır.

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
| B5.5 | Eski adresler: her eski sitede 'Müzeye taşındı' notu (Kaan'ın kararıyla, bölüm 9) | Not eski depoda Kaan tarafından ya da yetki verilirse yayınlanır |

## 6. Sıra ve bağımlılıklar

```
B1 (3D fizik) ─────────────► (bağımsız, hemen)
B0 (ortak altyapı) ─► B2 (Terminal) ─► B3 (PC Topla) ─► B4 (GearsGears)
                              B5 her aşamanın sonunda
```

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
| B0.6 | Bitti | `terminal.html`, `pc-topla.html`, `disliler.html` iskelet ("Hazırlanıyor") + vite girişleri; a11y taramasında |

## Değişiklik geçmişi

- 0.1 · 2026-12-10 · İlk plan.
  - Kaynak: üç deponun incelemesi (pctopla 23fbcbd, gearsgears d5a182c, terminalkadikoy 640a7b9) ve ibmpc 4.5.
  - 3D fizik denetiminin ilk sonucu.
- 0.2 · 2026-12-10 · B1 (B1.6 hariç) ve B0 bitti; gerçek ilerleme tablosu güncellendi.
