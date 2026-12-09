import { audio } from "./sound.js";
// Real emulation inside a console: the visitor loads their own ROM file (it never leaves the browser),
// or the museum's own demo ROM (tools/demo-nes.py). Each system is an adapter with the same shape.
const BUTTONS = ["a", "b", "select", "start", "up", "down", "left", "right"];

const ADAPTERS = {
  async nes() {
    const { NES, Controller } = await import("jsnes");
    const map = { a: Controller.BUTTON_A, b: Controller.BUTTON_B, select: Controller.BUTTON_SELECT, start: Controller.BUTTON_START, up: Controller.BUTTON_UP, down: Controller.BUTTON_DOWN, left: Controller.BUTTON_LEFT, right: Controller.BUTTON_RIGHT };
    let fb = null;
    const snd = pcmOut();
    const nes = new NES({ onFrame: (b) => (fb = b), onAudioSample: snd.push, sampleRate: snd.rate, emulateSound: !!snd.rate });
    return {
      w: 256, h: 240, crop: 8, fps: 60,
      load(bytes) { nes.loadROM(bytes); },
      frame() { nes.frame(); snd.flush(); },
      stop() { snd.stop(); },
      down(b) { nes.buttonDown(1, map[b]); },
      up(b) { nes.buttonUp(1, map[b]); },
      reset() { nes.reset(); },
      blit(px) { if (!fb) return; for (let i = 0; i < fb.length; i++) { const c = fb[i]; px[i] = 0xff000000 | (c & 0xffffff); } },
      // CPU window: the real 6502 state, a side-effect-free memory peek, and one-instruction steps
      debug: {
        cpu: "6502",
        regs() { const c = nes.cpu; return { A: c.REG_ACC, X: c.REG_X, Y: c.REG_Y, PC: c.REG_PC, SP: c.REG_SP, N: c.F_SIGN, V: c.F_OVERFLOW, D: c.F_DECIMAL, I: c.F_INTERRUPT, Z: c.F_ZERO === 0 ? 1 : 0, C: c.F_CARRY, cycles: c.cycles }; },
        peek(a) { const m = nes.cpu.mem; return a < 0x2000 ? m[a & 0x7ff] : a >= 0x8000 ? m[a] : null; },
        step() { nes.cpu.emulate(false); if (nes.ppu.frameEnded) { nes.ppu.frameEnded = false; nes.ppu.startFrame(); } },
      },
    };
  },
  async gb() {
    // Without cross-origin isolation the library's own audio worklet setup fails in a promise. The museum takes
    // the sound chip's samples itself instead and plays them through the same stream as the NES.
    addEventListener("unhandledrejection", (e) => { if (String(e.reason).includes("SharedArrayBuffer")) e.preventDefault(); });
    const mod = await import("gameboy-emulator");
    const Gameboy = mod.Gameboy || mod.default?.Gameboy;
    const gb = (ADAPTERS._gb ||= new Gameboy());   // the library keeps its memory in module globals: one instance only
    const km = gb.keyboardManager;                 // its own keyboard listener is switched off; the museum sends the buttons
    for (const k of ["up", "down", "left", "right", "a", "b", "start", "select"]) km[k] = "-";
    const inp = gb.input, name = { a: "A", b: "B", select: "Select", start: "Start", up: "Up", down: "Down", left: "Left", right: "Right" };
    const per = gb.gpu.constructor.CyclesPerFrame;
    if (Array.isArray(gb.gpu.colors)) [[155, 188, 15], [139, 172, 15], [48, 98, 48], [15, 56, 15]].forEach(([r, g, b], i) => { if (gb.gpu.colors[i]) Object.assign(gb.gpu.colors[i], { red: r, green: g, blue: b }); });
    const snd = pcmOut(), apu = gb.apu;
    if (snd.rate) {
      let dc = 0;   // the library's samples are 0..1: remove the steady offset so silence is silent
      apu.ringBufferPlayer = { writeSample: (x) => { dc += (x - dc) * 0.003; snd.push(x - dc, x - dc); } };
      apu.cyclesPerSample = 4194304 / snd.rate;   // the Game Boy clock divided by the speakers' sample rate
      apu._isAudioEnabled = true;
    }
    let cycles = 0;
    const boot = () => { gb.cpu.initialize(); gb.memory.reset(); gb.memory.writeByte(0xff40, 0x83); cycles = 0; };
    return {
      w: 160, h: 144, crop: 0, fps: 59.7,
      load(bytes) {
        const type = bytes[0x147];
        if (![0x00, 0x01, 0x02, 0x03, 0x0f, 0x10, 0x11, 0x12, 0x13].includes(type)) throw new Error("Desteklenmeyen kartuş türü");
        gb.loadGame(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)); boot();
      },
      frame() {
        while (cycles <= per) { const c = gb.cpu.tick(); gb.gpu.tick(c); if (snd.rate) apu.tick(c); cycles += c; }
        cycles %= per;
        snd.flush();
      },
      stop() { snd.stop(); apu._isAudioEnabled = false; },
      // CPU window: the real SM83 state, memory reads, and one-instruction steps
      debug: {
        cpu: "sm83",
        regs() {
          const r = gb.cpu.registers, f = r.F.value;
          return { A: r.A.value, B: r.B.value, C: r.C.value, D: r.D.value, E: r.E.value, H: r.H.value, L: r.L.value, PC: r.programCounter.value, SP: r.stackPointer.value,
            Z: (f >> 7) & 1, N: (f >> 6) & 1, H_: (f >> 5) & 1, CY: (f >> 4) & 1, halted: gb.cpu.isHalted };
        },
        peek(a) { return gb.memory.readByte(a & 0xffff); },
        step() { const c = gb.cpu.tick(); gb.gpu.tick(c); if (snd.rate) apu.tick(c); cycles = (cycles + c) % per; },
      },
      down(b) { inp["isPressing" + name[b]] = true; },
      up(b) { inp["isPressing" + name[b]] = false; },
      reset() { boot(); },
      blit(px) { const d = gb.gpu.screen.data; for (let i = 0, j = 0; i < px.length; i++, j += 4) px[i] = 0xff000000 | (d[j + 2] << 16) | (d[j + 1] << 8) | d[j]; },
    };
  },
};

