# 4.41 · Zaman çizgisi ve rehberli dersler

12 Aralık 2026 · [Önceki sürüm](YAYIN-4.40.md) · [Envanter](ENVANTER.md)

## Derse başlarken

[Müzede](https://kaansavukduran.github.io/ibmpc/) 120 çalışan model 11 dönem içinde sıralanır. Tarih öncesindeki ilk iki alet için kesin bir icat tarihi bilinmiyor. Kaldıraçla başlayıp eğik düzleme geçiyoruz. Aynı yılın cihazlarında katalog sırası korunuyor. Dokuz araştırma kaydı ilgili yılın altında ayrı açılır. Bunlar için henüz etkileşimli model yok.

- [Eğik düzlemde](https://kaansavukduran.github.io/ibmpc/device.html?d=wedge&ders=1) 4 cm düğmesine dokun. Yük 1 cm yükselir. 8 cm ile yüksekliği karşılaştır. Parçalar turunda yükü söküp geri tak.
- [386 PC’de](https://kaansavukduran.github.io/ibmpc/index.html#st-win3) BIOS ve DOS rehberleri var. Dokuz eski rozet konusunun her biri ilgili cihazın yanında yer alıyor. Eski cihaz bağlantıları da rehberli derse yönlendiriliyor.
- [IBM PC 5150’de](https://kaansavukduran.github.io/ibmpc/ibm-pc.html) bölüm notlarını istediğin anda açabilirsin. Önceki sürümde kaydedilen ders konumları ve tamamlanan adımlar korunur.
- [Terminal Kadıköy’de](https://kaansavukduran.github.io/ibmpc/terminal.html) açıklama ve örnek çözüm doğrudan açılabilir. Tamamlanan derslerin notlarını komut defterinden tekrar okuyabilirsin.

## Terminal Kadıköy kaynak karşılaştırması

12 Aralık’ta kaynak deponun iki dalı da [1.39.0 sürümünü](https://github.com/kaansavukduran/terminalkadikoy/tree/a6f8863a647af30f40257531db94701d0845cb9f) gösteriyordu. IBMPC 4.40.3 ile kaynak sürümün 24 ders dosyası birebir aynıydı. Müze için menü, ilerleme, laboratuvar yolları ve çevrimdışı kullanım değişiklikleri korunuyor. 4.41 sürümünde açıklama, ipucu ve defter değişiklikleri yalnızca müzedeki kopyaya uygulanıyor.

Yeni bir kaynak sürümünü karşılaştırmak için önce git geçmişinde iki sürümün de bulunduğundan emin ol. Bu sürümün başlangıç karşılaştırması aşağıdaki komutlarla tekrarlanabilir.

```sh
git ls-remote --heads https://github.com/kaansavukduran/terminalkadikoy.git
git diff --stat a6f8863:src 36229c8:src/apps/terminal/src
git diff --exit-code a6f8863:src/lessons 36229c8:src/apps/terminal/src/lessons
```

## Telefon kontrolü

Üretim derlemesinde `tools/museum-touch.mjs` 360, 390 ve 430 piksel genişlikte dokunma olaylarını kullanır. Mesafeyi elle ayarlar, sökülen yükün ekrandaki konumunu ölçer, sonra yerine takar. Sonraki cihaza geçişi, kaldığın cihazdan devam etmeyi ve eski BIOS bağlantısını da denetler. Bu kontrol Chromium’un mobil benzetiminde çalışır.
