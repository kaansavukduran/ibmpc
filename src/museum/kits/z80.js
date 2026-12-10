// Zilog Z80 core written for the museum (plan F4.4). Decodes opcodes by their bit fields (x, y, z, p, q) instead of a
// 1,300-row table: main page, CB (bits and shifts), ED (block moves, 16-bit math, I/O), DD/FD (IX/IY) and DD CB / FD CB.
// Flags follow the documented behaviour, including the undocumented copies of bits 3 and 5 that most programs ignore.
// Memory and ports go through read/write/inp/out so a machine can map its own ROM traps and screen.
const SZ = new Uint8Array(256), SZP = new Uint8Array(256);
for (let i = 0; i < 256; i++) {
  SZ[i] = (i & 0x80) | (i === 0 ? 0x40 : 0) | (i & 0x28);
  let p = i; p ^= p >> 4; p ^= p >> 2; p ^= p >> 1;
  SZP[i] = SZ[i] | (p & 1 ? 0 : 0x04);
}
const FC = 0x01, FN = 0x02, FP = 0x04, FH = 0x10, FZ = 0x40, FS = 0x80;

export class Z80 {
  constructor(read, write, inp = () => 0xff, out = () => {}) {
    Object.assign(this, { read, write, inp, out });
    this.reset();
  }
  reset() {
    this.A = 0xff; this.F = 0xff; this.B = 0; this.C = 0; this.D = 0; this.E = 0; this.H = 0; this.L = 0;
    this.A_ = 0; this.F_ = 0; this.B_ = 0; this.C_ = 0; this.D_ = 0; this.E_ = 0; this.H_ = 0; this.L_ = 0;
    this.IX = 0xffff; this.IY = 0xffff; this.SP = 0xffff; this.PC = 0; this.I = 0; this.R = 0;
    this.IFF1 = 0; this.IFF2 = 0; this.IM = 0; this.halted = false; this.cycles = 0;
  }
  // 16-bit register pairs
  get BC() { return (this.B << 8) | this.C; } set BC(v) { this.B = (v >> 8) & 0xff; this.C = v & 0xff; }
  get DE() { return (this.D << 8) | this.E; } set DE(v) { this.D = (v >> 8) & 0xff; this.E = v & 0xff; }
  get HL() { return (this.H << 8) | this.L; } set HL(v) { this.H = (v >> 8) & 0xff; this.L = v & 0xff; }
  get AF() { return (this.A << 8) | this.F; } set AF(v) { this.A = (v >> 8) & 0xff; this.F = v & 0xff; }
  r16(a) { return this.read(a & 0xffff) | (this.read((a + 1) & 0xffff) << 8); }
  w16(a, v) { this.write(a & 0xffff, v & 0xff); this.write((a + 1) & 0xffff, (v >> 8) & 0xff); }
  fetch() { const v = this.read(this.PC); this.PC = (this.PC + 1) & 0xffff; return v; }
  fetch16() { const v = this.r16(this.PC); this.PC = (this.PC + 2) & 0xffff; return v; }
  push(v) { this.SP = (this.SP - 2) & 0xffff; this.w16(this.SP, v); }
  pop() { const v = this.r16(this.SP); this.SP = (this.SP + 2) & 0xffff; return v; }
  incR() { this.R = (this.R & 0x80) | ((this.R + 1) & 0x7f); }

  /** Maskable interrupt (IM 1: RST 38h; IM 2: vector table at I*256 + bus byte). */
  irq(bus = 0xff) {
    if (!this.IFF1) return 0;
    if (this.halted) { this.halted = false; this.PC = (this.PC + 1) & 0xffff; }
    this.IFF1 = this.IFF2 = 0; this.incR();
    if (this.IM === 2) { this.push(this.PC); this.PC = this.r16((this.I << 8) | bus); this.cycles += 19; return 19; }
    this.push(this.PC); this.PC = 0x38; this.cycles += 13; return 13;
  }
  nmi() { if (this.halted) { this.halted = false; this.PC = (this.PC + 1) & 0xffff; } this.IFF1 = 0; this.push(this.PC); this.PC = 0x66; this.cycles += 11; }

