// Course: chapters -> missions -> steps. Every step is checked from what the learner typed
// (ran), what is on the 80x25 screen (seen / after) and the machine state.
// ctx = { lines, state, ran(re), seen(re), after(cmdRe, outRe), count(re) }
// A step without `check` is a reading step and moves on with its `ack` button.
// target: a 3D part to point at (power, driveA, driveB, diskA, diskB, keyboard, screen, unit, monitor).

const C = (re) => new RegExp("^\\s*" + re + "\\s*$", "i"); // whole typed command

export const CHAPTERS = [
  // ───────────────────────────── 1 ─────────────────────────────
  {
    id: "c1",
    title: "Tanışma ve açma",
    missions: [
      {
        id: "parts",
        title: "Masadakiler",
        intro: "Bir IBM PC üç ana parçadan oluşur: <b>sistem birimi</b> (kasa: işlemci, bellek, disket sürücüleri içinde), <b>monitör</b> (ekran) ve <b>klavye</b>. Bir de bilgiyi taşıyan <b>disketler</b> var. 5150'de sabit disk yoktu: her şey disketten yüklenir. 5153 monitörün kendi açma düğmesi var; kablosu PC'nin arkasındaki prize takılır.",
        real: "Kasanın arkasında klavye soketi ve bir de kaset çalar soketi bulunur: en ucuz model disket sürücüsü olmadan, teyp kasetiyle satıldı.",
        steps: [
          { t: "Bunlar <b>disket sürücüleri</b>. Soldaki <b>A:</b>, sağdaki <b>B:</b>. Etikete dokun.", target: "lookDrive", check: ({ state }) => state.clicked.has("driveA") || state.clicked.has("driveB") },
          { t: "Bu da <b>monitör</b>. Etikete dokun.", target: "monitor", check: ({ state }) => state.clicked.has("crt") || state.clicked.has("monitorPower") },
          { t: "Masadaki <b>disketler</b>: programlar bunlarda durur. Etikete dokun.", target: "lookDisk", check: ({ state }) => state.clicked.has("disk") },
        ],
        recall: { q: "5150'de programlar ve dosyalar nerede saklanır?", a: "Disketlerde. Sabit disk yoktu; bilgisayar her açılışta işletim sistemini disketten yükler." },
      },
      {
        id: "floppy",
        title: "Disketi doğru takmak",
        intro: "Disket, karton kılıf içinde dönen manyetik bir plastik disktir. Sürücüye <b>etiket yukarı</b>, oval okuma penceresi öne gelecek şekilde itilir; sonra sürücünün <b>kolu aşağı çevrilir</b>. Kol kapanmadan bilgisayar diski okuyamaz.",
        real: "5,25 inçlik disketin kenarında bir çentik vardır. Çentiğin üstüne yapışkan bant yapıştırırsan disket <b>yazmaya karşı korunur</b>: yanlışlıkla silemezsin. Disketi bükme, manyetik yüzeye dokunma, mıknatıstan uzak tut.",
        steps: [
          { t: "Sistem disketini çıkar: A: sürücüsüne tıkla (ya da üstte <b>A: çıkar</b>). Kol yatay döner, disket masaya geri gelir.", target: "driveA", check: ({ state }) => !state.diskA },
          { t: "Şimdi beyaz etiketli <b>SİSTEM</b> disketine tıkla: sürücüye girer ve kol dikey kapanır.", target: "diskA", check: ({ state }) => state.diskA },
        ],
        recall: { q: "Disketi taktıktan sonra unutulmaması gereken hareket ne?", a: "Sürücünün kolunu kapatmak (aşağı çevirmek). Kol açıkken okuma kafası diske inmez." },
      },
      {
        id: "boot",
        title: "Açmak ve açılışı izlemek",
        intro: "Açılınca önce ROM'daki <b>BIOS</b> çalışır: belleği sayar, donanımı dener (buna <b>POST</b>, açılış testi denir). Sonra A: sürücüsündeki disketin ilk sektörünü okur ve işletim sistemini (DOS) belleğe yükler. Sonunda <code>A&gt;</code> görürsün: bu <b>komut istemi</b>dir; bilgisayar senden komut bekler.",
        real: "Gerçek 5150'de POST başarılıysa <b>tek kısa bip</b> duyulur. Sorun varsa ekrana sayı kodu çıkar: <code>301</code> klavye hatası (açarken tuşa basılıysa), <code>601</code> disket hatası. Disket takılı değilse disket yerine ROM'daki <b>Cassette BASIC</b> açılırdı.",
        steps: [
          { t: "Önce ekran: monitörün <b>sağ alttaki yuvarlak düğmesine</b> bas. Yeşil ışık PC açılınca yanacak. (Üstteki <b>Monitör</b> düğmesi de olur.)", target: "monitorPower", check: ({ state }) => state.monitorOn },
          { t: "Kasanın <b>sağ yanındaki kırmızı şaltere</b> tıkla. (Sağdan bakmak için sahneyi sürükleyip döndürebilirsin.)", target: "power", check: ({ state }) => state.on },
          { t: "Ekrana yazılar akacak. Sonunda <code>A&gt;</code> ve yanıp sönen imleç belirince hazırsın. Yakından görmek için üstte <b>Ekran</b> görünümüne geç.", target: "screen", check: ({ seen }) => seen(/^A>/) },
        ],
        recall: { q: "POST nedir, ne zaman çalışır?", a: "Power-On Self Test: açılışta BIOS'un belleği ve donanımı denetlemesi. Disketten sistem yüklenmeden önce çalışır." },
      },
      {
        id: "keys",
        title: "Klavyeyi tanımak",
        intro: "83 tuşlu klavyede ok tuşları ayrı değildir: sağdaki <b>sayı tuş takımında</b> (8 ↑, 2 ↓, 4 ←, 6 →). Solda iki sütun <b>F1–F10</b> işlev tuşu vardır. <b>↵ (Enter)</b> komutu çalıştırır, <b>← (Backspace)</b> son harfi siler.",
        real: "Model F klavyede Caps Lock ve Num Lock'un <b>ışığı yoktur</b>: büyük harf açık mı, yazarak anlarsın. Tuşlar yay bükülmesiyle çalışır ve yüksek sesle tıklar. Kendi klavyende ok tuşları da çalışır.",
        steps: [
          { t: "<kbd>VER</kbd> yaz ve <kbd>Enter</kbd>'a bas: DOS sürümünü söyler.", cmd: "VER", check: ({ ran, seen }) => ran(C("VER")) && seen(/FreeCom version/i) },
          { t: "Şimdi bir şey yaz ama Enter'a basma, sonra <kbd>Backspace</kbd> ile sil. Yanlış yazdığında hep böyle düzelteceksin.", ack: "Denedim" },
          { t: "<kbd>F3</kbd> tuşuna bas, sonra Enter: son komutu (VER) yeniden yazar. Uzun komutları tekrarlamak için çok işe yarar.", check: ({ count }) => count(/^A>\s*VER\s*$/i) >= 2 },
        ],
        recall: { q: "83 tuşlu klavyede yukarı ok nerede?", a: "Sayı tuş takımındaki 8 tuşunda (Num Lock kapalıyken)." },
      },
      {
        id: "reboot",
        title: "Yeniden başlatmak",
        intro: "Program kilitlenirse önce <kbd>Ctrl</kbd>+<kbd>C</kbd> dene: çalışan komutu durdurur. Olmazsa <b>sıcak açılış</b>: <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>Del</kbd> üçüne birlikte bas. Bilgisayar elektriği kesmeden yeniden başlar.",
        real: "Sıcak açılışta BIOS bellek testini atlar, daha hızlı açılır. Şalterle kapatıp açacaksan birkaç saniye bekle. Disket ışığı yanarken asla kapatma: o an yazılan dosya bozulabilir.",
        steps: [
          { t: "<kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>Del</kbd> bas. (3D klavyede Ctrl'e, Alt'a tıkla, sonra sayı takımındaki <b>. Del</b> tuşuna tıkla; ya da alttaki <b>C+A+Del</b> düğmesi.)", check: ({ state }) => state.rebooted },
          { t: "Yeniden <code>A&gt;</code> gelmesini bekle.", check: ({ state, seen }) => state.rebooted && seen(/^A>/) },
        ],
        recall: { q: "Bir program yanıt vermiyor. Sırayla ne denersin?", a: "Önce Ctrl+C (ya da Ctrl+Break), olmazsa Ctrl+Alt+Del, en son şalterle kapat-aç." },
      },
    ],
    quiz: [
      { q: "Açılışta ekranda 301 yazdı. Büyük ihtimalle sorun nerede?", opts: ["Disket", "Klavye", "Monitör"], a: 1, why: "3xx kodları klavyeyi gösterir; çoğu zaman açılırken bir tuşa basılı kalmıştır." },
      { q: "Disketi taktın ama 'Not ready' hatası alıyorsun. İlk kontrol?", opts: ["Kolu kapattım mı?", "Monitör açık mı?", "Caps Lock açık mı?"], a: 0, why: "Kol kapanmadan okuma kafası diske inmez; sürücü 'hazır değil' der." },
      { q: "5,25 inç diskette yazma koruması nasıl açılır?", opts: ["Çentiği bantla kapatarak", "Disketi ters takarak", "Etiketi sökerek"], a: 0, why: "5,25 inçte çentik kapalıysa disket korunur (3,5 inçte tersine, delik açıkken)." },
    ],
  },

  // ───────────────────────────── 2 ─────────────────────────────
  {
    id: "c2",
    title: "DOS'un dili",
    missions: [
      {
        id: "prompt",
        title: "İstem, tarih ve saat",
        intro: "<code>A&gt;</code> şunu söyler: <b>etkin sürücü A:</b>. Komut yazılır, Enter ile çalışır. Büyük/küçük harf fark etmez. <kbd>CLS</kbd> ekranı temizler.",
        real: "5150'nin pilli saati yoktu. PC-DOS her açılışta <code>Enter new date</code> ve <code>Enter new time</code> diye sorardı; tarihi girer ya da Enter'la geçerdin. Dosyaların tarihi buradan gelir.",
        steps: [
          { t: "<kbd>DATE</kbd> yaz. Tarihi gösterip yenisini sorar; değiştirmeden <kbd>Enter</kbd>'a bas.", cmd: "DATE", check: ({ ran, seen }) => ran(C("DATE")) && seen(/Current date is/i) },
          { t: "<kbd>TIME</kbd> ile saati gör, yine Enter ile geç.", cmd: "TIME", check: ({ ran, seen }) => ran(C("TIME")) && seen(/Current time is/i) },
          { t: "<kbd>CLS</kbd> ile ekranı temizle.", cmd: "CLS", check: ({ ran }) => ran(C("CLS")) },
        ],
        recall: { q: "5150 neden her açılışta tarihi sorar?", a: "İçinde pille çalışan bir saat yoktu; kapanınca saat bilgisi kaybolurdu." },
      },
      {
        id: "dir",
        title: "Dosyaları listelemek: DIR",
        intro: "<kbd>DIR</kbd> (directory, dizin) diskteki dosyaları listeler. Dosya adı en çok 8 harf + nokta + 3 harf <b>uzantı</b>dır: <code>BENIOKU.TXT</code>. Uzantı türü söyler: .TXT metin, .COM/.EXE program, .BAT komut listesi, .BAS BASIC programı. <code>&lt;DIR&gt;</code> yazanlar klasördür.",
        real: "PC-DOS 1.0 DIR'ı aynı biçimde gösterirdi; 160 KB'lık diskette ancak birkaç düzine dosya sığardı.",
        steps: [
          { t: "<kbd>DIR</kbd> yaz. En alttaki <i>bytes free</i> diskteki boş yerdir.", cmd: "DIR", check: ({ ran, seen }) => ran(C("DIR")) && seen(/bytes free/i) },
          { t: "<kbd>DIR /W</kbd>: <code>/W</code> bir <b>anahtar</b>dır, komutun davranışını değiştirir (wide, geniş liste).", cmd: "DIR /W", check: ({ ran, seen }) => ran(C("DIR\\s*/W")) && seen(/bytes free/i) },
          { t: "<b>Joker</b>: <code>*</code> 'herhangi bir şey' demektir. <kbd>DIR *.TXT</kbd> sadece metin dosyalarını listeler.", cmd: "DIR *.TXT", check: ({ ran, seen }) => ran(C("DIR\\s+\\*\\.TXT")) && seen(/BENIOKU\s+TXT/i) },
          { t: "Uzun listeler için <kbd>DIR /P</kbd> (sayfa sayfa) kullanılır; dene, istersen bir tuşla devam et.", cmd: "DIR /P", check: ({ ran }) => ran(C("DIR\\s*/P")) },
        ],
        recall: { q: "DIR *.BAS ne listeler?", a: "Uzantısı .BAS olan tüm dosyaları (BASIC programlarını)." },
      },
      {
        id: "folders",
        title: "Klasörler: CD, MD, RD",
        intro: "Klasör (DOS dilinde <b>dizin</b>) dosyaları gruplar. <kbd>CD AD</kbd> içine girer, <kbd>CD ..</kbd> bir üste çıkar, <kbd>CD \\</kbd> en üste (köke) döner. Tek başına <kbd>CD</kbd> nerede olduğunu söyler. <kbd>MD</kbd> klasör yapar, <kbd>RD</kbd> boş klasörü siler.",
        real: "Klasörler <b>DOS 2.0</b> (1983) ile geldi; ilk 5150'nin DOS 1.0'ında her şey tek listedeydi. <code>\\</code> (ters bölü) tuşu klavyede sol Shift'in yanındadır.",
        steps: [
          { t: "<kbd>CD DERSLER</kbd> ile ders klasörüne gir.", cmd: "CD DERSLER", check: ({ ran }) => ran(C("CD\\s+\\\\?DERSLER")) },
          { t: "<kbd>CD</kbd> yaz: nerede olduğunu gösterir (<code>A:\\DERSLER</code>).", cmd: "CD", check: ({ ran, seen }) => ran(C("CD")) && seen(/^A:\\DERSLER\s*$/i) },
          { t: "<kbd>DIR</kbd> ile içindekileri gör, sonra <kbd>CD ..</kbd> ile üste çık.", cmd: "CD ..", check: ({ ran }) => ran(C("CD\\s*\\.\\.")) || ran(C("CD\\s*\\\\")) },
          { t: "Kendi klasörünü yap: <kbd>MD BENIM</kbd>, içine gir: <kbd>CD BENIM</kbd>.", cmd: "MD BENIM", check: ({ ran }) => ran(C("(MD|MKDIR)\\s+\\\\?BENIM")) && ran(C("CD\\s+\\\\?BENIM")) },
          { t: "<kbd>CD \\</kbd> ile köke dön ve <kbd>TREE</kbd> yaz: klasör ağacını çizer.", cmd: "TREE", check: ({ ran, seen }) => ran(C("TREE.*")) && seen(/BENIM/i) },
        ],
        recall: { q: "CD .. ile CD \\ arasındaki fark?", a: "CD .. bir üst klasöre çıkar; CD \\ ne kadar derinde olursan ol doğrudan köke (en üst) döner." },
      },
      {
        id: "path",
        title: "Programları çalıştırmak ve PATH",
        intro: "DOS'ta program çalıştırmak için adını yazarsın: <code>MEM.EXE</code> için <kbd>MEM</kbd> yeter. DOS programı önce bulunduğun klasörde, sonra <b>PATH</b> listesindeki klasörlerde arar. Bulamazsa <code>Bad command or filename</code> der.",
        real: "Disket tabanlı sistemde programlar çoğu zaman ayrı disketlerdeydi: kelime işlemci disketini takar, onu çalıştırırdın. PATH komutu DOS 2.0 ile geldi.",
        steps: [
          { t: "<kbd>PATH</kbd> yaz: DOS'un programları aradığı klasörleri gösterir.", cmd: "PATH", check: ({ ran, seen }) => ran(C("PATH")) && seen(/PATH=/i) },
          { t: "Olmayan bir komut dene: <kbd>MERHABA</kbd>. Hata mesajını oku.", cmd: "MERHABA", check: ({ seen }) => seen(/Bad command or filename/i) },
          { t: "<kbd>MEM</kbd> yaz: bellek durumunu gösteren program <code>A:\\DOS</code> içinde; PATH sayesinde her yerden çalışır.", cmd: "MEM", check: ({ ran, seen }) => ran(C("MEM.*")) && seen(/Conventional/i) },
        ],
        recall: { q: "'Bad command or filename' ne anlama gelir?", a: "DOS yazdığın adla bir komut ya da program bulamadı: yazım hatası olabilir ya da program o klasörde/PATH'te değildir." },
      },
    ],
    quiz: [
      { q: "Hangisi geçerli bir DOS dosya adı?", opts: ["MEKTUPLARIM.TXT", "MEKTUP.TXT", "MEKTUP.TEXT"], a: 1, why: "Ad en çok 8, uzantı en çok 3 karakter olabilir (8.3 kuralı)." },
      { q: "A:\\OYUNLAR klasöründesin. Köke dönmenin en kısa yolu?", opts: ["CD ..", "CD \\", "CD A"], a: 1, why: "CD \\ her zaman köke döner; CD .. bir üste çıkar (burada ikisi de olurdu ama \\ her derinlikte çalışır)." },
      { q: "DIR /W'deki /W nedir?", opts: ["Dosya adı", "Anahtar (seçenek)", "Sürücü"], a: 1, why: "Bölü işaretiyle başlayan parçalar komutun davranışını değiştiren anahtarlardır." },
    ],
  },

  // ───────────────────────────── 3 ─────────────────────────────
  {
    id: "c3",
    title: "Dosyalarla çalışmak",
    missions: [
      {
        id: "type",
        title: "Okumak: TYPE ve MORE",
        intro: "<kbd>TYPE DOSYA</kbd> bir metin dosyasını ekrana döker. Uzun dosya hızla kayar; <code>| MORE</code> eklersen sayfa sayfa gösterir, her sayfada bir tuşa basarsın.",
        real: "Ekran kayarken durdurmak için gerçek PC'de <kbd>Ctrl</kbd>+<kbd>Num Lock</kbd> basılırdı; herhangi bir tuş devam ettirir.",
        steps: [
          { t: "<kbd>TYPE \\DERSLER\\NOT.TXT</kbd>: yol (klasör\\dosya) vererek başka klasördeki dosyayı da okuyabilirsin.", cmd: "TYPE \\DERSLER\\NOT.TXT", check: ({ seen }) => seen(/ornek metin dosyasidir/i) },
          { t: "Uzun bir yazı: <kbd>TYPE \\DERSLER\\OKU.TXT | MORE</kbd>. Sayfa sonunda bir tuşa bas.", cmd: "TYPE \\DERSLER\\OKU.TXT | MORE", check: ({ seen }) => seen(/IBM PC'NIN KISA HIKAYESI|-- son --|Acik mimari/i) },
        ],
        recall: { q: "| (dikey çizgi) ne işe yarar?", a: "Bir komutun çıktısını başka bir programa verir; burada TYPE'ın çıktısını MORE'a." },
      },
      {
        id: "copycon",
        title: "Yazmak: COPY CON",
        intro: "<b>CON</b> klavye demektir. <code>COPY CON AD.TXT</code> = klavyeden yazdığını AD.TXT'ye kopyala. Bitirmek için dosya sonu işareti: <kbd>Ctrl</kbd>+<kbd>Z</kbd> (ya da <kbd>F6</kbd>), sonra Enter.",
        real: "Düzenleyici açmadan kısa dosya yazmanın klasik yoludur; AUTOEXEC.BAT gibi dosyalar çoğu zaman böyle yazılırdı.",
        steps: [
          { t: "<kbd>CD \\</kbd> ile köke dön, <kbd>COPY CON MEKTUP.TXT</kbd> yaz, Enter.", cmd: "COPY CON MEKTUP.TXT", check: ({ ran }) => ran(C("COPY\\s+CON\\s+\\S+")) },
          { t: "Bir iki satır yaz (her satır sonunda Enter). Bitince <kbd>Ctrl</kbd>+<kbd>Z</kbd>, sonra Enter. Ekranda <code>^Z</code> görünür.", check: ({ seen }) => seen(/\^Z/) && seen(/^A>/) },
          { t: "Kontrol et: <kbd>TYPE MEKTUP.TXT</kbd>", cmd: "TYPE MEKTUP.TXT", check: ({ ran, after }) => ran(C("TYPE\\s+\\S+")) && after(/^A>\s*TYPE\s+\S+/i, /\S/) && !after(/^A>\s*TYPE\s+\S+/i, /not found/i) },
        ],
        recall: { q: "COPY CON'da dosyayı nasıl bitirirsin?", a: "Ctrl+Z (ya da F6) ile dosya sonu işareti koyup Enter'a basarak." },
      },
      {
        id: "edlin",
        title: "Dönemin düzenleyicisi: EDLIN",
        intro: "1981'de tam ekran düzenleyici yoktu: <b>EDLIN</b> satır satır çalışır. İstemi <code>*</code>'dır. <kbd>I</kbd> ekleme modunu açar, tek başına <kbd>.</kbd> yazılan satır modu kapatır. <kbd>L</kbd> listeler, bir <b>satır numarası</b> yazıp Enter o satırı düzenletir. <kbd>W</kbd> kaydeder, <kbd>Q</kbd> çıkar (<kbd>Y</kbd> ile onayla).",
        real: "Gerçek PC-DOS EDLIN'inde ekleme modu <kbd>Ctrl</kbd>+<kbd>C</kbd> ile kapanır ve <kbd>E</kbd> kaydedip çıkar. Buradaki FreeDOS sürümünde nokta ve W/Q kullanılır; mantık aynı.",
        steps: [
          { t: "<kbd>EDLIN LISTE2.TXT</kbd> yaz: <code>New file</code> ve <code>*</code> istemi gelir.", cmd: "EDLIN LISTE2.TXT", check: ({ seen }) => seen(/New file|lines? read/i) && seen(/^\*/) },
          { t: "<kbd>I</kbd> Enter. Üç satır yaz (her biri Enter), sonra tek başına <kbd>.</kbd> Enter.", check: ({ seen }) => seen(/^\s*:\s*\.\s*$/) },
          { t: "<kbd>1,3L</kbd> ile 1'den 3'e listele. Sonra <kbd>2</kbd> Enter: 2. satırı yeniden yazdırır, yeni halini yaz.", check: ({ seen }) => seen(/^\s*2:\*/) },
          { t: "<kbd>W</kbd> ile kaydet (<code>lines written</code>), <kbd>Q</kbd> ve <kbd>Y</kbd> ile çık.", check: ({ seen, state }) => seen(/lines? written/i) && seen(/^A>/) },
        ],
        recall: { q: "EDLIN'de ekleme modundan nasıl çıkılır (burada)?", a: "Tek başına bir nokta (.) yazıp Enter'a basarak." },
      },
      {
        id: "edit",
        title: "Tam ekran: EDIT",
        intro: "On yıl sonra gelen <b>EDIT</b> tam ekran çalışır: ok tuşlarıyla gezinir, yazarsın. Menü için <kbd>Alt</kbd>'a bas, <b>File → Save</b> kaydeder, <b>File → Exit</b> çıkar.",
        real: "EDIT, <b>MS-DOS 5.0</b> (1991) ile geldi; 5150'nin döneminde yoktu. Yine de DOS'u kullanan herkesin bildiği düzenleyicidir, o yüzden burada.",
        steps: [
          { t: "<kbd>EDIT MEKTUP.TXT</kbd> yaz.", cmd: "EDIT MEKTUP.TXT", onStart: (s) => { s.editSeen = false; s.editClosed = false; }, check: ({ state }) => state.editSeen },
          { t: "Ok tuşlarıyla en sona git, bir satır ekle. <kbd>Alt</kbd>, <b>F</b> (File), <b>S</b> (Save) ile kaydet.", ack: "Kaydettim" },
          { t: "<kbd>Alt</kbd>, <b>F</b>, <b>X</b> (Exit) ile çık.", check: ({ state }) => state.editClosed },
          { t: "<kbd>TYPE MEKTUP.TXT</kbd> ile eklediğin satırı gör.", cmd: "TYPE MEKTUP.TXT", check: ({ ran }) => ran(C("TYPE\\s+MEKTUP\\.TXT")) },
        ],
      },
      {
        id: "manage",
        title: "Kopyala, yeniden adlandır, sil",
        intro: "<kbd>COPY KAYNAK HEDEF</kbd> kopyalar, <kbd>REN ESKI YENI</kbd> adını değiştirir, <kbd>DEL AD</kbd> siler. Jokerler burada da çalışır: <code>DEL *.BAK</code>.",
        real: "DOS'ta çöp kutusu yoktu: silinen dosya gider. <code>DEL *.*</code> tüm klasörü boşaltır; DOS bu yüzden <code>Are you sure?</code> diye sorar.",
        steps: [
          { t: "<kbd>COPY MEKTUP.TXT YEDEK.TXT</kbd>", cmd: "COPY MEKTUP.TXT YEDEK.TXT", check: ({ ran, seen }) => ran(C("COPY\\s+\\S+\\s+\\S+")) && seen(/=>>/) },
          { t: "<kbd>REN YEDEK.TXT ESKI.TXT</kbd>, sonra <kbd>DIR *.TXT</kbd> ile gör.", cmd: "REN YEDEK.TXT ESKI.TXT", check: ({ ran }) => ran(C("REN(AME)?\\s+\\S+\\s+\\S+")) },
          { t: "<kbd>DEL ESKI.TXT</kbd> ile sil.", cmd: "DEL ESKI.TXT", check: ({ ran, seen }) => ran(C("(DEL|ERASE)\\s+\\S+")) && seen(/file removed|removed/i) },
        ],
        recall: { q: "Silinen dosya geri gelir mi?", a: "DOS'ta çöp kutusu yok; normalde hayır. (Sonraki sürümlerde UNDELETE gibi araçlar çıktı.)" },
      },
      {
        id: "redirect",
        title: "Yönlendirme: > >> | FIND SORT",
        intro: "<code>&gt;</code> bir komutun çıktısını ekrana değil <b>dosyaya</b> yazar; <code>&gt;&gt;</code> dosyanın sonuna ekler. <code>|</code> çıktıyı başka programa verir. <kbd>SORT</kbd> sıralar, <kbd>FIND \"metin\"</kbd> içinde metin geçen satırları süzer.",
        real: "Yönlendirme ve borular DOS 2.0 ile UNIX'ten esinlenerek geldi.",
        steps: [
          { t: "<kbd>DIR &gt; LISTEM.TXT</kbd>: ekrana bir şey yazmaz, liste dosyaya gider. <kbd>TYPE LISTEM.TXT</kbd> ile bak.", cmd: "DIR > LISTEM.TXT", check: ({ ran }) => ran(/^\s*DIR.*>\s*\S+/i) && ran(C("TYPE\\s+\\S+")) },
          { t: "Şehirleri sırala: <kbd>SORT &lt; \\DERSLER\\LISTE.TXT</kbd>", cmd: "SORT < \\DERSLER\\LISTE.TXT", check: ({ ran, seen }) => ran(/SORT/i) && seen(/^Adana\s*$/i) },
          { t: "Süz: <kbd>TYPE \\DERSLER\\LISTE.TXT | FIND \"an\"</kbd> (büyük/küçük harfe duyarlıdır).", cmd: "TYPE \\DERSLER\\LISTE.TXT | FIND \"an\"", check: ({ ran, seen }) => ran(/FIND/i) && seen(/^(Ankara|Antalya|Istanbul|Gaziantep|Adana)\s*$/i) },
        ],
        recall: { q: "> ile >> farkı?", a: "> dosyayı baştan yazar (eskisini siler); >> var olan dosyanın sonuna ekler." },
      },
      {
        id: "attrib",
        title: "Koruma: ATTRIB",
        intro: "Dosyaların <b>öznitelikleri</b> vardır: R (salt okunur), H (gizli), A (arşiv). <kbd>ATTRIB +R DOSYA</kbd> dosyayı silinmeye ve değiştirilmeye karşı korur, <kbd>-R</kbd> korumayı kaldırır.",
        real: "ATTRIB sonraki DOS sürümleriyle geldi; ilk yıllarda koruma disketteki çentik bandıyla yapılırdı.",
        steps: [
          { t: "<kbd>ATTRIB +R MEKTUP.TXT</kbd>", cmd: "ATTRIB +R MEKTUP.TXT", check: ({ ran, seen }) => ran(/ATTRIB\s+\+R/i) && seen(/R[A-]?\]\s*\S+|---R/i) },
          { t: "Silmeyi dene: <kbd>DEL MEKTUP.TXT</kbd>. Reddedilmeli.", cmd: "DEL MEKTUP.TXT", check: ({ seen }) => seen(/Permission denied|Access denied/i) },
          { t: "Korumayı kaldır: <kbd>ATTRIB -R MEKTUP.TXT</kbd>", cmd: "ATTRIB -R MEKTUP.TXT", check: ({ ran }) => ran(/ATTRIB\s+-R/i) },
        ],
      },
    ],
    quiz: [
      { q: "DIR > A.TXT yazdın, ekranda liste çıkmadı. Neden?", opts: ["Komut çalışmadı", "Çıktı A.TXT dosyasına gitti", "Disket dolu"], a: 1, why: "> çıktıyı ekran yerine dosyaya yönlendirir." },
      { q: "EDLIN'de istem hangisidir?", opts: ["A>", "*", ":"], a: 1, why: "* EDLIN'in komut istemidir; : ise ekleme modunda satır başında görünür." },
      { q: "'Access denied' / 'Permission denied' ne demek olabilir?", opts: ["Dosya salt okunur", "Dosya yok", "Komut yanlış"], a: 0, why: "Dosya ATTRIB +R ile korunuyor ya da disket yazmaya karşı korumalı." },
    ],
  },

  // ───────────────────────────── 4 ─────────────────────────────
  {
    id: "c4",
    title: "Disketler",
    missions: [
      {
        id: "driveb",
        title: "İkinci sürücü ve hatalar",
        intro: "Sürücü harfi yazıp Enter'a basarak sürücü değiştirirsin: <kbd>B:</kbd>. Boş sürücüye erişirsen DOS <code>Abort, Retry, Fail?</code> diye sorar: disketi takıp <kbd>R</kbd> (Retry, yeniden dene) ya da vazgeçip <kbd>A</kbd> / <kbd>F</kbd>.",
        real: "Tek sürücülü 5150'de <code>B:</code> yazınca DOS aynı sürücüyü B gibi kullanır ve 'B: için disketi tak' der: disketleri elle değiştirirsin.",
        steps: [
          { t: "B: boşken <kbd>DIR B:</kbd> yaz. Hata gelince <kbd>F</kbd> (Fail) ya da <kbd>A</kbd> ile vazgeç.", target: "driveB", cmd: "DIR B:", check: ({ state, seen }) => !state.diskB && seen(/Abort|general failure|not ready/i) || state.diskB },
          { t: "Masadaki mavi etiketli <b>BOŞ DİSKET</b>e tıkla: B:'ye girer.", target: "diskB", check: ({ state }) => state.diskB },
          { t: "<kbd>B:</kbd> yaz: istem <code>B&gt;</code> olur. <kbd>DIR</kbd> ile bak, sonra <kbd>A:</kbd> ile geri dön.", cmd: "B:", check: ({ seen, ran }) => seen(/^B>/) && ran(C("A:")) },
        ],
        recall: { q: "Abort, Retry, Fail'de R ne yapar?", a: "Retry: işlemi yeniden dener. Disketi takıp kolu kapattıktan sonra R'ye basarsın." },
      },
      {
        id: "format",
        title: "Biçimlendirmek: FORMAT",
        intro: "Yeni disket kullanılmadan önce <b>biçimlendirilir</b>: üzerine izler ve sektörler yazılır. <kbd>FORMAT B:</kbd> B:'deki diski biçimlendirir. <b>Dikkat:</b> diskteki her şey silinir; hangi sürücüyü yazdığını iki kez kontrol et.",
        real: "Gerçek PC-DOS <code>Insert new diskette for drive B: and strike ENTER when ready</code> der. <code>FORMAT B:/S</code> diske sistem dosyalarını da koyar: o disketten bilgisayar açılabilir.",
        steps: [
          { t: "B:'de boş disket takılı olsun. <kbd>FORMAT B:</kbd> yaz, sorulara Enter ile devam et; etiket (volume label) sorulunca bir ad yaz (en çok 11 harf).", cmd: "FORMAT B:", target: "driveB", check: ({ ran, seen }) => ran(/FORMAT\s+B:/i) && seen(/Format another|complete/i) },
          { t: "<code>Format another (y/n)?</code> sorusuna <kbd>N</kbd>.", check: ({ seen }) => seen(/^A>/) },
        ],
      },
      {
        id: "backup",
        title: "Yedeklemek: COPY ve XCOPY",
        intro: "Başka sürücüye kopyalamak için hedef olarak sürücü harfi verirsin: <kbd>COPY A:\\DERSLER\\*.BAS B:</kbd>. Klasörleriyle birlikte kopyalamak için <kbd>XCOPY KAYNAK HEDEF /S</kbd>.",
        real: "İki sürücülü PC'de yedek almak günlük işti. Tüm disketi birebir kopyalamak için <code>DISKCOPY A: B:</code> kullanılırdı (aynı biçimdeki iki disket gerekir). XCOPY sonraki DOS sürümlerinde geldi.",
        steps: [
          { t: "<kbd>COPY A:\\DERSLER\\*.BAS B:</kbd>", cmd: "COPY A:\\DERSLER\\*.BAS B:", check: ({ seen }) => seen(/=>>\s*B:/i) },
          { t: "<kbd>XCOPY A:\\DERSLER B:\\DERSLER /S /I</kbd>: klasörü olduğu gibi B:'ye taşır.", cmd: "XCOPY A:\\DERSLER B:\\DERSLER /S /I", check: ({ ran, seen }) => ran(/XCOPY/i) && seen(/copied|File\(s\)/i) },
          { t: "<kbd>DIR B:\\DERSLER</kbd> ile kontrol et.", cmd: "DIR B:\\DERSLER", check: ({ ran, seen }) => ran(/DIR\s+B:/i) && seen(/Directory of B:/i) },
        ],
      },
      {
        id: "label",
        title: "Disket adı: LABEL ve VOL",
        intro: "Her diskin bir <b>etiketi</b> (volume label) olabilir. <kbd>VOL B:</kbd> gösterir, <kbd>LABEL B:</kbd> değiştirir.",
        real: "Fiziksel kâğıt etikete de yazılırdı; yumuşak kalem kullan, tükenmez kalem disketi bastırıp bozabilir.",
        steps: [
          { t: "<kbd>VOL B:</kbd>", cmd: "VOL B:", check: ({ ran, seen }) => ran(/VOL/i) && seen(/Volume in drive B/i) },
          { t: "<kbd>LABEL B:</kbd> yaz, yeni bir ad gir (ör. YEDEK) ve Enter.", cmd: "LABEL B:", check: ({ ran }) => ran(/LABEL\s+B:/i) },
        ],
      },
    ],
    quiz: [
      { q: "FORMAT B: yerine yanlışlıkla FORMAT A: yazarsan ne olur?", opts: ["Hiçbir şey", "A:'daki sistem disketi silinir", "Sadece B: etkilenir"], a: 1, why: "FORMAT hangi sürücü yazılırsa onu siler; komutu çalıştırmadan önce harfi kontrol et." },
      { q: "Açılış disketi yapmak için hangi anahtar?", opts: ["/W", "/S", "/P"], a: 1, why: "FORMAT /S sistem dosyalarını da kopyalar (System)." },
    ],
  },

  // ───────────────────────────── 5 ─────────────────────────────
  {
    id: "c5",
    title: "Toplu iş dosyaları",
    missions: [
      {
        id: "bat1",
        title: "İlk .BAT dosyan",
        intro: "<b>.BAT</b> dosyası, sırayla çalışacak komutların listesidir. Adını yazınca hepsini çalıştırır. <code>ECHO metin</code> ekrana yazar, <code>@ECHO OFF</code> komutların kendisini gizler, <code>PAUSE</code> bir tuş bekler.",
        real: "Disketten program çalıştırmanın en yaygın yolu küçük .BAT dosyalarıydı: kullanıcı sadece <code>OYUN</code> yazardı.",
        steps: [
          { t: "<kbd>COPY CON SELAM.BAT</kbd> yaz, sonra şu satırları gir:<br><code>@ECHO OFF</code><br><code>ECHO Merhaba, ben bir toplu is dosyasiyim</code><br><code>PAUSE</code><br><code>DIR /W</code><br>ve <kbd>Ctrl</kbd>+<kbd>Z</kbd>, Enter.", check: ({ ran, seen }) => ran(/COPY\s+CON\s+\S+\.BAT/i) && seen(/\^Z/) },
          { t: "<kbd>SELAM</kbd> yaz: dosya çalışır. PAUSE'da bir tuşa bas.", cmd: "SELAM", check: ({ seen }) => seen(/Press any key|toplu is/i) },
        ],
      },
      {
        id: "bat2",
        title: "Değişken, döngü, seçim",
        intro: "<code>%1</code> komuttan sonra yazılan ilk sözcüktür. <code>FOR %%X IN (A B C) DO ECHO %%X</code> bir listede döner. <code>IF EXIST DOSYA</code> dosya varsa çalışır. <code>GOTO ETIKET</code> ve <code>:ETIKET</code> atlama yapar. <kbd>CHOICE</kbd> kullanıcıya seçim sordurur.",
        real: "CHOICE DOS 6 ile geldi; eskiden menüler %1 ile (OYUN 1, OYUN 2 gibi) yapılırdı.",
        steps: [
          { t: "<kbd>COPY CON SAY.BAT</kbd>, satırlar:<br><code>@ECHO OFF</code><br><code>FOR %%S IN (bir iki uc) DO ECHO Sayi: %%S</code><br><code>ECHO Merhaba %1</code><br>Ctrl+Z, Enter.", check: ({ ran, seen }) => ran(/COPY\s+CON\s+SAY\.BAT/i) && seen(/\^Z/) },
          { t: "<kbd>SAY DUNYA</kbd> yaz: <code>%1</code> yerine DUNYA gelir.", cmd: "SAY DUNYA", check: ({ seen }) => seen(/Sayi:\s*uc/i) && seen(/Merhaba\s+\S+/i) },
          { t: "Seçim: <kbd>CHOICE /C:EH Devam edilsin mi</kbd> yaz ve E ya da H'ye bas.", cmd: "CHOICE /C:EH Devam edilsin mi", check: ({ seen }) => seen(/\[E,H\]\?/i) },
        ],
      },
      {
        id: "autoexec",
        title: "AUTOEXEC.BAT ve PROMPT",
        intro: "DOS açılırken kökteki <b>AUTOEXEC.BAT</b>'ı kendiliğinden çalıştırır. Burada PATH ve PROMPT ayarlanır. <kbd>PROMPT $P$G</kbd> istemi yolu gösteren <code>A:\\DERSLER&gt;</code> biçimine çevirir ($P = yol, $G = &gt; işareti, $N = sürücü).",
        real: "PC-DOS'un varsayılan istemi <code>A&gt;</code> idi; <code>PROMPT $P$G</code> satırı neredeyse her AUTOEXEC.BAT'ta bulunurdu. AUTOEXEC.BAT yoksa DOS tarih ve saati sorardı.",
        steps: [
          { t: "<kbd>TYPE AUTOEXEC.BAT</kbd> ile açılış dosyasını oku.", cmd: "TYPE \\AUTOEXEC.BAT", check: ({ seen }) => seen(/PROMPT \$N\$G/i) },
          { t: "<kbd>PROMPT $P$G</kbd> yaz. İstem <code>A:\\&gt;</code> olur.", cmd: "PROMPT $P$G", check: ({ seen }) => seen(/^A:\\[^>]*>/) },
          { t: "Kalıcı yapmak istersen <kbd>EDIT \\AUTOEXEC.BAT</kbd> ile <code>$N$G</code>'yi <code>$P$G</code> yap ve kaydet. (İstersen şimdilik geç.)", ack: "Anladım" },
        ],
      },
    ],
    quiz: [
      { q: "@ECHO OFF ne yapar?", opts: ["Ekranı kapatır", "Çalışan komutların kendisini gizler", "Dosyayı siler"], a: 1, why: "Komutlar yine çalışır, sadece ekranda tek tek görünmez; @ o satırı da gizler." },
      { q: "DOS açılırken kendiliğinden çalışan dosya?", opts: ["CONFIG.TXT", "AUTOEXEC.BAT", "START.EXE"], a: 1, why: "AUTOEXEC.BAT (bu FreeDOS'ta ayrıca FDCONFIG.SYS ayarları)." },
    ],
  },

  // ───────────────────────────── 6 ─────────────────────────────
  {
    id: "c6",
    title: "BASIC ile programlama",
    missions: [
      {
        id: "basic1",
        title: "Doğrudan mod: hesap makinesi",
        intro: "IBM PC'nin ROM'unda <b>BASIC</b> dili hazır gelirdi. Burada açık kaynak eşdeğeri <kbd>BWBASIC</kbd> var. Numara vermeden yazdığın komut hemen çalışır: buna <b>doğrudan mod</b> denir.",
        real: "Disket yoksa 5150 doğrudan <b>Cassette BASIC</b> ile açılırdı. Diskli kullanımda <code>BASIC</code> ya da gelişmiş <code>BASICA</code> çalıştırılırdı. Komutların çoğu buradakilerle aynıdır.",
        steps: [
          { t: "<kbd>BWBASIC</kbd> yaz. İstem <code>bwBASIC:</code> olur.", cmd: "BWBASIC", check: ({ seen }) => seen(/^bwBASIC:/) },
          { t: "<kbd>PRINT 7 * 6</kbd> yaz: 42 çıkmalı. (* çarpma, / bölme)", cmd: "PRINT 7 * 6", check: ({ seen }) => seen(/^\s*42\s*$/) },
          { t: "<kbd>PRINT \"MERHABA\"</kbd>: tırnak içi metin olduğu gibi yazılır.", cmd: "PRINT \"MERHABA\"", check: ({ seen }) => seen(/^MERHABA\s*$/) },
        ],
      },
      {
        id: "basic2",
        title: "Program: satır numaraları",
        intro: "Başına numara koyduğun satırlar <b>programa</b> eklenir, hemen çalışmaz. <kbd>RUN</kbd> çalıştırır, <kbd>LIST</kbd> gösterir, <kbd>NEW</kbd> siler. Numaraları 10'ar artırmak araya satır eklemeye yer bırakır.",
        real: "Aynı numaralı satırı yeniden yazarsan eskisinin yerine geçer: BASIC'te düzeltme böyle yapılırdı.",
        steps: [
          { t: "<kbd>10 PRINT \"MERHABA DUNYA\"</kbd> ve <kbd>20 GOTO 10</kbd> yaz.", check: ({ ran }) => ran(/^\s*10\s+PRINT/i) && ran(/^\s*20\s+GOTO\s+10/i) },
          { t: "<kbd>RUN</kbd>: sonsuz döngü! <kbd>Ctrl</kbd>+<kbd>C</kbd> ile durdur.", cmd: "RUN", check: ({ ran, count }) => ran(C("RUN")) && count(/^MERHABA DUNYA/) >= 3 },
          { t: "<kbd>LIST</kbd> ile programı gör.", cmd: "LIST", check: ({ ran, seen }) => ran(C("LIST")) && seen(/^\s*20\s+GOTO/i) },
        ],
      },
      {
        id: "basic3",
        title: "Değişken, INPUT, IF",
        intro: "<b>Değişken</b> bir değeri tutan addır: <code>A = 5</code>. Metin tutanların sonu <code>$</code>'dır: <code>AD$</code>. <code>INPUT</code> kullanıcıdan değer ister, <code>IF ... THEN</code> koşula göre çalışır.",
        real: "BASICA'da da aynı: kısa değişken adları (A, B$) dönemin bellek kısıtından gelen bir alışkanlıktı.",
        steps: [
          { t: "<kbd>NEW</kbd>, sonra:<br><code>10 INPUT \"YASIN\"; Y</code><br><code>20 IF Y &gt;= 18 THEN PRINT \"YETISKIN\" ELSE PRINT \"COCUK\"</code><br>ve <kbd>RUN</kbd>.", check: ({ ran, seen }) => ran(/^\s*10\s+INPUT/i) && seen(/YETISKIN|COCUK/) },
        ],
      },
      {
        id: "basic4",
        title: "FOR döngüsü, SAVE ve LOAD",
        intro: "<code>FOR I = 1 TO 10 ... NEXT I</code> bir işi sayarak tekrarlar. <kbd>SAVE \"AD.BAS\"</kbd> programı diskete kaydeder, <kbd>LOAD \"AD.BAS\"</kbd> geri yükler. <kbd>SYSTEM</kbd> DOS'a döner.",
        real: "Cassette BASIC'te SAVE programı teybe kaydederdi; disket BASIC'inde diske.",
        steps: [
          { t: "<kbd>NEW</kbd>, sonra <code>10 FOR I = 1 TO 5</code>, <code>20 PRINT I, I * I</code>, <code>30 NEXT I</code>, <kbd>RUN</kbd>.", check: ({ seen }) => seen(/^\s*5\s+25\s*$/) },
          { t: "<kbd>SAVE \"KARE.BAS\"</kbd>, <kbd>NEW</kbd>, <kbd>LOAD \"KARE.BAS\"</kbd>, <kbd>LIST</kbd>.", check: ({ ran }) => ran(/^\s*SAVE/i) && ran(/^\s*LOAD/i) },
          { t: "<kbd>SYSTEM</kbd> ile DOS'a dön, <kbd>DIR *.BAS</kbd> ile dosyayı gör.", cmd: "SYSTEM", check: ({ ran, seen }) => ran(C("SYSTEM")) && seen(/KARE\s+BAS/i) },
        ],
      },
      {
        id: "basic5",
        title: "Hazır bir oyunu incele",
        intro: "Başkasının programını okumak en hızlı öğrenme yoludur. <code>\\DERSLER\\TAHMIN.BAS</code> bir sayı tahmin oyunu: <code>RND</code> rastgele sayı üretir, <code>INT</code> küsuratı atar.",
        steps: [
          { t: "<kbd>BWBASIC \\DERSLER\\TAHMIN.BAS</kbd> ile oyna.", cmd: "BWBASIC \\DERSLER\\TAHMIN.BAS", check: ({ seen }) => seen(/Bildin!/i) },
          { t: "Oyun bitince <kbd>LIST</kbd> yaz ve satırları oku: 80 ve 90'daki IF'ler ipucunu nasıl veriyor?", check: ({ ran, seen }) => ran(C("LIST")) && seen(/RANDOMIZE/i) },
          { t: "Değiştir: <code>30 S = INT(RND * 10) + 1</code> yazıp RUN: artık 1–10 arası. Bitince <kbd>SYSTEM</kbd>.", ack: "Yaptım" },
        ],
      },
    ],
    quiz: [
      { q: "PRINT A$ ile PRINT A farkı?", opts: ["Fark yok", "A$ metin, A sayı değişkenidir", "A$ hata verir"], a: 1, why: "Sonu $ olan değişkenler metin tutar." },
      { q: "Programı silmeden yeni satır 15 eklemek için?", opts: ["15 PRINT ... yaz", "NEW yaz", "RUN 15"], a: 0, why: "Numaralı satır yazınca araya yerleşir; LIST ile sıralı görürsün." },
    ],
  },

  // ───────────────────────────── 7 ─────────────────────────────
  {
    id: "c7",
    title: "Sistem, oyunlar ve donanım",
    missions: [
      {
        id: "system",
        title: "Bellek ve ekran modu",
        intro: "<kbd>MEM</kbd> belleği gösterir: DOS programları en çok <b>640 KB</b> 'geleneksel bellek' kullanabilir. <kbd>MODE CO40</kbd> ekranı 40 sütuna, <kbd>MODE CO80</kbd> 80 sütuna çevirir.",
        real: "40 sütun modu, CGA'yı ev televizyonuna bağlayanlar içindi: TV'de 80 sütun okunmazdı. 5150 16 KB ile satılır, kartlarla büyütülürdü.",
        steps: [
          { t: "<kbd>MEM</kbd>", cmd: "MEM", check: ({ seen }) => seen(/Conventional/i) },
          { t: "<kbd>MODE CO40</kbd>: harfler iki kat genişler. Sonra <kbd>MODE CO80</kbd> ile geri dön.", cmd: "MODE CO40", check: ({ ran }) => ran(/MODE\s+CO40/i) && ran(/MODE\s+CO80/i) },
        ],
      },
      {
        id: "games",
        title: "Oyun zamanı",
        intro: "<code>A:\\OYUNLAR</code>'da dört program var: <kbd>HANGMAN</kbd> (adam asmaca), <kbd>SUDOKU86</kbd> (8088 için yazılmış sudoku), <kbd>ELIZA</kbd> (1966'nın sohbet programı, İngilizce) ve <kbd>BLKDROP</kbd> (düşen bloklar). Çıkmak için çoğunda <kbd>Esc</kbd> ya da <kbd>Ctrl</kbd>+<kbd>C</kbd>.",
        real: "Dönemin oyunları disketle gelirdi: disketi takar, <code>DIR</code> ile .EXE/.COM ya da .BAT dosyasını bulup adını yazardın. Tam bu dersteki gibi.",
        steps: [
          { t: "<kbd>CD \\OYUNLAR</kbd> ve <kbd>DIR</kbd>: hangi programlar var?", check: ({ seen }) => seen(/HANGMAN\s+EXE|SUDOKU86/i) },
          { t: "Birini çalıştır (ör. <kbd>ELIZA</kbd>, ona İngilizce yaz). Çıkınca devam et.", ack: "Oynadım" },
        ],
      },
      {
        id: "inside",
        title: "Kasayı açmak",
        intro: "IBM PC'yi başarılı yapan şey <b>açık mimari</b>ydi: kapağı açıp kart ekleyebilirdin. Kapak arkadaki 5 vidayla tutulur, öne doğru kayarak çıkar.",
        real: "Kasayı açmadan önce bilgisayarı kapat ve fişi çek. Kartlara dokunmadan önce kasanın metaline dokunarak statik elektriğini boşalt.",
        steps: [
          { t: "Üstte <b>İçini aç</b>'a bas. Kapak kalkar, donanım turu başlar.", check: ({ state }) => state.caseOpen },
          { t: "Turda <b>Sonraki parça</b> ile en az 4 parçayı gez: güç kaynağı, işlemci, RAM, ROM…", check: ({ state }) => state.partsSeen.size >= 4 },
          { t: "Bir parçayı <b>Sök</b> ile çıkar, sonra <b>Yerine tak</b>. (İstersen eksikken bilgisayarı açıp ne olduğunu gör.)", ack: "Denedim" },
          { t: "Bitince <b>Kasayı kapat</b>.", check: ({ state }) => !state.caseOpen },
        ],
      },
      {
        id: "shutdown",
        title: "Doğru kapatmak",
        intro: "DOS'ta 'kapat' komutu yoktur. Doğru sıra: çalışan programdan çık (dosyaları kaydet), <code>A&gt;</code> istemine dön, <b>disket ışıkları sönük</b> olsun, disketleri çıkar, sonra şalteri kapat.",
        real: "Disketi sürücüde bırakmak kafayı yıpratmazdı ama taşırken çıkarılırdı. Monitör PC'nin prizinden beslendiği için onunla birlikte kapanır.",
        steps: [
          { t: "İstemde olduğundan emin ol (<code>A&gt;</code>).", check: ({ seen }) => seen(/^[A-Z](:\\[^>]*)?>/) },
          { t: "B: sürücüsünü boşalt (tıkla ya da <b>B: çıkar</b>).", target: "driveB", check: ({ state }) => !state.diskB },
          { t: "Kırmızı şalterle kapat: ekran çizgiye, sonra noktaya iner. Dosyaların bu tarayıcıda saklanır.", target: "power", check: ({ state }) => !state.on },
        ],
      },
    ],
    quiz: [
      { q: "Bilgisayarı kapatmadan önce neye bakarsın?", opts: ["Disket ışıkları sönük mü", "Caps Lock ışığı", "Saat"], a: 0, why: "Işık yanıyorsa sürücü okuyor/yazıyordur; o an kapatmak dosyayı bozabilir." },
      { q: "IBM PC'nin başarısının en büyük nedeni hangisi?", opts: ["En hızlı işlemci", "Açık mimari ve genişleme yuvaları", "Dahili sabit disk"], a: 1, why: "Şemalar ve BIOS yayımlandı; başkaları kart ve yazılım yapabildi, klonlar doğdu." },
    ],
  },
];

export const MISSIONS = CHAPTERS.flatMap((c) => c.missions.map((m) => ({ ...m, chapter: c.id })));

// Errors DOS prints and what they mean, for the coach.
export const COACH = [
  [/Bad command or filename/i, "DOS bu adla bir komut ya da program bulamadı. Yazımı kontrol et; program başka klasördeyse önce CD ile oraya git ya da tam yolunu yaz."],
  [/File not found/i, "Dosya bulunamadı. Adı doğru mu (8 harf + 3 harf uzantı)? Doğru klasörde misin? DIR ile bak."],
  [/Invalid drive/i, "Böyle bir sürücü yok. Bu PC'de yalnızca A: ve B: disket sürücüleri var (sabit disk yok)."],
  [/Abort, Retry, Fail|Abort, Retry, Ignore|general failure|not ready/i, "Sürücü okunamıyor: disket takılı değil ya da kol açık. Disketi takıp R (Retry) bas, vazgeçmek için F ya da A."],
  [/Permission denied|Access denied|Write protect/i, "Yazma reddedildi: dosya salt okunur (ATTRIB -R ile kaldır) ya da disket korumalı."],
  [/CHDIR failed|Invalid directory|Path not found/i, "Böyle bir klasör yok. DIR ile <DIR> yazan adlara bak; köke dönmek için CD \\."],
  [/Required parameter missing/i, "Komut bir şey bekliyor: dosya ya da sürücü adı eksik. Örn. COPY KAYNAK HEDEF."],
  [/Invalid (parameter|switch)/i, "Anahtar ya da parametre tanınmadı. Bölü (/) ile yazılan seçeneği kontrol et."],
  [/Syntax error/i, "BASIC bu satırı anlayamadı: tırnakları, virgülleri ve komut yazımını kontrol et."],
  [/Duplicate file name|File exists/i, "Bu adla zaten bir dosya var: başka bir ad seç."],
  [/Insufficient disk space|Disk full/i, "Diskette yer kalmadı: gereksiz dosyaları DEL ile sil ya da başka disket kullan."],
  [/Unable to open file/i, "Dosya açılamadı: yanlış ad ya da boşluk hatası olabilir (COPY CON ile ad arasında boşluk bırak)."],
];

// Reference card: every command with a one-line meaning and a try-able example.
export const DICTIONARY = [
  ["Temel", [
    ["DIR", "dosyaları listeler", "DIR /W"], ["CLS", "ekranı temizler", "CLS"], ["VER", "DOS sürümü", "VER"],
    ["DATE", "tarihi gösterir/ayarlar", "DATE"], ["TIME", "saati gösterir/ayarlar", "TIME"], ["A: B:", "sürücü değiştirir", "A:"],
  ]],
  ["Klasörler", [
    ["CD", "klasöre girer / nerede olduğunu söyler", "CD \\DERSLER"], ["CD ..", "bir üste çıkar", "CD .."],
    ["MD", "klasör yapar", "MD YENI"], ["RD", "boş klasörü siler", "RD YENI"], ["TREE", "klasör ağacı", "TREE"],
    ["DELTREE", "klasörü içiyle siler (dikkat)", "DELTREE YENI"],
  ]],
  ["Dosyalar", [
    ["TYPE", "metin dosyasını gösterir", "TYPE BENIOKU.TXT"], ["MORE", "sayfa sayfa gösterir", "TYPE \\DERSLER\\OKU.TXT | MORE"],
    ["COPY", "kopyalar", "COPY BENIOKU.TXT KOPYA.TXT"], ["COPY CON", "klavyeden dosya yazar", "COPY CON NOT2.TXT"],
    ["REN", "adını değiştirir", "REN KOPYA.TXT K2.TXT"], ["DEL", "siler", "DEL K2.TXT"], ["XCOPY", "klasörleriyle kopyalar", "XCOPY A:\\DERSLER B:\\D /S /I"],
    ["ATTRIB", "öznitelik (R gizli...)", "ATTRIB"], ["FC", "iki dosyayı karşılaştırır", "FC \\DERSLER\\NOT.TXT \\BENIOKU.TXT"],
  ]],
  ["Metin ve süzgeç", [
    ["EDLIN", "satır düzenleyici (1981)", "EDLIN DENEME.TXT"], ["EDIT", "tam ekran düzenleyici", "EDIT DENEME.TXT"],
    ["FIND", "satır süzer", "TYPE \\DERSLER\\LISTE.TXT | FIND \"an\""], ["SORT", "sıralar", "SORT < \\DERSLER\\LISTE.TXT"],
    ["> >>", "çıktıyı dosyaya yazar / ekler", "DIR > LISTE3.TXT"],
  ]],
  ["Disket", [
    ["FORMAT", "biçimlendirir (siler!)", "FORMAT B:"], ["DISKCOPY", "disketi birebir kopyalar", "DISKCOPY A: B:"],
    ["LABEL", "disk adını değiştirir", "LABEL B:"], ["VOL", "disk adını gösterir", "VOL"],
  ]],
  ["Sistem", [
    ["MEM", "bellek durumu", "MEM"], ["MODE", "ekran modu", "MODE CO80"], ["PATH", "program arama yolları", "PATH"],
    ["PROMPT", "istemi değiştirir", "PROMPT $P$G"], ["ECHO", "metin yazar", "ECHO MERHABA"], ["CHOICE", "seçim sorar", "CHOICE /C:EH"],
  ]],
  ["Programlar", [
    ["BWBASIC", "BASIC dili", "BWBASIC"], ["HANGMAN", "adam asmaca", "HANGMAN"], ["SUDOKU86", "sudoku", "SUDOKU86"],
    ["ELIZA", "1966 sohbet programı", "ELIZA"], ["BLKDROP", "düşen bloklar", "BLKDROP"],
  ]],
  ["Tuşlar", [
    ["Ctrl+C", "çalışanı durdurur", null], ["Ctrl+Z / F6", "dosya sonu", null], ["F3", "son komutu yeniden yazar", null],
    ["Ctrl+Alt+Del", "yeniden başlatır", null], ["Shift+PrtSc", "gerçek PC'de ekranı yazıcıya basar", null],
  ]],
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
  crt: ["CRT tüp", "Elektron ışını ekranın arkasındaki fosfor noktalarını satır satır tarar; noktalar ışık saçar. Çift tıkla: kullanım moduna geçer."],
  monitorPower: ["Monitörün açma düğmesi", "5153 Renkli Ekran'ın (1983) kendi düğmesi. Monitör PC'nin arkasındaki prize takılır: düğmesi açıksa PC'nin şalteriyle birlikte açılır, kapalıysa PC çalışsa da ekran karanlık kalır. 1981'in ilk eşi yeşil yazılı 5151'di."],
  disk: ["Disket", "Manyetik kaplı esnek plastik disk, karton kılıf içinde. Tıkla: sürücüye girer ya da çıkar."],
  keyboard: ["83 tuşlu klavye", "Yay bükülmeli (buckling spring) Model F klavye. Ok tuşları ayrı değil: sayı tuş takımındaki 8 4 6 2 tuşlarındadır. F1–F10 solda iki sütun."],
};
