// 2025: Nintendo Switch 2. Bigger 1080p 120 Hz screen, 4K on the TV, magnetic controllers that also work as a mouse.
import { consoleDevice } from "../kits/console.js";
import { switchSpec } from "./switch.js";

export default consoleDevice(switchSpec({
  body: {
    w: 19.6, h: 11.6, d: 1.4, color: 0x1d1d1d, back: 0x262626, sw: 17.0, sh: 9.6, sy: 5.8, bezel: 0.6, r: 0.4, layout: "wide", u: 0.65, gw: 3.6, lean: 0.25, outUp: 3,
    grips: [0x1d1d1d, 0x1d1d1d],
    parts: [
      { id: "cpu", label: "NVIDIA", x: -3, y: 7.5, s: 2.4 },
      { id: "ram", label: "12 GB", x: 0.8, y: 8, s: 1.5 },
      { id: "storage", label: "256 GB", x: 3.4, y: 8, s: 1.5 },
      { id: "battery", kind: "box", x: 0, y: 3.4, s: 14, h: 4.5, color: 0x3a3f4a },
    ],
  },
  screen: { lw: 640, lh: 360, scale: 1.5, size: [17.0, 9.6] },
  os: { loadMs: 900, dash: { bg: ["#1c1c1e", "#2c2c30"], accent: "#e60012", tile: 0.16, font: "Arial", hue: 0, round: true, hint: "◀ ▶ seç · A aç · TV'de oynamak için dok'a tıkla",
    apps: [{ id: "saves", name: "Kayıtlar", icon: "▤", desc: "256 GB dahili bellek" }, { id: "chat", name: "Sohbet", icon: "✆", desc: "Sesli/görüntülü", lines: ["Kumandadaki C düğmesiyle arkadaşlarla sohbet özelliği tanıtıldı.", "Bu simülasyonda bağlantı yok."] }, { id: "sys", name: "Sistem", icon: "⚙", lines: ["7,9 inç 1080p ekran, 120 Hz'e kadar", "TV'de 4K'ya kadar", "256 GB dahili bellek", "Fiyat: 449,99 ABD doları'ndan başlayarak (ABD)"] }] } },
  views: { genel: { pos: [26, 24, 36], target: [0, 5, -3] }, ekran: { pos: [0, 11, 18], target: [0, 6, 1] } },
  minDistance: 8, spotBase: [22, 6],
  swaps: {
    "storage": [
      {
        "id": "int",
        "name": "Dahili 256 GB",
        "t": "Fabrika depolaması: en hızlı seçenek."
      },
      {
        "id": "sdx",
        "name": "microSD Express kart",
        "t": "Switch 2 oyunları yalnızca microSD Express kartlara kurulabilir; eski tip microSD kartlara sadece ekran görüntüsü ve video kaydedilir. Kart dahili depolamadan yavaştır, yükleme biraz uzar.",
        "load": 1.15
      }
    ]
  },
  tour: {
    cpu: { name: "Nvidia'nın özel yongası", t: "Switch 1'e göre çok daha güçlü; DLSS gibi yapay zekâ destekli görüntü büyütme teknikleri destekleniyor.", like: "Büyüyen beyin.", out: "Yonga yok: açılmaz.", effect: "dead" },
    ram: { name: "12 GB RAM", t: "Bazı kaynaklar farklı rakam verdi; resmî teknik sayfayı esas al.", like: "Büyük masa." },
    storage: { name: "256 GB dahili bellek + microSD Express", t: "Daha hızlı kart standardı: eski microSD kartlar oyun için yetmiyor.", like: "Hızlı çekmece." },
    battery: { name: "Pil", t: "Elde oynarken enerji sağlar. Dok üzerinden şarj olur.", like: "Yakıt deposu.", out: "Pil yok: elde açılmaz.", effect: "dead" },
  },
  tourOrder: ["cpu", "ram", "storage", "battery"],
  powerHint: "Güç düğmesi üst kenarda. Ona ya da <b>Aç</b>'a bas.",
  lessons: [
    { title: "Elden TV'ye (4K)", steps: [
      { t: "Arkadaki <b>dok</b>'a tıkla: TV modu.", check: (S) => S.docked, doIt: (os) => os.action("dock"), why: "Switch 2, 5 Haziran 2025'te çıktı. Elde 1080p, TV'de 4K'ya kadar görüntü. Kumandalar mıknatısla takılıyor ve masada fare gibi kaydırılabiliyor." },
    ] },
  ],
  simNote: "Görsel simülasyon: menü, el ve TV modu canlandırıldı; oyunlar özgün mini oyunlardır. Nintendo logosu, karakterleri ve gerçek oyunlar kullanılmadı. Teknik bilgiler Nintendo'nun duyurusu ve basın kaynaklarından alındı.",
}));