  /** Runs one instruction and returns its T-state count. */
  step() {
    const op = this.fetch();
    this.incR();
    const t = this.exec(op, 0);
    this.cycles += t;
    if (this.halted) this.PC = (this.PC - 1) & 0xffff; // HALT repeats until an interrupt
    return t;
  }

  // ---- register access by 3-bit code; idx: 0 = HL, 1 = IX, 2 = IY ----
  getR(r, idx, d) {
    switch (r) {
      case 0: return this.B; case 1: return this.C; case 2: return this.D; case 3: return this.E;
      case 4: return idx === 1 ? this.IX >> 8 : idx === 2 ? this.IY >> 8 : this.H;
      case 5: return idx === 1 ? this.IX & 0xff : idx === 2 ? this.IY & 0xff : this.L;
      case 6: return this.read(this.addrHL(idx, d));
      default: return this.A;
    }
  }
  setR(r, v, idx, d) {
    v &= 0xff;
    switch (r) {
      case 0: this.B = v; break; case 1: this.C = v; break; case 2: this.D = v; break; case 3: this.E = v; break;
      case 4: if (idx === 1) this.IX = (this.IX & 0xff) | (v << 8); else if (idx === 2) this.IY = (this.IY & 0xff) | (v << 8); else this.H = v; break;
      case 5: if (idx === 1) this.IX = (this.IX & 0xff00) | v; else if (idx === 2) this.IY = (this.IY & 0xff00) | v; else this.L = v; break;
      case 6: this.write(this.addrHL(idx, d), v); break;
      default: this.A = v;
    }
  }
  addrHL(idx, d) { return idx === 1 ? (this.IX + d) & 0xffff : idx === 2 ? (this.IY + d) & 0xffff : this.HL; }
  getHLx(idx) { return idx === 1 ? this.IX : idx === 2 ? this.IY : this.HL; }
  setHLx(idx, v) { v &= 0xffff; if (idx === 1) this.IX = v; else if (idx === 2) this.IY = v; else this.HL = v; }
  getRP(p, idx) { return p === 0 ? this.BC : p === 1 ? this.DE : p === 2 ? this.getHLx(idx) : this.SP; }
  setRP(p, v, idx) { v &= 0xffff; if (p === 0) this.BC = v; else if (p === 1) this.DE = v; else if (p === 2) this.setHLx(idx, v); else this.SP = v; }
  getRP2(p, idx) { return p === 3 ? this.AF : this.getRP(p, idx); }
  setRP2(p, v, idx) { if (p === 3) this.AF = v; else this.setRP(p, v, idx); }
  cond(y) {
    const f = this.F;
    switch (y) {
      case 0: return !(f & FZ); case 1: return !!(f & FZ); case 2: return !(f & FC); case 3: return !!(f & FC);
      case 4: return !(f & FP); case 5: return !!(f & FP); case 6: return !(f & FS); default: return !!(f & FS);
    }
  }

