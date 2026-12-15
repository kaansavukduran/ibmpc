// Sinclair ZX Spectrum 48K (1982) on a small portable TV, with a cassette recorder.
import { THREE, M, mat, box, cyl, group, label, paint, board, dip, keyRows, screenSurface, tag, tube } from "../kit3d.js";
import { Basic } from "../kits/basic.js";
import { TextScreen, drawText } from "../kits/textscreen.js";
import { tone, noise } from "../kits/sound.js";
import "@fontsource/press-start-2p/400.css";
import { grayPalette } from "../kits/gray.js";
import { z80Machine } from "../kits/zxcode.js";
import { emuCpuPanel } from "../kits/emupanel.js";
import { asmLesson } from "../kits/asmlesson.js";

const COLOR = ["#000000", "#0000d7", "#d70000", "#d700d7", "#00d700", "#00d7d7", "#d7d700", "#d7d7d7",
  "#000000", "#0000ff", "#ff0000", "#ff00ff", "#00ff00", "#00ffff", "#ffff00", "#ffffff"];
const PAL = [...COLOR]; // swapped to greys on a black-and-white TV (part lab)
const S = 2; // canvas pixels per Spectrum pixel
const BX = 32 * S, BY = 24 * S, CW = 8 * S;

function specNum(n) {
  if (Number.isInteger(n) && Math.abs(n) < 1e9) return String(n);
  let s = String(parseFloat(n.toPrecision(8)));
  if (/e/.test(s)) s = s.toUpperCase().replace(/E(\d)/, "E+$1");
  return s;
}

const REPORT = {
  SN: "C Nonsense in BASIC", UL: "N Statement lost", NF: "1 NEXT without FOR", RG: "7 RETURN without GOSUB",
  OD: "E Out of DATA", FC: "A Invalid argument", OV: "6 Number too big", DZ: "6 Number too big", TM: "C Nonsense in BASIC",
  BS: "3 Subscript wrong", VN: "2 Variable not found", OM: "4 Out of memory",
};

// A tiny program on the "tape", our own demo.
const TAPE = { name: "RENKLER", lines: [
  [10, 'BORDER 1: PAPER 7: INK 0: CLS'],
  [20, 'PRINT AT 2,6;"MERHABA SPECTRUM!"'],
  [30, 'FOR I=0 TO 7'],
  [40, 'BORDER I: BEEP 0.05,I*2'],
  [50, 'PRINT AT 6+I,4;"RENK ";I'],
  [60, 'NEXT I'],
  [70, 'PRINT AT 18,2;"BITTI. LIST YAZ, KODU GOR."'],
] };

