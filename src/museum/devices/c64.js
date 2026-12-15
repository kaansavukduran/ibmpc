// Commodore 64 (1982) with a 1702 monitor, 1541 disk drive and datasette.
import { THREE, M, mat, box, cyl, group, label, dip, tag, cable } from "../kit3d.js";
import { sysMachine, screenChar } from "../kits/sys6502.js";
import { emuCpuPanel } from "../kits/emupanel.js";
import { crtMonitor, wedgeCase, datasette, floppy525, ledOn, mainboard, chipRow } from "../kits/retro3d.js";
import { msComputer } from "../kits/msbasic.js";
import { tone } from "../kits/sound.js";
import { grayPalette } from "../kits/gray.js";
import { asmLesson } from "../kits/asmlesson.js";

const PAL = ["#000000", "#ffffff", "#68372b", "#70a4b2", "#6f3d86", "#588d43", "#352879", "#b8c76f",
  "#6f4f25", "#433900", "#9a6759", "#444444", "#6c6c6c", "#9ad284", "#6c5eb5", "#959595"];
const S = 2;

const DEMO = [
  [10, "PRINT CHR$(147)"],
  [20, 'PRINT "MERHABA, COMMODORE 64!"'],
  [30, "FOR I=0 TO 15"],
  [40, "POKE 53280,I: POKE 53281,(I+6) AND 15"],
  [50, "FOR J=1 TO 150: NEXT J"],
  [60, "NEXT I"],
  [70, "POKE 53280,14: POKE 53281,6"],
  [80, 'PRINT "BITTI. LIST YAZ, KODU GOR."'],
];

