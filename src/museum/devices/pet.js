// Commodore PET 2001 (1977): screen, keyboard and tape recorder in one steel case.
import { THREE, M, mat, box, cyl, group, label, dip, tag, keyRows, screenSurface } from "../kit3d.js";
import { sysMachine, screenChar } from "../kits/sys6502.js";
import { emuCpuPanel } from "../kits/emupanel.js";
import { mainboard, chipRow, ledOn } from "../kits/retro3d.js";
import { msComputer } from "../kits/msbasic.js";
import { basicLessons } from "../kits/lessons8.js";
import { asmLesson } from "../kits/asmlesson.js";

const S = 2;
const PAL = ["#000000", "#d9f7e4"];

// Part lab: RAM size and BASIC ROM version (values from the PET's own start-up screens)
const PET_FREE = { "8k": 7167, "4k": 3071, "32k": 31743 };
const PET_BANNER = { b1: "*** COMMODORE BASIC ***", b2: "### COMMODORE BASIC ###", b4: "*** COMMODORE BASIC 4.0 ***" };

function createOS(ctx) {
  const free = () => PET_FREE[ctx.swap("ram")] ?? 7167;
  const bc = msComputer(ctx, {
    cols: 40, rows: 25, palette: PAL, fg: 1, bg: 0, border: 0,
    cw: 8 * S, ch: 8 * S, pad: [16 * S, 14 * S], font: `${8 * S}px "Press Start 2P", monospace`,
    errors: "long2", ready: "READY.", prompt: "", cursor: "block", free, blink: 330,
    banner: (b) => {
      b.ts.print(PET_BANNER[ctx.swap("rom")] || PET_BANNER.b1); b.ts.newline(); b.ts.newline();
      b.ts.print(` ${free()} BYTES FREE`); b.ts.newline(); b.ts.newline();
      b.ts.print("READY."); b.ts.newline();
    },
    cmd: (b, name, a) => {
      if (name === "LOAD" || name === "SAVE") {
        b.ts.newline(); b.ts.print("PRESS PLAY ON TAPE #1"); b.ts.newline();
        b.ts.print("(BU MUZEDE KASET YOK)"); b.ts.newline();
      }
      const n = (i) => Math.floor(Number(a[i]) || 0) & 0xffff;
      if (name === "POKE") m.poke(n(0), n(1));
      if (name === "SYS") { b.state.sys++; m.sys(n(0)); }
    },
  });
  // plan 3.6: SYS runs machine code on the museum's 6502 core; the screen memory at $8000 (40 x 25 screen codes)
  // shows what is written to it. RAM ends where the fitted memory ends (4, 8 or 32 KB).
  const m = sysMachine({
    ramTop: () => ({ "4k": 4096, "8k": 8192, "32k": 32768 }[ctx.swap("ram")] ?? 8192) - 1,
    readIO: (a) => (a >= 0x8000 && a < 0x8400 ? m.mem[a] : null),
    onWrite: (a, v) => {
      if (a >= 0x8000 && a < 0x83e8) { m.mem[a] = v; const o = a - 0x8000, r = Math.floor(o / 40); if (r < bc.ts.rows) bc.ts.cells[r][o % 40] = { ch: screenChar(v), fg: bc.ts.fg, bg: bc.ts.bg }; }
    },
    traps: { 0xffd2: (c) => { const ch = c.A; if (ch === 13) bc.ts.newline(); else if (ch === 147) bc.ts.cls(); else if (ch >= 32 && ch < 128) bc.io.print(String.fromCharCode(ch)); } },
  });
  bc.sys = m;
  // assembly box of the CPU window (plan F5.2): bytes go through POKE's path, Run is SYS from the window
  bc.asm = {
    kind: "6502", org: 826,
    load: (a, v) => { m.poke(a, v); return m.peek(a) === (v & 0xff); },
    run: (a) => { bc.state.sys++; m.sys(a); bc.prompt?.(); },
    setPC: (a) => { m.st.start = a; m.st.stepping = false; m.cpu.PC = a; },
  };
  bc.cpuKind = "pet";
  bc.emuHost = () => m.host;
  bc.state.sys = 0;
  bc.io.peek = (a) => m.peek(a);
  const baseBoot = bc.boot.bind(bc);
  bc.boot = () => { m.reset(); m.st.start = 826; return baseBoot(); };
  return bc;
}