  // ---- arithmetic ----
  add8(v, c = 0) {
    const a = this.A, r = a + v + c;
    this.F = SZ[r & 0xff] | ((r >> 8) & FC) | ((a ^ v ^ r) & FH) | (((a ^ ~v) & (a ^ r) & 0x80) ? FP : 0);
    this.A = r & 0xff;
  }
  sub8(v, c = 0, store = true) {
    const a = this.A, r = a - v - c;
    const f = SZ[r & 0xff] | FN | ((r >> 8) & FC) | ((a ^ v ^ r) & FH) | (((a ^ v) & (a ^ r) & 0x80) ? FP : 0);
    if (store) { this.F = f; this.A = r & 0xff; } else this.F = (f & ~0x28) | (v & 0x28); // CP: bits 3,5 from the operand
  }
  alu(y, v) {
    switch (y) {
      case 0: return this.add8(v);
      case 1: return this.add8(v, this.F & FC);
      case 2: return this.sub8(v);
      case 3: return this.sub8(v, this.F & FC);
      case 4: this.A &= v; this.F = SZP[this.A] | FH; return;
      case 5: this.A ^= v; this.F = SZP[this.A]; return;
      case 6: this.A |= v; this.F = SZP[this.A]; return;
      default: return this.sub8(v, 0, false);
    }
  }
  inc8(v) { const r = (v + 1) & 0xff; this.F = (this.F & FC) | SZ[r] | (r === 0x80 ? FP : 0) | ((r & 0x0f) === 0 ? FH : 0); return r; }
  dec8(v) { const r = (v - 1) & 0xff; this.F = (this.F & FC) | SZ[r] | FN | (r === 0x7f ? FP : 0) | ((r & 0x0f) === 0x0f ? FH : 0); return r; }
  add16(a, b) {
    const r = a + b;
    this.F = (this.F & (FS | FZ | FP)) | ((r >> 16) & FC) | (((a ^ b ^ r) >> 8) & FH) | ((r >> 8) & 0x28);
    return r & 0xffff;
  }
  adc16(b) {
    const a = this.HL, c = this.F & FC, r = a + b + c;
    this.F = ((r >> 8) & (FS | 0x28)) | ((r & 0xffff) === 0 ? FZ : 0) | ((r >> 16) & FC) | (((a ^ b ^ r) >> 8) & FH) | (((a ^ ~b) & (a ^ r) & 0x8000) ? FP : 0);
    this.HL = r & 0xffff;
  }
  sbc16(b) {
    const a = this.HL, c = this.F & FC, r = a - b - c;
    this.F = ((r >> 8) & (FS | 0x28)) | ((r & 0xffff) === 0 ? FZ : 0) | ((r >> 16) & FC) | FN | (((a ^ b ^ r) >> 8) & FH) | (((a ^ b) & (a ^ r) & 0x8000) ? FP : 0);
    this.HL = r & 0xffff;
  }
  rot(y, v) {
    let r, c;
    switch (y) {
      case 0: c = v >> 7; r = ((v << 1) | c) & 0xff; break; // RLC
      case 1: c = v & 1; r = (v >> 1) | (c << 7); break; // RRC
      case 2: c = v >> 7; r = ((v << 1) | (this.F & FC)) & 0xff; break; // RL
      case 3: c = v & 1; r = (v >> 1) | ((this.F & FC) << 7); break; // RR
      case 4: c = v >> 7; r = (v << 1) & 0xff; break; // SLA
      case 5: c = v & 1; r = (v >> 1) | (v & 0x80); break; // SRA
      case 6: c = v >> 7; r = ((v << 1) | 1) & 0xff; break; // SLL (undocumented)
      default: c = v & 1; r = v >> 1; // SRL
    }
    this.F = SZP[r] | c;
    return r;
  }

