// 2001: a Pentium 4 tower with an LCD running Windows XP: blue taskbar, green Start button, Command Prompt.
import { pcDevice } from "../kits/pcdevice.js";
import { BOOT_CD } from "../kits/bios.js";
import { barSplash } from "../kits/splashes.js";
import { tone } from "../kits/sound.js";

export default pcDevice({
  form: "tower",
  pc: { era: "p4", color: 0xe6e6e6, monitor: "lcd", sw: 34, sh: 27, monColor: 0x2a2a2a, cpu: "Pentium 4", ram: "DDR", gpu: "AGP", drives: ["cd", "fd35", "hdd"], label: "Pentium 4", kbColor: 0x2a2a2a, keyColor: 0x222222, keyFg: "#ddd" },
  screen: { lw: 800, lh: 600, scale: 1.25, size: [34, 27] },
  swaps: {
    "ram": [
      {
        "id": "256",
        "name": "256 MB",
        "t": "Windows XP için iyi bellek."
      },
      {
        "id": "128",
        "name": "128 MB",
        "t": "XP'nin önerdiği en az bellek: açılır ama yavaş.",
        "memKB": 131072,
        "speed": 0.75
      },
      {
        "id": "1024",
        "name": "1 GB",
        "t": "Bol bellek.",
        "memKB": 1048576,
        "speed": 1.15
      }
    ],
    "cpu": [
      {
        "id": "p4",
        "name": "Pentium 4 1.8 GHz",
        "t": "2001-2002'nin işlemcisi."
      },
      {
        "id": "cel",
        "name": "Celeron 1.7 GHz",
        "t": "Ucuz sürüm: önbelleği küçük, daha yavaş.",
        "cpu": "Intel Celeron 1.70GHz",
        "speed": 0.75
      },
      {
        "id": "p4ht",
        "name": "Pentium 4 3.0 GHz (HT)",
        "t": "2003: Hyper-Threading ile Windows iki işlemci görür.",
        "cpu": "Intel Pentium 4 3.00GHz (HT)",
        "speed": 1.5
      }
    ],
    "hdd": [
      {
        "id": "40",
        "name": "40 GB",
        "t": "Sabit disk."
      },
      {
        "id": "120",
        "name": "120 GB",
        "t": "Daha büyük disk.",
        "disk": [
          "40 GB",
          "120 GB"
        ]
      }
    ]
  },
  os: {
    theme: "xp",
    post: { style: "text", header: ["Müze Ödüllü BIOS v6.00PG", "Telif (C) 1984-2001"], cpu: "Intel Pentium 4 1.80GHz", memKB: 262144, setupKey: "Delete", setupKeyName: "Del",
      lines: ["Birincil ana disk ..... 40 GB", "İkincil ana disk ...... DVD-ROM", "USB aygıtları ........ 2", "", "Önyükleme..."], boot: BOOT_CD, badge: "★ ENERJİ" },
    splash: barSplash("Windows XP", { sub: "(müze canlandırması)" }), splashMs: 3200,
    splashSound: () => [392, 523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.6, { type: "sine", vol: 0.05 }), i * 160)),
    shell: "cmd", termName: "Komut İstemi", host: "EV-PC",
    home: "/Documents and Settings/dunya", termCwd: "/Documents and Settings/dunya", docsDir: "/Documents and Settings/dunya/Belgelerim",
    fsInit: (fs) => { fs.mkdir("/Documents and Settings/dunya/Belgelerim", true); fs.mkdir("/Documents and Settings/dunya/Masaüstü", true); fs.mkdir("/WINDOWS/system32", true); fs.mkdir("/Program Files", true); try { fs.remove("/Users", true); } catch { /* none */ } },
    apps: ["files", "notes", "paint", "calc", "mines", "browser", "term", "settings", "about"],
    icons: ["about", "files", "browser", "trash"].filter((x) => x !== "trash"),
    names: { about: "Bilgisayarım", files: "Belgelerim", notes: "Not Defteri", paint: "Paint", browser: "İnternet Gezgini", settings: "Görünüm" },
    about: ["Microsoft Windows XP", "Home Edition, Sürüm 2002", "", "Bilgisayar:", "Intel Pentium 4, 1,80 GHz", "256 MB RAM", "", "(Müze canlandırması)"],
    browserText: "2001'de evlerin çoğu internete telefon hattından (dial-up) bağlanıyordu: 56 kbit/sn. Bir şarkıyı indirmek 10 dakika sürerdi. ADSL bu yıllarda yaygınlaştı.",
    shutdownLabel: "Bilgisayarı Kapat",
  },
  tour: {
    cpu: { name: "İşlemci: Pentium 4", t: "Çok yüksek saat hızı için tasarlandı (1,5-3,8 GHz), ama çok ısındı. Bu yüzden sonraki nesillerde 'daha çok çekirdek' yoluna gidildi.", like: "Çok hızlı ama çabuk yorulan koşucu." },
    ram: { name: "Bellek: DDR", t: "Saatin hem yükselen hem inen kenarında veri aktarır (Double Data Rate). 256 MB XP için yeterliydi.", like: "İki yönlü yol." },
    gpu: { name: "Ekran kartı (AGP)", t: "AGP yuvası sadece ekran kartı içindi. 3D oyunlar için kendi fanı vardı.", like: "Ressam, artık kendi atölyesiyle." },
    hdd: { name: "Sabit disk: 40 GB", t: "7200 devir/dk dönen plakalar. Müzik ve fotoğraf arşivleri evlere girdi.", like: "Kitaplık." },
    cd: { name: "DVD-ROM", t: "Bir DVD 4,7 GB tutar: CD'nin yaklaşık 7 katı.", like: "Büyük ansiklopedi rafı." },
  },
  tourOrder: ["cpu", "ram", "gpu", "hdd", "cd", "psu", "battery", "kbd"],
  simNote: "Görsel simülasyon: BIOS, açılış ekranı, mavi görev çubuğu ve başlat menüsü Windows XP dönemine göre yeniden çizildi; özgün logo ve duvar kâğıdı kullanılmadı. Komut İstemi Terminal Kadıköy cmd motoruyla çalışır.",
});