function build({ scr }) {
  const root = new THREE.Group();
  const parts = {};
  const CASE = 0xc4c6bf;
  const pet = group();
  // lower body with the keyboard and tape deck
  pet.add(box(42, 9, 46, mat(CASE, 0.5, 0.15), 0, 4.5, 0, 0.8));
  pet.add(box(40, 0.6, 17.4, mat(0x2b2b2b, 0.5), 0, 9.1, 12.3, 0.3)); // stops short of the hood's front edge (z 3)
  // chiclet calculator-style keyboard (main block + numeric pad)
  const main = [
    ["!", '"', "#", "$", "%", "'", "&", "\\", "(", ")", "←"],
    ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P", "↑"],
    ["A", "S", "D", "F", "G", "H", "J", "K", "L", ":", "RET"],
    ["Z", "X", "C", "V", "B", "N", "M", ",", ";", "?", "DEL"],
    ["SHIFT", "RVS", "[", "]", "SPACE", "<", ">", "STOP", "SHIFT"],
  ].map((r) => r.map((k) => [k, k === "SPACE" ? 2 : 1]));
  const kb = keyRows(main, { unit: 1.55, gap: 0.3, h: 0.6, m: mat(0xe9e6dd, 0.45), bg: "#e9e6dd", fg: "#333", font: 26 });
  kb.position.set(-5, 9.3, 7.6); // clear of the hood's front edge (z 3)
  kb.traverse((o) => {
    const kk = o.userData.key;
    if (kk == null) return;
    o.userData.key = { RET: "Enter", DEL: "Backspace", STOP: "Escape", SPACE: " ", "←": "Backspace" }[kk] ?? (kk.length === 1 ? kk : "x" + kk);
  });
  pet.add(kb);
  const pad = keyRows([["7", "8", "9", "/"], ["4", "5", "6", "*"], ["1", "2", "3", "+"], ["0", ".", "-", "="]].map((r) => r.map((k) => [k, 1])),
    { unit: 1.55, gap: 0.3, h: 0.6, m: mat(0xe9e6dd, 0.45), bg: "#e9e6dd", fg: "#333", font: 26 });
  pad.position.set(14.5, 9.3, 7.6);
  pet.add(pad);
  // built-in datasette on the left
  pet.add(box(10, 1, 12, mat(0x222222, 0.4), -14.5, 9.4, 12.5, 0.3));
  for (let i = 0; i < 6; i++) pet.add(box(1.4, 0.8, 1.2, mat(0x9a9a9a, 0.5), -18.2 + i * 1.5, 9.9, 18.8, 0.15));
  // monitor hood: lifts at the back like a car bonnet
  const hood = group();
  // a shell (top, sides, back, front), not a solid block: the logic board lies on the body under it
  const hm = mat(CASE, 0.5, 0.15), HT = 0.6;
  const hoodBox = group(box(42, HT, 26, hm, 0, 26 - HT / 2, 0, 0.25), box(HT, 26 - HT, 26, hm, 21 - HT / 2, (26 - HT) / 2, 0, 0.2), box(HT, 26 - HT, 26, hm, -21 + HT / 2, (26 - HT) / 2, 0, 0.2),
    box(42 - 2 * HT, 26 - HT, HT, hm, 0, (26 - HT) / 2, -13 + HT / 2, 0.2), box(42 - 2 * HT, 26 - HT, HT, hm, 0, (26 - HT) / 2, 13 - HT / 2, 0.2));
  hood.add(hoodBox);
  hood.add(box(36, 22, 1, mat(0x111111, 0.6), 0, 13.5, 13.1, 0.6));
  const screen = screenSurface(27, 20.25, scr, { kind: "crt" });
  screen.mesh.position.set(0, 13.5, 13.7);
  hood.add(screen.mesh);
  const nm = label("commodore", 7, 1.2, { fg: "#333", font: "700 40px Arial" });
  nm.position.set(-11, 1.2, 13.05);
  hood.add(nm);
  hood.position.set(0, 0, 13);
  const hoodPivot = group(hood);
  hoodPivot.position.set(0, 9, -23);
  tag(hoodBox, { action: "lid" });
  pet.add(hoodPivot);
  // the hood covers the back half of the body: move hood so it sits over z -23..3
  hood.position.set(0, 0, 13);
  // power switch at the back left
  const sw = group(box(1.4, 1.4, 0.8, mat(0x222222, 0.5), 0, 0, 0, 0.2));
  sw.position.set(-18, 5, -23.3);
  tag(sw, { action: "power" });
  pet.add(sw);
  const led = cyl(0.3, 0.2, mat(0x330000, 0.3), 12, 18, 9.5, 4.2);
  pet.add(led);
  // logic board on the floor under the hood
  const brd = mainboard(38, 20, [
    { name: "cpu", obj: dip(40, "6502"), x: -6, z: -3 },
    { name: "rom", obj: chipRow(7, 24, "ROM", 1.9, true), x: 8, z: -5 },
    { name: "ram", obj: group(chipRow(8, 22, "6550", 1.6), (() => { const r = chipRow(8, 22, "6550", 1.6); r.position.z = 2.6; return r; })()), x: -6, z: 4 },
    { name: "vram", obj: chipRow(2, 18, "VRAM", 1.6), x: 10, z: 3 },
    { name: "pia", obj: group(dip(40, "PIA 6520"), (() => { const c = dip(40, "VIA 6522"); c.position.z = 2.4; return c; })()), x: 10, z: 7 },
  ], parts);
  brd.position.set(0, 9.2, -10);
  pet.add(brd);
  root.add(pet);
  return {
    root, parts, screen, power: sw,
    lid: (p) => { hoodPivot.rotation.x = -p * 1.75; }, // past upright, so it leans back off the board
    onPower: (on) => ledOn(led, on),
  };
}

