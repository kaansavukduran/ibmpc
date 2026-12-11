// 1985: Windows 1.0 on an IBM PC/AT-class machine with EGA: DOS first, then WIN, tiled windows.
import { pcDevice, dosInit } from "../kits/pcdevice.js";
import { BOOT_OLD } from "../kits/bios.js";
import { winSplash } from "./win3.js";

export default pcDevice({
  form: "desktop",
  pc: { era: "at", color: 0xd6d0bf, monitor: "crt", sw: 27, sh: 20, cpu: "80286", ram: "640K", gpu: "EGA", drives: ["fd525", "fd525", "hdd"], label: "AT", noWin: true },
  screen: { lw: 640, lh: 350, scale: 2, size: [27, 20], aspect: 4 / 3 },
  swaps: {
    "ram": [
      {
        "id": "640",
        "name": "640 KB",
        "t": "DOS'un en fazla doğrudan kullanabildiği bellek."
      },
      {
        "id": "256",
        "name": "256 KB",
        "t": "Windows 1.0'ın en az istediği bellek. POST daha az sayar.",
        "memKB": 256
      },
      {
        "id": "512",
        "name": "512 KB",
        "t": "Ara yapılandırma.",
        "memKB": 512
      }
    ],
    "cpu": [
      {
        "id": "286",
        "name": "80286, 6 MHz",
        "t": "AT uyumlu bilgisayar."
      },
      {
        "id": "8088",
        "name": "8088, 4,77 MHz",
        "t": "Windows 1.0 eski IBM PC'lerde de çalışırdı, ama çok yavaş açılırdı.",
        "cpu": "8088 işlemci, 4.77 MHz",
        "speed": 0.4
      },
      {
        "id": "286-12",
        "name": "80286, 12 MHz",
        "t": "Hızlı bir AT klonu: Windows daha çabuk açılır.",
        "cpu": "80286 işlemci, 12 MHz",
        "speed": 1.8
      }
    ],
    "hdd": [
      {
        "id": "20",
        "name": "20 MB",
        "t": "Sabit disk."
      },
      {
        "id": "10",
        "name": "10 MB",
        "t": "IBM XT'nin diski kadar: Windows ve birkaç program zor sığar.",
        "disk": [
          "20 MB",
          "10 MB"
        ]
      }
    ]
  },
  os: {
    theme: "win1",
    post: { style: "text", header: ["Müze BIOS (C) 1985", "AT uyumlu"], cpu: "80286 işlemci, 6 MHz", memKB: 640, setupKey: "F1", setupKeyName: "F1",
      lines: ["Sabit disk C: 20 MB", "Disket A: 1.2M 5.25 in.", "", "MS-DOS 3.1 başlatılıyor..."], boot: BOOT_OLD, vendorSetup: "AT KURULUM PROGRAMI" },
    text: { shell: "cmd", cwd: "/", launch: "win", msgs: ["", "Current date is Mon 11-18-1985", "Current time is 9:00:00.00", ""], lessonTitle: "MS-DOS ve WIN", launchWhy: "Windows 1.0 açılır: o yıllarda 'MS-DOS'a grafik bir kabuk' olarak tanıtıldı." },
    fsInit: dosInit({ win: "1.01", diskMB: 20 }), termCwd: "/", docsDir: "/BELGELER", home: "/",
    splash: winSplash("1.01"), splashMs: 2000,
    shell: null,
    apps: ["files", "notes", "paint", "calc", "about"],
    icons: ["files", "notes", "paint", "calc"],
    names: { files: "MS-DOS Yöneticisi", notes: "Not Defteri", paint: "Paint", calc: "Hesap Makinesi", about: "Windows Hakkında" },
    about: ["Microsoft Windows", "Sürüm 1.01", "", "Pencereler yan yana dizilir,", "üst üste binmez.", "", "(Müze canlandırması)"],
    shutdownLabel: "Windows'tan çık",
  },
  tourOrder: ["cpu", "ram", "bios", "gpu", "hdd", "psu", "battery", "kbd"],
  tour: {
    psu: { name: "AT PSU", t: "AT güç kaynağı +5 V ve +12 V ile eksi gerilimleri sağlar. ATX 3,3 V çıkışı bu dönemde yoktur." },
    cpu: { name: "İşlemci: Intel 80286", t: "IBM PC/AT'nin işlemcisi. 16 MB'a kadar bellek adresleyebilirdi, ama DOS bunun sadece 640 KB'ını kullanabiliyordu.", like: "Büyük mutfakta küçük tezgâha sıkışmış aşçı." },
    ram: { name: "Bellek: 640 KB", t: "Windows 1.0 en az 256 KB isterdi; birkaç pencere açınca bellek hemen dolardı.", like: "Küçük çalışma masası." },
    gpu: { name: "EGA ekran kartı", t: "640×350 çözünürlük, 16 renk. Windows 1.0'ın renkli görüntüsü buradan.", like: "16 boya kalemli ressam." },
    hdd: { name: "Sabit disk: 20 MB", t: "AT'lerle sabit disk yaygınlaştı. Windows 1.0 disketten de çalışırdı.", like: "Kitaplık." },
  },
  simNote: "Görsel simülasyon: AT BIOS'u, MS-DOS ve Windows 1.0'ın yan yana dizilen (döşeme) pencereleri yeniden çizildi. Özgün görseller kullanılmadı.",
});
