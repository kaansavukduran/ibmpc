// 2015: a modern tower with UEFI firmware running Windows 10: flat look, Start menu, Windows PowerShell.
import { pcDevice } from "../kits/pcdevice.js";
import { BOOT_UEFI } from "../kits/bios.js";
import { barSplash } from "../kits/splashes.js";

export default pcDevice({
  form: "tower",
  pc: { era: "modern", color: 0x1e1f22, monitor: "lcd", sw: 48, sh: 27, cpu: "Core i5", ram: "DDR4", gpu: "GTX", drives: ["hdd"], label: "", kbColor: 0x1d1d1f, keyColor: 0x222222, keyFg: "#ddd" },
  screen: { lw: 1024, lh: 576, scale: 1.25, size: [48, 27] },
  swaps: {
    "ram": [
      {
        "id": "8",
        "name": "8 GB",
        "t": "Windows 10 için rahat bellek."
      },
      {
        "id": "4",
        "name": "4 GB",
        "t": "Windows 10 açılır, çok sekmede yavaşlar.",
        "memKB": 4194304,
        "speed": 0.85
      },
      {
        "id": "16",
        "name": "16 GB",
        "t": "Bol bellek.",
        "memKB": 16777216,
        "speed": 1.05
      }
    ],
    "cpu": [
      {
        "id": "i5",
        "name": "Core i5-6500",
        "t": "4 çekirdek."
      },
      {
        "id": "i3",
        "name": "Core i3-6100",
        "t": "2 çekirdek: daha ucuz, daha yavaş.",
        "cpu": "Intel Core i3-6100 @ 3.70GHz",
        "speed": 0.8
      },
      {
        "id": "i7",
        "name": "Core i7-6700",
        "t": "4 çekirdek, 8 iş parçacığı.",
        "cpu": "Intel Core i7-6700 @ 3.40GHz",
        "speed": 1.2
      }
    ],
    "hdd": [
      {
        "id": "ssd",
        "name": "SSD (M.2)",
        "t": "Fabrika: hızlı SSD."
      },
      {
        "id": "hdd",
        "name": "Sabit disk (HDD)",
        "t": "Dönen plakalı eski disk: Windows 10 çok yavaş açılır.",
        "speed": 0.35
      }
    ]
  },
  os: {
    theme: "win10",
    post: { style: "uefi", modern: true, badge: "MÜZE PC", cpu: "Intel Core i5-6500 @ 3.20GHz", memKB: 8388608, setupKey: "Delete", setupKeyName: "Del", boot: BOOT_UEFI, vendorSetup: "UEFI Kurulumu" },
    splash: barSplash("Windows 10", { style: "spinner", sub: "(müze canlandırması)" }), splashMs: 2600,
    shell: "ps5", termName: "Windows PowerShell", host: "MASAUSTU-PC",
    apps: ["files", "notes", "paint", "calc", "mines", "browser", "term", "settings", "about"],
    icons: ["about", "files", "browser"],
    names: { about: "Bu Bilgisayar", files: "Dosya Gezgini", browser: "Tarayıcı", settings: "Ayarlar", paint: "Paint", mines: "Mayın Tarlası" },
    about: ["Windows 10 Home", "Sürüm 1507", "", "İşlemci: Intel Core i5-6500 3,20 GHz", "Yüklü RAM: 8,00 GB", "Sistem türü: 64 bit işletim sistemi", "", "(Müze canlandırması)"],
    shutdownLabel: "Güç: Kapat",
  },
  tour: {
    cpu: { name: "İşlemci: 4 çekirdek", t: "Dört ayrı çekirdek aynı anda dört iş yapabilir. Büyük soğutucu ve fan şart.", like: "Dört aşçılı mutfak." },
    ram: { name: "Bellek: DDR4", t: "8 GB. Tarayıcı sekmeleri ve uygulamalar burada durur.", like: "Geniş çalışma masası." },
    gpu: { name: "Ekran kartı", t: "Binlerce küçük çekirdekle görüntü hesaplar. Bugün yapay zekâ eğitiminde de kullanılan teknoloji bu.", like: "Binlerce ressamlık atölye." },
    hdd: { name: "SSD (M.2)", t: "Anakarta doğrudan takılan, parmak boyunda depolama. Sabit diskten 5-50 kat hızlı.", like: "Cepteki not defteri.", out: "SSD yok: 'Önyüklenebilir aygıt bulunamadı'." },
    battery: { name: "CMOS pili", t: "UEFI ayarlarını ve saati korur.", like: "Hafıza pili." },
    bios: { name: "UEFI yongası", t: "BIOS'un modern hali: fare destekli kurulum ekranı, güvenli önyükleme, büyük diskler.", like: "Akıllı sabah alarmı." },
  },
  tourOrder: ["cpu", "ram", "gpu", "hdd", "psu", "battery", "bios", "kbd"],
  simNote: "Görsel simülasyon: UEFI açılışı ve kurulum ekranı, Windows 10 masaüstü, Başlat menüsü ve görev çubuğu yeniden çizildi (logo kullanılmadı). PowerShell, Terminal Kadıköy'ün PowerShell 5.1 motoruyla gerçekten komut çalıştırır.",
});
