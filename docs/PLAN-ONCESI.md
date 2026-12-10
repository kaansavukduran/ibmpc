# Bilgisayardan önce: GearsGears'ın müzeye katılması (E0–E9)

Sürüm 1.0 · 2026-12-10 · Sahibi: Kaan · Yazan: Claude

Kaynak: Kaan'ın 2026-12-10 devir talimatı. GearsGears deposunda aynı metin `docs/` altındadır (main 32ac861). Bu plan, `docs/PLAN-BIRLESIK.md` 1.2'deki sıranın E satırlarının ayrıntısıdır. Sıra çelişirse PLAN-BIRLESIK 1.2 geçerlidir.

## 1. Gözlenen durum (E0, 2026-12-10)

| Konu | ibmpc (ana gövde) | gearsgears (salt okunur klon, main 32ac861, 1.9.0) |
|---|---|---|
| Ne | Bilgisayar Müzesi: 50 cihaz (49 cihaz modülü + IBM PC sayfası), 3B oynatıcı, dersler, Atölye. PC Topla `src/apps/pctopla` altında. Ana sayfada 'Bilgisayardan önce' bölümü (4.11, yalnız liste) | 6 çağ, 39 istasyon; 10 başyapıt (2B pencere + 3B); dişli atölyesi; Yapım Atlası; A4 sayfaları; PWA |
| Dil, yapı | Müze düz JS (`src/museum`); ortak katman ve uygulamalar TS (`src/shared`, `src/apps`); Vite 8, three 0.187, Vitest 5.1, TS 7 | TS 7 strict, Vite 8, three 0.187, Vitest 5.1 |
| Veri | `catalog.js` (DEVICES, KINDS), `catalog-en.js`; kaynak `sources: [[ad, url]]`; `verified: false` → 'doğrulanmadı' | `data/stations.ts` (85 satır: ERAS, STATIONS; durum ASSUMED / SOURCED / DISPUTED), `content/era12|34|56.json` (1.802 satır: bağlam, nasıl, kod, görev), `data/sources.json` (841 satır, istasyon başına kaynak ve durum), `data/making.ts` + `making-sources.json` |
| Motorlar | Cihaz başına `createOS(ctx)` → durum `S`; dersler `check(S)` | `engine/model.ts` (166), `solve.ts` (247), `check.ts` (93), `presets.ts` (244), `masterpieces.ts` (252): DOM kullanmaz |
| 3B | `kit3d.js` (cm, y yukarı, masa y = 0), `player.js`; fizik denetimi `tools/museum-3d-audit.mjs` (49 cihaz 0 hata) | `three/masters3d.ts` (1.114), `simple3d.ts` (325), `machine3d.ts` (385), `kit3d.ts` (131), `mount3d.ts` (368, kendi oynatıcısı); birim yaklaşık 1 mm |
| Test | 532 birim (tk 373 + ortak 7 + PC Topla 152), duman, a11y, 3B denetim, PC Topla e2e | 9 dosya, 62 `it` (talimat 61 diyor; fark: bu sayım `it(` satırları, ASSUMED) |
| Dil ayarı | `muze-dil` (`src/shared/lang.ts`, `gearsgears.lang`'ı zaten okur) | `gearsgears.lang`, `gearsgears.theme` |
| İlerleme | `muze-ilerleme` (`src/shared/progress.ts`), `muze-bitti` (cihaz dersleri) | `gearsgears.done` (istasyon kimlikleri dizisi); parça kilitleri istasyona bağlı (`PART_UNLOCK`) |
| Lisans | MIT | MIT (Anatomy kiti ayrıca MIT) |

## 2. Kararlar

| Konu | Karar | Gerekçe |
|---|---|---|
| Dil | Motorlar ve veri `.ts` kalır (`src/museum/pre/engine`, `src/museum/pre/data`). Cihaz modülleri JS (`src/museum/devices/<id>.js`) | Depo zaten TS derliyor ve denetliyor (B0.1). Motorların testleri TS. JS'e çevirmek sözleşmeyi (testleri) bozma riski taşır, kazanç yok. Müzenin kendi kodu JS kalır: iskelet ibmpc |
| Yer | Veri `src/museum/pre/data/`, motor `src/museum/pre/engine/`, testler `tests/pre/`, cihazlar `src/museum/devices/`, ortak 3B yardımcıları gerekirse `src/museum/kits/gears3d.js` | Talimat 3; testler müzenin `tests/` düzenine uyar |
| Katalog | `KINDS.mekanik` ('Mekanik hesap', renk `--wing-pre` #d9a55b). İstasyonlar tek kaynaktan gelir: `pre/data/stations.ts`. Ana sayfanın 'Bilgisayardan önce' bölümü 6 çağ başlığıyla gruplar; MÖ tarihleri onluğa bölünmez | Veri iki yerde tutulmaz |
| Oynatıcı | Bütün 3B görünüm `device.html` + `player.js`. `mount3d.ts` taşınmaz. Eksik özellik oynatıcıya genel olarak eklenir (E7) | Talimat 3 |
| Gerçeklik seviyesi | Yeni seviye `mech`: 'M · Mekanizma modeli: dişli oranları ve elde zinciri gerçekten hesaplanır; aşınma ve boşluk (oynama) yok' | Talimat 3 |
| Ölçek | GearsGears modelleri mm ölçeğinde: 0,1 ile ölçeklenir, müze kitiyle (`mat`, `M`, `box`, `cyl`, `group`, `tag`) yeniden kurulur | Fizik denetimi cm ile çalışır |
| Dersler | GearsGears görevleri cihaz dersine çevrilir; her adım `check(S)` ile kendiliğinden tamamlanır | Müze sözleşmesi |
| Dil (i18n) | İçerik zaten TR/EN (`L`); müze `lang` değeri seçer. Tek kaynak `muze-dil` | B0.3 |
| İlerleme | `gearsgears.done` bir kez okunur, `muze-ilerleme` içinde `done.gears` olarak taşınır; eski anahtar silinmez | B0.5 |
| Kaynak gösterimi | Her istasyon kartında `sources.json` listesi ve durum etiketi: SOURCED 'kaynaklı', DISPUTED 'tartışmalı', ASSUMED 'doğrulanmadı' (müzenin etiketi) | Talimat 3 |
| Sürüm | Her aşama müze sürümünü artırır; `package.json` müzeyle aynı; `CHANGELOG.md` iki dilli | PLAN-BIRLESIK 1.2 kural 7 (talimattaki 0.2.0 şeması yerine) |
| PR | Doğrudan `main` (Kaan'ın yetkisi); Kaan isterse aşama başına PR | PLAN-BIRLESIK K6 |
| E5 biçimi | Kalan 26 istasyon hafif cihaz sayfası olur: model + kısa tur + 1 ders | Tek oynatıcı, tek giriş; her istasyon aynı yerden açılır |

## 3. İstasyonların dağılımı

- **Başyapıt cihazları (E3–E4):** 10 model, 13 istasyonu kapsar.
  - Pascaline.
  - Antikythera.
  - Güneyi gösteren araba.
  - Fark Makinesi.
  - Diferansiyel Analizör.
  - Yaylı saat ve fuze.
  - Kademeli silindir: Leibniz, Arithmometre, Odhner ve Curta tek modelde.
  - Jacquard.
  - Müzik kutusu.
  - Kelvin gelgit makinesi.
- **Hafif cihazlar (E5):** kalan 26 istasyon. Basit makineler, su saatleri, değirmenler, saatler, Schickard, Analitik Makine…

## 4. Aşamalar

| # | Aşama | Kabul ölçütü | Durum |
|---|---|---|---|
| E0 | Bu belge | İki deponun durumu tabloda, dil kararı gerekçeli | Bitti (4.12) |
| E1 | Katalog: `mekanik` türü, 39 istasyon kartı (TR/EN, tarih, yer, mekanizma, 'bilgisayardaki karşılığı', kaynaklar, durum), 6 çağ başlığı, 'Hazırlanıyor' | İki dil, konsol 0 hata, 390 px taşma yok | Bitti (4.17) |
| E2 | Motorlar + testler (`tests/pre`) | GearsGears testlerinin hepsi müzede geçer, tip denetimi temiz | Bitti (4.13): içerik, motor, başyapıt, yapım testleri 46/46. Arayüz testleri (SVG dişli figürü 3, i18n sözlüğü 5, yedek kodu 3, gecikmeli yükleme 2, kit biçimi 2) taşınmadı: o arayüz taşınmıyor. Yedek kodu (GG1-) gerekirse E6'da |
| E3 | Pascaline cihazı, exploded-3d-q ile (PLAN-BIRLESIK bölüm 0; X0, X1 önce) | 999 + 1 = 1000 elde zinciri 3B'de; dersler kendiliğinden; parça sökülünce açıklanan arıza; audit 0, içerik 0, konsol 0, 7 görüntü | Hazırlık (4.18): motor `broken` parametresi, oynatıcıda `mech` |
| E4 | 9 başyapıt | Her biri exploded-3d-q ile; GearsGears PLAN ölçütü + audit 0, içerik 0, konsol 0, 7 görüntü | |
| E5 | 26 istasyon | 39'un hepsi açılır, kaynak listeli | |
| E6 | Atölye 'Dişli tezgâhı' | 5 parçalı düzenek, oran ve yön doğru, kilitlenme uyarısı | |
| E7 | Oynatıcıda klavye, PNG (parçalara ayırma X0'a taşındı) | Gerileme yok | |
| E8 | GearsGears sitesinin geleceği | Kaan karar verir (PLAN-BIRLESIK K1) | |
| E9 | Son denetim: 50 + 39 cihaz, a11y, kontrast, 390 px, TBT | Ölçümler yazılı | |

## 5. Açık kalanlar (GearsGears'tan devralınan, çözülmedi)

- Freeth Table S2 ile glif glif karşılaştırma yapılmadı: reCAPTCHA nedeniyle okunamadı.
- Carman ve Evans 2014 okunmadı.
- 3B için gerçek telefon ölçümü yok.
- 155 kaynağın tam metin okuması bitmedi. SOURCED etiketi 'aramada kaynak bulundu, tam metin okunmadı' demektir (stations.ts başlığı). Müze bunu kartta aynen söyler.
