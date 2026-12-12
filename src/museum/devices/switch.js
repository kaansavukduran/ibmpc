// 2017: Nintendo Switch. A tablet with detachable controllers that also docks to the TV.
import { consoleDevice, buildHandConsole, box, mat, tag } from "../kits/console.js";

function dockExtra(root, parts, body) {
  const dock = box(17, 11, 4, mat(0x1c1c1c, 0.5), 0, 5.5, -9, 0.6);
  tag(dock, { act: "dock" }); root.add(dock);
}

export const switchSpec = ({ os: oo = {}, ...o } = {}) => ({
  build: (scr, spec) => { const b = buildHandConsole(scr, spec); dockExtra(b.root, b.parts, b.body); const home = b.body.position.clone(), rot = b.body.rotation.x; b.setDock = (on) => { b.body.position.set(home.x, on ? home.y + 3 : home.y, on ? -9 : home.z); b.body.rotation.x = on ? 0 : rot; }; return b; },
  screen: { lw: 640, lh: 360, scale: 1.5, size: [13.6, 7.7] },
  os: {
    fs: 15, media: "digital", loadMs: 1800, save: "internal",
    games: ["kosucu", "labirent", "yaris", "yildiz"],
    look: { bg: "#0b0e18", fg: "#fff", a: "#ffd54f", b: "#00a2e8", c: "#ff3c28", sky: "#4fa3ff", ground: "#3c8d3c", road: "#4a4a4a", hd: true },
    dash: { bg: ["#ebebeb", "#ffffff"], ink: "#2d2d2d", ink2: "#555", accent: "#00c3e3", tile: 0.17, font: "Arial", hue: 0, round: true, hint: "◀ ▶ seç · A aç · TV'de oynamak için dok'a tıkla",
      apps: [{ id: "saves", name: "Kayıtlar", icon: "▤", desc: "Dahili bellek" }, { id: "sys", name: "Sistem", icon: "⚙", lines: o.sys || [] }] },
    boot: (g, W, H, p) => { g.fillStyle = "#e60012"; g.fillRect(0, 0, W, H); g.fillStyle = "#fff"; g.font = "bold 28px Arial"; g.textAlign = "center"; g.fillText("müze konsolu", W / 2, H / 2 + Math.sin(p * 10) * 4); g.textAlign = "left"; },
    bootMs: 1800,
    onAction(a, os) { if (a === "dock") { os.state.docked = !os.state.docked; window.__dev?.built?.setDock?.(os.state.docked); } },
    ...oo,
  },
  ...o,
});

export default consoleDevice(switchSpec({
  body: {
    w: 17.3, h: 10.2, d: 1.4, color: 0x2a2a2a, back: 0x333333, sw: 13.6, sh: 7.7, sy: 5.1, bezel: 1.0, r: 0.4, layout: "wide", u: 0.6, gw: 3.5, lean: 0.25, outUp: 3,
    parts: [
      { id: "cpu", label: "TEGRA X1", x: -3, y: 6.5, s: 2.2 },
      { id: "ram", label: "4 GB", x: 0.5, y: 7, s: 1.4 },
      { id: "storage", label: "32 GB", x: 3, y: 7, s: 1.4 },
      { id: "battery", kind: "box", x: 0, y: 3, s: 12, h: 4, color: 0x3a3f4a },
    ],
  },
  views: { genel: { pos: [24, 22, 34], target: [0, 5, -3] }, ekran: { pos: [0, 10, 16], target: [0, 6, 1] } },
  minDistance: 8, spotBase: [20, 6],
  sys: ["Nvidia Tegra X1 (ARM tabanlı)", "4 GB RAM, 32 GB dahili bellek", "El modunda 720p, TV'de 1080p"],
  swaps: {
    "storage": [
      {
        "id": "int",
        "name": "Dahili 32 GB",
        "t": "Oyunlar dahili bellekte."
      },
      {
        "id": "sd",
        "name": "microSD kart",
        "t": "Oyun microSD karta kurulunca yükleme biraz uzar: kart dahili bellekten yavaştır.",
        "load": 1.25
      },
      {
        "id": "cart",
        "name": "Oyun kartı",
        "t": "Kartuştan okuma: dahili bellekle hemen hemen aynı."
      }
    ]
  },
  tour: {

    cpu: { name: "Nvidia Tegra X1", t: "Tablet ve TV kutuları için yapılmış ARM tabanlı yonga: aynı cihaz hem elde hem TV'de çalışabiliyor.", like: "Hem cepte hem salonda yaşayan beyin.", out: "Yonga yok: açılmaz.", effect: "dead" },
    ram: { name: "4 GB RAM", t: "Oyun ve grafik aynı belleği paylaşır. Kayıt dahili depolamada kalır.", like: "Masa." },
    storage: { name: "32 GB dahili bellek + microSD", t: "Oyunlar ayrıca kartuşta (oyun kartı) da gelebiliyor.", like: "Çekmece." },
    battery: { name: "Pil", t: "Elde birkaç saat; dokta şarj olur.", like: "Yakıt deposu.", out: "Pil yok: elde açılmaz.", effect: "dead" },
  },
  tourOrder: ["cpu", "ram", "storage", "battery"],
  powerHint: "Güç düğmesi üst kenarda. Ona ya da <b>Aç</b>'a bas.",
  lessons: [
    { title: "Elden TV'ye", steps: [
      { t: "Arkadaki siyah <b>dok</b>'a tıkla: konsol TV moduna geçer. Bir daha tıklayınca elde oynarsın.", check: (S) => S.docked, doIt: (os) => os.action("dock"), why: "Switch'in fikri: aynı oyun, aynı kayıt, ama istersen salonda TV'de, istersen otobüste elinde. Dokta daha yüksek çözünürlük ve hız için yonga daha hızlı çalıştırılır." },
    ] },
  ],
  simNote: "Görsel simülasyon: açılış, menü, el ve TV modu canlandırıldı; oyunlar özgün mini oyunlardır. Nintendo logosu, karakterleri ve gerçek oyunlar kullanılmadı.",
}));
