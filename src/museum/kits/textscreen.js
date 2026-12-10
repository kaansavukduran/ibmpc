// Character-cell screen + line editor + BASIC glue for 8-bit home computers.
import { Basic } from "./basic.js";

export class TextScreen {
  constructor(cols, rows, fg = 1, bg = 0) {
    this.cols = cols; this.rows = rows;
    this.fg = fg; this.bg = bg;
    this.cls();
  }
  cls() {
    this.cells = Array.from({ length: this.rows }, () => this.blankRow());
    this.cx = 0; this.cy = 0;
  }
  blankRow() { return Array.from({ length: this.cols }, () => ({ ch: " ", fg: this.fg, bg: this.bg })); }
  scroll() { this.cells.shift(); this.cells.push(this.blankRow()); this.cy = this.rows - 1; this.onScroll?.(); }
  newline() { this.cx = 0; this.cy++; if (this.cy >= this.rows) this.scroll(); }
  putc(ch) {
    if (ch === "\n") return this.newline();
    if (ch === "\x93") return this.cls(); // Commodore CHR$(147): clear screen
    if (this.cx >= this.cols) this.newline();
    this.cells[this.cy][this.cx] = { ch, fg: this.fg, bg: this.bg };
    this.cx++;
  }
  print(s) { for (const ch of String(s)) this.putc(ch); }
  back() {
    if (this.cx > 0) this.cx--;
    else if (this.cy > 0) { this.cy--; this.cx = this.cols - 1; }
    this.cells[this.cy][this.cx] = { ch: " ", fg: this.fg, bg: this.bg };
  }
  rowText(y) { return this.cells[y].map((c) => c.ch).join(""); }
  text() { return this.cells.map((r) => r.map((c) => c.ch).join("").trimEnd()).join("\n"); }
}

/**
 * Draw a TextScreen into a canvas area. palette: array of css colours.
 * opt: { x, y, cw, ch, font, cursor: { style, visible } , upper }
 */
export function drawText(g, ts, palette, o) {
  g.textBaseline = "top";
  g.font = o.font;
  for (let y = 0; y < ts.rows; y++) {
    for (let x = 0; x < ts.cols; x++) {
      const c = ts.cells[y][x];
      const px = o.x + x * o.cw, py = o.y + y * o.ch;
      g.fillStyle = palette[c.bg];
      g.fillRect(px, py, o.cw + 0.5, o.ch + 0.5);
      if (c.ch !== " ") {
        g.fillStyle = palette[c.fg];
        if (o.glyph) o.glyph(g, c.ch, px, py, o);
        else g.fillText(c.ch, px + (o.dx || 0), py + (o.dy || 0));
      }
    }
  }
}

/**
 * A complete BASIC home computer screen.
 * cfg: { cols, rows, palette, fg, bg, border, font, cw, ch, pad, banner(ts), prompt, dialect, cursor, upper, sinclair }
 */
