# Sanal IBM PC 5150 · Plan (v0.1 · 2026-12-09)

Amaç: tarayıcıda, 3 boyutlu, gerçekten kullanılabilen bir IBM PC 5150; onu kullanmayı adım adım öğreten bir ders modu; GitHub Pages'te yayın.

## 1. Gerçek bilgi katmanı (model bu sayılardan beslenir)

| Parça | 5150 (1981) | Durum |
|---|---|---|
| İşlemci | Intel 8088, 4,77 MHz, 8087 FPU soketi boş | doğrulanacak (kaynak kartı ile) |
| RAM | anakartta 16–64 KB, kartlarla 640 KB'a kadar | doğrulanacak |
| ROM | BIOS 8 KB + Cassette BASIC 32 KB | doğrulanacak |
| Yuva | 5 adet 8-bit ISA | doğrulanacak |
| Disket | 5,25" tek yüz 160 KB (PC-DOS 1.0), sonra 360 KB | doğrulanacak |
| Ekran | MDA 80×25 metin (5151 yeşil monitör) veya CGA 320×200 / 640×200 | doğrulanacak |
| Klavye | 83 tuş, Model F (buckling spring) | doğrulanacak |
| Güç | 63,5 W PSU, sağ arka yanda büyük kırmızı şalter | doğrulanacak |

Sitede her sayı bir kaynak kartıyla gösterilecek; doğrulanamayan "doğrulanmadı" etiketi alır.

## 2. Mimari

```
index.html (Vite, GitHub Pages)
├─ 3D sahne (Three.js, kod ile üretilmiş model; hazır model kopyalanmaz)
│   ├─ sistem kutusu · 2 disket sürücüsü (kapak mandalı) · güç şalteri
│   ├─ monitör: emülatör ekranı CanvasTexture olarak tüpe yansır (eğrilik + tarama çizgisi shader)
│   ├─ 83 tuşlu klavye: her tuş tıklanabilir ve gerçek klavyeyle basılır (tuş iner, ses)
│   └─ kasa aç / patlatılmış görünüm: anakart, 8088, ROM, RAM sıraları, yuvalar, PSU
├─ Emülatör (v86, BSD lisansı, WebAssembly)
│   ├─ BIOS: SeaBIOS (açık kaynak) · İşletim sistemi: FreeDOS (GPL)
│   └─ kendi disket imajını sürükle-bırak ile takma (.img)
├─ Ders modu (sağ panel)
│   └─ görevler; ilerleme ekran belleği (0xB8000) okunarak otomatik kontrol, localStorage'da saklanır
└─ Anatomi figürleri (izometrik SVG, anatomy kiti): açılış sırası, disket okuma, ekran belleği
```

Neden bu seçim: IBM'in orijinal BIOS ROM'u ve PC-DOS telifli, depoda dağıtılamaz. v86 + SeaBIOS + FreeDOS
ile DOS'ta yapılan neredeyse her şey yapılır; zamanlama 8088 kadar yavaş değil (dürüst not sitede yazacak).
Alternatif: PCjs'in gerçek 5150 makinesi (gerçek ROM'lar, kendi sunucularında) gömülür; daha sadık ama dış siteye bağımlı.

## 3. Ders modu: görevler

1. Açma: şalter, POST, bellek sayımı, bip
2. Disketi tak, kapağı kapat, `A>` istemi
3. `DIR`, `DIR /W`, `CLS`, `VER`, `DATE`, `TIME`
4. Dosya yaz: `COPY CON NOT.TXT`, `TYPE`, `REN`, `DEL`
5. Klasörler: `MD`, `CD`, `RD`, `TREE`
6. `EDIT` ile metin düzenleme
7. BASIC: `PRINT`, `INPUT`, `FOR`, `GOTO`, `SOUND`, ilk oyun
8. Disket kopyala / biçimlendir: `DISKCOPY`, `FORMAT`
9. `AUTOEXEC.BAT` ve toplu iş dosyası
10. Grafik modu (CGA renkleri), kasa açma ve parça tanıma

Her görev: hedef · basılacak tuşlar · ipucu · otomatik kontrol · küçük tekrar sorusu.

## 4. Aşamalar ve kabul ölçütleri

| # | Aşama | Kabul ölçütü | Süre |
|---|---|---|---|
| P0 | İskelet + Pages yayını (Actions) | boş sahne canlı URL'de açılıyor | 0,5 sa |
| P1 | 3D model + yörünge kamera | 1× net PC, 4× yakında vida/derz/etiket var | 2–3 sa |
| P2 | Emülatör ekrana bağlı, klavye | FreeDOS açılıyor, `DIR` yazılıyor | 1,5 sa |
| P3 | Şalter, disket takma animasyonu, sesler | şalter kapalıyken ekran nokta olup sönüyor | 1 sa |
| P4 | Ders modu, 10 görev | her görev otomatik tamamlanıyor | 2 sa |
| P5 | Kasa açma, patlatılmış görünüm, parça kartları | 25+ parça tıklanınca açıklama | 2 sa |
| P6 | 2–3 izometrik anatomi figürü | anatomy denetimi `audit passed`, çizgi ucu 0 | 2–3 sa |
| P7 | Mobil, erişilebilirlik, Playwright testleri | 390 px'te kullanılabilir, konsol hatasız | 1 sa |

Tam sürüm (Epic): P0–P7, yaklaşık 10–13 saat.
Hero sürüm: P0–P4 + P5'in hafif hali (kasa kapağı açılır, 8–10 parça), yaklaşık 4–5 saat. P6 sonradan eklenebilir.

## 5. Sınırlar (dürüstçe)

- "Her şey" yazılım düzeyinde: DOS komutları, BASIC, düzenleyici, kendi disket imajların. Lotus 1-2-3 veya PC-DOS gibi telifli yazılımlar dahil edilmez; sahip olduğun imajı kendin takabilirsin.
- Donanım işlemleri (kasa açma, kart takma) etkileşimli canlandırmadır, elektrik düzeyinde simülasyon değildir.
- Site IBM'e bağlı değildir; tarihî bir bilgisayarın eğitim amaçlı canlandırmasıdır.
