# PC Topla

Bilgisayarı parça parça seç, 3B topla, BIOS'u ayarla, benchmark çalıştır. 2006–2026 masaüstü parçaları.
Pick the parts, build the PC in 3D, set up the BIOS, run benchmarks. Desktop parts from 2006 to 2026.

Plan: [docs/PLAN.md](docs/PLAN.md) · Veri kaynakları / data sources: [docs/research/data-sources.md](docs/research/data-sources.md)

## Durum / Status

- 3B çalışma masası, parametrik anakart (E-ATX, ATX, mATX, ITX; DDR2–DDR5), TR + EN.
- 256 masaüstü işlemci (AM4, AM5, LGA1700, LGA1851), her biri Wikipedia sürüm bağlantısı ile.
- Uyumluluk motoru: 9 kural, canlı panel.
- Ekran kartı, anakart modeli, güç kaynağı ve kasa verisi henüz yok.

## Geliştirme / Development

```
npm ci
npm run dev     # yerel sunucu / local server
npm test        # testler / tests
npm run build   # dist/ (GitHub Pages)
```

`main` dalına her push GitHub Actions ile GitHub Pages'e yayınlanır.

## Veri / Data

`data/` klasörü CC BY-SA 4.0 — [data/LICENSE.md](data/LICENSE.md), kaynaklar [data/SOURCES.md](data/SOURCES.md).
Veri üretimi / regenerate: `python3 -I tools/wp_cpus.py <sayfa-klasörü> data/families/amd-cpu.json data/cpu/amd.json`

## Lisans / License

Kod / code: MIT — [LICENSE](LICENSE). 3B kit, `kaansavukduran/ibmpc` deposundaki `kit3d.js` dosyasından uyarlandı.
Bu proje Intel, AMD, NVIDIA veya bir anakart üreticisi ile bağlantılı değildir.
