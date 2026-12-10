// Two-pass Zilog Z80 assembler for the CPU window of the ZX Spectrum and TRS-80 (plan F5.3). The table is generated
// from the disassembler (plain, CB, ED, DD/FD and DD CB / FD CB forms), so the two always agree. Zilog syntax:
// LD A,(IX+5), JR NZ,LOOP, DJNZ LOOP, EX AF,AF', OUT ($FE),A, RST $10. Numbers: 65, $41, 41h, 0x41, %01000001, 'A';
// $ alone is the current address. Directives: ORG, DB/DEFB/DEFM, DW/DEFW, DS/DEFS, EQU (also NAME = value).
import { disZ80 } from "./disz80.js";

const TABLE = new Map(); // "LD A,(IX+@d)" -> { t: [bytes, "d" marks the displacement slot], k: 8 | 16 | "rel" | 0 }
{
  const add = (bytes, dSlot) => {
    const probe = [...bytes, 0, 0, 0];
    if (dSlot != null) probe.splice(dSlot, 0, 0); // DD CB d op: the displacement sits before the opcode
    const x = disZ80((a) => probe[a] ?? 0, 0);
    if (x.text.startsWith(".DB") || x.text === "?" || x.text === "CB") return;
    let key = x.text;
    const rel = /^(JR|DJNZ)\b/.test(key);
    const hasD = /\((I[XY])[+-]\$[0-9A-F]{2}\)/.test(key);
    key = key.replace(/\((I[XY])[+-]\$[0-9A-F]{2}\)/, "($1+@d)");
    let k = 0;
    if (!/^RST/.test(key)) {
      if (/\$[0-9A-F]{4}/.test(key)) { key = key.replace(/\$[0-9A-F]{4}/, "@16"); k = rel ? "rel" : 16; }
      else if (/\$[0-9A-F]{2}/.test(key)) { key = key.replace(/\$[0-9A-F]{2}/, "@8"); k = 8; }
    }
    if (TABLE.has(key)) return;
    const t = [...bytes];
    if (hasD) { if (dSlot != null) t.splice(dSlot, 0, "d"); else t.push("d"); }
    TABLE.set(key, { t, k });
  };
  for (let op = 0; op < 256; op++) if (![0xcb, 0xdd, 0xed, 0xfd].includes(op)) add([op]);
  for (let op = 0; op < 256; op++) add([0xcb, op]);
  for (let op = 0; op < 256; op++) add([0xed, op]);
  for (const pre of [0xdd, 0xfd]) {
    for (let op = 0; op < 256; op++) {
      if ([0xcb, 0xdd, 0xed, 0xfd].includes(op)) continue;
      const probe = [pre, op, 0, 0, 0], x = disZ80((a) => probe[a] ?? 0, 0);
      if (/I[XY]/.test(x.text)) add([pre, op]);
    }
    // the documented form has 6 in the low bits; the others are undocumented copies, so they come second
    for (let op = 0; op < 256; op++) if ((op & 7) === 6) add([pre, 0xcb, op], 2);
    for (let op = 0; op < 256; op++) if ((op & 7) !== 6) add([pre, 0xcb, op], 2);
  }
}
export const Z80_FORMS = TABLE.size;
const NAMES = new Set(["A", "B", "C", "D", "E", "H", "L", "I", "R", "AF", "AF'", "BC", "DE", "HL", "SP", "IX", "IY", "IXH", "IXL", "IYH", "IYL",
  "NZ", "Z", "NC", "PO", "PE", "P", "M", "(C)", "(HL)", "(BC)", "(DE)", "(SP)", "(IX)", "(IY)"]);

