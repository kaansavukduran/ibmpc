// Lessons: each mission is checked from the live 80x25 text screen and the machine state.
// ctx = { lines: string[25], state: { on, diskA, diskB, caseOpen, partsSeen:Set, keyClicks } }

/** True when a line matching `cmd` is on screen and a later line matches `out`. */
function after(lines, cmd, out) {
  let idx = -1;
  lines.forEach((l, i) => { if (cmd.test(l)) idx = i; });
  if (idx < 0) return false;
  return lines.slice(idx + 1).some((l) => out.test(l));
}
const has = (lines, re) => lines.some((l) => re.test(l));

export const MISSIONS = [
  {
    id: "power",
    title: "Bilgisayarı aç",
    why: "1981'de açma düğmesi önde değildi: kasanın sağ yanında, arkaya yakın büyük kırmızı bir şalterdi. Açınca BIOS önce kendini test eder (POST), sonra A: sürücüsündeki disketten işletim sistemini yükler.",
    steps: [
      "Kasanın sağ yanındaki kırmızı şaltere tıkla (ya da üstteki Güç düğmesine).",
      "Ekranda yazıların akmasını izle: önce BIOS, sonra FreeDOS çekirdeği.",
      "Sonunda <code>A:\\&gt;</code> yazısı ve yanıp sönen imleç belirir. Buna <b>komut istemi</b> denir: bilgisayar senden komut bekliyor.",
    ],
    check: ({ lines, state }) => state.on && has(lines, /A:\\>/),
  },
  {
    id: "ver",
    title: "İlk komutun: VER ve CLS",
    why: "DOS'ta her şey yazarak olur. Bir komut yazarsın, ENTER'a basarsın, bilgisayar yapar ve yeniden istemi gösterir.",
    steps: [
      "Klavyeden <kbd>VER</kbd> yaz ve <kbd>ENTER</kbd>'a bas: DOS'un sürümünü söyler.",
      "Sonra <kbd>CLS</kbd> yazıp ENTER'a bas: ekran temizlenir (Clear Screen).",
      "Yanlış yazarsan <kbd>BACKSPACE</kbd> (←) son harfi siler. Büyük/küçük harf fark etmez.",
    ],
    commands: ["VER", "CLS"],
    check: ({ lines }) => after(lines, />\s*VER\s*$/i, /FreeCom version|FreeDOS/i),
  },
  {
    id: "dir",
    title: "Diskette ne var? DIR",
    why: "DIR (directory) bulunduğun yerdeki dosya ve klasörleri listeler. Her dosyanın adı en çok 8 harf, uzantısı 3 harftir: <code>BENIOKU.TXT</code> gibi. Uzantı dosyanın türünü söyler: .TXT metin, .EXE/.COM program, .BAT komut listesi, .BAS BASIC programı.",
    steps: [
      "<kbd>DIR</kbd> yaz, ENTER. Sol sütunda adlar, &lt;DIR&gt; yazanlar klasör.",
      "Şimdi <kbd>DIR /W</kbd> dene: /W bir <b>anahtar</b>dır, komutun davranışını değiştirir (wide = geniş liste).",
      "En alttaki <i>bytes free</i>, diskette kalan boş yerdir.",
    ],
    commands: ["DIR", "DIR /W"],
    check: ({ lines }) => after(lines, />\s*DIR\s+\/W/i, /bytes free/i),
  },
  {
    id: "cd",
    title: "Klasörlerde gezin: CD",
    why: "Klasör (DOS'ta dizin) dosyaları gruplar. CD (change directory) ile içine girersin. İstem, nerede olduğunu gösterir: <code>A:\\DERSLER&gt;</code> = A diskinde, DERSLER klasöründesin.",
    steps: [
      "<kbd>CD DERSLER</kbd> yaz, ENTER. İstem değişti mi?",
      "<kbd>DIR</kbd> ile içindekileri gör: BASIC programları (.BAS) ve NOT.TXT.",
      "Köke dönmek için <kbd>CD \\</kbd> (ters bölü kökü gösterir). Bir üst klasör için <kbd>CD ..</kbd>",
    ],
    commands: ["CD DERSLER", "DIR"],
    check: ({ lines }) => has(lines, /A:\\DERSLER>/i) && has(lines, /TAHMIN|SAYAC/i),
  },
  {
    id: "type",
    title: "Dosya oku: TYPE",
    why: "TYPE bir metin dosyasını ekrana döker. Uzun dosyalar hızla kayıp gider; o zaman <kbd>| MORE</kbd> ekleyip sayfa sayfa okursun (her sayfada bir tuşa bas).",
    steps: [
      "DERSLER klasöründeyken <kbd>TYPE NOT.TXT</kbd> yaz.",
      "Kökteki rehberi sayfa sayfa oku: <kbd>TYPE \\BENIOKU.TXT | MORE</kbd>",
    ],
    commands: ["CD \\DERSLER", "TYPE NOT.TXT"],
    check: ({ lines }) => after(lines, />\s*TYPE\s+\S*NOT\.TXT/i, /ornek metin/i),
  },
  {
    id: "copycon",
    title: "Kendi dosyanı yaz: COPY CON",
    why: "CON klavye demektir. <code>COPY CON AD.TXT</code> = klavyeden yazdığını AD.TXT dosyasına kopyala. Bitirmek için dosya sonu işareti gerekir: <kbd>F6</kbd> ya da <kbd>CTRL</kbd>+<kbd>Z</kbd>, sonra ENTER.",
    steps: [
      "<kbd>CD \\</kbd> ile köke dön, sonra <kbd>COPY CON MEKTUP.TXT</kbd> yaz, ENTER.",
      "Bir iki satır yaz (her satır sonunda ENTER).",
      "<kbd>CTRL</kbd>+<kbd>Z</kbd> bas (ya da <kbd>F6</kbd>; ekranda <code>^Z</code> görünür), sonra ENTER.",
      "Kontrol: <kbd>TYPE MEKTUP.TXT</kbd>",
    ],
    commands: ["CD \\", "COPY CON MEKTUP.TXT"],
    check: ({ lines }) => after(lines, />\s*COPY\s+CON\s+\S+/i, /\^Z/) && after(lines, />\s*TYPE\s+\S+/i, /\S/) && !after(lines, />\s*TYPE\s+\S+/i, /File not found/i),
  },
  {
    id: "edit",
    title: "Metin düzenleyici: EDIT",
    why: "COPY CON'da geri dönüp düzeltemezsin. EDIT tam ekran bir düzenleyicidir: ok tuşlarıyla gezinirsin, menüler ALT ile açılır.",
    steps: [
      "<kbd>EDIT MEKTUP.TXT</kbd> yaz: az önceki dosya açılır.",
      "Ok tuşlarıyla (ya da sayı tuş takımındaki 8 ↑ 2 ↓ 4 ← 6 →) gezin, bir satır ekle.",
      "Kaydet: <kbd>ALT</kbd> bas, <b>File</b> menüsünde <b>Save</b>. Çık: ALT, File, <b>Exit</b>.",
      "Değişikliği gör: <kbd>TYPE MEKTUP.TXT</kbd>",
    ],
    commands: ["EDIT MEKTUP.TXT"],
    check: ({ lines, state }) => state.editClosed && after(lines, />\s*TYPE\s+\S+/i, /\S/) && !after(lines, />\s*TYPE\s+\S+/i, /File not found/i),
  },
  {
    id: "basic",
    title: "Programlama: BASIC",
    why: "IBM PC'nin ROM'unda BASIC dili hazır gelirdi. Burada açık kaynak eşdeğeri BWBASIC var. Satır numaralı komutlar yazarsın, RUN ile çalıştırırsın.",
    steps: [
      "<kbd>BWBASIC</kbd> yaz. İstem <code>bwBASIC:</code> olur.",
      "Yaz: <kbd>10 PRINT \"MERHABA DUNYA\"</kbd> ENTER, <kbd>20 GOTO 10</kbd> ENTER.",
      "<kbd>RUN</kbd> yaz: sonsuz döngü! Durdurmak için <kbd>CTRL</kbd>+<kbd>C</kbd>.",
      "<kbd>LIST</kbd> programı gösterir, <kbd>SYSTEM</kbd> DOS'a döndürür.",
      "Bonus: <kbd>BWBASIC \\DERSLER\\TAHMIN.BAS</kbd> sayı tahmin oyunu.",
    ],
    commands: ["BWBASIC", "10 PRINT \"MERHABA\"", "RUN"],
    check: ({ lines }) => has(lines, /bwBASIC:\s*RUN/i) && after(lines, /bwBASIC:\s*RUN/i, /^(?!bwBASIC:)\s*\S/),
  },
  {
    id: "diskb",
    title: "İkinci disket: B: ve COPY",
    why: "PC'de iki disket sürücüsü vardı: A: ve B:. Dosyaları yedeklemek için bir disketten ötekine kopyalardın. Boş sürücüye erişince DOS 'Abort, Retry, Fail' diye sorar: diskti tak, R (retry) de.",
    steps: [
      "Masadaki mavi etiketli <b>BOŞ DİSKET</b>e tıkla: B: sürücüsüne girer ve kapağı kapanır.",
      "<kbd>B:</kbd> yaz: istem <code>B:\\&gt;</code> olur.",
      "<kbd>COPY A:\\DERSLER\\*.BAS B:</kbd> yıldız (*) 'hepsi' demektir.",
      "<kbd>DIR</kbd> ile kopyaları gör. A:'ya dönmek için <kbd>A:</kbd>",
    ],
    commands: ["B:", "COPY A:\\DERSLER\\*.BAS B:", "DIR"],
    check: ({ lines, state }) => state.diskB && has(lines, /B:\\>/i) && has(lines, /=>>\s*B:/i),
  },
  {
    id: "inside",
    title: "Kasayı aç, parçaları tanı",
    why: "IBM PC'yi başarılı yapan şey açık mimarisiydi: kapağı açıp kart ekleyebilirdin. İçeride işlemci, bellek, ROM, yuvalar ve güç kaynağı var.",
    steps: [
      "Üstteki <b>Kasayı aç</b> düğmesine bas (monitör kenara kayar, kapak kalkar).",
      "En az 4 parçaya tıkla: 8088 işlemci, RAM, ROM, güç kaynağı, ekran kartı…",
      "Her parçanın kartını oku. Bitince <b>Kasayı kapat</b>.",
    ],
    check: ({ state }) => state.caseOpen && state.partsSeen.size >= 4,
  },
];

