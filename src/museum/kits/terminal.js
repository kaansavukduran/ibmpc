// Canvas terminal: an ANSI cell buffer plus a line editor wired to the Terminal Kadıköy shell engines.
import "../../apps/terminal/src/engines/all.ts";
import { createShell } from "../../apps/terminal/src/shell/setup.ts";

export const ANSI = ["#1e1e1e", "#cd3131", "#0dbc79", "#e5e510", "#2472c8", "#bc3fbc", "#11a8cd", "#e5e5e5",
  "#666666", "#f14c4c", "#23d18b", "#f5f543", "#3b8eea", "#d670d6", "#29b8db", "#ffffff"];

/** Character cells with SGR colours. fg/bg are css strings (null = default). */
export class TermBuf {
  constructor(cols, rows, { fg = "#e5e5e5", bg = "#000000", palette = ANSI } = {}) {
    this.cols = cols; this.rows = rows; this.dfg = fg; this.dbg = bg; this.pal = palette;
    this.reset();
  }
  reset() {
    this.lines = [this.blank()];
    this.cx = 0; this.cy = 0;
    this.fg = null; this.bg = null; this.bold = false; this.inv = false;
    this.esc = "";
  }
  blank() { return []; }
  get top() { return Math.max(0, this.lines.length - this.rows); }
  write(s) {
    for (const ch of String(s)) {
      if (this.esc) {
        this.esc += ch;
        if (this.esc.length === 2 && ch !== "[" && ch !== "]") { this.esc = ""; continue; }
        if (this.esc[1] === "]") { if (ch === "\x07" || this.esc.length > 200) this.esc = ""; continue; }
        if (/[A-Za-z~]/.test(ch) && this.esc.length > 2) { this.csi(this.esc.slice(2, -1), ch); this.esc = ""; }
        continue;
      }
      if (ch === "\x1b") { this.esc = ch; continue; }
      if (ch === "\r") { this.cx = 0; continue; }
      if (ch === "\n") { this.nl(); continue; }
      if (ch === "\b") { if (this.cx > 0) this.cx--; continue; }
      if (ch === "\x07") continue;
      if (ch === "\t") { const n = 8 - (this.cx % 8); for (let i = 0; i < n; i++) this.put(" "); continue; }
      this.put(ch);
    }
  }
  nl() { this.cx = 0; this.cy++; if (this.cy >= this.lines.length) this.lines.push(this.blank()); if (this.lines.length > 400) { this.lines.shift(); this.cy--; } }
  put(ch) {
    if (this.cx >= this.cols) this.nl();
    const line = this.lines[this.cy];
    while (line.length < this.cx) line.push({ ch: " " });
    let fg = this.fg, bg = this.bg;
    if (this.inv) [fg, bg] = [bg || this.dbg, fg || this.dfg];
    line[this.cx] = { ch, fg, bg, b: this.bold };
    this.cx++;
  }
  csi(p, f) {
    const n = p.split(";").map((x) => parseInt(x, 10));
    if (f === "m") {
      if (!p) n[0] = 0;
      for (let i = 0; i < n.length; i++) {
        const c = n[i] || 0;
        if (c === 0) { this.fg = this.bg = null; this.bold = this.inv = false; }
        else if (c === 1) this.bold = true;
        else if (c === 22) this.bold = false;
        else if (c === 7) this.inv = true;
        else if (c === 27) this.inv = false;
        else if (c >= 30 && c <= 37) this.fg = this.pal[c - 30 + (this.bold ? 8 : 0)];
        else if (c >= 90 && c <= 97) this.fg = this.pal[c - 90 + 8];
        else if (c >= 40 && c <= 47) this.bg = this.pal[c - 40];
        else if (c >= 100 && c <= 107) this.bg = this.pal[c - 100 + 8];
        else if (c === 39) this.fg = null;
        else if (c === 49) this.bg = null;
        else if (c === 38 || c === 48) {
          let col = null;
          if (n[i + 1] === 5) { col = x256(n[i + 2]); i += 2; }
          else if (n[i + 1] === 2) { col = `rgb(${n[i + 2]},${n[i + 3]},${n[i + 4]})`; i += 4; }
          if (c === 38) this.fg = col; else this.bg = col;
        }
      }
    } else if (f === "J") { if ((n[0] || 0) >= 2) this.clear(); }
    else if (f === "K") { this.lines[this.cy].length = Math.min(this.lines[this.cy].length, this.cx); }
    else if (f === "H") { if (!p) { this.cy = this.top; this.cx = 0; } }
    else if (f === "D") this.cx = Math.max(0, this.cx - (n[0] || 1));
    else if (f === "C") this.cx += n[0] || 1;
  }
  clear() { this.lines = [this.blank()]; this.cx = 0; this.cy = 0; }
  text() { return this.lines.map((l) => l.map((c) => c.ch).join("")).join("\n"); }
  draw(g, x0, y0, cw, chh, font, { cursor = true, blink = true } = {}) {
    g.textBaseline = "top";
    const top = this.top;
    for (let r = 0; r < this.rows; r++) {
      const line = this.lines[top + r];
      if (!line) continue;
      for (let c = 0; c < line.length && c < this.cols; c++) {
        const cell = line[c];
        if (cell.bg) { g.fillStyle = cell.bg; g.fillRect(x0 + c * cw, y0 + r * chh, cw + 0.5, chh + 0.5); }
        if (cell.ch !== " ") {
          g.font = (cell.b ? "bold " : "") + font;
          g.fillStyle = cell.fg || this.dfg;
          g.fillText(cell.ch, x0 + c * cw, y0 + r * chh + 1);
        }
      }
    }
    if (cursor && (!blink || Math.floor(performance.now() / 530) % 2 === 0)) {
      g.fillStyle = this.dfg;
      const r = this.cy - top;
      if (r >= 0 && r < this.rows) g.fillRect(x0 + Math.min(this.cx, this.cols - 1) * cw, y0 + r * chh + chh - 3, cw, 2);
    }
  }
}

