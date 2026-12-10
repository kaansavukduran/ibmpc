// 2000: PlayStation 2. DVD drive, 8 MB memory cards, plays PS1 discs too; the best-selling home console.
import { consoleDevice } from "../kits/console.js";

export default consoleDevice({
  screen: { lw: 400, lh: 300, scale: 2, size: [30, 22.5] },
  tv: "crt", tvColor: 0x2a2a2a,
  pad: "modern", padColor: 0x1d1d1d,
  os: {
    fs: 13, media: "disc", noMediaText: "Disk takılı değil.", loadMs: 2500, save: "memcard", loadText: "DVD okunuyor...",
    games: ["yaris", "labirent", "yildiz", "kosucu"],
    look: { bg: "#08101e", fg: "#e8f0ff", a: "#4fc3f7", b: "#1e3a6e", c: "#ff7043", sky: "#16335e", ground: "#1d3b25", road: "#3a3f48", hd: true },
    dash: { bg: ["#02040a", "#0b1d3f", "#02040a"], accent: "#7fb7ff", tile: 0.15, font: "Arial", hue: 210,
      apps: [{ id: "saves", name: "Hafıza kartı", icon: "▤", desc: "8 MB kart" }, { id: "dvd", name: "DVD oynatıcı", icon: "◉", desc: "Film DVD'si", lines: ["PS2 aynı zamanda bir DVD oynatıcıydı:", "birçok evde ilk DVD cihazı oldu."] }, { id: "sys", name: "Sistem", icon: "⚙", lines: ["Emotion Engine işlemci", "32 MB RAM", "PS1 oyunlarıyla geriye uyumlu"] }] },
    boot: (g, W, H, p) => { g.fillStyle = "#000"; g.fillRect(0, 0, W, H); for (let i = 0; i < 9; i++) { const h = H * (0.15 + ((i * 37) % 50) / 100) * Math.min(1, p * 1.5); g.fillStyle = `rgba(120,170,255,${0.25 + (i % 3) * 0.15})`; g.fillRect(W * 0.2 + i * W * 0.07, H * 0.75 - h, W * 0.035, h); } g.fillStyle = `rgba(200,220,255,${Math.max(0, p * 2 - 1)})`; g.font = "16px Arial"; g.textAlign = "center"; g.fillText("müze konsolu", W / 2, H * 0.88); g.textAlign = "left"; },
    bootMs: 3200,
  },
  body: {
    w: 30, h: 7.8, d: 18, color: 0x161616, top: 0x1d1d1d, r: 0.4, reset: true, pwColor: 0x2a6a3a,
    parts: [
      { id: "cpu", label: "EE", x: -6, z: 3, s: 3 },
      { id: "gpu", label: "GS", x: 0, z: 3, s: 2.8 },
      { id: "ram", label: "32 MB", x: 6, z: 3, s: 2 },
      { id: "disc", kind: "disc", x: 0, z: -2.5, s: 5.5 },
      { id: "memcard", kind: "box", x: 12, z: 7, s: 2.2, h: 0.6, d: 2.8, color: 0x222222 },
    ],
  },
  swaps: {
    "hdd": [
      {
        "id": "none",
        "name": "Boş (fabrika)",
        "t": "Oyunlar doğrudan DVD'den okunur."
      },
      {
        "id": "hdd",
        "name": "Ağ adaptörü + 40 GB disk",
        "t": "Diski destekleyen oyunlar verilerini diske kopyalayıp daha hızlı yüklerdi (ör. çevrim içi oyunlar). Burada yükleme süresi kısalır.",
        "load": 0.6
      }
    ]
  },
  tour: {
    hdd: {"name": "Genişleme yuvası (arka)", "t": "Arkadaki yuvaya ağ adaptörü ve 3,5 inç sabit disk takılabiliyordu.", "like": "Boş garaj."},

    cpu: { name: "Emotion Engine, 294 MHz", t: "Sony ve Toshiba'nın ortak işlemcisi; yanındaki vektör birimleri 3D hesapları paralel yapıyordu.", like: "Çok kollu matematikçi." },
    gpu: { name: "Graphics Synthesizer", t: "Kendi içinde 4 MB çok hızlı bellek taşıyan grafik yongası.", like: "Hızlı fırçalı ressam." },
    ram: { name: "32 MB RAM", t: "PS1'in 16 katı.", like: "Geniş masa." },
    disc: { name: "DVD sürücüsü", t: "4,7 GB'a kadar oyun. Film DVD'lerini de oynatıyordu.", like: "Plak gibi okunan ansiklopedi." },
    memcard: { name: "Hafıza kartı (8 MB)", t: "Kayıtlar yine kartta: PS1'in 128 KB'ına göre 64 kat büyük.", like: "Cep defteri." },
  },
  tourOrder: ["disc", "cpu", "gpu", "ram", "memcard"],
  lessons: [
    { title: "Kartsız kayıt", steps: [
      { t: "Konsolu kapat, <b>İçini aç</b> ile hafıza kartını <b>Sök</b>, kapağı kapat ve konsolu aç.", check: (S) => S.on && S.removedCount > 0, offOk: true, doIt: (os) => os.museum?.swapPart("memcard", true) },
      { t: "Bir oyunda rekor yap: oyun bitince kayıt denenir ama kart yok.", check: (S) => S.saveFailed, doIt: (os) => { os.play("labirent"); os.cheat(9); os.end(); }, why: "Konsolun kendi diski yoktu: kart takılı değilse ilerleme kaybolurdu. Xbox, içine sabit disk koyarak bu sorunu ortadan kaldırdı." },
    ] },
  ],
  simNote: "Görsel simülasyon: açılış, menü, DVD yükleme ve hafıza kartı canlandırıldı; oyunlar özgün mini oyunlardır. Sony/PlayStation logoları ve gerçek oyunlar kullanılmadı.",
});
