// 3D builders for PCs from 1987 to today: desktop and tower cases, CRT/LCD monitors, keyboards, laptops.
import { THREE, M, mat, box, cyl, group, label, dip, squareChip, keyRows, screenSurface, tag, board } from "../kit3d.js";
import { crtMonitor, ledOn } from "./retro3d.js";

export { ledOn };

const PC_ROWS = [
  ["Esc", "F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9", "F10", "F11", "F12", "Del"],
  ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "-", "Backspace"],
  ["Tab", "Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P", "Enter"],
  ["Caps", "A", "S", "D", "F", "G", "H", "J", "K", "L", ";", "'"],
  ["Shift", "Z", "X", "C", "V", "B", "N", "M", ",", ".", "/", "↑"],
  ["Ctrl", "Win", "Alt", "Space", "Alt", "←", "↓", "→"],
];
const WIDE = { Backspace: 2, Tab: 1.5, Enter: 1.5, Caps: 1.75, Shift: 2.25, Space: 6, Ctrl: 1.4, Esc: 1.2 };
const KEYMAP = { Esc: "Escape", Del: "Delete", Backspace: "Backspace", Tab: "Tab", Enter: "Enter", Space: " ", "↑": "ArrowUp", "↓": "ArrowDown", "←": "ArrowLeft", "→": "ArrowRight" };

/** A PC keyboard whose keys type into the OS. */
export function pcKeyboard({ color = 0xd9d4c5, key = 0xece8dc, fg = "#333", w = 46, noWin = false } = {}) {
  const rows = PC_ROWS.map((r) => r.filter((k) => !(noWin && k === "Win")).map((k) => [k, WIDE[k] || 1]));
  const keys = keyRows(rows, { unit: 2.4, gap: 0.3, h: 0.9, m: mat(key, 0.6), bg: `#${key.toString(16).padStart(6, "0")}`, fg, font: 18 });
  keys.traverse((o) => {
    const k = o.userData.key;
    if (k == null) return;
    o.userData.key = KEYMAP[k] ?? (/^F\d+$/.test(k) ? k : k.length === 1 ? k.toLowerCase() : "x" + k);
  });
  const g = group(box(w, 2.2, 17, mat(color, 0.6), 0, 1.1, 0, 0.6));
  keys.position.set(0, 2.1, -6.2);
  keys.rotation.x = 0.06;
  g.add(keys);
  return g;
}

export function mouse(color = 0xd9d4c5) {
  const g = group(box(6, 3, 10, mat(color, 0.5), 0, 1.5, 0, 2.2));
  g.add(box(0.15, 0.2, 4, M.black, 0, 3, -2.6, 0));
  return g;
}

/** Flat panel monitor on a stand. */
export function lcdMonitor(scr, { sw = 47, sh = 26.5, color = 0x1d1d1f, stand = 0x2a2a2a, bezel = 1.2, logo = null } = {}) {
  const g = group();
  const W = sw + bezel * 2, H = sh + bezel * 2;
  const y0 = 12 + H / 2;
  g.add(box(W, H, 2.2, mat(color, 0.45), 0, y0, 0, 0.5));
  g.add(box(W * 0.6, H * 0.6, 3, mat(color, 0.5), 0, y0, -2, 1));
  const screen = screenSurface(sw, sh, scr, { kind: "lcd" });
  screen.mesh.position.set(0, y0, 1.12);
  g.add(screen.mesh);
  g.add(box(4, 13, 2, mat(stand, 0.4, 0.4), 0, 6.5, -3.5, 0.4));
  g.add(box(20, 1, 14, mat(stand, 0.4, 0.4), 0, 0.5, -2, 0.5));
  const power = box(1.4, 0.4, 0.6, mat(0x333333, 0.4), W / 2 - 3, y0 - H / 2 + 0.2, 1.1, 0.1);
  g.add(power);
  if (logo) { const l = label(logo, 8, 1.1, { fg: "#aaa", font: "600 34px Arial" }); l.position.set(0, y0 - H / 2 + bezel / 2, 1.13); g.add(l); }
  return { obj: g, screen, power, top: 12 + H };
}

/** Expansion card lying in the board plane (x along slot), height up. */
function card(len, hgt, text, color = M.pcb, extra) {
  const g = group(box(len, hgt, 0.2, color, 0, hgt / 2 + 0.6, 0, 0.05));
  g.add(box(len * 0.8, 0.6, 0.25, M.gold, 0, 0.35, 0, 0.02));
  const c = dip(20, text); c.rotation.x = Math.PI / 2; c.position.set(-len * 0.15, hgt * 0.55, 0.22); g.add(c);
  g.add(box(0.2, hgt + 1, 1.8, M.steel, len / 2 + 0.2, hgt / 2 + 0.6, 0, 0.02));
  if (extra) extra(g);
  return g;
}

