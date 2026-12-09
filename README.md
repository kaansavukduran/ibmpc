# Sanal IBM PC 5150

1981 IBM Personal Computer'ın tarayıcıda çalışan 3 boyutlu canlandırması.
Kırmızı şalterle aç, disket tak, DOS komutları yaz, BASIC ile program yaz, kasayı açıp parçaları incele.
Sağdaki ders paneli 10 görevle adım adım öğretir; görevler ekrandaki sonucu görünce kendiliğinden tamamlanır.

**Canlı:** https://kaansavukduran.github.io/ibmpc/

## Nasıl çalışıyor

| Katman | Ne |
|---|---|
| 3D | Three.js, kodla üretilmiş model (`src/pc-model.js`): kasa, 2 disket sürücüsü, monitör, 83 tuşlu klavye, iç parçalar |
| Ekran | v86 emülatörünün tuvali CRT gölgelendiricisine doku olarak gider (`src/crt.js`): eğri cam, tarama çizgileri, kapanınca çizgi-nokta |
| Bilgisayar | [v86](https://github.com/copy/v86) (x86 → WebAssembly) + SeaBIOS + FreeDOS 1.3 disketi |
| Dersler | `src/lessons.js`: 10 görev, kontrol 80×25 metin ekranından |

## Geliştirme

```bash
npm install
npm run dev
```

Disketleri FreeDOS paketlerinden yeniden üretmek için (curl, unzip, mtools gerekir):

```bash
npm run disk
```

Tarayıcı testi (Playwright):

```bash
node tools/shot.mjs http://localhost:5173/ shots/test '[{"click":"#btn-power","wait":15000,"screen":1}]'
```

## Lisanslar

Kod: MIT. FreeDOS bileşenleri GPL / BSD / kamu malı (kaynaklar: https://www.ibiblio.org/pub/micro/pc-stuff/freedos/files/repositories/1.3/),
v86 BSD-2, SeaBIOS LGPL. Bu proje IBM ile bağlantılı değildir.