function createOS(ctx) {
  const disk = () => ctx.store.get("disk", { MERHABA: DEMO });
  let drive = null; // pending disk operation
  const bc = msComputer(ctx, {
    cols: 40, rows: 25, palette: PAL, fg: 14, bg: 6, border: 14,
    cw: 8 * S, ch: 8 * S, pad: [32 * S, 36 * S], font: `${8 * S}px "Press Start 2P", monospace`,
    errors: "long2", ready: "READY.", prompt: "", cursor: "block", free: 38911, blink: 330,
    banner: (b) => {
      b.ts.newline();
      b.ts.print("    **** COMMODORE 64 BASIC V2 ****"); b.ts.newline(); b.ts.newline();
      b.ts.print(" 64K RAM SYSTEM  38911 BASIC BYTES FREE"); b.ts.newline(); b.ts.newline();
      b.ts.print("READY."); b.ts.newline();
    },
    cmd: (b, name, a, basic) => {
      const n = (i) => Math.floor(Number(a[i]) || 0);
      if (name === "POKE") { m.poke(n(0) & 0xffff, n(1)); return; }
      if (name === "SYS") { b.state.sys++; m.sys(n(0) & 0xffff); return; }
      if (name === "LOAD" || name === "SAVE" || name === "VERIFY") {
        const file = String(a[0] ?? "");
        const dev = a.length > 1 ? n(1) : 1;
        if (ctx.swap("drive") === "tape") {
          // a Datasette instead of the disk drive: device 8 is not there, tape is slow
          if (dev === 8) { b.ts.newline(); b.ts.print("?DEVICE NOT PRESENT  ERROR"); b.ts.newline(); return; }
          b.ts.newline(); b.ts.print(name === "SAVE" ? "PRESS RECORD & PLAY ON TAPE" : "PRESS PLAY ON TAPE"); b.ts.newline();
          b.ts.print("OK"); b.ts.newline();
          b.ts.print(name === "SAVE" ? `SAVING ${file.toUpperCase()}` : "SEARCHING"); b.ts.newline();
          drive = { kind: name, file: file.toUpperCase(), t0: performance.now(), basic, tape: true };
          return "wait";
        }
        if (dev !== 8) {
          b.ts.newline(); b.ts.print("PRESS PLAY ON TAPE"); b.ts.newline();
          b.ts.print("(KASET YOK: DISKET ICIN ,8 EKLE)"); b.ts.newline();
          return;
        }
        if (ctx.missing("drive")) { b.ts.newline(); b.ts.print("?DEVICE NOT PRESENT  ERROR"); b.ts.newline(); return; }
        b.ts.newline();
        if (name === "SAVE") { b.ts.print(`SAVING ${file.toUpperCase()}`); b.ts.newline(); }
        else { b.ts.print(`SEARCHING FOR ${file.toUpperCase()}`); b.ts.newline(); }
        drive = { kind: name, file: file.toUpperCase(), t0: performance.now(), basic };
        return "wait";
      }
    },
  });
  // plan 3.6: SYS runs machine code on the museum's 6502 core. Writes to the VIC-II colour registers and to the
  // screen memory at $0400 (40 x 25 screen codes) show on screen, from BASIC POKE and from machine code alike.
  const m = sysMachine({
    ramTop: () => 0xffff,
    onWrite: (a, v) => {
      if (a === 53280) { bc.border = v & 15; bc.state.border = bc.border; }
      else if (a === 53281) { bc.ts.bg = v & 15; bc.ts.cells.forEach((r) => r.forEach((c) => (c.bg = bc.ts.bg))); bc.state.bg = bc.ts.bg; }
      else if (a === 646) bc.ts.fg = v & 15;
      else if (a >= 1024 && a < 2024) { const o = a - 1024, r = Math.floor(o / 40); if (r < bc.ts.rows) bc.ts.cells[r][o % 40] = { ch: screenChar(v), fg: bc.ts.fg, bg: bc.ts.bg }; }
    },
    traps: { 0xffd2: (c) => { const ch = c.A; if (ch === 13) bc.ts.newline(); else if (ch === 147) bc.ts.cls(); else if (ch >= 32 && ch < 128) bc.io.print(String.fromCharCode(ch)); } },
  });
  bc.sys = m;
  // assembly box of the CPU window (plan F5.2): bytes go through POKE's path, Run is SYS from the window
  bc.asm = {
    kind: "6502", org: 0xc000,
    load: (a, v) => { m.poke(a, v); return m.peek(a) === (v & 0xff); },
    run: (a) => { bc.state.sys++; m.sys(a); bc.prompt?.(); },
    setPC: (a) => { m.st.start = a; m.st.stepping = false; m.cpu.PC = a; },
  };
  bc.cpuKind = "c64";
  bc.emuHost = () => m.host;
  bc.state.sys = 0;
  bc.io.peek = (a) => m.peek(a);
  { const baseBoot = bc.boot.bind(bc); bc.boot = () => { m.reset(); m.mem[646] = 14; return baseBoot(); }; }
  bc.state.border = 14; bc.state.bg = 6; bc.state.loaded = 0; bc.state.saved = 0; bc.state.dir = 0;
  const origFrame = bc.frame.bind(bc);
  bc.frame = (now) => {
    const fast = ctx.swap("drive") === "fast";
    const dur = drive?.tape ? (drive.kind === "SAVE" ? 5000 : 8000) : drive?.kind === "SAVE" ? 1800 : fast ? 520 : 2600;
    if (drive && now - drive.t0 > dur) {
      const d = drive;
      drive = null;
      const files = disk();
      if (d.kind === "SAVE") {
        files[d.file || "PROGRAM"] = [...bc.basic.prog.entries()];
        ctx.store.set("disk", files);
        bc.state.saved++;
      } else if (d.file === "$") {
        bc.ts.print("LOADING"); bc.ts.newline();
        const p = bc.basic.prog;
        p.clear();
        p.set(0, '"MUZE DISKI      " 64 2A');
        for (const [name, lines] of Object.entries(files)) {
          let blocks = Math.max(1, Math.ceil(lines.length / 3));
          while (p.has(blocks)) blocks++;
          p.set(blocks, `${" ".repeat(4 - String(blocks).length)}"${name}"${" ".repeat(Math.max(1, 17 - name.length))}PRG`);
        }
        p.set(663 - Object.keys(files).length, "BLOCKS FREE.");
        bc.state.dir++;
        bc.state.lines = p.size;
      } else {
        const name = d.file === "*" || !d.file ? Object.keys(files)[0] : Object.keys(files).find((k) => k.startsWith(d.file.replace("*", "")));
        if (!name) { bc.ts.print("?FILE NOT FOUND  ERROR"); bc.ts.newline(); }
        else {
          if (d.tape) { bc.ts.print(`FOUND ${name}`); bc.ts.newline(); }
          bc.ts.print("LOADING"); bc.ts.newline();
          bc.basic.prog.clear();
          for (const [n, t] of files[name]) bc.basic.prog.set(n, t);
          bc.state.loaded++;
          bc.state.lines = bc.basic.prog.size;
        }
      }
      d.basic.waiting = false;
    }
    origFrame(now);
    ctx.driveLed?.(!!drive);
  };
  const origBoot = bc.boot.bind(bc);
  bc.boot = () => { bc.cfg.palette = ctx.swap("modulator") === "bw" ? grayPalette(PAL) : PAL; origBoot(); bc.state.border = 14; bc.state.bg = 6; tone(0, 0.01); };
  return bc;
}