/**
 * The main board and its parts, laid out in the x/z plane (y up). era: "386" | "486" | "p5" | "p4" | "modern".
 * Returns group; fills parts.
 */
export function pcBoard(era, parts, { cpu = "CPU", ram = "RAM", gpu = "VGA", w = 30, d = 30 } = {}) {
  const b = board(w, d, { m: M.pcb, chips: 6, seed: era.length });
  const put = (name, obj, x, z, ry = 0) => { obj.position.set(x, 0.16, z); obj.rotation.y = ry; tag(obj, { part: name }); parts[name] = obj; b.add(obj); };
  const old = era === "386" || era === "486";
  // CPU
  if (old) {
    const c = group(squareChip(4.4, cpu, mat(0xb9b2a0, 0.5), 0.5));
    if (era === "486") c.add(box(4.2, 1.2, 4.2, mat(0x777777, 0.4, 0.6), 0, 1.1, 0, 0.1));
    put("cpu", c, -6, -6);
  } else {
    const fanSize = era === "modern" ? 10 : era === "p4" ? 8 : 6;
    const c = group(squareChip(4.8, cpu, mat(0x3a3a3a, 0.4), 0.5));
    const sink = group(box(fanSize, 3.5, fanSize, mat(0xbfc3c7, 0.35, 0.8), 0, 2.3, 0, 0.2));
    for (let i = 0; i < 9; i++) sink.add(box(fanSize, 3.2, 0.12, mat(0xd0d3d6, 0.3, 0.8), 0, 2.4, -fanSize / 2 + 0.5 + i * (fanSize - 1) / 8, 0));
    const fan = cyl(fanSize * 0.42, 0.8, mat(0x1b1b1b, 0.6), 24, 0, 4.6, 0);
    sink.add(fan);
    c.add(sink);
    put("cpu", c, -5, -5);
  }
  // RAM
  const ramG = group();
  if (old) for (let i = 0; i < 4; i++) { const s = box(10, 2.4, 0.15, M.pcb, 0, 1.2, i * 1.2, 0.02); for (let k = 0; k < 8; k++) s.add(box(0.9, 0.7, 0.3, M.chip, -4.2 + k * 1.2, 0.2, 0, 0.02)); ramG.add(s); }
  else for (let i = 0; i < (era === "modern" ? 2 : 2); i++) { const s = box(13.3, 3.1, 0.15, era === "modern" ? mat(0x222222, 0.4) : M.pcb, 0, 1.6, i * 1.6, 0.02); for (let k = 0; k < 8; k++) s.add(box(1, 0.9, 0.3, M.chip, -5.6 + k * 1.6, 0.1, 0, 0.02)); ramG.add(s); }
  put("ram", ramG, 7, -8);
  // video card in a slot
  const gpuLen = era === "modern" ? 26 : era === "p4" ? 17 : 15;
  const gcard = card(gpuLen, era === "modern" ? 10 : 8, gpu, era === "modern" ? mat(0x222428, 0.4, 0.4) : M.pcb, (g) => {
    if (era === "modern" || era === "p4") { const f = cyl(3.2, 0.6, mat(0x111111, 0.6), 24, -gpuLen * 0.2, 5, 0.6); f.rotation.x = Math.PI / 2; g.add(f); if (era === "modern") { const f2 = f.clone(); f2.position.x = gpuLen * 0.2; g.add(f2); } }
  });
  put("gpu", gcard, 0, 6);
  // slots
  for (let i = 0; i < 4; i++) b.add(box(13, 1, 0.7, mat(old ? 0x222222 : 0xeeeeee, 0.5), 0, 0.6, 3 + i * 2.4, 0.05));
  // CMOS battery
  const bat = era === "386" ? box(2, 2.6, 1.2, mat(0x2050c0, 0.5), 0, 1.3, 0, 0.3) : cyl(1.1, 0.35, mat(0xc8c8c8, 0.3, 0.8), 24, 0, 0.3, 0);
  put("battery", group(bat), 10, 10);
  // BIOS chip
  put("bios", group(dip(28, "BIOS")), -9, 10);
  return b;
}

