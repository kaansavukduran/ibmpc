// Tandy TRS-80 Model I (1977) with Level II BASIC, its video monitor and cassette recorder.
import { THREE, M, mat, box, cyl, group, label, dip, tag, cable } from "../kit3d.js";
import { z80Machine } from "../kits/zxcode.js";
import { emuCpuPanel } from "../kits/emupanel.js";
import { BasicError } from "../kits/basic.js";
import { crtMonitor, wedgeCase, datasette, mainboard, chipRow, ledOn } from "../kits/retro3d.js";
import { msComputer } from "../kits/msbasic.js";
import { basicLessons } from "../kits/lessons8.js";
import { asmLesson } from "../kits/asmlesson.js";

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
    cmd: (b, name, args) => {
      if (name === "LOAD" || name === "SAVE") { b.ts.newline(); b.ts.print("(KASET CALARDA BANT YOK)"); b.ts.newline(); }
      if (name === "POKE") zx.poke(Math.floor(Number(args[0]) || 0) & 0xffff, Math.floor(Number(args[1]) || 0));
    },
  };
  const bc = msComputer(ctx, o);
  // plan F4.4: machine code on a real Z80 core. Video memory $3C00-$3FFF is 64 x 16 characters, row after row;
  // RAM starts at $4000. USR's address is POKEd into 16526/16527 (Level II); the routine gets the argument in HL
  // and returns HL by jumping to $0A9A. CALL $0033 prints the character in A.
  const ramTop = () => 0x4000 + (TRS_RAM[ctx.swap("ram")] ?? 16384) - 1;
  const zx = z80Machine({
    ramStart: 0x3c00, ramTop,
    onWrite: (a, v) => {
      if (a < 0x3c00 || a > 0x3fff) return;
      const off = a - 0x3c00, r = off >> 6, c = off & 63;
      let code = v & 0x7f; if (code < 32) code += 64;
      if (r < bc.ts.rows) bc.ts.cells[r][c] = { ch: String.fromCharCode(code), fg: bc.ts.fg, bg: bc.ts.bg };
    },
    setup: (c, arg) => { c.HL = arg & 0xffff; },
    result: (c) => ((c.HL << 16) >> 16),
    traps: {
      0x0033: (c) => { if (c.A === 13) bc.ts.newline(); else if (c.A >= 32 && c.A < 128) bc.io.print(String.fromCharCode(c.A)); },
      0x0a7f: () => {}, // CVINT: the argument is already in HL
      0x0a9a: () => "end", // back to BASIC with HL
    },
  });
  bc.zx = zx;
  bc.cpuKind = "z80t";
  // assembly box of the CPU window (plan F5.4): Run calls the routine like USR, then BASIC's prompt comes back
  bc.asm = {
    kind: "z80", org: 0x7000,
    load: (a, v) => { zx.poke(a, v); return a >= 0x3c00 && zx.peek(a) === (v & 0xff); },
    run: (a) => { bc.state.usr++; zx.usr(a); bc.prompt?.(); },
    setPC: (a) => { zx.st.start = a; zx.st.stepping = false; zx.cpu.PC = a; },
  };
  bc.emuHost = () => zx.host;
  bc.state.usr = 0;
  bc.io.peek = (a) => zx.peek(a);
  bc.io.usr = (arg) => {
    if (level1()) throw new BasicError("SN"); // Level I had no USR
    bc.state.usr++;
    return zx.usr(zx.peek(16526) | (zx.peek(16527) << 8), arg);
  };
  const baseBoot = bc.boot.bind(bc);
  bc.boot = () => { zx.reset(); zx.st.start = 0x7000; return baseBoot(); };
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
  const kb = wedgeCase({ w: 42, d: 20, hb: 6, hf: 2.6, hollow: true, color: 0x2a2a2c, rows: ROWS, // a shell on the 1 cm tray: 7 / 3.6 cm overall
    keyOpts: { unit: 1.9, gap: 0.32, h: 0.9, m: mat(0x2f2f31, 0.5), bg: "#2f2f31", fg: "#e6e6e6", font: 22 }, keyZ: 1, keyX: -3 });
  kb.keys.traverse((o) => {
    const kk = o.userData.key;
    if (kk == null) return;
    o.userData.key = { ENTER: "Enter", BREAK: "Escape", SPACE: " ", LEFT: "Backspace" }[kk] ?? (kk.length === 1 ? kk : "x" + kk);
  });
  // silver top plate
  const plate = box(42.2, 0.2, 6, mat(0xb9bcbf, 0.35, 0.6), 0, 6.05, -7, 0.1);
  kb.obj.add(plate);
  const nm = label("TRS-80 MICRO COMPUTER SYSTEM", 16, 1.2, { fg: "#222", font: "700 34px Arial" });
  nm.rotation.x = -Math.PI / 2; nm.position.set(-6, 6.17, -7);
  kb.obj.add(nm);
  // the top case lifts away from the bottom tray
  const tray = box(42, 1, 20, mat(0x1d1d1f, 0.6), 0, 0.5, 0, 0.4);
  const lidPivot = group(kb.obj);
  kb.obj.position.set(0, 0, 10); // the shell stands on the tray (Kaan, 2026-12-11: nothing passes into anything)
  lidPivot.position.set(0, 1, -10);
  const unit = group(tray, lidPivot);
  unit.position.set(0, 0, 20);
  root.add(unit);
  const sw = group(box(1.2, 1, 1, mat(0x111111, 0.5), 0, 0, 0, 0.2));
  sw.position.set(19, 0.5, -10.5); // on the tray's back, under the shell's swing
  tag(sw, { action: "power" });
  unit.add(sw);
  const brd = mainboard(40, 18, [
    { name: "cpu", obj: dip(40, "Z80"), x: -8, z: -3 },
    { name: "rom", obj: chipRow(3, 24, "ROM", 2.2, true), x: 4, z: -4 },
    { name: "ram", obj: chipRow(8, 16, "4116", 1.3), x: -6, z: 4 },
    { name: "vram", obj: chipRow(7, 16, "2102", 1.3), x: 10, z: 4 },
    { name: "chargen", obj: dip(24, "MCM6670"), x: 14, z: -4 },
    // the key matrix board, in front of the memory rows (it used to lie under them)
    { name: "kbd", obj: box(30, 0.3, 4, mat(0x0d3a25, 0.6), 0, 0.15, 0, 0.05), x: -2, z: 7.3 },
  ], parts);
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
  const led = cyl(0.3, 0.2, mat(0x330000, 0.3), 12, 18, 1.3, 10.1); // in the shell's front face; it lifts with the shell
  led.rotation.x = Math.PI / 2;
  kb.obj.add(led);
  // cables (Kaan, 2026-12-11; the ports sit on the bottom tray, so the top shell lifts off without touching them): the monitor and the cassette recorder into the keyboard unit's back
  { const mb = new THREE.Box3().setFromObject(mon.obj);
    root.add(cable({ obj: mon.obj, side: "right", fx: 0.85, fy: 0.1 }, { obj: tray, side: "back", fx: 0.4, fy: 0.5 }, { r: 0.28, via: [[mb.max.x + 3, mb.max.z + 3]] })); }
  root.add(cable({ obj: tape, side: "left", fx: 0.4, fy: 0.3 }, { obj: tray, side: "back", fx: 0.8, fy: 0.5 }, { r: 0.2, via: [[24, 7]] })); // round the tray's back corner, not under it
  return {
    root, parts, screen: mon.screen, power: sw,
    lid: (p) => { lidPivot.rotation.x = -p * 1.5; }, // nearly upright: further, its back edge would swing down onto the plugs
    onPower: (on) => ledOn(led, on),
  };
}

