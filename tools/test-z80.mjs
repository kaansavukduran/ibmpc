// Unit tests for the museum's Z80 core (src/museum/kits/z80.js) and disassembler, plan F4.4.  node tools/test-z80.mjs
// Hand-written cases with known results. For the full check, point ZEX at zexdoc.com or zexall.com (Frank Cringle's
// instruction exercisers, GPL, not shipped here): ZEX=/path/zexdoc.com node tools/test-z80.mjs  -> every line must say OK.
import { readFileSync } from "node:fs";
import { Z80 } from "../src/museum/kits/z80.js";
import { disZ80 } from "../src/museum/kits/disz80.js";
import { assembleZ80, Z80_FORMS } from "../src/museum/kits/asmz80.js";

let pass = 0;
const fails = [];
const eq = (got, want, what) => { if (got === want) pass++; else fails.push(`${what}: got ${got}, want ${want}`); };
function cpuWith(bytes, at = 0x8000) {
  const mem = new Uint8Array(0x10000);
  mem.set(bytes, at);
  const c = new Z80((a) => mem[a], (a, v) => { mem[a] = v; });
  c.PC = at; c.SP = 0xff00;
  return { c, mem, run: (n) => { let t = 0; for (let i = 0; i < n; i++) t += c.step(); return t; } };
}

{ const { c, run } = cpuWith([0x3e, 0x7f, 0xc6, 0x01]); // LD A,7F; ADD A,1 -> 80, overflow, half carry
  run(2); eq(c.A, 0x80, "ADD"); eq(c.F & 0x04, 0x04, "ADD overflow (P/V)"); eq(c.F & 0x10, 0x10, "ADD half carry"); eq(c.F & 0x80, 0x80, "ADD sign"); }
{ const { c, run } = cpuWith([0x3e, 0x15, 0xc6, 0x27, 0x27]); // BCD 15 + 27 = 42 after DAA
  run(3); eq(c.A, 0x42, "DAA after ADD"); }
{ const { c, run } = cpuWith([0x3e, 0x10, 0xd6, 0x20]); // SUB: borrow
  run(2); eq(c.A, 0xf0, "SUB"); eq(c.F & 0x01, 1, "SUB carry"); eq(c.F & 0x02, 2, "SUB sets N"); }
{ const { c, run } = cpuWith([0x06, 0x03, 0x3e, 0x00, 0x3c, 0x10, 0xfd]); // LD B,3; LD A,0; loop: INC A; DJNZ loop
  run(2 + 6); eq(c.A, 3, "DJNZ loop runs B times"); eq(c.B, 0, "DJNZ ends at B=0"); }
{ const { c, mem, run } = cpuWith([0x21, 0x00, 0x90, 0x11, 0x00, 0xa0, 0x01, 0x04, 0x00, 0xed, 0xb0]); // LDIR 4 bytes
  mem.set([1, 2, 3, 4], 0x9000);
  run(3); const t = run(4);
  eq([...mem.slice(0xa000, 0xa004)].join(), "1,2,3,4", "LDIR copies"); eq(c.BC, 0, "LDIR BC=0"); eq(t, 21 * 3 + 16, "LDIR T-states"); }
{ const { c, mem, run } = cpuWith([0xdd, 0x21, 0x00, 0x90, 0xdd, 0x36, 0x02, 0x55, 0xdd, 0x7e, 0x02]); // IX+d store and load
  run(3); eq(mem[0x9002], 0x55, "LD (IX+2),n"); eq(c.A, 0x55, "LD A,(IX+2)"); }
{ const { c, run } = cpuWith([0xcd, 0x10, 0x80, 0x76, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0x01, 0x2a, 0x00, 0xc9]); // CALL / RET
  run(1); eq(c.PC, 0x8010, "CALL target"); eq(c.SP, 0xfefe, "CALL pushes");
  run(2); eq(c.PC, 0x8003, "RET returns"); eq(c.BC, 42, "LD BC,nn"); }
{ const { c, run } = cpuWith([0x3e, 0x81, 0xcb, 0x07, 0xcb, 0x7f]); // RLC A; BIT 7,A
  run(2); eq(c.A, 0x03, "RLC"); eq(c.F & 1, 1, "RLC carry"); run(1); eq(c.F & 0x40, 0x40, "BIT 7 of 03 is zero"); }
{ const { c, run } = cpuWith([0x37, 0x3f, 0xd9]); // SCF; CCF; EXX
  run(2); eq(c.F & 1, 0, "CCF flips carry"); eq(c.F & 0x10, 0x10, "CCF puts old carry in H"); }
{ const { c, run } = cpuWith([0x21, 0xff, 0x7f, 0x01, 0x01, 0x00, 0xb7, 0xed, 0x4a]); // OR A clears carry; ADC HL,BC overflow
  run(4); eq(c.HL, 0x8000, "ADC HL"); eq(c.F & 0x04, 0x04, "ADC HL overflow"); }