const KEY = 0x4a3c31;
function rows() {
  const k = (l, w = 1, bg, fg) => [l, w, bg, fg];
  const F = (l) => k(l, 1.4, "#c9b98f", "#3a2f22");
  return [
    [k("←"), ..."1234567890".split("").map((c) => k(c)), k("+"), k("-"), k("£"), k("HOME"), k("DEL"), k("", 0.5, "#8a7f6c"), F("F1")],
    [k("CTRL", 1.5), ..."QWERTYUIOP".split("").map((c) => k(c)), k("@"), k("*"), k("↑"), k("RESTORE", 1.5), k("", 0.5, "#8a7f6c"), F("F3")],
    [k("STOP", 1), k("LOCK", 1), ..."ASDFGHJKL".split("").map((c) => k(c)), k(":"), k(";"), k("="), k("RETURN", 2), k("", 0.5, "#8a7f6c"), F("F5")],
    [k("C="), k("SHIFT", 1.5), ..."ZXCVBNM".split("").map((c) => k(c)), k(","), k("."), k("/"), k("SHIFT", 1.5), k("↓"), k("→"), k("", 0.5, "#8a7f6c"), F("F7")],
    [k("", 3, "#8a7f6c"), k("", 9), k("", 6.4, "#8a7f6c")],
  ];
}