function x256(i) {
  if (i < 16) return ANSI[i];
  if (i >= 232) { const v = 8 + (i - 232) * 10; return `rgb(${v},${v},${v})`; }
  i -= 16;
  const c = (v) => (v ? 55 + v * 40 : 0);
  return `rgb(${c(Math.floor(i / 36))},${c(Math.floor(i / 6) % 6)},${c(i % 6)})`;
}

/**
 * An interactive shell session on a TermBuf. kind: "bash" | "sh" | "zsh" | "fish" | "cmd" | "ps5" | "ps7".
 * onState(ev) is told about every finished command: { line, code }.
 */
export class ShellSession {
  constructor(kind, { user = "dunya", cols = 80, rows = 25, buf, onCmd, motd, host: hostname, intercept, init, cwd } = {}) {
    this.intercept = intercept;
    this.kind = kind;
    this.buf = buf || new TermBuf(cols, rows);
    this.line = ""; this.pos = 0;
    this.hist = []; this.hi = 0;
    this.busy = false;
    this.onCmd = onCmd;
    this.reader = null;
    const spec = kind === "cmd" ? { os: "windows", user, ps: "cmd" }
      : kind === "ps5" ? { os: "windows", user, ps: "5" }
      : kind === "ps7" ? { os: "windows", user, ps: "7" }
      : kind === "zsh" ? { os: "macos", user }
      : ["nu","tcsh","fish"].includes(kind) ? { os: "linux", user, unix: kind }
      : kind === "sh" ? { os: "linux", user, unix: "sh" }
      : { os: "linux", user };
    const self = this;
    const host = {
      readLine(prompt) { self.buf.write(prompt); return new Promise((res) => (self.reader = res)); },
      pager(text) { self.buf.write(text.replace(/\n/g, "\r\n") + "\r\n"); return Promise.resolve(); },
      clear() { self.buf.clear(); },
      cols: () => self.buf.cols,
      rows: () => self.buf.rows,
    };
    this.sh = createShell(spec, host);
    this.sh.write = (s) => this.buf.write(String(s).replace(/\r?\n/g, "\r\n"));
    if (hostname) this.sh.opt.host = hostname;
    if (init) { const r = this.sh.fs.asRoot; this.sh.fs.asRoot = true; try { init(this.sh.fs, this.sh); } finally { this.sh.fs.asRoot = r; } }
    if (cwd) this.sh.cwd = cwd;
    if (motd) this.buf.write(motd);
    this.showPrompt();
  }
  get fs() { return this.sh.fs; }
  prompt() {
    const sh = this.sh;
    try {
      switch (this.kind) {
        case "ps5": case "ps7": return `PS ${sh.winCwd}> `;
        case "cmd": case "nu": case "tcsh": case "fish": return sh.promptText();
        case "zsh": return `${sh.opt.user}@${sh.opt.host} ${sh.cwd === sh.opt.home ? "~" : sh.cwd.split("/").pop() || "/"} % `;
        case "sh": return "$ ";
        default: return `\x1b[1;32m${sh.opt.user}@${sh.opt.host}\x1b[0m:\x1b[1;34m${sh.tildify(sh.cwd)}\x1b[0m$ `;
      }
    } catch { return "$ "; }
  }
  showPrompt() { this.buf.write(this.prompt()); this.p0 = this.buf.cx; this.l0 = this.buf.cy; }
  redrawLine() {
    const b = this.buf;
    b.cy = this.l0; b.cx = this.p0;
    b.lines.length = this.l0 + 1;
    b.lines[this.l0].length = this.p0;
    b.write(this.line);
  }
  /** Feed a key ({key, ctrl}). Returns true when handled. */
  key(k) {
    if (this.reader) {
      if (k.key === "Enter") { const r = this.reader; this.reader = null; const v = this.rl || ""; this.rl = ""; this.buf.write("\r\n"); r(v); }
      else if (k.key === "Backspace") this.rl = (this.rl || "").slice(0, -1);
      else if (k.key.length === 1) this.rl = (this.rl || "") + k.key;
      return true;
    }
    if (k.ctrl && (k.key === "c" || k.key === "C")) {
      if (this.busy) { this.sh.interrupt?.(); return true; }
      this.buf.write("^C\r\n"); this.line = ""; this.pos = 0; this.showPrompt(); return true;
    }
    if (k.ctrl && (k.key === "l" || k.key === "L")) { this.buf.clear(); this.showPrompt(); this.redrawLine(); return true; }
    if (this.busy) return true;
    if (k.key === "Enter") return this.submit(), true;
    if (k.key === "Backspace") { this.line = this.line.slice(0, -1); this.redrawLine(); return true; }
    if (k.key === "ArrowUp" || k.key === "ArrowDown") {
      if (!this.hist.length) return true;
      this.hi = Math.max(0, Math.min(this.hist.length, this.hi + (k.key === "ArrowUp" ? -1 : 1)));
      this.line = this.hist[this.hi] ?? ""; this.redrawLine(); return true;
    }
    if (k.key === "Tab") { this.complete(); return true; }
    if (k.key.length === 1 && !k.ctrl && !k.alt) { this.line += k.key; this.redrawLine(); return true; }
    return false;
  }
  complete() {
    const m = this.line.match(/(\S*)$/);
    const word = m ? m[1] : "";
    const sh = this.sh;
    try {
      const winish = this.kind === "cmd" || this.kind.startsWith("ps");
      const w = winish ? word.replace(/\\/g, "/") : word;
      const dir = w.includes("/") ? w.slice(0, w.lastIndexOf("/") + 1) : "";
      const base = w.slice(dir.length);
      const abs = sh.fs.resolve(sh.cwd, dir || ".");
      const names = sh.fs.readdir(abs).map((n) => n.name).filter((n) => n.toLowerCase().startsWith(base.toLowerCase()));
      if (names.length === 1) {
        const full = dir + names[0];
        this.line = this.line.slice(0, this.line.length - word.length) + (winish ? full.replace(/\//g, "\\") : full);
        this.redrawLine();
      }
    } catch { /* nothing to complete */ }
  }
  async submit(text) {
    const line = text ?? this.line;
    if (text != null) { this.line = text; this.redrawLine(); }
    this.buf.write("\r\n");
    this.line = "";
    if (line.trim()) { this.hist.push(line); }
    this.hi = this.hist.length;
    const r = this.intercept?.(line.trim());
    if (r) { this.onCmd?.({ line: line.trim(), code: 0 }); if (r !== "away") this.showPrompt(); return; }
    this.busy = true;
    let code = 0;
    try { code = await this.sh.run(line); } catch (e) { this.buf.write(String(e?.message || e) + "\r\n"); code = 1; }
    this.busy = false;
    if (this.buf.cx !== 0) this.buf.write("\r\n");
    this.onCmd?.({ line: line.trim(), code });
    this.showPrompt();
  }
}