// disassembler round-trip on a few known encodings
const dis = (b) => disZ80((a) => b[a - 0x100] ?? 0, 0x100).text;
eq(dis([0x3e, 0x41]), "LD A,$41", "dis LD A,n"); eq(dis([0xd7]), "RST $10", "dis RST"); eq(dis([0xdd, 0xcb, 0x03, 0xc6]), "SET 0,(IX+$03)", "dis DDCB");
eq(dis([0xed, 0xb0]), "LDIR", "dis LDIR"); eq(dis([0xfd, 0x7e, 0xfe]), "LD A,(IY-$02)", "dis IY-d"); eq(dis([0x10, 0xfe]), "DJNZ $0100", "dis DJNZ");

{ // assembler (plan F5.3): every disassembled form assembles back to code that disassembles to the same text
  const seqs = [];
  for (let op = 0; op < 256; op++) if (![0xcb, 0xdd, 0xed, 0xfd].includes(op)) seqs.push([op]);
  for (let op = 0; op < 256; op++) seqs.push([0xcb, op], [0xed, op]);
  for (const pre of [0xdd, 0xfd]) for (let op = 0; op < 256; op++) { if (![0xcb, 0xdd, 0xed, 0xfd].includes(op)) seqs.push([pre, op]); seqs.push([pre, 0xcb, 0x05, op]); }
  let ok = 0, tried = 0;
  for (const sq of seqs) {
    const m = [...sq, 0x12, 0x34, 0x56], d = disZ80((a) => m[a - 0x8000] ?? 0, 0x8000);
    if (d.text.startsWith(".DB") || d.text === "?" || d.text === "CB") continue;
    if ((sq[0] === 0xdd || sq[0] === 0xfd) && !/I[XY]/.test(d.text)) continue; // prefix without effect: same as the plain opcode
    tried++;
    const r = assembleZ80(`  ORG $8000\n  ${d.text}`);
    const back = disZ80((a) => r.bytes.get(a) ?? 0, 0x8000);
    if (!r.errors.length && back.text === d.text && back.len <= d.len) ok++; // ED 63 = LD (nn),HL also has a shorter canonical form
    else if (fails.length < 30) fails.push(`z80 asm round trip ${d.text}: ${back.text} ${JSON.stringify(r.errors)}`);
  }
  eq(ok, tried, `assembler round trip of ${tried} encodings (${Z80_FORMS} forms)`);
}
{ // an assembled program runs: count the bytes of a 0-terminated string with a loop, labels, JR, DJNZ, EQU, DEFM
  const r = assembleZ80(`N EQU 3
        ORG $8000
START:  LD HL,MSG
        LD B,0
LOOP    LD A,(HL)
        OR A
        JR Z,DONE
        INC B
        INC HL
        JR LOOP
DONE    LD C,B          ; C = length
        LD B,N
        XOR A
ADD3    ADD A,10
        DJNZ ADD3       ; A = 30
        LD (IX+1),A
        HALT
MSG     DEFM "Z80!"
        DB 0`);
  eq(r.errors.length, 0, "z80 assembled program has no errors");
  const bytes = []; for (let a = 0x8000; a < 0x8040; a++) bytes.push(r.bytes.get(a) ?? 0);
  const { c, mem, run } = cpuWith(bytes, 0x8000);
  c.IX = 0x9000;
  for (let i = 0; i < 500 && !c.halted; i++) run(1);
  eq(c.C, 4, "assembled loop counts the string"); eq(c.A, 30, "assembled DJNZ loop"); eq(mem[0x9001], 30, "assembled LD (IX+1),A");
}
{ // errors carry line numbers; JR range is checked
  const r = assembleZ80("  ORG 0\n  LD A,(BC),1\n  FOO A\n  JR FAR\n  DS 200\nFAR: RET");
  eq(r.errors.map((e) => e.n).join(","), "2,3,4", "z80 assembler error lines");
}

if (process.env.ZEX) {
  const mem = new Uint8Array(0x10000);
  mem.set(readFileSync(process.env.ZEX), 0x100);
  mem[0] = 0x76; mem[5] = 0xc9;
  const c = new Z80((a) => mem[a], (a, v) => { mem[a] = v; });
  c.PC = 0x100; c.SP = 0xf000;
  let out = "";
  while (c.PC !== 0) {
    if (c.PC === 5) { if (c.C === 2) out += String.fromCharCode(c.E); else if (c.C === 9) { let a = c.DE; while (mem[a] !== 0x24) out += String.fromCharCode(mem[a++]); } }
    c.step();
  }
  const lines = out.split("\n").filter((l) => /\.\.\.\./.test(l));
  eq(lines.length > 0 && lines.every((l) => /OK/.test(l)), true, `ZEX: ${lines.filter((l) => !/OK/.test(l)).join(" | ") || lines.length + " sections OK"}`);
  console.log(`ZEX: ${lines.length} sections, ${lines.filter((l) => /OK/.test(l)).length} OK`);
}

console.log(`${pass} checks passed, ${fails.length} failed`);
for (const f of fails) console.log("FAIL " + f);
process.exit(fails.length ? 1 : 0);