function build({ scr }) {
  const root = new THREE.Group();
  const parts = {};
  // monitor
  const mon = crtMonitor(scr, { w: 40, h: 33, d: 38, color: 0x7d7062, bezel: 0x2a2622, sw: 29, sh: 21.6, label: "commodore 1702" });
  mon.obj.position.set(0, 0, -30);
  root.add(mon.obj);
  // computer
  const cbody = group();
  const wc = wedgeCase({ w: 40.4, d: 21.6, hb: 6.2, hf: 2.2, hollow: true, color: 0x8f8574, rows: rows(), // shell on the 1 cm tray: 7.2 / 3.2 cm overall
    keyOpts: { unit: 1.9, gap: 0.3, h: 0.9, m: mat(KEY, 0.55), bg: "#4a3c31", fg: "#e9e2d0", font: 24 }, keyZ: -1.2, keyX: -0.8 });
  // the upper shell lifts off; split into lid + base tray
  const tray = group(box(40.4, 1, 21.6, mat(0x8f8574, 0.6), 0, 0.5, 0, 0.5));
  cbody.add(tray);
  const lidPivot = group(wc.obj);
  wc.obj.position.set(0, 0, 10.8); // the shell stands on the tray, it does not sink into it
  lidPivot.position.set(0, 1, -10.8);
  cbody.add(lidPivot);
  wc.keys.traverse((o) => {
    const kk = o.userData.key;
    if (kk == null) return;
    o.userData.key = { RETURN: "Enter", DEL: "Backspace", STOP: "Escape", "": " ", SHIFT: "Shift" }[kk] ?? (kk.length === 1 ? kk : "x" + kk);
  });
  const nm = label("commodore 64", 9, 1.2, { fg: "#e9e2d0", font: "700 40px Arial" });
  nm.rotation.x = -Math.PI / 2 + wc.slope; nm.position.set(-11, 5.9, -8.6);
  wc.obj.add(nm);
  const led = cyl(0.3, 0.2, mat(0x330000, 0.3), 12, 15, 4.2, 9.2);
  wc.obj.add(led);
  cbody.position.set(0, 0, 20);
  root.add(cbody);
  // power switch on the right side
  const sw = group(box(0.8, 1.2, 2.2, mat(0x222222, 0.5), 0, 0, 0, 0.2));
  sw.position.set(20.6, 2.6, 4);
  tag(sw, { action: "power" });
  cbody.add(sw);
  // board
  const b = mainboard(39, 20, [
    { name: "cpu", obj: dip(40, "6510"), x: -4, z: 2 },
    { name: "vic", obj: group(box(6, 1.2, 5, mat(0xb8bcc0, 0.35, 0.7), 0, 0.6, 0, 0.05)), x: 4, z: -4 },
    { name: "sid", obj: dip(28, "SID 6581"), x: -12, z: -4 },
    { name: "kernal", obj: dip(24, "KERNAL"), x: 6, z: 3 },
    { name: "basicrom", obj: dip(24, "BASIC"), x: 6, z: 5.4 },
    { name: "ram", obj: chipRow(8, 16, "4164", 1.3), x: -6, z: 7 },
    { name: "cia", obj: group(dip(40, "CIA 6526"), (() => { const c = dip(40, "CIA 6526"); c.position.z = 2.5; return c; })()), x: -14, z: 4 },
    { name: "pla", obj: dip(28, "PLA"), x: 12, z: 1 },
    { name: "modulator", obj: box(4, 2, 4, mat(0xc0c4c8, 0.35, 0.7), 0, 1, 0, 0.1), x: 16, z: -6 },
  ], parts);
  b.position.set(0, 1, 0);
  cbody.add(b);
  // 1541 drive and datasette
  const drv = floppy525(0xcfc3a6, { w: 20, h: 7.5, d: 30 });
  drv.obj.position.set(36, 0, -8);
  tag(drv.obj, { part: "drive" });
  parts.drive = drv.obj;
  root.add(drv.obj);
  const tape = datasette(0x3a3633);
  tape.position.set(-36, 0, 18);
  root.add(tape);

  // cables (Kaan, 2026-12-11; the ports sit on the bottom tray, so the top shell lifts off without touching them): monitor, 1541 (serial) and datasette into the back of the C64
  { const mb = new THREE.Box3().setFromObject(mon.obj);
    root.add(cable({ obj: mon.obj, side: "right", fx: 0.85, fy: 0.1 }, { obj: tray, side: "back", fx: 0.55, fy: 0.5 }, { r: 0.28, via: [[mb.max.x + 3, mb.max.z + 3]] })); }
  root.add(cable({ obj: drv.obj, side: "left", fx: 0.6, fy: 0.25 }, { obj: tray, side: "back", fx: 0.75, fy: 0.5 }, { r: 0.25 }));
  root.add(cable({ obj: tape, side: "back", fx: 0.6, fy: 0.3 }, { obj: tray, side: "back", fx: 0.15, fy: 0.5 }, { r: 0.2 }));
  return {
    root, parts, screen: mon.screen, power: sw,
    _m: tag(mon.power, { action: "power" }),
    lid: (p) => { lidPivot.rotation.x = -p * 1.5; }, // nearly upright: further, its back edge would swing down onto the plugs
    onPower: (on) => { ledOn(led, on); },
    driveLed: (on) => ledOn(drv.led, on, 0xff3020),
  };
}

