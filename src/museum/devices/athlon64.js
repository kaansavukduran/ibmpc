// 2003: AMD Athlon 64, the first 64-bit x86 desktop chip, running a 64-bit Linux desktop with bash.
import { pcDevice } from "../kits/pcdevice.js";
import { BOOT_CD } from "../kits/bios.js";
import { barSplash } from "../kits/splashes.js";

export default pcDevice({
  form: "tower",
  pc: { era: "p4", color: 0x222428, monitor: "lcd", sw: 36, sh: 29, monColor: 0x2a2a2a, cpu: "Athlon 64", ram: "DDR", gpu: "AGP", drives: ["cd", "hdd"], label: "", kbColor: 0x2a2a2a, keyColor: 0x222222, keyFg: "#ddd" },
  screen: { lw: 1024, lh: 768, scale: 1, size: [36, 29], aspect: 4 / 3 },
  swaps: {
    "ram": [
      {
        "id": "1024",
        "name": "1 GB",
        "t": "Bu sistemin belleği."
      },
      {
        "id": "512",
        "name": "512 MB",
        "t": "Daha az bellek.",
        "memKB": 524288,
        "speed": 0.85
      },
      {
        "id": "2048",
        "name": "2 GB",
        "t": "Çift kanal 2 × 1 GB.",
        "memKB": 2097152,
        "speed": 1.1
      }
    ],
    "cpu": [
      {
        "id": "3200",
        "name": "Athlon 64 3200+",
        "t": "Tek çekirdek, 64 bit."
      },
      {
        "id": "x2",
        "name": "Athlon 64 X2 4400+",
        "t": "Aynı yuvaya takılan çift çekirdek (2005): iki iş aynı anda.",
        "cpu": "AMD Athlon(tm) 64 X2 Çift Çekirdekli İşlemci 4400+",
        "speed": 1.5
      }
    ],
    "hdd": [
      {
        "id": "160",
        "name": "160 GB",
        "t": "Sabit disk."
      },
      {
        "id": "250",
        "name": "250 GB",
        "t": "Daha büyük disk.",
        "disk": [
          "160 GB",
          "250 GB"
        ]
      }
    ]
  },
  os: {
    theme: "kde",
    post: { style: "text", header: ["Müze Ödüllü BIOS v6.00PG", "Telif (C) 1984-2003"], cpu: "AMD Athlon(tm) 64 İşlemci 3200+", memKB: 1048576, setupKey: "Delete", setupKeyName: "Del", lines: ["Birincil ana disk ..... 160 GB SATA", "İkincil ana disk ...... DVD-RW", "", "GRUB yükleniyor..."], boot: BOOT_CD },
    splash: barSplash("Linux", { style: "line", sub: "64 bit masaüstü (müze canlandırması)", bg: "#0b2a45" }), splashMs: 2600,
    shell: "bash", termName: "Konsol", host: "athlon64",
    apps: ["term", "files", "notes", "browser", "calc", "paint", "mines", "settings", "about"],
    icons: ["term", "files", "about"],
    names: { term: "Konsol", files: "Dosya yöneticisi", notes: "Metin düzenleyici", about: "Sistem bilgisi", settings: "Masaüstü ayarları" },
    about: ["Linux masaüstü, x86_64 çekirdek", "", "İşlemci: AMD Athlon 64 3200+, 2,0 GHz", "Bellek: 1 GB DDR", "Mimari: AMD64 (x86-64)", "", "(Müze canlandırması)"],
    shutdownLabel: "Oturumu kapat ve kapat",
  },
  tour: {
    cpu: { name: "İşlemci: AMD Athlon 64", t: "x86'yı 64 bite taşıyan ilk masaüstü işlemcisi (AMD64). Intel de sonradan aynı komut setini kullandı. Bellek denetleyicisi ilk kez işlemcinin içindeydi.", like: "Çok daha büyük adres defteri olan aşçı." },
    ram: { name: "Bellek: DDR", t: "32 bit sistemler en fazla 4 GB adresleyebilir. 64 bit ile bu sınır pratikte kalktı.", like: "Sınırsız uzayabilen masa." },
  },
  tourOrder: ["cpu", "ram", "gpu", "hdd", "cd", "psu", "battery", "kbd"],
  lessons: [
    { title: "64 bit nedir?", steps: [
      { t: "<b>Konsol</b>'u aç.", check: (S) => S.opened.includes("term"), doIt: (os) => os.open("term") },
      { t: "<b>uname -m</b> yaz. Cevap <b>x86_64</b>: 64 bit x86. AMD bu mimariye AMD64 der.", type: "uname -m", check: (S) => S.cmds.includes("uname -m"), doIt: (os) => os.typeLine("uname -m"), why: "32 bit bir işlemci 2³² = yaklaşık 4,3 milyar bayt (4 GB) adresleyebilir. 64 bit ile bu 16 milyar GB'a çıkar. Bugün neredeyse tüm PC'ler bu mimaride." },
      { t: "<b>uname -a</b> ile çekirdeğin tamamını gör.", type: "uname -a", check: (S) => S.cmds.includes("uname -a"), doIt: (os) => os.typeLine("uname -a") },
    ] },
  ],
  simNote: "Görsel simülasyon: BIOS ve bir Linux masaüstü canlandırıldı. Konsol, Terminal Kadıköy'ün bash motoruyla çalışır (çekirdek sürüm bilgisi bugünün Linux'unu gösterir).",
});
