// Tandy TRS-80 Model I (1977) with Level II BASIC, its video monitor and cassette recorder.
import { THREE, M, mat, box, cyl, group, label, dip, tag } from "../kit3d.js";
import { crtMonitor, wedgeCase, datasette, mainboard, chipRow, ledOn } from "../kits/retro3d.js";
import { msComputer } from "../kits/msbasic.js";
import { basicLessons } from "../kits/lessons8.js";

const S = 2;
const PAL = ["#000000", "#e4ecff"];

// Part lab: RAM size and Level I / Level II BASIC
const TRS_RAM = { "16k": 16384, "4k": 4096, "48k": 49152 };
const LEVEL1 = { SN: "WHAT?", OM: "SORRY" };

function createOS(ctx) {
  let stage = 0; // 0: MEMORY SIZE? 1: BASIC
  const level1 = () => ctx.swap("rom") === "l1";
  // free bytes after the BASIC work area (Level II with 16 KB reports 15572)
  const free = () => (TRS_RAM[ctx.swap("ram")] ?? 16384) - (level1() ? 512 : 812);
  const o = {
    cols: 64, rows: 16, palette: PAL, fg: 1, bg: 0, border: 0,
    cw: 6 * S, ch: 12 * S, pad: [16 * S, 16 * S], font: `${12 * S}px "VT323", monospace`, dy: 0,
    errors: "short", ready: "READY", prompt: ">", cursor: "underline", blink: 400, free,
    banner: (b) => {
      o.errFn = level1() ? (code) => LEVEL1[code] || "HOW?" : null;
      if (level1()) { stage = 1; b.ts.print("READY"); b.ts.newline(); b.ts.print(">"); b.state.started = true; return; }
      stage = 0; b.ts.print("MEMORY SIZE? ");
    },
    cmd: (b, name) => {
      if (name === "LOAD" || name === "SAVE") { b.ts.newline(); b.ts.print("(KASET CALARDA BANT YOK)"); b.ts.newline(); }
    },
  };
  const bc = msComputer(ctx, o);
  const origEnter = bc.enter.bind(bc);
  bc.enter = () => {
    if (stage === 0) {
      bc.buf = "";
      bc.ts.newline();
      bc.ts.print("RADIO SHACK LEVEL II BASIC"); bc.ts.newline();
      bc.ts.print("READY"); bc.ts.newline(); bc.ts.print(">");
      stage = 1;
      bc.state.started = true;
      return true;
    }
    return origEnter();
  };
  bc.cfg.glyph = (g, ch, x, y) => { g.save(); g.translate(x, y); g.scale(0.9, 1); g.fillText(ch, 0, -2); g.restore(); };
  return bc;
}

function build({ scr }) {
  const root = new THREE.Group();
  const parts = {};
  const ROWS = [
    ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", ":", "-", "BREAK"],
    ["UP", "Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P", "@", "LEFT", "RIGHT"],
    ["DOWN", "A", "S", "D", "F", "G", "H", "J", "K", "L", ";", "ENTER", "CLEAR"],
    ["SHIFT", "Z", "X", "C", "V", "B", "N", "M", ",", ".", "/", "SHIFT"],
    ["SPACE"],
  ].map((r) => r.map((k) => [k, k === "SPACE" ? 8 : k === "ENTER" ? 1.5 : 1]));
  const kb = wedgeCase({ w: 42, d: 20, hb: 7, hf: 3.6, color: 0x2a2a2c, rows: ROWS,
    keyOpts: { unit: 1.9, gap: 0.32, h: 0.9, m: mat(0x2f2f31, 0.5), bg: "#2f2f31", fg: "#e6e6e6", font: 22 }, keyZ: 1, keyX: -3 });
  kb.keys.traverse((o) => {
    const kk = o.userData.key;
    if (kk == null) return;
    o.userData.key = { ENTER: "Enter", BREAK: "Escape", SPACE: " ", LEFT: "Backspace" }[kk] ?? (kk.length === 1 ? kk : "x" + kk);
  });
  // silver top plate
  const plate = box(42.2, 0.2, 6, mat(0xb9bcbf, 0.35, 0.6), 0, 7.05, -7, 0.1);
  kb.obj.add(plate);
  const nm = label("TRS-80 MICRO COMPUTER SYSTEM", 16, 1.2, { fg: "#222", font: "700 34px Arial" });
  nm.rotation.x = -Math.PI / 2; nm.position.set(-6, 7.17, -7);
  kb.obj.add(nm);
  // the top case lifts away from the bottom tray
  const tray = box(42, 1, 20, mat(0x1d1d1f, 0.6), 0, 0.5, 0, 0.4);
  const lidPivot = group(kb.obj);
  kb.obj.position.set(0, -1, 10);
  lidPivot.position.set(0, 1, -10);
  const unit = group(tray, lidPivot);
  unit.position.set(0, 0, 20);
  root.add(unit);
  const sw = group(box(1.2, 1, 1, mat(0x111111, 0.5), 0, 0, 0, 0.2));
  sw.position.set(19, 3.4, -10.3);
  tag(sw, { action: "power" });
  unit.add(sw);
  const brd = mainboard(40, 18, [
    { name: "cpu", obj: dip(40, "Z80"), x: -8, z: -3 },
    { name: "rom", obj: chipRow(3, 24, "ROM", 2.2, true), x: 4, z: -4 },
    { name: "ram", obj: chipRow(8, 16, "4116", 1.3), x: -6, z: 4 },
    { name: "vram", obj: chipRow(7, 16, "2102", 1.3), x: 10, z: 4 },
    { name: "chargen", obj: dip(24, "MCM6670"), x: 14, z: -4 },
    { name: "kbd", obj: box(30, 0.3, 8, mat(0x0d3a25, 0.6), 0, 0.15, 0, 0.05), x: -2, z: 5.5 },
  ], parts);
  parts.kbd.position.y = 0.05;
  brd.position.set(0, 1, 0);
  unit.add(brd);
  const mon = crtMonitor(scr, { w: 38, h: 30, d: 32, color: 0x2b2b2d, bezel: 0x111111, sw: 28, sh: 21, label: "RADIO SHACK" });
  mon.obj.add(box(38.6, 5.4, 20.4, mat(0xb9bcbf, 0.35, 0.6), 0, 27.75, 2, 1)); // silver top
  mon.obj.position.set(0, 0, -24);
  tag(mon.power, { action: "power" });
  root.add(mon.obj);
  const tape = datasette(0x3c3c3e);
  tape.position.set(36, 0, 14);
  root.add(tape);
  const led = cyl(0.3, 0.2, mat(0x330000, 0.3), 12, 18, 4.4, 9.7);
  led.rotation.x = Math.PI / 2;
  unit.add(led);
  return {
    root, parts, screen: mon.screen, power: sw,
    lid: (p) => { lidPivot.rotation.x = -p * 1.35; },
    onPower: (on) => ledOn(led, on),
  };
}

