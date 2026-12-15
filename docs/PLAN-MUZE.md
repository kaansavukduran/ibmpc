# Bilgisayar Müzesi · Kronolojik Simülatör, Kurs ve Sandbox Planı

Sürüm: 0.1 · Tarih: 2026-12-09 · Durum: PLAN (hiçbir madde henüz uygulanmadı)
Kaynak depo: `kaansavukduran/ibmpc` (bu plan burada yaşar). Yardımcı depo: `kaansavukduran/terminalkadikoy` (yalnız okundu).

---

## 1. Amaç

Kaan'ın listesindeki her cihazı (1972 Odyssey → 2026) IBM PC 5150'de yapılan düzeyde tanıtmak ve öğretmek:

- 3D model,
- içini açma ve parça turu,
- parçaları söküp takma,
- açma/kapama ve gerçek açılış sırası,
- BIOS / ROM / firmware,
- komut satırı (terminal, kabuk),
- masaüstü (grafik arayüz),
- sıfırdan kurs,
- serbest kullanım ve sandbox.

Başarı cümlesi: Sıfır bilgiyle gelen biri, zaman çizelgesinde bir cihaz seçer, onu açar, içini tanır, kullanır ve kursun sonunda gerçeğinin başına oturduğunda ne yapacağını bilir.

## 2. Mevcut durum (gözlenen)

| Varlık | Ne var | Kanıt |
|---|---|---|
| IBM PC 5150 (bu depo) | 3D model, v86 + FreeDOS, 32 derslik kurs, kullanım modu, donanım turu (13 parça), parça sökme/takma ve sonuçları, telefon uyumu, GitHub Pages | `src/`, son yayın 515ca53 başarılı |
| Terminal Kadıköy | bash, zsh, sh (dash), fish, PowerShell 7 / 5.1 ve cmd simülatörleri. Bellek içi dosya sistemi, ~100 komut. Gerçek kabuklarla eşlik testleri. 14+ terminal görünümü, less ve nano. Ders motoru (6 adım türü), TR + EN, MIT, TypeScript | `src/shell`, `src/pwsh`, `src/cmd`, `src/fish`, `src/term`, `src/lessons`, `tests/` |

Kullanıcı listesindeki 2025-2026 maddeleri (Switch 2 satışları, iPhone 18 Pro / Duo, PS6 ertelemesi, Panther Lake) bu planda **KULLANICI VERDİ** etiketiyle durur. İçeriğe girmeden önce resmî kaynakla doğrulanacak (iş paketi K3).

## 3. Temel karar: üç gerçeklik seviyesi

Her cihaz aynı derinlikte "gerçek" çalıştırılamaz. Sebep teknik ve yasal.

- **Teknik:** Bir iPhone ya da PS5 tarayıcıda emüle edilemez.
- **Yasal:** Apple, Microsoft, Nintendo ve Sony ROM'ları ile işletim sistemleri telif altında. Bunları sitede yayınlayamayız.

Bu yüzden her cihaz bir seviye alır ve bu seviye arayüzde dürüstçe gösterilir.

| Seviye | Anlamı | Yazılım kaynağı |
|---|---|---|
| **A · Gerçek emülasyon** | Gerçek CPU emüle edilir, gerçek (özgür) yazılım çalışır | Özgür ya da dağıtım izni olan ROM ve işletim sistemleri |
| **B · Gerçek emülasyon, senin dosyanla** | Emülatör hazır. ROM veya disk görüntüsünü kullanıcı kendi cihazından yükler, dosya tarayıcıda kalır. Yüklenmezse cihaz C seviyesinde çalışır | Kullanıcının kendi kopyası |
| **C · Öğretici simülasyon** | Cihazın arayüzü ve davranışı özgün çizimle canlandırılır. Kurs ve sandbox çalışır, gerçek kod çalışmaz | Bizim yazdığımız simülasyon |

Kurallar:

- C seviyesi arayüzler "esinlenilmiş" çizilir: düzen ve davranış doğru, logo ve ikonlar birebir kopya değil.
- Oyun yok: ticari oyunlar hiçbir seviyede bulunmaz. Konsollarda yalnız özgür lisanslı homebrew veya kendi yazdığımız deneme programları çalışır.

## 4. Cihaz kataloğu (kronolojik)

Seviye önerileri PROPOSED. Lisans sütunu, yayından önce her cihaz için tekrar doğrulanacak (K2).

| # | Yıl | Cihaz | Seviye | Neyle çalışır | Öğrenilecek çekirdek beceri |
|---|---|---|---|---|---|
| 1 | 1972 | Magnavox Odyssey | C | Analog devre simülasyonu (CPU yok) | Yazılımsız oyun: devre, sinyal, ekran kaplaması |
| 2 | 1975 | Altair 8800 | A | Kendi 8080 çekirdeğimiz + ön panel. CP/M (Lineo/Caldera izni, K2) | Anahtarlarla bellek yazmak, ikili sayı, ilk program |
| 3 | 1977 | Apple II | B (yoksa C) | Kendi 6502 çekirdeği, kullanıcı ROM'u | ROM'daki BASIC, kaset/disket |
| 3 | 1977 | Commodore PET | B (yoksa C) | 6502, kullanıcı ROM'u | BASIC, PETSCII |
| 3 | 1977 | TRS-80 | B (yoksa C) | Kendi Z80 çekirdeği, kullanıcı ROM'u | Level II BASIC |
| 4 | 1977 | Atari 2600 | A (homebrew) | 6507 + TIA, özgür homebrew | Kartuş, "ışın kovalamak" |
| 5 | 1981 | **IBM PC 5150** | **A · YAPILDI** | v86 + FreeDOS | DOS, disket, BIOS, parçalar |
| 6 | 1982 | Commodore 64 | A | 6510 + VIC-II/SID. MEGA65 OpenROMs (özgür yedek ROM) | BASIC, LOAD"*",8, sprite |
| 6 | 1982 | ZX Spectrum | A | Z80. Amstrad'ın emülatör dağıtım izni (K2) | Tek tuş komutlar, kaset yükleme |
| 7 | 1983 | Motorola DynaTAC | C | Durum makinesi simülasyonu | Hücresel ağ, pil, sadece arama |
| 8 | 1983/85 | Famicom / NES | A (homebrew) | 6502 türevi + PPU, homebrew | Kartuş, mapper, kontrolcü |
| 9 | 1984 | Apple Macintosh 128K | B (yoksa C) | 68000 çekirdeği, kullanıcı ROM'u ve sistem diski | Fare, pencere, masaüstü metaforu |
| 10 | 1985 | Amiga | A | 68000 emülatörü + AROS ROM (özgür) | Çoklu görev, Workbench, CLI |
| 10 | 1985 | Atari ST | A | 68000 + EmuTOS (GPL, özgür) | GEM masaüstü, MIDI |
| 10 | 1985 | Windows 1.0 | B (yoksa C) | v86, kullanıcı disk görüntüsü | DOS üstünde ilk Windows |
| 11 | 1989 | Game Boy | A (homebrew) | SM83 çekirdeği, homebrew | El konsolu, pil, kartuş |
| 12 | 1989 | GRiDPad | C | Kalem girişi simülasyonu (DOS kısmı v86 + FreeDOS olabilir) | Kalemle form doldurma |
| 13 | 1990 | 386 PC + Windows 3.0 | A (PC) + B (Windows) | v86 + FreeDOS. Windows kullanıcı görüntüsü | BIOS kurulum ekranı, CONFIG.SYS, bellek yönetimi |
| 14 | 1991 | Linux | A | v86 + küçük Linux görüntüsü. Ders tarafında Terminal Kadıköy bash motoru | Kabuk, dosya sistemi, izinler |
| 15 | 1993 | Apple Newton | C | Simülasyon | El yazısı tanıma, PDA |
| 16 | 1993 | Pentium PC | A | v86 (Pentium seviyesinde) + FreeDOS / ReactOS / KolibriOS | Önbellek, PCI, ilk "modern" PC |
| 17 | 1994 | IBM Simon | C | Simülasyon | İlk dokunmatik telefon |
| 18 | 1994 | PlayStation | C (B ileri aşamada) | Simülasyon. İleride özgür OpenBIOS ile emülasyon araştırılır | CD'den yükleme, hafıza kartı |
| 19 | 1995 | Windows 95 | B (yoksa C) | v86, kullanıcı görüntüsü. Ders tarafında cmd motoru | Başlat menüsü, kurulum, sürücüler |
| 20 | 1996 | Palm Pilot, Nokia 9000 | C | Simülasyon | Graffiti yazısı, senkronizasyon, e-posta |
| 21 | 2000 | PlayStation 2 | C | Simülasyon | DVD, Emotion Engine kavramı |
| 22 | 2001 | Windows XP, Mac OS X | C (XP için B denenir) | Masaüstü simülasyonu. Terminal Kadıköy zsh/cmd motorları | Modern masaüstü, kullanıcı hesapları |
| 23 | 2001 | Xbox | C | Simülasyon | "Konsol aslında kapalı bir PC" |
| 24 | 2002 | Tablet PC | C | Simülasyon | Kalem + Windows |
| 25 | 2003 | Athlon 64 | C (kavram) | 32 ↔ 64 bit görselleştirmesi | Adres alanı, 4 GB sınırı |
| 26 | 2006 | Intel Core | C (kavram) | Çok çekirdek simülasyonu | Çekirdek, iş parçacığı |
| 27 | 2007 | iPhone | C | Dokunmatik arayüz simülasyonu | Çoklu dokunuş, uygulama modeli |
| 28 | 2008 | HTC Dream (Android) | C | Simülasyon | Android, Play Store, izinler |
| 29 | 2010 | iPad | C | Simülasyon | Tablet kullanımı |
| 30 | 2013 | PS4, Xbox One | C | Simülasyon | x86 konsollar, güncellemeler |
| 31 | 2015 | Windows 10 | C | Masaüstü simülasyonu + PowerShell 5.1 ve cmd motorları | Ayarlar, güncelleme, PowerShell |
| 32 | 2017 | Nintendo Switch | C | Simülasyon | Hibrit konsol, ARM |
| 33 | 2020 | Apple M1 Mac | C | Simülasyon + zsh motoru | ARM Mac, Rosetta kavramı |
| 34 | 2020 | PS5, Xbox Series | C | Simülasyon | SSD'nin oyunlara etkisi |
| 35 | 2021 | Windows 11, M1 iPad Pro | C | Simülasyon + PowerShell 7 motoru, UEFI / Secure Boot / TPM | Modern kurulum, UEFI |
| 36 | 2022 | Steam Deck | C | Simülasyon + bash/fish motorları (SteamOS masaüstü modu) | El PC'si, Linux masaüstü |
| 37 | 2024 | Copilot+ PC | C | Simülasyon | NPU kavramı |
| 38 | 2025 | Switch 2, Windows 10 destek sonu | C | Simülasyon | Destek döngüsü, güvenlik güncellemesi |
| 39-41 | 2026 | Panther Lake, iPhone 18 Pro / Duo, konsol durumu | C | Simülasyon | Güncel donanım. İçerik doğrulandıktan sonra (K3) |

