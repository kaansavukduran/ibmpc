// Apple II (1977) with a green monochrome monitor and a Disk II drive. Applesoft BASIC "]" prompt.
import { THREE, M, mat, box, cyl, group, label, dip, tag, cable, liftMoveDrop } from "../kit3d.js";
import { crtMonitor, wedgeCase, floppy525, ledOn, mainboard, chipRow } from "../kits/retro3d.js";
import { msComputer } from "../kits/msbasic.js";
import { basicLessons } from "../kits/lessons8.js";
import { tone } from "../kits/sound.js";
import { attachMonitor } from "../kits/applemon.js";
import { emuCpuPanel } from "../kits/emupanel.js";
import { asmLesson } from "../kits/asmlesson.js";

const S = 2;
const PAL = ["#000000", "#33ff66", "#0d3a18"];

function appleNum(n) {
  if (Number.isInteger(n) && Math.abs(n) < 1e9) return String(n);
  let s = String(parseFloat(n.toPrecision(9)));
  if (s.startsWith("0.")) s = s.slice(1);
  else if (s.startsWith("-0.")) s = "-" + s.slice(2);
  return s.toUpperCase();
}

// Part lab: RAM rows and the BASIC in ROM (Applesoft on the II Plus, Integer BASIC on the first Apple II)
const APPLE_RAM = { "48k": 49152, "16k": 16384, "32k": 32768 };
const INTEGER_ERR = { SN: "SYNTAX", UL: "BAD BRANCH", RG: "BAD RETURN", NF: "BAD NEXT", OM: "MEM FULL", FC: "RANGE", BS: "RANGE", OV: ">32767" };

function createOS(ctx) {
  const integer = () => ctx.swap("rom") === "int";
  // BASIC programs start at $0801; DOS 3.3 keeps about 10.5 KB at the top when the disk card is in
  const free = () => (APPLE_RAM[ctx.swap("ram")] ?? 49152) - 2049 - (ctx.missing("diskcard") ? 0 : 10752);
  const o = {
    cols: 40, rows: 24, palette: PAL, fg: 1, bg: 0, border: 0,
    cw: 7 * S, ch: 8 * S, pad: [14 * S, 12 * S], font: `${8 * S}px "Press Start 2P", monospace`,
    errors: "long", ready: null, prompt: "]", cursor: "checker", numFmt: appleNum, zone: 16, beepOnError: true, blink: 270,
    bootDelay: 1600, free,
    banner: (b) => {
      o.prompt = integer() ? ">" : "]";
      b.cfg.emptyPrompt = o.prompt;
      o.errFn = integer() ? (code) => `*** ${INTEGER_ERR[code] || "SYNTAX"} ERR` : null;
      b.ts.print(" ".repeat(16) + "APPLE ][");
      tone(1000, 0.1);
    },
    afterBoot: (b) => { b.ts.cls(); b.ts.newline(); b.ts.print(o.prompt); b.state.started = true; },
    cmd: (b, name, args, basic) => {
      // CALL -151: the machine-language monitor (plan F4.3); other CALL addresses, TEXT and GR are accepted and ignored
      if (name === "CALL" && args[0] === -151) { if (basic) basic.running = false; mon.enter(); }
    },
  };
  const bc = msComputer(ctx, o);
  const mon = attachMonitor(bc);
  bc.cfg.glyph = (g, ch, x, y) => {
    // the 7-pixel-wide Apple font: squeeze the 8-pixel glyph a little
    g.save(); g.translate(x, y); g.scale(7 / 8, 1); g.fillText(ch, 0, 0); g.restore();
  };
  return bc;
}

