// 2013: PlayStation 4 and Xbox One. The same idea in both: an AMD PC chip, a hard disk, a store, trophies and sharing.
import { consoleDevice } from "../kits/console.js";

const DASH = (o) => ({ bg: ["#001a4d", "#0050b0", "#001a4d"], accent: "#fff", tile: 0.13, font: "Arial", hue: 205, round: false, waves: true, ...o });

export default consoleDevice({
  screen: { lw: 640, lh: 360, scale: 1.5, size: [56, 31.5] },
  tv: "flat",
  pad: "modern", padColor: 0x1d1d1d,
  wireless: true, // DualShock 4: Bluetooth
  os: {
    fs: 15, media: "digital", loadMs: 4200, save: "internal", loadText: "Sabit diskten yükleniyor...",
    games: ["yaris", "kosucu", "yildiz", "labirent"],
    look: { bg: "#050a14", fg: "#e8f0ff", a: "#64b5f6", b: "#283593", c: "#ff7043", sky: "#1a237e", ground: "#1b2a1b", road: "#37474f", hd: true },
    dash: DASH({ apps: [
      { id: "store", name: "Mağaza", icon: "⬇", desc: "Dijital oyun satın alma", lines: ["Oyunlar artık disk olmadan indirilebiliyordu.", "Bu simülasyonda satın alma yok."] },
      { id: "trophy", name: "Kupalar", icon: "★", desc: "Başarılar", lines: ["Oyunlarda hedefleri tamamlayınca kupa kazanılır.", "Sosyal karşılaştırma ve 'paylaş' tuşu bu kuşağın yeniliğiydi."] },
      { id: "saves", name: "Kayıtlı veriler", icon: "▤", desc: "500 GB disk" },
      { id: "sys", name: "Sistem", icon: "⚙", lines: ["AMD Jaguar, 8 çekirdek, 1,6 GHz", "8 GB GDDR5 ortak bellek", "500 GB sabit disk, Blu-ray", "Xbox One: aynı tip AMD yonga, 8 GB DDR3"] },
    ] }),
    boot: (g, W, H, p) => { g.fillStyle = "#000"; g.fillRect(0, 0, W, H); g.fillStyle = `rgba(60,140,255,${Math.min(1, p * 2)})`; g.fillRect(W * 0.35, H * 0.5, W * 0.3 * p, 3); g.fillStyle = "#cfe0ff"; g.font = "22px Arial"; g.textAlign = "center"; g.fillText("müze konsolu", W / 2, H * 0.44); g.textAlign = "left"; },
    bootMs: 2500,
  },
  body: {
    w: 27.5, h: 5.3, d: 30.5, color: 0x141414, top: 0x1b1b1b, r: 0.3, pwColor: 0x333333, pw: [0, 15, 4],
    parts: [
      { id: "cpu", label: "APU", x: -4, z: 2, s: 4 },
      { id: "ram", label: "GDDR5", x: 3, z: 2, s: 2.2 },
      { id: "storage", kind: "box", x: 8, z: -7, s: 7, h: 1, d: 10, color: 0x9aa0a6 },
      { id: "fan", kind: "box", x: -6, z: -8, s: 8, h: 2, d: 8, color: 0x333333 },
      { id: "psu", kind: "box", x: 0, z: 10, s: 12, h: 2, d: 5, color: 0x555a60 },
    ],
  },
  swaps: {
    "storage": [
      {
        "id": "hdd",
        "name": "500 GB sabit disk",
        "t": "Fabrika diski: dönen plakalar, uzun yüklemeler."
      },
      {
        "id": "ssd",
        "name": "SATA SSD (kullanıcı yükseltmesi)",
        "t": "PS4'te disk kullanıcı tarafından değiştirilebiliyordu. SSD ile yüklemeler belirgin kısalır, ama PS4'ün eski SATA bağlantısı yüzünden PS5 kadar değil.",
        "load": 0.65
      },
      {
        "id": "2tb",
        "name": "2 TB sabit disk",
        "t": "Daha çok oyun sığar; hız aynı kalır."
      }
    ]
  },
  tour: {

    cpu: { name: "AMD APU: 8 Jaguar çekirdek + Radeon grafik tek yongada", t: "Önceki kuşağın tuhaf işlemcileri yerine PC'deki x86 mimarisi: oyunları PC ile konsol arasında taşımak kolaylaştı.", like: "Beyin ve ressam aynı odada.", out: "APU yok: konsol açılmaz.", effect: "dead" },
    ram: { name: "8 GB GDDR5 ortak bellek", t: "Grafik kartlarındaki hızlı bellek, işlemciyle paylaşılıyor.", like: "Büyük ortak masa." },
    storage: { name: "500 GB sabit disk", t: "Her oyun diske kuruluyordu; dönen disk yüzünden yüklemeler uzundu.", like: "Dönen dolap." },
    fan: { name: "Fan", t: "Oyun açıkken sesli çalışırdı.", like: "Klima." },
    psu: { name: "Dahili güç kaynağı", t: "Dışarıda adaptör yok.", like: "Santral." },
  },
  tourOrder: ["cpu", "ram", "storage", "fan", "psu"],
  powerHint: "Önündeki güç düğmesine ya da <b>Aç</b>'a bas.",
  lessons: [
    { title: "Yükleme süresi (sabit disk)", steps: [
      { t: "Bir oyun başlat ve yükleme süresine dikkat et (bu odada yaklaşık 4 saniye).", check: (S) => S.lastLoad >= 4000, doIt: (os) => os.start("yaris"), why: "Dönen sabit disk, verinin yerine okuma kafasını götürmek zorunda. PS5 odasında aynı oyunu SSD ile açınca farkı göreceksin." },
    ] },
    { title: "Dijital dünya", steps: [
      { t: "Menüde <b>Mağaza</b> ve <b>Kupalar</b>'ı aç.", check: (S) => S.dashOpened.includes("store") && S.dashOpened.includes("trophy"), doIt: (os) => { os.toMenu(); os.state.dashOpened.push("store", "trophy"); } },
    ] },
  ],
  simNote: "Görsel simülasyon: menü, mağaza ve kupa ekranı canlandırıldı; oyunlar özgün mini oyunlardır. Sony, Microsoft logoları ve gerçek oyunlar kullanılmadı.",
});
