// 1996: Nokia 9000 Communicator. Closed it is a GSM phone; opened, a wide screen and a QWERTY keyboard: e-mail, fax, text web.
import { handDevice, keyRows, box, mat, tag, group, squareChip, M, THREE } from "../kits/handdevice.js";
import { screenSurface, board } from "../kit3d.js";

const BG = "#aab5a0", FG = "#121a10";

function build(scr) {
  const root = new THREE.Group();
  const parts = {};
  const W = 17.3, D = 6.4, T = 1.9;
  const shell = mat(0x3a3d42, 0.5, 0.2);
  // base with keyboard
  const base = group();
  // the base is a hollow tray (floor + walls); the keyboard deck is its lid (exploded-3d: no solid box around the parts)
  const FL = 0.25, WT = 0.3, wallH = T - 0.25 - FL;
  base.add(box(W, FL, D, shell, 0, FL / 2, 0, 0.12));
  base.add(box(W, wallH, WT, shell, 0, FL + wallH / 2, D / 2 - WT / 2, 0.1));
  base.add(box(W, wallH, WT, shell, 0, FL + wallH / 2, -D / 2 + WT / 2, 0.1));
  base.add(box(WT, wallH, D - 2 * WT, shell, W / 2 - WT / 2, FL + wallH / 2, 0, 0.1));
  base.add(box(WT, wallH, D - 2 * WT, shell, -W / 2 + WT / 2, FL + wallH / 2, 0, 0.1));
  const inner = group();
  const pcb = board(W * 0.85, D * 0.8, { m: M.pcb }); pcb.position.y = FL; inner.add(pcb);
  const top = FL + 0.16; // the board's upper face; everything below stands on it
  const put = (n, o, x, z, y = top) => { o.position.set(x, y, z); tag(o, { part: n }); parts[n] = o; inner.add(o); };
  put("soc", squareChip(1.4, "i386", M.chip, 0.12), -4, -1);
  put("ram", squareChip(1.0, "RAM", M.chip, 0.1), -2, -1.2);
  put("storage", squareChip(1.2, "FLASH", mat(0x222222, 0.4), 0.1), -2, 1);
  put("battery", box(7, 0.6, 4.6, mat(0x2f343c, 0.6), 0, 0, 0, 0.1), 3.6, 0, top + 0.3);
  put("radio", box(2.2, 0.4, 1.4, M.steel, 0, 0, 0, 0.05), -5.8, 1.6, top + 0.2);
  base.add(inner);
  const rows = [["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P", "⌫"], ["A", "S", "D", "F", "G", "H", "J", "K", "L", "Ş", "↵"], ["Z", "X", "C", "V", "B", "N", "M", ",", ".", "Ö", "Ü"], ["Ç", "Ğ", "İ", "Space", "-", "?", "Esc"]].map((r) => r.map((k) => [k, k === "Space" ? 4 : 1]));
  const kb = keyRows(rows, { unit: 1.35, gap: 0.15, h: 0.25, m: mat(0x2a2c30, 0.6), bg: "#2a2c30", fg: "#e8e8e8", font: 18 });
  kb.traverse((o) => { const k = o.userData.key; if (k == null) return; o.userData.key = { "⌫": "Backspace", "↵": "Enter", Space: " ", Esc: "Escape" }[k] ?? k.toLocaleLowerCase("tr"); });
  kb.position.set(-0.6, T, -2.0);
  const deck = group(box(W - 0.4, 0.3, D - 0.4, mat(0x4a4e54, 0.5), 0, T - 0.1, 0, 0.2), kb);
  // the row of application keys to the right of the keyboard
  const appKeys = [["Tel", "app:phone"], ["Rehb", "app:contacts"], ["SMS", "app:messages"], ["Web", "app:browser"]];
  appKeys.forEach(([n, a], i) => { const b = box(1.3, 0.3, 1.0, mat(0x6a7a8a, 0.5), W / 2 - 1.2, T + 0.1, -2.1 + i * 1.35, 0.15); tag(b, { act: a }); deck.add(b); });
  base.add(deck);
  root.add(base);
  // lid with the wide screen, opened to ~110°
  const lid = group();
  lid.add(box(W, D, 1.4, shell, 0, D / 2, -0.7, 0.5));
  lid.add(box(12.4, 4.4, 0.05, mat(0x0d0d0d, 0.2), -0.6, D / 2, 0.02, 0));
  const screen = screenSurface(10.9, 3.4, scr, { kind: "lcd", offColor: 0x8a9580 });
  screen.mesh.position.set(-0.6, D / 2, 0.06);
  lid.add(screen.mesh);
  // the outside of the lid is the phone: small display and keypad
  const pad = keyRows([["1", "2", "3"], ["4", "5", "6"], ["7", "8", "9"], ["*", "0", "#"]].map((r) => r.map((k) => [k, 1])), { unit: 0.9, gap: 0.12, h: 0.2, m: mat(0x222428, 0.5), bg: "#222428", fg: "#ddd", font: 22 });
  pad.rotation.x = -Math.PI / 2; pad.rotation.y = Math.PI; pad.position.set(-2, 4.6, -1.45);
  lid.add(pad);
  lid.position.set(0, T, -D / 2 + 0.2);
  lid.rotation.x = -0.35;
  root.add(lid);
  const pw = box(0.8, 0.5, 0.8, mat(0x9a2a2a, 0.5), W / 2 - 1, T + 0.2, D / 2 - 0.9, 0.15);
  tag(pw, { action: "power" });
  deck.add(pw); // it sits on the keyboard deck and lifts off with it
  return {
    root, parts, screen, power: pw,
    // the deck is lifted straight up first, then carried towards the viewer: going back, it would run into the open lid
    lid: (p) => { const c = (x) => Math.max(0, Math.min(1, x)), a = c(p / 0.35), b = c((p - 0.35) / 0.65); deck.position.set(0, a * 3 + b * 3, b * 9); deck.rotation.x = -b * 0.5; },
    onPower: () => {},
  };
}

