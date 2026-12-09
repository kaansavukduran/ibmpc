// 2021: Windows 11 on a modern PC: centered taskbar, rounded windows, Windows Terminal with PowerShell 7.
import { pcDevice } from "../kits/pcdevice.js";
import { BOOT_UEFI } from "../kits/bios.js";
import { barSplash } from "../kits/splashes.js";

export default pcDevice({
  form: "tower",
  pc: { era: "modern", color: 0xf2f2f2, monitor: "lcd", sw: 52, sh: 29, monColor: 0x1a1a1a, cpu: "Ryzen 5", ram: "DDR4", gpu: "RTX", drives: ["hdd"], label: "", kbColor: 0xe8e8e8, keyColor: 0xf5f5f5, keyFg: "#333" },
  screen: { lw: 1024, lh: 576, scale: 1.25, size: [52, 29] },
  swaps: {
    "ram": [
      {
        "id": "16",
        "name": "16 GB",
        "t": "Windows 11 için rahat bellek."
      },
      {
        "id": "8",
        "name": "8 GB",
        "t": "Windows 11 çalışır, ağır işlerde zorlanır.",
        "memKB": 8388608,
        "speed": 0.9
      },
      {
        "id": "32",
        "name": "32 GB",
        "t": "Oyun ve video için bol bellek.",
        "memKB": 33554432,
        "speed": 1.05
      }
    ],
    "cpu": [
      {
        "id": "5600x",
        "name": "Ryzen 5 5600X",
        "t": "6 çekirdek."
      },
      {
        "id": "5800x",
        "name": "Ryzen 7 5800X",
        "t": "8 çekirdek.",
        "cpu": "AMD Ryzen 7 5800X 8 çekirdek",
        "speed": 1.1
      },
      {
        "id": "5950x",
        "name": "Ryzen 9 5950X",
        "t": "16 çekirdek.",
        "cpu": "AMD Ryzen 9 5950X 16 çekirdek",
        "speed": 1.2
      }
    ],
    "hdd": [
      {
        "id": "nvme",
        "name": "NVMe SSD",
        "t": "Fabrika: çok hızlı."
      },
      {
        "id": "sata",
        "name": "SATA SSD",
        "t": "Eski arayüzlü SSD: biraz daha yavaş.",
        "speed": 0.8
      },
      {
        "id": "hdd",
        "name": "Sabit disk (HDD)",
        "t": "Windows 11'i dönen diske kurmak mümkün ama açılış çok uzar.",
        "speed": 0.3
      }
    ]
  },
  os: {
    theme: "win11",
    post: { style: "uefi", modern: true, badge: "MÜZE PC", cpu: "AMD Ryzen 5 5600X 6 çekirdek", memKB: 16777216, setupKey: "Delete", setupKeyName: "Del", boot: BOOT_UEFI, vendorSetup: "UEFI Kurulumu (TPM 2.0 açık)" },
    splash: barSplash("Windows 11", { style: "spinner", sub: "(müze canlandırması)" }), splashMs: 2400,
    shell: "ps7", termName: "Terminal", host: "MASAUSTU-PC",
    apps: ["files", "notes", "paint", "calc", "mines", "browser", "term", "settings", "about"],
    icons: ["files", "browser", "trash"].filter((x) => x !== "trash"),
    names: { about: "Sistem bilgisi", files: "Dosya Gezgini", browser: "Tarayıcı", settings: "Ayarlar", mines: "Mayın Tarlası" },
    about: ["Windows 11 Home", "Sürüm 21H2", "", "İşlemci: AMD Ryzen 5 5600X", "Yüklü RAM: 16,0 GB", "Güvenli önyükleme ve TPM 2.0: açık", "", "(Müze canlandırması)"],
    shutdownLabel: "Güç: Kapat",
  },
  tour: {
    cpu: { name: "İşlemci: 6 çekirdek", t: "Windows 11 belirli bir işlemci neslinden yenisini ister: güvenlik özellikleri (TPM 2.0, güvenli önyükleme) yüzünden.", like: "Kartlı girişli mutfak." },
    gpu: { name: "Ekran kartı", t: "Oyunların yanında yapay zekâ ve video işinde de çalışır.", like: "Ressam atölyesi." },
    hdd: { name: "NVMe SSD", t: "Saniyede birkaç gigabayt okur. Windows 11 birkaç saniyede açılır.", like: "Cepteki not defteri.", out: "SSD yok: önyüklenebilir aygıt bulunamaz." },
    bios: { name: "UEFI ve TPM", t: "Güvenli önyükleme, sadece imzalı işletim sistemlerinin açılmasına izin verir. TPM, şifreleme anahtarlarını saklayan güvenlik yongasıdır.", like: "Kapıdaki güvenlik görevlisi." },
  },
  tourOrder: ["cpu", "ram", "gpu", "hdd", "psu", "battery", "bios", "kbd"],
  simNote: "Görsel simülasyon: UEFI, Windows 11 masaüstü, ortalanmış görev çubuğu ve yuvarlak pencereler yeniden çizildi (logo kullanılmadı). Terminal, Terminal Kadıköy'ün PowerShell 7 motoruyla gerçekten komut çalıştırır.",
});