class SpectrumOS {
  constructor(ctx) {
    this.ctx = ctx;
    this.up = new TextScreen(32, 22, 0, 7);
    this.state = { started: false, printed: [], lines: 0, ran: 0, breaks: 0, border: 7, beeps: 0, loaded: 0, saved: 0, errors: 0, typed: [], usr: 0 };
    const self = this;
    this.io = {
      print: (s) => { self.up.print(s); self.state.printed.push(String(s)); if (self.state.printed.length > 60) self.state.printed.shift(); },
      newline: () => self.up.newline(),
      cls: () => { self.up.fg = self.ink; self.up.bg = self.paper; self.up.cls(); },
      col: () => self.up.cx,
      inkey: () => self.keys.shift() ?? "",
      input: (prompt, cb) => { self.inputPrompt = prompt.replace(/\? $/, ""); self.inputCb = cb; self.edit = ""; },
      cmd: (name, args) => self.cmd(name, args),
      // plan F4.4: POKE/PEEK reach 48 KB of RAM (16 KB on the 16K model) and USR runs a real Z80 core
      peek: (a) => self.zx.peek(a),
      usr: (a) => { self.state.usr++; return self.zx.usr(a); },
    };
    // RST $10 is the ROM's print routine: the character in A goes to the screen
    this.zx = z80Machine({ ramStart: 16384, ramTop: () => (self.ctx.missing("ramUpper") || self.ctx.swap?.("ramUpper") === "16" ? 32767 : 65535),
      traps: { 0x10: (c) => { if (c.A === 13) self.io.newline(); else if (c.A >= 32 && c.A < 128) self.io.print(String.fromCharCode(c.A)); } } });
    this.cpuKind = "z80";
    // assembly box of the CPU window (plan F5.4): Run is PRINT USR from the window, then the usual report
    this.asm = {
      kind: "z80", org: 32768,
      load: (a, v) => { self.zx.poke(a, v); return a >= 16384 && self.zx.peek(a) === (v & 0xff); },
      run: (a) => { self.state.usr++; self.zx.usr(a); self.report("0 OK, 0:1"); },
      setPC: (a) => { self.zx.st.start = a; self.zx.st.stepping = false; self.zx.cpu.PC = a; },
    };
    this.emuHost = () => self.zx.host;
    this.basic = new Basic(this.io, {
      trueVal: 1, zone: 16, loose: true, undefinedVarError: true, inputMark: "", sinclair: true,
      // about 41 KB for BASIC on a 48K machine, under 9 KB on a 16K one (the screen alone takes 6.75 KB)
      get free() { return self.ctx.missing("ramUpper") || self.ctx.swap?.("ramUpper") === "16" ? 8900 : 41500; },
      numFmt: specNum,
      listLine: (n, t) => `${String(n).padStart(4)} ${t}`,
      onError: (b, code, line, pc) => { self.state.errors++; self.report(`${REPORT[code] || REPORT.SN}, ${line ?? 0}:${pc?.si || 1}`); },
      onBreak: (b, line, stop) => { self.state.breaks++; self.report(`${stop ? "9 STOP statement" : "L BREAK into program"}, ${line ?? 0}:${b.pc?.si || 1}`); },
      onFinish: (b, line, pc) => self.report(`0 OK, ${line ?? 0}:${pc?.si || 1}`),
      onProgramChange: () => { self.state.lines = self.basic.prog.size; self.autoList(); },
      onRun: () => { self.state.ran++; self.io.cls(); },
    });
    // PRINT AT y,x; support
    const origPrint = this.basic.print.bind(this.basic);
    this.basic.print = function () {
      const pk = this.peek();
      if (pk && pk.k === "id" && pk.v === "AT") {
        this.next();
        const y = Math.floor(this.expr()); this.expectOp(",");
        const x = Math.floor(this.expr());
        if (y < 0 || y > 21 || x < 0 || x > 31) throw Object.assign(new Error("B"), { code: "FC" });
        self.up.cy = y; self.up.cx = x;
        if (this.isOp(";") || this.isOp(",")) this.next();
      }
      return origPrint();
    };
    this.keys = [];
  }
  get missing() { return this.ctx.missing; }
  boot() {
    PAL.splice(0, 16, ...(this.ctx.swap("modulator") === "bw" ? grayPalette(COLOR) : COLOR));
    this.paper = 7; this.ink = 0; this.border = 7;
    this.state.border = 7;
    this.up.fg = 0; this.up.bg = 7;
    this.up.cls();
    this.basic.prog.clear(); this.basic.reset();
    this.zx.reset();
    this.mode = "copyright";
    this.edit = ""; this.rep = null; this.inputCb = null; this.loading = null;
    this.bootAt = performance.now();
    this.ctx.setStatus("Açık · bir tuşa bas");
  }
  off() { this.mode = "off"; }
  report(t) { this.rep = t; this.mode = "report"; }
  autoList() {
    this.up.fg = this.ink; this.up.bg = this.paper; this.up.cls();
    for (const n of this.basic.lines()) { this.up.print(`${String(n).padStart(4)} ${this.basic.prog.get(n)}`); this.up.newline(); }
  }
  cmd(name, a) {
    const n = (i) => Math.floor(Number(a[i]) || 0);
    if (name === "BORDER") { this.border = n(0) & 7; this.state.border = this.border; }
    else if (name === "PAPER") { this.paper = n(0) & 7; this.up.bg = this.paper; }
    else if (name === "INK") { this.ink = n(0) & 7; this.up.fg = this.ink; }
    else if (name === "BEEP") {
      this.state.beeps++;
      const dur = Math.max(0.02, Math.min(3, Number(a[0]) || 0.1));
      tone(261.63 * 2 ** ((Number(a[1]) || 0) / 12), dur);
      this.basic.waiting = true;
      setTimeout(() => (this.basic.waiting = false), dur * 1000);
      return "wait";
    } else if (name === "PAUSE") {
      this.basic.waiting = true;
      const frames = n(0) || 50;
      setTimeout(() => (this.basic.waiting = false), Math.min(frames, 500) * 20);
      return "wait";
    } else if (name === "LOAD") return this.tape("load", a[0] || "");
    else if (name === "SAVE") return this.tape("save", a[0] || "PROGRAM");
    else if (name === "POKE") this.zx.poke(n(0) & 0xffff, n(1));
    else if (name === "PLOT") return;
  }
  tape(kind, name) {
    this.loading = { kind, name, t0: performance.now(), dur: kind === "load" ? 7000 : 5000 };
    this.basic.waiting = true;
    this.ctx.setStatus(kind === "load" ? "Kasetten yükleniyor…" : "Kasete kaydediliyor…");
    return "wait";
  }
  tapeDone() {
    const L = this.loading;
    this.loading = null;
    this.border = this.state.border;
    if (L.kind === "load") {
      this.basic.prog.clear();
      const saved = this.ctx.store.get("kaset", null);
      const src = L.name && saved && saved.name === L.name.toUpperCase() ? saved : (!L.name && saved && Math.random() < 0) ? saved : TAPE;
      for (const [n, t] of src.lines) this.basic.prog.set(n, t);
      this.state.lines = this.basic.prog.size;
      this.state.loaded++;
      this.up.cls();
      this.up.print(`Program: ${src.name}`); this.up.newline();
    } else {
      this.ctx.store.set("kaset", { name: String(L.name).toUpperCase(), lines: [...this.basic.prog.entries()] });
      this.state.saved++;
    }
    this.basic.waiting = false;
    this.basic.running = false;
    this.report("0 OK, 0:1");
    this.ctx.setStatus("Açık");
  }
  key(k) {
    if (this.mode === "off") return false;
    if (this.missing("membrane")) return true;
    tone(1200, 0.004, { vol: 0.02 });
    if (this.mode === "copyright") {
      if (performance.now() - this.bootAt < 1200) return true;
      this.mode = "edit"; this.state.started = true; this.up.cls(); this.ctx.setStatus("Açık · K imleci: komut bekliyor");
      return true;
    }
    const b = this.basic;
    const brk = k.key === "Escape" || (k.ctrl && /^[cC]$/.test(k.key)) || (k.shift && k.key === " " && b.running);
    if (brk && (b.running || this.inputCb || this.loading)) {
      if (this.loading) { this.loading = null; this.border = this.state.border; b.waiting = false; }
      this.inputCb = null; this.keys.length = 0;
      b.running = true; b.breakIn();
      return true;
    }
    // Program ya da kaset meşgulken basılan tuşlar sıraya girer, hazır olunca yazılır.
    if ((b.running || (this.keys.length && !k.replay)) && !this.inputCb) {
      if (k.key.length === 1) this.keys.push(k.key.toUpperCase());
      if (k.key === "Enter") this.keys.push("\r");
      return true;
    }
    if (this.mode === "report") { this.mode = "edit"; if (k.key === "Enter") return true; }
    if (k.key === "Enter") {
      const line = this.edit;
      this.edit = "";
      if (this.inputCb) { const cb = this.inputCb; this.inputCb = null; this.inputPrompt = ""; cb(line); return true; }
      this.state.typed.push(line.trim().toUpperCase());
      const isProg = /^\s*\d/.test(line);
      const runNow = b.enter(line);
      if (!isProg && runNow && /^\s*(RUN|CLS)/i.test(line) === false && !/^\s*LIST/i.test(line)) {
        // direct commands print from the top of a cleared screen, like the real machine
        if (!/^\s*(BORDER|PAPER|INK|BEEP|LOAD|SAVE|GO ?TO|NEW)/i.test(line)) { this.up.fg = this.ink; this.up.bg = this.paper; this.up.cls(); }
      }
      if (/^\s*LIST/i.test(line)) { this.up.fg = this.ink; this.up.bg = this.paper; this.up.cls(); }
      return true;
    }
    if (k.key === "Backspace") { this.edit = this.edit.slice(0, -1); return true; }
    if (k.key.length !== 1 || k.ctrl || k.alt) return false;
    let ch = k.key.replace(/[ıİ]/g, "I").replace(/[şŞ]/g, "S").replace(/[ğĞ]/g, "G").replace(/[üÜ]/g, "U").replace(/[öÖ]/g, "O").replace(/[çÇ]/g, "C");
    if (ch.charCodeAt(0) > 126) return true;
    // outside quotes the Spectrum shows keywords and letters in capitals
    const inQuote = (this.edit.match(/"/g) || []).length % 2 === 1;
    if (!inQuote) ch = ch.toUpperCase();
    if (this.edit.length < 90) this.edit += ch;
    return true;
  }
  frame(now) {
    const { g, W, H } = this.ctx;
    const b = this.basic;
    if (this.loading) {
      if (now - this.loading.t0 > this.loading.dur) this.tapeDone();
      else if (Math.random() < 0.3) noise(0.03, 0.015);
    } else if (b.running && !this.inputCb) b.step(300);
    else if (!b.running && !this.inputCb && this.keys.length && this.mode !== "copyright") {
      const q = this.keys.splice(0, 80);
      this.keys.length = 0;
      for (const ch of q) this.key({ key: ch === "\r" ? "Enter" : ch, replay: true });
    }
    // border (tape stripes while loading)
    if (this.loading) {
      const t = now - this.loading.t0;
      const pilot = t < 2200;
      const h = pilot ? 14 : 4;
      for (let y = 0; y < H; y += h) {
        const on = Math.floor((y + now * (pilot ? 0.9 : 3.1)) / h) % 2;
        g.fillStyle = pilot ? (on ? PAL[2] : PAL[5]) : on ? PAL[1] : PAL[6];
        g.fillRect(0, y, W, h);
      }
    } else {
      g.fillStyle = PAL[this.border ?? 7];
      g.fillRect(0, 0, W, H);
    }
    g.fillStyle = PAL[this.paper ?? 7];
    g.fillRect(BX, BY, 256 * S, 192 * S);
    const font = `${CW}px "Press Start 2P", monospace`;
    if (this.mode === "copyright") {
      g.font = font; g.textBaseline = "top"; g.fillStyle = PAL[0];
      g.fillText("© 1982 Sinclair Research Ltd", BX, BY + 23 * CW);
      return;
    }
    drawText(g, this.up, PAL, { x: BX, y: BY, cw: CW, ch: CW, font });
    // lower screen: edit line, input or report
    g.font = font; g.textBaseline = "top";
    const ly = BY + 23 * CW;
    const blink = Math.floor(now / 320) % 2 === 0;
    if (this.mode === "report" && !b.running) {
      g.fillStyle = PAL[0];
      g.fillText(this.rep.slice(0, 32), BX, ly);
    } else if (!b.running || this.inputCb) {
      const txt = (this.inputCb ? this.inputPrompt : "") + this.edit;
      const rows = [];
      for (let i = 0; i < txt.length + 1; i += 32) rows.push(txt.slice(i, i + 32));
      const y0 = BY + (24 - rows.length) * CW;
      g.fillStyle = PAL[0];
      rows.forEach((r, i) => g.fillText(r, BX, y0 + i * CW));
      // K cursor at the start of a statement, L after
      const trimmed = this.edit.replace(/^\s*\d+\s*/, "");
      const inQuote = (this.edit.match(/"/g) || []).length % 2 === 1;
      const kMode = !this.inputCb && !inQuote && (/(^|:|THEN\s*)$/i.test(trimmed) || !trimmed.length);
      const cx = txt.length % 32, cy = y0 + Math.floor(txt.length / 32) * CW;
      g.fillStyle = blink ? PAL[0] : PAL[7];
      g.fillRect(BX + cx * CW, cy, CW, CW);
      g.fillStyle = blink ? PAL[7] : PAL[0];
      g.fillText(kMode ? "K" : "L", BX + cx * CW, cy);
    }
  }
}

function build({ scr }) {
  const root = new THREE.Group();
  const parts = {};
  // ===== portable TV =====
  const tvShell = mat(0x2b2b2e, 0.55);
  const tv = group();
  tv.add(box(44, 34, 32, tvShell, 0, 17, 0, 2));
  tv.add(box(38, 29, 4, mat(0x1c1c1e, 0.6), -2, 18.5, 14.5, 1.2)); // bezel
  const screen = screenSurface(30, 22.5, scr, { kind: "crt" });
  screen.mesh.position.set(-3.5, 18.5, 16.6);
  tv.add(screen.mesh);
  tv.add(box(4, 22, 1, mat(0x161616, 0.7), 16.5, 18, 16.4, 0.4)); // control strip
  for (let i = 0; i < 3; i++) { const k = cyl(1, 1.4, mat(0x8a8a8a, 0.4, 0.5), 20, 16.5, 25 - i * 5, 17.2); k.rotation.x = Math.PI / 2; tv.add(k); }
  const tvPower = cyl(0.9, 1.2, M.red, 20, 16.5, 9.5, 17.2); tvPower.rotation.x = Math.PI / 2;
  tv.add(tvPower);
  tv.add(tube([[0, 33, 0], [6, 40, 0], [12, 48, -2]], 0.3, mat(0xaaaaaa, 0.3, 0.8))); // antenna
  tv.add(tube([[0, 33, 0], [-6, 41, -1], [-13, 49, -3]], 0.3, mat(0xaaaaaa, 0.3, 0.8)));
  tv.position.set(-4, 0, -26);
  root.add(tv);

  // ===== the Spectrum =====
  const spec = group();
  spec.position.set(-2, 0, 22);
  // base (bottom half) and top case (lid with the keyboard) hinge at the back
  const baseM = mat(0x111111, 0.6);
  spec.add(box(23.3, 0.3, 14.4, baseM, 0, 0.15, 0, 0.3), box(23.3, 1.4, 0.3, baseM, 0, 0.7, 7.05, 0.1), box(23.3, 1.4, 0.3, baseM, 0, 0.7, -7.05, 0.1),
    box(0.3, 1.4, 14.4, baseM, 11.5, 0.7, 0, 0.1), box(0.3, 1.4, 14.4, baseM, -11.5, 0.7, 0, 0.1));
  const lid = group();
  const lidPivot = group(lid);
  lidPivot.position.set(0, 1.4, -7.2);
  lid.position.set(0, 0, 7.2);
  // wedge-shaped top: thicker at the back. A hollow shell (sloped skin + walls), not a solid wedge: the regulator,
  // modulator and jacks stand up under it (Kaan, 2026-12-11: watch for parts passing into each other)
  const topM = mat(0x161616, 0.5);
  const wedge = (w, x) => {
    const g = new THREE.BoxGeometry(w, 1.6, 14.4), pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) if (pos.getY(i) > 0 && pos.getZ(i) > 0) pos.setY(i, pos.getY(i) - 0.9);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, topM); m.position.set(x, 0.8, 0); m.castShadow = true; return m;
  };
  const SL = Math.atan2(0.9, 14.4), skin = box(23.3, 0.25, 14.43, topM, 0, 1.15 - 0.125 / Math.cos(SL), 0, 0.05);
  skin.rotation.x = SL;
  const top = group(skin, wedge(0.3, 11.5), wedge(0.3, -11.5), box(22.7, 0.7, 0.3, topM, 0, 0.35, 7.05, 0.05), box(22.7, 1.6, 0.3, topM, 0, 0.8, -7.05, 0.05));
  lid.add(top);
  // metal keyboard plate
  const plate = box(21.6, 0.1, 8.4, mat(0x2a2a2c, 0.35, 0.6), 0, 1.25, 1.2, 0.1);
  plate.rotation.x = 0.065;
  lid.add(plate);
  const ROWS = [
    ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"],
    ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"],
    ["A", "S", "D", "F", "G", "H", "J", "K", "L", "ENTER"],
    ["CAPS", "Z", "X", "C", "V", "B", "N", "M", "SYM", "SPACE"],
  ].map((r) => r.map((k) => [k, 1]));
  const keys = keyRows(ROWS, { unit: 1.95, gap: 0.45, h: 0.55, m: mat(0x8d8d90, 0.85), bg: "#8d8d90", fg: "#f2f2f2", font: 34 });
  keys.position.set(0, 1.35, -1.9);
  keys.rotation.x = 0.065;
  keys.traverse((o) => {
    const kk = o.userData.key;
    if (kk) o.userData.key = kk === "ENTER" ? "Enter" : kk === "SPACE" ? " " : kk === "CAPS" ? "Shift" : kk === "SYM" ? "Alt" : kk;
  });
  lid.add(keys);
  // rainbow stripe and name
  const rb = paint(256, 64, (g2) => {
    ["#d70000", "#d7d700", "#00d700", "#00d7d7"].forEach((c, i) => {
      g2.fillStyle = c; g2.beginPath(); g2.moveTo(80 + i * 34, 64); g2.lineTo(120 + i * 34, 0); g2.lineTo(148 + i * 34, 0); g2.lineTo(108 + i * 34, 64); g2.fill();
    });
  });
  const stripe = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.5), new THREE.MeshStandardMaterial({ map: rb, transparent: true }));
  stripe.rotation.x = -Math.PI / 2 + 0.065; stripe.position.set(7.5, 1.32, 5.9);
  lid.add(stripe);
  const nm = label("ZX Spectrum", 7, 1.1, { fg: "#e8e8e8", font: "italic 700 40px Arial" });
  nm.rotation.x = -Math.PI / 2 + 0.065; nm.position.set(6.2, 1.32, -5.5);
  lid.add(nm);
  const sin = label("sinclair", 4.5, 1, { fg: "#e8e8e8", font: "700 40px Arial" });
  sin.rotation.x = -Math.PI / 2 + 0.065; sin.position.set(-8, 1.32, -5.5);
  lid.add(sin);
  spec.add(lidPivot);

