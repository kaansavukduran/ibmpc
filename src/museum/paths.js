// Concept paths (plan section 8): lessons that cut across devices. Each stop names a device, the lesson to do there
// (its index in that device's lesson list) and what to notice. Progress comes from each device's own saved lesson list.
export const PATHS = [
  {
    id:"medya",title:"Oyunu nereden okur, nereye kaydeder?",titleEn:"Where does the game load and save?",
    stops:[
      ["megadrive",3,"Kartuşun içindeki oyun ve kayıt alanını karşılaştır.","Compare game and save areas in a cartridge."],
      ["gamecube",3,"Optik diskten oyna, hafıza kartına kaydet.","Play from an optical disc and save to a memory card."],
      ["psp",3,"UMD ile Memory Stick’in görevlerini ayır.","Distinguish the roles of UMD and Memory Stick."],
      ["switch",3,"TV moduna geç. Kayıt ana ünitede kalır.","Dock the console. Saves stay on the main unit."],
      ["seriesx",3,"Disk lisansı doğrular. Oyun SSD’den yüklenir.","The disc verifies the licence. Game data loads from SSD."],
      ["seriess",3,"Optik sürücüsüz modelde kurulum ve kayıt SSD’yi paylaşır.","Without an optical drive, install and save share an SSD."],
      ["deckoled",3,"Oyun modundan Linux masaüstüne geç.","Go from game mode to the Linux desktop."]
    ],
  },
  {
    id:"mekanik", title:"Çarktan hesap makinesine", titleEn:"From wheels to calculators",
    stops:[
      ["lever",1,"İki kol arasındaki uzunluk oranı kuvveti ve yolu belirler.","The ratio between two arm lengths determines force and travel."],
      ["wedge",1,"Kamanın eğik yüzeyinde yolun kuvveti nasıl değiştirdiğini ölç.","Measure how travel along a wedge changes the required force."],
      ["shaduf",1,"Karşı ağırlık, su kaldırırken kovanın yükünü hafifletir.","A counterweight helps lift a bucket of water."],
      ["antikythera",1,"Dişli sayıları iki dönme hızının oranını belirler. Yıl çarkından Ay döngüsüne geç.","Tooth counts set the ratio of two speeds. Follow the year wheel to the lunar cycle."],
      ["south-pointing",1,"Tekerlek ve mil çiftlerinin yol farkını kullanarak yönü koru.","Use the difference in travel between two wheels and axles to keep a bearing."],
      ["al-jazari",1,"Krank kolunun yarıçapını düz bir piston hareketine bağla.","Relate the crank radius to the straight stroke of a piston."],
      ["spring-clock",2,"Bir kaldıraç gibi çalışan fuzenin değişken kolu yayın azalan çekişini dengeler.","A fusee acts like a lever. Its changing arm compensates for the weakening pull of a spring."],
      ["pascaline",2,"Bir tek dişin hareketini 999 + 1 işleminde tüm basamaklara aktar.","Pass a single tooth of movement through all the digits in 999 + 1."],
    ],
  },
  {
    id: "acilis", title: "Açılış: elle girilen programdan UEFI'ye", titleEn: "Start-up: from hand-entered programs to UEFI",
    stops: [
      ["altair", 2, "ROM bile yok: program ön paneldeki anahtarlarla bayt bayt elle girilir.", "Not even a ROM: the program is entered byte by byte with the front-panel switches."],
      ["c64", 1, "Açar açmaz hazır: işletim sistemi ve BASIC ROM'da kalıcı olarak yazılı.", "Ready the moment it is on: the operating system and BASIC are written permanently in ROM."],
      ["ibmpcat", 1, "BIOS belleği sayar, CMOS'taki ayarları okur, sonra işletim sistemini diskten yükler.", "The BIOS counts memory, reads the settings in CMOS, then loads the operating system from disk."],
      ["win3", 1, "Aynı POST ve BIOS sırası, bu kez megabaytlarca bellek ve daha hızlı bir 386 ile.", "The same POST and BIOS order, now with megabytes of memory and a faster 386."],
      ["win10", 1, "UEFI: fareli, grafik ayar ekranı ve Secure Boot.", "UEFI: a graphical setup screen with a mouse, and Secure Boot."],
      ["copilotpc", 1, "UEFI ve TPM 2.0: açılış zincirindeki her parça imzayla doğrulanır.", "UEFI and TPM 2.0: every link of the boot chain is checked by signature."],
    ],
  },
  {
    id: "komut", title: "Komut satırı: anahtarlardan PowerShell'e", titleEn: "The command line: from switches to PowerShell",
    stops: [
      ["altair", 2, "Komut yok, klavye yok: anahtarlarla ikili sayı girilir.", "No commands, no keyboard: binary numbers go in with switches."],
      ["spectrum", 1, "BASIC komutları tek tuşla: PRINT için P tuşu yeter.", "BASIC keywords on single keys: P alone types PRINT."],
      ["c64", 2, "Satır numaralı programlar: RUN ile çalışır, LIST ile görünür.", "Programs with line numbers: RUN starts them, LIST shows them."],
      ["win3", 2, "MS-DOS: DIR, CD, COPY ile dosyalar ve klasörler.", "MS-DOS: files and folders with DIR, CD and COPY."],
      ["linux", 2, "bash: küçük programları borularla (|) birbirine bağlamak.", "bash: chaining small programs together with pipes (|)."],
      ["win10", 4, "PowerShell: metin yerine nesneler geçen komutlar.", "PowerShell: commands that pass objects instead of text."],
    ],
  },
  {
    id: "arayuz", title: "Grafik arayüz: Alto'dan dokunmatik ekrana", titleEn: "Graphical interface: from the Alto to the touchscreen",
    stops: [
      ["alto", 1, "Pencere, simge ve fare ilk kez bir arada: bir araştırma laboratuvarında.", "Windows, icons and a mouse together for the first time: in a research lab."],
      ["mac128", 1, "Aynı fikir satın alınabilir bir kişisel bilgisayarda.", "The same idea on a personal computer people could buy."],
      ["win1", 3, "Windows 1.0: pencereler üst üste binmez, yan yana dizilir.", "Windows 1.0: windows do not overlap, they are tiled side by side."],
      ["win95", 2, "Başlat menüsü ve görev çubuğu: bugün hâlâ kullandığımız düzen.", "The Start menu and taskbar: the layout we still use today."],
      ["iphone", 1, "Fare yerine parmak: dokunmatik ekran ve çoklu dokunuş.", "A finger instead of a mouse: a touchscreen and multi-touch."],
    ],
  },
  {
    id: "depolama", title: "Depolama: kasetten SSD'ye", titleEn: "Storage: from cassette to SSD",
    stops: [
      ["spectrum", 5, "Program ses olarak kasete kaydedilir: yüklemek dakikalar sürer.", "Programs are saved to tape as sound: loading takes minutes."],
      ["c64", 4, "Disket: istediğin dosyaya doğrudan gidebilirsin.", "Floppy disk: you can go straight to the file you want."],
      ["ibmpcat", 2, "Sabit disk: megabaytlar, sürekli takılı.", "Hard disk: megabytes, always in place."],
      ["ps4", 3, "Dönen sabit disk oyunlarda uzun yükleme ekranları demek.", "A spinning hard disk means long loading screens in games."],
      ["ps5", 3, "NVMe SSD: yükleme ekranları neredeyse kayboldu.", "NVMe SSD: loading screens nearly disappeared."],
      ["steamdeck", 5, "Aynı cihazda NVMe, eMMC ve microSD: hızı kendin karşılaştır.", "NVMe, eMMC and microSD in one device: compare the speeds yourself."],
    ],
  },
  {
    id: "islemci", title: "İşlemci: 8080'den NPU'ya", titleEn: "The processor: from the 8080 to the NPU",
    stops: [
      ["altair", 4, "Intel 8080'in içi: yazmaçlar, bayraklar, komut komut çalıştırma.", "Inside the Intel 8080: registers, flags, one instruction at a time."],
      ["nes", 4, "Gerçek bir 6502: Apple II ve C64'ün de işlemci ailesi.", "A real 6502: the processor family of the Apple II and C64 too."],
      ["gameboy", 4, "SM83: 8080 ve Z80'in akrabası, aynı yazmaç adları.", "SM83: a cousin of the 8080 and Z80, with the same register names."],
      ["pentium", 8, "Pentium'un bölme hatası: işlemcide bir tablo hatası yüz milyonlarca dolara mal oldu.", "The Pentium division bug: a table error inside the chip cost hundreds of millions of dollars."],
      ["core", 7, "İki çekirdek: aynı anda iki iş.", "Two cores: two jobs at the same time."],
      ["m1", 4, "ARM'a geçiş: farklı komut kümesi, Rosetta ile eski programlar.", "The move to ARM: a different instruction set, old programs through Rosetta."],
      ["copilotpc", 6, "NPU: yapay zekâ hesapları için ayrı bir işlemci birimi.", "The NPU: a separate processing unit for AI math."],
    ],
  },
];

/** Lesson indices finished on a device, from its own saved progress. */
export function doneLessons(id) {
  try { return JSON.parse(localStorage.getItem(`muze-${id}-ilerleme`) || "{}").done || []; } catch { return []; }
}
