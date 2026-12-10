// Machine code for the Commodore BASIC machines (plan 3.6, after F4.3): 64 KB behind POKE/PEEK and the museum's 6502 core behind SYS.
// The museum's own glue, not Commodore's ROMs. The KERNAL routine a beginner calls is a trap doing the same job:
// JSR $FFD2 (CHROUT) prints the character in A. Machine-specific memory (screen, colour registers) goes through onWrite.
import { M6502 } from "./m6502.js";

const SENTINEL = 0xfff0; // SYS pushes SENTINEL-1: the routine's final RTS lands here and ends the call
const LIMIT = 2000000; // about 2 seconds of 1 MHz time per SYS call, so a runaway loop cannot freeze the page

/** Commodore screen code to a character (upper case / graphics set). */
export const screenChar = (v) => {
  const c = v & 0x7f;
  if (c === 0) return "@";
  if (c < 27) return String.fromCharCode(64 + c);
  if (c < 32) return "[£]↑←"[c - 27];
  if (c < 64) return String.fromCharCode(c);
  return " ";
};

export function sysMachine({ ramTop, traps = {}, onWrite, readIO }) {
  const mem = new Uint8Array(0x10000);
  const inRam = (a) => a <= ramTop();
  const read = (a) => { const io = readIO?.(a); return io ?? (inRam(a) ? mem[a] : 0xff); };
  const write = (a, v) => { if (inRam(a)) mem[a] = v; onWrite?.(a, v); };
  const cpu = new M6502(read, write);
  const st = { sysCalls: 0, steps: 0, start: 0xc000, stepping: false };
  const one = () => {
    const t = traps[cpu.PC];
    if (t) { t(cpu); const lo = cpu.pull(); cpu.PC = (((cpu.pull() << 8) | lo) + 1) & 0xffff; cpu.cycles += 6; return 6; }
    return cpu.step();
  };
  const begin = (addr) => {
    st.start = addr; cpu.PC = addr; cpu.SP = 0xff;
    cpu.push((SENTINEL - 1) >> 8); cpu.push((SENTINEL - 1) & 0xff);
  };
  const host = {
    paused: true,
    debug: { regs: () => ({ A: cpu.A, X: cpu.X, Y: cpu.Y, PC: cpu.PC, SP: cpu.SP, N: cpu.N, V: cpu.V, D: cpu.D, I: cpu.I, Z: cpu.Z, C: cpu.C }), peek: (a) => read(a & 0xffff) },
    step() {
      if (!st.stepping) { begin(st.start); st.stepping = true; }
      one(); st.steps++;
      if (cpu.PC === SENTINEL) { st.stepping = false; cpu.PC = st.start; }
    },
    stepFrame() { for (let n = 0; n < 17000 && st.stepping !== false;) { const before = st.stepping; host.step(); n += 3; if (!st.stepping && before) break; } },
    pause() { host.paused = true; },
  };
  return {
    mem, cpu, st, host,
    peek: (a) => read(a),
    poke: (a, v) => write(a, v & 0xff),
    /** SYS: runs the routine at addr until its RTS. */
    sys(addr) {
      begin(addr); st.sysCalls++; st.stepping = false;
      const t0 = cpu.cycles;
      while (cpu.PC !== SENTINEL && cpu.cycles - t0 < LIMIT) one();
      const finished = cpu.PC === SENTINEL;
      cpu.PC = addr; // the CPU window shows the routine ready to be stepped
      return finished;
    },
    reset() { mem.fill(0); cpu.A = cpu.X = cpu.Y = 0; cpu.SP = 0xff; st.stepping = false; },
  };
}