Önerilen eklemeler (PROPOSED, Kaan onaylarsa):

- 1973 Xerox Alto: grafik arayüzün atası. Sistem yazılımı müze tarafından açıldı, K2 ile doğrulanacak.
- 1984 IBM PC/AT: ilk CMOS ayar ekranı, BIOS kurulum dersine köprü.

## 5. Her cihazın paketi (kabul ölçütü)

IBM PC'de ne varsa her cihaz için aynı liste. Seviye izin verdiği kadarı dolar.

| Bileşen | Kabul ölçütü (gözlenebilir) |
|---|---|
| 3D model | Kendi çizimimiz, prosedürel. Telefonda 30 fps'nin altına düşmez. Kasa/kapak açılır |
| Parça turu | Cihazın gerçek ana parçaları. Her parça için ad, bir cümle görev ve bir benzetme |
| Söküp takma | Sökülebilir parçalar masaya iner. Eksik parçayla açınca gerçekteki sonuç görülür |
| Açılış | Gerçek açılış sırası: güç → ROM/BIOS/firmware → yükleyici → sistem |
| Firmware / BIOS | Seviyeye göre gerçek ROM ya da öğretici simülasyon. Ayar ekranı olan dönemlerde gezilebilir ayar ekranı |
| Komut satırı | Dönemin gerçek kabuğu (A/B) ya da Terminal Kadıköy motoru (C) |
| Masaüstü | Grafik arayüzü olan cihazlarda kullanılabilir masaüstü: pencere aç, dosya taşı, program çalıştır |
| Kurs | Sıfırdan, adım adım, adım denetimli. Sonunda "gerçeğinde ne yaparsın" kontrol listesi |
| Serbest kullanım | Kurs olmadan cihazı kullanmak. Dosyalar tarayıcıda kalır |
| Dürüstlük etiketi | Ekranda seviye rozeti: "Gerçek emülasyon" / "Senin dosyanla" / "Öğretici simülasyon" |

Bir cihaz ancak bu tablo seviyesine göre dolu, testleri geçmiş ve telefonda denenmişse **KABUL EDİLDİ** sayılır.

## 6. Ortak sistemler

