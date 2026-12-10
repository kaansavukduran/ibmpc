// A small Microsoft-style BASIC with per-machine dialects (messages, number format, prompts).
// It runs a few hundred statements per frame so loops never freeze the page.

const KW = ["PRINT", "LET", "INPUT", "IF", "THEN", "ELSE", "GOTO", "GOSUB", "RETURN", "FOR", "TO", "STEP", "NEXT", "END", "STOP",
  "REM", "CLS", "LIST", "RUN", "NEW", "DIM", "DATA", "READ", "RESTORE", "POKE", "CONT", "AND", "OR", "NOT", "ON",
  "BORDER", "PAPER", "INK", "BEEP", "HOME", "PAUSE", "GO TO", "GO SUB", "CLEAR", "WAIT", "SYS", "CALL", "COLOR", "PLOT",
  "INT", "ABS", "SQR", "SIN", "COS", "TAN", "ATN", "LOG", "EXP", "SGN", "RND", "LEN", "LEFT$", "RIGHT$", "MID$", "CHR$",
  "ASC", "STR$", "VAL", "PEEK", "CODE", "TAB", "SPC", "FRE", "PI", "POS", "INKEY$", "GET", "LOAD", "SAVE", "VERIFY", "TEXT", "GR", "USR"];
const KWS = [...KW].sort((a, b) => b.length - a.length);
const FUNCS = new Set(["INT", "ABS", "SQR", "SIN", "COS", "TAN", "ATN", "LOG", "EXP", "SGN", "RND", "LEN", "LEFT$", "RIGHT$", "MID$",
  "CHR$", "ASC", "STR$", "VAL", "PEEK", "CODE", "FRE", "POS", "TAB", "SPC", "USR"]);

export class BasicError extends Error {
  constructor(code) { super(code); this.code = code; }
}

export function tokenize(src) {
  const t = [];
  let i = 0;
  const s = src;
  while (i < s.length) {
    const c = s[i];
    if (c === " ") { i++; continue; }
    if (c === '"') {
      let j = i + 1;
      while (j < s.length && s[j] !== '"') j++;
      t.push({ k: "str", v: s.slice(i + 1, j) });
      i = j + 1;
      continue;
    }
    if (/[0-9.]/.test(c)) {
      const m = /^(\d*\.?\d*(E[+-]?\d+)?)/i.exec(s.slice(i));
      if (m[1] && m[1] !== ".") { t.push({ k: "num", v: parseFloat(m[1]) }); i += m[1].length; continue; }
    }
    const up = s.slice(i).toUpperCase();
    const kw = KWS.find((k) => up.startsWith(k));
    if (kw) {
      const v = kw.replace(" ", "");
      t.push({ k: "kw", v });
      i += kw.length;
      if (v === "REM" || v === "DATA") { t.push({ k: "rest", v: s.slice(i) }); break; }
      continue;
    }
    if (/[A-Za-z]/.test(c)) {
      let j = i + 1;
      while (j < s.length && /[A-Za-z0-9]/.test(s[j]) && !KWS.some((k) => s.slice(j).toUpperCase().startsWith(k))) j++;
      if (s[j] === "$" || s[j] === "%") j++;
      t.push({ k: "id", v: s.slice(i, j).toUpperCase() });
      i = j;
      continue;
    }
    const two = s.slice(i, i + 2);
    if (two === "<>" || two === "<=" || two === ">=" || two === "><" || two === "=<" || two === "=>") {
      t.push({ k: "op", v: two === "><" ? "<>" : two === "=<" ? "<=" : two === "=>" ? ">=" : two }); i += 2; continue;
    }
    if ("+-*/^=<>(),;:".includes(c)) { t.push({ k: "op", v: c }); i++; continue; }
    if (c === "?") { t.push({ k: "kw", v: "PRINT" }); i++; continue; }
    t.push({ k: "bad", v: c }); i++;
  }
  return t;
}

/** Split a token list into statements at ':' (THEN keeps its tail together as following statements). */
function splitStatements(toks) {
  const out = [[]];
  for (const tk of toks) {
    if (tk.k === "op" && tk.v === ":") out.push([]);
    else out[out.length - 1].push(tk);
  }
  return out.filter((s) => s.length);
}

