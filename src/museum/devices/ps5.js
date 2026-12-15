// 2020: PlayStation 5 and Xbox Series X|S. Fast NVMe SSDs made loading screens almost disappear; ray tracing arrived.
import { consoleDevice } from "../kits/console.js";

export default consoleDevice({
  screen: { lw: 640, lh: 360, scale: 1.5, size: [56, 31.5] },
  tv: "flat",
  pad: "modern", padColor: 0xeeeeee,
  wireless: true, // DualSense: Bluetooth
  os: {
    fs: 15, media: "digital", loadMs: 500, save: "internal", loadText: "SSD'den yükleniyor",
    games: ["yaris", "kosucu", "yildiz", "labirent"],
    look: { bg: "#03060d", fg: "#f2f6ff", a: "#80d8ff", b: "#1a237e", c: "#ff6e40", sky: "#0d1b3d", ground: "#10241a", road: "#2c3440", hd: true },
    dash: { bg: ["#000", "#0a1020", "#1c2a4a"], accent: "#fff", tile: 0.12, font: "Arial", hue: 230, round: true,
      apps: [
        { id: "store", name: "Mağaza", icon: "⬇", desc: "Dijital oyunlar", lines: ["Diskli ve disksiz (dijital) modeller birlikte satıldı."] },
        { id: "saves", name: "Kayıtlı veriler", icon: "▤", desc: "825 GB SSD" },
        { id: "sys", name: "Sistem", icon: "⚙", lines: ["AMD Zen 2, 8 çekirdek, 3,5 GHz'e kadar", "AMD RDNA 2 grafik: ışın izleme (ray tracing)", "16 GB GDDR6, 825 GB NVMe SSD", "Xbox Series X: 12 TFLOPS, 1 TB SSD"] },
      ] },
    boot: (g, W, H, p) => { g.fillStyle = "#000"; g.fillRect(0, 0, W, H); for (let i = 0; i < 40; i++) { const a = i * 2.4 + p * 3, r = H * 0.05 + (i % 7) * H * 0.04 * p; g.fillStyle = `rgba(150,190,255,${0.15 + (i % 4) * 0.08})`; g.beginPath(); g.arc(W / 2 + Math.cos(a) * r * 1.5, H / 2 + Math.sin(a) * r, 2.5, 0, 7); g.fill(); } g.fillStyle = `rgba(255,255,255,${Math.max(0, p * 2 - 1)})`; g.font = "22px Arial"; g.textAlign = "center"; g.fillText("müze konsolu", W / 2, H * 0.85); g.textAlign = "left"; },
    bootMs: 2000,
  },
  body: {
    w: 10.4, h: 39, d: 26, color: 0xf2f2f2, top: 0xf2f2f2, r: 1.5, pwColor: 0x222222, pw: [0, 12, 2], x: 38, z: -16, lidSide: 1, // beside the TV, clear of it; the shell is set down on the far side
    parts: [
      { id: "cpu", label: "APU", x: 0, z: 2, s: 4 },
      { id: "ram", label: "GDDR6", x: 0, z: -4, s: 2.2 },
      { id: "storage", label: "SSD", x: 0, z: 8, s: 2.6 },
      { id: "fan", kind: "box", x: 0, z: -9, s: 6, h: 6, d: 6, color: 0x333333 },
    ],
  },
  padPos: [10, 20],
  swaps: {
    "storage": [
      {
        "id": "int",
        "name": "Dahili 825 GB SSD",
        "t": "Fabrika SSD'si: çok hızlı, oyunlar saniyeler içinde açılır."
      },
      {
        "id": "m2",
        "name": "Ek M.2 NVMe SSD (genişleme yuvası)",
        "t": "2021'deki sistem güncellemesinden beri boş M.2 yuvasına PCIe 4.0 SSD takılabiliyor. Sony en az 5500 MB/s okuma öneriyor: bu hızdaki bir SSD'de yükleme dahili SSD'ye yakındır."
      }
    ]
  },
  tour: {
    cpu: { name: "AMD APU: Zen 2 + RDNA 2", t: "8 çekirdek ve ışın izleme yapabilen grafik birimi tek yongada; soğutma için sıvı metal kullanıldı.", like: "Beyin ve ressam, ışığı hesaplayarak.", out: "APU yok: konsol açılmaz.", effect: "dead" },
    ram: { name: "16 GB GDDR6", t: "Hızlı ortak bellek.", like: "Büyük ortak masa." },
    storage: { name: "825 GB NVMe SSD", t: "Saniyede gigabaytlarca okuma: dönen disk yok, okuma kafası yok. Oyunlar dünyayı oyuncu baktıkça yükleyebiliyor.", like: "Dolap değil, anında açılan çekmeceler.", out: "SSD yok: sistem yazılımı bulunamaz.", effect: "dead" },
    fan: { name: "Büyük fan", t: "Geniş gövde, sessiz soğutma için.", like: "Klima." },
  },
  tourOrder: ["cpu", "ram", "storage", "fan"],
  powerHint: "Konsol dik duruyor, ekranın sağında. Güç düğmesine ya da <b>Aç</b>'a bas.",
  lessons: [
    { title: "Yükleme ekranı nereye gitti?", steps: [
      { t: "Bir oyun başlat. Yükleme bu odada yarım saniyeden kısa sürer.", check: (S) => S.lastLoad != null && S.lastLoad < 1000, doIt: (os) => os.start("yaris"), why: "PS1'de CD (3,5 sn burada), PS4'te sabit disk (4 sn), PS5'te SSD (0,5 sn). Gerçekte fark daha da büyük: SSD, PS4'ün diskinden yaklaşık 100 kat hızlı okuyabiliyor." },
    ] },
  ],
  simNote: "Görsel simülasyon: açılış, menü ve hızlı yükleme canlandırıldı; oyunlar özgün mini oyunlardır. Sony, Microsoft logoları ve gerçek oyunlar kullanılmadı.",
});
