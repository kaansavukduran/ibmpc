// 1985: Atari 520ST. TOS in ROM boots straight to the GEM desktop; built-in MIDI ports for music.
import { THREE, M, mat, box, cyl, group, label, dip, tag, board, cable, liftMoveDrop } from "../kit3d.js";
import { crtMonitor, wedgeCase, floppy525 } from "../kits/retro3d.js";
import { pcDevice } from "../kits/pcdevice.js";

const GRAY = 0xcfcac2;

function build(scr) {
  const root = new THREE.Group();
  const parts = {};
  const rows = [
    ["Esc", "F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9", "F10"],
    ["Esc", ..."1234567890".split(""), "-", "Backspace"],
    ["Tab", ..."QWERTYUIOP".split(""), "Return"],
    ["Ctrl", ..."ASDFGHJKL".split(""), ";", "'"],
    ["Shift", ..."ZXCVBNM".split(""), ",", ".", "/", "Shift"],
    ["Alt", "Space", "Caps"],
  ].map((r) => r.map((k) => [k, { Backspace: 2, Tab: 1.5, Return: 2, Ctrl: 1.6, Shift: 2.2, Space: 9, Alt: 1.6, Caps: 1.6 }[k] || 1]));
  // hollow with a floor; the top plate is open over the board, where the separate cover sits
  const kb = wedgeCase({ w: 47, d: 24, hb: 6.5, hf: 4, color: GRAY, rows, hollow: true, floor: true, open: [-12, -6.6], keyOpts: { unit: 2.15, gap: 0.3, h: 0.9, m: mat(0x8f8b85, 0.6), bg: "#8f8b85", fg: "#f2f2f2", font: 16 }, keyZ: 1 });
  kb.keys.traverse((o) => { const k = o.userData.key; if (k == null) return; o.userData.key = { Esc: "Escape", Backspace: "Backspace", Return: "Enter", Space: " ", Tab: "Tab" }[k] ?? (/^F\d+$/.test(k) ? k : k.length === 1 ? k.toLowerCase() : "x" + k); });
  const body = group(kb.obj);
  // inner board under a removable top shell section (rear)
  // (the opening and the board stop behind the keys: the cover used to lie on the back key row)
  const b = board(40, 5, { m: M.pcb });
  b.position.set(0, 0.6, -9.25);
  const put = (name, obj, x, z) => { obj.position.set(x, 0.16, z); tag(obj, { part: name }); parts[name] = obj; b.add(obj); };
  put("cpu", group(dip(64, "MC68000")), -10, 0);
  put("tos", group(...[0, 1, 2].map((i) => { const c = dip(28, "TOS"); c.position.x = i * 3; return c; })), 4, -1.3);
  put("ram", group(...Array.from({ length: 8 }, (_, i) => { const c = dip(16, "41256"); c.rotation.y = Math.PI / 2; c.position.x = i * 1.4; return c; })), 4, 1.2);
  put("glue", group(dip(40, "SHIFTER")), -2, 0);
  body.add(b);
  const midi = group(cyl(0.9, 0.6, M.steel, 16, -2, 3, 0), cyl(0.9, 0.6, M.steel, 16, 2, 3, 0));
  midi.children.forEach((c) => (c.rotation.x = Math.PI / 2));
  midi.position.set(-14, 0, -12.3);
  tag(midi, { part: "midi" }); parts.midi = midi;
  body.add(midi);
  const ml = label("MIDI GİRİŞ / ÇIKIŞ", 8, 1, { fg: "#333" }); ml.position.set(-14, 1.2, -12.25); ml.rotation.y = Math.PI; body.add(ml);
  // the cover fills the opening and follows the case's slope
  const LZ = -9.3, lidY = 4 + 2.5 * (0.5 - LZ / 24);
  const lid = box(46.2, 0.6, 5.4, mat(GRAY, 0.6), 0, lidY, LZ, 0.2);
  lid.rotation.x = kb.slope;
  tag(lid, { action: "lid" });
  body.add(lid);
  const pw = box(1.4, 1, 0.8, M.black, 20, 3, -12.4, 0.2);
  tag(pw, { action: "power" });
  body.add(pw);
  const led = cyl(0.3, 0.3, mat(0x330000, 0.3), 12, 18, 4.6, 12.1); led.rotation.x = Math.PI / 2; body.add(led);
  body.position.set(0, 0, 20);
  root.add(body);
  const mon = crtMonitor(scr, { w: 36, h: 30, d: 34, color: 0xd5d2cc, sw: 27, sh: 18 });
  mon.obj.position.set(0, 0, -16);
  root.add(mon.obj);
  tag(mon.power, { action: "power" });
  const fd = floppy525(GRAY, { w: 14, h: 6, d: 20 });
  fd.obj.position.set(36, 0, 6);
  tag(fd.obj, { part: "floppy" }); parts.floppy = fd.obj;
  root.add(fd.obj);
  // cables (Kaan, 2026-12-11): the monitor and the floppy drive into the ST's back panel
  root.add(cable({ obj: mon.obj, side: "right", fx: 0.85, fy: 0.12 }, { obj: body, side: "back", fx: 0.62, fy: 0.3 }, { r: 0.3, via: [[22, 4]] })); // round the monitor's front corner
  root.add(cable({ obj: fd.obj, side: "left", fx: 0.3, fy: 0.3 }, { obj: body, side: "back", fx: 0.85, fy: 0.3 }, { r: 0.25 }));
  return {
    root, parts, screen: mon.screen, power: pw,
    // the cover is lifted off and laid on the desk to the left
    lid: (p) => { const a = Math.min(1, p * 2), q = Math.max(0, p * 2 - 1); const [, lm, ld] = liftMoveDrop(q); lid.position.set(-lm * 52, lidY + a * 4 - ld * (lidY + 4 - 0.3), LZ); lid.rotation.x = kb.slope * (1 - lm); },
    onPower: (on) => { led.material = on ? mat(0xff3322, 0.3, 0, { emissive: 0xff3322, emissiveIntensity: 1.5 }) : mat(0x330000, 0.3); },
  };
}