function build({ scr }) {
  const root = new THREE.Group();
  const parts = {};
  const BEIGE = 0xd6caa6;
  // case: a wedge with the keyboard at the front, flat lid at the back
  const ROWS = [
    ["ESC", ..."1234567890".split(""), ":", "-", "RESET"],
    ["CTRL", ..."QWERTYUIOP".split(""), "REPT", "RETURN"],
    [..."ASDFGHJKL".split(""), ";", "←", "→"],
    ["SHIFT", ..."ZXCVBNM".split(""), ",", ".", "/", "SHIFT"],
    ["SPACE"],
  ].map((r, i) => r.map((k) => [k, k === "SPACE" ? 9 : k === "RETURN" || k === "SHIFT" ? 1.5 : 1]));
  const kb = wedgeCase({ w: 38, d: 12, hb: 7, hf: 5, color: BEIGE, rows: ROWS,
    keyOpts: { unit: 1.85, gap: 0.3, h: 0.9, m: mat(0x3b3029, 0.55), bg: "#3b3029", fg: "#e9e2d0", font: 22 }, keyZ: -0.3 });
  kb.keys.traverse((o) => {
    const kk = o.userData.key;
    if (kk == null) return;
    o.userData.key = { RETURN: "Enter", ESC: "Escape", SPACE: " ", "←": "Backspace" }[kk] ?? (kk.length === 1 ? kk : "x" + kk);
  });
  kb.obj.position.z = 12;
  const body = group(kb.obj);
  // back part (under the monitor) with the removable lid
  body.add(box(38, 0.6, 32, mat(BEIGE, 0.6), 0, 0.3, -4, 0.3));
  body.add(box(38, 7.4, 0.6, mat(BEIGE, 0.6), 0, 3.7, -19.7, 0.2));
  body.add(box(0.6, 7.4, 26, mat(BEIGE, 0.6), 18.7, 3.7, -7, 0.2), box(0.6, 7.4, 26, mat(BEIGE, 0.6), -18.7, 3.7, -7, 0.2));
  const lid = box(38, 0.7, 26, mat(BEIGE, 0.6), 0, 0, 0, 0.4);
  const logo = label("apple ][", 6, 1.2, { fg: "#6b5a40", font: "italic 700 40px Arial" });
  logo.rotation.x = -Math.PI / 2; logo.position.set(-12, 0.4, 11);
  lid.add(logo);
  const lidPivot = group(lid);
  lid.position.set(0, 0, 13);
  lidPivot.position.set(0, 7.75, -20); // the lid rests on the walls (top 7.4)
  tag(lid, { action: "lid" });
  body.add(lidPivot);
  root.add(body);
  // power switch at the back left (the famous rear switch)
  const sw = group(box(1, 1.8, 1, mat(0x222222, 0.5), 0, 0, 0, 0.2));
  sw.position.set(-16, 4, -20.3);
  tag(sw, { action: "power" });
  body.add(sw);
  const pled = cyl(0.3, 0.2, mat(0x330000, 0.3), 12, -16.5, 5.4, 12.2);
  pled.rotation.x = 0.2;
  body.add(pled);
  // board on the floor of the case
  const brd = mainboard(36, 24, [
    { name: "cpu", obj: dip(40, "6502"), x: -6, z: 3 },
    { name: "rom", obj: chipRow(6, 24, "ROM", 2, true), x: 6, z: 3 },
    { name: "ram", obj: group(chipRow(8, 16, "4116", 1.3), (() => { const r = chipRow(8, 16, "4116", 1.3); r.position.z = 2.2; return r; })(), (() => { const r = chipRow(8, 16, "4116", 1.3); r.position.z = 4.4; return r; })()), x: -6, z: 6 },
    { name: "slots", obj: group(...Array.from({ length: 8 }, (_, i) => box(0.6, 1, 8, mat(0x6b5133, 0.6), -10 + i * 2.8, 0.5, 0, 0.1))), x: 0, z: -7 },
    // the card stands on top of slot 6 (x = -10 + 6 * 2.8)
    { name: "diskcard", obj: group(box(0.2, 5.6, 7.5, M.pcb, 0, 3.8, 0, 0.05), (() => { const c = dip(20, "P5"); c.rotation.z = Math.PI / 2; c.position.set(0.3, 4.0, 0); return c; })()), x: 6.8, z: -7 },
    { name: "speaker", obj: cyl(3, 1.2, mat(0x333333, 0.6), 24, 0, 0.6, 0), x: 14, z: 8.5 },
    { name: "psu", obj: box(7, 6.5, 22, mat(0x8e959a, 0.35, 0.7), 0, 3.25, 0, 0.3), x: -14.5, z: -1 },
  ], parts);
  brd.position.set(0, 0.6, -6);
  body.add(brd);
  // monitor on top
  const mon = crtMonitor(scr, { w: 34, h: 28, d: 30, color: 0xcfc4a2, bezel: 0x222222, sw: 25, sh: 19, label: "Monitor II" });
  mon.obj.position.set(0, 8.1, -8); // on the lid (top 8.1), not sunk into it
  root.add(mon.obj);
  tag(mon.power, { action: "power" });
  // Disk II at the side
  const drv = floppy525(BEIGE, { w: 16, h: 9, d: 22 });
  drv.obj.position.set(30, 0, -2);
  const dl = label("disk II", 4, 1, { fg: "#6b5a40", font: "italic 700 40px Arial" });
  dl.position.set(-4, 7, 11.05);
  drv.obj.add(dl);
  root.add(drv.obj);
  // cables (Kaan, 2026-12-11): the Disk II and the monitor into the back of the Apple II
  root.add(cable({ obj: drv.obj, side: "back", fx: 0.4, fy: 0.3 }, { obj: body, side: "back", fx: 0.75, fy: 0.4 }, { r: 0.3, color: 0x4a4a4a }));
  root.add(cable({ obj: mon.obj, side: "back", fy: 0.12, lead: 2 }, { obj: body, side: "back", fx: 0.3, fy: 0.4 }, { r: 0.25 }));
  return {
    root, parts, screen: mon.screen, power: sw,
    // the monitor is first set down on the desk to the left, then the lid (it only snaps on) is lifted off
    // and laid flat on the desk behind the computer
    lid: (p) => {
      const c = (x) => Math.max(0, Math.min(1, x)), m = c(p * 3), a = c(p * 3 - 1), q = c(p * 3 - 2);
      const [mu, mm, md] = liftMoveDrop(m), [, lm, ld] = liftMoveDrop(q);
      mon.obj.position.set(-mm * 40, (8.1 + 2 * mu) * (1 - md), -8);
      lidPivot.position.set(0, 7.75 + a * 3 - ld * (7.75 + 3 - 0.35), -20 - lm * 40); // far enough back to clear the cables
    },
    // a bus slot comes out only after the card standing in it
    outFirst: { slots: ["diskcard"] },
    onPower: (on) => { ledOn(pled, on, 0xffffff); },
  };
}