export class Basic {
  /**
   * io: { print(text), newline(), cls(), tab(col), col(), input(prompt, cb), cmd(name, args) }
   * dialect: { trueVal, numFmt(n), err(code, line), zone, undefinedVarError, banner }
   */
  constructor(io, dialect) {
    this.io = io;
    this.d = dialect;
    this.prog = new Map();
    this.reset();
  }
  reset() {
    this.vars = new Map();
    this.arrays = new Map();
    this.forStack = [];
    this.subStack = [];
    this.dataPtr = 0;
    this.running = false;
    this.waiting = false;
    this.pc = null;
  }
  lines() { return [...this.prog.keys()].sort((a, b) => a - b); }
  used() { let u = 0; for (const v of this.prog.values()) u += v.length + 5; return u; }

  /** Handle a line typed at the prompt. Returns true if the prompt should be shown again now. */
  enter(text) {
    const m = /^\s*(\d+)\s?(.*)$/.exec(text);
    if (m) {
      const n = parseInt(m[1], 10);
      if (m[2].trim() === "") this.prog.delete(n);
      else {
        // memory limit (only when the dialect knows its RAM): ~5 bytes per line + text
        if (this.d.free != null && this.used() - (this.prog.has(n) ? this.prog.get(n).length + 5 : 0) + m[2].length + 5 > this.d.free) {
          this.d.onError(this, "OM", null, null);
          return false;
        }
        this.prog.set(n, m[2]);
      }
      this.d.onProgramChange?.(this, n);
      return false;
    }
    if (!text.trim()) return false;
    try {
      this.immediate = splitStatements(tokenize(text));
      this.pc = { li: -1, si: 0 };
      this.running = true;
      this.stopped = false;
      return true;
    } catch (e) {
      this.fail(e);
      return true;
    }
  }

  run(from = null) {
    this.reset();
    this.compiled = new Map();
    this.order = this.lines();
    if (!this.order.length) { this.running = false; return; }
    const li = from == null ? 0 : this.order.indexOf(from);
    if (li < 0) throw new BasicError("UL");
    this.pc = { li, si: 0 };
    this.running = true;
  }

  stmtsAt(li) {
    if (li === -1) return this.immediate;
    const n = this.order[li];
    if (!this.compiled.has(n)) this.compiled.set(n, splitStatements(tokenize(this.prog.get(n))));
    return this.compiled.get(n);
  }
  lineNo() { return this.pc && this.pc.li >= 0 ? this.order[this.pc.li] : null; }

  /** Run up to budget statements. Returns "done" | "wait" | "run". */
  step(budget = 300) {
    if (!this.running) return "done";
    if (this.waiting) return "wait";
    try {
      while (budget-- > 0 && this.running && !this.waiting) {
        const st = this.stmtsAt(this.pc.li);
        if (!st || this.pc.si >= st.length) {
          if (this.pc.li === -1 || this.pc.li + 1 >= this.order.length) { this.finish(); break; }
          this.pc = { li: this.pc.li + 1, si: 0 };
          continue;
        }
        const s = st[this.pc.si];
        this.pc.si++;
        this.exec(s);
      }
    } catch (e) {
      this.fail(e);
      return "done";
    }
    return !this.running ? "done" : this.waiting ? "wait" : "run";
  }

  finish() {
    const ln = this.pc?.li >= 0 ? this.lineNo() : null;
    this.running = false;
    this.d.onFinish?.(this, ln, this.pc);
  }

  breakIn() {
    if (!this.running) return;
    const ln = this.lineNo();
    this.running = false;
    this.waiting = false;
    this.d.onBreak?.(this, ln);
  }

  fail(e) {
    const code = e instanceof BasicError ? e.code : "SN";
    if (!(e instanceof BasicError)) console.warn(e);
    const ln = this.lineNo();
    this.running = false;
    this.waiting = false;
    this.d.onError(this, code, ln, this.pc);
  }