const spec = {
  build,
  screen: { lw: 640, lh: 400, scale: 2, size: [27, 18], aspect: 3 / 2 },
  os: {
    theme: "gem",
    shell: null,
    pre: {
      draw(g, W, H, t, api) {
        g.fillStyle = "#fff"; g.fillRect(0, 0, W, H);
        // a little bee as the "busy" pointer
        const x = W / 2, y = H / 2;
        g.fillStyle = "#000"; g.beginPath(); g.ellipse(x, y, 10, 7, 0, 0, 7); g.fill();
        g.fillStyle = "#fff"; g.fillRect(x - 3, y - 7, 2, 14); g.fillRect(x + 3, y - 7, 2, 14);
        g.strokeStyle = "#000"; g.beginPath(); g.ellipse(x - 3, y - 10, 5, 3, -0.5, 0, 7); g.ellipse(x + 4, y - 10, 5, 3, 0.5, 0, 7); g.stroke();
        if (t > 1800) api.next();
      },
    },
    splashMs: 10,
    apps: ["notes", "paint", "calc", "piano", "files", "about"],
    icons: ["files", "piano", "trash"].filter((x) => x !== "trash"),
    iconArt: { files: "disk" },
    names: { notes: "Not Defteri", paint: "Çizim", calc: "Hesap Makinesi", piano: "MIDI Müzik", files: "Disket A", about: "Masaüstü hakkında" },
    about: ["Atari 520ST", "TOS 1.0 (ROM), GEM masaüstü", "", "Bellek: 512 KB", "Yerleşik MIDI girişi ve çıkışı", "", "(Müze canlandırması)"],
    shutdownLabel: "Kapat",
  },
  tourOrder: ["cpu", "tos", "ram", "glue", "midi", "floppy", "kbd"],
  swaps: {
    "ram": [
      {
        "id": "512",
        "name": "512 KB",
        "t": "520ST'nin fabrika belleği."
      },
      {
        "id": "1m",
        "name": "1 MB",
        "t": "Bellek yükseltmesi ya da 1040ST: aynı makine, iki kat bellek. Müzik ve resim programları rahatlar.",
        "about": [
          "Bellek: 512 KB",
          "Bellek: 1 MB"
        ]
      },
      {
        "id": "4m",
        "name": "4 MB",
        "t": "Mega ST'lerde ulaşılan en yüksek bellek: masaüstü yayıncılık için.",
        "about": [
          "Bellek: 512 KB",
          "Bellek: 4 MB"
        ]
      }
    ]
  },
  tour: {
    cpu: { name: "İşlemci: Motorola 68000", t: "8 MHz: Mac ile aynı işlemci, ama çok daha ucuza. Slogan: 'Fiyatsız güç' (Power without the price).", like: "Aşçı.", out: "İşlemci yok.", effect: "dead" },
    tos: { name: "TOS ROM'ları", t: "İşletim sistemi (TOS) ve GEM masaüstü ROM'da: disket beklemeden birkaç saniyede açılır.", like: "Ezber tarif.", out: "ROM yok: açılmaz.", effect: "dead" },
    ram: { name: "Bellek: 512 KB", t: "Adındaki 520 buradan gelir: yaklaşık 512 KB.", like: "Çalışma masası.", out: "Bellek yok.", effect: "dead" },
    glue: { name: "Shifter ve GLUE yongaları", t: "Görüntüyü üretip parçaları birbirine bağlayan özel yongalar.", like: "Ressam ve trafik polisi.", out: "Görüntü gelmez.", effect: "noScreen" },
    midi: { name: "MIDI portları", t: "Yerleşik MIDI sayesinde ST, müzik stüdyolarının standart bilgisayarı oldu: sentezleyicileri doğrudan yönetirdi.", like: "Orkestra şefinin batonu." },
    floppy: { name: "Harici disket sürücü", t: "3,5 inç, 360/720 KB.", like: "Posta kutusu." },
    kbd: { name: "Klavye (kasanın kendisi)", t: "Bilgisayar klavyenin içinde: tek parça.", like: "Kulak.", out: "Yazamazsın.", effect: "noKeys" },
  },
  views: { genel: { pos: [48, 60, 100], target: [6, 12, 4] }, ekran: { pos: [0, 22, 30], target: [0, 18, -14] }, ic: { pos: [0, 48, 40], target: [0, 2, 12] } },
  spotBase: [50, 26],
  lessons: [
    { title: "Müzik bilgisayarı: MIDI", steps: [
      { t: "<b>MIDI Müzik</b>'i aç.", check: (S) => S.opened.includes("piano"), doIt: (os) => os.open("piano") },
      { t: "A S D F G H J K tuşlarıyla bir melodi çal (en az 5 nota).", check: (S) => (S.played || 0) >= 5, doIt: (os) => os.playNotes(6), why: "Gerçek bir ST'de bu notalar MIDI kablosundan bir sentezleyiciye giderdi. 1980'lerin pop müziğinin bir kısmı ST'lerde düzenlendi." },
    ] },
  ],
  simNote: "Görsel simülasyon: ROM'dan hızlı açılış, GEM masaüstü ve menüleri yeniden çizildi; özgün simgeler kullanılmadı. Müzik uygulaması, MIDI'nin yaptığını tarayıcı sesiyle canlandırır.",
};
spec.firstSteps = [
  { t: "Açma düğmesi <b>arkada, sağda</b>. Ona ya da <b>Aç</b>'a bas.", target: "power", check: (S) => S.on },
  { t: "Disket beklemeden masaüstü gelir: işletim sistemi ROM'da.", target: "screen", check: (S) => S.desktop },
];
export default pcDevice(spec);
