// 1990: a 386 desktop PC. MS-DOS boots to C:\>, and typing WIN starts Windows 3.0 with its Program Manager.
import { pcDevice, dosInit } from "../kits/pcdevice.js";
import { BOOT_OLD } from "../kits/bios.js";

export function winSplash(ver, bg = "#fff") {
  return (g, W, H, p) => {
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.fillStyle = "#000080"; g.font = "bold 44px Arial"; g.textAlign = "center";
    g.fillText("Windows", W / 2, H * 0.42);
    g.font = "20px Arial"; g.fillStyle = "#000";
    g.fillText(`Sürüm ${ver}`, W / 2, H * 0.52);
    g.font = "13px Arial"; g.fillStyle = "#555";
    g.fillText("Telif (c) Microsoft Corp.  (müze canlandırması)", W / 2, H * 0.88);
    g.textAlign = "left";
  };
}

export default pcDevice({
  form: "desktop",
  pc: { era: "386", color: 0xd8d2c0, monitor: "crt", sw: 29, sh: 22, cpu: "80386DX", ram: "4MB", gpu: "VGA", drives: ["fd525", "fd35", "hdd"], label: "386/25", noWin: true },
  screen: { lw: 640, lh: 480, scale: 2, size: [29, 22] },
  swaps: {
    "ram": [
      {
        "id": "4",
        "name": "4 MB",
        "t": "Windows 3.0'ın 386 kipinde rahat çalıştığı bellek."
      },
      {
        "id": "2",
        "name": "2 MB",
        "t": "Windows açılır ama sık sık diske yazar, yavaşlar.",
        "memKB": 2048,
        "speed": 0.7
      },
      {
        "id": "8",
        "name": "8 MB",
        "t": "Çok program açık kalır, disk az çalışır.",
        "memKB": 8192,
        "speed": 1.1
      }
    ],
    "cpu": [
      {
        "id": "386",
        "name": "80386DX-25",
        "t": "Windows 3.0 'gelişmiş 386 kipi' bu işlemcinin özelliklerini kullanır."
      },
      {
        "id": "386sx",
        "name": "80386SX-16",
        "t": "16 bit dış veri yolu. SX için farklı anakart gerekir.",
        "cpu": "80386SX-16 işlemci",
        "speed": 0.55
      },
      {
        "id": "486",
        "name": "80486DX-33",
        "t": "Matematik işlemcisi içerir. Bu karşılaştırma anakart değişimini de kapsar.",
        "cpu": "80486DX-33 işlemci",
        "speed": 1.7
      }
    ],
    "hdd": [
      {
        "id": "40",
        "name": "40 MB",
        "t": "Sabit disk."
      },
      {
        "id": "120",
        "name": "120 MB",
        "t": "Daha büyük disk.",
        "disk": [
          "40 MB",
          "120 MB"
        ]
      }
    ]
  },
  os: {
    theme: "win3",
    post: { style: "text", header: ["Müze BIOS (C) 1990", "80386 Kurulum Yardımcısı"], cpu: "80386DX-25 işlemci", memKB: 4096, setupKey: "Delete", setupKeyName: "Del",
      lines: ["Sabit disk C: 40 MB", "Disket A: 1.2M 5.25 in.   Disket B: 1.44M 3.5 in.", "", "MS-DOS başlatılıyor..."], boot: BOOT_OLD },
    text: { shell: "cmd", cwd: "/", launch: "win", msgs: ["", "Starting MS-DOS...", "", "HIMEM: DOS XMS Driver", ""], motd: "", lessonTitle: "MS-DOS komut istemi", intro: "Bilgisayar önce <b>MS-DOS</b> ile açılır: <b>C:\\&gt;</b> istemi gelir. Windows 3.0 bir işletim sistemi değil, DOS'un üstünde çalışan bir programdır.", launchWhy: "WIN.COM'u çalıştırır: DOS ekranı kaybolur, Program Yöneticisi açılır." },
    fsInit: dosInit({ win: "3.0", diskMB: 40 }), termCwd: "/", docsDir: "/BELGELER", home: "/",
    splash: winSplash("3.0"), splashMs: 2500,
    shell: "cmd", termName: "MS-DOS İstemi", host: "PC386",
    apps: ["files", "notes", "paint", "calc", "term", "settings", "about"],
    names: { files: "Dosya Yöneticisi", notes: "Not Defteri", paint: "Paintbrush", calc: "Hesap Makinesi", settings: "Denetim Masası", about: "Windows Hakkında" },
    about: ["Microsoft Windows", "Sürüm 3.0", "", "386 Gelişmiş Kip", "Boş bellek: 3.112 KB", "", "(Müze canlandırması)"],
    shutdownLabel: "Windows'tan çık",
  },
  tourOrder: ["cpu", "ram", "bios", "gpu", "hdd", "psu", "battery", "kbd"],
  tour: {
    psu: { name: "AT PSU", t: "AT güç kaynağı +5 V ve +12 V ile eksi gerilimleri sağlar. ATX 3,3 V çıkışı bu dönemde yoktur." },
    cpu: { name: "İşlemci: Intel 80386", t: "32 bit'lik ilk x86. 'Korumalı kip' sayesinde Windows 3.0 birden fazla DOS programını aynı anda çalıştırabildi.", like: "Birden çok tencereyi idare eden aşçı." },
    ram: { name: "Bellek: 30 pinli SIMM", t: "4 MB. DOS sadece 640 KB'ı doğrudan görebiliyordu; HIMEM.SYS ile fazlası kullanılırdı.", like: "Çalışma masası, ama yarısına uzanmak için merdiven gerekiyor." },
    gpu: { name: "VGA ekran kartı", t: "640×480 çözünürlük, 16 renk. Windows 3.0'ı güzel gösteren buydu.", like: "Ressam." },
    hdd: { name: "Sabit disk: 40 MB", t: "O yıllar için büyük. Bugünkü tek bir fotoğraf 5-10 MB tutar.", like: "Kitaplık." },
  },
  simNote: "Görsel simülasyon: BIOS açılışı, MS-DOS komut istemi (Terminal Kadıköy cmd motoru), WIN komutuyla gelen Windows 3.0 Program Yöneticisi aslına göre yeniden çizildi. Özgün logo ve görseller kullanılmadı.",
});
