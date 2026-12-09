// 2026: iPhone 18 Pro (and the foldable iPhone Duo announced alongside it). Dynamic Island, gestures, A20 Pro.
import { handDevice } from "../kits/handdevice.js";

export default handDevice({
  slab: { w: 7.2, h: 15.0, d: 0.83, color: 0x6d6a66, back: 0x8b8682, metal: 0.8, rough: 0.3, sw: 6.9, sh: 14.6, sy: 7.5, r: 0.9, soc: "A20 Pro", lean: 0.3 },
  screen: { lw: 393, lh: 852, scale: 1.6, size: [6.9, 14.6] },
  os: {
    lock: "button", gesture: true, island: true, round: true, keyboard: "screen", fs: 17, cols: 4, iconSize: 66, carrier: "",
    walls: [["#ff7e5f", "#6a3093"], ["#0f2027", "#2c5364"], ["#e0eafc", "#90a4c0"], "#000"],
    apps: ["calendar", "photos", "camera", "clock", "notes", "settings", "calc", "contacts", "music", "snake", "phone", "messages", "browser", "mail"],
    dock: ["phone", "messages", "browser", "music"],
    names: { browser: "Tarayıcı", snake: "Yılan" },
    boot: (g, W, H, p) => { g.fillStyle = "#000"; g.fillRect(0, 0, W, H); g.fillStyle = "#fff"; g.fillRect(W * 0.3, H * 0.6, W * 0.4 * p, 4); },
    bootMs: 1800,
    settingsInfo: ["iPhone 18 Pro (Eylül 2026)", "Yonga: A20 Pro (2 nm)", "Aynı etkinlikte katlanabilir iPhone Duo tanıtıldı"],
  },
  tour: {
    soc: { name: "A20 Pro (2 nm)", t: "Apple'ın Eylül 2026'da tanıttığı yonga; 2 nanometre üretim sürecinde. İşlemci, grafik ve Neural Engine bir arada.", like: "Beyin." },
    camera: { name: "Değişken diyaframlı kamera", t: "Lens açıklığını ışığa göre değiştirebilen ana kamera (Apple'ın tanıtımında öne çıkan özellik).", like: "Göz bebeği gibi açılıp kapanan göz." },
    battery: { name: "Pil", t: "Gövdenin büyük kısmı.", like: "Yakıt deposu." },
  },
  views: { genel: { pos: [16, 20, 28], target: [0, 7, 0] }, ekran: { pos: [0, 12, 17], target: [0, 7.5, 1] } },
  homeHint: "Ekranın altından <b>yukarı kaydır</b> ya da alttaki Ana ekran düğmesine bas.",
  bootHint: "Kilit ekranı gelince dokun ya da yukarı kaydır.",
  lessons: [
    { title: "Katlanabilir telefon fikri: iPhone Duo", steps: [
      { t: "Ayarlar'ı aç ve cihaz bilgisini oku. Aynı etkinlikte Apple'ın ilk katlanabilir telefonu <b>iPhone Duo</b> tanıtıldı: açıldığında yaklaşık 7,6 inçlik iç ekranı var ve Apple Pencil destekliyor.", check: (S) => S.opened.includes("settings"), doIt: (os) => os.open("settings"), why: "Katlanabilir ekranlar esnek OLED ve özel menteşeler sayesinde mümkün oldu; Samsung ve diğerleri 2019'dan beri bu tür telefonlar üretiyordu." },
    ] },
  ],
  simNote: "Görsel simülasyon. Model bilgileri Apple'ın 9 Eylül 2026 etkinliğine ilişkin haberlere dayanır (A20 Pro, Dynamic Island, iPhone Duo). Arayüz yeniden çizildi; Apple logosu ve özgün simgeler kullanılmadı.",
});