/** Drive bays. */
export function hddObj(ssd = false) {
  if (ssd) return group(box(8, 0.3, 2.2, mat(0x1b1b1b, 0.5), 0, 0.15, 0, 0.05), (() => { const s = squareChip(1.6, null); s.position.set(1.5, 0.3, 0); return s; })());
  const g = group(box(10, 2.6, 14.6, mat(0x9da2a6, 0.35, 0.75), 0, 1.3, 0, 0.2));
  const l = label("SABİT DİSK", 6, 1.2, { fg: "#222", bg: "#e8e8e8" }); l.rotation.x = -Math.PI / 2; l.position.set(0, 2.62, 1); g.add(l);
  return g;
}

/**
 * Desktop or tower PC with monitor, keyboard and mouse.
 * o: { form: "desktop" | "tower", era, color, monitor: "crt" | "lcd", sw, sh, cpu, ram, gpu, drives: ["fd35","fd525","cd","hdd"], label }
 * Returns { root, parts, screen, power, lid, onPower, tick }
 */
export function buildPC(scr, o) {
  const root = new THREE.Group();
  const parts = {};
  const color = o.color ?? 0xd9d4c5;
  const tower = o.form === "tower";
  const CW = tower ? 19 : 42, CH = tower ? 42 : 15, CD = tower ? 44 : 40;
  const cs = group();
  const shell = mat(color, 0.6);
  // floor, back, front, far side and top as separate panels so the near side can be removed
  cs.add(box(CW, 0.6, CD, shell, 0, 0.3, 0, 0.2));
  cs.add(box(CW, CH, 0.8, shell, 0, CH / 2, -CD / 2 + 0.4, 0.2));
  const front = box(CW, CH, 1.4, shell, 0, CH / 2, CD / 2 - 0.7, 0.5);
  cs.add(front);
  cs.add(box(0.6, CH, CD, shell, -CW / 2 + 0.3, CH / 2, 0, 0.2));
  if (tower) cs.add(box(CW, 0.8, CD, shell, 0, CH - 0.4, 0, 0.3));
  // board inside
  const b = pcBoard(o.era, parts, { cpu: o.cpu, ram: o.ram, gpu: o.gpu, w: tower ? 30 : 30, d: tower ? 32 : 30 });
  if (tower) { b.rotation.z = -Math.PI / 2; b.position.set(-CW / 2 + 1.2, CH - 17.5, -3); }
  else b.position.set(-4, 0.7, -3);
  cs.add(b);
  // power supply
  const psu = group(box(15, 8.6, 14, mat(0x9aa0a5, 0.35, 0.75), 0, 4.3, 0, 0.2));
  const pf = cyl(3.5, 0.3, mat(0x222222, 0.6), 24, 0, 4.3, -7.05); pf.rotation.x = Math.PI / 2; psu.add(pf);
  tag(psu, { part: "psu" }); parts.psu = psu;
  if (tower) psu.position.set(1.2, CH - 9.4, -CD / 2 + 8.2); else psu.position.set(12.5, 0.6, -CD / 2 + 8);
  cs.add(psu);
  // drives
  const drv = group();
  let dy = tower ? CH - 5 : CH - 4.2;
  const fronts = [];
  for (const d of o.drives || ["fd35", "hdd"]) {
    if (d === "hdd") continue;
    const h = d === "fd35" ? 2.6 : 4.2;
    const body = box(tower ? 15 : 15, h, 18, mat(0xbfc3c7, 0.4, 0.6), 0, 0, 0, 0.1);
    const face = box(tower ? 15 : 15, h, 0.6, mat(color, 0.55), 0, 0, 9.3, 0.15);
    face.add(box(d === "cd" ? 12 : 8, d === "cd" ? 0.3 : 0.5, 0.3, M.slot, 0, d === "cd" ? 0.6 : 0, 0.3, 0.05));
    const dv = group(body, face);
    dv.position.set(tower ? 0 : -10, dy - h / 2, CD / 2 - 10);
    tag(dv, { part: d });
    parts[d] = dv;
    cs.add(dv);
    fronts.push(dv);
    dy -= h + 0.6;
  }
  if ((o.drives || ["hdd"]).includes("hdd")) {
    const h = hddObj(o.era === "modern");
    if (tower) h.position.set(0, 3, CD / 2 - 10); else h.position.set(-10, 1, CD / 2 - 12);
    if (o.era === "modern") { h.position.set(tower ? -CW / 2 + 1.7 : 0, tower ? 18 : 1, tower ? 0 : 0); if (tower) h.rotation.z = -Math.PI / 2; }
    tag(h, { part: "hdd" }); parts.hdd = h;
    cs.add(h);
  }
  // removable panels: top (desktop) or right side (tower)
  const lidObj = tower ? box(0.6, CH, CD, shell, 0, CH / 2, 0, 0.2) : box(CW, 0.6, CD, shell, 0, CH, 0, 0.2);
  if (tower) lidObj.position.x = CW / 2 - 0.3;
  tag(lidObj, { action: "lid" });
  cs.add(lidObj);
  // power button and LEDs
  const pb = tower ? box(2.4, 2.4, 0.8, mat(0x333333, 0.4), 0, 8, CD / 2 + 0.1, 0.4) : box(2.6, 1.6, 0.8, mat(0x333333, 0.4), CW / 2 - 4, CH / 2, CD / 2 + 0.1, 0.3);
  tag(pb, { action: "power" });
  cs.add(pb);
  const led = cyl(0.35, 0.3, mat(0x330000, 0.3), 12, tower ? -4 : CW / 2 - 8, tower ? 8 : CH / 2, CD / 2 + 0.05); led.rotation.x = Math.PI / 2;
  const hled = led.clone(); hled.position.x += 1.6;
  cs.add(led, hled);
  if (o.label) { const l = label(o.label, 9, 1.4, { fg: "#555", font: "700 34px Arial" }); l.position.set(tower ? 0 : -CW / 2 + 8, tower ? 14 : 2.4, CD / 2 + 0.02); cs.add(l); }
  // monitor
  let mon;
  if (o.monitor === "lcd") {
    mon = lcdMonitor(scr, { sw: o.sw || 40, sh: o.sh || 25, color: o.monColor ?? 0x1d1d1f, stand: o.monColor ?? 0x2a2a2a });
    mon.obj.position.set(tower ? -4 : 0, 0, -8);
  } else {
    mon = crtMonitor(scr, { w: o.sw ? o.sw + 8 : 38, h: o.sh ? o.sh + 10 : 34, d: 38, color: o.monColor ?? color, sw: o.sw || 29, sh: o.sh || 22, label: null });
    mon.obj.position.set(tower ? -4 : 0, tower ? 0 : CH, tower ? -10 : -2);
  }
  if (tower) cs.position.set(38, 0, -4); else cs.position.set(0, 0, -4);
  root.add(cs, mon.obj);
  if (mon.power) tag(mon.power, { action: "power" });
  // keyboard + mouse
  const kb = pcKeyboard({ color: o.kbColor ?? color, key: o.keyColor ?? 0xece8dc, fg: o.keyFg || "#333", noWin: o.noWin });
  kb.position.set(tower ? -4 : 0, 0, 32);
  root.add(kb);
  tag(kb, { part: "kbd" });
  parts.kbd = kb;
  const ms = mouse(o.kbColor ?? color);
  ms.position.set(tower ? 26 : 32, 0, 32);
  root.add(ms);
  let fanAng = 0;
  let isOn = false;
  return {
    root, parts, screen: mon.screen, power: pb,
    lid: (p) => {
      if (tower) { lidObj.position.set(CW / 2 - 0.3 + p * 26, CH / 2 + p * 2, p * 6); lidObj.rotation.y = p * 0.3; }
      else { lidObj.position.set(0, CH + p * 4, p * 46); lidObj.rotation.x = p * 0.15; }
    },
    onPower: (on) => { isOn = on; ledOn(led, on, 0x33ff55); },
    tick: (dt) => {
      if (!isOn) return;
      fanAng += dt * 20;
      const f = parts.cpu?.children?.[1]?.children?.at?.(-1);
      if (f && o.era !== "386" && o.era !== "486") f.rotation.y = fanAng;
      ledOn(hled, Math.random() < 0.08, 0xffaa22);
    },
    monitor: mon,
  };
}

