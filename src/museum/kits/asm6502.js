// Two-pass MOS 6502 assembler for the CPU window of the Apple II, C64 and PET (plan F5.1). The opcode table comes
// from the disassembler, so the two always agree. Syntax follows the 1970s-80s habit: LDA #$41, STA $D020,
// LDA ($FB),Y, JMP ($0300), BNE LOOP, ASL A. Numbers: 65, $41, 0x41, %0100_0001, 'A'; expressions with + and -,
// and < / > for the low / high byte. Directives: ORG (also *=), DB/.BYTE, DW/.WORD, DS, EQU (also NAME = value),
// and TEXT/.TEXT "..." for strings. Zero page is chosen when the value is known in the first pass and below 256.
import { OPS, LEN } from "./dis6502.js";

const TABLE = new Map(); // "LDA" -> { imm: 0xA9, zp: 0xA5, ... }
for (const [op, [mn, mode]] of Object.entries(OPS)) {
  if (!TABLE.has(mn)) TABLE.set(mn, {});
  TABLE.get(mn)[mode] = Number(op);
}
export const MNEMONICS_6502 = [...TABLE.keys()];

class AsmError extends Error {}

function num(tok, labels, pc) {
  const t = tok.trim();
  if (/^'.'?$/.test(t)) return t.charCodeAt(1);
  if (t === "*") return pc;
  if (/^\$[0-9a-f]+$/i.test(t)) return parseInt(t.slice(1), 16);
  if (/^0x[0-9a-f]+$/i.test(t)) return parseInt(t.slice(2), 16);
  if (/^%[01_]+$/.test(t)) return parseInt(t.slice(1).replace(/_/g, ""), 2);
  if (/^[0-9]+$/.test(t)) return parseInt(t, 10);
  const k = t.toUpperCase();
  if (labels.has(k)) return labels.get(k);
  if (/^[A-Z_.][A-Z0-9_.]*$/.test(k)) { if (labels.pass === 1) return null; throw new AsmError(t); }
  throw new AsmError(t);
}
// value of an expression, or null in pass 1 when it names a label not defined yet
function expr(s, labels, pc) {
  let t = s.replace(/\s+/g, "");
  let part = 0;
  if (t[0] === "<") { part = 1; t = t.slice(1); } else if (t[0] === ">") { part = 2; t = t.slice(1); }
  const parts = t.match(/'.'|[+-]?(?:'.'|[^+-]+)/g);
  if (!parts || parts.join("") !== t) throw new AsmError(s);
  let v = 0;
  for (const p of parts) {
    const neg = p[0] === "-", body = /^[+-]/.test(p) ? p.slice(1) : p;
    const n = num(body, labels, pc);
    if (n === null) return null;
    v += neg ? -n : n;
  }
  v &= 0xffff;
  return part === 1 ? v & 0xff : part === 2 ? v >> 8 : v;
}
const splitOps = (s) => (s.trim() ? s.match(/"[^"]*"|'[^']*'|[^,]+/g).map((x) => x.trim()).filter(Boolean) : []);

// operand text -> { modes: [preferred...], e: expression text }
function parseOperand(o) {
  const t = o.trim();
  if (!t) return { kind: "none" };
  if (/^A$/i.test(t)) return { kind: "acc" };
  if (t[0] === "#") return { kind: "imm", e: t.slice(1) };
  let m;
  if ((m = t.match(/^\((.+),\s*X\)$/i))) return { kind: "izx", e: m[1] };
  if ((m = t.match(/^\((.+)\)\s*,\s*Y$/i))) return { kind: "izy", e: m[1] };
  if ((m = t.match(/^\((.+)\)$/))) return { kind: "ind", e: m[1] };
  if ((m = t.match(/^(.+),\s*X$/i))) return { kind: "x", e: m[1] };
  if ((m = t.match(/^(.+),\s*Y$/i))) return { kind: "y", e: m[1] };
  return { kind: "plain", e: t };
}

export function assemble6502(src, en) {
  const msg = en
    ? { unk: "unknown instruction", ops: "this instruction has no such addressing mode", dup: "label used twice", val: "unknown name or number", far: "branch target too far (more than 128 bytes)", big: "value does not fit in one byte" }
    : { unk: "bilinmeyen komut", ops: "bu komutun böyle bir adresleme biçimi yok", dup: "etiket iki kez kullanılmış", val: "bilinmeyen ad ya da sayı", far: "dal hedefi çok uzak (128 bayttan fazla)", big: "değer bir bayta sığmıyor" };
  const lines = src.split(/\r?\n/);
  const labels = new Map();
  const wide = new Set(); // lines that must use the 16-bit form (decided in pass 1)
  let out, errors, org;
  for (const pass of [1, 2]) {
    labels.pass = pass;
    out = new Map(); errors = []; org = null;
    let pc = 0;
    lines.forEach((raw, i) => {
      const n = i + 1;
      let s = raw.replace(/;.*$/, "").trim();
      if (!s) return;
      const err = (e) => { if (pass === 2) errors.push({ n, e }); };
      // "LABEL:" or a label in column 1 followed by an instruction
      let lab = s.match(/^([A-Za-z_.][A-Za-z0-9_.]*):\s*/);
      if (!lab && /^[A-Za-z_.]/.test(raw) && !/^\s/.test(raw)) {
        const w = s.match(/^([A-Za-z_.][A-Za-z0-9_.]*)(\s+|$)/);
        if (w && !TABLE.has(w[1].toUpperCase()) && !/^(\.?ORG|\.?BYTE|DB|DW|\.?WORD|DS|\.?TEXT|EQU)$/i.test(w[1]) && !/^\s*(=|EQU\b)/i.test(s.slice(w[0].length))) lab = w;
      }
      if (lab) {
        const k = lab[1].toUpperCase();
        if (pass === 1) { if (labels.has(k)) errors.push({ n, e: msg.dup }); labels.set(k, pc); }
        s = s.slice(lab[0].length).trim();
        if (!s) return;
      }
      // "NAME = value", "NAME EQU value", "*= $C000"
      let m = s.match(/^\*\s*=\s*(.+)$/);
      if (m) s = "ORG " + m[1];
      m = s.match(/^([A-Za-z_.][A-Za-z0-9_.]*)\s*(?:=|\s+EQU\s+)(.+)$/i);
      if (m) {
        try { const v = expr(m[2], labels, pc); if (v !== null) labels.set(m[1].toUpperCase(), v); else err(msg.val); } catch { err(msg.val); }
        return;
      }
      const sp = s.search(/\s/);
      const mn = (sp < 0 ? s : s.slice(0, sp)).toUpperCase().replace(/^\./, "");
      const rest = sp < 0 ? "" : s.slice(sp + 1).trim();
      const emit = (b) => { out.set(pc & 0xffff, b & 0xff); pc = (pc + 1) & 0xffff; };
      const val = (e) => { const v = expr(e, labels, pc); return v === null ? 0 : v; };
      try {
        if (mn === "ORG") { pc = val(rest || "0"); if (org === null) org = pc; return; }
        if (org === null) org = pc;
        if (mn === "DB" || mn === "BYTE" || mn === "TEXT") {
          for (const o of splitOps(rest)) {
            if (/^".*"$/.test(o) || (/^'.*'$/.test(o) && o.length > 3)) [...o.slice(1, -1)].forEach((c) => emit(c.charCodeAt(0)));
            else { const v = val(o); if (v > 255 && pass === 2) err(msg.big); emit(v); }
          }
          return;
        }
        if (mn === "DW" || mn === "WORD") { for (const o of splitOps(rest)) { const v = val(o); emit(v); emit(v >> 8); } return; }
        if (mn === "DS") { pc = (pc + val(rest)) & 0xffff; return; }
        const modes = TABLE.get(mn);
        if (!modes) { err(msg.unk); return; }
        const p = parseOperand(rest);
        let mode = null, v = 0;
        if (p.kind === "none") mode = modes.imp !== undefined ? "imp" : modes.acc !== undefined ? "acc" : null;
        else if (p.kind === "acc") mode = modes.acc !== undefined ? "acc" : null;
        else if (p.kind === "imm" || p.kind === "izx" || p.kind === "izy" || p.kind === "ind") mode = modes[p.kind] !== undefined ? p.kind : null;
        else if (modes.rel !== undefined && p.kind === "plain") mode = "rel";
        else {
          const raw = expr(p.e, labels, pc);
          if (pass === 1 && (raw === null || raw > 255)) wide.add(n);
          const [zm, am] = p.kind === "x" ? ["zpx", "abx"] : p.kind === "y" ? ["zpy", "aby"] : ["zp", "abs"];
          const zpOk = modes[zm] !== undefined, absOk = modes[am] !== undefined;
          mode = (!wide.has(n) && zpOk) || !absOk ? (zpOk ? zm : null) : am;
          if (mode === zm && pass === 2 && raw > 255) { err(msg.big); }
        }
        if (!mode) { err(msg.ops); return; }
        const start = pc;
        emit(modes[mode]);
        const len = LEN[mode];
        if (len === 1) return;
        v = val(p.e);
        if (mode === "rel") {
          const d = v - ((start + 2) & 0xffff);
          const dd = d > 0x7fff ? d - 0x10000 : d < -0x7fff ? d + 0x10000 : d;
          if ((dd < -128 || dd > 127) && pass === 2) err(msg.far);
          emit(dd & 0xff);
          return;
        }
        if (len === 2) { if (v > 255 && pass === 2) err(msg.big); emit(v); }
        else { emit(v); emit(v >> 8); }
      } catch (e) {
        err(e instanceof AsmError ? `${msg.val}: ${e.message}` : msg.val);
      }
    });
  }
  return { bytes: out, errors, org: org ?? 0, size: out.size, labels };
}
