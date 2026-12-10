// MOS 6502 core written for the museum (plan F4.3). All 151 documented opcodes, binary and decimal (BCD) ADC/SBC,
// the stack at $0100-$01FF, IRQ/NMI/BRK. Memory goes through read(a)/write(a, v) so a machine can map ROM traps and
// soft switches. Cycle counts are the documented base counts plus the page-cross and branch-taken extras.
export class M6502 {
  constructor(read, write) {
    this.read = read; this.write = write;
    this.A = 0; this.X = 0; this.Y = 0; this.SP = 0xfd; this.PC = 0;
    this.N = 0; this.V = 0; this.D = 0; this.I = 1; this.Z = 0; this.C = 0;
    this.cycles = 0;
  }
  get P() { return (this.N << 7) | (this.V << 6) | 0x20 | (this.D << 3) | (this.I << 2) | (this.Z << 1) | this.C; }
  set P(v) { this.N = (v >> 7) & 1; this.V = (v >> 6) & 1; this.D = (v >> 3) & 1; this.I = (v >> 2) & 1; this.Z = (v >> 1) & 1; this.C = v & 1; }
  reset() { this.SP = 0xfd; this.I = 1; this.PC = this.r16(0xfffc); }
  r16(a) { return this.read(a) | (this.read((a + 1) & 0xffff) << 8); }
  push(v) { this.write(0x100 | this.SP, v & 0xff); this.SP = (this.SP - 1) & 0xff; }
  pull() { this.SP = (this.SP + 1) & 0xff; return this.read(0x100 | this.SP); }
  nz(v) { this.N = (v >> 7) & 1; this.Z = v === 0 ? 1 : 0; return v; }
  irq(nmi = false) {
    if (!nmi && this.I) return;
    this.push(this.PC >> 8); this.push(this.PC); this.push(this.P & ~0x10);
    this.I = 1; this.PC = this.r16(nmi ? 0xfffa : 0xfffe); this.cycles += 7;
  }
  /** Runs one instruction and returns its cycle count. */
  step() {
    const op = this.read(this.PC);
    this.PC = (this.PC + 1) & 0xffff;
    const e = OPS[op];
    if (!e) { this.cycles += 2; this.illegal = op; return 2; } // undocumented opcode: treated as a 2-cycle NOP
    let extra = 0;
    const [fn, mode, cyc] = e;
    let addr = 0;
    switch (mode) {
      case IMP: case ACC: break;
      case IMM: addr = this.PC; this.PC = (this.PC + 1) & 0xffff; break;
      case ZP: addr = this.read(this.PC); this.PC = (this.PC + 1) & 0xffff; break;
      case ZPX: addr = (this.read(this.PC) + this.X) & 0xff; this.PC = (this.PC + 1) & 0xffff; break;
      case ZPY: addr = (this.read(this.PC) + this.Y) & 0xff; this.PC = (this.PC + 1) & 0xffff; break;
      case ABS: addr = this.r16(this.PC); this.PC = (this.PC + 2) & 0xffff; break;
      case ABX: case ABY: {
        const b = this.r16(this.PC); this.PC = (this.PC + 2) & 0xffff;
        addr = (b + (mode === ABX ? this.X : this.Y)) & 0xffff;
        if (PAGE_PENALTY.has(op) && (b & 0xff00) !== (addr & 0xff00)) extra++;
        break;
      }
      case IND: { // JMP ($xxFF) wraps inside the page: the real 6502 bug
        const p = this.r16(this.PC); this.PC = (this.PC + 2) & 0xffff;
        addr = this.read(p) | (this.read((p & 0xff00) | ((p + 1) & 0xff)) << 8);
        break;
      }
      case IZX: { const z = (this.read(this.PC) + this.X) & 0xff; this.PC = (this.PC + 1) & 0xffff; addr = this.read(z) | (this.read((z + 1) & 0xff) << 8); break; }
      case IZY: {
        const z = this.read(this.PC); this.PC = (this.PC + 1) & 0xffff;
        const b = this.read(z) | (this.read((z + 1) & 0xff) << 8);
        addr = (b + this.Y) & 0xffff;
        if (PAGE_PENALTY.has(op) && (b & 0xff00) !== (addr & 0xff00)) extra++;
        break;
      }
      case REL: {
        const o = this.read(this.PC); this.PC = (this.PC + 1) & 0xffff;
        addr = (this.PC + (o < 0x80 ? o : o - 256)) & 0xffff;
        break;
      }
    }
    extra += fn(this, addr, mode) || 0;
    const n = cyc + extra;
    this.cycles += n;
    return n;
  }
}

