# Montaj ve ilk kullanım · 4.44–4.56

Müzede 129 cihaz var. PC Topla’nın üç inceleme sayfasıyla birlikte 132 modelde 755 parça grubu bulunuyor. Aynı parça farklı cihazlarda yeniden sayılabilir. Cihazlara [tarih sırasıyla](ENVANTER.md) ulaşabilirsin.

## Evde nereden başlayabilirim?

1. [Kaldıraç](https://kaansavukduran.github.io/ibmpc/parca.html?d=lever&montaj=1) ile başla. Malzeme listesini incele. [A4 dosyasını](../public/ibmpc-kaliplar.pdf) %100 ölçekte bas. 50 mm çizgiyi cetvelle kontrol et. Kalıp ve kartonu üst üste koy. Kesme ve delme işini bir yetişkin yapsın.
2. [Eğik düzlemde](https://kaansavukduran.github.io/ibmpc/device.html?d=wedge&ders=1) yükü 4 cm ilerletince 1 cm yükseldiğini gör. Montajda parçayı elle sürükleyebilir veya yerleştirme çubuğunu kullanabilirsin.
3. [Çömlekçi çarkında](https://kaansavukduran.github.io/ibmpc/parca.html?d=potters-wheel&montaj=1&part=shaft) kovan iç çapını ve mil çapını karşılaştır. Kesitte mil sabit, kovan hareketlidir. [Ayrıntılı kılavuz](../public/comlekci-carki-montaj.pdf) hafif, elle döndürülen maket içindir.
4. [Palangada](https://kaansavukduran.github.io/ibmpc/parca.html?d=pulley&montaj=1) tek ipi dört makaradan geçir. Yalnız boş kâğıt kutu kullan. İpi 8 cm çekince ideal düzende kutu 2 cm yükselir.
5. [Pascaline](https://kaansavukduran.github.io/ibmpc/parca.html?d=pascaline&montaj=1) için son sayfadaki iki kadranı 09’a getir. Birler kadranını bir çizgi ilerlet. Onlar kadranını bu makette elle ilerletirsin. Makinenin kolu bu işi nasıl yapıyor, 3B model üzerinde izle.

## Parmağınla ilerlet

[Hareketli eğik düzlem](https://kaansavukduran.github.io/ibmpc/parca.html?d=wedge&montaj=1&kesit=1) açılınca çubuğu 4 cm’ye getir. Şema, montajdaki parçayı yerleştirme hareketinden bağımsız çalışır. **3B model** ile montaja dön. Seçtiğin kesiti paylaşmak için adresi kopyalayabilirsin.

- [Palanganın ip yolu](https://kaansavukduran.github.io/ibmpc/parca.html?d=pulley&montaj=1&kesit=1) dört ip kolunu ayrı renk ve numaralarla gösterir.
- [Pascaline](https://kaansavukduran.github.io/ibmpc/parca.html?d=pascaline&montaj=1&kesit=1) ve [Curta](https://kaansavukduran.github.io/ibmpc/parca.html?d=curta&montaj=1&kesit=1) şemalarında 09’dan 10’a geçişi üç aşamada inceleyebilirsin. Çizimler elde işlemini açıklar. İki makinenin iç mekanizması farklıdır.
- [IBM 5150’de dört kablo yolu](https://kaansavukduran.github.io/ibmpc/parca.html?d=ibmpc&montaj=1&kesit=1) ve [Raspberry Pi 4’te altı bağlantı adımı](https://kaansavukduran.github.io/ibmpc/parca.html?d=rpi4&montaj=1&kesit=1) arasında sürgüyle ilerle.

## Parça mı alacağım, modeli mi inceleyeceğim?

- 4.44–4.49 döneminde masaüstü düzenekleri, dişli aktarımı, saat, kart ve sayaç çalışmaları yer alır. Kâğıt modeller hareketin bir bölümünü gösterir. Kalıp dosyası ilk dokuz düzenek ve elde aktarımı içindir.
- 4.50’de pil, direnç ve LED örneği ile mantık işlemi ayrı anlatılır. Toplayıcı simülasyon olarak çalışır. Tarihî yüksek gerilim devreleri kurulmaz.
- 4.51–4.52’de KIM-1, Apple I, Atari 400/800, VIC-20, ZX81, BBC Micro, NEC PC-9801, MSX ve CPC 464 ortak öğretim kartını kullanır. Yaz, oku, son biti değiştir. Sekiz ışık ve yerleşim bu derse özgüdür. Özgün ROM veya fiziksel kart çizimi sunulmaz.
- [IBM 5150](https://kaansavukduran.github.io/ibmpc/parca.html?d=ibmpc&montaj=1) kablo haritası güç ve veri yollarını gösterir. Gerçek donanım için pin dizilimi vermez.
- 4.53–4.55’te dönem PC’leri, konsollar, taşınabilir cihazlar ve işletim sistemleri yer alır. Modelde inceleme grupları ayrı listelenir. Cihazın içine lehimli veya kapalı bileşenler modelde ayrılabilir. Gerçek cihazda yerinde bırak. [Raspberry Pi 4](https://kaansavukduran.github.io/ibmpc/parca.html?d=rpi4&montaj=1) için hazır kart, microSD, ekran, giriş aygıtları ve en son besleme sırasını izle.

## Doğrulama

4.56’da envanter TR ve EN sürümlerindeki parça kimliklerini, montaj başlangıcı ve sonunu, her parçanın bağlantısını, gözlem ve düzeltme bilgisini denetler. Kalıpları yeniden üretmek için sırasıyla `node tools/patterns.mjs` ve `node tools/print-patterns.mjs` çalıştırılır. İkinci komut Playwright Chromium kullanır.

Fiziksel prototipler üretilmedi. Dijital boyut kontrolü gerçek kâğıt kalınlığı, sürtünme, tolerans ve taşıma kapasitesini doğrulamaz. Envanterde 44 cihazın tarihî kaynak incelemesi bekliyor. Katalog bağlantıları tek başına doğrulama sayılmaz.
