// Apple II machine-language monitor for the museum (plan F4.3). The museum's own code, not Apple's ROM: it follows
// the monitor's documented command syntax and runs what you type on a real 6502 core (m6502.js).
//   CALL -151      enter the monitor ("*" prompt)
//   300            show one byte            300.30F   show a range, 8 bytes a line
//   300: A9 C1     store bytes              : 60      keep storing after the last byte
//   300L           list (disassemble) 20 instructions
//   300G           run as a subroutine: RTS comes back to the monitor, BRK stops and shows the registers
//   300S           step one instruction and show the registers (the original 1977 monitor had Step)
//   3D0G           back to BASIC (Ctrl+C or Esc also works)
// The ROM entry points a beginner program uses are traps that do the same job: COUT $FDED prints A, CROUT $FD8E prints
// a new line, PRBYTE $FDDA prints A in hex, HOME $FC58 clears the screen, BELL $FBDD beeps. Writing to the text page
// $0400-$07FF shows the character on screen, with the Apple's interleaved row layout.
import { M6502 } from "./m6502.js";
import { dis6502, hx } from "./dis6502.js";
import { tone } from "./sound.js";

const SENTINEL = 0xfff0; // the return address G pushes: reaching it means the program returned with RTS
const rowBase = (r) => 0x400 + (r % 8) * 0x80 + Math.floor(r / 8) * 0x28;

