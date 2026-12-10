# Bilgisayardan önce (GearsGears içeriği)

Kaynak: `kaansavukduran/gearsgears` main 32ac861 (1.9.0), MIT. Plan: `docs/PLAN-ONCESI.md`.

- `data/`: istasyonlar (`stations.ts`), kaynaklar (`sources.json`), yapım bilgisi (`making.ts`, `making-sources.json`)
- `content/`: istasyon metinleri ve görevleri (TR/EN)
- `engine/`: saf hesap motorları (DOM yok): dişli dizisi çözücü (`model`, `solve`, `check`, `presets`), başyapıtlar (`masterpieces`), basit makineler (`simple`), yapım (`making-math`)

`engine/simple.ts` ve `engine/making-math.ts`, GearsGears'ın `widgets/simple.ts` ve `widgets/making.ts` dosyalarının saf (arayüzsüz) kısımlarıdır.
Testler: `tests/pre/` (GearsGears'ın içerik, motor, başyapıt ve yapım testleri; arayüz testleri taşınmadı, çünkü arayüz taşınmaz).
