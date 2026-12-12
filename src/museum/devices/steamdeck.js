// 2022: Steam Deck. A handheld PC: a game mode made for controllers, and a full Linux (KDE Plasma) desktop underneath.
import { consoleDevice, consoleOS, buildHandConsole } from "../kits/console.js";
import { desktopOS } from "../kits/desktop.js";
import { barSplash } from "../kits/splashes.js";

const LW = 640, LH = 400;

export function deck(oled=false){
const spec = {
  build: buildHandConsole,
  screen: { lw: LW, lh: LH, scale: 2, size: oled?[15.9,9.94]:[15.4, 9.6] },
  os: {
    fs: 15, media: "digital", loadMs: 1400, save: "internal",
    games: ["kosucu", "yaris", "yildiz", "labirent", "raket"],
    look: { bg: "#0b0f17", fg: "#e9eef5", a: "#1a9fff", b: "#23395b", c: "#ff7a45", sky: "#1b2838", ground: "#22303c", road: "#3c4a59", hd: true },
    dash: { bg: ["#0e141b", "#1b2838"], accent: "#1a9fff", tile: 0.15, font: "Arial", hue: 205, round: true, hint: "◀ ▶ seç · A aç · Masaüstü için listede sona git",
      apps: [
        { id: "saves", name: "Kayıtlar", icon: "▤", desc: "Bulut eşitleme de vardır (burada temsilî)" },
        { id: "proton", name: "Uyumluluk", icon: "⇄", desc: "Windows oyunları Linux'ta", lines: ["Oyunların çoğu Windows için yazılmıştır.", "Proton adlı uyumluluk katmanı, Windows çağrılarını", "Linux karşılıklarına çevirir: oyun 'kandırılarak' çalışır.", "Wine projesine dayanır."] },
        { id: "desktop", name: "Masaüstü moduna geç", icon: "▭", desc: "Tam Linux masaüstü (KDE Plasma)", run: () => switchTo("desk") },
      ] },
    boot: (g, W, H, p) => { g.fillStyle = "#000"; g.fillRect(0, 0, W, H); const r = H * 0.12; g.strokeStyle = "#fff"; g.lineWidth = 8; g.beginPath(); g.arc(W / 2, H / 2, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, p * 1.2)); g.stroke(); g.lineWidth = 1; g.fillStyle = "#aab"; g.font = "16px Arial"; g.textAlign = "center"; g.fillText("müze el bilgisayarı", W / 2, H * 0.82); g.textAlign = "left"; },
    bootMs: 2400,
  },
  body: {
    w: 20, h: 11.7, d: 4.9, color: 0x1e1f22, back: 0x232428, sw: oled?15.9:15.4, sh: oled?9.94:9.6, sy: 5.85, bezel: 1.0, r: 1.2, layout: "wide", u: 0.65, gw: 4.6, lean: 0.25,
    grips: oled?[0x131415,0x131415]:[0x1e1f22, 0x1e1f22],
    parts: [
      { id: "cpu", label: "APU", x: -3, y: 7, s: 2.4 },
      { id: "ram", label: "16 GB", x: 0.8, y: 7.6, s: 1.5 },
      { id: "storage", label: "NVMe", x: 3.6, y: 7.6, s: 1.5 },
      { id: "fan", kind: "box", x: 6, y: 4, s: 3.2, h: 3.2, color: 0x333333 },
      { id: "battery", kind: "box", x: -1.5, y: 3, s: 10, h: 4, color: 0x3a3f4a },
    ],
  },
  views: { genel: { pos: [26, 24, 36], target: [0, 5, 0] }, ekran: { pos: [0, 10, 17], target: [0, 6, 1] } },
  minDistance: 8, spotBase: [22, 6],
  special: [["◀", "ArrowLeft"], ["▲", "ArrowUp"], ["▼", "ArrowDown"], ["▶", "ArrowRight"], ["A", " "], ["B", "x"], ["Menü", "Escape"], ["Oyun modu", "F12"]],
  swaps: {
    "storage": [
      {
        "id": "nvme",
        "name": "512 GB NVMe SSD",
        "t": "En hızlı seçenek."
      },
      {
        "id": "emmc",
        "name": "64 GB eMMC",
        "t": "En ucuz ilk modelin depolaması: yüklemeler uzar.",
        "load": 1.6
      },
      {
        "id": "sd",
        "name": "microSD kart",
        "t": "Oyunları karta kurmak: en yavaşı.",
        "load": 1.9
      }
    ]
  },
  tour: {

    cpu: { name: "AMD APU: 4 Zen 2 çekirdek + RDNA 2 grafik", t: "Dizüstü PC yongalarının küçük, az enerji yakan bir akrabası. İçeride gerçek bir x86 PC var.", like: "Cebe sığan PC beyni.", out: "APU yok: açılmaz.", effect: "dead" },
    ram: { name: "16 GB LPDDR5", t: "İşlemci ve grafik ortak kullanır.", like: "Ortak masa." },
    storage: { name: "NVMe SSD (veya ilk modelde eMMC)", t: "Kullanıcı değiştirebilir: içi açılabilen bir el konsolu.", like: "Çekmece.", out: "Depolama yok: SteamOS bulunamaz.", effect: "dead" },
    fan: { name: "Fan", t: "Ağır oyunlarda duyulur.", like: "Klima." },
    battery: { name: "40 Wh pil", t: "Ağır oyunda 2 saat civarı, hafif oyunda çok daha uzun.", like: "Yakıt deposu.", out: "Pil yok: açılmaz.", effect: "dead" },
  },
  tourOrder: ["cpu", "ram", "storage", "fan", "battery"],
  powerHint: "Güç düğmesi üst kenarda. Ona ya da <b>Aç</b>'a bas.",
  lessons: [
    { title: "Altındaki Linux", steps: [
      { t: "Menüde sona git ve <b>Masaüstü moduna geç</b>'i aç.", check: (S) => S.mode === "desk", doIt: (os) => os.switchTo("desk") },
      { t: "Masaüstü açılınca menüden <b>Konsole</b> (terminal) aç ve <b>uname -a</b> yaz.", check: (S) => (S.cmds || []).some((c) => c.startsWith("uname")), doIt: (os) => { os.desk.open?.("term"); setTimeout(() => os.desk.typeLine?.("uname -a"), 300); }, why: "Steam Deck aslında Arch Linux tabanlı SteamOS çalıştıran bir PC. Oyun modu bunun üstünde çalışan tam ekran bir uygulama; masaüstü modunda istediğin programı kurabilirsin." },
      { t: "<b>Oyun modu</b> düğmesiyle (F12) geri dön.", check: (S) => S.mode === "game" && S.wasDesk, doIt: (os) => os.switchTo("game") },
    ] },
  ],
  simNote: "Görsel simülasyon: oyun modu menüsü ve KDE Plasma benzeri masaüstü yeniden çizildi. Terminal, Terminal Kadıköy'ün bash motoruyla gerçekten komut çalıştırır. Valve/Steam logoları ve gerçek oyunlar kullanılmadı.",
};