const dev = {
  screen: { w: 416 * S, h: 224 * S, size: [28, 21], aspect: 4 / 3 },
  build,
  createOS,
  panel: emuCpuPanel,
  simNote: "Görsel simülasyon: MEMORY SIZE? sorusu, Level II BASIC açılışı, READY ve > istemi ile kısa hata kodları (?SN ERROR) aslına göre canlandırıldı. BASIC'i yazdığımız bir yorumlayıcı çalıştırır. POKE ile yazılıp <b>USR</b> ile çalıştırılan makine kodu ise gerçek emülasyondur: müzenin kendi Z80 çekirdeği baytları komut komut yürütür; CALL $0033 gibi ROM giriş noktaları aynı işi yapan küçük tuzaklardır. Ekran belleğine ($3C00) POKE edilen bayt ekranda karakter olur.",
  simNoteEn: "Visual simulation: the MEMORY SIZE? question, the Level II BASIC start-up, READY and the > prompt with the short error codes (?SN ERROR) are recreated to match the original. BASIC runs on an interpreter we wrote. Machine code you POKE and start with <b>USR</b> is real emulation: the museum's own Z80 core runs the bytes instruction by instruction; ROM entry points such as CALL $0033 are small traps that do the same job. A byte POKEd into video memory ($3C00) shows on screen as a character.",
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
    { t: "<b>MEMORY SIZE?</b> soruyor. Hiçbir şey yazmadan <b>ENTER</b>'a bas: tüm belleği kullanır.", target: "screen", check: (S) => S.started, type: "\n",
      why: "Programcılar bazen belleğin bir kısmını makine diliyle yazdıkları programlar için ayırırdı." },
  ],
  lessons: [...basicLessons({ enter: "ENTER", stop: "BREAK (Esc)" }), {
    title: "Makine dili: USR ve Z80", steps: [
      { t: "Ekran belleğine doğrudan yaz: <code>CLS: POKE 15904,42</code>. Ekranın ortasında * belirir.", type: "CLS: POKE 15904,42\n",
        check: (S, os) => os.zx.peek(15904) === 42,
        why: "Ekran belleği 15360'ta ($3C00) başlar. TRS-80 ekranı 64 × 16 karakterdir; her karakter bir bayttır, satır satır sıralanır: 15360 + 8 × 64 + 32 = 15904, 9. satırın ortası. 42, * karakterinin kodu." },
      { t: "USR'nin nereye gideceğini söyle: <code>POKE 16526,0: POKE 16527,112</code> (adres 112 × 256 = 28672).", type: "POKE 16526,0: POKE 16527,112\n",
        check: (S, os) => os.zx.peek(16526) === 0 && os.zx.peek(16527) === 112,
        why: "Level II BASIC, USR'nin adresini bu iki baytta tutar: önce düşük, sonra yüksek bayt. 28672 ($7000), 16 KB'lık makinede BASIC programından uzak, güvenli bir yer." },
      { t: "Önce eski programı sil (<code>NEW</code>), sonra yükleyiciyi yaz: <code>10 FOR I=0 TO 10: READ B: POKE 28672+I,B: NEXT</code>", type: "NEW\n10 FOR I=0 TO 10: READ B: POKE 28672+I,B: NEXT\n", check: (S, os) => /POKE\s*28672/.test(os.basic?.prog.get(10) || "") && !os.basic.prog.has(30) },
      { t: "Baytlar: <code>20 DATA 62,65,205,51,0,33,42,0,195,154,10</code>", type: "20 DATA 62,65,205,51,0,33,42,0,195,154,10\n", check: (S, os) => /^\s*DATA\s*62/.test(os.basic?.prog.get(20) || ""),
        why: "62,65 = LD A,65 ('A'). 205,51,0 = CALL $0033 (ROM'un ekrana yazma yordamı). 33,42,0 = LD HL,42. 195,154,10 = JP $0A9A (HL'yi BASIC'e sonuç olarak ver)." },
      { t: "Çalıştır: <code>RUN</code>, sonra <code>PRINT USR(0)</code>. Önce <b>A</b>, sonra <b>42</b> yazılır.", type: "RUN\nPRINT USR(0)\n",
        check: (S) => S.usr >= 1 && S.printed.some((p) => /42/.test(p)),
        why: "USR(0): 0 argümanı HL yazmacına gider. Rutin bittiğinde HL'deki sayı USR'nin değeri olur." },
      { t: "Üst çubukta <b>CPU penceresi</b>'ni aç ve <b>Tek komut</b> ile rutini adım adım yürüt.", check: (S, os) => os.zx.st.steps >= 3,
        doIt: (os) => { for (let i = 0; i < 3; i++) os.zx.host.step(); },
        why: "TRS-80'in işlemcisi Z80, saniyede yaklaşık 1,77 milyon çevrim çalışır. Pencere her komutun ne yaptığını açıklar." },
    ], recap: "Level II BASIC'in kendisi de Z80 makine dilinde yazılmıştı. USR, BASIC'ten makine diline açılan kapıdır." },
  ],
};
dev.lessons.push(asmLesson("z80")); // plan F5.5
export default dev;