class AsmError extends Error {}
function num(tok, labels, pc) {
  const t = tok.trim();
  if (/^'.'?$/.test(t)) return t.charCodeAt(1);
  if (t === "$") return pc;
  if (/^\$[0-9a-f]+$/i.test(t)) return parseInt(t.slice(1), 16);
  if (/^0x[0-9a-f]+$/i.test(t)) return parseInt(t.slice(2), 16);
  if (/^[0-9][0-9a-f]*h$/i.test(t)) return parseInt(t.slice(0, -1), 16);
  if (/^%[01_]+$/.test(t)) return parseInt(t.slice(1).replace(/_/g, ""), 2);
  if (/^[0-9]+$/.test(t)) return parseInt(t, 10);
  const k = t.toUpperCase();
  if (labels.has(k)) return labels.get(k);
  if (/^[A-Z_.][A-Z0-9_.]*$/.test(k) && labels.pass === 1) return null;
  throw new AsmError(t);
}
function expr(s, labels, pc) {
  const t = s.replace(/\s+/g, "");
  const parts = t.match(/[+-]?(?:'.'|[^+-]+)/g);
  if (!parts || parts.join("") !== t) throw new AsmError(s);
  let v = 0;
  for (const p of parts) {
    const neg = p[0] === "-", n = num(/^[+-]/.test(p) ? p.slice(1) : p, labels, pc);
    if (n === null) return null;
    v += neg ? -n : n;
  }
  return v;
}
const splitOps = (s) => (s.trim() ? s.replace(/AF'/gi, "AF\u0001").match(/"[^"]*"|'[^']'|[^,]+/g).map((x) => x.trim().replace("\u0001", "'")).filter(Boolean) : []);

// one operand -> [pattern, expression or null]; several candidate patterns for numbers
function forms(o) {
  const u = o.toUpperCase().replace(/\s+/g, "");
  if (NAMES.has(u) || /^\$[0-3][08]$/.test(u)) return [[u, null]];
  let m = u.match(/^\((I[XY])([+-].+)\)$/);
  if (m) return [[`(${m[1]}+@d)`, m[2]]];
  if (/^\(.+\)$/.test(u)) return [["(@16)", o.trim().slice(1, -1)], ["(@8)", o.trim().slice(1, -1)]];
  if (/^[0-7]$/.test(u)) return [[u, null], ["@8", o], ["@16", o]]; // BIT 3,A / IM 1
  return [["@8", o], ["@16", o]];
}

export function assembleZ80(src, en) {
  const msg = en
    ? { unk: "unknown instruction", ops: "this instruction does not take these operands", dup: "label used twice", val: "unknown name or number", far: "jump target too far for JR/DJNZ (more than 128 bytes)", big: "value does not fit in one byte" }
    : { unk: "bilinmeyen komut", ops: "bu komut bu işlenenleri almaz", dup: "etiket iki kez kullanılmış", val: "bilinmeyen ad ya da sayı", far: "JR/DJNZ için hedef çok uzak (128 bayttan fazla)", big: "değer bir bayta sığmıyor" };
  const lines = src.split(/\r?\n/);
  const labels = new Map();
  const knownMn = new Set([...TABLE.keys()].map((k) => k.split(" ")[0]));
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
      let lab = s.match(/^([A-Za-z_.][A-Za-z0-9_.]*):\s*/);
      if (!lab && !/^\s/.test(raw)) {
        const w = s.match(/^([A-Za-z_.][A-Za-z0-9_.]*)(\s+|$)/);
        if (w && !knownMn.has(w[1].toUpperCase()) && !/^(ORG|DB|DEFB|DEFM|DW|DEFW|DS|DEFS|EQU)$/i.test(w[1]) && !/^\s*(=|EQU\b)/i.test(s.slice(w[0].length))) lab = w;
      }
      if (lab) {
        const k = lab[1].toUpperCase();
        if (pass === 1) { if (labels.has(k)) errors.push({ n, e: msg.dup }); labels.set(k, pc); }
        s = s.slice(lab[0].length).trim();
        if (!s) return;
      }
      let m = s.match(/^([A-Za-z_.][A-Za-z0-9_.]*)\s*(?:=|\s+EQU\s+)(.+)$/i);
      if (m) {
        try { const v = expr(m[2], labels, pc); if (v !== null) labels.set(m[1].toUpperCase(), v & 0xffff); else err(msg.val); } catch { err(msg.val); }
        return;
      }
      const sp = s.search(/\s/);
      const mn = (sp < 0 ? s : s.slice(0, sp)).toUpperCase();
      const rest = sp < 0 ? "" : s.slice(sp + 1).trim();
      const emit = (b) => { out.set(pc & 0xffff, b & 0xff); pc = (pc + 1) & 0xffff; };
      const val = (e) => { const v = expr(e, labels, pc); return v === null ? 0 : v; };
      try {
        if (mn === "ORG") { pc = val(rest || "0") & 0xffff; if (org === null) org = pc; return; }
        if (org === null) org = pc;
        if (mn === "DB" || mn === "DEFB" || mn === "DEFM") {
          for (const o of splitOps(rest)) {
            if (/^".*"$/.test(o)) [...o.slice(1, -1)].forEach((c) => emit(c.charCodeAt(0)));
            else { const v = val(o); if ((v > 255 || v < -128) && pass === 2) err(msg.big); emit(v); }
          }
          return;
        }
        if (mn === "DW" || mn === "DEFW") { for (const o of splitOps(rest)) { const v = val(o); emit(v); emit(v >> 8); } return; }
        if (mn === "DS" || mn === "DEFS") { pc = (pc + val(rest)) & 0xffff; return; }
        if (!knownMn.has(mn)) { err(msg.unk); return; }
        let ops = splitOps(rest);
        if (mn === "RST" && ops.length === 1) { const v = val(ops[0]); ops = ["$" + (v & 0xff).toString(16).toUpperCase().padStart(2, "0")]; }
        const tryOps = (list) => {
          // all combinations of each operand's candidate forms; the first that the table knows wins
          const cand = list.map(forms);
          const combos = cand.reduce((acc, f) => acc.flatMap((c) => f.map((x) => [...c, x])), [[]]);
          for (const c of combos) {
            const key = mn + (c.length ? " " + c.map((x) => x[0]).join(",") : "");
            const hit = TABLE.get(key);
            if (hit) return [hit, c];
          }
          return null;
        };
        let f = tryOps(ops);
        // "SUB A,B" / "ADD B" style: allow and drop or add the A operand
        if (!f && ["SUB", "AND", "XOR", "OR", "CP"].includes(mn) && ops.length === 2 && /^A$/i.test(ops[0])) f = tryOps(ops.slice(1));
        if (!f && ["ADD", "ADC", "SBC"].includes(mn) && ops.length === 1) f = tryOps(["A", ops[0]]);
        if (!f) { err(msg.ops); return; }
        const [hit, combo] = f;
        const start = pc;
        const dE = combo.find((x) => x[0].includes("@d")), nE = combo.find((x) => /@(8|16)/.test(x[0]));
        for (const b of hit.t) {
          if (b === "d") { const v = val(dE[1]); if ((v < -128 || v > 127) && pass === 2) err(msg.big); emit(v); }
          else emit(b);
        }
        if (!hit.k || !nE) return;
        const v = val(nE[1]);
        if (hit.k === "rel") {
          let d = (v - ((start + 2) & 0xffff)) & 0xffff; if (d > 0x7fff) d -= 0x10000;
          if ((d < -128 || d > 127) && pass === 2) err(msg.far);
          emit(d);
        } else if (hit.k === 8) { if ((v > 255 || v < -128) && pass === 2) err(msg.big); emit(v); }
        else { emit(v); emit(v >> 8); }
      } catch (e) {
        err(e instanceof AsmError ? `${msg.val}: ${e.message}` : msg.val);
      }
    });
  }
  return { bytes: out, errors, org: org ?? 0, size: out.size, labels };
}
