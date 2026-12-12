// 3D builders for PCs from 1987 to today: desktop and tower cases, CRT/LCD monitors, keyboards, laptops.
import { THREE, M, mat, box, cyl, group, label, dip, squareChip, keyRows, screenSurface, tag, board, cable } from "../kit3d.js";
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
  const b = board(w, d, { m: M.pcb });
  const put = (name, obj, x, z, ry = 0) => { obj.position.set(x, 0.16, z); obj.rotation.y = ry; tag(obj, { part: name }); parts[name] = obj; b.add(obj); };
  if (era==="xt" || era==="at"){
    const at=era==="at";
    put("cpu",at?group(squareChip(3.7,cpu,mat(0xbba687,.5),.45)):dip(40,cpu),-7,-8);
    const bank=group();
    for(let row=0;row<4;row++)for(let chip=0;chip<9;chip++){
      const m=dip(16,chip===0&&row===0?ram:null);
      m.rotation.y=Math.PI/2;
      m.position.set((chip-4)*1.13,0,(row-1.5)*2.54);
      bank.add(m);
    }
    put("ram",bank,5.5,-6.5);
    const rom=group();
    for(let i=0;i<2;i++){
      const m=dip(24,i?"ROM":"BIOS");
      m.position.z=i*2;rom.add(m);
    }
    put("bios",rom,-8.8,-4.5);
    if(at)put("battery",group(box(2.8,1.4,2,mat(0x2b486e,.5),0,.7)),-3,-3.5);
    // Six long AT slots plus two short ones. XT has eight short slots.
    for(let i=0;i<8;i++){
      b.add(box(9,1,.56,M.slot,-3,.66,.15+1.56*i,.04));
      if(at&&i<6)b.add(box(4.6,1,.56,M.slot,4.2,.66,.15+1.56*i,.04));
    }
    const adapter=card(15,8,gpu);
    put("gpu",adapter,0,1.71);
    adapter.position.y=1.11;
    return b;
  }
  if (era === "alto") {
    // Functional card groups on a common carrier. No PC BIOS, CMOS cell,
    // plug-in SIMMs or single-chip processor in the Alto.
    const bank=(cols,rows,mark)=>{
      const g=group(box(12,.16,11,M.pcb,0,.08));
      for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
        const chip=dip(16,i===0&&j===0?mark:null);
        chip.position.set((i-(cols-1)/2)*2.8,.16,(j-(rows-1)/2)*1.28);
        g.add(chip);
      }
      return g;
    };
    put("cpu",bank(4,7,"TTL"),-7,-7);
    put("ram",bank(4,8,"RAM"),7,-7);
    put("gpu",bank(4,5,"VIDEO"),-7,6);
    return b;
  }
  // support chips at fixed free spots (random ones landed under the CPU or the slots)
  [[-9, -12, 16], [-3, -12, 20], [3, -12, 14], [w / 2 - 3, 0, 16], [w / 2 - 3, 3.5, 14]].forEach(([x, z, n]) => { const c = dip(n); c.position.set(x, 0.16, z); b.add(c); });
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
  if (old || era === "p5") {
    // One bank. The 386DX takes four 8-bit SIMMs, the P5 two 32-bit SIMMs.
    const len = old ? 8.9 : 10.8;
    for (let i = 0; i < (old ? 4 : 2); i++) {
      const strip = group(box(len, 2.4, .15, M.pcb, 0, 1.2, 0, .02));
      for (let k = 0; k < 8; k++)
        strip.add(box(.86, .82, .21, M.chip, (k - 3.5) * (len - .6) / 8, 1.35, .18, .02));
      strip.add(box(len - .5, .23, .04, mat(0xc4a543,.45), 0,.16,.09));
      strip.position.z=i*1.2;
      ramG.add(strip);
    }
  }
  else for (let i = 0; i < 2; i++) { const s = box(13.3, 3.1, 0.15, era === "modern" ? mat(0x222222, 0.4) : M.pcb, 0, 1.6, i * 1.6, 0.02); for (let k = 0; k < 8; k++) s.add(box(1, 0.9, 0.3, M.chip, -5.6 + k * 1.6, 0.1, 0, 0.02)); ramG.add(s); }
  put("ram", ramG, Math.min(7, w / 2 - 6.9), -8);
  // video card in a slot
  const gpuLen = era === "modern" ? 26 : era === "p4" ? 17 : 15;
  const gcard = card(gpuLen, era === "modern" ? 10 : 8, gpu, era === "modern" ? mat(0x222428, 0.4, 0.4) : M.pcb, (g) => {
    if (era === "modern" || era === "p4") { const f = cyl(3.2, 0.6, mat(0x111111, 0.6), 24, -gpuLen * 0.2, 5, 0.6); f.rotation.x = Math.PI / 2; g.add(f); if (era === "modern") { const f2 = f.clone(); f2.position.x = gpuLen * 0.2; g.add(f2); } }
  });
  // slots; the card's gold fingers rest on the second slot
  for (let i = 0; i < 4; i++) {
    const z = 3 + i * 2.4;
    if (old || (era === "p5" && i >= 2)) {
      b.add(box(8.4, 1, .7, M.slot, -2.3, .66, z, .05),
        box(4.2, 1, .7, M.slot, 4.4, .66, z, .05));
    } else {
      const modern=era==="modern", agp=era==="p4" && i===1;
      const length=modern?(i%2?8.9:2.5):agp?8.2:8.6;
      const color=modern?0x292929:agp?0x774326:0xeeeeee;
      b.add(box(length,1,.7,mat(color,.5),modern&&i%2===0?-3.2:0,.66,z,.05));
    }
  }
  put("gpu", gcard, 0, 5.4);
  gcard.position.y = 1.16 - 0.05;
  // CMOS battery
  const bat = era === "386" ? box(2, 2.6, 1.2, mat(0x2050c0, 0.5), 0, 1.3, 0, 0.3) : cyl(1.1, 0.35, mat(0xc8c8c8, 0.3, 0.8), 24, 0, 0.175, 0);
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
  // The case is a shell of panels (exploded-3d: nothing buried in a solid box). Inside: x ±IX, y FL..TOP, z BK..FR.
  const FL = 0.6, TT = tower ? 0.8 : 0.6, FT = 1.4, BT = 0.8, ST = 0.6;
  const IX = CW / 2 - ST, TOP = CH - TT, BK = -CD / 2 + BT, FR = CD / 2 - FT;
  cs.add(box(CW, FL, CD, shell, 0, FL / 2, 0, 0.2));
  cs.add(box(CW, TOP - FL, BT, shell, 0, (FL + TOP) / 2, -CD / 2 + BT / 2, 0.2));
  cs.add(box(ST, TOP - FL, CD, shell, -CW / 2 + ST / 2, (FL + TOP) / 2, 0, 0.2));
  if (tower) cs.add(box(CW, TT, CD, shell, 0, CH - TT / 2, 0, 0.3));
  else cs.add(box(ST, TOP - FL, CD, shell, CW / 2 - ST / 2, (FL + TOP) / 2, 0, 0.2));
  // board: flat on the floor (desktop) or on the left wall (tower)
  const BW = tower ? 30 : 24, BD = tower ? 32 : 26;
  const b = pcBoard(o.era, parts, { cpu: o.cpu, ram: o.ram, gpu: o.gpu, w: BW, d: BD });
  if (tower) { b.rotation.z = -Math.PI / 2; b.position.set(-IX, 17.4, -5); }
  else b.position.set(-IX + BW / 2 + 0.4, FL, BK + BD / 2 + 1.2);
  cs.add(b);
  // power supply: top back (tower) or back right (desktop); its fan faces the back panel
  const psu = group(box(15, 8.6, 14, mat(0x9aa0a5, 0.35, 0.75), 0, 4.3, 0, 0.2));
  const pf = cyl(3.5, 0.3, mat(0x222222, 0.6), 24, 0, 4.3, -6.85); pf.rotation.x = Math.PI / 2; psu.add(pf);
  tag(psu, { part: "psu" }); parts.psu = psu;
  if (tower) psu.position.set(IX - 7.5, TOP - 8.6, BK + 7); else psu.position.set(IX - 7.5, FL, BK + 7);
  cs.add(psu);
  // drive bay: a column of drives behind openings in the front panel, the hard disk below them
  const bayX = tower ? 0 : IX - 7.5, bayL = bayX - 7.5, bayR = bayX + 7.5;
  let dy = TOP;
  const holes = [];
  const driveZ = FR + FT - 0.3 - 9.3; // so the drive's face sits flush in the front panel
  for (const d of o.drives || ["fd35", "hdd"]) {
    if (d === "hdd") continue;
    const h = d === "fd35" ? 2.6 : 4.2;
    const body = box(15, h, 18, mat(0xbfc3c7, 0.4, 0.6), 0, 0, 0, 0.1);
    const face = box(15, h, 0.6, mat(color, 0.55), 0, 0, 9.3, 0.15);
    face.add(box(d === "cd" ? 12 : 8, d === "cd" ? 0.3 : 0.5, 0.3, M.slot, 0, d === "cd" ? 0.6 : 0, 0.3, 0.05));
    const dv = group(body, face);
    dv.position.set(bayX, dy - h / 2, driveZ);
    tag(dv, { part: d });
    parts[d] = dv;
    cs.add(dv);
    holes.push([dy - h, dy]);
    dy -= h + 0.6;
  }
  // the bay's inner wall carries the drives (desktop: between the board and the bay)
  if (!tower) cs.add(box(0.2, TOP - FL, 18, mat(0x9aa0a5, 0.4, 0.6), bayL - 0.1, (FL + TOP) / 2, driveZ, 0.02));
  if ((o.drives || ["hdd"]).includes("hdd")) {
    const ssd = o.era === "modern";
    const h = hddObj(ssd);
    if (ssd) { b.add(h); h.position.set(6, 0.16, -14); } // an M.2 stick on the board
    // tower: bottom of the bay, behind its own opening; desktop: lying crosswise in front of the board
    else if (tower) { h.position.set(bayX, FL, FR - 7.3); cs.add(h); holes.push([FL, FL + 2.6]); }
    else { h.rotation.y = Math.PI / 2; h.position.set(-IX + 7.4, FL, FR - 5.1); cs.add(h); }
    tag(h, { part: "hdd" }); parts.hdd = h;
  }
  // front panel, cut around the drive openings
  const fz = CD / 2 - FT / 2, fm = shell;
  const fbox = (x0, x1, y0, y1) => { if (x1 - x0 > 0.01 && y1 - y0 > 0.01) cs.add(box(x1 - x0, y1 - y0, FT, fm, (x0 + x1) / 2, (y0 + y1) / 2, fz, Math.min(0.3, (x1 - x0) * 0.4, (y1 - y0) * 0.4))); };
  fbox(-CW / 2, bayL, FL, TOP); fbox(bayR, CW / 2, FL, TOP);
  let y = FL;
  for (const [h0, h1] of holes.sort((a, c) => a[0] - c[0])) { fbox(bayL, bayR, y, h0); y = Math.max(y, h1); }
  fbox(bayL, bayR, y, TOP);
  // removable panel: the top (desktop) or the right side (tower)
  const lidObj = tower ? box(ST, TOP - FL, CD, shell, 0, 0, 0, 0.2) : box(CW, TT, CD, shell, 0, 0, 0, 0.2);
  const lidHome = tower ? new THREE.Vector3(CW / 2 - ST / 2, (FL + TOP) / 2, 0) : new THREE.Vector3(0, CH - TT / 2, 0);
  lidObj.position.copy(lidHome);
  tag(lidObj, { action: "lid" });
  cs.add(lidObj);
  // power button and LEDs
  const pb = tower ? box(2.4, 2.4, 0.8, mat(0x333333, 0.4), 0, 8, CD / 2 + 0.4, 0.4) : box(2.6, 1.6, 0.8, mat(0x333333, 0.4), -3, CH / 2, CD / 2 + 0.4, 0.3);
  tag(pb, { action: "power" });
  cs.add(pb);
  const led = cyl(0.35, 0.3, mat(0x330000, 0.3), 12, tower ? -4 : -8, tower ? 8 : CH / 2, CD / 2 + 0.15); led.rotation.x = Math.PI / 2;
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
  const monHome = mon.obj.position.clone(), monW = o.monitor === "lcd" ? (o.sw || 40) + 4 : o.sw ? o.sw + 8 : 38;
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
  if (o.mouse !== false) root.add(ms);
  // cables: keyboard and mouse round the case's right side into its back; the monitor's video cable into the back too
  if (o.cables !== false) {
    const cb = new THREE.Box3().setFromObject(cs), sideX = cb.max.x + 3, backZ = cb.min.z - 3;
    if (tower) {
      root.add(cable({ obj: kb, side: "back", fy: 0.5 }, { obj: cs, side: "back", fx: 0.3, fy: 0.2 }, { via: [[cb.min.x - 4, 22], [cb.min.x - 4, backZ]] }));
      if (o.mouse !== false) root.add(cable({ obj: ms, side: "back", fy: 0.5, lead: 0.4 }, { obj: cs, side: "back", fx: 0.4, fy: 0.2 }, { r: 0.2, via: [[cb.min.x - 2, backZ + 1]] }));
      root.add(cable(o.monitor === "lcd" ? { obj: mon.obj, side: "back", fy: 0.12 } : { obj: mon.obj, side: "back", fy: 0.2, lead: 2 }, { obj: cs, side: "back", fx: 0.25, fy: 0.28 }, { r: 0.3 }));
    } else {
      root.add(cable({ obj: kb, side: "back", fy: 0.5 }, { obj: cs, side: "back", fx: 0.62, fy: 0.35 }, { via: [[sideX, 22], [sideX, backZ]] }));
      if (o.mouse !== false) root.add(cable({ obj: ms, side: "back", fy: 0.5, lead: 0.4 }, { obj: cs, side: "back", fx: 0.72, fy: 0.35 }, { r: 0.2, via: [[sideX + 2, backZ - 1]] }));
      root.add(cable({ obj: mon.obj, side: "back", fy: 0.15, lead: 4 }, { obj: cs, side: "back", fx: 0.35, fy: 0.35 }, { r: 0.3 }));
    }
  }
  let fanAng = 0;
  let isOn = false;
  return {
    root, parts, screen: mon.screen, power: pb,
    // Opening the case: the desktop's monitor is first set down beside it, then the panel comes off and is put
    // down out of the way (desktop: on the desk to the left; tower: standing behind the case).
    lid: (p) => {
      const c = (x) => Math.max(0, Math.min(1, x));
      if (tower) {
        const a = c(p * 2), q = c(p * 2 - 1);
        lidObj.position.set(lidHome.x + a * 3, lidHome.y, lidHome.z - q * (CD + 4)); // behind the case, out of view
      } else {
        const m = c(p * 3), a = c(p * 3 - 1), q = c(p * 3 - 2);
        mon.obj.position.set(monHome.x + m * (CW / 2 + monW / 2 + 3), monHome.y * (1 - m), monHome.z);
        lidObj.position.set(lidHome.x - q * (CW + 3), lidHome.y + a * 4 - q * (lidHome.y + 4 - TT / 2), lidHome.z);
      }
    },
    // parts leave along the board's normal (tower: out of the open side); drives slide out of the front
    outDir: (name) => {
      const q = cs.getWorldQuaternion(new THREE.Quaternion());
      if (["fd35", "fd525", "cd"].includes(name) || (name === "hdd" && tower && o.era !== "modern")) return { dir: new THREE.Vector3(0, 0, 1).applyQuaternion(q), dist: 20 };
      if (name === "kbd") return null;
      return { dir: new THREE.Vector3(tower ? 1 : 0, tower ? 0 : 1, 0).applyQuaternion(q), dist: 22 };
    },
    onPower: (on) => { isOn = on; ledOn(led, on, 0x33ff55); },
    tick: (dt) => {
      if (!isOn) return;
      fanAng += dt * 20;
      const f = parts.cpu?.children?.[1]?.children?.at?.(-1);
      if (f && ["p5","p4","modern"].includes(o.era)) f.rotation.y = fanAng;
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
  // Preserve the "ssd" tour/save key even for pre-flash notebook drives.
  if(o.disk25) {
    const disk=group(box(7,.95,10,mat(0x9aa0a4,.45,.62),0,.475,0,.1),
      box(5.2,.02,6.4,mat(0xe5e2d9,.65),0,.96,-.55),
      box(4.6,.26,.25,M.slot,0,.3,5.08));
    put("ssd",disk,W*.318,D*.083);
  } else if(o.mac && o.soldered) {
    put("ssd",group(...[-1,1].map(sign=>box(1.6,.21,1.5,M.chip,sign*1.1,.105,0))),0,-D*.32);
  } else put("ssd",group(box(8,.25,2.2,mat(0x1b1b1b,.5),0,.125,0,.05)),0,-D*.32);
  put("battery",group(box(W*(o.disk25 ? .62 : .7),.7,D*.36,mat(0x2a2a30,.6),0,.35,0,.2)),o.disk25?-W*.13:0,D*.22);
  if(!o.fanless)put("fan",group(cyl(2.4,.6,mat(0x111111,.6),24,0,.3,0)),W*.3,-D*(o.disk25 ? .33 : .25));
  // Rails belonging to the lower chassis support the battery, drive and fan.
  const mounts=group();
  mounts.position.y=Hb*.5;
  mounts.add(box(W*.55,.16,D*.26,M.slot,o.disk25?-W*.13:0,.08,D*.235));
  if(!o.fanless)mounts.add(box(4.4,.16,4.4,M.slot,W*.3,.08,-D*(o.disk25 ? .33 : .25)));
  if(o.disk25)for(const dx of [-2.9,2.9])mounts.add(box(.48,.16,9.4,M.slot,W*.318+dx,.08,D*.083));
  inside.add(mounts);
  if (o.npu) put("npu", group(squareChip(1.6, "NPU", M.chip, 0.2)), -W * 0.2, -D * 0.02); // in front of the SoC, clear of the memory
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
