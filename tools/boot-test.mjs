// Headless boot check: boots A:, types commands, prints the 80x25 text screen.
import { V86 } from "v86";
import fs from "node:fs";
const rd = (p) => { const b = fs.readFileSync(p); return { buffer: b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; };
const emu = new V86({
  wasm_path: "node_modules/v86/build/v86.wasm",
  bios: rd("public/bios/seabios.bin"), vga_bios: rd("public/bios/vgabios.bin"),
  fda: rd("public/disks/freedos-a.img"), fdb: rd("public/disks/bos-b.img"),
  boot_order: 0x321, memory_size: 2 * 1024 * 1024, autostart: true,
});
const grid = Array.from({ length: 25 }, () => Array(80).fill(" "));
emu.add_listener("screen-put-char", ([r, c, ch]) => { if (r < 25 && c < 80) grid[r][c] = String.fromCharCode(ch || 32); });
const screen = () => grid.map((l) => l.join("").trimEnd()).join("\n").replace(/\n+$/, "");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const cmds = process.argv.slice(2);
const keep = setInterval(() => {}, 1000);
fs.writeSync(2, "created\n");
await new Promise((r) => emu.add_listener("emulator-ready", r));
if (process.env.EJECTB) emu.eject_fdb();
fs.writeSync(2, "ready\n");
for (let i = 0; i < 60 && !/^A>|A:\\>/m.test(screen()); i++) await wait(500);
for (const c of cmds) { const t = c.startsWith("@") ? c.slice(1) : c + "\n"; if (c === "+B") { const b = fs.readFileSync("public/disks/bos-b.img"); await emu.set_fdb({ buffer: b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }); } else if (c.startsWith("!")) { emu.keyboard_send_scancodes(c.slice(1).split(",").map(Number)); } else for (const ch of t) { emu.keyboard_send_text(ch); await wait(60); } await wait(+process.env.STEP || 3000); }
fs.writeSync(1, screen() + "\n");
emu.destroy(); process.exit(0);
