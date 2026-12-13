# Bilgisayar Müzesi

[Müzeyi aç](https://kaansavukduran.github.io/ibmpc/) · [Cihazlar ve parçalar](docs/ENVANTER.md) · [Sürüm notları](CHANGELOG.md) · [4.41 yayın defteri](docs/YAYIN-4.41.md)

Mekanik hesap makinelerinden ev bilgisayarlarına, konsollara ve güncel PC montajına uzanan 129 cihazlık kronoloji. Atölye, PC Topla ve Terminal Kadıköy aynı gezinme ve ilerleme kaydını paylaşır.

[Eğik düzlem dersinde](https://kaansavukduran.github.io/ibmpc/device.html?d=wedge&ders=1) 4 cm’yi seç. Yükün ne kadar yükseldiğini sahnenin altından oku. **Parçalar** ile yükü söküp takabilir, **Mekanizma** ile ölçümleri inceleyebilirsin. Modelin sağ alt köşesindeki düğme görünümü büyütür. **Ders** sekmesi kaldığın adıma geri döner.

Telefonda alttaki oklarla zamanda ilerle veya cihazı listeden seç. **Parçalar** görünümünde bir parçayı seçip **Tek göster**’e dokun. **Yerinde gör** ile bütüne dön. **Malzeme** sekmesinde seçtiğin parçanın ölçülerini ve temin bilgilerini bulabilirsin. **Montaj** sekmesi aynı parçayı açar.

[Çarkı kendin kur](https://kaansavukduran.github.io/ibmpc/parca.html?d=potters-wheel&montaj=1&kur=1). Parçayı sürükle, sürgüyü Takılı ucuna kaydır veya **Yerine tak**’a dokun. **Kullanım** ile çalışan modele dön. Uzun açıklamalarda sayfa okları yalnızca metni değiştirir.

### Terminal Kadıköy

Müze [Terminal Kadıköy 1.39.0](https://github.com/kaansavukduran/terminalkadikoy/tree/a6f8863) içeriğini kullanır. [Terminalde](https://kaansavukduran.github.io/ibmpc/terminal.html) önce bilgisayarın sistemini, ardından o sistemdeki terminali seç. WSL ve Git Bash Windows altında yer alır. Dersler müzedeki rehberli anlatımı kullanır.

### Parçaları tanı

[Şaduf dersinde](https://kaansavukduran.github.io/ibmpc/device.html?d=shaduf&ders=0&lang=tr) önce suyun tarlaya nasıl taşındığını oku. **Parçalar** sekmesinde her parçanın görevini öğrenirken modelde ayrılışını izle. **Yerinde gör** düğmesi parçanın nereye bağlandığını gösterir. Bu görünüm çalışan düzeneği değiştirmez. **Sök** düğmesi olan parçalarda eksik parçanın etkisini ayrıca deneyebilirsin.

[Şadufun kovasını yakından incele](https://kaansavukduran.github.io/ibmpc/parca.html?d=shaduf&part=effort&lang=tr). **Tek göster** ile yalnızca kovayı ve askısını gör. **Montajda gör** ile maketi kurmaya geç.

### Evde montaj

[10 sayfalık A4 kalıp dosyası](https://kaansavukduran.github.io/ibmpc/ibmpc-kaliplar.pdf) · [Montaj kapsamı ve doğrulama](docs/MONTAJ-4.56.md)

İlk dokuz düzenek için kalıpları gerçek boyutta bas. Son sayfada Pascaline’in elde aktarımını iki kadranla elle canlandırabilirsin. Kesim ve delme işini bir yetişkin yapsın.

**Montaj** ekranında parçayı üstteki listeden seç. **Hazırla** ile başla. **Yerleştir** adımında hareketi duraklatıp tekrar izleyebilir, **Kontrol** adımında bağlantıyı inceleyebilirsin. Bilgisayarda küçük parçaya tıklayarak onu tek başına büyüt. Tüm malzemeler için **Malzeme → Tüm liste** yolunu izle.

- [Çömlekçi çarkı](https://kaansavukduran.github.io/ibmpc/parca.html?d=potters-wheel&montaj=1) için [PDF rehberinin 3. sayfasını](https://kaansavukduran.github.io/ibmpc/comlekci-carki-montaj.pdf) gerçek boyutta bas. Ölçek çizgisinin 50 mm olduğunu kontrol et. Kesiti açarak sabit pimin ve dönen kovanın konumunu karşılaştır. Elle dönen hafif makete ağırlık veya motor ekleme.
- [Raspberry Pi 4](https://kaansavukduran.github.io/ibmpc/parca.html?d=rpi4&montaj=1) için hazır kart ve dış bağlantılarla ilerle. Kart üzerinde lehimli gelen parçalar modelde yapıyı anlatmak için ayrılır.

## Sanal IBM PC 5150

1981 IBM Personal Computer'ın tarayıcıda çalışan 3 boyutlu canlandırması.
Monitörün düğmesine bas, kırmızı şalterle PC'yi aç, disketi sürücüye tak, kendi klavyenle DOS komutları yaz,
EDIT/EDLIN ile dosya düzenle, BASIC ile program yaz, disket biçimlendir, toplu iş dosyası yaz, kasayı açıp parçaları incele.

**Kurs:** 7 bölüm, 32 ders, sıfırdan "gerçek bir IBM PC'nin başına oturunca kullanabilecek" seviyeye.
Her ders adım adım ilerler: adımlar ekrandaki sonucu ve yazdığın komutu görünce kendiliğinden tamamlanır,
3D işaretçi nereye tıklayacağını gösterir, hata yazarsan koç ekrandaki hata mesajını açıklar.
Derslerde gerçek 5150’ye ilişkin notlar, kısa özetler ve açıklamalı bölüm notları var.
**Komut sözlüğü** her komutu bir örnekle dener.

**Kullan modu:** ekrana yaklaşır, panel kapanır, o anki adım altta tek satır kalır. **Net ekran** emülatör görüntüsünü
piksel piksel gösterir (telefonda kendiliğinden açılır). Türkçe Q klavye çalışır; telefonda yazdığın her harf canlı gider.
Disketler tarayıcıda saklanır: sayfayı kapatsan da dosyaların durur.

**Canlı:** https://kaansavukduran.github.io/ibmpc/

## Nasıl çalışıyor

| Katman | Ne |
|---|---|
| 3D | Three.js, kodla üretilmiş model (`src/pc-model.js`): kasa, 2 disket sürücüsü, monitör, 83 tuşlu klavye, iç parçalar |
| Ekran | v86 emülatörünün tuvali CRT gölgelendiricisine doku olarak gider (`src/crt.js`): eğri cam, tarama çizgileri, kapanınca çizgi-nokta |
| Bilgisayar | [v86](https://github.com/copy/v86) (x86 → WebAssembly) + SeaBIOS + FreeDOS 1.3 disketi |
| Kurs | `src/lessons.js` (içerik), `src/tutor.js` (adım takibi, koç, sorular, sözlük) |
| Giriş | `src/input.js`: düzene göre karakter + özel tuşlar için XT tarama kodları, telefonda canlı alan |
| Kalıcılık | `src/storage.js`: IndexedDB'de disket görüntüleri |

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

Ayrıntılı kayıt (her paket, sürüm, kaynak yeri): [docs/LISANSLAR.md](docs/LISANSLAR.md).

Kod: [MIT](LICENSE). FreeDOS bileşenleri GPL / BSD / kamu malı (kaynaklar: https://www.ibiblio.org/pub/micro/pc-stuff/freedos/files/repositories/1.3/),
v86 BSD-2, SeaBIOS LGPL, [jsnes](https://github.com/bfirsh/jsnes) Apache-2.0 (NES emülasyonu), [gameboy-emulator](https://github.com/roblouie/gameboy-emulator) ISC (Game Boy emülasyonu). `public/roms/muze-demo.nes` ve `muze-demo.gb` bu proje için yazıldı (`tools/demo-nes.py`, `tools/demo-gb.py`), MIT. Bu proje IBM ile bağlantılı değildir.