const dev = {
  screen: { w: 384 * S, h: 272 * S, size: [29, 21.6] },
  build: (o) => { const r = build(o); dev._b = r; return r; },
  createOS: (ctx) => { ctx.driveLed = (on) => dev._b?.driveLed(on); return createOS(ctx); },
  panel: emuCpuPanel,
  simNote: "Görsel simülasyon: açılış ekranı, renkler, READY. istemi, hata mesajları ve disket komutları aslına göre canlandırıldı. BASIC'i yazdığımız bir yorumlayıcı çalıştırır. POKE ile yazılıp <b>SYS</b> ile çalıştırılan makine kodu ise gerçek emülasyondur: müzenin kendi 6502 çekirdeği baytları komut komut yürütür; JSR $FFD2 (CHROUT) gibi KERNAL giriş noktaları aynı işi yapan küçük tuzaklardır. Çerçeve ($D020), zemin ($D021) ve ekran belleği ($0400) makine kodundan da değişir.",
  simNoteEn: "Visual simulation: the start-up screen, colours, the READY. prompt, error messages and disk commands are recreated to match the original. BASIC runs on an interpreter we wrote. Machine code you POKE and start with <b>SYS</b> is real emulation: the museum's own 6502 core runs the bytes instruction by instruction; KERNAL entry points such as JSR $FFD2 (CHROUT) are small traps that do the same job. The border ($D020), background ($D021) and screen memory ($0400) also change from machine code.",
  views: {
    genel: { pos: [40, 62, 110], target: [0, 10, 0] },
    ekran: { pos: [0, 21, 34], target: [0, 18.5, -12] },
    ic: { pos: [0, 42, 44], target: [0, 0, 18] },
  },
  spotBase: [-40, 40],
  special: [["RUN/STOP", "Escape"], ['"', '"'], [":", ":"], [";", ";"], ["$", "$"], ["*", "*"], [",", ","]],
  tour: [
    { part: "cpu", name: "İşlemci: MOS 6510", t: "6502'nin bir türevi, yaklaşık 1 MHz. Bellek yönetimi için fazladan bir giriş-çıkış kapısı var.", like: "Aşçı.", out: "İşlemci yok: ekran siyah kalır.", effect: "dead" },
    { part: "vic", name: "VIC-II (görüntü yongası)", t: "Ekranı, 16 rengi ve hareketli 'sprite' resimleri çizer. Isınmasın diye metal kalkanın altında.", like: "Ressam.", out: "VIC-II yok: bilgisayar çalışır ama görüntü çıkmaz.", effect: "noScreen" },
    { part: "sid", name: "SID 6581 (ses yongası)", t: "3 sesli bir sentezleyici. C64 müzikleri bugün bile dinleniyor.", like: "Üç kişilik bir orkestra.", out: "SID yok: her şey çalışır, sadece ses çıkmaz." },
    { part: "kernal", name: "KERNAL ROM", t: "Açılışı, ekranı, klavyeyi ve disket iletişimini yöneten kalıcı program.", like: "Binanın kapıcısı.", out: "KERNAL yok: açılış yapılamaz, ekran boş kalır.", effect: "dead" },
    { part: "basicrom", name: "BASIC ROM", t: "READY. yazısından sonra komutlarını anlayan BASIC burada yazılı.", like: "Tercüman.", out: "BASIC ROM yok: KERNAL BASIC'i başlatamaz, ekran boş kalır.", effect: "dead" },
    { part: "ram", name: "Bellek: 8 × 4164 (64 KB)", t: "Programın, değişkenlerin ve ekran görüntüsü burada. Adını bu 64 KB'tan alır.", like: "Çalışma masası.", out: "Bellek yok: açılmaz.", effect: "dead" },
    { part: "cia", name: "CIA 6526 (×2)", t: "Klavyeyi, joystick girişlerini, saati ve disket hattını yönetir.", like: "Santral memuru.", out: "CIA yok: klavye okunmaz.", effect: "noKeys" },
    { part: "pla", name: "PLA", t: "İşlemcinin hangi adreste ROM'u, hangi adreste RAM'i göreceğine karar verir. En çok bozulan parçalardandır.", like: "Trafik polisi.", out: "PLA yok: işlemci belleği bulamaz, siyah ekran.", effect: "dead" },
    { part: "modulator", name: "RF modülatör", t: "Görüntüyü televizyon sinyaline çevirir. Monitör için ayrıca renk ve parlaklık çıkışı da var.", like: "Tercüman.", out: "Modülatör yok: monitöre görüntü gitmez.", effect: "noScreen",
      swap: [
        { id: "color", name: "Renkli TV ya da monitör", t: "16 renk: mavi ekran, açık mavi yazı." },
        { id: "bw", name: "Siyah-beyaz TV", t: "Pek çok çocuk C64'ü evdeki eski siyah-beyaz televizyona bağlardı. 16 renk gri tonlarına döner." },
      ] },
    { part: "drive", name: "1541 disket sürücüsü", t: "Kendi işlemcisi olan akıllı bir sürücü: 170 KB'lık 5,25 inç disketleri okur. Yavaşlığıyla ünlüdür.", like: "Kendi aşçısı olan kiler.", out: "Sürücü yok: LOAD \"*\",8 yazınca ?DEVICE NOT PRESENT hatası alırsın.",
      swap: [
        { id: "1541", name: "1541 (yalın)", t: "LOAD \"*\",8 yaklaşık 2,5 saniye sürer (gerçekte daha da uzun: 1541 saniyede yaklaşık 400 bayt aktarır)." },
        { id: "fast", name: "1541 + hızlı yükleme kartuşu", t: "Kartuş, bilgisayarla sürücü arasındaki aktarımı yazılımla hızlandırır: yükleme yaklaşık 5 kat kısalır." },
        { id: "tape", name: "Datasette (kaset)", t: "Disket yerine kaset: LOAD yazınca PRESS PLAY ON TAPE, sonra uzun bir bekleme. ,8 ile disket istersen ?DEVICE NOT PRESENT." },
      ] },
  ],
  firstSteps: [
    { t: "Açma düğmesi kasanın <b>sağ yanında</b>. Ona ya da <b>Aç</b>'a bas.", target: "power", check: (S) => S.on },
    { t: "Mavi ekranda <b>READY.</b> yazısı ve yanıp sönen imleç: C64 komut bekliyor.", target: "screen", ack: "Gördüm" },
  ],
  lessons: [
    { title: "İlk komutlar", steps: [
      { t: 'Yaz: <code>PRINT "MERHABA"</code> ve <b>Enter</b> (C64\'te adı RETURN).', type: 'PRINT "MERHABA"\n', check: (S) => S.printed.some((p) => p.includes("MERHABA")) },
      { t: "Hesap: <code>PRINT 7*6</code>", type: "PRINT 7*6\n", check: (S) => S.printed.some((p) => p.trim() === "42"), why: "Sayıların önünde bir boşluk görürsün: o boşluk artı işaretinin yeri." },
      { t: "Hata yap: <code>PRIMT 1</code> yaz. ?SYNTAX ERROR çıkacak.", type: "PRIMT 1\n", check: (S) => S.errors >= 1, why: "C64 yanlış yazılmış komutu anlamaz ve SYNTAX ERROR der. Korkma, hiçbir şey bozulmaz." },
    ] },
    { title: "İlk program", steps: [
      { t: 'Yaz: <code>10 PRINT "DUNYA ";</code>', type: '10 PRINT "DUNYA ";\n', check: (S) => S.lines >= 1, why: "Sondaki ; bir sonraki yazının aynı satırda devam etmesini sağlar." },
      { t: "Yaz: <code>20 GOTO 10</code>", type: "20 GOTO 10\n", check: (S) => S.lines >= 2 },
      { t: "<code>RUN</code> ile çalıştır.", type: "RUN\n", check: (S) => S.ran >= 1 },
      { t: "Durdur: <b>RUN/STOP</b> (Esc ya da alttaki düğme). Ekranda BREAK IN 10 yazar.", check: (S) => S.breaks >= 1, doIt: (os) => os.key({ key: "Escape", ctrl: false, alt: false, shift: false }) },
      { t: "Programı gör: <code>LIST</code>", type: "LIST\n", check: (S) => S.listed >= 1 },
    ] },
    { title: "Renkler: POKE", steps: [
      { t: "Çerçeveyi siyah yap: <code>POKE 53280,0</code>", type: "POKE 53280,0\n", check: (S) => S.border === 0, why: "POKE belleğe doğrudan bir sayı yazar. 53280 adresi VIC-II yongasının çerçeve rengi kutusudur." },
      { t: "Zemini siyah yap: <code>POKE 53281,0</code>", type: "POKE 53281,0\n", check: (S) => S.bg === 0 },
      { t: "Geri al: <code>POKE 53280,14: POKE 53281,6</code>", type: "POKE 53280,14: POKE 53281,6\n", check: (S) => S.bg === 6 && S.border === 14 },
    ] },
    { title: "Disket", steps: [
      { t: 'Disketin içindekileri gör: <code>LOAD "$",8</code> (8 = disket sürücüsü)', type: 'LOAD "$",8\n', check: (S) => S.dir >= 1, why: "Dolar işareti disketin içerik listesini bir program gibi yükler." },
      { t: "Listeyi gör: <code>LIST</code>", type: "LIST\n", check: (S) => S.listed >= 1 && S.dir >= 1 },
      { t: 'İlk programı yükle: <code>LOAD "*",8</code>', type: 'LOAD "*",8\n', check: (S) => S.loaded >= 1 },
      { t: "Çalıştır: <code>RUN</code>", type: "RUN\n", check: (S) => S.ran >= 1 && S.loaded >= 1 },
      { t: 'Kendi programını kaydet: <code>SAVE "BENIM",8</code>', type: 'SAVE "BENIM",8\n', check: (S) => S.saved >= 1 },
    ] },
    { title: "Makine dili: SYS ve 6502", steps: [
      { t: "Önce eski programı sil (<code>NEW</code>), sonra yükleyiciyi yaz: <code>10 FOR I=0 TO 10: READ B: POKE 49152+I,B: NEXT</code>", type: "NEW\n10 FOR I=0 TO 10: READ B: POKE 49152+I,B: NEXT\n", check: (S, os) => /POKE\s*49152/.test(os.basic?.prog.get(10) || "") && !os.basic.prog.has(30),
        why: "49152 ($C000), C64'te BASIC'in kullanmadığı 4 KB'lık boş alanın başı. Makine kodu çoğunlukla buraya konurdu." },
      { t: "Baytlar: <code>20 DATA 169,1,141,32,208,169,65,32,210,255,96</code>", type: "20 DATA 169,1,141,32,208,169,65,32,210,255,96\n", check: (S, os) => /^\s*DATA\s*169/.test(os.basic?.prog.get(20) || ""),
        why: "169,1 = LDA #1 (beyaz). 141,32,208 = STA $D020 (çerçeve rengi yazmacı). 169,65 = LDA #65 ('A'). 32,210,255 = JSR $FFD2 (KERNAL'ın karakter basma yordamı, CHROUT). 96 = RTS." },
      { t: "Belleğe yükle: <code>RUN</code>", type: "RUN\n", check: (S, os) => [169, 1, 141, 32, 208, 169, 65, 32, 210, 255, 96].every((b, i) => os.sys.peek(49152 + i) === b) },
      { t: "Çalıştır: <code>SYS 49152</code>. Çerçeve beyaz olur ve <b>A</b> yazılır.", type: "SYS 49152\n", check: (S) => S.sys >= 1 && S.border === 1,
        why: "SYS işlemciyi o adrese gönderir; RTS ile BASIC'e dönülür. Çerçeveyi bu kez BASIC'in POKE'u değil, 6502'nin STA komutu değiştirdi." },
      { t: "Ekran belleğine yaz: <code>POKE 1524,1</code>. Ekranın ortasında <b>A</b> belirir (ekran kodu 1 = A).", type: "POKE 1524,1\n", check: (S, os) => os.sys.peek(1524) === 1,
        why: "Ekran belleği 1024'te başlar, 40 × 25 hücredir: 1024 + 12 × 40 + 20 = 1524. Ekran kodları ASCII'den farklıdır: 1 = A, 2 = B." },
      { t: "Üst çubukta <b>CPU penceresi</b>'ni aç ve <b>Tek komut</b> ile rutini adım adım yürüt.", check: (S, os) => os.sys.st.steps >= 3,
        doIt: (os) => { for (let i = 0; i < 3; i++) os.sys.host.step(); },
        why: "C64'ün işlemcisi 6510, 6502'nin bir çeşidi: aynı komutlar. Saniyede yaklaşık 1 milyon çevrim çalışır." },
    ], recap: "Commodore oyunlarının çoğu makine diliyle yazılırdı: BASIC'ten SYS ile başlatılırlardı." },
  ],
};
dev.lessons.push(asmLesson("6502")); // plan F5.5
export default dev;
