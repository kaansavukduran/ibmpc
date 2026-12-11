// 1995: a Pentium tower running Windows 95. Text BIOS with setup, sky splash, Start menu, MS-DOS prompt.
import { pcDevice, dosInit } from "../kits/pcdevice.js";
import { BOOT_CD } from "../kits/bios.js";
import { tone } from "../kits/sound.js";

function splash(g, W, H, p) {
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, "#2a6fd6"); gr.addColorStop(1, "#8fc3f5");
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.fillStyle = "rgba(255,255,255,0.85)";
  [[0.15, 0.25, 70], [0.42, 0.18, 90], [0.75, 0.3, 80], [0.25, 0.7, 100], [0.68, 0.72, 90]].forEach(([x, y, r]) => {
    for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(W * x + i * r * 0.45 - r * 0.7, H * y + (i % 2) * 8, r * 0.45, r * 0.28, 0, 0, 7); g.fill(); }
  });
  g.fillStyle = "#000"; g.font = "bold 46px Arial"; g.textAlign = "center";
  g.fillText("Windows 95", W / 2 + 2, H * 0.47 + 2);
  g.fillStyle = "#fff"; g.fillText("Windows 95", W / 2, H * 0.47);
  g.textAlign = "left";
  // the moving stripe at the bottom
  const off = (p * 3000) % W;
  const sg = g.createLinearGradient(off - W, 0, off + W, 0);
  ["#1b3fbf", "#6fa0ff", "#1b3fbf", "#6fa0ff", "#1b3fbf"].forEach((c, i) => sg.addColorStop(i / 4, c));
  g.fillStyle = sg; g.fillRect(0, H - 14, W, 14);
}

export default pcDevice({
  form: "tower",
  pc: { era: "p5", color: 0xdcd7c8, monitor: "crt", sw: 29, sh: 22, cpu: "Pentium 75", ram: "SIMM", gpu: "S3 Trio", drives: ["cd", "fd35", "hdd"], label: "Pentium" },
  screen: { lw: 640, lh: 480, scale: 2, size: [29, 22] },
  swaps: {
    "ram": [
      {
        "id": "16",
        "name": "16 MB",
        "t": "Windows 95 için rahat bellek."
      },
      {
        "id": "8",
        "name": "8 MB",
        "t": "Windows 95'in önerdiği en az bellek: açılır ama diske çok yazar.",
        "memKB": 8192,
        "speed": 0.7
      },
      {
        "id": "32",
        "name": "32 MB",
        "t": "Bol bellek: programlar hızlı açılır.",
        "memKB": 32768,
        "speed": 1.15
      }
    ],
    "cpu": [
      {
        "id": "75",
        "name": "Pentium 75 MHz",
        "t": "1995'te yaygın bir Pentium."
      },
      {
        "id": "486",
        "name": "486DX4-100",
        "t": "Eski anakarta takılan son 486'lardan: Pentium 75'ten biraz yavaş.",
        "cpu": "486DX4 CPU 100MHz",
        "speed": 0.8
      },
      {
        "id": "133",
        "name": "Pentium 133 MHz",
        "t": "1995 sonunun hızlı Pentium'u.",
        "cpu": "PENTIUM-S CPU 133MHz",
        "speed": 1.7
      }
    ],
    "hdd": [
      {
        "id": "850",
        "name": "850 MB",
        "t": "Sabit disk."
      },
      {
        "id": "1600",
        "name": "1,6 GB",
        "t": "Gigabayt sınıfına geçen diskler: 1996.",
        "disk": [
          "850MB",
          "1.6GB"
        ]
      }
    ]
  },
  os: {
    theme: "win95",
    post: { style: "text", header: ["Müze Modüler BIOS v4.51PG", "Telif (C) 1984-95"], cpu: "PENTIUM-S CPU 75MHz", memKB: 16384, setupKey: "Delete", setupKeyName: "Del",
      lines: ["Birincil ana disk ..... 850MB", "İkincil ana disk ...... CD-ROM", "Disket sürücü A: ...... 1.44M, 3.5 in.", "", "Windows 95 başlatılıyor..."], boot: BOOT_CD, vendorSetup: "CMOS KURULUM YARDIMCI PROGRAMI" },
    splash, splashMs: 3500,
    splashSound: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.5, { type: "sine", vol: 0.05 }), 900 + i * 180)),
    shell: "cmd", termName: "MS-DOS İstemi", host: "PENTIUM", fsInit: dosInit({ win: "95", diskMB: 850 }), termCwd: "/WINDOWS", docsDir: "/BELGELER", home: "/",
    apps: ["files", "notes", "paint", "calc", "mines", "term", "settings", "about"],
    icons: ["about", "files", "notes", "term"],
    names: { about: "Bilgisayarım", files: "Windows Gezgini", notes: "Not Defteri", paint: "Paint", settings: "Görüntü Özellikleri" },
    about: ["Microsoft Windows 95", "4.00.950", "", "Bilgisayar:", "Pentium, 75 MHz", "16,0 MB RAM", "", "(Müze canlandırması)"],
    sampleDoc: "Windows 95 ile gelen yenilikler:\n- Başlat düğmesi ve görev çubuğu\n- Uzun dosya adları\n- Tak ve çalıştır donanım",
    shutdownLabel: "Kapat...",
  },
  tour: {
    psu: { name: "AT PSU", t: "AT güç kaynağı +5 V ve +12 V ile eksi gerilimleri sağlar. ATX 3,3 V çıkışı bu dönemde yoktur." },
    cpu: { name: "İşlemci: Pentium 75 MHz", t: "1993'te çıkan Pentium, aynı anda iki komut işleyebilen (süperskalar) ilk x86 işlemciydi. Soğutucu ve fan artık şarttı.", like: "İki elle çalışan aşçı." },
    ram: { name: "Bellek: 72 pinli SIMM", t: "16 MB. Windows 95 en az 4 MB isterdi, ama 8-16 MB ile rahat çalışırdı.", like: "Çalışma masası." },
    gpu: { name: "Ekran kartı (PCI)", t: "PCI yuvasına takılı. 640×480 ve 800×600 çözünürlük, 256 ila 65 bin renk.", like: "Ressam." },
    hdd: { name: "Sabit disk: 850 MB", t: "IDE arayüzlü. Windows 95'in kurulumu yaklaşık 50 MB tutardı.", like: "Kitaplık." },
    cd: { name: "CD-ROM sürücü (4x)", t: "Windows 95 13 disketle ya da tek CD ile gelirdi. CD-ROM bu dönemde yaygınlaştı.", like: "Ansiklopedi rafı." },
  },
  tourOrder: ["cpu", "ram", "bios", "gpu", "hdd", "cd", "psu", "battery", "kbd"],
  simNote: "Görsel simülasyon: BIOS açılışı ve kurulum ekranı, açılış görüntüsü, Başlat menüsü, görev çubuğu ve pencereler Windows 95 dönemine göre yeniden çizildi (logo ve özgün görseller kullanılmadı). MS-DOS İstemi, Terminal Kadıköy'ün cmd motoruyla çalışır.",
});