| Kimlik | Sistem | İçerik | Terminal Kadıköy'den gelen |
|---|---|---|---|
| O1 | Zaman çizelgesi ana ekranı | 1972 → 2026 kaydırılabilir şerit. Cihaz kartı, seviye rozeti, ilerleme | - |
| O2 | Makine çekirdeği | Her cihaz için aynı arayüz: `model`, `parts`, `boot`, `emulator` veya `sim`, `lessons`. Tembel yükleme: bir cihaz açılınca yalnız onun kodu iner | - |
| O3 | Kurs motoru | Mevcut tutor ile Terminal Kadıköy ders motoru birleşir (6 adım türü, TR + EN) | `src/lessons/engine.ts`, `types.ts` |
| O4 | Terminal katmanı | bash, zsh, sh, fish, PowerShell 7 / 5.1 ve cmd motorları. Terminal görünümleri, less ve nano | `src/shell`, `src/pwsh`, `src/cmd`, `src/fish`, `src/term` |
| O5 | Masaüstü çatısı | Pencere yöneticisi: sürükleme, odak, küçültme, dosya gezgini, ayarlar. Her dönem kendi teması | - |
| O6 | Firmware / BIOS laboratuvarı | ROM monitörleri, BIOS POST, 286-486 CMOS ayar ekranı, açılış sırası, UEFI ve Secure Boot | - |
| O7 | CPU penceresi | Kendi 8080 / Z80 / 6502 çekirdeklerimizde yazmaç ve bellek canlı izlenir, adım adım çalıştırılır | - |
| O8 | Depolama | IndexedDB, disk ve ROM içe/dışa aktarma (IBM PC'deki `storage.js` genellenir) | `src/ui/store.ts` |
| O9 | i18n | TR + EN | `src/i18n.ts` |

## 7. Sandbox

| Kimlik | Sandbox | Ne yapılır | Kabul ölçütü |
|---|---|---|---|
| S1 | Parça laboratuvarı | Her cihazda parçayı sök, tak, başka uyumlu parçayla değiştir (ör. IBM PC'ye 640 KB RAM, CGA yerine MDA). Sonuç gerçek davranışla uyumlu | Her cihazda en az 3 anlamlı değişiklik ve doğru sonuç |
| S2 | PC toplama | Dönem seçilir (1981, 1993, 2006, 2026). Uyumluluk kurallarıyla anakart, CPU, RAM, ekran kartı, depolama ve güç kaynağı seçilir. Kuralda soket, yuva, güç ve bellek türü var. Toplanan makine açılır | Uyumsuz seçim nedeniyle reddedilir. Uyumlu makine çalışır |
| S3 | BIOS / UEFI kurcalama | Açılış sırası, saat, disk ayarı, Secure Boot. Yanlış ayarın sonucu görülür (ör. açılış diski yanlış → "No boot device") | Her ayarın sonucu gösterilir, "varsayılana dön" çalışır |
| S4 | Serbest terminal | Herhangi bir dönemin kabuğu açılır. Dosyalar kalıcıdır | Terminal Kadıköy eşlik testleri birleşik projede de geçer |
| S5 | Zaman yolculuğu | Aynı görev (dosya kopyala, program çalıştır) farklı dönemlerde yapılır ve karşılaştırılır | 5 görev × en az 5 dönem |
| S6 | Kendi programın | 8080 / 6502 / Z80 ve x86 DOS için küçük derleyici ya da BASIC ile program yazılır ve çalıştırılır | Örnek programlar çalışır |

## 8. Kurs mimarisi

1. **Cihaz kursları:** Her cihazın kendi müfredatı. Seviye A/B için gerçek görevler, C için simülasyon görevleri.
2. **Kavram yolları** (cihazları kesen dersler), her biri 5-8 cihazdan geçer:
   - Açılış: ROM → BIOS → UEFI.
   - Komut satırı: ön panel anahtarı → BASIC → DOS → bash / PowerShell.
   - Grafik arayüz: Alto → Mac → Windows 95 → iPhone.
   - Depolama: kaset → disket → sabit disk → SSD.
   - İşlemci: 8080 → 8088 → Pentium → çok çekirdek → ARM → NPU.
3. **Ustalık rozetleri:** "Gerçek 5150'yi kullanabilirim", "Bir PC toplayabilirim", "BIOS'ta açılış sırasını değiştirebilirim" gibi. Her biri kapalı kitap bir sınav görevine bağlıdır.

## 9. Aşamalar ve iş paketleri

Büyüklük birimi: **1 IBM = IBM PC 5150'ye şimdiye kadar harcanan emek**. Bu bir göreli tahmindir, takvim sözü değildir. Takvim, ilk iki aşamanın gerçek süresi ölçüldükten sonra verilecek.

| Aşama | Kimlik | Çıktı | Önkoşul | Büyüklük (dayanak) | Bitiş kontrolü |
|---|---|---|---|---|---|
| **F0 Platform** | P1 | Makine çekirdeği (O2): IBM PC yeni yapıya taşınır | - | 0,5 IBM (mevcut kodun bölünmesi) | IBM PC'nin bütün özellikleri ve 32 dersi çalışır, yayın başarılı |
| | P2 | Zaman çizelgesi ana ekranı (O1) | P1 | 0,2 IBM | Telefonda ve masaüstünde cihaz seçilir, IBM PC açılır |
| | P3 | Terminal Kadıköy motorlarının birleşmesi (O3, O4, O9) | P1 | 0,3 IBM (kod hazır, TS uyumu ve bağlama) | Eşlik testleri burada geçer. Bir IBM PC dersi bash motoruyla çalışır |
| **F1 Dikey kesit** | V1 | Altair 8800: kendi 8080 çekirdeği, ön panel, CPU penceresi (O7), kurs | P1-P3 | 0,6 IBM (küçük CPU, 3D basit) | 8080 doğrulama testleri (8080 exerciser) geçer. Ön panelle program girilir. Kurs biter |
| | V2 | ZX Spectrum: Z80 çekirdeği, BASIC kursu | V1 | 0,6 IBM | ZEXALL testi geçer. BASIC'te program yazılır |
| | KP1 | **Kontrol noktası:** gerçek süre ölçülür, tahminler düzeltilir, Kaan sırayı onaylar | V1, V2 | - | Plan güncellenir |
| **F2 8-bit dönem** | E1 | Commodore 64 (OpenROMs), Apple II, PET, TRS-80 (B/C) | KP1 | Her biri 0,5-0,8 IBM | Her cihaz bölüm 5 ölçütlerini geçer |
| | E2 | Atari 2600, NES, Game Boy (homebrew) | E1 içindeki 6502 | Her biri 0,6-1 IBM (grafik yongaları zor) | Homebrew test ROM'ları doğru görüntü verir |
| | E3 | Magnavox Odyssey, DynaTAC (C) | P1 | Her biri 0,2 IBM | Simülasyon ve kurs çalışır |
| **F3 Grafik arayüz dönemi** | G1 | 68000 çekirdeği: Atari ST (EmuTOS), Amiga (AROS), Mac 128K (B/C) | KP1 | 1-1,5 IBM (68000 büyük) | EmuTOS ve AROS masaüstüne açılır |
| | G2 | Masaüstü çatısı (O5) ve ilk C seviyesi masaüstü (Windows 1.0 / 3.0 öğretici) | P1 | 0,7 IBM | Pencere, dosya ve program görevleri çalışır |
| | G3 | BIOS laboratuvarı (O6) + 386 PC + S3 sandbox | P1 | 0,6 IBM | CMOS ayar ekranında açılış sırası değişir, sonucu görülür |
| **F4 90'lar** | N1 | Linux (v86), Pentium, Windows 95 (B/C) | G2, G3 | 1 IBM | Linux kabuğa açılır. Win95 öğretici masaüstü çalışır |
| | N2 | GRiDPad, Newton, Simon, Palm, Nokia 9000, PlayStation (C) | G2 | Her biri 0,2-0,4 IBM | Simülasyonlar ve kurslar çalışır |
| **F5 2000'ler** | X1 | XP, Mac OS X, Tablet PC, Athlon 64, Core, Xbox, PS2 | G2, P3 | 1,5 IBM | Masaüstleri ve kavram simülasyonları çalışır |
| | X2 | iPhone, Android, iPad (dokunmatik çatı) | G2 | 1 IBM | Dokunmatik görevler telefonda çalışır |
| **F6 Günümüz** | M1 | Windows 10/11 + UEFI, M1 Mac, Steam Deck, Copilot+, konsollar, 2025-2026 | X1, K3 | 1,5 IBM | Bölüm 5 ölçütleri |
| **Sandbox** | S1-S6 | Bölüm 7 | İlgili cihazlar | S1 her cihazla birlikte; S2 0,6 IBM; S5 0,3 IBM; S6 0,5 IBM | Bölüm 7 ölçütleri |
| **Kalite** | K1 | Otomatik testler: her cihaz açılır, kurs adımları çözülebilir, telefon ekran görüntüsü | Her aşama | Sürekli | CI yeşil |
| | K2 | Lisans denetimi: her ROM, işletim sistemi ve emülatör çekirdeği için lisans kaydı (`docs/LISANSLAR.md`) | Her cihazdan önce | Cihaz başına küçük | Kayıt resmî kaynağa bağlı |
| | K3 | Tarih ve teknik bilgi doğrulama: liste maddeleri resmî kaynakla karşılaştırılır, 2025-2026 maddeleri özellikle | İçerikten önce | Cihaz başına küçük | Her bilgi kaynak kartlı |

Toplam kaba büyüklük: 15-20 IBM. Bu çok büyük bir program. Aşamalı yayın şart: her aşama kendi başına kullanılabilir ve yayında olur.

## 10. Teknik kararlar

| Karar | Seçim | Gerekçe | Yeniden değerlendirme |
|---|---|---|---|
| Depo | Aynı depo (`ibmpc`) büyür. İleride ad değiştirilebilir | Yayın, ayarlar ve geçmiş korunur | Kaan yeni ad isterse |
| Dil | Yeni kod TypeScript. Mevcut JS kademeli geçer | Terminal Kadıköy TS. Büyük projede tip güvenliği | - |
| Terminal Kadıköy | Kaynak kodu `packages/terminal` altına alınır (git subtree). İki depo birbirinden haberli kalır | MIT, aynı sahip. Kod tekrar yazılmaz | Paket haline getirmek daha temizse |
| 8-bit CPU'lar | Kendi çekirdeklerimiz (8080, Z80, 6502, SM83) | Lisans temiz (MIT). CPU penceresi için yazmaçlara tam erişim. Bilinen doğrulama ROM'larıyla test edilebilir | Bir çekirdek doğrulama testini geçemezse |
| 16/32-bit | x86 için v86 (BSD). 68000 için MIT/BSD lisanslı çekirdek aranır, yoksa kendimiz yazarız | GPL çekirdek, sitenin tamamını GPL yapar | K2 sonucu |
| Yükleme | Her cihaz ayrı paket, tembel yükleme | 40 cihaz tek pakette telefonu öldürür | - |
| 3D | Three.js prosedürel modeller, ortak masa ve ışık | IBM PC'de kanıtlandı | Performans hedefi tutmazsa model sadeleşir |

## 11. Riskler

| Risk | Etki | Erken işaret | Karşılık |
|---|---|---|---|
| Kapsam çok büyük, hiçbir şey bitmez | Yüksek | F1 KP1'de tahminin iki katı süre | Dikey kesitlerle yayın. C seviyesi cihazlar hafif tutulur |
| Telif: ROM veya işletim sistemi yanlışlıkla yayınlanır | Yüksek (yasal) | K2 kaydı olmayan dosya | Kayıt olmadan dosya depoya girmez. B seviyesi yalnız kullanıcı dosyasıyla çalışır |
| GPL bulaşması | Orta | Bağımlılıkta GPL lisansı | K2 denetimi, kendi çekirdekler |
| Telefon performansı (40 cihaz, 3D, emülasyon) | Orta | IBM PC'de 3D + emülatör zaten zorlanıyordu (keskin ekran modu bu yüzden var) | Tembel yükleme, keskin ekran modu, cihaz başına bütçe |
| Emülasyon doğruluğu (TIA, PPU, 68000) | Orta | Test ROM'larında hata | Doğrulama ROM'ları, gerekirse C seviyesine düşmek |
| Bilgi hatası (tarih, teknik değer) | Orta | Kaynaksız cümle | K3: kaynak kartı olmayan bilgi kursa girmez |
| Kullanıcıyı yine yazıyla boğmak | Orta | IBM PC'de yaşandı | Tek kart, kısa adım, "Neden?" katlanır. Her yeni cihaz telefonda denenir |

## 12. Kaan'ın vereceği kararlar (varsayılanlarla)

1. **Site adı:** varsayılan "Bilgisayar Müzesi". Depo adı şimdilik `ibmpc`.
2. **İlk dikey kesit:** varsayılan Altair 8800 → ZX Spectrum (en sade gerçek emülasyon, lisans en temiz).
3. **B seviyesi (kullanıcının kendi ROM ve görüntüsü):** varsayılan EVET. Yüklenmezse cihaz C seviyesinde çalışır.
4. **Dil:** varsayılan TR + EN (Terminal Kadıköy gibi).
5. **Önerilen eklemeler:** Xerox Alto ve IBM PC/AT. Varsayılan EVET.

## 13. İlk uygulanabilir adım

P1: IBM PC kodunu "makine çekirdeği + IBM PC modülü" diye ayırmak. Hiçbir özellik değişmez. Mevcut testler ve telefon denemesi aynı sonucu vermeli.

## 14. Gerçek durum (2026-12-09)

| Kapsam | Durum | Not |
|---|---|---|
| Katalogdaki 50 cihaz | Hepsi açılıyor | 3D model, iç tur, parça sök/tak, açılış, ders. IBM PC gerçek emülasyon (v86); Altair, Spectrum, C64, Apple II, PET, TRS-80 kendi BASIC/8080 çekirdeğimizle; geri kalanı görsel simülasyon (Kaan'ın 'görsel olarak aynısı yeter' kararıyla) |
| Masaüstü dönemi | Bitti | BIOS/UEFI, DOS/Linux metin kabuğu, pencereli masaüstleri; terminaller Terminal Kadıköy motorlarıyla gerçekten çalışır |
| Cep cihazları | Bitti | DynaTAC, GRiDPad, Newton, Simon, Palm (Graffiti benzeri tanıyıcı), Nokia 9000, iPhone, HTC Dream, iPad, iPad Pro, iPhone 18 |
| Konsollar | Bitti | 11 konsol + Steam Deck; özgün mini oyunlar (Raket, Koşucu, Yıldız avcısı, Labirent, Yarış), hafıza kartı, yükleme süresi, dok |
| Sandbox | Bitti (S1-S6) | S2 PC toplama, S3 BIOS laboratuvarı, S4 serbest terminal (7 kabuk, kalıcı disk; Terminal Kadıköy eşlik testleri `tests/tk` 373/373), S5 zaman yolculuğu (5 görev × 6 dönem) `lab.html`'de. S1 her cihazdaki parça sökme ve değiştirmeyle (bkz. F6.4); S6 assembly ve BASIC'lerle |
| Xerox Alto, IBM PC/AT | Bitti | Alto portre ekran ve Smalltalk benzeri masaüstü; PC/AT 286 POST ve CMOS pili turu |
| İngilizce (i18n) | Bitti | TR/EN düğmesi; ana sayfa, katalog, oynatıcı, ders kartları ve 50 cihazın bütün dersleri (463 metin: adımlar, 'Neden?' açıklamaları, özetler) İngilizce. Donanım turu da İngilizce (720 metin). Atölye de İngilizce. Cihaz ekranlarının içi de İngilizce: BIOS/POST satırları, açılış mesajları, uygulama ve pencere adları, menüler, oyun ipuçları, telefon tarihi ve takvimi, yapay zekâ asistanının cevapları (İngilizce sorular da anlaşılır). Ekrana çizilen her metin `screen-en.js` sözlüğünden geçer (yaklaşık 270 sabit metin + 30 sayılı kalıp); 49 cihaz İngilizce modda taranıp kalan Türkçe metinler ayıklandı. Bilinçli olarak Türkçe kalanlar: kullanıcının yazdığı metinler, BASIC/DOS komut çıktıları (zaten İngilizce) ve Türkçe klavye harfleri |
| Gerçek emülasyon: ROM | Bitti (NES, Game Boy) | jsnes (Apache-2.0) ve gameboy-emulator (ISC). Müzenin kendi yazdığı demo ROM'lar (`tools/demo-nes.py`, `tools/demo-gb.py`) ve kullanıcının kendi ROM'u (dosya tarayıcıdan çıkmaz). İkisinde de ses var. Game Boy'da kütüphanenin kendi ses yolu GitHub Pages'te olmayan bir tarayıcı izni (SharedArrayBuffer) istediği için ses yongasının örnekleri müzenin kendi ses akışıyla çalınır; demo ROM'da A nota çalar. Game Boy'da MBC yok/MBC1/MBC3 kartuşlar |
| O7 CPU penceresi | Bitti (8080, 6502, SM83) | Altair'de üst çubukta 'CPU penceresi': A-L yazmaçları, PC, SP, bayraklar, sıradaki komutun açıklaması, 6 satır ayrıştırma (disassembly), bellek tablosu; Tek komut / Çalıştır / Durdur / RESET. Yeni ders: 'CPU penceresi: işlemcinin içi'. Z80 ve 6502 için pencere yok: o makinelerde işlemci çekirdeği değil BASIC yorumlayıcısı çalışıyor. NES'te de 'CPU penceresi': gerçek emülasyondaki 6502'nin yazmaçları (A, X, Y, PC, SP), bayrakları (N V D I Z C), sıradaki komutun açıklaması, 6 satır ayrıştırma, sıfır sayfa ve ROM; Tek komut / Bir kare / Çalıştır / Durdur. Değerler canlandırma değil, emülatörün işlemcisinden okunur. 151 belgelenmiş 6502 komutu tanınır. Yeni ders: 'CPU penceresi: 6502'nin içi'. Game Boy'da aynı pencere SM83 (8080/Z80 akrabası) için: A-L yazmaçları, Z N H CY bayrakları, çalışma belleği ve $FF40 donanım yazmaçları (LY satır sayacı dahil); 501 komut (CB önekliler dahil) tanınır; yeni ders |
| S6 Kendi programın | Bitti (8080, 6502 ve Z80 assembly; bkz. F5.x); BASIC'ler zaten vardı | CPU penceresinde 'Kendi programın: assembly': iki geçişli 8080 assembler (etiket, ORG, DB, DW, DS, EQU; 12h / 0x12 / 'c' sayıları), satır numaralı hata mesajı, 3 örnek (toplama, çarpma döngüsü, anahtar okuma). 244 belgelenmiş komutun hepsi ayrıştırıcıyla gidiş-dönüş testinden geçti. Yeni ders: 'Kendi programını yaz: assembly'. 6502/Z80 ve x86 DOS için derleyici yok |
| S1 Parça laboratuvarı | Bitti (43 cihaz) | Donanım turunda 🔁 'Başka uyumlu parçayla değiştir'; seçim tarayıcıda saklanır, cihaz açılışta takılı parçaya göre davranır. Altair: bellek 256 B / 1 KB / 4 KB / 64 KB (boş adres FF okur, yazılan kaybolur). PET: 4 / 8 / 32 KB (3071 / 7167 / 31743 BYTES FREE) ve BASIC 1.0 / 2.0 / 4.0 açılış yazısı. TRS-80: 4 / 16 / 48 KB ve Level I (WHAT? HOW? SORRY). Apple II: 16 / 32 / 48 KB ve Integer BASIC (> istemi, *** SYNTAX ERR). C64: siyah-beyaz TV (gri tonlar), hızlı yükleme kartuşu, Datasette. Spectrum: siyah-beyaz TV; üst bellek sökülünce 16K gibi davranır. BASIC'te bellek sınırı gerçek: dolunca ?OUT OF MEMORY. Ortak ders: 'Parça laboratuvarı: değiştir ve dene'. Spectrum'da yalnız 1 seçenek var (ölçüt 3). PC'ler (12 cihaz: IBM PC/AT, 386 Linux, Windows 1.0, 3.0, Pentium, Windows 95, XP, Tablet PC, Core 2 Duo, Athlon 64, Windows 10, 11): bellek, işlemci, disk/SSD seçenekleri POST ekranındaki satırları değiştirir; daha çok bellek sayımı uzatır; daha hızlı işlemci ve SSD işletim sisteminin açılışını kısaltır, HDD uzatır. Lehimli bellekli Copilot+ ve Panther Lake dizüstülerde bilerek yok. Konsollar (6): Atari 2600 TV TYPE anahtarı (renkli / B·W), Game Boy Pocket ekranı (gri, gerçek emülasyonda da), PS2 ağ adaptörü + disk, PS4 SSD yükseltmesi, Switch microSD / oyun kartı, Steam Deck NVMe / eMMC / microSD, NES ve PS1 siyah-beyaz TV, Xbox büyük disk, PS5 M.2 genişleme SSD'si, Switch 2 microSD Express: yükleme süresi ve ekran rengi gerçekten değişir. Grafik masaüstlerinde bellek seçenekleri (Alto, Amiga ön kapak kartı ve hızlı bellek, Atari ST, 'Fat Mac', Mac OS X, M1, Copilot+ PC, Panther Lake): 'Hakkında' penceresi ve UEFI ekranı takılı belleği gösterir, Mac OS X'te açılış hızı değişir. El cihazlarında Ayarlar ekranı takılı parçayı gösterir: iPhone 4/8/16 GB, Pilot 1000/5000, iPad 16/32/64 GB, iPad Pro 128 GB / 1 TB (16 GB bellek), G1 microSD kartı, Newton şarjlı NiCd paketi. Bilinçli olarak seçeneksiz 6 cihaz: Odyssey, DynaTAC, Simon, Nokia 9000, GRiDPad (belgelenmiş, ekranda fark yaratan bir alternatif parça bulamadım) ve iPhone 18 Pro (yapılandırmaları resmî kaynakla doğrulanmadı) |
| O8 Depolama | Bitti | Her cihazın 'Daha fazla' menüsünde 'Kayıtları dosyaya aktar' ve 'Kayıtları dosyadan yükle…': disketler, kasetler, rekorlar, BIOS ayarları, parça seçimleri ve ders ilerlemesi tek JSON dosyasında. Başka cihazın dosyası reddedilir. IBM PC sayfasının kendi disk dışa aktarması ayrıca vardı |
| K2 Lisans kaydı | Bitti | `docs/LISANSLAR.md`: kod, npm kütüphaneleri, BIOS dosyaları, FreeDOS disketindeki 23 paket (sürüm ve lisans her paketin kendi LSM kaydından), demo ROM'lar, yazı tipleri ve bilinçli olarak dağıtılmayanlar |
| Dürüstlük etiketi | Bitti | Her cihaz sayfasında adın yanında seviye rozeti: 'Gerçek emülasyon' (IBM PC), 'Gerçek işlemci emülasyonu' (Altair), 'Simülasyon + gerçek emülasyon (ROM)' (NES, Game Boy), 'Öğretici simülasyon' (diğerleri); üstüne gelince ne çalıştığı yazar |
| Kavram yolları (bölüm 8.2) | Bitti | Ana sayfada 5 yol (Açılış, Komut satırı, Grafik arayüz, Depolama, İşlemci), toplam 30 durak, 22 cihaz. Her durak cihazı doğrudan ilgili derste açar (`device.html?d=…&ders=N`); bitirilen dersler ✓ ile, yol ilerlemesi 'n / toplam' olarak görünür. Veri `src/museum/paths.js`, ilerleme her cihazın kendi ders kaydından okunur |
| Ustalık rozetleri (bölüm 8.3) | Bitti (8 rozet) | Ana sayfada 8 rozet: Gerçek 5150'yi kullanabilirim (IBM PC kursunun 7 bölüm sorusunun hepsi tam puan; cevaplar öğrenci seçene kadar gizli, makinede gerçek DOS çalışır), BIOS açılış sırası (386 PC), MS-DOS (386 PC), bash (Linux), BASIC programı (C64), kaset (Spectrum), 8080'i komut komut izleme (Altair), PC toplama (Atölyede 3 dönem). Sınav kapalı kitaptır (`device.html?d=…&sinav=…`): ders baştan başlar, kartta yalnız hedef cümlesi ve adım noktaları görünür; adım metni, 'Neden?', 'Benim yerime yaz/yap' ve 'Nerede?' gizli (yalnız Altair'de programı yükleme adımında ⚡ serbest). Denetimler dersin kendi denetimleridir. Rozet ve tarihi tarayıcıda saklanır. Bu iş sırasında bulunan hata düzeltildi: BIOS'ta ayar kaydedilip yeniden başlarken önceki açılışın 'başladı' bilgisi silinmiyordu, ders son adımı açılış bitmeden geçiyordu |
| K1 Otomatik test | Bitti (duman testi) | `tools/museum-test.mjs` (`npm run test:museum`): 49 cihaz sayfası TR ve EN açılır, ders listesi var, cihaz açılır, sayfa hatası yok; ana sayfada 50 kart, 5 kavram yolu, 7 rozet; Atölye hatasız; yol durakları ve rozet sınavları gerçek bir derse bağlı. İngilizce tur telefon boyutunda (390x844) çalışır ve düzeni de denetler: yana taşma yok, görünen düğme ekran dışında değil, ders kartı ekranda. Yerelde 286 denetim geçti (6,5 dk). GitHub Actions'ta `museum-test.yml` her push'ta çalışır. Ders adımlarının tek tek çözülmesi ayrı betiklerle denendi, CI'a alınmadı (zamanlamaya duyarlı) |
| 'Gerçeğinde ne yaparsın' listesi (bölüm 5, Kurs) | Bitti (49 cihaz) | Kurs bitince ve ders listesinde açılır bir kontrol listesi: 12 cihaz grubu (8-bit ev bilgisayarı, 16-bit grafik, Alto, DOS dönemi PC, Windows PC, Mac, kartuşlu konsol, diskli konsol, yeni konsol, eski telefon, PDA, akıllı telefon/tablet), grup başına 3-4 madde, TR ve EN. Yalnız genel, yerleşik bilgiler: güç kaynağı ve pil sızıntısı, görüntü bağlantısı, BIOS/UEFI tuşları, BitLocker kurtarma anahtarı, depolama yükseltmesi, Etkinleştirme Kilidi gibi; fiyat ve modele özgü iddia yok. IBM PC'nin kendi sayfasında gerçek PC notları zaten vardı. İngilizce dil notu güncellendi (cihaz ekranları da artık İngilizce) |
| S4 Kalıcı dosyalar | Bitti | Kabuklarda (DOS istemi, bash, PowerShell, cmd, zsh; metin ekranı ve masaüstü terminali ayrı diskler) oluşturulan ya da değiştirilen dosya ve klasörler her komuttan sonra tarayıcıya kaydedilir, sayfa yenilenince ve cihaz yeniden açılınca geri gelir. Yalnız başlangıç diskinden farkı saklanır; başlangıç dosyalarından birini silmek hatırlanmaz. 'Kayıtları dosyaya aktar' bunları da içerir. Bu iş sırasında bulunan hatalar: DOS'ta C:\\ köküne mkdir 'EACCES' veriyordu (DOS'ta izin yok, düzeltildi); 1985-1995 DOS disklerinde PerfLogs, Users, Program Files (x86) gibi bugünkü Windows klasörleri görünüyordu (kaldırıldı); dir 182 GB boş alan gösteriyordu (artık diskin dönemine göre: 20 MB diskte yaklaşık 14 MB); HIMEM satırı Türkçeydi (gerçeğindeki gibi İngilizce), Linux ve PC DOS açılış satırları İngilizce modda Türkçe kalıyordu |
| K3 Kaynak kartları | Bitti (50 / 50 cihaz) | Katalogda `sources` alanı: ana sayfa kartında ve cihazın ders panelinde 'Kaynaklar'. 2025-2026 maddeleri birincil ve haber kaynaklarıyla (Intel Newsroom, The Register, Engadget, Tom's Guide, ABC7, GCN). Diğer 46 cihaz İngilizce Wikipedia maddesiyle (güçlü ikincil kaynak); bağlantılar tahmin edilmedi, her biri bir web aramasının sonucunda gerçekten dönen adres. Katalogdaki yıl ve teknik değerler bu kaynaklarla karşılaştırıldı, çelişki bulunmadı. Copilot+ PC Microsoft'un tanıtım yazısıyla (birincil kaynak, 20 Mayıs 2024) |
| F4.3 Apple II monitörü | Bitti | Müzenin kendi 6502 çekirdeği (`src/museum/kits/m6502.js`): belgelenmiş 151 komutun hepsi, ondalık (BCD) aritmetik, çevrim sayımı. Klaus Dormann'ın 6502 işlevsel testinin tamamından geçti (yerelde, 96.241.367 çevrim; test GPL olduğu için depoda yok). `tools/test-6502.mjs` 38 elle yazılmış denetim, CI'da. Apple II'de `CALL -151` ile monitör: bayt göster, aralık dök, bayt yaz, L listele, G çalıştır, S tek adım (1977 monitöründeki gibi), 3D0G ile BASIC'e dönüş. COUT, CROUT, PRBYTE, HOME, BELL giriş noktaları tuzakla taklit edilir; $0400 metin sayfasına yazılan bayt ekranda harf olur. CPU penceresi ve yeni ders 'Makine dili: monitör ve 6502' (TR/EN). Rozet: 'Simülasyon + gerçek 6502 (monitör)' |
| F4.4 Z80: Spectrum ve TRS-80 makine kodu | Bitti | Müzenin kendi Z80 çekirdeği (`src/museum/kits/z80.js`): ana sayfa, CB, ED, DD/FD ve DD CB/FD CB komutları, bit alanlarıyla çözülür. Frank Cringle'ın `zexdoc` (67/67) ve belgelenmemiş bayrakları da sınayan `zexall` (67/67) testlerinden yerelde geçti (testler GPL olduğu için depoda yok). `tools/test-z80.mjs` 33 elle yazılmış denetim, CI'da. Z80 ayrıştırıcısı ve komut açıklamaları (`disz80.js`). Spectrum'da POKE/PEEK 48 KB belleğe (16K modelde 16 KB) ulaşır, USR gerçek Z80'i çalıştırır ve BC'yi döndürür; RST 16 karakter basar. CPU penceresi ve yeni ders 'Makine kodu: Z80'in içi' (TR/EN), ders listesinin sonunda (rozet ve yol indeksleri değişmedi). TRS-80'de Level II yolu: USR adresi 16526/16527'ye POKE edilir, argüman HL'de gelir, JP $0A9A sonucu döndürür, CALL $0033 karakter basar; ekran belleğine ($3C00) POKE edilen bayt ekranda görünür; Level I'de USR yok (WHAT?). TRS-80 dersi 'Makine dili: USR ve Z80' |
| Commodore SYS (C64, PET) | Bitti | F4.3'teki 6502 çekirdeği Commodore'lara bağlandı (`src/museum/kits/sys6502.js`). POKE/PEEK gerçek belleğe yazar, SYS adresteki 6502 kodunu çalıştırır; $FFD2 (CHROUT) karakter basar, ekran belleğine (C64'te 1024, PET'te 32768) yazılan bayt ekranda görünür; C64'te 53280/53281 çerçeve ve zemin rengini değiştirir. CPU penceresi ve iki yeni ders: 'Makine dili: SYS ve 6502' (C64, 49152) ve PET (826, kaset tamponu). C64 RUN/STOP adımına yardımcı düğme eklendi |
| F4.5 Erişilebilirlik | Bitti | `tools/museum-a11y.mjs` (`npm run test:a11y`, CI'da): axe-core ile ana sayfa, IBM PC ve Atölye sayfaları ve cihaz sayfaları TR/EN taranır, ciddi ya da kritik ihlalde test düşer. `ALL=1` ile 49 cihazın hepsi: 108 denetim, 0 ciddi ihlal (tek bulgu, İngilizce dil notunun 4.49 kontrastı, düzeltildi). Klavye: düğmedeyken Tab, Enter ve Boşluk sayfanındır; 3D tuval odaklanabilir ve cihazın klavyesi sayılır, Tab ile gelinince tuzak olmaz (fareyle girilince Tab cihaza gider, Shift+Tab çıkar). Ders kartı klavyeyle basılınca odak yeni adımın düğmesine geçer; kart `aria-live` bölgesidir. Klavye geçişi otomatik sınanır: Aç, ders kartında 'Benim yerime yaz', tuvale yazma. Donanım turunda ders kartı gizli olduğundan tur kartı o anki ders adımını gösterir |
| F5.1 6502 assembler + F5.2 assembly kutusu | Bitti | `src/museum/kits/asm6502.js`: iki geçişli; etiket (iki nokta üst üste ile ya da 1. sütunda), ORG / `*=`, DB/.BYTE, DW/.WORD, DS, .TEXT, EQU / `=`; `$41`, `%0100_0001`, `'A'` sayıları, `<` `>` alt/üst bayt; sıfır sayfa birinci geçişte seçilir, dal menzili ve bayta sığmayan değer satır numarasıyla bildirilir. Tablo 6502 ayrıştırıcısından kurulur: 151 komutun hepsi gidiş-dönüş testinden geçer, derlenen 1..10 toplama programı çekirdekte 55 verir (`npm run test:6502`, 48 denetim, CI). Apple II, C64 ve PET'in CPU penceresinde 'Kendi programın: assembly': hazır örnek ekrana MERHABA DUNYA (EN: HELLO WORLD) yazar; Derle ve yükle, Çalıştır (Apple II'de monitör açılır, Commodore'larda SYS), Tek komut ile adım adım; hatalar satır numarasıyla |
| F5.3 Z80 assembler + F5.4 assembly kutusu | Bitti | `src/museum/kits/asmz80.js`: Zilog sözdizimi, tablo Z80 ayrıştırıcısından üretilir (800 biçim: öneksiz, CB, ED, DD/FD, DD CB/FD CB; belgeli (IX+d) biçimi belgelenmemiş kopyalardan önce gelir). ORG, DB/DEFB/DEFM, DW/DEFW, DS/DEFS, EQU / `=`; `$41`, `41h`, `%..`, `'A'`, `$` (bulunulan adres); `SUB A,B` / `ADD B` gibi yaygın yazımlar da kabul. 1270 kodlamanın hepsi ayrıştır-derle-ayrıştır testinden aynı metinle döner; derlenmiş dize sayma ve DJNZ programı çekirdekte doğru sonuç verir (`npm run test:z80`, 38 denetim, CI). Spectrum (32768, RST $10) ve TRS-80 ($7000, CALL $0033) CPU penceresinde aynı kutu ve MERHABA DUNYA örneği |
| F5.5 'Kendi programın' dersleri | Bitti | Ortak ders `src/museum/kits/asmlesson.js` (6502 ve Z80 türevi, İngilizcesi aynı dosyada): CPU penceresinde assembly bölümünü aç, hazır programı derle ve yükle, çalıştır, metni kendi sözünle değiştir, bilerek hata yap ve satır numaralı hatayı gör, Tek komut ile adım adım yürüt. Apple II, C64, PET, Spectrum ve TRS-80'de ders listesinin sonunda; beşinde de TR ve EN uçtan uca 'Benim yerime yap' ile geçti. S6 'Kendi programın' böylece 8080, 6502 ve Z80'de tamam |
| Faz 6 | Bitti (F6.1-F6.3), F6.4 kısmen | F6.1 tam çözücü taraması: 49 cihaz uçtan uca, 0 elle adım; taramada düşen 7 adım (Windows 1.0/3.0/Pentium 'win yaz, Enter' yardımcısı, PS2 sök-tak yardımcısı) düzeltildi ve dört cihaz yeniden koşturularak 0 hatayla doğrulandı. F6.2 S4 serbest terminal. F6.3 telefon denetimi: `tools/museum-test.mjs` ana sayfa, Atölye, IBM PC sayfası ve 49 cihazı 390 × 844'te denetler (yatay taşma, ekran dışı düğme, ders kartı); 341/341, `SHOTS=klasör` ile ekran görüntüsü. F6.4: GRiDPad'e 256/512 KB bellek kartı (DIR'daki boş yer değişir). Odyssey ekran örtüsü boyları kaynaklı ama görünür sonucu henüz yok; DynaTAC, Nokia 9000 ve Simon'da kaynaklar çelişkili ya da yetersiz, iPhone 18 için kaynak aranmadı: bu cihazlara seçenek uydurulmadı |
| Açık işler | Yapılmadı | Bütün BASIC makinelerinde artık gerçek makine kodu var; CD tabanlı konsollar (PS1 ve sonrası) için gerçek emülasyon yok, BIOS dosyası gerektiriyor |

## 15. Faz 4 planı (2026-12-10)

Faz 1-3'ün bütün maddeleri bitti (bölüm 14). Faz 4 kaliteyi derinleştirir ve iki bilinçli sınırı küçültür. Sıra, bir önceki işin sonraki işe kanıt vermesine göre:

| Kimlik | İş | Çıktı | Kabul ölçütü | Önkoşul |
|---|---|---|---|---|
| F4.1 | Ders çözücü (K1'in kalan yarısı) | `tools/museum-solve.mjs`: her cihazın bütün kursunu yalnız kartın kendi düğmeleriyle baştan sona yürütür | Yardım düğmesi olan her adım süresinde geçer; geçmeyenler düzeltilir | K1 |
| F4.2 | Elle adımların envanteri | Çözücünün 'manual' listesi; yazılacak ya da basılacak bir şey olan adımlara 'Benim yerime yaz/yap' | Elle kalan adım yalnız gerçekten ziyaretçinin yapması gerekenler (3D'de parçaya tıklamak gibi) | F4.1 |
| F4.3 | Kendi 6502 çekirdeğimiz ve Apple II monitörü | Özgün 6502 yorumlayıcısı; Apple II'de `CALL -151` ile müzenin kendi makine dili monitörü (bellek göster, bayt yaz, çalıştır) ve CPU penceresi | 6502 komut kümesinin hepsi birim testinden geçer; monitörde yazılan küçük program CPU penceresinde adım adım izlenir | O7 |
| F4.4 | Z80 çekirdeği | Spectrum ve TRS-80 için `USR` ile makine dili ve CPU penceresi | Z80 temel komutları birim testinden geçer | F4.3 |
| F4.5 | Erişilebilirlik | Ders kartı ve araç çubuğu klavyeyle tam kullanılır; otomatik denetim | Duman testinde erişilebilirlik denetimi ciddi hata vermez | F4.1 |

Riskler: 6502/Z80 çekirdeğinde ince bayrak hataları (karşılık: komut başına birim testi); çözücünün süreye duyarlı olması (karşılık: CI'da değil, yerelde ve gerektiğinde çalışır).

## 16. Faz 5 planı (2026-12-10)

Faz 4'ün beş işi bitti (bölüm 14). S6 'Kendi programın' yalnız Altair'de (8080) assembly ile vardı; 6502 ve Z80 makinelerinde makine kodu şimdilik DATA/POKE ya da monitörde bayt bayt giriliyor. Faz 5 bu boşluğu kapatır. Sıra, ortak parçanın önce kurulup sonra makinelere dağıtılmasına göre:

| Kimlik | İş | Çıktı | Kabul ölçütü | Önkoşul |
|---|---|---|---|---|
| F5.1 | 6502 assembler | `asm6502.js`: iki geçişli, etiketler, ORG/DB/DW/DS/EQU, `$12`/`%101`/`'c'` sayıları, sıfır sayfa seçimi, dal menzili denetimi; tablo ayrıştırıcıdan kurulur | 151 komutun hepsi ayrıştırıcıyla gidiş-dönüş tutar; derlenen örnek program 6502 çekirdeğinde doğru sonucu verir (birim testi, CI) | F4.3 |
| F5.2 | 6502 makinelerinde assembly kutusu | CPU penceresinde 'Kendi programın: assembly' (Apple II, C64, PET): derle, belleğe yükle, çalıştır; satır numaralı hata | Örnek program her üç makinede ekrana yazar; tarayıcı testi | F5.1 |
| F5.3 | Z80 assembler | `asmz80.js`: aynı yapı; CB/ED/DD/FD önekleri, (IX+d) | Bütün belgeli komutlar ayrıştırıcıyla gidiş-dönüş tutar (birim testi, CI) | F4.4 |
| F5.4 | Z80 makinelerinde assembly kutusu | Spectrum ve TRS-80 CPU penceresinde aynı kutu | Örnek program iki makinede ekrana yazar | F5.3 |
| F5.5 | Dersler | Her beş makinede 'Kendi programın' dersi (TR/EN), ders listesinin sonunda | Çözücü dersleri uçtan uca geçer | F5.2, F5.4 |

Riskler: sıfır sayfa/mutlak adres seçiminin iki geçişte boyut değiştirmesi (karşılık: seçim birinci geçişte sabitlenir); Z80 tablosunun büyüklüğü (karşılık: ayrıştırıcıdan üretilir, elle yazılmaz).

## 17. Faz 6 planı (2026-12-10)

Faz 5 bitti. Bölüm 14'te iki madde 'Kısmen' kaldı: S4 serbest terminal ve K1'in telefon ekran denetimi; F4.1'in kabul ölçütü (her kurs çözücüyle uçtan uca) de bütün cihazlarda henüz kanıtlanmadı. Faz 6 bu üçünü ve S1'in 'değiştir' boşluğunu kapatır.

| Kimlik | İş | Çıktı | Kabul ölçütü | Önkoşul |
|---|---|---|---|---|
| F6.1 | Tam çözücü taraması | 49 cihazın bütün kursları çözücüyle; düşen adımlar düzeltilir | Tarama 0 hata, 0 elle adım | F4.1 |
| F6.2 | S4 Serbest terminal | Atölye'de 7 kabuk, her kabuğun diski tarayıcıda kalıcı; Terminal Kadıköy eşlik testleri burada | `npm run test:tk` yeşil (gerçek bash ve fish ile); dosya sayfa yenilenince yerinde | P3 |
| F6.3 | Telefon denetimi (K1'in kalanı) | `tools/museum-mobile.mjs`: telefon boyutunda ana sayfa, Atölye ve her cihaz; yatay taşma, araç çubuğu ve ders kartı görünürlüğü; ekran görüntüleri | Hiçbir sayfa yatay taşmaz; düğmeler ekranda; CI'da | K1 |
| F6.4 | S1 'değiştir' boşluğu | 'Başka uyumlu parça' seçeneği olmayan 6 cihaza (Odyssey, DynaTAC, GRiDPad, Simon, Nokia 9000, iPhone 18) dönemin gerçek seçenekleri ve sonuçları | Her cihazda en az 1 gerçek alternatif + en az 3 sökülebilir parça; her alternatif kaynaklı | S1 |

Riskler: çözücünün süreye duyarlı olması (karşılık: düşen adım tek başına yeniden koşulur; yük altındaki hata ayrı işaretlenir); F6.4'te tarihsel olmayan seçenek uydurma riski (karşılık: kaynağı bulunamayan seçenek eklenmez).

## 18. Birleşik müze (2026-12-10)

Terminal Kadıköy, PC Topla ve GearsGears bu depoya, bu müzenin yapısında birleşiyor. Ayrıntılı plan, aşamalar (B0-B5) ve kabul ölçütleri: [`docs/PLAN-BIRLESIK.md`](PLAN-BIRLESIK.md). İlk aşama B1: 3D modellerin fizik denetimi (iç içe geçme, sökme yolu), `tools/museum-3d-audit.mjs`.

---

### Değişiklik geçmişi

- 0.1 · 2026-12-09 · İlk plan. Kaynak: Kaan'ın 41 maddelik kronolojik listesi + IBM PC deposu + Terminal Kadıköy deposu (okundu, değiştirilmedi).
- 0.2 · 2026-12-09 · Durum tablosu eklendi: 41 cihazın tamamı, konsol kiti, Atölye (S2, S3, S5). Switch 2, Panther Lake ve iPhone 18 bilgileri kaynakla doğrulandı.
- 0.3 · 2026-12-09 · Xerox Alto ve IBM PC/AT eklendi (katalog 50 cihaz). TR/EN dil düğmesi ve İngilizce katalog. Telefonda uzun ekranların araç çubuğu altında kalması düzeltildi.
- 0.4 · 2026-12-09 · NES ve Game Boy'da gerçek emülasyon (demo ROM + kendi ROM'un). Bütün derslerin İngilizcesi.
- 0.5 · 2026-12-09 · Donanım turunun İngilizcesi (720 metin).
- 0.6 · 2026-12-09 · NES emülatöründe ses; demo ROM A tuşunda nota çalar.
- 0.7 · 2026-12-09 · Atölyenin İngilizcesi (PC toplama, BIOS laboratuvarı, zaman yolculuğu).
- 0.8 · 2026-12-09 · Altair'de CPU penceresi (O7): canlı 8080 yazmaçları, bellek, ayrıştırma, adım adım çalıştırma ve yeni ders.
- 0.9 · 2026-12-09 · Altair'de 8080 assembler (S6): yaz, derle, belleğe yükle, adım adım izle; yeni ders. Altair durum satırı İngilizce.
- 1.0 · 2026-12-09 · Parça laboratuvarı (S1) ilk 6 cihazda: uyumlu parça seçenekleri gerçek davranışı değiştirir (bellek, ROM, ekran, depolama); BASIC'te ?OUT OF MEMORY.
- 1.1 · 2026-12-09 · Parça laboratuvarı 12 PC'ye genişledi: bellek, işlemci, disk/SSD seçenekleri POST ekranında ve açılış süresinde görülür.
- 1.2 · 2026-12-09 · Parça laboratuvarı 6 konsola genişledi: siyah-beyaz TV / Pocket ekranı ve depolamaya göre yükleme süresi.
- 1.3 · 2026-12-09 · O8: her cihazın kayıtlarını dosyaya aktarma ve dosyadan yükleme.
- 1.4 · 2026-12-09 · Cihaz ekranlarının içi İngilizce (BIOS, menüler, uygulama adları, oyunlar, telefon tarihleri, asistan). POST'ta ilk karede eksi bellek sayısı hatası düzeltildi.
- 1.5 · 2026-12-09 · Parça laboratuvarı 5 konsola daha: NES ve PS1 siyah-beyaz TV, Xbox disk, PS5 M.2 SSD, Switch 2 microSD Express.
- 1.6 · 2026-12-09 · Parça laboratuvarı 8 grafik masaüstünde (bellek seçenekleri, 'Hakkında' penceresinde görünür). 'Hakkında' pencerelerinin İngilizcesi.
- 1.7 · 2026-12-09 · Parça laboratuvarı 6 el cihazında (Ayarlar ekranında görünür); S1 43 cihazla tamamlandı.
- 1.8 · 2026-12-09 · Spectrum'da 16K / 48K seçeneği: 16K'da büyük program '4 Out of memory' verir.
- 1.9 · 2026-12-09 · Game Boy emülatöründe ses (4 kanallı ses yongası); demo ROM A tuşunda nota çalar.
- 2.0 · 2026-12-09 · NES'te gerçek 6502 CPU penceresi ve yeni ders; emülasyon bildirimlerinin İngilizcesi.
- 2.1 · 2026-12-09 · Game Boy'da gerçek SM83 CPU penceresi ve yeni ders.
- 2.2 · 2026-12-09 · Cihaz sayfalarında dürüstlük rozeti (bölüm 5).
- 2.3 · 2026-12-09 · K2 lisans kaydı (`docs/LISANSLAR.md`).
- 2.4 · 2026-12-09 · Kavram yolları (bölüm 8.2): ana sayfada 5 yol, derse doğrudan bağlantı ve ilerleme.
- 2.5 · 2026-12-09 · Ustalık rozetleri (bölüm 8.3): 7 kapalı kitap sınav. BIOS dersinde yeniden başlatma hatası düzeltildi.
- 2.6 · 2026-12-09 · K1: bütün cihazlar için duman testi ve GitHub Actions iş akışı.
- 2.7 · 2026-12-09 · Kurs sonunda 'Gerçeğinde ne yaparsın?' kontrol listesi (49 cihaz, TR/EN).
- 2.8 · 2026-12-09 · S4: kabuklarda oluşturulan dosyalar kalıcı. DOS'ta kök dizine yazma, dönem dışı klasörler ve boş alan düzeltildi.
- 2.9 · 2026-12-09 · K3: kaynak kartları (2025-2026 maddeleri).
- 3.0 · 2026-12-09 · K3: 50 cihazın hepsi kaynak kartlı (46 Wikipedia maddesi, arama sonuçlarından doğrulanmış adresler).
- 3.1 · 2026-12-09 · 'Gerçek 5150'yi kullanabilirim' rozeti: IBM PC kursunun bölüm soruları tam puan.
- 3.2 · 2026-12-09 · K1 telefon: 49 cihaz telefon boyutunda tarandı; duman testine telefon düzeni denetimi eklendi. NES ve Game Boy'da İngilizce araç çubuğu taşıyordu: çubuk artık telefonda iki satıra sarılıyor, ders paneli çubuğun gerçek alt kenarından başlıyor. İngilizcede 'Bu cihaz' listesi ve ders sayacı çevrildi.
- 3.3 · 2026-12-10 · Faz 4 planı (bölüm 15). F4.1 ders çözücü (`tools/museum-solve.mjs`); kapalı cihazda da çalışan 'Benim yerime yap' adımları (parça turu ve laboratuvarı), BASIC'lerde durdurma adımına yardım. F4.3 kendi 6502 çekirdeğimiz ve Apple II makine dili monitörü.
- 3.4 · 2026-12-10 · F4.4: kendi Z80 çekirdeğimiz (zexdoc ve zexall tam geçti), Spectrum'da POKE/PEEK/USR ile gerçek makine kodu, Z80 CPU penceresi ve ders. BASIC'e USR işlevi; PEEK artık cihazın belleğini okur.
- 3.5 · 2026-12-10 · F4.4 TRS-80: USR ile gerçek Z80 makine kodu, ekran belleğine POKE, CPU penceresi ve ders.
- 3.6 · 2026-12-10 · C64 ve PET'te SYS ile gerçek 6502 makine kodu, ekran belleği, CPU penceresi ve ders.
- 3.7 · 2026-12-10 · F4.5 erişilebilirlik: axe denetimi (CI), klavyeyle tam ders akışı, tur kartında ders adımı. Çözücü: Apple II kursu uçtan uca çözüldü; 'isim yaz' adımına yardımcı.
- 3.8 · 2026-12-10 · Faz 5 planı (bölüm 16). F5.1 kendi 6502 assembler'ımız; F5.2 Apple II, C64 ve PET'in CPU penceresinde assembly kutusu.
- 3.9 · 2026-12-10 · F5.3 kendi Z80 assembler'ımız; F5.4 Spectrum ve TRS-80'de assembly kutusu.
- 4.0 · 2026-12-10 · F5.5: beş makinede 'Kendi programın: assembly' dersi (TR/EN). Faz 5 tamamlandı.
- 4.1 · 2026-12-10 · F4.2 elle adımlar: çözücünün tüm cihaz taramasında bulunan adımlara 'Benim yerime yap/yaz' (pencere taşı/kapat, çiz, nota çal, BIOS önyükleme sırası, RAM/kartuş/hafıza kartı sök-tak, Spectrum telif ekranı, TRS-80 MEMORY SIZE?). Oynatıcı derslere `os.museum` (güç ve parça) açar. Çözücü: elle sayma eşiği 20 sn, takılma sınırı 45 sn.
- 4.2 · 2026-12-10 · Daha fazla yardımcı: Mayın Tarlası'nda bir oyunu bitir, arka plan seç (uygulamanın kendi tıklama yolu), Yılan'da iki yeme kadar otopilot (yalnız yön verir).
- 4.3 · 2026-12-10 · Altair ön panel adımlarının hepsine yardımcı (anahtarlar, EXAMINE, RUN/STOP, SINGLE STEP); ışık yürüten dersin RUN/STOP kontrolü sayaç yerine makinenin gerçek durumuna bakar. Altair kursu çözücüde 0 hata, 0 elle adım.
- 4.4 · 2026-12-10 · Çözücü taraması düzeltmeleri: BASIC makinelerinde klavye tamponu (makine meşgulken basılan tuşlar kaybolmaz, sırası bozulmaz; gerçek C64 da 10 tuşluk tampon tutar), makine kodu derslerinde önce NEW ve satır içeriğine bakan kontrol (eski programın satır sayısı adımı erken geçiriyordu), 'Benim yerime yaz' ikinci tıkta metni iki kez yazmaz. Masaüstlerinde Not Defteri ve asistan adımları pencerenin gerçekten açık olmasına bakar; parça değiştirme yardımcısı tekrar denemede açılışı baştan başlatmaz; RAM'i lehimli dizüstülerde lab adımı 'ölü cihaz' sonucunu kabul eder; HTC Dream Market ve Tablet PC kalem adımına yardımcı. S4 Serbest terminal (Atölye): 7 kabuk (sh, bash, cmd, fish, PowerShell 5.1, zsh, PowerShell 7), her kabuğun diski tarayıcıda kalıcı, diski sıfırla düğmesi. Terminal Kadıköy'ün eşlik testleri (`tests/tk`, MIT) müzenin kabuk kopyasında koşar: 373/373 (gerçek bash ve fish ile karşılaştırma), CI'da `npm run test:tk`.
- 4.5 · 2026-12-10 · Faz 6: tam çözücü taraması temiz (49 cihaz; düşen 7 adım düzeltilip yeniden doğrulandı), telefon denetimi ana sayfa, Atölye ve IBM PC sayfasına genişledi (341/341), GRiDPad bellek kartı seçeneği. 'win yaz, Enter' ve 'Sök, sonra Yerine tak' adımlarının yardımcıları sağlamlaştı.
- 4.6 · 2026-12-10 · Birleşik müze planı (PLAN-BIRLESIK.md, bölüm 18). 3D fizik denetim aracı: ilk koşu 49 cihazda 292 bulgu.
- 4.7 · 2026-12-10 · B1 3D fizik: 49 cihazda 0 iç içe geçme ve temiz sökme yolu (292 bulgudan). El cihazı, konsol ve PC kitlerinde gövdeler içi boş kabuk; kartuş yuvası, disk mili, ön panelde sürücü açıklıkları; masaüstünde monitör kapaktan önce kenara alınır; parçalar gerçek çıkış yönünden çıkar (`built.outDir`), yuva kartından sonra (`built.outFirst`). Denetim CI'da.
- 4.8 · 2026-12-10 · B0 ortak altyapı: tek dil anahtarı (`src/shared/lang.ts`, eski uygulama anahtarlarından taşıma), tek ilerleme kaydı (`src/shared/progress.ts`), ortak üst menü (Müze · Atölye · Terminal · PC Topla · Dişliler, TR/EN), üç uygulama için iskelet sayfa, TypeScript tip denetimi ve Vitest 5 (380 test) CI'da.
- 4.9 · 2026-12-10 · PC Topla müzede: geçmişiyle `src/apps/pctopla` altında, `pc-topla.html` tam uygulama (3D montaj, BIOS, kıyas, 55 ders, dönemler); dil ve menü müzeyle ortak; 152 test ve 11 e2e geçer. Kaan'ın yönü planda: Dişliler → müze → PC Topla tek zaman çizgisi, Terminal her çağın parçası.
- 4.10 · 2026-12-10 · Müze ve PC Topla iki yönlü bağlı (dönem şeridi ↔ cihazlar). Baştan sona tamamlama planı: PLAN-BIRLESIK 1.2.
- 4.11 · 2026-12-10 · Omurga: ana sayfa üç bölüm (Bilgisayardan önce, Bilgisayar çağı, PC'yi kendin topla), menü zaman sırasında, ortak renkler. `package.json` sürümü müzeyle aynı (4.11.0), `CHANGELOG.md` iki dilli.
- 4.12 · 2026-12-10 · E0: GearsGears envanteri ve karar kaydı (`docs/PLAN-ONCESI.md`): motorlar TS, cihazlar JS, tek oynatıcı, `mech` gerçeklik seviyesi.
- 4.13 · 2026-12-10 · E2: GearsGears motorları (dişli çözücü, başyapıtlar, basit makine, yapım) ve verisi `src/museum/pre` altında; içerik, motor, başyapıt ve yapım testleri (46) `tests/pre` içinde geçer; tip denetimine dahil.
- 4.14 · 2026-12-10 · D1a tasarım sistemi: 1981 teknik kılavuz görünüşü (krem kâğıt, IBM Plex Sans/Mono, CGA cyan tek vurgu, 8 px ızgara, numaralı bölümler); PC ekranlarında PxPlus IBM VGA 8x16 (VileR, CC BY-SA 4.0).
- 4.15 · 2026-12-10 · D1b: cihaz oynatıcısı ve IBM PC sayfası kılavuz görünüşünde; 3B sahne kâğıt tonunda; İngilizce durum satırı düzeltildi.
- 4.16 · 2026-12-10 · D1c: PC Topla müzede kılavuz görünüşünde (ayrı deri dosyası); D1 tasarım sistemi tamamlandı.
- 4.17 · 2026-12-10 · E1: "Bilgisayardan önce" kanadında 39 istasyon kartı (kaynak durumu, kaynak listesi, süzgeç); GearsGears ilerlemesi bir kez taşınır.
- 4.18 · 2026-12-10 · Plan: 3B standardı exploded-3d (X0–X4); E3 hazırlığı (motor `broken`, oynatıcı `mech` seviyesi).
- 4.19 · 2026-12-10 · 3B standardı exploded-3d-q (PLAN-BIRLESIK bölüm 0); skill repoda.
- 4.27 · 2026-12-11 · U5: açılma yolu denetimi; kapak ve monitör artık hiçbir parçanın içinden geçmiyor (51 cihaz + IBM PC 0 hata).
- 4.26 · 2026-12-11 · E3: Pascaline müzede cihaz (Mekanik), parça sayfasıyla aynı 3B parçalar.
- 4.25 · 2026-12-11 · U2: IBM PC sayfası tek yol rehber (Araçlar menüsü, kartta tek düğme, Geri/İleri).
- 4.24 · 2026-12-11 · U4: klavye, fare, monitör, disket, kaset ve oyun kolu kabloyla gövdeye bağlı.
- 4.23 · 2026-12-11 · U3: varsayılan karanlık tema, açık tema menüde.
- 4.22 · 2026-12-11 · U1: cihaz sayfası tek yol rehber (Araçlar menüsü, kartta adımın tek düğmesi, Geri/İleri); parça sayfası masaüstünde yan yana.
- 4.21 · 2026-12-10 · U0: parça sayfası sadeleşti (Başla, Geri/İleri üstte, kapalı çekmeceler, 4 düğmeli araç çubuğu).
- 4.20 · 2026-12-10 · X0–X1: exploded-3d-q motoru (`src/museum/q/`), `parca.html`, `tools/q-check.mjs`; Pascaline parça sayfası.
