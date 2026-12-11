// 1993: the first Pentium PC, with MS-DOS 6 and Windows 3.1, and its famous division bug (FDIV).
import { pcDevice, dosInit } from "../kits/pcdevice.js";
import { BOOT_OLD } from "../kits/bios.js";
import { winSplash } from "./win3.js";

export default pcDevice({
  form: "desktop",
  pc: { era: "p5", color: 0xd8d3c4, monitor: "crt", sw: 29, sh: 22, cpu: "Pentium 60", ram: "8MB", gpu: "PCI", drives: ["fd35", "cd", "hdd"], label: "Pentium 60", noWin: true },
  screen: { lw: 640, lh: 480, scale: 2, size: [29, 22] },
  swaps: {
    "ram": [
      {
        "id": "8",
        "name": "8 MB",
        "t": "1993'te iyi bir bellek miktarı."
      },
      {
        "id": "4",
        "name": "4 MB",
        "t": "Windows 3.1 için yeterli ama dar.",
        "memKB": 4096,
        "speed": 0.85
      },
      {
        "id": "16",
        "name": "16 MB",
        "t": "Büyük resimler ve çok program için.",
        "memKB": 16384,
        "speed": 1.1
      }
    ],
    "cpu": [
      {
        "id": "60",
        "name": "Pentium 60 MHz",
        "t": "İlk Pentium."
      },
      {
        "id": "66",
        "name": "Pentium 66 MHz",
        "t": "Aynı yıl çıkan biraz daha hızlı sürüm.",
        "cpu": "Pentium(TM) İşlemci 66 MHz",
        "speed": 1.1
      },
      {
        "id": "90",
        "name": "Pentium 90 MHz",
        "t": "Bu seçenek 1994 model Socket 5 anakarta geçişi temsil eder. Socket 4 ile uyumsuzdur.",
        "cpu": "Pentium(TM) İşlemci 90 MHz",
        "speed": 1.5
      }
    ],
    "hdd": [
      {
        "id": "340",
        "name": "340 MB",
        "t": "Sabit disk."
      },
      {
        "id": "540",
        "name": "540 MB",
        "t": "O yıllarda büyük bir disk.",
        "disk": [
          "340 MB",
          "540 MB"
        ]
      }
    ]
  },
  os: {
    theme: "win3",
    post: { style: "text", header: ["Müze BIOS (C) 1993", "Pentium İşlemcili Anakart"], cpu: "Pentium(TM) İşlemci 60 MHz", memKB: 8192, setupKey: "Delete", setupKeyName: "Del",
      lines: ["Sabit disk C: 340 MB", "Disket A: 1.44M 3.5 in.", "", "MS-DOS 6.0 başlatılıyor..."], boot: BOOT_OLD },
    text: { shell: "cmd", cwd: "/", launch: "win", msgs: ["", "Starting MS-DOS...", ""], lessonTitle: "MS-DOS 6 ve WIN", launchWhy: "Windows 3.1 açılır. 1993'te çoğu Pentium bilgisayar böyle kullanılırdı." },
    fsInit: dosInit({ win: "3.1", diskMB: 340 }), termCwd: "/", docsDir: "/BELGELER", home: "/",
    splash: winSplash("3.1"), splashMs: 2200,
    shell: "cmd", termName: "MS-DOS İstemi", host: "PENTIUM",
    apps: ["files", "notes", "paint", "calc", "mines", "term", "settings", "about"],
    names: { files: "Dosya Yöneticisi", notes: "Not Defteri", paint: "Paintbrush", calc: "Hesap Makinesi", mines: "Mayın Tarlası", settings: "Denetim Masası", about: "Windows Hakkında" },
    about: ["Microsoft Windows", "Sürüm 3.1", "", "386 Gelişmiş Kip", "İşlemci: Pentium 60 MHz", "Bellek: 8 MB", "", "(Müze canlandırması)"],
    fdivBug: true,
    shutdownLabel: "Windows'tan çık",
  },
  tourOrder: ["cpu", "ram", "bios", "gpu", "hdd", "psu", "battery", "kbd"],
  tour: {
    psu: { name: "AT PSU", t: "AT güç kaynağı +5 V ve +12 V ile eksi gerilimleri sağlar. ATX 3,3 V çıkışı bu dönemde yoktur." },
    cpu: { name: "İşlemci: Pentium 60 MHz", t: "3,1 milyon transistör. Aynı anda iki komut işleyebiliyordu. 1994'te bir matematik profesörü, bölme biriminde nadir ama gerçek bir hata buldu: FDIV hatası.", like: "Çok hızlı ama bazen bölmede yanılan aşçı." },
    ram: { name: "Bellek: 72 pinli SIMM", t: "8 MB. Pentium 64 bit veri yolu kullandığı için SIMM'ler çift takılırdı.", like: "İki parçalı çalışma masası." },
    gpu: { name: "Ekran kartı (PCI)", t: "PCI veri yolu bu yıllarda geldi ve uzun yıllar standart kaldı.", like: "Ressam." },
  },
  lessons: [
    { title: "Tarihî hata: Pentium bölme hatası (FDIV)", steps: [
      { t: "Windows'u başlat (C:\\&gt; isteminde <b>win</b>) ve <b>Hesap Makinesi</b>'ni aç.", check: (S) => S.opened.includes("calc"), doIt: (os) => os.open("calc") },
      { t: "Şu bölmeyi yap: <b>4195835 / 3145727 =</b>. Doğru sonuç 1,333820449136... olmalı.", check: (S) => String(S.calc).startsWith("1.33373"), doIt: (os) => { const c = os.wins().find((w) => w.app === "calc")?.inst; if (c) "4195835/3145727=".split("").forEach((k) => c.press(k)); }, why: "Hatalı Pentium'lar 1,333739068902 verir: dördüncü basamaktan sonra yanlış. Intel sonunda hatalı işlemcileri ücretsiz değiştirdi; bunun maliyeti 475 milyon dolar oldu." },
    ] },
  ],
  simNote: "Görsel simülasyon: BIOS, MS-DOS ve Windows 3.1 yeniden çizildi. Hesap Makinesi, ilk Pentium'lardaki FDIV bölme hatasını gerçek örnekle canlandırır.",
});