/** Laptop: base with keyboard and touchpad, open lid with an LCD. The deck lifts to show the inside. */
export function buildLaptop(scr, o = {}) {
  const root = new THREE.Group();
  const parts = {};
  const W = o.w || 31, D = o.d || 21.5, Hb = o.h || 1.6;
  const shell = mat(o.color ?? 0x2b2b2e, o.rough ?? 0.45, o.metal ?? 0.3);
  const base = group(box(W, Hb * 0.5, D, shell, 0, Hb * 0.25, 0, 0.6));
  // inside, visible when the deck lifts
  const inside = group();
  const brd = board(W * 0.55, D * 0.45, { m: mat(0x1e3b2a, 0.5) });
  brd.position.set(-W * 0.12, Hb * 0.5, -D * 0.18);
  inside.add(brd);
  const put = (name, obj, x, z) => { obj.position.set(x, Hb * 0.5 + 0.16, z); tag(obj, { part: name }); parts[name] = obj; inside.add(obj); };
  put("cpu", group(squareChip(3.2, o.cpu || "SoC", mat(0x2a2a2a, 0.35), 0.3), (() => { const p = box(8, 0.3, 2, mat(0xb87333, 0.3, 0.8), 3.5, 0.5, 0, 0.05); return p; })()), -W * 0.2, -D * 0.2);
  put("ram", group(o.soldered ? squareChip(2.2, "LPDDR", M.chip, 0.25) : box(6.8, 0.25, 3, M.pcb, 0, 0.15, 0, 0.02)), -W * 0.02, -D * 0.12);
  put("ssd", group(box(8, 0.25, 2.2, mat(0x1b1b1b, 0.5), 0, 0.15, 0, 0.05)), -W * 0.05, -D * 0.32);
  put("battery", group(box(W * 0.7, 0.7, D * 0.36, mat(0x2a2a30, 0.6), 0, 0.35, 0, 0.2)), 0, D * 0.22);
  if (!o.fanless) { const f = group(cyl(2.4, 0.6, mat(0x111111, 0.6), 24, 0, 0.3, 0)); put("fan", f, W * 0.3, -D * 0.25); }
  if (o.npu) put("npu", group(squareChip(1.6, "NPU", M.chip, 0.2)), -W * 0.2 + 4, -D * 0.06);
  base.add(inside);
  // deck: keyboard + touchpad + lid
  const deck = group(box(W, Hb * 0.5, D, shell, 0, Hb * 0.75, 0, 0.6));
  const rows = [
    ["Esc", "F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9", "F10", "F11", "F12", "Del"],
    ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "-", "Backspace"],
    ["Tab", "Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P", "Enter"],
    ["Caps", "A", "S", "D", "F", "G", "H", "J", "K", "L", ";", "'"],
    ["Shift", "Z", "X", "C", "V", "B", "N", "M", ",", ".", "/", "↑"],
    [o.mac ? "fn" : "Ctrl", o.mac ? "⌥" : "Win", o.mac ? "⌘" : "Alt", "Space", "Alt", "←", "↓", "→"],
  ].map((r) => r.map((k) => [k, WIDE[k] || 1]));
  const keys = keyRows(rows, { unit: 1.75, gap: 0.25, h: 0.25, m: mat(o.key ?? 0x111111, 0.6), bg: o.keyBg || "#111", fg: o.keyFg || "#ddd", font: 18 });
  keys.traverse((q) => { const k = q.userData.key; if (k == null) return; q.userData.key = KEYMAP[k] ?? (/^F\d+$/.test(k) ? k : k.length === 1 ? k.toLowerCase() : "x" + k); });
  keys.position.set(0, Hb + 0.05, -D * 0.43);
  keys.scale.setScalar(Math.min(1, (W * 0.88) / 26.5));
  deck.add(keys);
  tag(keys, { part: "kbd" }); parts.kbd = keys;
  deck.add(box(W * 0.36, 0.05, D * 0.25, mat(o.pad ?? 0x3a3a3e, 0.3), 0, Hb + 0.01, D * 0.3, 0.3));
  const pb = box(1.2, 0.3, 1.2, mat(0x111111, 0.4), W / 2 - 1.6, Hb + 0.1, -D / 2 + 1.2, 0.2);
  deck.add(pb);
  tag(pb, { action: "power" });
  // lid
  const SW = o.sw || W - 2.4, SH = o.sh || (W - 2.4) * 0.6;
  const LH = SH + 2.4;
  const lidG = group(box(W, LH, 0.6, shell, 0, LH / 2, 0, 0.6));
  const screen = screenSurface(SW, SH, scr, { kind: "lcd" });
  screen.mesh.position.set(0, LH / 2 + (o.chin ?? 0.2), 0.31);
  lidG.add(screen.mesh);
  lidG.rotation.x = -(o.lidAngle ?? 0.33);
  lidG.position.set(0, Hb, -D / 2 + 0.2);
  deck.add(lidG);
  if (o.pen) { const pen = cyl(0.35, 13, mat(0x333333, 0.4), 12, W / 2 + 2, 0.35, 2); pen.rotation.x = Math.PI / 2; root.add(pen); }
  const back = group(base, deck);
  root.add(back);
  // status LED
  const led = cyl(0.2, 0.2, mat(0x330000, 0.3), 12, -W / 2 + 2, Hb * 0.5, D / 2 + 0.01); led.rotation.x = Math.PI / 2;
  base.add(led);
  return {
    root, parts, screen, power: pb,
    lid: (p) => { deck.position.set(0, p * 16, -p * 20); deck.rotation.x = -p * 0.9; },
    onPower: (on) => ledOn(led, on, 0xffffff),
    deck, lidG,
  };
}