  exec(op, idx) {
    const x = op >> 6, y = (op >> 3) & 7, z = op & 7, p = y >> 1, q = y & 1;
    if (x === 1) {
      if (op === 0x76) { this.halted = true; return 4; }
      // with IX/IY, (HL) becomes (IX+d) and the other side keeps plain H/L
      if (idx && (y === 6 || z === 6)) {
        const d = (this.fetch() << 24) >> 24;
        if (y === 6) this.write(this.addrHL(idx, d), this.getR(z, 0));
        else this.setR(y, this.read(this.addrHL(idx, d)), 0);
        return 19;
      }
      this.setR(y, this.getR(z, idx, 0), idx, 0);
      return y === 6 || z === 6 ? 7 : idx ? 8 : 4;
    }
    if (x === 2) {
      if (z === 6 && idx) { const d = (this.fetch() << 24) >> 24; this.alu(y, this.read(this.addrHL(idx, d))); return 19; }
      this.alu(y, this.getR(z, idx, 0));
      return z === 6 ? 7 : idx ? 8 : 4;
    }
    if (x === 0) {
      switch (z) {
        case 0:
          if (y === 0) return 4; // NOP
          if (y === 1) { const t = this.AF; this.AF = (this.A_ << 8) | this.F_; this.A_ = t >> 8; this.F_ = t & 0xff; return 4; }
          if (y === 2) { const d = (this.fetch() << 24) >> 24; this.B = (this.B - 1) & 0xff; if (this.B) { this.PC = (this.PC + d) & 0xffff; return 13; } return 8; }
          { const d = (this.fetch() << 24) >> 24; if (y === 3 || this.cond(y - 4)) { this.PC = (this.PC + d) & 0xffff; return 12; } return 7; }
        case 1:
          if (!q) { this.setRP(p, this.fetch16(), idx); return idx ? 14 : 10; }
          this.setHLx(idx, this.add16(this.getHLx(idx), this.getRP(p, idx))); return idx ? 15 : 11;
        case 2: {
          if (p === 0) { if (q) this.A = this.read(this.BC); else this.write(this.BC, this.A); return 7; }
          if (p === 1) { if (q) this.A = this.read(this.DE); else this.write(this.DE, this.A); return 7; }
          const a = this.fetch16();
          if (p === 2) { if (q) this.setHLx(idx, this.r16(a)); else this.w16(a, this.getHLx(idx)); return idx ? 20 : 16; }
          if (q) this.A = this.read(a); else this.write(a, this.A); return 13;
        }
        case 3: this.setRP(p, this.getRP(p, idx) + (q ? -1 : 1), idx); return idx ? 10 : 6;
        case 4: case 5: {
          if (y === 6 && idx) { const d = (this.fetch() << 24) >> 24, a = this.addrHL(idx, d); this.write(a, z === 4 ? this.inc8(this.read(a)) : this.dec8(this.read(a))); return 23; }
          const v = this.getR(y, idx, 0);
          this.setR(y, z === 4 ? this.inc8(v) : this.dec8(v), idx, 0);
          return y === 6 ? 11 : idx ? 8 : 4;
        }
        case 6: {
          if (y === 6 && idx) { const d = (this.fetch() << 24) >> 24; this.write(this.addrHL(idx, d), this.fetch()); return 19; }
          this.setR(y, this.fetch(), idx, 0); return y === 6 ? 10 : idx ? 11 : 7;
        }
        default: {
          const a = this.A, f = this.F;
          switch (y) {
            case 0: this.A = ((a << 1) | (a >> 7)) & 0xff; this.F = (f & (FS | FZ | FP)) | (this.A & (0x28 | FC)); break; // RLCA
            case 1: this.A = ((a >> 1) | (a << 7)) & 0xff; this.F = (f & (FS | FZ | FP)) | (this.A & 0x28) | (a & FC); break; // RRCA
            case 2: this.A = ((a << 1) | (f & FC)) & 0xff; this.F = (f & (FS | FZ | FP)) | (this.A & 0x28) | (a >> 7); break; // RLA
            case 3: this.A = ((a >> 1) | ((f & FC) << 7)) & 0xff; this.F = (f & (FS | FZ | FP)) | (this.A & 0x28) | (a & FC); break; // RRA
            case 4: { // DAA
              let corr = 0, c = f & FC;
              if ((f & FH) || (a & 0x0f) > 9) corr = 6;
              if (c || a > 0x99) { corr |= 0x60; c = FC; }
              const r = f & FN ? (a - corr) & 0xff : (a + corr) & 0xff;
              const h = f & FN ? ((f & FH) && (a & 0x0f) < 6 ? FH : 0) : ((a & 0x0f) > 9 ? FH : 0);
              this.A = r; this.F = SZP[r] | (f & FN) | c | h; break;
            }
            case 5: this.A = a ^ 0xff; this.F = (f & (FS | FZ | FP | FC)) | FH | FN | (this.A & 0x28); break; // CPL
            case 6: this.F = (f & (FS | FZ | FP)) | FC | (a & 0x28); break; // SCF
            default: this.F = ((f & (FS | FZ | FP | FC)) | ((f & FC) << 4) | (a & 0x28)) ^ FC; // CCF
          }
          return 4;
        }
      }
    }
    // x === 3
    switch (z) {
      case 0: if (this.cond(y)) { this.PC = this.pop(); return 11; } return 5;
      case 1:
        if (!q) { this.setRP2(p, this.pop(), idx); return idx ? 14 : 10; }
        if (p === 0) { this.PC = this.pop(); return 10; }
        if (p === 1) { // EXX
          for (const r of ["B", "C", "D", "E", "H", "L"]) { const t = this[r]; this[r] = this[r + "_"]; this[r + "_"] = t; }
          return 4;
        }
        if (p === 2) { this.PC = this.getHLx(idx); return idx ? 8 : 4; }
        this.SP = this.getHLx(idx); return idx ? 10 : 6;
      case 2: { const a = this.fetch16(); if (this.cond(y)) this.PC = a; return 10; }
      case 3:
        switch (y) {
          case 0: this.PC = this.fetch16(); return 10;
          case 1: return this.execCB(idx);
          case 2: { const n = this.fetch(); this.out((this.A << 8) | n, this.A); return 11; }
          case 3: { const n = this.fetch(); this.A = this.inp((this.A << 8) | n) & 0xff; return 11; }
          case 4: { const v = this.r16(this.SP); this.w16(this.SP, this.getHLx(idx)); this.setHLx(idx, v); return idx ? 23 : 19; }
          case 5: { const t = this.DE; this.DE = this.HL; this.HL = t; return 4; }
          case 6: this.IFF1 = this.IFF2 = 0; return 4;
          default: this.IFF1 = this.IFF2 = 1; return 4;
        }
      case 4: { const a = this.fetch16(); if (this.cond(y)) { this.push(this.PC); this.PC = a; return 17; } return 10; }
      case 5:
        if (!q) { this.push(this.getRP2(p, idx)); return idx ? 15 : 11; }
        if (p === 0) { const a = this.fetch16(); this.push(this.PC); this.PC = a; return 17; }
        if (p === 1 || p === 3) { const o = this.fetch(); this.incR(); return 4 + this.exec(o, p === 1 ? 1 : 2); } // DD / FD prefix
        return this.execED();
      case 6: this.alu(y, this.fetch()); return 7;
      default: this.push(this.PC); this.PC = y * 8; return 11;
    }
  }

