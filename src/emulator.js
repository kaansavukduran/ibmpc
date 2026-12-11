import { lang } from "./shared/lang.ts";
// Wraps v86: power, floppies, keyboard and an 80x25 text mirror for lesson checks.
import { V86 } from "v86";
import wasmUrl from "v86/build/v86.wasm?url";
import { loadDisk, saveDisk, clearDisks } from "./storage.js";

const BASE = import.meta.env.BASE_URL;

export class Machine extends EventTarget {
  constructor(container) {
    super();
    this.container = container;
    this.emu = null;
    this.on = false;
    this.booting = false;
    this.grid = Array.from({ length: 25 }, () => Array(80).fill(" "));
    this.mode = "text";
    this.diskA = "sistem";
    this.diskB = null;
    this.images = {};
  }

  async fetchImage(name) {
    if (!this.images[name]) {
      const res = await fetch(`${BASE}${name}`);
      if (!res.ok) throw new Error(`${name} indirilemedi (${res.status})`);
      this.images[name] = await res.arrayBuffer();
    }
    return this.images[name].slice(0);
  }

  /** The learner's own copy of a floppy if one was saved, else the original image. */
  async diskImage(drive) {
    const saved = await loadDisk(drive);
    // Older IndexedDB entries are Uint8Array views from get_disk_fd*. v86 expects
    // an ArrayBuffer on both cold boot and hot insertion. Preserve the exact view.
    if (ArrayBuffer.isView(saved)) return saved.buffer.slice(saved.byteOffset, saved.byteOffset + saved.byteLength);
    if (saved instanceof ArrayBuffer) return saved;
    return this.fetchImage(drive === "A" ? "disks/freedos-a.img" : "disks/bos-b.img");
  }

  /** Save the system disk and the blank disk as they are now (not images the user brought). */
  async persist() {
    if (!this.emu) return;
    try {
      // Snapshot both drives before an eject can detach the second one.
      const a = this.diskA === "sistem" && this.emu.get_disk_fda();
      const b = this.diskB === "bos" && this.emu.get_disk_fdb();
      await Promise.all([a && saveDisk("A", a), b && saveDisk("B", b)]);
    } catch { /* a failed save never stops the machine */ }
  }

  async create() {
    const [bios, vga, a] = await Promise.all([
      this.fetchImage("bios/seabios.bin"),
      this.fetchImage("bios/vgabios.bin"),
      this.diskA === "kendi" ? this.customA : this.diskImage("A"),
    ]);
    const opts = {
      wasm_path: wasmUrl,
      bios: { buffer: bios },
      vga_bios: { buffer: vga },
      fda: { buffer: a },
      boot_order: 0x321,
      memory_size: 2 * 1024 * 1024,
      vga_memory_size: 2 * 1024 * 1024,
      screen: { container: this.container, use_graphical_text: true },
      autostart: false,
    };
    // B: is always wired at boot so the BIOS counts two drives; it starts empty.
    opts.fdb = { buffer: await this.diskImage("B") };
    this.emu = new V86(opts);
    this.emu.add_listener("screen-put-char", ([r, c, ch]) => {
      if (r < 25 && c < 80) this.grid[r][c] = ch >= 32 && ch < 127 ? String.fromCharCode(ch) : " ";
    });
    this.emu.add_listener("screen-set-size", ([w, h, bpp]) => {
      this.mode = bpp ? "graphics" : "text";
      this.emit("mode", { w, h, bpp });
    });
    await new Promise((r) => this.emu.add_listener("emulator-loaded", r));
    if (!this.diskB) this.emu.eject_fdb();
    if (!this.diskA) this.emu.eject_fda();
  }

  async powerOn() {
    if (this.on || this.booting) return;
    this.booting = true;
    this.clearGrid();
    try {
      if (!this.emu) {
        this.emit("status", lang === "en" ? "Loading BIOS and disks…" : "BIOS ve disket yükleniyor…");
        await this.create();
      } else {
        this.emu.restart();
      }
      this.emu.run();
      this.on = true;
      this.emit("power", true);
    } finally {
      this.booting = false;
    }
  }

  /** Throw away the learner's saved disks and start from the original images. */
  async resetDisks() {
    if (this.on) { this.emu.stop(); this.on = false; this.clearGrid(); this.emit("power", false); }
    try { this.emu?.destroy(); } catch { /* already gone */ }
    this.emu = null;
    await clearDisks();
  }

  powerOff() {
    if (!this.on) return;
    this.persist();
    this.emu.stop();
    this.on = false;
    this.clearGrid();
    this.emit("power", false);
  }

  clearGrid() {
    for (const row of this.grid) row.fill(" ");
  }

  screenLines() {
    return this.grid.map((r) => r.join("").trimEnd());
  }

  async insertA(kind, buffer) {
    this.diskA = kind;
    this.customA = kind === "kendi" ? buffer : null;
    if (!this.emu) return;
    const buf = kind === "sistem" ? await this.diskImage("A") : buffer;
    await this.emu.set_fda({ buffer: buf });
    this.emit("disk", { drive: "A", kind });
  }

  ejectA() {
    this.persist();
    this.diskA = null;
    this.emu?.eject_fda();
    this.emit("disk", { drive: "A", kind: null });
  }

  async insertB(kind = "bos", buffer) {
    this.diskB = kind;
    if (this.emu) {
      const buf = kind === "bos" ? await this.diskImage("B") : buffer;
      await this.emu.set_fdb({ buffer: buf });
    }
    this.emit("disk", { drive: "B", kind });
  }

  ejectB() {
    this.persist();
    this.diskB = null;
    this.emu?.eject_fdb();
    this.emit("disk", { drive: "B", kind: null });
  }

  /** Download the current contents of a drive, so work done on it can be kept. */
  saveDisk(drive) {
    if (!this.emu) return null;
    const buf = drive === "A" ? this.emu.get_disk_fda() : this.emu.get_disk_fdb();
    return buf ? new Blob([buf]) : null;
  }

  sendScancodes(codes) {
    if (this.on) this.emu.keyboard_send_scancodes(codes);
  }

  async typeText(text, delay = 45) {
    if (!this.on) return;
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    for (const ch of text) {
      // The BIOS keyboard buffer (0x41E, 16 keys; head 0x41A, tail 0x41C) overflows if
      // keys arrive faster than the program reads them: wait while it holds 4 or more.
      for (let i = 0; i < 200 && this.on; i++) {
        const m = this.emu.read_memory(0x41a, 4);
        const used = (((m[2] | (m[3] << 8)) - (m[0] | (m[1] << 8)) + 32) % 32) / 2;
        if (used < 4) break;
        await sleep(20);
      }
      if (!this.on) return;
      this.emu.keyboard_send_text(ch);
      await sleep(delay);
    }
  }

  emit(type, detail) {
    this.dispatchEvent(new CustomEvent(type, { detail }));
  }
}