const IMP = 0, ACC = 1, IMM = 2, ZP = 3, ZPX = 4, ZPY = 5, ABS = 6, ABX = 7, ABY = 8, IND = 9, IZX = 10, IZY = 11, REL = 12;
const PAGE_PENALTY = new Set([0x7d, 0x79, 0x71, 0x3d, 0x39, 0x31, 0xdd, 0xd9, 0xd1, 0x5d, 0x59, 0x51, 0xbd, 0xb9, 0xb1, 0xbe, 0xbc, 0x1d, 0x19, 0x11, 0xfd, 0xf9, 0xf1]);

function adc(c, v) {
  if (c.D) {
    let lo = (c.A & 0x0f) + (v & 0x0f) + c.C;
    let hi = (c.A >> 4) + (v >> 4);
    if (lo > 9) { lo += 6; hi++; }
    const bin = (c.A + v + c.C) & 0xff;
    c.Z = bin === 0 ? 1 : 0;
    c.N = (hi >> 3) & 1;
    c.V = (~(c.A ^ v) & (c.A ^ (hi << 4)) & 0x80) ? 1 : 0;
    if (hi > 9) hi += 6;
    c.C = hi > 15 ? 1 : 0;
    c.A = ((hi << 4) | (lo & 0x0f)) & 0xff;
    return;
  }
  const r = c.A + v + c.C;
  c.V = (~(c.A ^ v) & (c.A ^ r) & 0x80) ? 1 : 0;
  c.C = r > 0xff ? 1 : 0;
  c.A = c.nz(r & 0xff);
}
function sbc(c, v) {
  if (c.D) {
    const bin = c.A - v - (1 - c.C);
    let lo = (c.A & 0x0f) - (v & 0x0f) - (1 - c.C);
    let hi = (c.A >> 4) - (v >> 4);
    if (lo < 0) { lo -= 6; hi--; }
    if (hi < 0) hi -= 6;
    c.V = ((c.A ^ v) & (c.A ^ bin) & 0x80) ? 1 : 0;
    c.C = bin >= 0 ? 1 : 0;
    c.nz(bin & 0xff);
    c.A = ((hi << 4) | (lo & 0x0f)) & 0xff;
    return;
  }
  const r = c.A - v - (1 - c.C);
  c.V = ((c.A ^ v) & (c.A ^ r) & 0x80) ? 1 : 0;
  c.C = r >= 0 ? 1 : 0;
  c.A = c.nz(r & 0xff);
}
const cmp = (c, reg, v) => { const r = reg - v; c.C = r >= 0 ? 1 : 0; c.nz(r & 0xff); };
const branch = (cond) => (c, a) => {
  if (!cond(c)) return 0;
  const x = (c.PC & 0xff00) !== (a & 0xff00) ? 2 : 1;
  c.PC = a;
  return x;
};
// read-modify-write helper: works on A (accumulator mode) or memory
const rmw = (f) => (c, a, m) => { if (m === ACC) c.A = c.nz(f(c, c.A)); else { const v = f(c, c.read(a)); c.write(a, v); c.nz(v); } };
const asl = (c, v) => { c.C = v >> 7; return (v << 1) & 0xff; };
const lsr = (c, v) => { c.C = v & 1; return v >> 1; };
const rol = (c, v) => { const r = ((v << 1) | c.C) & 0xff; c.C = v >> 7; return r; };
const ror = (c, v) => { const r = (v >> 1) | (c.C << 7); c.C = v & 1; return r; };