  execCB(idx) {
    let d = 0;
    if (idx) d = (this.fetch() << 24) >> 24;
    const op = this.fetch();
    if (!idx) this.incR();
    const x = op >> 6, y = (op >> 3) & 7, z = op & 7;
    const mem = idx || z === 6;
    const a = this.addrHL(idx, d);
    const v = idx ? this.read(a) : this.getR(z, 0, 0);
    if (x === 1) { // BIT
      const r = v & (1 << y);
      // bits 3 and 5: from the value for registers, from the address high byte for (HL)/(IX+d)
      const xy = mem ? (a >> 8) & 0x28 : v & 0x28;
      this.F = (this.F & FC) | FH | (r ? r & FS : FZ | FP) | xy;
      return idx ? 20 : z === 6 ? 12 : 8;
    }
    const r = x === 0 ? this.rot(y, v) : x === 2 ? v & ~(1 << y) : v | (1 << y);
    if (idx) { this.write(a, r); if (z !== 6) this.setR(z, r, 0, 0); return 23; } // DDCB also copies to a register (undocumented)
    this.setR(z, r, 0, 0);
    return z === 6 ? 15 : 8;
  }

  execED() {
    const op = this.fetch();
    this.incR();
    const x = op >> 6, y = (op >> 3) & 7, z = op & 7, p = y >> 1, q = y & 1;
    if (x === 1) {
      switch (z) {
        case 0: { const v = this.inp(this.BC) & 0xff; if (y !== 6) this.setR(y, v, 0, 0); this.F = (this.F & FC) | SZP[v]; return 12; }
        case 1: this.out(this.BC, y === 6 ? 0 : this.getR(y, 0, 0)); return 12;
        case 2: if (q) this.adc16(this.getRP(p, 0)); else this.sbc16(this.getRP(p, 0)); return 15;
        case 3: { const a = this.fetch16(); if (q) this.setRP(p, this.r16(a), 0); else this.w16(a, this.getRP(p, 0)); return 20; }
        case 4: { const v = this.A; this.A = 0; this.sub8(v); return 8; } // NEG
        case 5: this.PC = this.pop(); this.IFF1 = this.IFF2; return 14; // RETN / RETI
        case 6: this.IM = [0, 0, 1, 2][y & 3]; return 8;
        default:
          switch (y) {
            case 0: this.I = this.A; return 9;
            case 1: this.R = this.A; return 9;
            case 2: this.A = this.I; this.F = (this.F & FC) | SZ[this.A] | (this.IFF2 ? FP : 0); return 9;
            case 3: this.A = this.R; this.F = (this.F & FC) | SZ[this.A] | (this.IFF2 ? FP : 0); return 9;
            case 4: { // RRD
              const m = this.read(this.HL);
              this.write(this.HL, ((this.A << 4) | (m >> 4)) & 0xff);
              this.A = (this.A & 0xf0) | (m & 0x0f); this.F = (this.F & FC) | SZP[this.A]; return 18;
            }
            case 5: { // RLD
              const m = this.read(this.HL);
              this.write(this.HL, ((m << 4) | (this.A & 0x0f)) & 0xff);
              this.A = (this.A & 0xf0) | (m >> 4); this.F = (this.F & FC) | SZP[this.A]; return 18;
            }
            default: return 8; // NOP
          }
      }
    }
    if (x === 2 && y >= 4 && z <= 3) return this.block(y, z);
    return 8; // undefined ED opcodes act as NOP
  }

