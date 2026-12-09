// 2007: the first iPhone. Slide to unlock, glossy icons, a home button and a multi-touch screen.
import { handDevice } from "../kits/handdevice.js";

export default handDevice({
  slab: { w: 6.1, h: 11.5, d: 1.16, color: 0xb8bcc2, metal: 0.8, rough: 0.3, back: 0x9aa0a6, sw: 5.0, sh: 7.5, sy: 5.85, homeBtn: 0.5, homeY: 1.0, r: 0.9, soc: "ARM11" },
  screen: { lw: 320, lh: 480, scale: 2, size: [5.0, 7.5] },
  os: {
    lock: "slide", round: true, gloss: true, keyboard: "screen", carrier: "MÜZE",
    walls: [["#0b1d3a", "#2a5aa8"], ["#3a1c0b", "#c56a2a"], ["#0b2a1a", "#2aa86a"], "#000"],
    apps: ["messages", "calendar", "photos", "camera", "calc", "clock", "notes", "settings", "contacts", "phone", "mail", "browser", "music"],
    dock: ["phone", "mail", "browser", "music"],
    names: { browser: "Safari", music: "iPod", messages: "SMS" },
    boot: (g, W, H, p) => { g.fillStyle = "#000"; g.fillRect(0, 0, W, H); g.fillStyle = `rgba(255,255,255,${Math.min(1, p * 3)})`; g.font = "600 22px Arial"; g.textAlign = "center"; g.fillText("iPhone", W / 2, H / 2); g.textAlign = "left"; },
    bootMs: 2500,
    webText: "2007'de iPhone, 'gerçek' web sayfalarını küçültüp parmakla büyüterek gösterdi. Önceki telefonlar sadece WAP denen sade sayfaları açabiliyordu. Bağlantı 2G (EDGE) idi: bir sayfa 10-20 saniyede açılırdı.",
    settingsInfo: ["iPhone OS 1.0", "Bellek: 4 veya 8 GB", "App Store yoktu (2008'de geldi)"],
  },
  swaps: {
    "storage": [
      {
        "id": "4",
        "name": "4 GB",
        "t": "İlk iPhone'un küçük modeli; Eylül 2007'de satıştan kalktı.",
        "info": [
          "Bellek: 4 veya 8 GB",
          "Depolama: 4 GB"
        ]
      },
      {
        "id": "8",
        "name": "8 GB",
        "t": "Haziran 2007'deki büyük model.",
        "info": [
          "Bellek: 4 veya 8 GB",
          "Depolama: 8 GB"
        ]
      },
      {
        "id": "16",
        "name": "16 GB",
        "t": "Şubat 2008'de eklenen model: daha çok şarkı ve fotoğraf.",
        "info": [
          "Bellek: 4 veya 8 GB",
          "Depolama: 16 GB"
        ]
      }
    ]
  },
  tour: {
    soc: { name: "İşlemci: Samsung ARM11, 412 MHz", t: "Az enerji harcayan ARM mimarisi. Grafik için ayrı bir PowerVR çekirdeği vardı.", like: "Küçük ama tutumlu beyin." },
    ram: { name: "Bellek: 128 MB", t: "Uygulamalar aynı anda arka planda çalışamıyordu: bellek azdı.", like: "Küçük masa." },
    storage: { name: "Flash: 4/8 GB", t: "Müzik, fotoğraf ve uygulamalar. Hafıza kartı yuvası yoktu.", like: "Çekmece." },
    battery: { name: "Pil (lehimli)", t: "Kullanıcı değiştiremiyordu: o dönemde tartışma konusu oldu.", like: "Yakıt deposu." },
    camera: { name: "2 megapiksel kamera", t: "Video çekemiyordu; ön kamera yoktu.", like: "Göz." },
    radio: { name: "GSM/EDGE radyo", t: "3G yoktu: internet yavaştı. Wi-Fi vardı.", like: "Kulak." },
  },
  tourOrder: ["soc", "ram", "storage", "battery", "camera", "radio"],
  views: { genel: { pos: [14, 18, 26], target: [0, 6, 0] }, ekran: { pos: [0, 9, 15], target: [0, 6, 1] } },
  homeHint: "Ekranın altındaki yuvarlak <b>ana ekran düğmesine</b> bas (ya da alttaki Ana ekran düğmesi).",
  powerHint: "Güç düğmesi yanda. Ona ya da <b>Aç</b>'a bas.",
  bootHint: "Açılınca kilit ekranı gelir.",
  lessons: [
    { title: "Çoklu dokunuş", steps: [
      { t: "<b>Fotoğraflar</b>'ı aç, bir fotoğrafa dokun: tam ekran olur. Tekrar dokun, geri döner.", check: (S) => S.photo, doIt: (os) => { os.open("photos"); os.app.tap(30, 80); }, why: "iPhone kalem yerine parmağı ana araç yaptı: kapasitif ekran, birden fazla parmağı aynı anda algılar (sıkıştırarak büyütme)." },
    ] },
  ],
  simNote: "Görsel simülasyon: kaydırarak kilit açma, parlak simgeli ana ekran, Dock ve uygulamalar 2007 iPhone'una göre yeniden çizildi; Apple logosu ve özgün simgeler kullanılmadı.",
});
