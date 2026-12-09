// Intel 8080 CPU core (complete instruction set, no I/O devices). Bus watchers let the front panel
// show how often each address/data bit was lit, like the real lamps do.
const PARITY = new Uint8Array(256).map((_, i) => { let p = 0, x = i; while (x) { p ^= x & 1; x >>= 1; } return p ? 0 : 1; });

export class I8080 {
  constructor(mem) {
    this.mem = mem || new Uint8Array(65536);
    this.reset();
    this.onAccess = null; // (addr, data) for every memory access
    this.limit = 65536; // installed RAM: above it reads give FF (floating bus) and writes are lost
  }
  reset() {
    this.a = this.b = this.c = this.d = this.e = this.h = this.l = 0;
    this.sp = 0; this.pc = 0;
    this.fs = this.fz = this.fac = this.fp = this.fcy = 0;
    this.halted = false; this.inte = false;
    this.cycles = 0;
  }
  rd(a) { a &= 0xffff; const v = a < this.limit ? this.mem[a] : 0xff; this.onAccess?.(a, v); return v; }
  wr(a, v) { a &= 0xffff; if (a < this.limit) this.mem[a] = v & 0xff; this.onAccess?.(a, v & 0xff); }
  fetch() { const v = this.rd(this.pc); this.pc = (this.pc + 1) & 0xffff; return v; }
  fetch16() { const lo = this.fetch(); return lo | (this.fetch() << 8); }
  get bc() { return (this.b << 8) | this.c; } set bc(v) { this.b = (v >> 8) & 255; this.c = v & 255; }
  get de() { return (this.d << 8) | this.e; } set de(v) { this.d = (v >> 8) & 255; this.e = v & 255; }
  get hl() { return (this.h << 8) | this.l; } set hl(v) { this.h = (v >> 8) & 255; this.l = v & 255; }
  get f() { return (this.fs << 7) | (this.fz << 6) | (this.fac << 4) | (this.fp << 2) | 2 | this.fcy; }
  set f(v) { this.fs = (v >> 7) & 1; this.fz = (v >> 6) & 1; this.fac = (v >> 4) & 1; this.fp = (v >> 2) & 1; this.fcy = v & 1; }
  szp(v) { v &= 255; this.fs = v >> 7; this.fz = v === 0 ? 1 : 0; this.fp = PARITY[v]; return v; }
  getR(i) {
    switch (i) { case 0: return this.b; case 1: return this.c; case 2: return this.d; case 3: return this.e;
      case 4: return this.h; case 5: return this.l; case 6: return this.rd(this.hl); default: return this.a; }
  }
  setR(i, v) {
    v &= 255;
    switch (i) { case 0: this.b = v; break; case 1: this.c = v; break; case 2: this.d = v; break; case 3: this.e = v; break;
      case 4: this.h = v; break; case 5: this.l = v; break; case 6: this.wr(this.hl, v); break; default: this.a = v; }
  }
  getRP(i) { return [this.bc, this.de, this.hl, this.sp][i]; }
  setRP(i, v) { v &= 0xffff; if (i === 0) this.bc = v; else if (i === 1) this.de = v; else if (i === 2) this.hl = v; else this.sp = v; }
  push(v) { this.sp = (this.sp - 1) & 0xffff; this.wr(this.sp, v >> 8); this.sp = (this.sp - 1) & 0xffff; this.wr(this.sp, v & 255); }
  pop() { const lo = this.rd(this.sp); this.sp = (this.sp + 1) & 0xffff; const hi = this.rd(this.sp); this.sp = (this.sp + 1) & 0xffff; return lo | (hi << 8); }
  cond(i) { return [!this.fz, this.fz, !this.fcy, this.fcy, !this.fp, this.fp, !this.fs, this.fs][i]; }
  alu(op, v) {
    const a = this.a;
    let r;
    switch (op) {
      case 0: r = a + v; this.fac = ((a & 15) + (v & 15)) > 15 ? 1 : 0; this.fcy = r > 255 ? 1 : 0; this.a = this.szp(r); break; // ADD
      case 1: { const c = this.fcy; r = a + v + c; this.fac = ((a & 15) + (v & 15) + c) > 15 ? 1 : 0; this.fcy = r > 255 ? 1 : 0; this.a = this.szp(r); break; } // ADC
      case 2: r = a - v; this.fac = ((a & 15) - (v & 15)) >= 0 ? 1 : 0; this.fcy = r < 0 ? 1 : 0; this.a = this.szp(r); break; // SUB
      case 3: { const c = this.fcy; r = a - v - c; this.fac = ((a & 15) - (v & 15) - c) >= 0 ? 1 : 0; this.fcy = r < 0 ? 1 : 0; this.a = this.szp(r); break; } // SBB
      case 4: r = a & v; this.fac = ((a | v) & 8) ? 1 : 0; this.fcy = 0; this.a = this.szp(r); break; // ANA
      case 5: r = a ^ v; this.fac = 0; this.fcy = 0; this.a = this.szp(r); break; // XRA
      case 6: r = a | v; this.fac = 0; this.fcy = 0; this.a = this.szp(r); break; // ORA
      default: r = a - v; this.fac = ((a & 15) - (v & 15)) >= 0 ? 1 : 0; this.fcy = r < 0 ? 1 : 0; this.szp(r); // CMP
    }
  }
  /** Execute one instruction. Returns cycles used. */
  step() {
    if (this.halted) return 4;
    const op = this.fetch();
    if (op >= 0x40 && op < 0x80) {
      if (op === 0x76) { this.halted = true; return 7; }
      this.setR((op >> 3) & 7, this.getR(op & 7));
      return (op & 7) === 6 || ((op >> 3) & 7) === 6 ? 7 : 5;
    }
    if (op >= 0x80 && op < 0xc0) { this.alu((op >> 3) & 7, this.getR(op & 7)); return (op & 7) === 6 ? 7 : 4; }
    const r = (op >> 3) & 7, rp = (op >> 4) & 3;
    switch (op) {
      case 0x00: case 0x08: case 0x10: case 0x18: case 0x20: case 0x28: case 0x30: case 0x38: return 4; // NOP
      case 0x01: case 0x11: case 0x21: case 0x31: this.setRP(rp, this.fetch16()); return 10; // LXI
      case 0x02: case 0x12: this.wr(rp ? this.de : this.bc, this.a); return 7; // STAX
      case 0x0a: case 0x1a: this.a = this.rd(rp ? this.de : this.bc); return 7; // LDAX
      case 0x03: case 0x13: case 0x23: case 0x33: this.setRP(rp, this.getRP(rp) + 1); return 5; // INX
      case 0x0b: case 0x1b: case 0x2b: case 0x3b: this.setRP(rp, this.getRP(rp) - 1); return 5; // DCX
      case 0x09: case 0x19: case 0x29: case 0x39: { const v = this.hl + this.getRP(rp); this.fcy = v > 0xffff ? 1 : 0; this.hl = v; return 10; } // DAD
      case 0x04: case 0x0c: case 0x14: case 0x1c: case 0x24: case 0x2c: case 0x34: case 0x3c: { // INR
        const v = this.getR(r); this.fac = (v & 15) === 15 ? 1 : 0; this.setR(r, this.szp(v + 1)); return r === 6 ? 10 : 5;
      }
      case 0x05: case 0x0d: case 0x15: case 0x1d: case 0x25: case 0x2d: case 0x35: case 0x3d: { // DCR
        const v = this.getR(r); this.fac = (v & 15) !== 0 ? 1 : 0; this.setR(r, this.szp(v - 1)); return r === 6 ? 10 : 5;
      }
      case 0x06: case 0x0e: case 0x16: case 0x1e: case 0x26: case 0x2e: case 0x36: case 0x3e: this.setR(r, this.fetch()); return r === 6 ? 10 : 7; // MVI
      case 0x07: this.fcy = this.a >> 7; this.a = ((this.a << 1) | this.fcy) & 255; return 4; // RLC
      case 0x0f: this.fcy = this.a & 1; this.a = (this.a >> 1) | (this.fcy << 7); return 4; // RRC
      case 0x17: { const c = this.fcy; this.fcy = this.a >> 7; this.a = ((this.a << 1) | c) & 255; return 4; } // RAL
      case 0x1f: { const c = this.fcy; this.fcy = this.a & 1; this.a = (this.a >> 1) | (c << 7); return 4; } // RAR
      case 0x22: { const a = this.fetch16(); this.wr(a, this.l); this.wr(a + 1, this.h); return 16; } // SHLD
      case 0x2a: { const a = this.fetch16(); this.l = this.rd(a); this.h = this.rd(a + 1); return 16; } // LHLD
      case 0x27: { // DAA
        let add = 0, cy = this.fcy;
        if ((this.a & 15) > 9 || this.fac) add = 6;
        if ((this.a >> 4) > 9 || cy || ((this.a >> 4) >= 9 && (this.a & 15) > 9)) { add |= 0x60; cy = 1; }
        this.fac = ((this.a & 15) + (add & 15)) > 15 ? 1 : 0;
        this.a = this.szp(this.a + add); this.fcy = cy; return 4;
      }
      case 0x2f: this.a ^= 255; return 4; // CMA
      case 0x32: this.wr(this.fetch16(), this.a); return 13; // STA
      case 0x3a: this.a = this.rd(this.fetch16()); return 13; // LDA
      case 0x37: this.fcy = 1; return 4; // STC
      case 0x3f: this.fcy ^= 1; return 4; // CMC
      case 0xc6: case 0xce: case 0xd6: case 0xde: case 0xe6: case 0xee: case 0xf6: case 0xfe: this.alu(r, this.fetch()); return 7;
      case 0xc0: case 0xc8: case 0xd0: case 0xd8: case 0xe0: case 0xe8: case 0xf0: case 0xf8: if (this.cond(r)) { this.pc = this.pop(); return 11; } return 5;
      case 0xc9: case 0xd9: this.pc = this.pop(); return 10; // RET
      case 0xc2: case 0xca: case 0xd2: case 0xda: case 0xe2: case 0xea: case 0xf2: case 0xfa: { const a = this.fetch16(); if (this.cond(r)) this.pc = a; return 10; }
      case 0xc3: case 0xcb: this.pc = this.fetch16(); return 10; // JMP
      case 0xc4: case 0xcc: case 0xd4: case 0xdc: case 0xe4: case 0xec: case 0xf4: case 0xfc: { const a = this.fetch16(); if (this.cond(r)) { this.push(this.pc); this.pc = a; return 17; } return 11; }
      case 0xcd: case 0xdd: case 0xed: case 0xfd: { const a = this.fetch16(); this.push(this.pc); this.pc = a; return 17; } // CALL
      case 0xc7: case 0xcf: case 0xd7: case 0xdf: case 0xe7: case 0xef: case 0xf7: case 0xff: this.push(this.pc); this.pc = r * 8; return 11; // RST
      case 0xc1: case 0xd1: case 0xe1: this.setRP(rp, this.pop()); return 10; // POP
      case 0xf1: { const v = this.pop(); this.f = v & 255; this.a = v >> 8; return 10; } // POP PSW
      case 0xc5: case 0xd5: case 0xe5: this.push(this.getRP(rp)); return 11; // PUSH
      case 0xf5: this.push((this.a << 8) | this.f); return 11; // PUSH PSW
      case 0xe3: { const v = this.pop(); this.push(this.hl); this.hl = v; return 18; } // XTHL
      case 0xe9: this.pc = this.hl; return 5; // PCHL
      case 0xf9: this.sp = this.hl; return 5; // SPHL
      case 0xeb: { const t = this.de; this.de = this.hl; this.hl = t; return 4; } // XCHG
      case 0xd3: this.out = { port: this.fetch(), val: this.a }; return 10; // OUT
      case 0xdb: this.fetch(); this.a = this.inValue ?? 0xff; return 10; // IN (sense switches)
      case 0xf3: this.inte = false; return 4; // DI
      case 0xfb: this.inte = true; return 4; // EI
      default: return 4;
    }
  }
}
