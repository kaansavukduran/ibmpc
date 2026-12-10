// Machine code for the Z80 BASIC machines (plan F4.4): 64 KB of memory behind POKE/PEEK and a real Z80 core behind USR.
// The museum's own glue, not the machines' ROMs. The ROM routines a beginner calls are small traps doing the same job:
// on the Spectrum RST $10 prints the character in A and USR returns BC; on the TRS-80 CALL $0033 prints A, the argument
// arrives in HL and JP $0A9A hands HL back to BASIC. A trap returns "end" when it finishes the USR call itself.
import { Z80 } from "./z80.js";

const SENTINEL = 0x0000; // USR pushes this as the return address: RET back to it ends the call
const LIMIT = 3500000 * 2; // at most about 2 seconds of 3.5 MHz time per USR call, so a runaway loop cannot freeze the page

export function z80Machine({ ramStart, ramTop, traps = {}, onWrite, setup = () => {}, result = (c) => c.BC }) {
  const mem = new Uint8Array(0x10000);
  const inRam = (a) => a >= ramStart && a <= ramTop();
  const cpu = new Z80((a) => (a < ramStart ? 0 : inRam(a) ? mem[a] : 0xff), (a, v) => { if (inRam(a)) { mem[a] = v; onWrite?.(a, v); } });
  const st = { usrCalls: 0, steps: 0, lastBC: null, start: 0x8000, stepping: false };
  const one = () => {
    const t = traps[cpu.PC];
    if (t) { if (t(cpu) === "end") cpu.PC = SENTINEL; else cpu.PC = cpu.pop(); cpu.cycles += 11; return 11; }
    return cpu.step();
  };
  const begin = (addr, arg = 0) => {
    st.start = addr; cpu.PC = addr; cpu.SP = Math.min(ramTop(), 0xffff) - 1 & 0xfffe;
    cpu.push(SENTINEL);
    setup(cpu, arg);
  };
  const host = {
    paused: true,
    debug: {
      regs: () => ({ A: cpu.A, B: cpu.B, C: cpu.C, D: cpu.D, E: cpu.E, H: cpu.H, L: cpu.L, IX: cpu.IX, IY: cpu.IY, PC: cpu.PC, SP: cpu.SP,
        S: (cpu.F >> 7) & 1, Z: (cpu.F >> 6) & 1, H_: (cpu.F >> 4) & 1, PV: (cpu.F >> 2) & 1, N: (cpu.F >> 1) & 1, CY: cpu.F & 1 }),
      peek: (a) => (a < ramStart ? null : mem[a & 0xffff]),
    },
    step() {
      if (!st.stepping) { begin(st.start); st.stepping = true; }
      one(); st.steps++;
      if (cpu.PC === SENTINEL) { st.stepping = false; st.lastBC = result(cpu); cpu.PC = st.start; }
    },
    stepFrame() { for (let n = 0; n < 69888 && (st.stepping || n === 0);) { host.step(); n += 4; if (!st.stepping) break; } },
    pause() { host.paused = true; },
  };
  return {
    mem, cpu, st, host,
    peek: (a) => (a < ramStart ? 0 : inRam(a) ? mem[a] : 0xff),
    poke: (a, v) => { if (inRam(a)) { mem[a] = v & 0xff; onWrite?.(a, v & 0xff); } },
    /** Runs the code at addr until it returns; the value comes from result() (BC on the Spectrum, HL on the TRS-80). */
    usr(addr, arg = 0) {
      begin(addr, arg); st.usrCalls++; st.stepping = false;
      const t0 = cpu.cycles;
      while (cpu.PC !== SENTINEL && cpu.cycles - t0 < LIMIT) one();
      const bc = result(cpu);
      st.lastBC = bc;
      cpu.PC = addr; // the CPU window shows the routine ready to be stepped again
      return bc;
    },
    reset() { mem.fill(0); cpu.reset(); st.stepping = false; st.start = 0x8000; },
  };
}
