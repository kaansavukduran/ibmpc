# exploded-3d: gelişmiş özellikler

Kaynak örnek: `kaansavukduran/ibmpc` (`src/main.js`, `src/tour.js`, `src/museum/kit3d.js`, `src/pc-model.js`).

## İçindekiler

1. Parça sökme ve yerine takma
2. Rehberli tur
3. Parça yokken sistem davranışı
4. Kesit ve X-ışını
5. Hareketli mekanizma ve alt montaj
6. Yazılı yüzeyler ve küçük yapıcılar
7. Vite/npm projesine ekleme
8. Performans

## 1. Parça sökme ve yerine takma

Ayrılma (explode) bütün modeli açar. Sökme tek parçayı alır ve masaya koyar. Üç aşamalı yol kullan; düz çizgide uçan parça yapay görünür.

```js
const removed = new Map(); // id -> { obj, home, desk, t, out }
function setPartOut(id, out, deskXZ) {
  let r = removed.get(id);
  if (!r) {
    const obj = P.get(id).obj; obj.updateWorldMatrix(true, true);
    const b = new THREE.Box3().setFromObject(obj), wp = obj.getWorldPosition(new THREE.Vector3());
    const deskWorld = new THREE.Vector3(deskXZ[0], wp.y - b.min.y + 0.3, deskXZ[1]); // parçanın tabanı masaya değsin
    r = { obj, home: obj.position.clone(), desk: obj.parent.worldToLocal(deskWorld), t: 0 };
    removed.set(id, r);
  }
  r.out = out;
}
// her karede:
for (const [, r] of removed) {
  r.t = follow(r.t, r.out ? 1 : 0, 1.8, dt);
  const lift = 22;                                   // önce yuvadan dik çık
  const p1 = Math.min(r.t / 0.3, 1);                 // kaldır
  const p2 = Math.min(Math.max((r.t - 0.3) / 0.5, 0), 1); // taşı
  const p3 = Math.max((r.t - 0.8) / 0.2, 0);         // indir
  const top = r.home.y + lift;
  r.obj.position.set(
    r.home.x + (r.desk.x - r.home.x) * p2,
    p3 > 0 ? top + (r.desk.y - top) * p3 : r.home.y + lift * p1,
    r.home.z + (r.desk.z - r.home.z) * p2);
}
```

Kurallar: Masadaki yer (`spot`) her parça için sabit ve çakışmasız olsun. "Hepsini yerine tak" düğmesi koy. Sökülen parçanın listedeki satırında durum yaz.

## 2. Rehberli tur

Tur verisi ayrı bir dizi olsun. Her durak: parça, sade cümle, benzetme. Ayrıntı kartı katlı kalır.

```js
export const TOUR = [
  { part: "psu", name: "Güç kaynağı", t: "Prizdeki elektriği küçük gerilimlere çevirir.", like: "Telefon şarj aletinin büyük ağabeyi." },
];
```

Akış: durağa geçince `select(id, true)` çağır, kamerayı kaydır, işaretçiyi parçaya koy. "Önceki / Sonraki" düğmeleri ve ilerleme (3 / 12) göster. Görülen parçaları bir `Set` içinde tut; tur sonunda "12 parçanın 12'sini gördün" yaz. Kapak kapalıysa önce kapağı aç, sonra kamerayı taşı.

## 3. Parça yokken sistem davranışı

En güçlü öğretim: "Bunu sökersen ne olur?" Sökme verisine bir `out` metni ekle ve durumu gerçekten değiştir.

```js
export const REMOVABLE = {
  psu: { spot: [-84, 30], out: "Güç kaynağı yok: şaltere basınca hiçbir şey olmaz." },
  ram: { spot: [-38, 44], out: "Bellek yok: açılış testi başta durur." },
};
const partOut = (id) => removed.get(id)?.out === true;
// güç verirken:
if (partOut("psu")) { toast("Hiçbir şey olmadı."); return; }
```

Kurallar: Cihaz açıkken sökmeye izin verme ("Önce kapat"). Davranış gerçek cihazla uyumlu olsun; emin değilsen metni "genelde" diye sınırla ya da yazma.

## 4. Kesit ve X-ışını

- **X-ışını:** dış kabuk parçalarına `opacity 0.15`, `depthWrite false` ver. İçteki parçalar tam görünür kalır. Kabuk parçalarına `shell: true` alanı ekle ve tek düğmeyle aç.
- **Kesit:** `renderer.localClippingEnabled = true`. Kabuk malzemelerine `clippingPlanes = [new THREE.Plane(new THREE.Vector3(-1,0,0), x)]` ver. Kesim yüzünü göstermek için malzemeye `side: THREE.DoubleSide` ver. Bir kaydırıcı düzlemin konumunu değiştirsin.

## 5. Hareketli mekanizma ve alt montaj

- Hareketli parçayı ayrı bir `Group` yap; dönme noktasını grubun orijinine koy. Örnek: disket kolu, açılır kapak, dişli.
- Değeri her karede `follow()` ile hedefe yaklaştır (üstel yumuşatma). Sabit adım kullanma: kare hızı değişince hız da değişir.
- Alt montaj: bir parça kendi içinde alt parçalara ayrılıyorsa `children: [...]` alanı ekle. Seçili parçaya çift tıklayınca yalnızca onun alt parçaları ayrılsın, diğerleri solsun.

## 6. Yazılı yüzeyler ve küçük yapıcılar

ibmpc kit fonksiyonları (`src/museum/kit3d.js`) yeniden kullanılabilir:

- `textTexture(lines, {w,h,bg,fg,font})`: canvas'tan doku; çip yazısı, etiket.
- `dip(pins, label)`: devre kartı çipi, pimler `InstancedMesh`.
- `board(w, d, {chips, seed})`: üstünde çipler olan kart; tohumlu rastgele, her açılışta aynı.
- `keyRows(rows)`: yazılı tuş dizisi; her tuşa `userData.key`.
- `tube(points, r, m)`: kablo ve boru (`CatmullRomCurve3` + `TubeGeometry`).
- `mat(color, roughness, metalness)`: önbellekli malzeme.

Doku için `colorSpace = SRGBColorSpace` ve `anisotropy = 8` ver; yoksa yazı soluk ve bulanık olur.

## 7. Vite/npm projesine ekleme

- `npm i three`. İçe aktarma: `import * as THREE from "three"`, eklentiler `three/addons/...`.
- Model bir modül olsun: `export function buildX() { return { root, parts } }`. Sahne, kamera ve döngü `main.js` içinde.
- `PARTS` verisi ve öğretici metinler ayrı dosyada olsun (`parts.js`, `tour.js`). Çeviri gerekirse dil başına dosya.
- GitHub Pages için `vite.config.js` içinde `base` ayarla.

## 8. Performans

- Piksel oranını sınırla: `Math.min(devicePixelRatio, 1.75)`.
- Gölge haritası 2048; gölge kamerasını modele sıkı oturt.
- 500'den çok tekrar eden mesh varsa `InstancedMesh` ya da `BufferGeometryUtils.mergeGeometries` kullan; ama seçilebilir parçaları birleştirme.
- Sekme görünmezken döngü kendiliğinden yavaşlar (`requestAnimationFrame`). Ek iş gerekmez.
