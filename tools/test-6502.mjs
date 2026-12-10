// Unit tests for the museum's 6502 core (src/museum/kits/m6502.js), plan F4.3.  node tools/test-6502.mjs
// Hand-written cases with known results (binary and decimal arithmetic, flags, the JMP ($xxFF) page bug, stack, BRK/RTI,
// cycle counts). For the full check, point DORMANN at Klaus Dormann's 6502_functional_test.bin (GPL, not shipped
// here): DORMANN=/path/6502_functional_test.bin node tools/test-6502.mjs  -> it must reach the success trap at $3469.
import { readFileSync } from "node:fs";
import { M6502, OPCODES_6502 } from "../src/museum/kits/m6502.js";

let pass = 0;
const fails = [];
const eq = (got, want, what) => { if (got === want) pass++; else fails.push(`${what}: got ${got}, want ${want}`); };

function cpuWith(bytes, at = 0x200) {
  const mem = new Uint8Array(0x10000);
  mem.set(bytes, at);
  const c = new M6502((a) => mem[a], (a, v) => { mem[a] = v; });
  c.PC = at;
  return { c, mem, run: (n) => { let cy = 0; for (let i = 0; i < n; i++) cy += c.step(); return cy; } };
}

eq(Object.keys(OPCODES_6502).length, 151, "documented opcode count");

{ // LDA/ADC binary with carry and overflow: 0x50 + 0x50 = 0xA0, V set, C clear
  const { c, run } = cpuWith([0x18, 0xa9, 0x50, 0x69, 0x50]);
  run(3); eq(c.A, 0xa0, "ADC 50+50"); eq(c.V, 1, "ADC overflow"); eq(c.C, 0, "ADC no carry"); eq(c.N, 1, "ADC negative");
}
{ // 0xFF + 0x01 = 0x00 with carry and zero
  const { c, run } = cpuWith([0x18, 0xa9, 0xff, 0x69, 0x01]);
  run(3); eq(c.A, 0, "ADC wrap"); eq(c.C, 1, "ADC carry"); eq(c.Z, 1, "ADC zero");
}
{ // decimal: 0x19 + 0x28 = 0x47; 0x99 + 0x01 = 0x00 carry
  const { c, run } = cpuWith([0xf8, 0x18, 0xa9, 0x19, 0x69, 0x28, 0x18, 0xa9, 0x99, 0x69, 0x01]);
  run(4); eq(c.A, 0x47, "BCD 19+28");
  run(3); eq(c.A, 0x00, "BCD 99+01"); eq(c.C, 1, "BCD carry");
}
{ // decimal SBC: 0x42 - 0x13 = 0x29
  const { c, run } = cpuWith([0xf8, 0x38, 0xa9, 0x42, 0xe9, 0x13]);
  run(4); eq(c.A, 0x29, "BCD 42-13"); eq(c.C, 1, "BCD no borrow");
}
{ // binary SBC borrow: 0x10 - 0x20 = 0xF0, C clear
  const { c, run } = cpuWith([0x38, 0xa9, 0x10, 0xe9, 0x20]);
  run(3); eq(c.A, 0xf0, "SBC borrow"); eq(c.C, 0, "SBC carry clear");
}
{ // CMP sets C when A >= operand
  const { c, run } = cpuWith([0xa9, 0x30, 0xc9, 0x30, 0xc9, 0x40]);
  run(2); eq(c.Z, 1, "CMP equal Z"); eq(c.C, 1, "CMP equal C");
  run(1); eq(c.C, 0, "CMP less C"); eq(c.N, 1, "CMP less N");
}
{ // JMP ($02FF) reads the high byte from $0200, not $0300
  const { c, mem, run } = cpuWith([0x6c, 0xff, 0x02], 0x400);
  mem[0x2ff] = 0x34; mem[0x200] = 0x12; mem[0x300] = 0x99;
  run(1); eq(c.PC, 0x1234, "JMP indirect page bug");
}
{ // JSR/RTS round trip and stack pointer
  const { c, mem, run } = cpuWith([0x20, 0x10, 0x02, 0xea], 0x200);
  mem[0x210] = 0x60;
  c.SP = 0xff;
  run(1); eq(c.PC, 0x210, "JSR target"); eq(c.SP, 0xfd, "JSR pushes 2"); eq(mem[0x1ff], 0x02, "JSR return high"); eq(mem[0x1fe], 0x02, "JSR return low (PC-1)");
  run(1); eq(c.PC, 0x203, "RTS returns after JSR");
}
{ // BRK pushes PC+2 and P with B set, RTI restores
  const { c, mem, run } = cpuWith([0x00, 0xea, 0xea]);
  mem[0xfffe] = 0x00; mem[0xffff] = 0x03; mem[0x300] = 0x40;
  c.SP = 0xff; c.C = 1;
  run(1); eq(c.PC, 0x300, "BRK vector"); eq(mem[0x1fd] & 0x10, 0x10, "BRK sets B on stack"); eq(c.I, 1, "BRK sets I");
  run(1); eq(c.PC, 0x202, "RTI returns to PC+2"); eq(c.C, 1, "RTI restores C");
}
{ // cycles: LDA abs,X page cross +1; taken branch +1, to another page +2
  const { c, run } = cpuWith([0xa2, 0x01, 0xbd, 0xff, 0x02], 0x200);
  eq(run(1), 2, "LDX imm cycles"); eq(run(1), 5, "LDA abs,X page cross cycles");
  const b = cpuWith([0x18, 0x90, 0x00], 0x200); b.run(1); eq(b.run(1), 3, "BCC taken same page");
  const d = cpuWith([0x18, 0x90, 0x7f], 0x2f0); d.run(1); eq(d.run(1), 4, "BCC taken other page");
}
{ // ROR through carry, ASL into carry
  const { c, run } = cpuWith([0x38, 0xa9, 0x02, 0x6a, 0x0a]);
  run(3); eq(c.A, 0x81, "ROR with carry in"); eq(c.C, 0, "ROR carry out");
  run(1); eq(c.A, 0x02, "ASL"); eq(c.C, 1, "ASL carry out");
}

if (process.env.DORMANN) {
  const mem = new Uint8Array(readFileSync(process.env.DORMANN));
  const c = new M6502((a) => mem[a], (a, v) => { mem[a] = v; });
  c.PC = 0x400;
  for (let n = 0; n < 2e8; n++) { const pc = c.PC; c.step(); if (c.PC === pc) break; }
  eq(c.PC, 0x3469, `Dormann functional test (trap address, test case $${mem[0x200].toString(16)})`);
}

console.log(`${pass} checks passed, ${fails.length} failed`);
for (const f of fails) console.log("FAIL " + f);
process.exit(fails.length ? 1 : 0);
