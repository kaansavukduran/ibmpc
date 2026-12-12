// Concept device. Keep the original player ID and lesson positions.
import { lang } from "../i18n.js";
const T=(tr,en)=>lang==="en"?en:tr;
import { handDevice } from "../kits/handdevice.js";

export default handDevice({
  slab: { w: 7.2, h: 15.0, d: 0.83, color: 0x6d6a66, back: 0x8b8682, metal: 0.8, rough: 0.3, sw: 6.9, sh: 14.6, sy: 7.5, r: 0.9, soc: "SoC", lean: 0.3 },
  screen: { lw: 393, lh: 852, scale: 1.6, size: [6.9, 14.6] },
  os: {
    lock: "button", gesture: true, island: true, round: true, keyboard: "screen", fs: 17, cols: 4, iconSize: 66, carrier: "",
    walls: [["#ff7e5f", "#6a3093"], ["#0f2027", "#2c5364"], ["#e0eafc", "#90a4c0"], "#000"],
    apps: ["calendar", "photos", "camera", "clock", "notes", "settings", "calc", "contacts", "music", "snake", "phone", "messages", "browser", "mail"],
    dock: ["phone", "messages", "browser", "music"],
    names: { browser: "Tarayıcı", snake: "Yılan" },
    boot: (g, W, H, p) => { g.fillStyle = "#000"; g.fillRect(0, 0, W, H); g.fillStyle = "#fff"; g.fillRect(W * 0.3, H * 0.6, W * 0.4 * p, 4); },
    bootMs: 1800,
    settingsInfo: [T("Kavram modeli","Concept model"),T("Donanım düzeni temsili","Illustrative hardware layout")],
  },
  tour: {
    soc: { name:"SoC", t:T("İşlemci ve grafik tek yongada.","Processing and graphics share a chip.") },
    camera: {name:T("Kamera","Camera"),t:T("Lens ışığı algılayıcıya odaklar.","The lens focuses light onto the sensor.")},
    battery: { name: "Pil", t: "Gövdenin büyük kısmı.", like: "Yakıt deposu." },
  },
  views: { genel: { pos: [16, 20, 28], target: [0, 7, 0] }, ekran: { pos: [0, 12, 17], target: [0, 7.5, 1] } },
  homeHint: "Ekranın altından <b>yukarı kaydır</b> ya da alttaki Ana ekran düğmesine bas.",
  bootHint: "Kilit ekranı gelince dokun ya da yukarı kaydır.",
  lessons: [
    {title:T("Modelin sınırları","Model limitations"),steps:[
      {t:T("Ayarlar’da bu tasarımın hangi bilgilerinin temsili olduğunu bul.","Find the illustrative hardware notice in Settings."),check:s=>s.opened.includes("settings"),doIt:os=>os.open("settings")}
    ]}
  ],
  simNote:"Öğretici kavram modeli. Parça konumları ve ürün ayrıntıları doğrulanmadı.",
  simNoteEn:"Educational concept. Part locations and product details are unverified."
});