/** Streams emulator samples to the speakers: each frame's samples become one scheduled AudioBuffer. */
function pcmOut() {
  let a = null;
  try { a = audio(); } catch { /* no audio */ }
  if (!a) return { rate: 0, push() {}, flush() {}, stop() {} };
  const gain = a.createGain(); gain.gain.value = 0.35; gain.connect(a.destination);
  let L = [], R = [], at = 0, on = true;
  return {
    rate: a.sampleRate,
    push(l, r) { L.push(l); R.push(r); },
    flush() {
      if (!L.length) return;
      if (on) {
        const b = a.createBuffer(2, L.length, a.sampleRate);
        b.getChannelData(0).set(L); b.getChannelData(1).set(R);
        const s = a.createBufferSource(); s.buffer = b; s.connect(gain);
        const now = a.currentTime;
        if (at < now + 0.02 || at > now + 0.3) at = now + 0.06;
        s.start(at); at += b.duration;
      }
      L = []; R = [];
    },
    stop() { on = false; gain.disconnect(); },
  };
}

export function canEmulate(kind) { return !!ADAPTERS[kind]; }

/**
 * Host for one running ROM. ctx gives the 2D context; the host keeps its own 60 fps clock.
 * Buttons pressed from on-screen controls release after 200 ms; real keyboard keys release on keyup.
 */
export async function startRom(kind, bytes) {
  const a = await ADAPTERS[kind]();
  a.load(bytes);
  const cv = document.createElement("canvas"); cv.width = a.w; cv.height = a.h;
  const cg = cv.getContext("2d"), img = cg.createImageData(a.w, a.h), px = new Uint32Array(img.data.buffer);
  const timers = {}, phys = new Set();
  let acc = 0, last = 0, frames = 0;
  const host = {
    frames: () => frames,
    press(b, physical = false) {
      if (!BUTTONS.includes(b)) return;
      a.down(b);
      if (physical) { phys.add(b); return; }
      clearTimeout(timers[b]);
      timers[b] = setTimeout(() => { if (!phys.has(b)) a.up(b); }, 200);
    },
    release(b) { phys.delete(b); a.up(b); },
    reset() { a.reset(); },
    debug: a.debug,
    paused: false,
    /** CPU window: pause, run, or step one instruction / one frame while paused. */
    pause(on) { host.paused = on; last = 0; acc = 0; },
    step() { if (a.debug) { host.paused = true; a.debug.step(); } },
    stepFrame() { host.paused = true; a.frame(); frames++; },
    draw(g, W, H, now) {
      const dt = Math.min(100, now - (last || now)); last = now; acc += dt;
      let n = 0;
      while (!host.paused && acc >= 1000 / a.fps && n < 4) { a.frame(); acc -= 1000 / a.fps; n++; frames++; }
      if (host.paused) acc = 0;
      if (n === 4) acc = 0;
      a.blit(px); cg.putImageData(img, 0, 0);
      g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
      const sh = a.h - a.crop * 2, s = Math.min(W / a.w, H / sh), dw = a.w * s, dh = sh * s;
      g.imageSmoothingEnabled = false;
      g.drawImage(cv, 0, a.crop, a.w, sh, (W - dw) / 2, (H - dh) / 2, dw, dh);
    },
    stop() { Object.values(timers).forEach(clearTimeout); a.stop?.(); },
  };
  return host;
}

export function pickRomFile(accept) {
  return new Promise((res) => {
    const inp = document.createElement("input");
    inp.type = "file"; inp.accept = accept;
    inp.addEventListener("change", async () => { const f = inp.files?.[0]; res(f ? { name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) } : null); });
    inp.click();
  });
}

export async function fetchRom(path) {
  const r = await fetch(import.meta.env.BASE_URL + path);
  if (!r.ok) throw new Error("ROM indirilemedi");
  return new Uint8Array(await r.arrayBuffer());
}