const F = {
  ADC: (c, a) => adc(c, c.read(a)), SBC: (c, a) => sbc(c, c.read(a)),
  AND: (c, a) => { c.A = c.nz(c.A & c.read(a)); }, ORA: (c, a) => { c.A = c.nz(c.A | c.read(a)); }, EOR: (c, a) => { c.A = c.nz(c.A ^ c.read(a)); },
  ASL: rmw(asl), LSR: rmw(lsr), ROL: rmw(rol), ROR: rmw(ror),
  BIT: (c, a) => { const v = c.read(a); c.Z = (c.A & v) === 0 ? 1 : 0; c.N = (v >> 7) & 1; c.V = (v >> 6) & 1; },
  BPL: branch((c) => !c.N), BMI: branch((c) => c.N), BVC: branch((c) => !c.V), BVS: branch((c) => c.V),
  BCC: branch((c) => !c.C), BCS: branch((c) => c.C), BNE: branch((c) => !c.Z), BEQ: branch((c) => c.Z),
  BRK: (c) => { c.PC = (c.PC + 1) & 0xffff; c.push(c.PC >> 8); c.push(c.PC); c.push(c.P | 0x10); c.I = 1; c.PC = c.r16(0xfffe); },
  CMP: (c, a) => cmp(c, c.A, c.read(a)), CPX: (c, a) => cmp(c, c.X, c.read(a)), CPY: (c, a) => cmp(c, c.Y, c.read(a)),
  DEC: (c, a) => { const v = (c.read(a) - 1) & 0xff; c.write(a, v); c.nz(v); }, INC: (c, a) => { const v = (c.read(a) + 1) & 0xff; c.write(a, v); c.nz(v); },
  DEX: (c) => { c.X = c.nz((c.X - 1) & 0xff); }, DEY: (c) => { c.Y = c.nz((c.Y - 1) & 0xff); },
  INX: (c) => { c.X = c.nz((c.X + 1) & 0xff); }, INY: (c) => { c.Y = c.nz((c.Y + 1) & 0xff); },
  CLC: (c) => { c.C = 0; }, SEC: (c) => { c.C = 1; }, CLI: (c) => { c.I = 0; }, SEI: (c) => { c.I = 1; },
  CLV: (c) => { c.V = 0; }, CLD: (c) => { c.D = 0; }, SED: (c) => { c.D = 1; },
  JMP: (c, a) => { c.PC = a; },
  JSR: (c, a) => { const r = (c.PC - 1) & 0xffff; c.push(r >> 8); c.push(r); c.PC = a; },
  RTS: (c) => { const lo = c.pull(); c.PC = (((c.pull() << 8) | lo) + 1) & 0xffff; },
  RTI: (c) => { c.P = c.pull(); const lo = c.pull(); c.PC = (c.pull() << 8) | lo; },
  LDA: (c, a) => { c.A = c.nz(c.read(a)); }, LDX: (c, a) => { c.X = c.nz(c.read(a)); }, LDY: (c, a) => { c.Y = c.nz(c.read(a)); },
  STA: (c, a) => c.write(a, c.A), STX: (c, a) => c.write(a, c.X), STY: (c, a) => c.write(a, c.Y),
  NOP: () => {},
  PHA: (c) => c.push(c.A), PHP: (c) => c.push(c.P | 0x10), PLA: (c) => { c.A = c.nz(c.pull()); }, PLP: (c) => { c.P = c.pull(); },
  TAX: (c) => { c.X = c.nz(c.A); }, TAY: (c) => { c.Y = c.nz(c.A); }, TXA: (c) => { c.A = c.nz(c.X); }, TYA: (c) => { c.A = c.nz(c.Y); },
  TSX: (c) => { c.X = c.nz(c.SP); }, TXS: (c) => { c.SP = c.X; },
};

