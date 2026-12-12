// The real Linux lab: a small i686 Linux (kernel 6.8, BusyBox, bash) runs in the v86 emulator.
// Its first serial port is the console; an xterm.js terminal shows it. Files are downloaded on demand.
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import type { Profile } from '../term/profiles';

export type LabState = 'loading' | 'booting' | 'ready' | 'error';

/** the files of the lab (public/tk-lab/), with their sizes for the progress text */
export const LAB_FILES = ['libv86.mjs', 'v86.wasm', 'seabios.bin', 'vgabios.bin', 'bzImage', 'initramfs.cpio.gz'] as const;

interface Emulator {
  add_listener(ev: 'serial0-output-byte', f: (b: number) => void): void;
  serial_send_bytes(port: number, data: Uint8Array): void;
  destroy(): Promise<void>;
}

const url = (f: string) => new URL(`tk-lab/${f}`, document.baseURI).href;

/** fetch a file and report the bytes received */
async function fetchBytes(f: string, onBytes: (n: number) => void): Promise<ArrayBuffer> {
  const res = await fetch(url(f));
  if (!res.ok || !res.body) throw new Error(`${f}: HTTP ${res.status}`);
  const reader = res.body.getReader();
  const parts: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    size += value.length;
    onBytes(value.length);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out.buffer;
}

export class Lab {
  readonly term: Terminal;
  private fit = new FitAddon();
  private emu: Emulator | null = null;
  private dec = new TextDecoder();
  private enc = new TextEncoder();
  private pending: number[] = [];
  private flushQueued = false;
  private disposed = false;
  private ready = false;
  /** the size that the guest knows */
  private sent = '';
  private sizeTimer = 0;

  constructor(
    host: HTMLElement,
    profile: Profile,
    private user: string,
    private onState: (s: LabState, info?: string) => void,
  ) {
    this.term = new Terminal({
      fontFamily: profile.fontFamily,
      fontSize: profile.fontSize,
      lineHeight: profile.lineHeight ?? 1.15,
      theme: profile.theme,
      cursorBlink: true,
      scrollback: 2000,
    });
    this.term.loadAddon(this.fit);
    this.term.open(host);
    this.fitNow();
    this.term.onData((d) => this.emu?.serial_send_bytes(0, this.enc.encode(d)));
  }

  fitNow() {
    try {
      this.fit.fit();
    } catch {
      /* hidden */
    }
    this.sendSize();
  }

  /** a new window size goes to the guest on the second serial port (lab/init sets it with stty) */
  private sendSize() {
    if (!this.emu || !this.ready) return;
    clearTimeout(this.sizeTimer);
    this.sizeTimer = window.setTimeout(() => {
      const size = `${this.term.rows} ${this.term.cols}`;
      if (size === this.sent || !this.emu) return;
      this.sent = size;
      this.emu.serial_send_bytes(1, this.enc.encode(size + '\n'));
    }, 150);
  }

  focus() {
    this.term.focus();
  }

  async start() {
    try {
      this.onState('loading', '0');
      let got = 0;
      const tick = (n: number) => {
        got += n;
        this.onState('loading', (got / 1048576).toFixed(1));
      };
      const [lib, wasm, bios, vga, kernel, initrd] = await Promise.all([
        import(/* @vite-ignore */ url('libv86.mjs')),
        fetchBytes('v86.wasm', tick),
        fetchBytes('seabios.bin', tick),
        fetchBytes('vgabios.bin', tick),
        fetchBytes('bzImage', tick),
        fetchBytes('initramfs.cpio.gz', tick),
      ]);
      if (this.disposed) return;
      this.onState('booting');
      const wasmUrl = URL.createObjectURL(new Blob([wasm], { type: 'application/wasm' }));
      // the size of the terminal goes to the kernel command line; init gives it to the serial line
      const emu: Emulator = new lib.V86({
        wasm_path: wasmUrl,
        bios: { buffer: bios },
        vga_bios: { buffer: vga },
        bzimage: { buffer: kernel },
        initrd: { buffer: initrd },
        cmdline: `console=ttyS0 quiet tk.user=${this.user} tk.rows=${this.term.rows} tk.cols=${this.term.cols}`,
        // the initrd is loaded at 64 MiB: the memory must be larger
        memory_size: 128 * 1024 * 1024,
        vga_memory_size: 2 * 1024 * 1024,
        autostart: true,
        disable_keyboard: true,
        disable_mouse: true,
        disable_speaker: true,
        // the second serial port carries the window size (see lab/init)
        uart1: true,
      });
      this.emu = emu;
      this.sent = `${this.term.rows} ${this.term.cols}`;
      emu.add_listener('serial0-output-byte', (b) => {
        this.pending.push(b);
        if (!this.ready && b === 0x24) {
          // the first "$" of the prompt
          this.ready = true;
          this.onState('ready');
          // the window can have changed while Linux started
          this.sendSize();
        }
        if (!this.flushQueued) {
          this.flushQueued = true;
          requestAnimationFrame(() => this.flush());
        }
      });
    } catch (e) {
      this.onState('error', String((e as Error).message ?? e));
    }
  }

  private flush() {
    this.flushQueued = false;
    if (!this.pending.length) return;
    const bytes = new Uint8Array(this.pending);
    this.pending = [];
    this.term.write(this.dec.decode(bytes, { stream: true }));
  }

  dispose() {
    this.disposed = true;
    clearTimeout(this.sizeTimer);
    void this.emu?.destroy();
    this.emu = null;
    this.term.dispose();
  }
}
