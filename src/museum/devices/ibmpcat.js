// 1984: IBM PC/AT. 80286, 1.2 MB floppy, a hard disk as standard and battery-backed CMOS settings: DOS 3.0 in text mode.
import { pcDevice, dosInit } from "../kits/pcdevice.js";
import { BOOT_OLD } from "../kits/bios.js";

export default pcDevice({
  form: "desktop",
  pc: { era: "at", mouse: false, color: 0xd9d4c5, monitor: "crt", sw: 27, sh: 20, cpu: "80286", ram: "512K", gpu: "EGA", drives: ["fd525", "hdd"], label: "AT", noWin: true },
  screen: { lw: 640, lh: 400, scale: 2, size: [27, 20], aspect: 4 / 3 },
  swaps: {
    "ram": [
      {
        "id": "512",
        "name": "512 KB",
        "t": "Bu AT'nin belleği. POST ekranı açılışta belleği sayar."
      },
      {
        "id": "256",
        "name": "256 KB",
        "t": "İlk AT'ler 256 KB ile satıldı. POST daha az sayar, daha çabuk biter.",
        "memKB": 256
      },
      {
        "id": "640",
        "name": "640 KB",
        "t": "DOS'un doğrudan kullanabildiği en büyük 'geleneksel' bellek.",
        "memKB": 640
      }
    ],
    "cpu": [
      {
        "id": "6",
        "name": "80286, 6 MHz",
        "t": "1984'teki ilk AT."
      },
      {
        "id": "8",
        "name": "80286, 8 MHz",
        "t": "1986'daki AT modelleri 8 MHz ile geldi: aynı yonga, daha hızlı saat.",
        "cpu": "80286 işlemci, 8 MHz"
      }
    ],
    "hdd": [
      {
        "id": "20",
        "name": "20 MB",
        "t": "AT'nin sabit diski. Disketsiz açılmanın keyfi."
      },
      {
        "id": "30",
        "name": "30 MB",
        "t": "Sonraki AT modellerindeki daha büyük disk.",
        "disk": [
          "20 MB",
          "30 MB"
        ]
      }
    ]
  },
  os: {
    theme: "win95", textOnly: true,
    post: { style: "text", header: ["Müze AT BIOS (C) 1984"], cpu: "80286 işlemci, 6 MHz", memKB: 512,
      lines: ["Sabit disk C: 20 MB", "Disket A: 1.2M 5.25 in.", "Saat (CMOS): pilli", "", "PC DOS 3.0 başlatılıyor..."], boot: BOOT_OLD },
    text: {
      shell: "cmd", cwd: "/", lessonTitle: "DOS 3.0 ve sabit disk",
      intro: "Bu PC/AT, PC DOS 3.0’ı 20 MB sabit diskten açar. <b>C:</b> sürücüsünü incele.",
      msgs: ["", "Current date is Wed 8-15-1984", "Current time is 9:00:00.00", "", "PC DOS 3.00 (müze canlandırması)", ""],
      msgDelay: 200,
    },
    fsInit: dosInit({ diskMB: 20 }), host: "AT",
  },
  tour: {
    psu: { name: "192 W AT", t: "AT güç kaynağı +5 V ve +12 V ile eksi gerilimleri sağlar. ATX 3,3 V çıkışı bu dönemde yoktur." },
    cpu: { name: "İşlemci: Intel 80286, 6 MHz", t: "8088'den birkaç kat hızlı ve 16 MB belleğe kadar adresleyebilen 'korumalı kip' vardı. Ama DOS gerçek kipte çalıştığından çoğu program bu yeteneği kullanamadı.", like: "Büyük mutfakta eski tarifle çalışan aşçı." },
    ram: { name: "Bellek: 256-512 KB", t: "Genişleme kartlarıyla daha fazlası.", like: "Masa." },
    gpu: { name: "EGA ekran kartı (1984)", t: "AT ile birlikte duyurulan EGA, 16 renk ve 640×350 çözünürlük getirdi.", like: "16 kalemli ressam." },
    hdd: { name: "Sabit disk: 20 MB", t: "AT modellerinin çoğu sabit diskle satıldı; DOS 3.0 bu büyüklükteki diskleri destekledi.", like: "Kitaplık.", out: "Sabit disk yok: önyükleme disketten denenir, yoksa ROM BASIC açılır." },
    battery: { name: "CMOS pili ve saat", t: "AT ilk kez saat ve ayarları pille beslenen küçük bir bellekte (CMOS) tuttu. Ayarlar bir disketteki SETUP programıyla değiştirilirdi; bugünkü BIOS ayar ekranının atası budur.", like: "Ayarları unutmayan defter." },
  },
  tourOrder: ["cpu", "ram", "gpu", "hdd", "psu", "battery", "bios", "kbd"],
  simNote: "Görsel simülasyon: AT açılışı ve DOS komut satırı. Komutlar Terminal Kadıköy'ün CMD motoruyla gerçekten çalışır (bugünkü CMD davranışıyla). IBM logosu kullanılmadı.",
});
