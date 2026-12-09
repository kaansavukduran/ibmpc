// Real emulation inside a console: the visitor loads their own ROM file (it never leaves the browser),
// or the museum's own demo ROM (tools/demo-nes.py). Each system is an adapter with the same shape.
const BUTTONS = ["a", "b", "select", "start", "up", "down", "left", "right"];

const ADAPTERS = {
  async nes() {
    const { NES, Controller } = await import("jsnes");
    const map = { a: Controller.BUTTON_A, b: Controller.BUTTON_B, select: Controller.BUTTON_SELECT, start: Controller.BUTTON_START, up: Controller.BUTTON_UP, down: Controller.BUTTON_DOWN, left: Controller.BUTTON_LEFT, right: Controller.BUTTON_RIGHT };
    let fb = null;
    const nes = new NES({ onFrame: (b) => (fb = b), emulateSound: false });
    return {
      w: 256, h: 240, crop: 8, fps: 60,
      load(bytes) { nes.loadROM(bytes); },
      frame() { nes.frame(); },
      down(b) { nes.buttonDown(1, map[b]); },
      up(b) { nes.buttonUp(1, map[b]); },
      reset() { nes.reset(); },
      blit(px) { if (!fb) return; for (let i = 0; i < fb.length; i++) { const c = fb[i]; px[i] = 0xff000000 | (c & 0xffffff); } },
    };
  },
};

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
    draw(g, W, H, now) {
      const dt = Math.min(100, now - (last || now)); last = now; acc += dt;
      let n = 0;
      while (acc >= 1000 / a.fps && n < 4) { a.frame(); acc -= 1000 / a.fps; n++; frames++; }
      if (n === 4) acc = 0;
      a.blit(px); cg.putImageData(img, 0, 0);
      g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
      const sh = a.h - a.crop * 2, s = Math.min(W / a.w, H / sh), dw = a.w * s, dh = sh * s;
      g.imageSmoothingEnabled = false;
      g.drawImage(cv, 0, a.crop, a.w, sh, (W - dw) / 2, (H - dh) / 2, dw, dh);
    },
    stop() { Object.values(timers).forEach(clearTimeout); },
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
