// 2010: the first iPad. A 9.7-inch touch screen, a home button, a big icon grid and a dock.
import { handDevice } from "../kits/handdevice.js";

export default handDevice({
  slab: { w: 19, h: 24.3, d: 1.34, color: 0x1a1a1a, back: 0xb8bcc2, metal: 0.6, sw: 14.8, sh: 19.7, sy: 12.15, homeBtn: 0.6, homeY: 1.15, r: 1.2, soc: "A4", camera: false, lean: 0.5 },
  screen: { lw: 768, lh: 1024, scale: 1, size: [14.8, 19.7] },
  os: {
    lock: "slide", round: true, gloss: true, keyboard: "screen", fs: 22, cols: 5, iconSize: 96,
    walls: [["#2a3d66", "#6b88c0"], ["#2a1a40", "#9a6ac0"], ["#103020", "#4aa070"], "#111"],
    apps: ["calendar", "contacts", "notes", "photos", "settings", "sketch", "clock", "calc", "browser", "mail", "music"],
    dock: ["browser", "mail", "photos", "music"],
    names: { browser: "Safari", music: "iPod" },
    boot: (g, W, H, p) => { g.fillStyle = "#000"; g.fillRect(0, 0, W, H); g.fillStyle = `rgba(255,255,255,${Math.min(1, p * 3)})`; g.font = "600 46px Arial"; g.textAlign = "center"; g.fillText("iPad", W / 2, H / 2); g.textAlign = "left"; },
    bootMs: 2400,
    settingsInfo: ["iPhone OS 3.2", "Ekran: 9,7 inç, 1024 × 768", "Pil: yaklaşık 10 saat", "Depolama: 16 GB"],
    webText: "iPad, bilgisayar ile telefon arasında yeni bir sınıf açtı: kanepede web, e-kitap ve video. İlk modelde kamera yoktu.",
  },
  swaps: {
    "storage": [
      {
        "id": "16",
        "name": "16 GB",
        "t": "En ucuz model."
      },
      {
        "id": "32",
        "name": "32 GB",
        "t": "Orta model.",
        "info": [
          "Depolama: 16 GB",
          "Depolama: 32 GB"
        ]
      },
      {
        "id": "64",
        "name": "64 GB",
        "t": "En büyük model: daha çok video ve uygulama.",
        "info": [
          "Depolama: 16 GB",
          "Depolama: 64 GB"
        ]
      }
    ]
  },
  tour: {
    soc: { name: "Apple A4", t: "Apple'ın kendi tasarladığı ilk yonga (1 GHz ARM). M1'e giden yolun başlangıcı.", like: "Beyin." },
    ram: { name: "Bellek: 256 MB", t: "A4 paketinin içinde, üst üste.", like: "Masa." },
    storage: { name: "Flash: 16-64 GB", t: "Uygulamalar ve fotoğraflar dahili flaşta kalır. Kapasite satın alırken seçilir.", like: "Çekmece." },
    battery: { name: "Pil: iki büyük hücre", t: "Cihazın içinin çoğunu pil kaplar: 10 saat video.", like: "Büyük yakıt deposu." },
    radio: { name: "Wi-Fi (3G'li model de vardı)", t: "Wi-Fi yerel ağa bağlanır. Hücresel modelde ek modem vardır.", like: "Kulak." },
  },
  tourOrder: ["soc", "ram", "storage", "battery", "radio"],
  views: { genel: { pos: [30, 36, 48], target: [0, 10, 0] }, ekran: { pos: [0, 22, 30], target: [0, 11, 2] } },
  spotBase: [28, 6],
  homeHint: "Ekranın altındaki <b>ana ekran düğmesine</b> bas.",
  simNote: "Görsel simülasyon: ilk iPad'in kilit ekranı, büyük simge ızgarası ve uygulamaları yeniden çizildi; Apple logosu ve özgün simgeler kullanılmadı.",
});
