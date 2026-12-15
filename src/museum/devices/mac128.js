// 1984: the compact Macintosh. Chime, the "insert a disk" icon, a 1-bit desktop with menus, windows and the mouse.
import { THREE, M, mat, box, cyl, group, label, dip, screenSurface, tag, keyRows, board, cable } from "../kit3d.js";
import { ledOn } from "../kits/retro3d.js";
import { pcDevice } from "../kits/pcdevice.js";
import { tone } from "../kits/sound.js";
import { fillSpec } from "../kits/themes.js";

const BEIGE = 0xd9d2bd;

function build(scr) {
  const root = new THREE.Group();
  const parts = {};
  const shell = mat(BEIGE, 0.6);
  const W = 24.6, H = 34, D = 27.7;
  // front bezel (stays) and the rear case (slides off = "lid")
  const front = group(box(W, H, 3, shell, 0, H / 2, D / 2 - 1.5, 1));
  front.add(box(W - 3, 15.5, 0.8, mat(0xcfc8b2, 0.6), 0, 24, D / 2 + 0.1, 0.8));
  const screen = screenSurface(17.4, 11.6, scr, { kind: "crt" });
  screen.mesh.position.set(0, 24, D / 2 + 0.6);
  front.add(screen.mesh);
  const slot = box(9, 0.6, 0.4, M.slot, 4.5, 11, D / 2 + 0.05, 0.1);
  tag(slot, { act: "disk" });
  front.add(slot);
  for (let i = 0; i < 8; i++) front.add(box(W - 6, 0.25, 0.2, mat(0xc4bca6, 0.7), 0, 3 + i * 0.6, D / 2 + 0.02, 0.05));
  root.add(front);
  // the rear case is a shell (top, two sides, back): a solid block would swallow the CRT and the boards inside it
  const RT = 0.4, RD = D - 3, rz = -1.5;
  const rear = group(box(W, RT, RD, shell, 0, H - RT / 2, rz, 0.15),
    box(RT, H - RT, RD, shell, -W / 2 + RT / 2, (H - RT) / 2, rz, 0.15), box(RT, H - RT, RD, shell, W / 2 - RT / 2, (H - RT) / 2, rz, 0.15),
    box(W - 2 * RT, H - RT, RT, shell, 0, (H - RT) / 2, rz - RD / 2 + RT / 2, 0.15));
  for (let i = 0; i < 10; i++) rear.add(box(W * 0.7, 0.2, 0.6, M.black, 0, H + 0.05, -10 + i * 2, 0.05));
  tag(rear, { action: "lid" });
  const pw = box(0.6, 2, 1.2, M.black, -W / 2 + 0.2, 5, -D / 2 + 4, 0.2);
  tag(pw, { action: "power" });
  rear.add(pw);
  root.add(rear);
  // inside: CRT, analog board, logic board, floppy
  const crt = group(box(18, 13, 6, mat(0x333333, 0.3), 0, 0, 0, 1), (() => { const n = cyl(1.8, 10, mat(0x445566, 0.2, 0.3), 16, 0, 0, -8); n.rotation.x = Math.PI / 2; return n; })());
  crt.position.set(0, 24, D / 2 - 6);
  tag(crt, { part: "crt" }); parts.crt = crt;
  root.add(crt);
  const analog = group(box(0.3, 18, 20, M.pcb, 0, 9, 0, 0.05), cyl(1.6, 3, mat(0x8a6a3a, 0.5), 16, 1.6, 13, -3), box(1.5, 3, 3, mat(0x222222, 0.5), 1, 6, 4, 0.2));
  analog.position.set(-W / 2 + 1.5, 1, -2);
  tag(analog, { part: "psu" }); parts.psu = analog;
  root.add(analog);
  const lb = board(19, 22, { m: M.pcb });
  lb.position.set(1.5, 0.5, -1);
  const put = (name, obj, x, z, ry = 0) => { obj.position.set(x, 0.16, z); obj.rotation.y = ry; tag(obj, { part: name }); parts[name] = obj; lb.add(obj); };
  put("cpu", group(dip(64, "MC68000")), -2, -6);
  const ram = group();
  for (let i = 0; i < 16; i++) { const c = dip(16, "4164"); c.rotation.y = Math.PI / 2; c.position.set(-7 + (i % 8) * 1.6, 0, Math.floor(i / 8) * 2.6); ram.add(c); }
  put("ram", ram, 1.5, 4);
  put("rom", group((() => { const c = dip(28, "ROM H"); c.position.z = -1; return c; })(), (() => { const c = dip(28, "ROM L"); c.position.z = 1; return c; })()), 6, -6);
  put("iwm", group(dip(28, "IWM")), -6, 10); // in front of the memory rows
  root.add(lb);
  const fd = group(box(10, 3, 14, mat(0x777777, 0.4, 0.6), 0, 1.5, 0, 0.2));
  fd.position.set(4.5, 9.5, 3.8); // just behind the front bezel
  tag(fd, { part: "floppy" }); parts.floppy = fd;
  root.add(fd);
  // keyboard and mouse
  const rows = [
    ["`", ..."1234567890".split(""), "-", "=", "Backspace"],
    ["Tab", ..."QWERTYUIOP".split(""), "[", "]"],
    ["Caps", ..."ASDFGHJKL".split(""), ";", "Return"],
    ["Shift", ..."ZXCVBNM".split(""), ",", ".", "/", "Shift"],
    ["Option", "⌘", "Space", "Enter", "Option"],
  ].map((r) => r.map((k) => [k, { Backspace: 2, Tab: 1.5, Caps: 1.75, Return: 2.25, Shift: 2.25, Space: 7, Option: 1.5, "⌘": 1.5 }[k] || 1]));
  const keys = keyRows(rows, { unit: 2.2, gap: 0.3, h: 0.9, m: mat(0xe6dfca, 0.6), bg: "#e6dfca", fg: "#555", font: 18 });
  keys.traverse((o) => { const k = o.userData.key; if (k == null) return; o.userData.key = { Backspace: "Backspace", Return: "Enter", Enter: "Enter", Space: " ", Tab: "Tab" }[k] ?? (k.length === 1 ? k.toLowerCase() : "x" + k); });
  const kb = group(box(33, 2.6, 14, shell, 0, 1.3, 0, 0.6));
  keys.position.set(0, 2.5, -4.4); keys.rotation.x = 0.06;
  kb.add(keys);
  kb.position.set(-2, 0, 28);
  tag(kb, { part: "kbd" }); parts.kbd = kb;
  root.add(kb);
  const mouse = group(box(6, 3, 10, shell, 0, 1.5, 0, 1.2), box(5, 0.3, 3.4, mat(0xcfc8b2, 0.5), 0, 3, -3, 0.3));
  mouse.position.set(22, 0, 28);
  root.add(mouse);
  // the System disk on the desk: click it to insert
  const disk = group(box(9, 0.3, 9.4, mat(0x2a2a2a, 0.5), 0, 0.15, 0, 0.2), box(5, 0.05, 3, M.steel, 0, 0.33, -3, 0.05), (() => { const l = label("Sistem", 5, 1.4, { bg: "#fff", fg: "#222" }); l.rotation.x = -Math.PI / 2; l.position.set(0, 0.33, 2); return l; })());
  disk.position.set(22, 0, 10);
  tag(disk, { act: "disk" });
  root.add(disk);
  let diskIn = false;
  // cables (Kaan, 2026-12-11): the keyboard's cord into the Mac's front jack, the mouse into its back, between the Mac and the disk
  root.add(cable({ obj: kb, side: "back", fy: 0.5 }, { obj: front, side: "front", fx: 0.3, fy: 0.06 }, { r: 0.2 }));
  root.add(cable({ obj: mouse, side: "back", fy: 0.4, lead: 0.4 }, { obj: rear, side: "back", fx: 0.75, fy: 0.12 }, { r: 0.2, via: [[15, 18], [15, -17]] }));
  return {
    // the CRT sits over the board and the drive over the memory: those come out first
    outFirst: { floppy: ["crt"], ram: ["floppy", "crt"], iwm: ["crt", "floppy"], cpu: ["crt", "floppy"], rom: ["crt", "floppy"] },
    root, parts, screen, power: pw,
    lid: (p) => { rear.position.set(0, p * 2, -p * 34); },
    onPower: () => {},
    tick: () => { if (spec.os._diskIn !== diskIn) { diskIn = spec.os._diskIn; disk.visible = !diskIn; } },
  };
}