// opcode table: [mnemonic, mode, base cycles]
const TABLE = {
  0x69: ["ADC", IMM, 2], 0x65: ["ADC", ZP, 3], 0x75: ["ADC", ZPX, 4], 0x6d: ["ADC", ABS, 4], 0x7d: ["ADC", ABX, 4], 0x79: ["ADC", ABY, 4], 0x61: ["ADC", IZX, 6], 0x71: ["ADC", IZY, 5],
  0x29: ["AND", IMM, 2], 0x25: ["AND", ZP, 3], 0x35: ["AND", ZPX, 4], 0x2d: ["AND", ABS, 4], 0x3d: ["AND", ABX, 4], 0x39: ["AND", ABY, 4], 0x21: ["AND", IZX, 6], 0x31: ["AND", IZY, 5],
  0x0a: ["ASL", ACC, 2], 0x06: ["ASL", ZP, 5], 0x16: ["ASL", ZPX, 6], 0x0e: ["ASL", ABS, 6], 0x1e: ["ASL", ABX, 7],
  0x90: ["BCC", REL, 2], 0xb0: ["BCS", REL, 2], 0xf0: ["BEQ", REL, 2], 0x30: ["BMI", REL, 2], 0xd0: ["BNE", REL, 2], 0x10: ["BPL", REL, 2], 0x50: ["BVC", REL, 2], 0x70: ["BVS", REL, 2],
  0x24: ["BIT", ZP, 3], 0x2c: ["BIT", ABS, 4], 0x00: ["BRK", IMP, 7],
  0x18: ["CLC", IMP, 2], 0xd8: ["CLD", IMP, 2], 0x58: ["CLI", IMP, 2], 0xb8: ["CLV", IMP, 2],
  0xc9: ["CMP", IMM, 2], 0xc5: ["CMP", ZP, 3], 0xd5: ["CMP", ZPX, 4], 0xcd: ["CMP", ABS, 4], 0xdd: ["CMP", ABX, 4], 0xd9: ["CMP", ABY, 4], 0xc1: ["CMP", IZX, 6], 0xd1: ["CMP", IZY, 5],
  0xe0: ["CPX", IMM, 2], 0xe4: ["CPX", ZP, 3], 0xec: ["CPX", ABS, 4], 0xc0: ["CPY", IMM, 2], 0xc4: ["CPY", ZP, 3], 0xcc: ["CPY", ABS, 4],
  0xc6: ["DEC", ZP, 5], 0xd6: ["DEC", ZPX, 6], 0xce: ["DEC", ABS, 6], 0xde: ["DEC", ABX, 7], 0xca: ["DEX", IMP, 2], 0x88: ["DEY", IMP, 2],
  0x49: ["EOR", IMM, 2], 0x45: ["EOR", ZP, 3], 0x55: ["EOR", ZPX, 4], 0x4d: ["EOR", ABS, 4], 0x5d: ["EOR", ABX, 4], 0x59: ["EOR", ABY, 4], 0x41: ["EOR", IZX, 6], 0x51: ["EOR", IZY, 5],
  0xe6: ["INC", ZP, 5], 0xf6: ["INC", ZPX, 6], 0xee: ["INC", ABS, 6], 0xfe: ["INC", ABX, 7], 0xe8: ["INX", IMP, 2], 0xc8: ["INY", IMP, 2],
  0x4c: ["JMP", ABS, 3], 0x6c: ["JMP", IND, 5], 0x20: ["JSR", ABS, 6],
  0xa9: ["LDA", IMM, 2], 0xa5: ["LDA", ZP, 3], 0xb5: ["LDA", ZPX, 4], 0xad: ["LDA", ABS, 4], 0xbd: ["LDA", ABX, 4], 0xb9: ["LDA", ABY, 4], 0xa1: ["LDA", IZX, 6], 0xb1: ["LDA", IZY, 5],
  0xa2: ["LDX", IMM, 2], 0xa6: ["LDX", ZP, 3], 0xb6: ["LDX", ZPY, 4], 0xae: ["LDX", ABS, 4], 0xbe: ["LDX", ABY, 4],
  0xa0: ["LDY", IMM, 2], 0xa4: ["LDY", ZP, 3], 0xb4: ["LDY", ZPX, 4], 0xac: ["LDY", ABS, 4], 0xbc: ["LDY", ABX, 4],
  0x4a: ["LSR", ACC, 2], 0x46: ["LSR", ZP, 5], 0x56: ["LSR", ZPX, 6], 0x4e: ["LSR", ABS, 6], 0x5e: ["LSR", ABX, 7],
  0xea: ["NOP", IMP, 2],
  0x09: ["ORA", IMM, 2], 0x05: ["ORA", ZP, 3], 0x15: ["ORA", ZPX, 4], 0x0d: ["ORA", ABS, 4], 0x1d: ["ORA", ABX, 4], 0x19: ["ORA", ABY, 4], 0x01: ["ORA", IZX, 6], 0x11: ["ORA", IZY, 5],
  0x48: ["PHA", IMP, 3], 0x08: ["PHP", IMP, 3], 0x68: ["PLA", IMP, 4], 0x28: ["PLP", IMP, 4],
  0x2a: ["ROL", ACC, 2], 0x26: ["ROL", ZP, 5], 0x36: ["ROL", ZPX, 6], 0x2e: ["ROL", ABS, 6], 0x3e: ["ROL", ABX, 7],
  0x6a: ["ROR", ACC, 2], 0x66: ["ROR", ZP, 5], 0x76: ["ROR", ZPX, 6], 0x6e: ["ROR", ABS, 6], 0x7e: ["ROR", ABX, 7],
  0x40: ["RTI", IMP, 6], 0x60: ["RTS", IMP, 6],
  0xe9: ["SBC", IMM, 2], 0xe5: ["SBC", ZP, 3], 0xf5: ["SBC", ZPX, 4], 0xed: ["SBC", ABS, 4], 0xfd: ["SBC", ABX, 4], 0xf9: ["SBC", ABY, 4], 0xe1: ["SBC", IZX, 6], 0xf1: ["SBC", IZY, 5],
  0x38: ["SEC", IMP, 2], 0xf8: ["SED", IMP, 2], 0x78: ["SEI", IMP, 2],
  0x85: ["STA", ZP, 3], 0x95: ["STA", ZPX, 4], 0x8d: ["STA", ABS, 4], 0x9d: ["STA", ABX, 5], 0x99: ["STA", ABY, 5], 0x81: ["STA", IZX, 6], 0x91: ["STA", IZY, 6],
  0x86: ["STX", ZP, 3], 0x96: ["STX", ZPY, 4], 0x8e: ["STX", ABS, 4], 0x84: ["STY", ZP, 3], 0x94: ["STY", ZPX, 4], 0x8c: ["STY", ABS, 4],
  0xaa: ["TAX", IMP, 2], 0xa8: ["TAY", IMP, 2], 0xba: ["TSX", IMP, 2], 0x8a: ["TXA", IMP, 2], 0x9a: ["TXS", IMP, 2], 0x98: ["TYA", IMP, 2],
};
const OPS = new Array(256).fill(null);
for (const [k, [m, mode, cyc]] of Object.entries(TABLE)) OPS[+k] = [F[m], mode, cyc];
export const OPCODES_6502 = Object.fromEntries(Object.entries(TABLE).map(([k, [m]]) => [k, m]));