  // ---------- statements ----------
  exec(toks) {
    this.t = toks; this.p = 0;
    const tk = this.next();
    if (tk.k === "id") { this.p--; return this.let(); }
    if (tk.k !== "kw") throw new BasicError("SN");
    switch (tk.v) {
      case "REM": case "DATA": return;
      case "LET": return this.let();
      case "PRINT": return this.print();
      case "INPUT": return this.input();
      case "IF": return this.if();
      case "GOTO": return this.goto(this.expr());
      case "GOSUB": {
        const n = this.expr();
        this.subStack.push({ ...this.pc });
        return this.goto(n);
      }
      case "RETURN": {
        if (!this.subStack.length) throw new BasicError("RG");
        this.pc = this.subStack.pop();
        return;
      }
      case "FOR": return this.for();
      case "NEXT": return this.nextStmt();
      case "END": this.endMode = "END"; return this.finish();
      case "STOP": this.running = false; return this.d.onBreak?.(this, this.lineNo(), true);
      case "CLS": case "HOME": return this.io.cls();
      case "LIST": return this.list();
      case "RUN": {
        const n = this.peek()?.k === "num" ? this.next().v : null;
        this.d.onRun?.(this);
        return this.run(n);
      }
      case "NEW": this.prog.clear(); this.reset(); this.d.onProgramChange?.(this); return;
      case "CLEAR": this.vars.clear(); this.arrays.clear(); return;
      case "DIM": return this.dim();
      case "READ": return this.read();
      case "RESTORE": this.dataPtr = 0; return;
      case "ON": return this.on();
      case "CONT": return;
      case "GET": {
        const v = this.next();
        this.setVar(v.v, this.io.inkey?.() ?? (v.v.endsWith("$") ? "" : 0));
        return;
      }
      case "POKE": case "WAIT": case "SYS": case "CALL": case "BORDER": case "PAPER": case "INK": case "BEEP":
      case "PAUSE": case "COLOR": case "PLOT": case "TEXT": case "GR": case "LOAD": case "SAVE": case "VERIFY": {
        const args = [];
        while (this.peek() && !(this.peek().k === "op" && this.peek().v === ":")) {
          if (this.peek().k === "op" && (this.peek().v === "," || this.peek().v === ";")) { this.next(); continue; }
          if (this.peek().k === "str") { args.push(this.next().v); continue; }
          args.push(this.expr());
        }
        if (this.io.cmd?.(tk.v, args, this) === "wait") this.waiting = true;
        return;
      }
      default: throw new BasicError("SN");
    }
  }

  goto(n) {
    if (this.order == null || this.pc.li === -1) {
      // GOTO typed at the prompt starts the program at that line, keeping variables
      this.order = this.lines();
      this.compiled = this.compiled || new Map();
    }
    const li = this.order.indexOf(n);
    if (li < 0) throw new BasicError("UL");
    this.pc = { li, si: 0 };
  }

  let() {
    const v = this.next();
    if (v.k !== "id") throw new BasicError("SN");
    let idx = null;
    if (this.isOp("(")) idx = this.indexList();
    this.expectOp("=");
    const val = this.expr();
    this.checkType(v.v, val);
    if (idx) this.setArr(v.v, idx, val); else this.setVar(v.v, val);
  }

  checkType(name, val) {
    if (name.endsWith("$") !== (typeof val === "string")) throw new BasicError("TM");
  }

  print() {
    let nl = true;
    while (this.peek() && !(this.peek().k === "op" && this.peek().v === ":") && !(this.peek().k === "kw" && this.peek().v === "ELSE")) {
      const pk = this.peek();
      if (pk.k === "op" && pk.v === ";") { this.next(); nl = false; continue; }
      if (pk.k === "op" && pk.v === ",") {
        this.next(); nl = false;
        const z = this.d.zone || 10, c = this.io.col();
        this.io.print(" ".repeat(z - (c % z)));
        continue;
      }
      if (pk.k === "kw" && (pk.v === "TAB" || pk.v === "SPC")) {
        this.next(); this.expectOp("(");
        const n = Math.max(0, Math.floor(this.expr()));
        this.expectOp(")");
        if (pk.v === "TAB") { const c = this.io.col(); if (n > c) this.io.print(" ".repeat(n - c)); }
        else this.io.print(" ".repeat(n));
        nl = false;
        continue;
      }
      const v = this.expr();
      this.io.print(typeof v === "string" ? v : this.d.numFmt(v));
      nl = true;
    }
    if (nl) this.io.newline();
  }

  input() {
    let prompt = "";
    if (this.peek()?.k === "str") {
      prompt = this.next().v;
      if (this.isOp(";") || this.isOp(",")) this.next();
    }
    const vars = [];
    while (this.peek()) {
      const v = this.next();
      if (v.k === "id") vars.push(v.v);
      if (this.isOp(",")) this.next(); else break;
    }
    if (!vars.length) throw new BasicError("SN");
    this.waiting = true;
    this.io.input(prompt + (this.d.inputMark ?? "? "), (text) => {
      const parts = vars.length > 1 ? text.split(",") : [text];
      vars.forEach((name, i) => {
        const raw = (parts[i] ?? "").trim();
        this.setVar(name, name.endsWith("$") ? raw : (parseFloat(raw) || 0));
      });
      this.waiting = false;
    });
  }

