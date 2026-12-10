# PC Topla

Bilgisayarı parça parça seç, 3B topla, BIOS'u ayarla, benchmark çalıştır. 2006–2026 masaüstü parçaları.
Pick the parts, build the PC in 3D, set up the BIOS, run benchmarks. Desktop parts from 2006 to 2026.

Plan: [docs/PLAN.md](docs/PLAN.md) · Veri kaynakları / data sources: [docs/research/data-sources.md](docs/research/data-sources.md)

## Durum / Status

- 3B çalışma masası, parametrik anakart (E-ATX, ATX, mATX, ITX; DDR2–DDR5), TR + EN.
- 451 masaüstü işlemci, Athlon dahil, yerel grafik değerleriyle (AM4, AM5, LGA1151, LGA1200, LGA1700, LGA1851) ve 152 masaüstü ekran kartı (bellek sürümleri ayrı) (NVIDIA, AMD, Intel; 2016–2026), her biri Wikipedia sürüm bağlantısı ile.
- Uyumluluk motoru: 17 kural, canlı panel.
- 62 yonga seti (AM4, AM5, LGA1151, LGA1200, LGA1700, LGA1851): hız aşırtma, PCIe, işlemci desteği ve BIOS güncellemesi gereği.
- Kasa, soğutucu ve güç kaynağı sınıfları; tepe güç tahmini.
- Rehberli toplama (anakart üstü 10 adım): 3B sahnede doğru yere tıkla, parça yerine oturur, koç hatayı açıklar. Sökme modu da var.
- BIOS: POST ekranı, hata ayıklama LED'leri, BIOS Flashback, 5 sekmeli genel UEFI kurulumu (XMP/EXPO, TPM, Secure Boot, CSM, ReBAR, önyükleme sırası), F10 onayı ve açılış sonucu.
- Benchmark (model tahmini, kalibre edilmedi): işlemci tek/çok çekirdek, bellek, ekran kartı FP32, bellek, VRAM, PCIe; A kurulumu ile karşılaştırma; BIOS ayarları sonuca yansır.
- Arıza örnekleri: 10 örnek; belirtiyi gör, nedeni ve onarımı adım adım izle.
- Kurs: 8 ders, 3B gösterim ve uygulamada deneme; sınav yok.
- Dönemler: 1981'den bugüne PC toplama; 1981 IBM PC projesine bağlanır.
- Parçaları 3B tanı: 16 parça yakından (kasa ve kablolar dahil), ayrıca ATX dönemi (1995–2005) anakartı ve AT/ATX güç fişleri; rehberli, serbest veya senaryolu toplama; kursta 55 ders ▶ ile 3B'de oynar; 26 uyumluluk kuralı 3B'de kırmızı; BIOS'ta EZ modu, eski metin görünümü, canlı sıcaklık ve fan eğrisi, bellek eğitimi; benchmark'ta güç, disk ve denge; 2015–2021 Intel LGA1151 ve LGA1200 işlemcileri ve yonga setleri; PC'ni kaydet, paylaş, A4 kontrol listesi olarak yazdır; telefonda ve düşük detay modunda çalışır.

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
Veri üretimi / regenerate: `python3 -I tools/wp_cpus.py <sayfa-klasörü> data/families/amd-cpu.json data/cpu/amd.json`,
`python3 -I tools/wp_gpus.py <sayfa-klasörü> data/families/nvidia-gpu.json data/gpu/nvidia.json`, `python3 -I tools/sources_md.py`

## Lisans / License

Kod / code: MIT — [LICENSE](LICENSE). 3B kit, `kaansavukduran/ibmpc` deposundaki `kit3d.js` dosyasından uyarlandı.
Bu proje Intel, AMD, NVIDIA veya bir anakart üreticisi ile bağlantılı değildir.