export default handDevice({
  build,
  screen: { lw: 640, lh: 200, scale: 1.5, size: [10.9, 3.4] },
  os: {
    mono: true, bg: BG, fg: FG, fs: 14, lock: null, cols: 8, iconSize: 42, keyboard: "hw", carrier: "GSM 900",
    apps: ["phone", "contacts", "messages", "mail", "fax", "browser", "notes", "calendar", "calc", "clock", "settings", "snake"],
    names: { phone: "Telefon", contacts: "Rehber", messages: "SMS", mail: "E-posta", fax: "Faks", browser: "Web", notes: "Notlar", calendar: "Takvim", calc: "Hesap", clock: "Saat", settings: "Ayarlar", snake: "Yılan" },
    msgTo: "SMS: Kendime",
    webTitle: "Metin tabanlı web",
    webText: "Nokia 9000 web sayfalarını metin olarak gösteriyordu: resimler ya hiç yüklenmez ya da ayrıca açılırdı. GSM veri hızı 9,6 kbit/s idi: bugünkü bir telefon fotoğrafını indirmek dakikalar sürerdi.",
    settingsInfo: ["GEOS tabanlı arayüz", "GSM 900, veri 9,6 kbit/s", "Ağırlık: yaklaşık 397 gram"],
    walls: [BG],
    boot: (g, W, H, p) => { g.fillStyle = BG; g.fillRect(0, 0, W, H); g.fillStyle = FG; g.font = "bold 26px Arial"; g.textAlign = "center"; g.fillText("Communicator", W / 2, H / 2 - 6); g.font = "13px Arial"; g.fillText("müze kopyası · GSM ağı aranıyor" + ".".repeat(Math.max(0, Math.floor(p * 4))), W / 2, H / 2 + 22); g.textAlign = "left"; },
    bootMs: 2400,
    onAction(a, os) { if (a.startsWith("app:")) os.open(a.slice(4)); },
    extraApps: ({ ctx, state, T, header, top, LW, LH, fs }) => ({
      fax: () => {
        let t0 = 0;
        return {
          draw() {
            const h = header("Faks");
            T("Notlar'daki metin faks olarak gönderilir (temsilî).", 12, top + h + fs * 1.2);
            const p = t0 ? Math.min(1, (performance.now() - t0) / 3500) : 0;
            T(!t0 ? "Göndermek için Enter'a bas" : p < 1 ? `Gönderiliyor %${Math.round(p * 100)}` : "Faks gitti ✓", 12, top + h + fs * 2.8, { b: true });
            if (p >= 1) state.faxed = true;
          },
          key(k) { if (k.key === "Enter" && !t0) { t0 = performance.now(); return true; } return false; },
          tap() { if (!t0) t0 = performance.now(); },
        };
      },
    }),
  },
  tour: {
    soc: { name: "AMD Elan, Intel 386 uyumlu, 24 MHz", t: "İçinde küçük bir PC vardı; telefon kısmı ise ayrı bir işlemciyle çalışıyordu: tek gövdede iki bilgisayar.", like: "İki beyinli cihaz." },
    ram: { name: "Bellek: 8 MB (toplam)", t: "İşletim sistemi, uygulamalar ve kullanıcı verisi paylaşıyordu; kullanıcıya 2 MB kadar kalıyordu.", like: "Paylaşılan masa." },
    storage: { name: "Flash bellek", t: "Notlar, e-postalar ve rehber.", like: "Çekmece." },
    battery: { name: "Pil paketi", t: "Telefon ve bilgisayar tarafı aynı pili paylaşıyordu.", like: "Ortak yakıt deposu." },
    radio: { name: "GSM radyo", t: "Dijital GSM: SMS ve 9,6 kbit/s veri.", like: "Kulak ve ağız." },
  },
  tourOrder: ["soc", "ram", "storage", "battery", "radio"],
  views: { genel: { pos: [14, 16, 20], target: [0, 2, 0] }, ekran: { pos: [0, 8, 9], target: [0, 4, -3] } },
  minDistance: 6,
  spotBase: [16, 4],
  homeHint: "<b>Esc</b> tuşuna bas (ya da alttaki Ana ekran düğmesi).",
  powerHint: "Kırmızı güç tuşu klavyenin sağ alt köşesinde. Ona ya da <b>Aç</b>'a bas.",
  bootHint: "Açılınca cihaz GSM ağını arar.",
  special: [["Esc", "Escape"], ["⌫", "Backspace"], ["↵", "Enter"]],
  lessons: [
    { title: "Cepten faks ve web", steps: [
      { t: "Klavyenin sağındaki <b>Web</b> tuşuna bas.", check: (S) => S.web, doIt: (os) => os.open("browser"), why: "1996'da cepten web, sade metin demekti. Ama e-posta, faks ve web'i tek cihazda toplamak, bugünkü akıllı telefonun iş tarafını önceden gösterdi." },
      { t: "<b>Esc</b> ile dön, <b>Faks</b>'ı aç ve Enter'a bas.", check: (S) => S.faxed, doIt: (os) => { os.open("fax"); os.app.key({ key: "Enter" }); } },
    ] },
  ],
  simNote: "Görsel simülasyon: Communicator'ın geniş ekranlı uygulama menüsü, telefon, SMS, e-posta, faks ve metin web yeniden çizildi. Nokia logosu ve özgün arayüz kullanılmadı.",
});
