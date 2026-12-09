// 2001: Xbox. Essentially a PC inside: an Intel Pentium III, an Nvidia GPU and the first built-in hard disk in a console.
import { consoleDevice } from "../kits/console.js";

export default consoleDevice({
  screen: { lw: 400, lh: 300, scale: 2, size: [30, 22.5] },
  tv: "crt", tvColor: 0x2a2a2a,
  pad: "modern", padColor: 0x1d1d1d,
  os: {
    fs: 13, media: "disc", noMediaText: "Disk takılı değil.", loadMs: 1800, save: "internal", loadText: "Yükleniyor (diskten + önbellekten)",
    games: ["yildiz", "yaris", "labirent"],
    look: { bg: "#06140a", fg: "#d7ffd9", a: "#7cff6b", b: "#1f5f2a", c: "#ff8a65", sky: "#0f2a17", ground: "#0b1f10", road: "#333", hd: true },
    dash: { bg: ["#031a07", "#0f5a1f", "#031a07"], accent: "#9cff57", tile: 0.15, font: "Arial", hue: 110,
      apps: [{ id: "saves", name: "Kayıtlar (sabit disk)", icon: "▤", desc: "8 GB dahili disk" }, { id: "sys", name: "Sistem", icon: "⚙", lines: ["Intel Pentium III, 733 MHz", "Nvidia NV2A grafik", "64 MB RAM, 8 GB sabit disk", "Ethernet: çevrim içi oyun (2002'den itibaren)"] }] },
    boot: (g, W, H, p) => { g.fillStyle = "#000"; g.fillRect(0, 0, W, H); const r = H * 0.25 * Math.min(1, p * 1.4); const gr = g.createRadialGradient(W / 2, H / 2, 1, W / 2, H / 2, r); gr.addColorStop(0, "#d6ff9a"); gr.addColorStop(1, "rgba(30,120,30,0)"); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.fillStyle = `rgba(200,255,200,${Math.max(0, p * 2 - 1)})`; g.font = "16px Arial"; g.textAlign = "center"; g.fillText("müze konsolu", W / 2, H * 0.85); g.textAlign = "left"; },
    bootMs: 3000,
  },
  body: {
    w: 32, h: 9.5, d: 26, color: 0x1c1c1c, top: 0x262626, r: 1.2, pwColor: 0x3a8a3a,
    parts: [
      { id: "cpu", label: "PIII 733", x: -7, z: 3, s: 3 },
      { id: "gpu", label: "NV2A", x: 0, z: 3, s: 3.2 },
      { id: "ram", label: "64 MB", x: 7, z: 3, s: 2 },
      { id: "storage", kind: "box", x: -8, z: -6, s: 7, h: 1.6, d: 9, color: 0x9aa0a6 },
      { id: "disc", kind: "disc", x: 6, z: -6, s: 5.5 },
    ],
  },
  swaps: {
    "storage": [
      {
        "id": "8gb",
        "name": "8 GB sabit disk",
        "t": "Fabrika diski: ilk ev konsolu sabit diski. Kayıtlar ve önbellek burada."
      },
      {
        "id": "big",
        "name": "Büyük sabit disk (kullanıcı değişikliği)",
        "t": "Meraklılar diski daha büyüğüyle değiştirirdi; bunun için diskin kilidini açmak gerekiyordu ve garanti biterdi. Hız aşağı yukarı aynı kalır."
      }
    ]
  },
  tour: {
    cpu: { name: "Intel Pentium III, 733 MHz", t: "Masaüstü PC'lerin işlemcisi: Xbox, içi PC parçalarıyla yapılmış bir konsoldu.", like: "PC beyni, salonda." },
    gpu: { name: "Nvidia NV2A", t: "GeForce 3 ailesinden: programlanabilir gölgelendiricilerle (shader) ışık ve yüzey efektleri.", like: "Işıkla resim yapan ressam." },
    ram: { name: "64 MB ortak bellek", t: "İşlemci ve grafik aynı belleği paylaşıyordu.", like: "Ortak masa." },
    storage: { name: "8 GB sabit disk", t: "Bir konsolda ilk kez dahili sabit disk: kayıtlar hafıza kartsız, oyun verisi önbellekte.", like: "Konsolun kendi dolabı." },
    disc: { name: "DVD sürücüsü", t: "Oyunlar DVD'de.", like: "Okunan ansiklopedi." },
  },
  tourOrder: ["cpu", "gpu", "ram", "storage", "disc"],
  lessons: [
    { title: "Dahili disk", steps: [
      { t: "Bir oyunda rekor yap: kayıt sabit diske yazılır, kart gerekmez.", check: (S) => S.saved, doIt: (os) => { os.play("yildiz"); os.cheat(4); os.end(); }, why: "PS2'de kayıt için kart şarttı. Xbox'ın diski kayıtları ve indirilen içerikleri konsolun içinde tutmaya başladı: bugünkü tüm konsollar böyle." },
    ] },
  ],
  simNote: "Görsel simülasyon: yeşil temalı menü, yükleme ve kayıt canlandırıldı; oyunlar özgün mini oyunlardır. Microsoft/Xbox logoları ve gerçek oyunlar kullanılmadı.",
});