function happyIcon(g, x, y, ok) {
  g.fillStyle = "#fff"; g.fillRect(x, y, 32, 40);
  g.strokeStyle = "#000"; g.lineWidth = 1.5; g.strokeRect(x + 0.5, y + 0.5, 31, 39);
  g.strokeRect(x + 5.5, y + 5.5, 21, 16);
  g.fillStyle = "#000"; g.fillRect(x + 5, y + 30, 10, 2);
  g.beginPath();
  if (ok) { g.moveTo(x + 10, y + 13); g.lineTo(x + 14, y + 17); g.lineTo(x + 22, y + 9); }
  g.stroke();
}

const spec = {
  build,
  screen: { lw: 512, lh: 342, scale: 2, size: [17.4, 11.6] },
  os: {
    theme: "mac1",
    shell: null,
    pre: {
      start(api) { spec.os._diskIn = false; tone(523, 0.6, { type: "sine", vol: 0.08 }); api.state.diskWait = true; },
      draw(g, W, H, t, api) {
        fillSpec(g, "pattern50", 0, 0, W, H);
        const cx = W / 2 - 16, cy = H / 2 - 20;
        if (!spec.os._diskIn) {
          // floppy icon with a blinking question mark
          g.fillStyle = "#fff"; g.fillRect(cx, cy, 32, 34);
          g.strokeStyle = "#000"; g.lineWidth = 1.5; g.strokeRect(cx + 0.5, cy + 0.5, 31, 33);
          g.fillStyle = "#000"; g.fillRect(cx + 8, cy, 16, 9);
          if (Math.floor(t / 600) % 2 === 0) { g.font = "bold 16px Geneva, Arial"; g.fillText("?", cx + 12, cy + 28); }
          return;
        }
        const dt = performance.now() - spec.os._diskAt;
        if (dt < 1400) { happyIcon(g, cx, cy, true); return; }
        g.fillStyle = "#fff"; g.fillRect(W / 2 - 120, H / 2 - 22, 240, 44);
        g.strokeStyle = "#000"; g.lineWidth = 2; g.strokeRect(W / 2 - 119, H / 2 - 21, 238, 42);
        g.fillStyle = "#000"; g.font = "13px Geneva, Arial"; g.textAlign = "center"; g.textBaseline = "middle";
        g.fillText("Macintosh'a hoş geldiniz.", W / 2, H / 2 + 1); g.textAlign = "left";
        if (dt > 3000) api.next();
      },
      action(a, api) {
        if (a !== "disk" || spec.os._diskIn) return;
        if (spec._ctx?.missing("floppy")) { spec._ctx.toast("Disket sürücüsü yerinde değil."); return; }
        spec.os._diskIn = true; spec.os._diskAt = performance.now(); api.state.diskIn = true;
        tone(300, 0.05, { type: "square", vol: 0.05 });
      },
      pointer() {},
    },
    splashMs: 10,
    apps: ["notes", "paint", "calc", "puzzle", "files", "about"],
    icons: ["files"],
    iconArt: { files: "disk" },
    names: { notes: "Yazı", paint: "Çizim", calc: "Hesap Makinesi", puzzle: "Bulmaca", files: "Sistem Diski", about: "Finder hakkında" },
    about: ["Macintosh 128K", "Sistem 1.0, Finder 1.0", "", "Bellek: 128 KB", "Ekran: 512 × 342, siyah-beyaz", "", "(Müze canlandırması)"],
    finder: "Finder",
    shutdownLabel: "Kapat",
    bye: (g, W, H) => { g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.fillStyle = "#000"; g.font = "13px Geneva, Arial"; g.textAlign = "center"; g.fillText("Macintosh'unuzu güvenle kapatabilirsiniz.", W / 2, H / 2); g.textAlign = "left"; },
  },
  tourOrder: ["cpu", "ram", "rom", "iwm", "floppy", "crt", "psu", "kbd"],
  swaps: {
    "ram": [
      {
        "id": "128",
        "name": "128 KB",
        "t": "Fabrika belleği: Mac'in arayüzü için azdı, disket sık sık değiştirilirdi."
      },
      {
        "id": "512",
        "name": "512 KB ('Fat Mac' yükseltmesi)",
        "t": "Apple anakartı değiştirerek 512 KB'a yükseltiyordu; aynı yıl 512K modeli de satışa çıktı. Programlar ve belgeler artık belleğe sığar.",
        "about": [
          "Bellek: 128 KB",
          "Bellek: 512 KB"
        ]
      }
    ]
  },
  tour: {
    cpu: { name: "İşlemci: Motorola 68000", t: "8 MHz, 32 bit iç yapı. Grafik arayüzü akıcı çizebilecek kadar güçlü, ama pahalıydı.", like: "Ressam-aşçı.", out: "İşlemci yok: açılış sesi gelir ama ekran boş kalır.", effect: "dead" },
    ram: { name: "Bellek: 16 × 4164 = 128 KB", t: "Ekran görüntüsü bile bu belleğin 22 KB'ını kaplıyordu. Kısa sürede 512 KB'lık 'Fat Mac' geldi.", like: "Küçük çalışma masası.", out: "Bellek yok: 'üzgün Mac' hata ekranı (burada: boş ekran).", effect: "dead" },
    rom: { name: "ROM: 64 KB Toolbox", t: "Pencereleri, menüleri, fontları çizen kodların çoğu ROM'daydı: programlar bunları ortak kullanırdı.", like: "Ortak araç kutusu.", out: "ROM yok: hiçbir şey çalışmaz.", effect: "dead" },
    iwm: { name: "IWM disket denetleyici", t: "Steve Wozniak'ın 'tek yongalı' disket denetleyicisi (Integrated Woz Machine).", like: "Kilerin kapısı." },
    floppy: { name: "3,5 inç disket sürücü (400 KB)", t: "Sert plastik kabuklu 3,5 inç disketi yaygınlaştıran bilgisayarlardan biri. Sabit disk yoktu: sistem disketten açılırdı.", like: "Posta kutusu.", out: "Sürücü yok: soru işaretli disket simgesi hiç gitmez." },
    crt: { name: "9 inç siyah-beyaz tüp", t: "512×342 kare piksel: ekranda gördüğün, kâğıda basılanla aynı oranda (WYSIWYG).", like: "Pencere.", out: "Tüp yok: görüntü olmaz.", effect: "noScreen" },
    psu: { name: "Analog kart ve güç kaynağı", t: "Hem elektriği hem de tüpün yüksek gerilimini üretir. Fan yoktu: Jobs gürültüyü sevmezdi, ama bu yüzden ısınırdı.", like: "Trafo.", out: "Analog kart yok: hiçbir şey çalışmaz.", effect: "dead" },
    kbd: { name: "Klavye", t: "Ok tuşu yoktu: kullanıcıların fareyi kullanması isteniyordu.", like: "Kulak.", out: "Klavye yok: yazamazsın.", effect: "noKeys" },
  },
  powerHint: "Açma düğmesi <b>arkada, sol tarafta</b>. Ona ya da <b>Aç</b>'a bas.",
  bootHint: "Bip sesinden sonra ekranda <b>soru işaretli disket</b> görünür: sistem diski bekleniyor. Masadaki <b>Sistem</b> disketine tıkla (ya da sürücü yuvasına).",
  views: { genel: { pos: [38, 46, 74], target: [4, 16, 6] }, ekran: { pos: [0, 24, 34], target: [0, 24, 0] }, ic: { pos: [36, 40, 10], target: [0, 14, -4] } },
  spotBase: [30, -14],
  lessons: [],
  simNote: "Görsel simülasyon: açılış sesi, disket bekleyen soru işareti, hoş geldiniz kutusu, menü çubuğu ve 1 bit masaüstü 1984 Macintosh'una göre yeniden çizildi; Apple logosu ve özgün simgeler kullanılmadı. Mac 128K'da komut satırı yoktu: her şey fareyle yapılırdı.",
};
spec.firstSteps = [
  { t: spec.powerHint, target: "power", check: (S) => S.on },
  { t: spec.bootHint, target: "obj:disk", check: (S) => S.diskIn, doIt: (os) => os.action("disk") },
  { t: "Masaüstü geldi. Sol üstteki <b>≡</b> menüsünden ya da sağdaki disk simgesinden başla.", target: "screen", check: (S) => S.desktop },
];
export default pcDevice(spec);