  if() {
    const c = this.expr();
    const tk = this.next();
    if (!tk || !(tk.k === "kw" && (tk.v === "THEN" || tk.v === "GOTO"))) throw new BasicError("SN");
    // the statement after THEN on the same token list
    const rest = this.t.slice(this.p);
    const elseAt = rest.findIndex((x) => x.k === "kw" && x.v === "ELSE");
    const thenPart = elseAt >= 0 ? rest.slice(0, elseAt) : rest;
    const elsePart = elseAt >= 0 ? rest.slice(elseAt + 1) : null;
    const branch = c ? thenPart : elsePart;
    if (!c && !elsePart) {
      // false: skip the rest of the line
      const st = this.stmtsAt(this.pc.li);
      this.pc.si = st.length;
      return;
    }
    if (!branch || !branch.length) return;
    if (branch.length === 1 && branch[0].k === "num") return this.goto(branch[0].v);
    this.exec(branch);
    if (!c) return;
  }

  for() {
    const v = this.next();
    if (v.k !== "id") throw new BasicError("SN");
    this.expectOp("=");
    const start = this.expr();
    const to = this.next();
    if (!(to.k === "kw" && to.v === "TO")) throw new BasicError("SN");
    const end = this.expr();
    let step = 1;
    if (this.peek()?.k === "kw" && this.peek().v === "STEP") { this.next(); step = this.expr(); }
    this.setVar(v.v, start);
    this.forStack = this.forStack.filter((f) => f.v !== v.v);
    this.forStack.push({ v: v.v, end, step, pc: { ...this.pc } });
  }

  nextStmt() {
    let name = null;
    if (this.peek()?.k === "id") name = this.next().v;
    let i = this.forStack.length - 1;
    if (name) while (i >= 0 && this.forStack[i].v !== name) i--;
    if (i < 0) throw new BasicError("NF");
    const f = this.forStack[i];
    this.forStack.length = i + 1;
    const val = this.getVar(f.v) + f.step;
    this.setVar(f.v, val);
    if ((f.step >= 0 && val <= f.end) || (f.step < 0 && val >= f.end)) this.pc = { ...f.pc };
    else this.forStack.pop();
  }

  dim() {
    while (this.peek()) {
      const v = this.next();
      const idx = this.indexList();
      const size = idx.reduce((a, n) => a * (n + 1), 1);
      this.arrays.set(v.v, { dims: idx, data: new Array(size).fill(v.v.endsWith("$") ? "" : 0) });
      if (this.isOp(",")) this.next(); else break;
    }
  }

  allData() {
    if (this._data) return this._data;
    const out = [];
    for (const n of this.lines()) {
      const toks = tokenize(this.prog.get(n));
      for (let i = 0; i < toks.length; i++) {
        if (toks[i].k === "kw" && toks[i].v === "DATA" && toks[i + 1]) {
          out.push(...toks[i + 1].v.split(",").map((x) => x.trim().replace(/^"(.*)"$/, "$1")));
        }
      }
    }
    return (this._data = out);
  }

  read() {
    this._data = null;
    const data = this.allData();
    while (this.peek()) {
      const v = this.next();
      if (this.dataPtr >= data.length) throw new BasicError("OD");
      const raw = data[this.dataPtr++];
      const val = v.v.endsWith("$") ? raw : parseFloat(raw);
      if (!v.v.endsWith("$") && isNaN(val)) throw new BasicError("SN");
      this.setVar(v.v, val);
      if (this.isOp(",")) this.next(); else break;
    }
  }

  on() {
    const n = Math.floor(this.expr());
    const kind = this.next();
    const targets = [];
    while (this.peek()) {
      targets.push(this.next().v);
      if (this.isOp(",")) this.next(); else break;
    }
    if (n < 1 || n > targets.length) return;
    if (kind.v === "GOSUB") this.subStack.push({ ...this.pc });
    this.goto(targets[n - 1]);
  }