  // LDI/LDD/LDIR/LDDR, CPI/CPD/CPIR/CPDR, INI.., OUTI..
  block(y, z) {
    const dir = y & 1 ? -1 : 1, rep = y >= 6;
    if (z === 0) {
      const v = this.read(this.HL);
      this.write(this.DE, v);
      this.HL = this.HL + dir; this.DE = this.DE + dir; this.BC = this.BC - 1;
      const n = (v + this.A) & 0xff;
      this.F = (this.F & (FS | FZ | FC)) | (this.BC ? FP : 0) | (n & 0x08) | ((n << 4) & 0x20);
      if (rep && this.BC) { this.PC = (this.PC - 2) & 0xffff; return 21; }
      return 16;
    }
    if (z === 1) {
      const v = this.read(this.HL), r = (this.A - v) & 0xff;
      const h = (this.A ^ v ^ r) & FH;
      this.HL = this.HL + dir; this.BC = this.BC - 1;
      const n = (r - (h ? 1 : 0)) & 0xff;
      this.F = (this.F & FC) | FN | (SZ[r] & ~0x28) | h | (this.BC ? FP : 0) | (n & 0x08) | ((n << 4) & 0x20);
      if (rep && this.BC && r !== 0) { this.PC = (this.PC - 2) & 0xffff; return 21; }
      return 16;
    }
    if (z === 2) {
      const v = this.inp(this.BC) & 0xff;
      this.write(this.HL, v); this.HL = this.HL + dir; this.B = (this.B - 1) & 0xff;
      this.F = SZ[this.B] | FN;
      if (rep && this.B) { this.PC = (this.PC - 2) & 0xffff; return 21; }
      return 16;
    }
    const v = this.read(this.HL);
    this.B = (this.B - 1) & 0xff; this.out(this.BC, v); this.HL = this.HL + dir;
    this.F = SZ[this.B] | FN;
    if (rep && this.B) { this.PC = (this.PC - 2) & 0xffff; return 21; }
    return 16;
  }
}
