# PC Topla

Bilgisayarı parça parça seç, 3B topla, BIOS'u ayarla, benchmark çalıştır. 2006–2026 masaüstü parçaları.
Pick the parts, build the PC in 3D, set up the BIOS, run benchmarks. Desktop parts from 2006 to 2026.

Plan: [docs/PLAN.md](docs/PLAN.md) · Veri kaynakları / data sources: [docs/research/data-sources.md](docs/research/data-sources.md)

## Durum / Status

Faz 1 (iskelet): 3B çalışma masası, parametrik anakart (E-ATX, ATX, mATX, ITX; DDR2–DDR5), TR + EN, testler.
Parça verisi henüz girilmedi.

## Geliştirme / Development

```
npm ci
npm run dev     # yerel sunucu / local server
npm test        # testler / tests
npm run build   # dist/ (GitHub Pages)
```

`main` dalına her push GitHub Actions ile GitHub Pages'e yayınlanır.

## Lisans / License

Kod / code: MIT — [LICENSE](LICENSE). 3B kit, `kaansavukduran/ibmpc` deposundaki `kit3d.js` dosyasından uyarlandı.
Bu proje Intel, AMD, NVIDIA veya bir anakart üreticisi ile bağlantılı değildir.
