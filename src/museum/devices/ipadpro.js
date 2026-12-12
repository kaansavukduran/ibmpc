// 2021: iPad Pro with the M1 chip: edge-to-edge screen, gestures, Apple Pencil drawing.
import { handDevice, cyl, mat, tag } from "../kits/handdevice.js";

export default handDevice({
  slab: {
    w: 24.8, h: 17.85, d: 0.64, color: 0x2b2c30, back: 0x8e9196, metal: 0.7, sw: 23.6, sh: 16.6, sy: 8.925, r: 0.3, soc: "M1", lean: 0.55,
    extra: (body) => { const pen = cyl(0.45, 16.6, mat(0xf2f2f2, 0.3), 16, 12.9, 8.9, 0); tag(pen, { act: "pencil" }); body.add(pen); },
  },
  screen: { lw: 1024, lh: 716, scale: 1, size: [23.6, 16.6] },
  os: {
    lock: "button", gesture: true, round: true, keyboard: "screen", fs: 20, cols: 6, iconSize: 84, light: false, stylus: true,
    walls: [["#1d2b64", "#f8cdda"], ["#0f2027", "#2c5364"], ["#373b44", "#4286f4"], "#000"],
    apps: ["sketch", "notes", "photos", "calendar", "settings", "clock", "calc", "browser", "mail", "music", "camera"],
    dock: ["browser", "mail", "sketch", "notes", "photos", "music"],
    names: { sketch: "Kalemle çizim", browser: "Safari benzeri" },
    inkColor: "#2a4bd7",
    boot: (g, W, H, p) => { g.fillStyle = "#000"; g.fillRect(0, 0, W, H); g.fillStyle = `rgba(255,255,255,${Math.min(1, p * 3)})`; g.font = "600 40px Arial"; g.textAlign = "center"; g.fillText("iPadOS", W / 2, H / 2); g.textAlign = "left"; },
    bootMs: 2000,
    settingsInfo: ["iPadOS 14", "Yonga: Apple M1 (Mac'lerle aynı)", "Ekran: 12,9 inç mini-LED (büyük model)", "Depolama: 128 GB, bellek 8 GB"],
  },
  swaps: {
    "storage": [
      {
        "id": "128",
        "name": "128 GB (8 GB bellek)",
        "t": "Temel model."
      },
      {
        "id": "1t",
        "name": "1 TB (16 GB bellek)",
        "t": "1 TB ve 2 TB modellerde bellek de 16 GB'a çıkar: aynı yonga, daha çok çalışma alanı.",
        "info": [
          "Depolama: 128 GB, bellek 8 GB",
          "Depolama: 1 TB, bellek 16 GB"
        ]
      }
    ]
  },
  tour: {
    soc: { name: "Apple M1", t: "MacBook Air'deki yonganın aynısı: tablet, dizüstü kadar güçlü oldu.", like: "Dizüstü beyni." },
    ram: { name: "Bellek: 8 veya 16 GB", t: "M1 işlemci ile grafik aynı belleği paylaşır. Kapasite depolama seçimine bağlıdır.", like: "Geniş masa." },
    battery: { name: "Pil", t: "Gövdenin çoğunu kaplayan ince hücreler.", like: "Yakıt deposu." },
    camera: { name: "LiDAR ve kameralar", t: "LiDAR, odadaki derinliği ölçer: artırılmış gerçeklik için.", like: "Derinliği gören göz." },
  },
  tourOrder: ["soc", "ram", "storage", "battery", "camera", "radio"],
  views: { genel: { pos: [30, 34, 46], target: [0, 8, 0] }, ekran: { pos: [0, 18, 28], target: [0, 8, 2] } },
  spotBase: [28, 6],
  homeHint: "Ana ekran düğmesi yok: ekranın altından <b>yukarı kaydır</b> ya da alttaki Ana ekran düğmesine bas.",
  lessons: [
    { title: "Apple Pencil", steps: [
      { t: "<b>Kalemle çizim</b>'i aç ve ince çizgilerle bir şey çiz. (Gerçekte kalem, basınca ve eğime duyarlıdır.)", check: (S) => S.drew, doIt: (os) => os.open("sketch") },
    ] },
  ],
  simNote: "Görsel simülasyon: iPadOS ana ekranı, hareketlerle gezinme ve kalemle çizim canlandırıldı; Apple logosu ve özgün simgeler kullanılmadı.",
});
