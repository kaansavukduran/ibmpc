// 2001: a graphite Power Mac G4 with a flat display running Mac OS X 10.0: Aqua, the Dock, Terminal.
import { pcDevice } from "../kits/pcdevice.js";
import { tone } from "../kits/sound.js";

function splash(g, W, H, p) {
  g.fillStyle = "#d9d9d9"; g.fillRect(0, 0, W, H);
  if (p < 0.4) { // grey screen with a drawn computer icon
    g.strokeStyle = "#555"; g.lineWidth = 2; g.strokeRect(W / 2 - 18, H / 2 - 24, 36, 30); g.strokeRect(W / 2 - 10, H / 2 + 6, 20, 6);
    return;
  }
  const bw = 320, bh = 110, x = (W - bw) / 2, y = (H - bh) / 2;
  g.fillStyle = "#f2f2f2"; g.fillRect(x, y, bw, bh); g.strokeStyle = "#999"; g.strokeRect(x + 0.5, y + 0.5, bw, bh);
  g.fillStyle = "#333"; g.font = "600 30px 'Lucida Grande', Arial"; g.textAlign = "center"; g.fillText("Mac OS X", W / 2, y + 46);
  g.font = "13px 'Lucida Grande', Arial"; g.fillText("Mac OS X başlatılıyor", W / 2, y + 74); g.textAlign = "left";
  g.fillStyle = "#ccc"; g.fillRect(x + 40, y + 88, bw - 80, 8);
  const gr = g.createLinearGradient(0, y + 88, 0, y + 96); gr.addColorStop(0, "#9cc4ff"); gr.addColorStop(1, "#2f6fd6");
  g.fillStyle = gr; g.fillRect(x + 40, y + 88, (bw - 80) * ((p - 0.4) / 0.6), 8);
}

export default pcDevice({
  form: "tower",
  pc: { era: "p4", color: 0x6e737a, monitor: "lcd", sw: 38, sh: 24, monColor: 0xd8dade, cpu: "PowerPC G4", ram: "PC133", gpu: "GeForce2", drives: ["cd", "hdd"], label: "", kbColor: 0xe6e6e6, keyColor: 0xf4f4f4, keyFg: "#333", noWin: true },
  screen: { lw: 1024, lh: 640, scale: 1.25, size: [38, 24] },
  os: {
    theme: "aqua",
    splash, splashMs: 4200,
    splashSound: () => [349, 440, 523, 698].forEach((f) => tone(f, 1.4, { type: "sine", vol: 0.035 })),
    shell: "zsh", termName: "Terminal", host: "PowerMac-G4",
    apps: ["files", "notes", "browser", "calc", "paint", "term", "settings", "about"],
    icons: ["files"],
    iconArt: { files: "disk" },
    names: { files: "Finder", notes: "TextEdit", browser: "Tarayıcı", calc: "Hesap Makinesi", paint: "Çizim", settings: "Sistem Tercihleri", about: "Bu Mac hakkında" },
    about: ["Mac OS X", "Sürüm 10.0", "", "İşlemci: PowerPC G4, 733 MHz", "Bellek: 256 MB", "Çekirdek: Darwin (Unix tabanlı)", "", "(Müze canlandırması)"],
    finder: "Finder",
    shutdownLabel: "Kapat",
  },
  swaps: {
    "ram": [
      {
        "id": "256",
        "name": "256 MB",
        "t": "Rahat çalışmaya yeterli bellek."
      },
      {
        "id": "128",
        "name": "128 MB",
        "t": "Mac OS X 10.0'ın istediği en az bellek: açılır ama yavaştır, sürekli diske yazar.",
        "about": [
          "Bellek: 256 MB",
          "Bellek: 128 MB"
        ],
        "speed": 0.75
      },
      {
        "id": "1g",
        "name": "1 GB",
        "t": "Bol bellek: program açmak hızlanır.",
        "about": [
          "Bellek: 256 MB",
          "Bellek: 1 GB"
        ],
        "speed": 1.1
      }
    ]
  },
  tour: {
    cpu: { name: "İşlemci: PowerPC G4", t: "IBM, Motorola ve Apple'ın ortak mimarisi. AltiVec birimi aynı anda birçok sayıyla işlem yapardı (vektör). Apple 2006'da Intel'e, 2020'de kendi yongalarına geçti.", like: "Çok elli aşçı." },
    gpu: { name: "Ekran kartı (AGP)", t: "Aqua arayüzünün saydamlık ve gölgeleri, ekran kartının yardımıyla çizilirdi.", like: "Ressam." },
    battery: { name: "PRAM pili", t: "Mac'lerde BIOS ayarı yerine 'PRAM' ayarları ve saat bu pille saklanır.", like: "Hafıza pili." },
    bios: { name: "Open Firmware ROM'u", t: "PC'deki BIOS'un Mac karşılığı. Komut satırı bile vardı: açılışta Cmd-Option-O-F ile girilirdi.", like: "Sabah alarmı." },
  },
  tourOrder: ["cpu", "ram", "gpu", "hdd", "cd", "psu", "battery", "bios", "kbd"],
  lessons: [
    { title: "Unix çekirdekli Mac", steps: [
      { t: "Dock'tan <b>Terminal</b>'i aç. Mac OS X, Unix tabanlı Darwin üstünde çalışır: komut satırı ilk kez herkesin Mac'indeydi.", check: (S) => S.opened.includes("term"), doIt: (os) => os.open("term") },
      { t: "<b>ls /</b> yaz: Unix klasör ağacının kökü.", type: "ls /", check: (S) => S.cmds.includes("ls /"), doIt: (os) => os.typeLine("ls /") },
    ] },
  ],
  simNote: "Görsel simülasyon: açılış sesi, gri ekran, Mac OS X açılış penceresi, Aqua pencereleri (trafik ışığı düğmeleri) ve Dock yeniden çizildi; Apple logosu kullanılmadı. Terminal, Terminal Kadıköy'ün zsh motoruyla çalışır (10.0'ın varsayılan kabuğu aslında tcsh idi).",
});