  // ===== inside: the main board =====
  const pcb = board(21.5, 12.8, { m: M.pcb, chips: 0 });
  pcb.position.set(0, 0.25, 0);
  spec.add(pcb);
  const mk = (name, obj, x, z) => { obj.position.set(x, 0.42, z); tag(obj, { part: name }); parts[name] = obj; pcb.add(obj); return obj; };
  mk("cpu", dip(40, "Z80A"), -1.5, -2.5);
  mk("ula", group(box(3.2, 0.5, 3.2, M.chip, 0, 0.25, 0, 0.1), label("ULA", 2, 0.8, { fg: "#ccc", font: "700 40px monospace" })), 4, -3.3); // clear of the membrane connector
  parts.ula.children[1].rotation.x = -Math.PI / 2; parts.ula.children[1].position.y = 0.51;
  mk("rom", dip(28, "ROM 16K"), -1.5, 0.2);
  const ramL = group(); for (let i = 0; i < 8; i++) { const c = dip(16, "4116"); c.position.set(-6 + i * 1.5, 0, 0); c.rotation.y = Math.PI / 2; ramL.add(c); }
  mk("ram", ramL, -1, 3.6);
  const ramU = group(); for (let i = 0; i < 8; i++) { const c = dip(16, "4532"); c.position.set(-6 + i * 1.5, 0, 0); c.rotation.y = Math.PI / 2; ramU.add(c); }
  mk("ramUpper", ramU, -1, 5.8);
  ramU.position.z = 5.6; ramU.scale.set(1, 1, 0.8);
  mk("modulator", group(box(3, 1.6, 2.6, mat(0xc0c4c8, 0.35, 0.7), 0, 0.8, 0, 0.1), cyl(0.35, 1.2, M.steel, 12, 0, 0.8, -1.6)), 8.6, -4.6);
  parts.modulator.children[1].rotation.x = Math.PI / 2;
  mk("regulator", group(box(2.2, 1.4, 0.4, mat(0x707478, 0.4, 0.7), 0, 0.7, 0, 0.05), box(1, 0.8, 0.45, M.chip, 0, 0.6, 0.3, 0.05)), -8.6, 2);
  const mem = group(box(9, 0.08, 1.2, mat(0x6a5a3a, 0.6), 0, 0.05, 0, 0.02), box(9, 0.04, 1.2, mat(0x2a2a2a, 0.6), 0, 0.12, 0, 0.02));
  mk("membrane", mem, 0, -5.6);
  mk("edge", box(7, 0.3, 0.6, M.gold, 0, 0.1, 0, 0.02), -4, 6.6);
  mk("jacks", group(cyl(0.45, 1, M.black, 16, -0.8, 0.5, 0), cyl(0.45, 1, M.black, 16, 0.8, 0.5, 0)), 9, 1.2);
  root.add(spec);
  tag(top, { action: "lid" });