  list() {
    let from = 0, to = Infinity;
    if (this.peek()?.k === "num") { from = to = this.next().v; }
    if (this.isOp("-")) { this.next(); to = this.peek()?.k === "num" ? this.next().v : Infinity; if (from === to) to = Infinity; }
    for (const n of this.lines()) {
      if (n < from || n > to) continue;
      this.io.print(this.d.listLine ? this.d.listLine(n, this.prog.get(n)) : `${n} ${this.prog.get(n)}`);
      this.io.newline();
    }
  }

  // ---------- variables ----------
  getVar(name) {
    if (this.vars.has(name)) return this.vars.get(name);
    if (this.d.undefinedVarError) throw new BasicError("VN");
    return name.endsWith("$") ? "" : 0;
  }
  setVar(name, val) {
    if (name.endsWith("%")) val = Math.trunc(val);
    this.vars.set(name, val);
  }
  indexList() {
    this.expectOp("(");
    const idx = [Math.floor(this.expr())];
    while (this.isOp(",")) { this.next(); idx.push(Math.floor(this.expr())); }
    this.expectOp(")");
    return idx;
  }
  arr(name, idx) {
    if (!this.arrays.has(name)) {
      this.arrays.set(name, { dims: idx.map(() => 10), data: new Array(11 ** idx.length).fill(name.endsWith("$") ? "" : 0) });
    }
    const a = this.arrays.get(name);
    if (idx.length !== a.dims.length) throw new BasicError("BS");
    let off = 0;
    idx.forEach((n, i) => {
      if (n < 0 || n > a.dims[i]) throw new BasicError("BS");
      off = off * (a.dims[i] + 1) + n;
    });
    return { a, off };
  }
  getArr(name, idx) { const { a, off } = this.arr(name, idx); return a.data[off]; }
  setArr(name, idx, val) { const { a, off } = this.arr(name, idx); a.data[off] = val; }

  // ---------- expressions ----------
  peek() { return this.t[this.p]; }
  next() { return this.t[this.p++] || { k: "end", v: null }; }
  isOp(v) { const t = this.peek(); return t && t.k === "op" && t.v === v; }
  isKw(v) { const t = this.peek(); return t && t.k === "kw" && t.v === v; }
  expectOp(v) { if (!this.isOp(v)) throw new BasicError("SN"); this.p++; }
  truth(b) { return b ? this.d.trueVal ?? -1 : 0; }