export default {
  screen: { w: 416 * S, h: 224 * S, size: [28, 21], aspect: 4 / 3 },
  build,
  createOS,
  simNote: "Görsel simülasyon: MEMORY SIZE? sorusu, Level II BASIC açılışı, READY ve > istemi ile kısa hata kodları (?SN ERROR) aslına göre canlandırıldı. BASIC'i yazdığımız bir yorumlayıcı çalıştırır.",
  views: {
    genel: { pos: [44, 62, 104], target: [0, 12, 0] },
    ekran: { pos: [0, 20, 30], target: [0, 17, -10] },
    ic: { pos: [0, 44, 46], target: [0, 1, 20] },
  },
  spotBase: [-48, 36],
  special: [["BREAK", "Escape"], ['"', '"'], [":", ":"], [";", ";"], ["$", "$"], ["*", "*"]],
  tour: [
    { part: "cpu", name: "İşlemci: Zilog Z80", t: "1,77 MHz. Intel 8080 ile uyumlu, daha gelişmiş bir yonga.", like: "Aşçı.", out: "İşlemci yok: ekran karışık karakterlerle kalır.", effect: "dead" },
    { part: "rom", name: "Level II BASIC ROM (12 KB)", t: "Microsoft'un yazdığı BASIC. İlk modelde 4 KB'lık Level I vardı.", like: "Tarif kitabı.", out: "ROM yok: açılmaz.", effect: "dead",
      swap: [
        { id: "l2", name: "Level II (12 KB)", t: "Microsoft BASIC: MEMORY SIZE? sorar, hatalar ?SN ERROR gibi kısaltmadır." },
        { id: "l1", name: "Level I (4 KB)", t: "1977'deki ilk ROM. Doğrudan READY ile açılır; hata mesajları üç kelimedir: WHAT? (anlamadım), HOW? (yapamam), SORRY (bellek bitti)." },
      ] },
    { part: "ram", name: "Bellek", t: "4 KB ile başlar, 16 KB'a kadar çıkar. MEMORY SIZE? sorusu bu belleğin ne kadarını BASIC'in kullanacağını sorar.", like: "Çalışma masası.", out: "Bellek yok: açılmaz.", effect: "dead",
      swap: [
        { id: "16k", name: "16 KB", t: "PRINT MEM ya da PRINT FRE(0) yaklaşık 15500 bayt boş yer gösterir." },
        { id: "4k", name: "4 KB", t: "Başlangıç modeli. Kısa programlar sığar; uzun program yazınca bellek biter." },
        { id: "48k", name: "48 KB (genişleme kutusu)", t: "Expansion Interface ile 32 KB daha eklenirdi; disket sürücüsü de bu kutuya bağlanırdı." },
      ] },
    { part: "vram", name: "Ekran belleği (2102)", t: "Ekrandaki 64 × 16 karakter burada tutulur. Küçük harf için ayrı bir bit yoktu, o yüzden her şey büyük harf.", like: "Duvar tahtası.", out: "Ekran belleği yok: görüntü bozuk.", effect: "noScreen" },
    { part: "chargen", name: "Karakter üreteci", t: "Her harfin küçük nokta deseni bu ROM'da. Ekran devresi harfleri buradan çizer.", like: "Harf kalıpları.", out: "Karakter üreteci yok: ekranda harf yerine boşluk görünür.", effect: "noScreen" },
    { part: "kbd", name: "Klavye matrisi", t: "Tuşlar satır ve sütun tellerinin kesiştiği yerlerde. İşlemci hangi kesişimin bağlandığına bakarak tuşu bulur.", like: "Satranç tahtasında kare bulmak.", out: "Klavye yok: tuşlara basınca bir şey olmaz.", effect: "noKeys" },
  ],
  firstSteps: [
    { t: "Açma düğmesi klavyenin <b>arkasında, sağda</b>. Ona ya da <b>Aç</b>'a bas.", target: "power", check: (S) => S.on },
    { t: "<b>MEMORY SIZE?</b> soruyor. Hiçbir şey yazmadan <b>ENTER</b>'a bas: tüm belleği kullanır.", target: "screen", check: (S) => S.started,
      why: "Programcılar bazen belleğin bir kısmını makine diliyle yazdıkları programlar için ayırırdı." },
  ],
  lessons: basicLessons({ enter: "ENTER", stop: "BREAK (Esc)" }),
};