  // ===== cassette recorder =====
  const rec = group(box(15, 4.4, 23, mat(0x3a3530, 0.6), 0, 2.2, 0, 0.6));
  rec.add(box(10, 0.4, 6.5, mat(0x16191c, 0.2), 0, 4.45, -3, 0.2));
  for (let i = 0; i < 5; i++) rec.add(box(2, 0.9, 1.6, mat(i === 0 ? 0x9b2a22 : 0x9a958c, 0.5), -4.4 + i * 2.2, 4.6, 8.4, 0.2));
  rec.position.set(30, 0, 22);
  rec.rotation.y = -0.15;
  root.add(rec);
  // cables
  root.add(tube([[-2 + 11.65, 0.5, 22 - 4.8], [16, 0.3, 14], [24, 0.3, 14], [30, 0.6, 12]], 0.2, M.black));
  root.add(tube([[-2 + 9, 0.5, 22 - 7.2], [6, 0.3, -6], [4, 0.6, -10]], 0.22, M.black));
  // power is the plug-in lead: the Spectrum had no switch
  const plug = group(box(2.4, 1.4, 2.6, M.black, 0, 0.7, 0, 0.3), box(1, 0.6, 2, M.black, 0, 0.6, -2, 0.2));
  plug.position.set(-16, 0, 19);
  tag(plug, { action: "power" });
  root.add(plug);
  root.add(tube([[-16, 0.6, 17], [-14, 0.4, 15.5], [-10.2, 0.8, 15.4]], 0.18, M.black));
  tag(tvPower, { action: "power" });
  const powerLed = cyl(0.15, 0.1, mat(0x330000, 0.3), 12);
  powerLed.position.set(10.5, 1.36, 0.4);
  lid.add(powerLed);