  expr() { return this.orE(); }
  orE() {
    let a = this.andE();
    while (this.isKw("OR")) { this.next(); const b = this.andE(); a = this.d.trueVal === 1 ? this.truth(a || b) : (a | b); }
    return a;
  }
  andE() {
    let a = this.notE();
    while (this.isKw("AND")) { this.next(); const b = this.notE(); a = this.d.trueVal === 1 ? (a && b ? (typeof a === "string" ? a : 1) : 0) : (a & b); }
    return a;
  }
  notE() {
    if (this.isKw("NOT")) { this.next(); const v = this.notE(); return this.d.trueVal === 1 ? this.truth(!v) : ~v; }
    return this.rel();
  }
  rel() {
    let a = this.add();
    while (this.peek()?.k === "op" && ["=", "<>", "<", ">", "<=", ">="].includes(this.peek().v)) {
      const op = this.next().v;
      const b = this.add();
      if (typeof a !== typeof b) throw new BasicError("TM");
      a = this.truth({ "=": a === b, "<>": a !== b, "<": a < b, ">": a > b, "<=": a <= b, ">=": a >= b }[op]);
    }
    return a;
  }
  add() {
    let a = this.mul();
    while (this.isOp("+") || this.isOp("-")) {
      const op = this.next().v;
      const b = this.mul();
      if (op === "+") {
        if (typeof a !== typeof b) throw new BasicError("TM");
        a = a + b;
      } else {
        if (typeof a === "string" || typeof b === "string") throw new BasicError("TM");
        a = a - b;
      }
    }
    return a;
  }
  mul() {
    let a = this.pow();
    while (this.isOp("*") || this.isOp("/")) {
      const op = this.next().v;
      const b = this.pow();
      if (typeof a === "string" || typeof b === "string") throw new BasicError("TM");
      if (op === "/" && b === 0) throw new BasicError("DZ");
      a = op === "*" ? a * b : a / b;
    }
    return a;
  }
  pow() {
    let a = this.unary();
    while (this.isOp("^")) { this.next(); a = a ** this.unary(); }
    if (!isFinite(a) && typeof a === "number") throw new BasicError("OV");
    return a;
  }
  unary() {
    if (this.isOp("-")) { this.next(); const v = this.unary(); if (typeof v === "string") throw new BasicError("TM"); return -v; }
    if (this.isOp("+")) { this.next(); return this.unary(); }
    return this.atom();
  }
  atom() {
    const t = this.next();
    if (t.k === "num") return t.v;
    if (t.k === "str") return t.v;
    if (t.k === "op" && t.v === "(") { const v = this.expr(); this.expectOp(")"); return v; }
    if (t.k === "id") {
      if (this.isOp("(")) return this.getArr(t.v, this.indexList());
      return this.getVar(t.v);
    }
    if (t.k === "kw" && t.v === "PI") return Math.PI;
    if (t.k === "kw" && t.v === "INKEY$") return this.io.inkey?.() ?? "";
    if (t.k === "kw" && FUNCS.has(t.v)) return this.func(t.v);
    throw new BasicError("SN");
  }
  func(f) {
    const paren = this.isOp("(");
    if (!paren && !["RND", "PI", "FRE"].includes(f)) {
      // Sinclair allows "INT x" without brackets
      if (this.d.loose) return this.apply(f, [this.unary()]);
      throw new BasicError("SN");
    }
    const args = [];
    if (paren) {
      this.next();
      if (!this.isOp(")")) {
        args.push(this.expr());
        while (this.isOp(",")) { this.next(); args.push(this.expr()); }
      }
      this.expectOp(")");
    }
    return this.apply(f, args);
  }
  apply(f, a) {
    const n = (i) => { if (typeof a[i] !== "number") throw new BasicError("TM"); return a[i]; };
    const s = (i) => { if (typeof a[i] !== "string") throw new BasicError("TM"); return a[i]; };
    switch (f) {
      case "INT": return Math.floor(n(0));
      case "ABS": return Math.abs(n(0));
      case "SQR": if (n(0) < 0) throw new BasicError("FC"); return Math.sqrt(a[0]);
      case "SIN": return Math.sin(n(0));
      case "COS": return Math.cos(n(0));
      case "TAN": return Math.tan(n(0));
      case "ATN": return Math.atan(n(0));
      case "LOG": if (n(0) <= 0) throw new BasicError("FC"); return Math.log(a[0]);
      case "EXP": return Math.exp(n(0));
      case "SGN": return Math.sign(n(0));
      case "RND": return Math.random();
      case "LEN": return s(0).length;
      case "LEFT$": return s(0).slice(0, Math.max(0, n(1)));
      case "RIGHT$": return n(1) <= 0 ? "" : s(0).slice(-a[1]);
      case "MID$": return s(0).substr(n(1) - 1, a.length > 2 ? n(2) : undefined);
      case "CHR$": return String.fromCharCode(n(0));
      case "ASC": case "CODE": if (!s(0).length) throw new BasicError("FC"); return a[0].charCodeAt(0);
      case "STR$": return this.d.numFmt(n(0)).trim().replace(/^(?=\d)/, this.d.strSpace ? " " : "");
      case "VAL": return parseFloat(s(0)) || 0;
      case "PEEK": return this.io.peek ? this.io.peek(Math.floor(n(0)) & 0xffff) : 0;
      // USR runs machine code where the machine has a real CPU core (io.usr); elsewhere it is an illegal quantity
      case "USR": if (!this.io.usr) throw new BasicError("FC"); return this.io.usr(Math.floor(n(0)) & 0xffff);
      case "FRE": return (this.d.free ?? 38911) - this.used();
      case "POS": return this.io.col();
      default: throw new BasicError("SN");
    }
  }
}

/** Number formatting used by Microsoft BASICs: leading space or minus, trailing space. */
export function msNum(n, digits = 9) {
  let s;
  if (Number.isInteger(n) && Math.abs(n) < 1e9) s = String(Math.abs(n));
  else {
    s = Math.abs(n).toPrecision(digits).replace(/\.?0+(?=e|$)/i, "").replace(/^0\./, ".");
    if (/e/i.test(s)) s = s.toUpperCase().replace(/E\+?/, "E+").replace("E+-", "E-");
  }
  return (n < 0 ? "-" : " ") + s + " ";
}
