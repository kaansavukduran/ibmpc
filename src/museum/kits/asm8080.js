// Tiny two-pass Intel 8080 assembler for the Altair CPU window. The opcode table is built from the
// disassembler, so the two always agree. Supports labels, ORG, DB, DW, EQU, decimal / 12h / 0x12 / 'c' numbers.
import { dis8080 } from "./dis8080.js";

const TABLE = new Map(); // "MVI A,@8" -> opcode
{
  const m = new Uint8Array(65536);
  for (let op = 0; op < 256; op++) {
    m[0] = op;
    const d = dis8080(m, 0);
    if (d.text.startsWith("*")) continue;
    const key = d.text.replace("0000h", "@16").replace("00h", "@8");
    TABLE.set(key, { op, len: d.len });
  }
}
const REGS = new Set(["A", "B", "C", "D", "E", "H", "L", "M", "SP", "PSW"]);

function num(tok, labels, line) {
  const t = tok.trim();
  if (/^'.'$/.test(t)) return t.charCodeAt(1);
  if (/^\$$/.test(t)) return line.pc;
  if (/^0x[0-9a-f]+$/i.test(t)) return parseInt(t.slice(2), 16);
  if (/^[0-9][0-9a-f]*h$/i.test(t)) return parseInt(t.slice(0, -1), 16);
  if (/^[01]+b$/i.test(t)) return parseInt(t.slice(0, -1), 2);
  if (/^[0-9]+$/.test(t)) return parseInt(t, 10);
  const k = t.toUpperCase();
  if (labels.has(k)) return labels.get(k);
  if (labels.pass === 1 && /^[A-Z_][A-Z0-9_]*$/.test(k)) return 0;
  throw new Error(`?${t}`);
}
function expr(s, labels, line) {
  const parts = s.replace(/\s+/g, "").match(/[+-]?[^+-]+/g) || [];
  if (!parts.length) throw new Error("?");
  return parts.reduce((v, p) => (p[0] === "-" ? v - num(p.slice(1), labels, line) : v + num(p.replace(/^\+/, ""), labels, line)), 0) & 0xffff;
}
// split "DB 1,'A',2" operands on commas outside quotes
const splitOps = (s) => (s.trim() ? s.match(/'[^']*'|[^,]+/g).map((x) => x.trim()).filter(Boolean) : []);

export function assemble(src, en) {
  const msg = en
    ? { unk: "unknown instruction", ops: "wrong operands", dup: "label used twice", val: "unknown name or number" }
    : { unk: "bilinmeyen komut", ops: "işlenenler yanlış", dup: "etiket iki kez kullanılmış", val: "bilinmeyen ad ya da sayı" };
  const lines = src.split(/\r?\n/);
  const labels = new Map();
  let out, errors, org;
  for (const pass of [1, 2]) {
    labels.pass = pass;
    out = new Map(); errors = []; org = null;
    let pc = 0;
    lines.forEach((raw, i) => {
      const n = i + 1;
      let s = raw.replace(/;.*$/, "").trim();
      if (!s) return;
      const lab = s.match(/^([A-Za-z_][A-Za-z0-9_]*):\s*/);
      if (lab) {
        const k = lab[1].toUpperCase();
        if (pass === 1) { if (labels.has(k)) errors.push({ n, e: msg.dup }); labels.set(k, pc); }
        s = s.slice(lab[0].length);
        if (!s) return;
      }
      const sp = s.search(/\s/);
      let mn = (sp < 0 ? s : s.slice(0, sp)).toUpperCase();
      let rest = sp < 0 ? "" : s.slice(sp + 1);
      // "NAME EQU 5"
      const eq = rest.match(/^\s*EQU\s+(.+)$/i);
      if (eq) { try { labels.set(mn, expr(eq[1], labels, { pc })); } catch { errors.push({ n, e: msg.val }); } return; }
      const ops = splitOps(rest);
      const emit = (b) => { out.set(pc & 0xffff, b & 0xff); pc = (pc + 1) & 0xffff; };
      try {
        if (mn === "ORG") { pc = expr(ops[0] || "0", labels, { pc }); if (org === null) org = pc; return; }
        if (org === null) org = pc;
        if (mn === "DB") { for (const o of ops) { if (/^'.+'$/.test(o) && o.length > 3) [...o.slice(1, -1)].forEach((c) => emit(c.charCodeAt(0))); else emit(expr(o, labels, { pc })); } return; }
        if (mn === "DW") { for (const o of ops) { const v = expr(o, labels, { pc }); emit(v); emit(v >> 8); } return; }
        if (mn === "DS") { pc = (pc + expr(ops[0], labels, { pc })) & 0xffff; return; }
        const base = `${mn}${ops.length ? " " : ""}`;
        const find = (regs) => {
          const key = (w) => base + ops.map((o, j) => (regs[j] !== null ? regs[j] : w)).join(",");
          if (regs.every((r) => r !== null)) { const h = TABLE.get(key("")); return h ? [h, 0] : null; }
          const h8 = TABLE.get(key("@8")); if (h8) return [h8, 8];
          const h16 = TABLE.get(key("@16")); return h16 ? [h16, 16] : null;
        };
        let regs = ops.map((o) => (REGS.has(o.toUpperCase()) || (mn === "RST" && /^[0-7]$/.test(o)) ? o.toUpperCase() : null));
        let f = find(regs);
        // a label that looks like a register (e.g. "LDA B"): no register form exists, so read it as a name
        if (!f && regs.some((r) => r !== null && r !== "SP" && r !== "PSW")) { const r2 = ops.map((o, j) => (mn === "RST" ? regs[j] : null)); const g = find(r2); if (g) { regs = r2; f = g; } }
        const [hit, w] = f || [null, 0];
        if (!hit) {
          const known = [...TABLE.keys()].some((k) => k.split(" ")[0] === mn);
          errors.push({ n, e: known ? msg.ops : msg.unk });
          return;
        }
        emit(hit.op);
        const ex = ops.findIndex((_, j) => regs[j] === null);
        if (ex >= 0) {
          const v = expr(ops[ex], labels, { pc: pc - 1 });
          emit(v);
          if (w === 16) emit(v >> 8);
        }
      } catch (e) {
        errors.push({ n, e: `${msg.val}: ${String(e.message).replace(/^\?/, "")}` });
      }
    });
  }
  return { bytes: out, errors, org: org ?? 0, size: out.size, labels };
}