  return {
    root, parts, screen, power: plug,
    lid: (p) => { lidPivot.rotation.x = -p * 1.55; },
    onPower: (on) => { powerLed.material = on ? mat(0xff2a1a, 0.3, 0, { emissive: 0xff2010, emissiveIntensity: 1.5 }) : mat(0x330000, 0.3); },
  };
}

const dev = {
  screen: { w: 640, h: 480, size: [30, 22.5] },
  build,
  createOS: (ctx) => new SpectrumOS(ctx),
  panel: emuCpuPanel,
  simNote: "Görsel simülasyon: Spectrum'un açılış ekranı, K/L imleci, raporları ve renkleri aslına göre canlandırıldı. BASIC'i yazdığımız bir yorumlayıcı çalıştırır, gerçek ROM çalışmaz. POKE ile yazılıp <b>USR</b> ile çalıştırılan makine kodu ise gerçek emülasyondur: müzenin kendi Z80 çekirdeği baytları komut komut yürütür; RST 16 gibi ROM giriş noktaları aynı işi yapan küçük tuzaklardır.",
  simNoteEn: "Visual simulation: the Spectrum's start-up screen, K/L cursor, reports and colours are recreated to match the original. BASIC runs on an interpreter we wrote; the real ROM does not run. Machine code you POKE and start with <b>USR</b> is real emulation: the museum's own Z80 core runs the bytes instruction by instruction; ROM entry points such as RST 16 are small traps that do the same job.",
  views: {
    genel: { pos: [34, 62, 104], target: [2, 8, 4] },
    ekran: { pos: [-7.5, 22, 40], target: [-7.5, 18.5, -9] },
    klavye: { pos: [-2, 30, 42], target: [-2, 0, 22] },
    ic: { pos: [-2, 32, 40], target: [-2, 0, 20] },
  },
  spotBase: [-52, 22],
  special: [["BREAK", "Escape"], ['"', '"'], [":", ":"], [";", ";"], ["=", "="], ["+", "+"], ["*", "*"]],
  tour: [
    { part: "cpu", name: "İşlemci: Zilog Z80A", t: "3,5 MHz hızında çalışır. BASIC komutlarını ve oyunları o yürütür.", like: "Mutfaktaki aşçı.", out: "İşlemci yok: ekran beyaz kalır, hiçbir şey olmaz.", effect: "dead" },
    { part: "ula", name: "ULA (özel yonga)", t: "Ferranti yapımı tek yonga: ekranı çizer, klavyeyi okur, kaset sesini işler. Spectrum'u ucuz yapan buydu.", like: "Tek kişinin hem garson hem kasiyer olması.", out: "ULA yok: görüntü de klavye de ses de gider.", effect: "dead" },
    { part: "rom", name: "ROM (16 KB)", t: "İçinde BASIC ve açılış programı kalıcı olarak yazılı. Elektrik gitse de silinmez.", like: "Ezberlenmiş tarif kitabı.", out: "ROM yok: işlemci ne yapacağını bilmez, ekran boş kalır.", effect: "dead" },
    { part: "ram", name: "Alt bellek (16 KB)", t: "Ekran görüntüsü ve BASIC programın burada tutulur. Elektrik gidince silinir.", like: "Mutfak tezgâhı.", out: "Alt bellek yok: ekran belleği olmadığı için açılmaz.", effect: "dead" },
    { part: "ramUpper", name: "Üst bellek (32 KB)", t: "48K modelin fazladan belleği. Büyük oyunlar için gerekliydi.", like: "Ek tezgâh.", out: "Üst bellek yok: 16K Spectrum gibi çalışır, büyük programlar sığmaz.",
      swap: [
        { id: "48", name: "48K (üst bellek takılı)", t: "48K Spectrum: BASIC için yaklaşık 41 500 bayt boş." },
        { id: "16", name: "16K model (üst bellek yuvası boş)", t: "1982'de daha ucuz 16K model de satılıyordu: aynı anakart, üst bellek yongaları takılmamış. BASIC'e yaklaşık 8 900 bayt kalır; büyük program yazınca '4 Out of memory' çıkar. Sahipleri sonradan 32K yükseltme kiti takabiliyordu." },
      ] },
    { part: "modulator", name: "UHF modülatör", t: "Görüntüyü televizyonun anlayacağı yayın sinyaline çevirir. TV'yi 36. kanala ayarlardın.", like: "Tercüman.", out: "Modülatör yok: bilgisayar çalışır ama TV'de görüntü yok.", effect: "noScreen",
      swap: [
        { id: "color", name: "Renkli TV", t: "8 renk, her birinin parlak hâli: toplam 15 farklı renk." },
        { id: "bw", name: "Siyah-beyaz TV", t: "Evlerin çoğunda ikinci televizyon siyah-beyazdı. Renkler gri tonlarına döner: mavi koyu gri, sarı açık gri." },
      ] },
    { part: "regulator", name: "Voltaj regülatörü", t: "Adaptörden gelen 9 voltu yongaların istediği 5 volta indirir. Çok ısınırdı, bu yüzden soğutucusu var.", like: "Su basıncını düşüren vana.", out: "Regülatör yok: yongalara elektrik gitmez.", effect: "dead" },
    { part: "membrane", name: "Klavye zarı", t: "Tuşların altındaki ince plastik devre. Basınca iki iletken katman değer. Zamanla çatlamasıyla ünlüdür.", like: "Kapı zili butonları.", out: "Zar yok: tuşlara basınca hiçbir şey olmaz." },
    { part: "edge", name: "Genişleme kenarı", t: "Arkadaki bu altın kenara joystick arabirimi, yazıcı ya da Microdrive takılırdı.", like: "Uzatma prizi." },
    { part: "jacks", name: "EAR ve MIC girişleri", t: "Kasetçalara bağlanır. Programlar ses olarak kaydedilir, ses olarak geri okunur.", like: "Programı şarkı gibi kaydetmek." },
  ],
  firstSteps: [
    { t: "Spectrum'un açma düğmesi yoktu: <b>fişi tak</b>. Fişe ya da <b>Aç</b>'a bas.", target: "power", check: (S) => S.on },
    { t: "Ekranın altında <b>© 1982 Sinclair Research Ltd</b> yazısını gör. Sonra herhangi bir tuşa bas.", target: "screen", check: (S) => S.started, doIt: (os) => os.key({ key: "Enter", ctrl: false, alt: false, shift: false }), why: "Bu yazı ROM'daki programın çalıştığını gösterir. Tuşa basınca BASIC komut bekler." },
    { t: "Alttaki yanıp sönen <b>K</b> imleci komut bekliyor demek. K = Keyword (komut). Bunu gördüysen hazırsın.", ack: "Gördüm" },
  ],
  lessons: [
    { title: "İlk komut: PRINT", steps: [
      { t: 'Yaz: <code>PRINT "MERHABA"</code> ve <b>Enter</b>.', type: 'PRINT "MERHABA"\n', check: (S) => S.printed.some((p) => p.includes("MERHABA")),
        why: "PRINT ekrana yazar. Tırnak içindeki her şey olduğu gibi çıkar. Altta 0 OK raporu çıkar: komut sorunsuz bitti." },
      { t: "Altta <b>0 OK, 0:1</b> yazısı çıktı. 0 = sorun yok, 0:1 = satır 0, komut 1. Bir tuşa bas, K imleci geri gelsin.", ack: "Tamam" },
      { t: "Hesap yaptır: <code>PRINT 2+3*4</code>", type: "PRINT 2+3*4\n", check: (S) => S.printed.includes("14"), why: "Çarpma önce yapılır: 3*4 = 12, sonra 2 eklenir." },
    ] },
    { title: "İlk program", steps: [
      { t: 'Satır numarasıyla yaz: <code>10 PRINT "DUNYA"</code>', type: '10 PRINT "DUNYA"\n', check: (S) => S.lines >= 1, why: "Başında sayı olan satır hemen çalışmaz, programa eklenir. Spectrum programı hemen üstte listeler." },
      { t: "Bir satır daha: <code>20 GO TO 10</code>", type: "20 GO TO 10\n", check: (S) => S.lines >= 2 },
      { t: "Çalıştır: <code>RUN</code>", type: "RUN\n", check: (S) => S.ran >= 1 },
      { t: "Sonsuz döngü! Durdurmak için <b>BREAK</b> (Esc tuşu ya da alttaki BREAK düğmesi).", check: (S) => S.breaks >= 1, doIt: (os) => os.key({ key: "Escape", ctrl: false, alt: false, shift: false }), why: "Gerçek Spectrum'da BREAK = CAPS SHIFT + SPACE. Altta L BREAK into program raporu çıkar." },
      { t: "Programı tekrar gör: <code>LIST</code>", type: "LIST\n", check: (S) => S.typed.includes("LIST") },
    ] },
    { title: "Renkler", steps: [
      { t: "Çerçeveyi kırmızı yap: <code>BORDER 2</code>", type: "BORDER 2\n", check: (S) => S.border === 2, why: "Renkler 0-7 arası: 0 siyah, 1 mavi, 2 kırmızı, 3 mor, 4 yeşil, 5 camgöbeği, 6 sarı, 7 beyaz." },
      { t: "Zemini sarı, yazıyı mavi yap ve ekranı temizle: <code>PAPER 6: INK 1: CLS</code>", type: "PAPER 6: INK 1: CLS\n", check: (S, os) => os.paper === 6 },
      { t: "Bir şey yaz ve rengi gör: <code>PRINT \"RENKLI\"</code>", type: 'PRINT "RENKLI"\n', check: (S) => S.printed.some((p) => p.includes("RENKLI")) },
    ] },
    { title: "Ses ve döngü", steps: [
      { t: "Bip sesi: <code>BEEP 0.5,0</code> (yarım saniye, do notası)", type: "BEEP 0.5,0\n", check: (S) => S.beeps >= 1, why: "İlk sayı süre (saniye), ikincisi perde: 0 = orta do, 12 = bir oktav üstü." },
      { t: "Döngüyle gam çal: <code>FOR I=0 TO 12: BEEP 0.1,I: NEXT I</code>", type: "FOR I=0 TO 12: BEEP 0.1,I: NEXT I\n", check: (S) => S.beeps >= 10 },
    ] },
    { title: "Kasetten yükle", steps: [
      { t: 'Kasetten program yükle: <code>LOAD ""</code> (boş isim = ilk bulunan program)', type: 'LOAD ""\n', check: (S) => S.loaded >= 1,
        why: "Kasette program ses olarak durur. Çerçevedeki kırmızı-camgöbeği çizgiler kılavuz ton, mavi-sarı ince çizgiler verinin kendisi." },
      { t: "Yüklenen programı çalıştır: <code>RUN</code>", type: "RUN\n", check: (S) => S.ran >= 1 && S.loaded >= 1 },
      { t: 'Kendi programını kasete kaydet: <code>SAVE "BENIM"</code>', type: 'SAVE "BENIM"\n', check: (S) => S.saved >= 1, why: "Kayıt bu tarayıcıda saklanır. Sonra LOAD \"BENIM\" ile geri yükleyebilirsin." },
    ] },
    { title: "Makine kodu: Z80'in içi", steps: [
      { t: "Önce eski programı sil (<code>NEW</code>), sonra bir yükleyici yaz: <code>10 FOR I=0 TO 6: READ B: POKE 32768+I,B: NEXT I</code>", type: "NEW\n10 FOR I=0 TO 6: READ B: POKE 32768+I,B: NEXT I\n", check: (S, os) => /POKE\s*32768/.test(os.basic?.prog.get(10) || "") && !os.basic.prog.has(30),
        why: "Spectrum'da monitör yoktu: makine kodu sayılar hâlinde DATA satırına yazılır, POKE ile belleğe tek tek konurdu. 32768, 48K modelde BASIC'in dokunmadığı güvenli bir adres." },
      { t: "Baytlar: <code>20 DATA 62,65,215,1,42,0,201</code>", type: "20 DATA 62,65,215,1,42,0,201\n", check: (S, os) => /^\s*DATA\s*62/.test(os.basic?.prog.get(20) || ""),
        why: "62,65 = LD A,65 (A yazmacına 'A' harfinin kodu). 215 = RST 16 (ROM'un yazdırma yordamı). 1,42,0 = LD BC,42. 201 = RET (BASIC'e dön)." },
      { t: "Çalıştır: <code>RUN</code>. Baytlar belleğe yazılır.", type: "RUN\n", check: (S, os) => [62, 65, 215, 1, 42, 0, 201].every((b, i) => os.zx.peek(32768 + i) === b) },
      { t: "Belleğe bak: <code>PRINT PEEK 32768</code>. 62 çıkmalı.", type: "PRINT PEEK 32768\n", check: (S) => S.printed.includes("62"),
        why: "PEEK bir adresteki baytı okur. Bellek yalnızca sayılardan oluşur; o sayının komut mu veri mi olduğuna işlemci karar verir." },
      { t: "Makine kodunu çalıştır: <code>PRINT USR 32768</code>. Önce <b>A</b> yazılır (RST 16), sonra BC'nin değeri <b>42</b>.", type: "PRINT USR 32768\n",
        check: (S) => S.usr >= 1 && S.printed.some((p) => p.includes("42")),
        why: "USR işlemciyi o adrese gönderir. RET ile BASIC'e dönülünce BC yazmacındaki sayı USR'nin sonucu olur. Gerçek Spectrum'da da böyleydi." },
      { t: "Üst çubukta <b>CPU penceresi</b>'ni aç, <b>Tek komut</b> ile programı adım adım yürüt: A'nın 41 (onaltılık 65) olduğunu gör.", check: (S, os) => os.zx.st.steps >= 3,
        doIt: (os) => { for (let i = 0; i < 3; i++) os.zx.host.step(); },
        why: "Z80 yazmaçları: A hesap yazmacı, BC/DE/HL çiftler hâlinde 16 bit tutar, PC sıradaki komutun adresidir. Pencere her komutu Türkçe açıklar." },
    ], recap: "BASIC satırları da sonunda Z80 komutlarına dönüşür. Oyunların hızlı olması makine koduyla yazılmalarındandı." },
  ],
};
dev.lessons.push(asmLesson("z80")); // plan F5.5
export default dev;
