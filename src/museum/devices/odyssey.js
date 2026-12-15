// 1972: Magnavox Odyssey. No processor, no sound, no score: two square dots and a line drawn by analog circuits.
import { consoleDevice, box, mat, tag, label } from "../kits/console.js";

export default consoleDevice({
  screen: { lw: 160, lh: 120, scale: 4, size: [28, 21] },
  tv: "crt",
  pad: "stick", padColor: 0xd9d2c0,
  padPort: "back", // the controllers are wired into the back
  os: {
    fs: 7, media: "card", noMediaText: "", direct: true, noScore: true,
    games: ["raket"],
    look: { bg: "#000", fg: "#fff", a: "#fff", b: "#fff", c: "#fff", sound: false },
    boot: (g, W, H) => { g.fillStyle = "#000"; g.fillRect(0, 0, W, H); },
    bootMs: 300,
    overlayDraw: (g, W, H) => {
      g.globalAlpha = 0.35;
      g.fillStyle = "#2e7d32"; g.fillRect(0, 0, W, H);
      g.fillStyle = "#1565c0"; g.fillRect(0, 0, W * 0.12, H); g.fillRect(W * 0.88, 0, W * 0.12, H);
      g.strokeStyle = "#fff"; g.lineWidth = 1; g.strokeRect(W * 0.12, H * 0.1, W * 0.76, H * 0.8);
      g.globalAlpha = 1;
    },
  },
  body: {
    w: 36, h: 7, d: 22, color: 0x1e1e1e, top: 0xf0ece0, r: 0.6, pwColor: 0x2a2a2a, pw: [12, 6, 2.4],
    parts: [
      { id: "logic", kind: "box", x: -6, z: 2, s: 7, h: 1.2, d: 5, color: 0x2f6a3a },
      { id: "card", kind: "cart", label: "KART 1", x: 6, z: -6, s: 7, h: 5, color: 0x2a2a2a },
      { id: "battery", kind: "box", x: 8, z: 4, s: 6, h: 2, d: 4, color: 0x8a6a2a },
    ],
  },
  extra: (root) => {
    // the plastic overlay sheet, lying flat on the desk to the right (clear of the shell, which is set down on the left)
    const ov = box(14, 0.2, 10, mat(0x5aa86a, 0.3, 0, { transparent: true, opacity: 0.6 }), 33, 0.1, 4, 0.05);
    tag(ov, { act: "overlay" }); root.add(ov);
    const l = label("Kaplama", 6, 1, { fg: "#fff" }); l.rotation.x = -Math.PI / 2; l.position.set(33, 0.22, 4); l.userData.noCollide = true; root.add(l);
  },
  tour: {
    logic: { name: "Analog devre: transistör ve diyotlar", t: "İşlemci yok, bellek yok, yazılım yok. Kareler ve çizgi, voltajların zamanlamasıyla doğrudan TV sinyaline çiziliyordu.", like: "Bilgisayar değil, akıllı bir elektrik devresi.", out: "Devre kartı yok: hiçbir şey çizilmez.", effect: "dead" },
    card: { name: "Oyun kartı", t: "İçinde program yoktu: sadece kablolar. Kart, devrelerin birbirine nasıl bağlanacağını değiştirip başka bir 'oyun' üretiyordu.", like: "Elektrik prizindeki anahtar düzeni.", out: "Kart yok: ekranda hiçbir şey çizilmez." },
    battery: { name: "Pil yuvası (6 adet C pil)", t: "Odyssey prize değil pile bağlanıyordu.", like: "Yakıt deposu.", out: "Pil yok: konsol açılmaz.", effect: "dead" },
  },
  tourOrder: ["logic", "card", "battery"],
  bootHint: "Açılış ekranı yok: ekranda iki kare ve bir çizgi belirir.",
  lessons: [
    { title: "Plastik kaplama", steps: [
      { t: "TV'nin yanındaki yeşil <b>Kaplama</b>'ya tıkla: ekrana yapıştırılır.", check: (S) => S.overlay, doIt: (os) => os.action("overlay"), why: "Odyssey renk çizemiyordu ve skor tutamıyordu. Oyunun sahası, TV ekranına yapıştırılan renkli şeffaf plastiklerle 'çiziliyordu'; skoru oyuncular kâğıda yazardı." },
    ] },
  ],
  simNote: "Görsel simülasyon: Odyssey'in iki kare ve bir çizgiden oluşan görüntüsü ve kaplama fikri canlandırıldı. Odyssey'de ses ve skor yoktu; burada da yok. Magnavox logosu kullanılmadı.",
});
