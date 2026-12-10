# PC Topla

Bilgisayarı parça parça seç, 3B topla, BIOS'u ayarla, benchmark çalıştır. 2006–2026 masaüstü parçaları.
Pick the parts, build the PC in 3D, set up the BIOS, run benchmarks. Desktop parts from 2006 to 2026.

Plan: [docs/PLAN.md](docs/PLAN.md) · Veri kaynakları / data sources: [docs/research/data-sources.md](docs/research/data-sources.md)

## Durum / Status

Her şey 3B ve görsel öğretilir; sınav yok. / Everything is taught visually in 3D; no tests.

- **Parçaları tanı:** 18 parça yakından 3B (SSD, ekran kartı, işlemci ve grafik birimi, bellek, anakart, güç kaynağı, hava ve sıvı soğutucu, kasa fanı, HDD, SATA SSD, monitör, termal macun, ön panel, kasa, kablolar), ayrıca ATX dönemi (1995–2005) anakartı ve AT/ATX güç fişleri. Parçalarına ayır, çalışırken izle.
- **Topla:** rehberli, serbest veya senaryolu (yükseltme) toplama ve sökme, 3B sahnede; 26 uyumluluk kuralı canlı panelde ve 3B'de kırmızı.
- **Kurs:** 10 bölüm, 55 ders; ▶ ile 3B'de oynar.
- **Arıza laboratuvarı:** 10 örnek; belirtiyi gör, nedeni ve onarımı izle.
- **BIOS:** POST ekranı, hata ayıklama LED'leri, BIOS Flashback, EZ ve gelişmiş mod, eski metin görünümü, XMP/EXPO, TPM, Secure Boot, CSM, ReBAR, önyükleme sırası, canlı sıcaklık ve fan eğrisi, bellek eğitimi.
- **Benchmark** (model tahmini, kalibre edilmedi): işlemci, bellek, ekran kartı veya işlemcinin grafik birimi, PCIe; güç, disk ve denge; iki PC karşılaştırması. Oyun FPS yok: lisansı uygun ölçüm kaynağı bulunmadı.
- **Dönemler:** 1981'den bugüne; 1981–1994 IBM PC projesine bağlı.
- **Veri (2015–2026, Wikipedia sürüm bağlantılı):** 451 masaüstü işlemci (AM4, AM5, LGA1151, LGA1200, LGA1700, LGA1851; Athlon dahil; yerel grafik değerleri), 152 masaüstü ekran kartı (NVIDIA, AMD, Intel; bellek sürümleri ayrı), 62 yonga seti. Kasa, soğutucu, güç kaynağı, anakart, monitör ve kablo sınıfları.
- PC'ni kaydet, bağlantıyla paylaş, A4 kontrol listesi olarak yazdır. Telefonda ve düşük detay modunda çalışır. TR + EN.

## Geliştirme / Development

```
npm ci
npm run dev     # yerel sunucu / local server
npm test        # testler / tests
npm run build   # dist/ (GitHub Pages)
npm run e2e     # tarayıcıda uçtan uca denetim (Playwright + Chromium gerekir; önce build) / end-to-end browser checks
```

`main` dalına her push GitHub Actions ile GitHub Pages'e yayınlanır.

## Veri / Data

`data/` klasörü CC BY-SA 4.0 — [data/LICENSE.md](data/LICENSE.md), kaynaklar [data/SOURCES.md](data/SOURCES.md).
Veri üretimi / regenerate: `python3 -I tools/wp_cpus.py <sayfa-klasörü> data/families/{amd,intel}-cpu.json data/cpu/{amd,intel}.json`, `python3 -I tools/wp_chipsets.py <sayfa-klasörü> data/families/chipsets.json data/chipset/chipsets.json`,
`python3 -I tools/wp_gpus.py <sayfa-klasörü> data/families/nvidia-gpu.json data/gpu/nvidia.json`, `python3 -I tools/sources_md.py`

## Lisans / License

Kod / code: MIT — [LICENSE](LICENSE). 3B kit, `kaansavukduran/ibmpc` deposundaki `kit3d.js` dosyasından uyarlandı.
Bu proje Intel, AMD, NVIDIA veya bir anakart üreticisi ile bağlantılı değildir.