const lessons = basicLessons({ enter: "RETURN", stop: "Ctrl+C" });
// plan F4.3: the machine-language monitor on a real 6502 core
const mem = (os) => os.monitorMem || [];
lessons.push({ title: "Makine dili: monitör ve 6502", steps: [
  { t: "BASIC'ten çık, monitöre gir: <code>CALL -151</code>. İstem <b>*</b> olur.", type: "CALL -151\n", check: (S) => S.monitor >= 1,
    why: "Monitör, belleğe doğrudan bakan ve bayt yazan küçük bir programdır. Apple II'de -151, $FF69 adresinin BASIC'teki yazılışıdır (65536 - 151)." },
  { t: "Belleğe 6 bayt yaz: <code>300: A9 C1 20 ED FD 60</code>",
    type: "300: A9 C1 20 ED FD 60\n", check: (S, os) => [0xa9, 0xc1, 0x20, 0xed, 0xfd, 0x60].every((b, i) => mem(os)[0x300 + i] === b),
    why: "Bu üç komutluk bir program: A9 C1 = LDA #$C1 (A yazmacına 'A' harfinin kodu), 20 ED FD = JSR $FDED (ekrana yaz), 60 = RTS (geri dön). İşlemci yalnız bu sayıları anlar." },
  { t: "Ne yazdığını işlemcinin gözüyle gör: <code>300L</code> (listele).", type: "300L\n", check: (S) => S.monListed >= 1,
    why: "L, baytları yeniden komut adlarına çevirir (ayrıştırma, disassembly). Sayıların LDA, JSR, RTS olduğunu görürsün." },
  { t: "Çalıştır: <code>300G</code>. Ekrana <b>A</b> yazılır, sonra yine * gelir.", type: "300G\n", check: (S) => S.monRuns >= 1 && /A/.test(S.monOut),
    why: "G (go) programı alt program gibi çağırır. RTS komutu monitöre geri döndürür." },
  { t: "Üst çubukta <b>CPU penceresi</b>'ni aç ve <b>Tek komut</b> ile programı adım adım yürüt: A yazmacının C1 olduğunu ve PC'nin ilerlediğini gör.",
    check: (S) => S.monSteps >= 3, offOk: false,
    doIt: (os) => { for (let i = 0; i < 3; i++) os.emuHost().step(); },
    why: "PC (program sayacı) sıradaki komutun adresidir. Her adımda komutun uzunluğu kadar ilerler: LDA #$C1 iki bayt, JSR üç bayt." },
  { t: "BASIC'e dön: <code>3D0G</code>", type: "3D0G\n", check: (S) => S.monExit >= 1,
    why: "$03D0, Apple II'de BASIC'e sıcak dönüşün adresidir: program ve değişkenler yerinde kalır." },
], recap: "Makine dili, işlemcinin doğrudan anladığı sayılardır. BASIC'te yazdığın her komut sonunda böyle binlerce küçük komuta dönüşür." });
export default {
  screen: { w: 308 * S, h: 216 * S, size: [25, 19] },
  build,
  createOS,
  panel: emuCpuPanel,
  simNote: "Görsel simülasyon: APPLE ][ açılışı, ] istemi, yeşil fosfor ekran, dama imleç ve Applesoft hata mesajları aslına göre canlandırıldı. (Açılış davranışı Apple II Plus'a göredir.) BASIC'i yazdığımız bir yorumlayıcı çalıştırır. <b>CALL -151</b> ile girilen makine dili monitörü ise gerçek emülasyondur: müzenin kendi 6502 çekirdeği, yazdığın baytları komut komut çalıştırır. Apple'ın ROM'u kullanılmaz; COUT gibi ROM giriş noktaları aynı işi yapan küçük tuzaklardır.",
  simNoteEn: "Visual simulation: the APPLE ][ start-up, the ] prompt, the green phosphor screen, the checkerboard cursor and the Applesoft error messages are recreated to match the original. (Start-up follows the Apple II Plus.) BASIC runs on an interpreter we wrote. The machine-language monitor you enter with <b>CALL -151</b> is real emulation: the museum's own 6502 core runs the bytes you type, instruction by instruction. Apple's ROM is not used; ROM entry points such as COUT are small traps that do the same job.",
  views: {
    genel: { pos: [42, 68, 112], target: [2, 14, 0] },
    ekran: { pos: [0, 30, 40], target: [0, 26.5, -4] },
    ic: { pos: [0, 50, 34], target: [0, 4, -6] },
  },
  spotBase: [-46, 30],
  special: [["CTRL+C", "Escape"], ['"', '"'], [":", ":"], [";", ";"], ["$", "$"], ["*", "*"]],
  tour: [
    { part: "cpu", name: "İşlemci: MOS 6502", t: "1 MHz. Ucuzluğuyla devrim yaptı: rakipleri 10 kat pahalıydı.", like: "Aşçı.", out: "İşlemci yok: ekran karışık karakterlerle dolar ve öyle kalır.", effect: "dead" },
    { part: "rom", name: "ROM yongaları", t: "Applesoft BASIC ve Monitor programı burada. Açılışta önce Monitor çalışır.", like: "Tarif kitabı.", out: "ROM yok: işlemci ne yapacağını bilmez.", effect: "dead",
      swap: [
        { id: "as", name: "Applesoft (Apple II Plus)", t: "Microsoft'un yazdığı, ondalık sayı bilen BASIC. İstemi ] işaretidir." },
        { id: "int", name: "Integer BASIC (ilk Apple II)", t: "Wozniak'ın elle yazdığı hızlı BASIC: yalnız tam sayı bilir. İstemi > işaretidir, hatalar *** SYNTAX ERR gibi görünür." },
      ] },
    { part: "ram", name: "Bellek: 24 × 4116", t: "Üç sıra, 48 KB. Apple II 4 KB ile satılır, sıra sıra yonga eklenerek büyütülürdü.", like: "Çalışma masası.", out: "Bellek yok: açılmaz.", effect: "dead",
      swap: [
        { id: "48k", name: "48 KB (3 sıra)", t: "En çok satılan yapılandırma. PRINT FRE(0) BASIC'e kalan yeri gösterir; disket kartı (DOS) bir kısmını kullanır." },
        { id: "16k", name: "16 KB (1 sıra)", t: "Tek sıra yonga. DOS da varsa BASIC'e çok az yer kalır: uzun program ?OUT OF MEMORY ERROR verir." },
        { id: "32k", name: "32 KB (2 sıra)", t: "İki sıra yonga. Çoğu oyun için yeterli değildi; 48 KB bekliyorlardı." },
      ] },
    { part: "slots", name: "8 genişleme yuvası", t: "Wozniak'ın en önemli kararı: kartlarla disket, yazıcı, 80 sütun ekran eklenebildi.", like: "Boş prizler." },
    { part: "diskcard", name: "Disk II denetleyici kartı", t: "Yuva 6'da. Wozniak çok az yongayla çalışan dâhice bir disket denetleyicisi tasarladı.", like: "Kilerin kapısı.", out: "Kart yok: disketten açılamaz, doğrudan BASIC'e düşer." },
    { part: "speaker", name: "Hoparlör", t: "Tek bit ile sürülen basit bir hoparlör: açılıştaki bip buradan gelir.", like: "Kapı zili.", out: "Hoparlör yok: bip sesi gelmez." },
    { part: "psu", name: "Anahtarlamalı güç kaynağı", t: "Fan gerektirmeyen, serin çalışan bir güç kaynağı: o dönemde yenilikti.", like: "Evin elektrik panosu.", out: "Güç kaynağı yok: hiçbir şey çalışmaz.", effect: "dead" },
  ],
  firstSteps: [
    { t: "Açma düğmesi <b>arkada, sol köşede</b>. Ona ya da <b>Aç</b>'a bas.", target: "power", check: (S) => S.on },
    { t: "Önce bip sesiyle <b>APPLE ][</b> yazar, sonra <b>]</b> istemi gelir: Applesoft BASIC hazır.", target: "screen", check: (S) => S.started },
  ],
  lessons: [...lessons, asmLesson("6502")],
};