export class BasicComputer {
  constructor(ctx, cfg) {
    this.ctx = ctx;
    this.cfg = cfg;
    this.ts = new TextScreen(cfg.cols, cfg.rows, cfg.fg, cfg.bg);
    this.buf = "";
    this.keys = [];
    this.state = { lines: 0, ran: 0, printed: [], errors: 0, typed: [], listed: 0, lastError: null, inputs: 0, breaks: 0 };
    const self = this;
    this.io = {
      print: (s) => { self.ts.print(s); self.state.printed.push(s); if (self.state.printed.length > 50) self.state.printed.shift(); },
      newline: () => self.ts.newline(),
      cls: () => { self.ts.cls(); self.cfg.onCls?.(self); },
      col: () => self.ts.cx,
      inkey: () => self.keys.shift() ?? "",
      input: (prompt, cb) => {
        self.ts.print(prompt);
        self.inputCb = cb;
        self.state.inputs++;
      },
      cmd: (name, args, b) => self.cfg.cmd?.(self, name, args, b),
    };
    const dialect = {
      ...cfg.dialect,
      onError: (b, code, line, pc) => { self.state.errors++; self.state.lastError = code; cfg.dialect.onError(self, code, line, pc); },
      onBreak: (b, line, stop) => { self.state.breaks++; cfg.dialect.onBreak(self, line, stop); },
      onFinish: (b, line, pc) => cfg.dialect.onFinish?.(self, line, pc),
      onProgramChange: (b, n) => { self.state.lines = b.prog.size; cfg.dialect.onProgramChange?.(self, n); },
      onRun: () => { self.state.ran++; },
    };
    // RAM can change between boots (part lab), so read it live
    Object.defineProperty(dialect, "free", { get: () => cfg.dialect.free, enumerable: true });
    this.basic = new Basic(this.io, dialect);
    this.blinkT = 0;
  }
  boot() {
    this.ts.fg = this.cfg.fg; this.ts.bg = this.cfg.bg;
    this.ts.cls();
    this.basic.prog.clear();
    this.basic.reset();
    this.buf = "";
    this.inputCb = null;
    this.border = this.cfg.border;
    this.cfg.banner(this);
    this.ready = !this.cfg.bootDelay;
    this.bootAt = performance.now();
  }
  prompt() { this.cfg.dialect.prompt?.(this); }
  key(k) {
    if (!this.ready) return true;
    const b = this.basic;
    // break
    if ((k.key === "Escape" || (k.ctrl && (k.key === "c" || k.key === "C"))) && (b.running || this.inputCb)) {
      this.inputCb = null;
      this.keys.length = 0;
      if (!b.running) { b.running = true; }
      b.breakIn();
      return true;
    }
    // Tamponda bekleyen tuş varsa yenisi de sıraya girer; yoksa harfler yer değiştirir (ASVE).
    if ((b.running || (this.keys.length && !k.replay)) && !this.inputCb) {
      if (k.key.length === 1) this.keys.push(this.cfg.upper ? k.key.toUpperCase() : k.key);
      if (k.key === "Enter") this.keys.push("\r");
      return true;
    }
    if (k.key === "Enter") return this.enter();
    if (k.key === "Backspace") {
      if (this.buf.length) { this.buf = this.buf.slice(0, -1); this.ts.back(); }
      return true;
    }
    if (k.key.length !== 1 || k.ctrl || k.alt) return false;
    let ch = k.key;
    ch = ch.replace(/[ıİ]/g, "I").replace(/[şŞ]/g, "S").replace(/[ğĞ]/g, "G").replace(/[üÜ]/g, "U").replace(/[öÖ]/g, "O").replace(/[çÇ]/g, "C");
    if (this.cfg.upper) ch = ch.toUpperCase();
    if (ch.charCodeAt(0) > 126) return true;
    this.buf += ch;
    this.ts.print(ch);
    return true;
  }
  enter() {
    const line = this.buf;
    this.buf = "";
    this.ts.newline();
    if (this.inputCb) {
      const cb = this.inputCb;
      this.inputCb = null;
      cb(line);
      return true;
    }
    if (!line.trim()) { if (this.cfg.emptyPrompt) this.ts.print(this.cfg.emptyPrompt); return true; }
    this.state.typed.push(line.trim().toUpperCase());
    if (/^\s*LIST/i.test(line)) this.state.listed++;
    const runNow = this.basic.enter(line);
    if (!runNow && !this.basic.running) { if (!/^\s*\d/.test(line)) this.prompt(); else if (this.cfg.emptyPrompt) this.ts.print(this.cfg.emptyPrompt); }
    return true;
  }
  frame(now) {
    if (!this.ready && now - this.bootAt > (this.cfg.bootDelay || 0)) { this.ready = true; this.cfg.afterBoot?.(this); }
    const b = this.basic;
    if (b.running && !this.inputCb) {
      const r = b.step(this.cfg.speed || 400);
      if (r === "done" && !b.running) this.cfg.dialect.onFinish ? null : this.prompt();
    } else if (this.ready && !b.running && !this.inputCb && this.keys.length) {
      // Klavye tamponu: makine meşgulken (disk, LOAD, program) basılan tuşlar hazır olunca
      // işlenir. Gerçek C64/PET de böyle bir tampon tutar (C64'te 10 tuş).
      const q = this.keys.splice(0, 80);
      this.keys.length = 0;
      for (const ch of q) this.key({ key: ch === "\r" ? "Enter" : ch, replay: true });
    }
    this.draw(now);
  }
  draw(now) {
    const { g, W, H } = this.ctx;
    const c = this.cfg;
    g.fillStyle = c.palette[this.border ?? c.border];
    g.fillRect(0, 0, W, H);
    drawText(g, this.ts, c.palette, { x: c.pad[0], y: c.pad[1], cw: c.cw, ch: c.ch, font: c.font, dx: c.dx, dy: c.dy, glyph: c.glyph });
    // cursor
    const on = Math.floor(now / (c.blink || 530)) % 2 === 0;
    const showCursor = this.ready && (!this.basic.running || this.inputCb);
    if (showCursor) c.drawCursor ? c.drawCursor(this, g, on) : on && this.blockCursor(g);
  }
  blockCursor(g) {
    const c = this.cfg;
    if (this.ts.cy >= this.ts.rows || this.ts.cx >= this.ts.cols) return;
    g.fillStyle = c.palette[this.ts.fg];
    g.fillRect(c.pad[0] + this.ts.cx * c.cw, c.pad[1] + this.ts.cy * c.ch, c.cw, c.ch);
  }
}