export function attachMonitor(bc) {
  const mem = new Uint8Array(0x10000);
  const st = bc.state;
  Object.assign(st, { monitor: 0, monExit: 0, monStored: 0, monListed: 0, monRuns: 0, monSteps: 0, monOut: "" });
  const scrPut = (a, v) => {
    const off = a - 0x400, blk = Math.floor(off / 0x80), within = off % 0x80;
    if (within >= 0x78) return; // the 8 "screen holes" at the end of each 128-byte block
    const r = blk + Math.floor(within / 0x28) * 8, c = within % 0x28;
    if (r >= bc.ts.rows || c >= bc.ts.cols) return;
    let code = v & 0x7f;
    if (code < 0x20) code += 0x40;
    bc.ts.cells[r][c] = { ch: String.fromCharCode(code), fg: bc.ts.fg, bg: bc.ts.bg };
  };
  const cpu = new M6502((a) => mem[a], (a, v) => {
    mem[a] = v;
    if (a >= 0x400 && a < 0x800) scrPut(a, v);
  });
  cpu.SP = 0xff;
  const m = { on: false, last: 0, listAt: 0x300, start: 0x300, running: false };
  const out = (s) => { bc.ts.print(s); st.monOut = (st.monOut + s).slice(-200); };
  const regs = () => `A=${hx(cpu.A)} X=${hx(cpu.X)} Y=${hx(cpu.Y)} P=${hx(cpu.P)} S=${hx(cpu.SP)}`;
  const prompt = () => out("*");

  // ROM entry points as traps: do the job, then return like RTS
  const TRAPS = {
    0xfded: () => { const c = cpu.A & 0x7f; if (c === 13) bc.ts.newline(); else if (c >= 32) out(String.fromCharCode(c)); },
    0xfd8e: () => bc.ts.newline(),
    0xfdda: () => out(hx(cpu.A)),
    0xfc58: () => { bc.ts.cls(); },
    0xfbdd: () => tone(1000, 0.1),
  };
  const rts = () => { const lo = cpu.pull(); cpu.PC = (((cpu.pull() << 8) | lo) + 1) & 0xffff; };
  function finish(why) {
    m.running = false; host.paused = true;
    if (why === "brk") { bc.ts.newline(); out(`${hx((cpu.PC - 2) & 0xffff, 4)}-    ${regs()}`); }
    if (why === "stop") { bc.ts.newline(); out(`${hx(cpu.PC, 4)}-    ${regs()}`); }
    // leave PC at the program's start so the CPU window can step through it again
    cpu.PC = m.start; cpu.SP = 0xff;
    bc.ts.newline(); prompt();
  }
  /** One instruction. Returns "ret" | "brk" | cycles. */
  function one() {
    if (cpu.PC === SENTINEL) return "ret";
    const trap = TRAPS[cpu.PC];
    if (trap) { trap(); rts(); cpu.cycles += 6; return 6; }
    if (mem[cpu.PC] === 0x00) { cpu.PC = (cpu.PC + 2) & 0xffff; return "brk"; }
    return cpu.step();
  }
  const host = {
    paused: true,
    debug: { regs: () => ({ A: cpu.A, X: cpu.X, Y: cpu.Y, PC: cpu.PC, SP: cpu.SP, N: cpu.N, V: cpu.V, D: cpu.D, I: cpu.I, Z: cpu.Z, C: cpu.C }), peek: (a) => mem[a & 0xffff] },
    step() {
      if (!m.running) { // stepping from the window starts the program like G, one instruction at a time
        if (cpu.PC === SENTINEL || cpu.SP === 0xff) { cpu.SP = 0xff; cpu.push(SENTINEL - 1 >> 8); cpu.push((SENTINEL - 1) & 0xff); }
        m.running = true;
      }
      host.paused = true;
      const r = one();
      st.monSteps++;
      if (r === "ret") finish("ret"); else if (r === "brk") finish("brk");
    },
    stepFrame() { host.paused = true; for (let n = 0; n < 17030 && m.running;) { const r = one(); if (r === "ret" || r === "brk") { finish(r); break; } n += r; } },
    pause(p) { host.paused = p; if (!p && !m.running) host.paused = true; },
  };
  bc.cpuKind = "a2";
  bc.emuHost = () => host;
  bc.monitorMem = mem;

  const parseHex = (s) => parseInt(s, 16) & 0xffff;
  function list(from, n = 20) {
    let a = from;
    for (let i = 0; i < n; i++) {
      const x = dis6502((p) => mem[p], a);
      const bytes = Array.from({ length: x.len }, (_, k) => hx(mem[(a + k) & 0xffff])).join(" ");
      out(`${hx(a, 4)}-   ${bytes.padEnd(9)} ${x.mn ? x.mn.padEnd(4) + x.text.slice(3).trim() : x.text}`); bc.ts.newline();
      a = (a + x.len) & 0xffff;
    }
    m.listAt = a;
    st.monListed++;
  }
  function dump(from, to) {
    let a = from;
    out(`${hx(a, 4)}-`);
    for (;;) {
      out(` ${hx(mem[a])}`);
      if (a === to) break;
      a = (a + 1) & 0xffff;
      if ((a & 7) === 0) { bc.ts.newline(); out(`${hx(a, 4)}-`); }
    }
    bc.ts.newline();
  }
  function run(addr) {
    m.start = addr; cpu.PC = addr; cpu.SP = 0xff;
    cpu.push((SENTINEL - 1) >> 8); cpu.push((SENTINEL - 1) & 0xff);
    m.running = true; host.paused = false; st.monRuns++;
  }
  function stepCmd(addr) {
    if (addr != null) { m.start = addr; cpu.PC = addr; }
    const x = dis6502((p) => mem[p], cpu.PC);
    out(`${hx(cpu.PC, 4)}-   ${Array.from({ length: x.len }, (_, k) => hx(mem[(cpu.PC + k) & 0xffff])).join(" ").padEnd(9)} ${x.text}`); bc.ts.newline();
    host.step();
    if (m.running) { out(`     ${regs()}`); bc.ts.newline(); prompt(); }
  }
  function exitToBasic() {
    m.on = false; m.running = false; host.paused = true; st.monExit++;
    bc.ts.newline(); bc.ts.print(bc.cfg.emptyPrompt || "]");
  }
  // one monitor line; several commands can share a line ("300: A9 C1 300G" style is rare, keep it simple: left to right)
  function line(raw) {
    const s = raw.trim().toUpperCase();
    if (!s) { prompt(); return; }
    let mm;
    if ((mm = s.match(/^([0-9A-F]{1,4})?:\s*((?:[0-9A-F]{1,2}\s*)+)$/))) {
      let a = mm[1] ? parseHex(mm[1]) : m.last;
      for (const b of mm[2].trim().split(/\s+/)) { cpu.write(a, parseInt(b, 16)); a = (a + 1) & 0xffff; st.monStored++; }
      m.last = a; prompt(); return;
    }
    if ((mm = s.match(/^([0-9A-F]{1,4})\.([0-9A-F]{1,4})$/))) { dump(parseHex(mm[1]), parseHex(mm[2])); prompt(); return; }
    if ((mm = s.match(/^([0-9A-F]{1,4})?L$/))) { list(mm[1] ? parseHex(mm[1]) : m.listAt); prompt(); return; }
    if ((mm = s.match(/^([0-9A-F]{1,4})G$/))) {
      const a = parseHex(mm[1]);
      if (a === 0x3d0 || a === 0xe003 || a === 0xe000) { exitToBasic(); return; }
      run(a); return;
    }
    if ((mm = s.match(/^([0-9A-F]{1,4})?S$/))) { stepCmd(mm[1] ? parseHex(mm[1]) : null); return; }
    if ((mm = s.match(/^([0-9A-F]{1,4})$/))) { const a = parseHex(mm[1]); out(`${hx(a, 4)}- ${hx(mem[a])}`); bc.ts.newline(); m.last = (a + 1) & 0xffff; m.listAt = a; prompt(); return; }
    tone(1000, 0.1); // the monitor beeps at a line it does not understand
    out("ERR"); bc.ts.newline(); prompt();
  }
  function enter() {
    m.on = true; st.monitor++;
    cpu.PC = m.start;
    bc.ts.newline(); prompt();
  }

  // wire into the BASIC computer: CALL -151, the Enter key, Esc, and the frame loop
  const baseEnter = bc.enter.bind(bc), baseKey = bc.key.bind(bc), baseFrame = bc.frame.bind(bc);
  bc.enter = function () {
    if (!m.on) return baseEnter();
    const l = bc.buf; bc.buf = ""; bc.ts.newline();
    bc.state.typed.push(l.trim().toUpperCase());
    if (!m.running || host.paused) line(l); // while a program runs, typed lines are ignored; while stepping they work
    return true;
  };
  bc.key = function (k) {
    if (m.on && (k.key === "Escape" || (k.ctrl && /^[cC]$/.test(k.key)))) {
      if (m.running) { finish("stop"); return true; } // like RESET: the program stops, the monitor comes back
      exitToBasic(); return true;
    }
    if (m.on && m.running && !host.paused) return true; // keys are ignored while the program runs
    return baseKey(k);
  };
  bc.frame = function (now) {
    if (m.on && m.running && !host.paused) {
      // 1.023 MHz: about 17,030 cycles per 1/60 s frame
      for (let n = 0; n < 17030;) { const r = one(); if (r === "ret" || r === "brk") { finish(r); break; } n += r; }
    }
    return baseFrame(now);
  };
  // BASIC prints its own prompt after the CALL statement: inside the monitor the "*" prompt was already printed
  const basePrompt = bc.prompt.bind(bc);
  bc.prompt = function () { if (!m.on) basePrompt(); };
  const baseBoot = bc.boot.bind(bc);
  bc.boot = function () { m.on = false; m.running = false; host.paused = true; mem.fill(0); cpu.PC = 0x300; m.start = 0x300; return baseBoot(); };
  // assembly box of the CPU window (plan F5.2): load bytes into memory, run from the monitor like nnnnG
  bc.asm = {
    kind: "6502", org: 0x300,
    load: (a, v) => { cpu.write(a & 0xffff, v & 0xff); return true; },
    run: (a) => { if (!m.on) enter(); run(a); },
    setPC: (a) => { if (!m.running) { m.start = a; cpu.PC = a; cpu.SP = 0xff; } },
  };
  return { enter, isOn: () => m.on };
}