if(oled){
  spec.swaps.storage=[
    {...spec.swaps.storage[0],name:"1 TB NVMe SSD"},
    {...spec.swaps.storage[0],id:"nvme512"},
    spec.swaps.storage[2]
  ];
  Object.assign(spec.tour.storage,{name:"1 TB NVMe SSD",t:"M.2 2230 SSD servis sırasında değiştirilebilir. microSD ile alan eklenebilir."});
  Object.assign(spec.tour.battery,{name:"50 Wh pil",t:"OLED sürümünde 50 Wh pil ve 90 Hz ekran bulunur. Çalışma süresi yüke bağlıdır."});
}
let switchTo = () => {};
const dev = consoleDevice(spec);
dev.createOS = (ctx) => {
  const game = consoleOS(ctx, { ...spec.os, lw: LW, lh: LH });
  const desk = desktopOS(ctx, {
    lw: LW, lh: LH, theme: "kde", shell: "bash", termName: "Konsole", host: "steamdeck", termCwd: "/home/dunya",
    splash: barSplash("Masaüstü modu", { style: "spinner", sub: "KDE Plasma (müze canlandırması)" }), splashMs: 1500,
    apps: ["files", "term", "notes", "browser", "calc", "settings", "about"],
    icons: ["files", "term"],
    names: { files: "Dolphin (dosyalar)", term: "Konsole", notes: "KWrite", browser: "Tarayıcı", about: "Sistem bilgisi" },
    about: ["SteamOS 3 (Arch Linux tabanlı)", "Masaüstü: KDE Plasma", "İşlemci: AMD APU, 4 çekirdek / 8 iş parçacığı", "Bellek: 16 GB", "", "Oyun moduna dönmek için F12 ya da Oyun modu düğmesi", "(Müze canlandırması)"],
  });
  let mode = "game", wasDesk = false;
  const cur = () => (mode === "game" ? game : desk);
  switchTo = (m) => { if (m === mode) return; if (m === "desk") { mode = "desk"; wasDesk = true; desk.boot(); } else { desk.off(); mode = "game"; game.toMenu(); } ctx.redraw?.(); };
  return {
    get state() { return { ...desk.state, ...game.state, started: game.state.started, mode, wasDesk }; },
    boot() { mode = "game"; game.boot(); },
    off() { game.off(); desk.off(); mode = "game"; },
    frame: (now) => cur().frame(now),
    key(k) { if (k.key === "F12") { switchTo("game"); return true; } return cur().key(k); },
    pointer: (...a) => cur().pointer(...a),
    action(a) { if (a === "steam") switchTo("game"); else cur().action?.(a); },
    switchTo: (m) => switchTo(m), desk, game,
    finishDemo: (...a) => game.finishDemo(...a), play: (id) => { switchTo("game"); game.play(id); }, cheat: (n) => game.cheat(n), toMenu: () => game.toMenu(), start: (id) => game.start(id), end: () => game.end(),
    get phase() { return cur().phase; },
  };
};
return dev;
}
export default deck();