const dev = {
  screen: { w: 352 * S, h: 228 * S, size: [27, 20.25] },
  build,
  createOS,
  panel: emuCpuPanel,
  simNote: "Görsel simülasyon: PET 2001'in açılış yazısı, READY. istemi ve hata mesajları aslına göre canlandırıldı. BASIC'i yazdığımız bir yorumlayıcı çalıştırır. POKE ile yazılıp <b>SYS</b> ile çalıştırılan makine kodu ise gerçek emülasyondur: müzenin kendi 6502 çekirdeği baytları komut komut yürütür; JSR $FFD2 gibi ROM giriş noktaları aynı işi yapan küçük tuzaklardır. Ekran belleğine ($8000) yazılan bayt ekranda karakter olur.",
  simNoteEn: "Visual simulation: the PET 2001's start-up text, the READY. prompt and error messages are recreated to match the original. BASIC runs on an interpreter we wrote. Machine code you POKE and start with <b>SYS</b> is real emulation: the museum's own 6502 core runs the bytes instruction by instruction; ROM entry points such as JSR $FFD2 are small traps that do the same job. A byte written to screen memory ($8000) shows on screen as a character.",
  views: {
    genel: { pos: [42, 64, 96], target: [0, 16, 2] },
    ekran: { pos: [0, 30, 54], target: [0, 26, 0] },
    ic: { pos: [0, 62, 50], target: [0, 10, -8] },
  },
  spotBase: [-50, 30],
  special: [["STOP", "Escape"], ['"', '"'], [":", ":"], [";", ";"], ["$", "$"], ["*", "*"]],
  tour: [
    { part: "cpu", name: "İşlemci: MOS 6502", t: "1 MHz. Commodore bu yongayı üreten MOS şirketini satın almıştı.", like: "Aşçı.", out: "İşlemci yok: ekranda anlamsız karakterler kalır.", effect: "dead" },
    { part: "rom", name: "ROM yongaları", t: "BASIC, KERNAL ve ekran düzenleyici burada. PET, BASIC'i ROM'da hazır sunan ilk bilgisayarlardandı.", like: "Tarif kitabı.", out: "ROM yok: açılmaz.", effect: "dead",
      swap: [
        { id: "b1", name: "BASIC 1.0 (1977)", t: "İlk PET'lerin BASIC'i. Açılışta *** COMMODORE BASIC *** yazar." },
        { id: "b2", name: "BASIC 2.0 (1979)", t: "Hataları düzeltilmiş sürüm. Açılış yazısındaki yıldızlar # işaretine döner: ### COMMODORE BASIC ###." },
        { id: "b4", name: "BASIC 4.0 (1980)", t: "Disket komutları (DIRECTORY, DLOAD) eklenmiş sürüm. Açılışta *** COMMODORE BASIC 4.0 *** yazar." },
      ] },
    { part: "ram", name: "Bellek (8 KB)", t: "Programın burada tutulur. İlk PET'ler 4 ve 8 KB ile satıldı.", like: "Çalışma masası.", out: "Bellek yok: açılmaz.", effect: "dead",
      swap: [
        { id: "8k", name: "8 KB", t: "Açılışta 7167 BYTES FREE. BASIC'in kendisi de belleğin bir kısmını kullanır." },
        { id: "4k", name: "4 KB", t: "En ucuz PET. Açılışta 3071 BYTES FREE: uzun program yazınca ?OUT OF MEMORY ERROR alırsın." },
        { id: "32k", name: "32 KB", t: "Sonraki modeller. Açılışta 31743 BYTES FREE." },
      ] },
    { part: "vram", name: "Ekran belleği", t: "Ekrandaki 1000 karakterin her biri burada bir bayt.", like: "Duvara asılı tahta.", out: "Ekran belleği yok: görüntü karmakarışık olur.", effect: "noScreen" },
    { part: "pia", name: "PIA ve VIA", t: "Klavyeyi, kaset çaları ve IEEE-488 bağlantısını yönetir.", like: "Santral.", out: "PIA yok: klavye okunmaz.", effect: "noKeys" },
  ],
  firstSteps: [
    { t: "Açma düğmesi <b>arkada, sol altta</b>. Ona ya da <b>Aç</b>'a bas.", target: "power", check: (S) => S.on },
    { t: "<b>*** COMMODORE BASIC ***</b> ve <b>READY.</b>: PET komut bekliyor.", target: "screen", ack: "Gördüm" },
  ],
  lessons: [...basicLessons({ enter: "RETURN", stop: "STOP (Esc)" }), { title: "Makine dili: SYS ve 6502", steps: [
    { t: "Önce eski programı sil (<code>NEW</code>), sonra yükleyiciyi yaz: <code>10 FOR I=0 TO 5: READ B: POKE 826+I,B: NEXT</code>", type: "NEW\n10 FOR I=0 TO 5: READ B: POKE 826+I,B: NEXT\n", check: (S, os) => /POKE\s*826/.test(os.basic?.prog.get(10) || "") && !os.basic.prog.has(30),
      why: "826, ikinci kaset sürücüsünün tamponu: tek kasetle çalışan PET'te boş kalan 192 bayt. Kısa makine kodları buraya konurdu." },
    { t: "Baytlar: <code>20 DATA 169,65,32,210,255,96</code>", type: "20 DATA 169,65,32,210,255,96\n", check: (S, os) => /^\s*DATA\s*169/.test(os.basic?.prog.get(20) || ""),
      why: "169,65 = LDA #65 ('A'). 32,210,255 = JSR $FFD2 (ekrana karakter basan ROM yordamı). 96 = RTS (BASIC'e dön)." },
    { t: "Belleğe yükle: <code>RUN</code>", type: "RUN\n", check: (S, os) => [169, 65, 32, 210, 255, 96].every((b, i) => os.sys.peek(826 + i) === b) },
    { t: "Çalıştır: <code>SYS 826</code>. Ekrana <b>A</b> yazılır.", type: "SYS 826\n", check: (S) => S.sys >= 1 && S.printed.some((p) => p.includes("A")),
      why: "SYS işlemciyi o adrese gönderir. RTS ile BASIC'e dönülür ve READY. gelir." },
    { t: "Ekran belleğine yaz: <code>POKE 33268,1</code>. Ekranın ortasında <b>A</b> belirir.", type: "POKE 33268,1\n", check: (S, os) => os.sys.peek(33268) === 1,
      why: "PET'in ekran belleği 32768'de ($8000) başlar, 40 × 25 hücredir: 32768 + 12 × 40 + 20 = 33268. Ekran kodu 1 = A." },
    { t: "Üst çubukta <b>CPU penceresi</b>'ni aç ve <b>Tek komut</b> ile rutini adım adım yürüt.", check: (S, os) => os.sys.st.steps >= 3,
      doIt: (os) => { for (let i = 0; i < 3; i++) os.sys.host.step(); },
      why: "PET'in işlemcisi MOS 6502, saniyede 1 milyon çevrim. Apple II ile aynı işlemci: aynı komutlar, başka bir makine." },
  ], recap: "Aynı 6502 komutları PET'te, Apple II'de ve C64'te çalışır; değişen, ekranın ve ROM yordamlarının adresleridir." }],
};
dev.lessons.push(asmLesson("6502")); // plan F5.5
export default dev;