export const PART_INFO = {
  cpu: ["Intel 8088 işlemci (CPU)", "Bilgisayarın beyni. Saniyede 4,77 milyon saat vuruşuyla (4,77 MHz) komutları sırayla yürütür. İçeride 16 bit çalışır ama dışarıyla 8 bitlik yoldan konuşur: bu, kartları ve çevre çipleri ucuzlattı."],
  fpu: ["8087 soketi (boş)", "Matematik yardımcı işlemcisi için yer. İsteğe bağlıydı; takılırsa ondalıklı sayı hesaplarını çok hızlandırırdı."],
  rom: ["ROM: BIOS + Cassette BASIC", "ROM (salt okunur bellek) elektrik kesilince silinmez. İlk çip BIOS: açılışta donanımı test eder (POST) ve disketten sistemi yükler. Diğer dördü Cassette BASIC: disket yoksa makine doğrudan BASIC ile açılırdı."],
  ram: ["RAM: çalışma belleği", "Programlar ve veriler çalışırken burada durur; elektrik gidince silinir. Her sırada 9 çip: 8'i veri, 9.'su parite (hata yakalama). 5150 en az 16 KB ile satıldı; bu sanal makinede 640 KB DOS belleği var."],
  support: ["Destek çipleri", "8253 zamanlayıcı saati tutar ve hoparlöre ses üretir. 8259 kesme denetleyicisi, örneğin bir tuşa basınca işlemciyi uyarır. 8237 DMA, disket verisini işlemciyi meşgul etmeden belleğe taşır. 8255 klavyeyi ve ayar anahtarlarını okur."],
  crystal: ["Kristal (14,31818 MHz)", "Titreşen kuvars, bilgisayarın kalp atışı. Frekans üçe bölünerek 4,77 MHz işlemci saati elde edilir; CGA renk sinyali de aynı kristalden gelir."],
  dipsw: ["DIP anahtarları", "Ayar menüsü yoktu: bellek miktarı, disket sürücü sayısı ve ekran türü bu küçük anahtarlarla elle ayarlanırdı."],
  slots: ["5 genişleme yuvası", "8 bitlik yuvalara ekran kartı, disket kartı, bellek kartı takılır. PC'nin açık mimarisi: başka firmalar da kart üretebildi."],
  cga: ["Renkli Grafik Adaptörü (CGA)", "Görüntüyü üretir: 80×25 karakter metin, 320×200 nokta 4 renk ya da 640×200 nokta 2 renk grafik. Arkadaki 9 iğneli soket renkli monitöre gider."],
  fdc: ["Disket denetleyici + şerit kablo", "İki disket sürücüsünü yönetir. Gri şerit kablo (kırmızı çizgi 1. teli gösterir) kartı sürücülere bağlar."],
  psu: ["Güç kaynağı", "Prizdeki elektriği çiplerin kullandığı düşük gerilimlere (+5 V, +12 V) çevirir ve fanıyla soğutur. Arkadaki ikinci priz monitörü besler: PC'yi açınca monitör de açılır."],
  driveA: ["Disket sürücüsü A:", "5,25 inçlik disket dakikada 300 tur döner, okuma kafası izleri okur. Kolu dikey çevirince kapak kapanır. Orijinali 160 KB tek yüzlüydü; buradaki sanal disket 1,44 MB."],
  driveB: ["Disket sürücüsü B:", "İkinci sürücü: yedek almak ve disket kopyalamak için. Boşken erişirsen DOS 'Abort, Retry, Fail?' diye sorar."],
  speaker: ["Hoparlör", "Tek bir küçük hoparlör. 8253 zamanlayıcının ürettiği kare dalgayla bip ve basit müzik çalar."],
  power: ["Güç şalteri", "Kırmızı şalter sağ yanda, arkaya yakın. Kapatınca ekran önce çizgiye, sonra noktaya iner: CRT tüpün ışını söner."],
  crt: ["CRT tüp", "Elektron ışını ekranın arkasındaki fosfor noktalarını satır satır tarar; noktalar ışık saçar. Tarama çizgilerini yakından görebilirsin."],
  monitorPower: ["Monitör", "5153 Renkli Ekran (1983). 1981'in ilk eşi yeşil yazılı 5151'di. Burada renkli olan seçildi."],
  disk: ["Disket", "Manyetik kaplı esnek plastik disk, karton kılıf içinde. Tıkla: sürücüye girer ya da çıkar."],
  keyboard: ["83 tuşlu klavye", "Yay bükülmeli (buckling spring) Model F klavye. Ok tuşları ayrı değil: sayı tuş takımındaki 8 4 6 2 tuşlarındadır. F1–F10 solda iki sütun."],
};
