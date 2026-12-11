// Procedural IBM PC 5150 + 5153 colour monitor + 83-key keyboard on a desk.
// Units are centimetres, y up, the desk top at y = 0, the user sits at +z.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { layoutKeys } from "./keyboard-layout.js";
import { makeCrtGeometry, makeCrtMaterial } from "./crt.js";

// ---------- materials ----------
const M = {
  beige: new THREE.MeshStandardMaterial({ color: 0xd8d1bd, roughness: 0.62 }),
  beigeDark: new THREE.MeshStandardMaterial({ color: 0xbdb5a0, roughness: 0.7 }),
  bezel: new THREE.MeshStandardMaterial({ color: 0xcfc8b3, roughness: 0.66 }),
  driveFace: new THREE.MeshStandardMaterial({ color: 0x2b2a28, roughness: 0.55 }),
  black: new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.5 }),
  slot: new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.9 }),
  steel: new THREE.MeshStandardMaterial({ color: 0xa9adb0, roughness: 0.38, metalness: 0.75 }),
  zinc: new THREE.MeshStandardMaterial({ color: 0x8f9396, roughness: 0.45, metalness: 0.6 }),
  pcb: new THREE.MeshStandardMaterial({ color: 0x1f5a3a, roughness: 0.55 }),
  pcbCard: new THREE.MeshStandardMaterial({ color: 0x2a6b46, roughness: 0.55 }),
  chip: new THREE.MeshStandardMaterial({ color: 0x1b1b1d, roughness: 0.45 }),
  ceramic: new THREE.MeshStandardMaterial({ color: 0xd9c89a, roughness: 0.6 }),
  gold: new THREE.MeshStandardMaterial({ color: 0xc9a54a, roughness: 0.3, metalness: 0.9 }),
  red: new THREE.MeshStandardMaterial({ color: 0xc62a1f, roughness: 0.45 }),
  ledOff: new THREE.MeshStandardMaterial({ color: 0x3a0d0a, roughness: 0.3, emissive: 0x000000 }),
  greenLedOff: new THREE.MeshStandardMaterial({ color: 0x0d2a12, roughness: 0.3, emissive: 0x000000 }),
  rubber: new THREE.MeshStandardMaterial({ color: 0x1c1c1c, roughness: 0.95 }),
  cable: new THREE.MeshStandardMaterial({ color: 0x2b2b2b, roughness: 0.8 }),
  cableBeige: new THREE.MeshStandardMaterial({ color: 0xa69f8c, roughness: 0.8 }),
  ribbon: new THREE.MeshStandardMaterial({ color: 0x9a9a92, roughness: 0.75, side: THREE.DoubleSide }),
  keyLight: new THREE.MeshStandardMaterial({ color: 0xd2cdbf, roughness: 0.55 }),
  keyDark: new THREE.MeshStandardMaterial({ color: 0x8c877b, roughness: 0.55 }),
  desk: new THREE.MeshStandardMaterial({ color: 0x5b3d27, roughness: 0.7 }),
  diskJacket: new THREE.MeshStandardMaterial({ color: 0x161616, roughness: 0.6 }),
  diskMedia: new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.4 }),
  wire: {
    yellow: new THREE.MeshStandardMaterial({ color: 0xd8b62a, roughness: 0.6 }),
    red: new THREE.MeshStandardMaterial({ color: 0xb8261d, roughness: 0.6 }),
    black: new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.6 }),
    orange: new THREE.MeshStandardMaterial({ color: 0xd06a1c, roughness: 0.6 }),
  },
};

// ---------- small builders ----------
function box(w, h, d, mat, x = 0, y = 0, z = 0, r = 0.08) {
  const rr = Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001);
  const g = rr > 0.01 ? new RoundedBoxGeometry(w, h, d, 2, rr) : new THREE.BoxGeometry(w, h, d);
  const m = new THREE.Mesh(g, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function cyl(r, h, mat, seg = 24) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function screw(x, y, z, axis = "z", r = 0.32) {
  const g = new THREE.Group();
  const head = cyl(r, 0.18, M.zinc, 16);
  const slotM = box(r * 1.5, 0.06, 0.08, M.slot, 0, 0.09, 0, 0);
  g.add(head, slotM);
  if (axis === "z") g.rotation.x = Math.PI / 2;
  if (axis === "x") g.rotation.z = Math.PI / 2;
  g.position.set(x, y, z);
  return g;
}

function textTexture(lines, { w = 256, h = 64, bg = null, fg = "#222", font = "600 30px 'IBM Plex Sans', Arial", align = "center" } = {}) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d");
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
  g.fillStyle = fg; g.font = font; g.textAlign = align; g.textBaseline = "middle";
  const L = Array.isArray(lines) ? lines : [lines];
  L.forEach((t, i) => g.fillText(t, align === "center" ? w / 2 : 8, (h / (L.length + 1)) * (i + 1)));
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function decal(tex, w, h, transparent = true) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, transparent, roughness: 0.6 }));
  m.receiveShadow = true;
  return m;
}

function tube(points, r, mat, seg = 64, closed = false) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), closed, "catmullrom", 0.3);
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, seg, r, 10, closed), mat);
  m.castShadow = true;
  return m;
}

function dip(pins, mat = M.chip, label = null) {
  // DIP package lying on a board: pins along x, body 0.76 cm per pin pair at 0.254 cm pitch.
  const len = (pins / 2) * 0.254 + 0.15;
  const wid = pins >= 40 ? 1.52 : pins >= 24 ? 1.52 : 0.76;
  const g = new THREE.Group();
  g.add(box(len, 0.35, wid, mat, 0, 0.3, 0, 0.04));
  // One solid mesh per lead frame, so all pins participate in the Q collision check.
  const leads = [];
  for (let i = 0; i < pins / 2; i++) for (const side of [-1, 1]) {
    leads.push(new THREE.BoxGeometry(0.05, 0.32, 0.12).translate((i - (pins / 2 - 1) / 2) * 0.254, 0.16, side * (wid / 2 + 0.03)));
  }
  g.add(new THREE.Mesh(mergeGeometries(leads), M.steel));
  // pin-1 notch
  const notch = cyl(0.12, 0.02, M.slot, 12); notch.position.set(-len / 2 + 0.12, 0.48, 0); g.add(notch);
  if (label) {
    const d = decal(textTexture(label, { w: 256, h: 64, fg: "#cfcfcf", font: "600 26px monospace" }), len * 0.85, wid * 0.55);
    d.rotation.x = -Math.PI / 2; d.position.y = 0.481; g.add(d);
  }
  return g;
}

function tag(obj, data) {
  obj.traverse((o) => { o.userData = { ...o.userData, ...data }; });
  obj.userData = { ...obj.userData, ...data };
  return obj;
}

const W = 50, H = 14, D = 41;
export function buildSystemUnit(parts = {}) {
  // ===== system unit =====
  const unit = new THREE.Group();
  unit.position.set(0, 0.9, -4);


  const fz = D / 2; // front face z
  // feet
  for (const [x, z] of [[-22, 17], [22, 17], [-22, -17], [22, -17]]) {
    const f = cyl(1.1, 0.9, M.rubber, 20); f.position.set(x, -0.45, z); unit.add(f);
  }
  // chassis pan (always there, seen when the cover is off)
  unit.userData.part = "chassis";
  const pan = new THREE.Group();
  unit.add(pan);
  pan.add(box(W - 0.6, 0.4, D - 2, M.steel, 0, 0.2, -0.6, 0.05));
  pan.add(box(0.3, 3, D - 2, M.steel, -W / 2 + 0.45, 1.5, -0.6, 0.03));
  pan.add(box(0.3, 3, D - 2, M.steel, W / 2 - 0.45, 1.5, -0.6, 0.03));
  // rear panel (part of the chassis)
  const rear = new THREE.Group();
  rear.position.set(0, 0, -D / 2 + 0.2);
  pan.add(rear);
  // Leave the two occupied bracket openings clear all the way up.
  for (const [l, r] of [[-24.6, -22.85], [-21.15, -17.77], [-16.07, 24.6]]) {
    rear.add(box(r - l, H - 0.6, 0.3, M.steel, (l + r) / 2, H / 2, 0, 0.04));
  }
  // slot brackets x 5 at the rear left (seen from the front: left)
  for (let i = 0; i < 5; i++) {
    const x = -22 + i * 2.54;
    if (i === 0 || i === 2) continue;
    rear.add(box(1.6, 10.4, 0.15, M.zinc, x, 6.2, -0.2, 0.02));
    rear.add(screw(x, 11.7, -0.32, "z", 0.25));
  }
  // keyboard + cassette DIN sockets
  for (const [x, lbl] of [[-8.5, "KB"], [-5.5, "CAS"]]) {
    const s = cyl(0.75, 0.6, M.black, 24); s.rotation.x = Math.PI / 2; s.position.set(x, 2.2, -0.4); rear.add(s);
    const hole = cyl(0.45, 0.62, M.slot, 20); hole.rotation.x = Math.PI / 2; hole.position.set(x, 2.2, -0.42); rear.add(hole);
  }
  // PSU fan grille (rear right seen from the front = x > 0)
  const grill = new THREE.Group();
  grill.position.set(15, 7.4, -0.25);
  for (let r = 1; r <= 4; r++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 1.0, 0.08, 6, 48), M.zinc);
    grill.add(ring);
  }
  grill.add(box(9, 0.16, 0.16, M.zinc, 0, 0, 0, 0)); grill.add(box(0.16, 9, 0.16, M.zinc, 0, 0, 0, 0));
  const fanHole = new THREE.Mesh(new THREE.CircleGeometry(4.2, 40), M.slot); fanHole.rotation.y = Math.PI; fanHole.position.z = 0.02; grill.add(fanHole);
  rear.add(grill);
  // power inlet and the switched outlet that powers the monitor
  rear.add(box(2.8, 2.0, 0.5, M.black, 21, 10.6, -0.4, 0.2));
  rear.add(box(2.8, 2.0, 0.5, M.black, 21, 7.6, -0.4, 0.2));
  // rear screws holding the cover
  for (const [x, y] of [[-24, 1.2], [24, 1.2], [-24, 12.8], [24, 12.8], [0, 12.8]]) rear.add(screw(x, y, -0.32, "z", 0.36));

  // ===== interior (on the pan) =====
  const inside = new THREE.Group();
  pan.add(inside);

  // motherboard 21.5 x 30.5 cm, rear left
  const mb = new THREE.Group();
  mb.position.set(-13.2, 0.55, -4.2);
  inside.add(mb);
  mb.userData.part = "board";
  for (const x of [-23, -3.4]) for (const z of [-18, 10]) {
    const post = cyl(0.32, 0.07, M.ceramic);
    post.position.set(x, 0.435, z); pan.add(post);
  }
  mb.add(box(21.5, 0.16, 30.5, M.pcb, 0, 0, 0, 0.02));
  // traces: thin copper-ish lines on the board
  const traceMat = new THREE.MeshStandardMaterial({ color: 0x2f7a50, roughness: 0.5 });
  for (let i = 0; i < 22; i++) mb.add(box(19, 0.01, 0.05, traceMat, 0, 0.085, -14 + i * 1.3, 0));
  for (const [x, z] of [[-9.8, -13.8], [9.8, -13.8], [-9.8, 14.2], [9.8, 14.2]]) mb.add(screw(x, 0.12, z, "y", 0.3));
  // 8088 CPU and the empty 8087 socket
  mb.add(box(1.8, 0.3, 5.4, M.black, 4.2, 0.23, 4.5, 0.02));
  mb.add(box(0.35, 0.04, 0.14, M.beige, 4.2, 0.36, 7.13, 0));
  const cpu = dip(40, M.chip, "8088");
  cpu.rotation.y = Math.PI / 2; cpu.position.set(4.2, 0.38, 4.5); mb.add(tag(cpu, { part: "cpu" }));
  const sock = new THREE.Group();
  sock.add(box(5.4, 0.3, 1.7, M.ceramic, 0, 0.25, 0, 0.04));
  sock.add(box(5.0, 0.32, 0.7, M.slot, 0, 0.26, 0, 0.02));
  sock.rotation.y = Math.PI / 2; sock.position.set(6.6, -0.02, 4.5); mb.add(tag(sock, { part: "fpu" }));
  // ROM: BIOS + 4 x Cassette BASIC
  const roms = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const c = dip(24, M.chip, i === 0 ? "BIOS" : "BASIC");
    c.rotation.y = Math.PI / 2; c.position.set(-6.6 + i * 2.15, 0.09, 11.7); roms.add(c);
  }
  mb.add(tag(roms, { part: "rom" }));
  // RAM: 4 banks x 9 chips (8 data + parity)
  const ram = new THREE.Group();
  for (let b = 0; b < 4; b++) for (let i = 0; i < 9; i++) {
    const c = dip(16, M.chip, null);
    c.rotation.y = Math.PI / 2; c.position.set(-7.1 + i * 1.13, 0.09, 4.9 - b * 2.6); ram.add(c);
  }
  mb.add(tag(ram, { part: "ram" }));
  // support logic (8253 timer, 8259 PIC, 8237 DMA, 8255 PPI, 8284 clock) and TTL glue
  const support = new THREE.Group();
  for (const [label, pins, x, z] of [["8253", 24, -6.5, 8], ["8259", 28, -2.6, 8],
    ["8237", 40, 6.7, 9.8], ["8255", 40, 7.9, -3], ["8284", 18, 4.6, -3]]) {
    const c = dip(pins, M.chip, label); c.position.set(x, 0.09, z); support.add(c);
  }
  for (let i = 0; i < 6; i++) {
    const c = dip(14); c.position.set(-6.6 + i * 2.7, 0.09, 14.1); support.add(c);
  }
  mb.add(tag(support, { part: "support" }));
  // crystal (14.31818 MHz)
  const xtal = box(1.1, 0.45, 0.45, M.steel, 4.6, 0.305, -4.8, 0.2); mb.add(tag(xtal, { part: "crystal" }));
  // DIP switch blocks (memory / drive configuration)
  const dips = new THREE.Group();
  for (let s = 0; s < 2; s++) {
    dips.add(box(2.2, 0.35, 0.9, new THREE.MeshStandardMaterial({ color: 0x2856a8, roughness: 0.5 }), 6 + s * 3, 0.255, -9));
    for (let k = 0; k < 8; k++) dips.add(box(0.12, 0.1, 0.3, M.beige, 5.1 + s * 3 + k * 0.26, 0.48, -9 + (k % 3 === 0 ? 0.12 : -0.12), 0));
  }
  mb.add(tag(dips, { part: "dipsw" }));
  // power connectors P8 / P9 on the board edge
  mb.add(box(5.2, 1.0, 0.7, new THREE.MeshStandardMaterial({ color: 0xf2f0e6, roughness: 0.6 }), 6.7, 0.58, -13.6));
  // expansion slots: 5 x 62-pin, running front to back
  const slots = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    slots.add(box(0.8, 0.9, 8.5, M.black, -8.8 + i * 2.54, 0.54, -9.5, 0.05));
    slots.add(box(0.2, 0.92, 7.9, M.slot, -8.8 + i * 2.54, 0.54, -9.5, 0));
  }
  mb.add(tag(slots, { part: "slots" }));

  // video card (CGA) in slot 1 and the floppy controller in slot 3
  function card(slotIdx, length, label, part) {
    const g = new THREE.Group();
    const x = -22 + slotIdx * 2.54;
    g.add(box(0.16, 10, length, M.pcbCard, x, 7.35, -D / 2 + 1 + length / 2, 0.02));
    g.add(box(0.3, 0.8, 7.8, M.gold, x, 1.95, -9.5 - 4.2, 0)); // edge fingers
    for (let i = 0; i < Math.floor(length / 3); i++) {
      const c = box(0.45, 1.8, 1.0 + (i % 2) * 0.6, M.chip, x + 0.3, 7.2 - (i % 3) * 2.4, -D / 2 + 3 + i * 2.6, 0.04);
      g.add(c);
    }
    const lbl = decal(textTexture(label, { w: 256, h: 48, fg: "#e8e8d8", font: "600 24px monospace" }), 6, 1.1);
    lbl.rotation.y = Math.PI / 2; lbl.position.set(x + 0.3, 10.2, -D / 2 + 1 + length / 2); g.add(lbl);
    // A vertical bracket comes away with the adapter. The rear wall represents its inner lip.
    g.add(box(1.6, 11.3, 0.15, M.zinc, x, 6.6, -19.575, 0.02), screw(x, 11.7, -19.76, "z", 0.25));
    if (part === "cga") {
      g.add(box(1, 2, 1, M.black, x, 7.5, -20.15, 0.12));
      const rca = cyl(0.35, 1.2, M.gold, 16); rca.rotation.x = Math.PI / 2; rca.position.set(x, 4.5, -20.25); g.add(rca);
    } else g.add(box(1, 4.6, 1, M.black, x, 6.5, -20.15, 0.12));
    return tag(g, { part });
  }
  inside.add(card(0, 33, "COLOR/GRAPHICS", "cga"));
  inside.add(card(2, 17, "DISKETTE ADAPTER", "fdc"));

  // power supply, rear right
  const psu = new THREE.Group();
  psu.add(box(14.5, 13, 20, M.steel, 0, 6.5, 0, 0.15));
  for (let i = 0; i < 10; i++) psu.add(box(10, 0.05, 0.45, M.slot, 0, 13.02, -8 + i * 1.6, 0)); // top vents
  const psuLabel = decal(textTexture(["POWER SUPPLY", "120 V ~  60 Hz"], { w: 256, h: 96, bg: "#e9e4d4", fg: "#333", font: "600 22px Arial" }), 6, 2.2, false);
  psuLabel.rotation.x = -Math.PI / 2; psuLabel.position.set(0, 13.03, 5.5); psu.add(psuLabel);
  psu.position.set(17, 0.4, -9.25);
  inside.add(tag(psu, { part: "psu" }));

  // floppy drive mechanisms behind the faces
  const driveX = [2.6, 17.4];
  const mechanisms = [];
  driveX.forEach((x, i) => {
    for (const dx of [-4.3, 4.3]) pan.add(box(0.6, 3.1, 16, M.zinc, x + dx, 1.95, 10));

    const mech = new THREE.Group();
    mech.add(box(14.2, 8.2, 19.2, M.steel, 0, 0, 0, 0.1));
    mech.add(box(10, 0.4, 7, new THREE.MeshStandardMaterial({ color: 0x2f6a45, roughness: 0.6 }), 0, 4.3, -5, 0.02)); // drive logic board
    const spindle = cyl(1.8, 0.5, M.zinc, 32); spindle.position.set(0, 4.3, 3); mech.add(spindle);
    mech.position.set(x, 7.6, 10.8);
    mechanisms.push(mech);
    inside.add(tag(mech, { part: i === 0 ? "driveA" : "driveB" }));
  });

  // speaker, front left on the pan
  const spk = new THREE.Group();
  const frame = cyl(2.9, 1.4, M.zinc, 32); frame.position.y = 0.7; spk.add(frame);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1.0, 32, 1, true), new THREE.MeshStandardMaterial({ color: 0x3a3226, roughness: 0.9, side: THREE.DoubleSide }));
  cone.rotation.x = Math.PI; cone.position.y = 1.0; spk.add(cone);
  const magnet = cyl(1.0, 0.4, M.black, 24); magnet.position.y = 1.45; spk.add(magnet);
  spk.position.set(-17, 0.4, 15.2);
  inside.add(tag(spk, { part: "speaker" }));

  // The stripe marks conductor one. The three connectors lift clear before the drives move.
  const ribbon = new THREE.Group();
  ribbon.add(box(0.8, 0.55, 2, M.black, -16.92, 12.625, -4));
  for (const x of driveX) ribbon.add(box(0.8, 0.78, 1.6, M.black, x, 12.49, 3.5));
  for (let k = 0; k < 14; k++) {
    const off = (k - 6.5) * 0.11;
    ribbon.add(tube([[-16.92, 12.91, -4 + off], [-9, 13.18, 0.5 + off],
      [2.6, 12.91, 3.5 + off], [10, 13.16, 3.5 + off], [17.4, 12.91, 3.5 + off]],
      0.055, k === 0 ? M.wire.red : M.ribbon, 32));
  }
  inside.add(tag(ribbon, { part: "ribbon" }));
  const leads = new THREE.Group();
  leads.add(box(5.2, 0.6, 0.7, M.beige, -6.5, 1.93, -17.8));
  for (const x of driveX) {
    leads.add(box(2, 0.7, 0.4, M.beige, x, 8.3, 1));
    ["yellow", "black", "black", "red"].forEach((c, k) => {
      const dx = (k - 1.5) * 0.32;
      leads.add(tube([[10.6 + dx + (x > 10 ? 3 : 0), 8, 0.85], [x + dx, 8.3, 0.88]], 0.09, M.wire[c], 8));
    });
  }
  ["orange", "red", "black", "black", "yellow", "red"].forEach((c, k) => {
    leads.add(tube([[9.66, 4 + k * 0.4, -14], [6, 5.5, -18 + k * 0.2], [-7.5 + k * 0.4, 2.25, -17.8]], 0.095, M.wire[c], 24));
  });
  inside.add(tag(leads, { part: "leads" }));

  // ===== front bezel (stays on when the cover comes off) =====
  const bezel = new THREE.Group();
  bezel.position.set(0, 0, fz - 0.8);
  unit.add(bezel);
  // Opening through the bezel, so each complete drive can slide out on its rails.
  bezel.add(box(W, 3.4, 1.6, M.bezel, 0, 1.7, 0, 0.18),
    box(W, 1.6, 1.6, M.bezel, 0, 13.2, 0, 0.18),
    box(20.3, 9, 1.6, M.bezel, -14.85, 7.9, 0),
    box(0.4, 9, 1.6, M.bezel, 24.8, 7.9, 0));
  for (let i = 0; i < 20; i++) bezel.add(box(0.35, 5.8, 0.08, M.beigeDark, -22 + i * 0.77, 8, 0.81, 0));
  // badge bottom left
  const badge = decal(textTexture("Personal Computer", { w: 512, h: 64, bg: "#ccc5b0", fg: "#2c2a26", font: "500 34px 'IBM Plex Sans', Arial" }), 9, 1.15, false);
  badge.position.set(-17, 2.0, 0.81); bezel.add(badge);
  // seam lines between bezel and cover
  bezel.add(box(W - 0.4, 0.06, 0.06, M.slot, 0, H - 0.02, -0.75, 0));

  // floppy drive faces with lever, slot and LED
  parts.drives = [];
  driveX.forEach((x, i) => {
    const d = new THREE.Group();
    d.position.set(0, 0, 9.85);
    d.add(box(14.2, 8.2, 0.5, M.driveFace, 0, 0, 0, 0.12));
    d.add(box(13.5, 0.55, 0.12, M.slot, 0, 1.25, 0.24, 0.05)); // disk slot
    d.add(box(13.6, 0.04, 0.04, M.black, 0, -3.6, 0.26, 0)); // lower trim line
    // lever turns on a hub in the middle
    const hub = cyl(0.7, 0.3, M.driveFace, 24); hub.rotation.x = Math.PI / 2; hub.position.set(0, 1.25, 0.35); d.add(hub);
    const lever = new THREE.Group();
    lever.add(box(4.6, 0.95, 0.5, new THREE.MeshStandardMaterial({ color: 0x5c5a55, roughness: 0.5 }), 0, 0, 0, 0.2));
    lever.position.set(0, 1.25, 0.55);
    d.add(lever);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), M.ledOff.clone());
    led.scale.z = 0.6; led.position.set(-5.8, -2.8, 0.28); d.add(led);
    // tiny maker plate
    const plate = decal(textTexture(i === 0 ? "A" : "B", { w: 64, h: 64, fg: "#9a968c", font: "700 40px Arial" }), 0.7, 0.7);
    plate.position.set(5.9, -2.8, 0.26); d.add(plate);
    mechanisms[i].add(tag(d, { action: i === 0 ? "driveA" : "driveB", part: i === 0 ? "driveA" : "driveB" }));
    parts.drives.push({ group: d, lever, led, closed: false });
  });

  // ===== cover: top + sides, slides off =====
  const cover = new THREE.Group();
  unit.add(cover);
  cover.userData.part = "cover";
  cover.add(box(W, 0.3, D - 1.6, M.beige, 0, H - 0.15, -0.8, 0.12));
  cover.add(box(0.3, H, D - 1.6, M.beige, -W / 2 + 0.15, H / 2, -0.8, 0.12));
  cover.add(box(0.3, H, D - 1.6, M.beige, W / 2 - 0.15, H / 2, -0.8, 0.12));
  // the slight recess line running round the cover
  for (const x of [-25, 25]) cover.add(box(0.05, 0.05, 39, M.beigeDark, x, H - 2.6, -0.8, 0));
  parts.cover = cover;

  // big red power switch on the right side, toward the rear
  const sw = new THREE.Group();
  sw.position.set(W / 2 + 0.1, 8.5, -15);
  sw.add(box(0.4, 4.2, 3.0, M.black, 0, 0, 0, 0.15));
  const rocker = box(1.0, 3.2, 2.0, M.red, 0.45, 0, 0, 0.3);
  const rockerPivot = new THREE.Group(); rockerPivot.add(rocker);
  sw.add(rockerPivot);
  cover.add(tag(sw, { action: "power", part: "power" }));
  parts.powerRocker = rockerPivot;

  parts.unit = unit;
  parts.driveX = driveX;
  return parts;
}

// ---------- the whole scene object ----------
export function buildPC() {
  const root = new THREE.Group();
  const parts = {}; // named moving parts for main.js

  // ===== desk =====
  const desk = box(210, 4, 120, M.desk, 0, -2, 6, 0.6);
  desk.castShadow = false;
  root.add(desk);
  // wood grain stripes (thin darker inlays running the length of the desk)
  for (let i = 0; i < 14; i++) {
    const s = box(210, 0.02, 0.25 + (i % 3) * 0.15, new THREE.MeshStandardMaterial({ color: 0x4e3320, roughness: 0.8 }), 0, 0.011, -52 + i * 8.3 + (i % 2) * 2, 0);
    s.castShadow = false;
    root.add(s);
  }

  const { unit } = buildSystemUnit(parts);
  root.add(unit);

  // ===== floppy disk on the desk (click to insert) =====
  function floppy(label, color) {
    const f = new THREE.Group();
    f.add(box(13.3, 0.18, 13.3, M.diskJacket, 0, 0, 0, 0.05));
    const hub = new THREE.Mesh(new THREE.RingGeometry(1.4, 1.9, 32), M.diskMedia); hub.rotation.x = -Math.PI / 2; hub.position.y = 0.095; f.add(hub);
    const win = box(1.2, 0.02, 3.6, M.diskMedia, 0, 0.09, -4.4, 0); f.add(win);
    const l = decal(textTexture([label, "FreeDOS 1.3"], { w: 256, h: 128, bg: color, fg: "#222", font: "600 26px 'Courier New', monospace" }), 7.5, 3.6, false);
    l.rotation.x = -Math.PI / 2; l.position.set(0, 0.095, 4.0); f.add(l);
    const notch = box(0.3, 0.2, 0.8, M.slot, 6.6, 0, 3.5, 0); f.add(notch);
    return f;
  }
  const diskA = floppy("SISTEM  A:", "#f4efe0");
  const diskB = floppy("BOS DISKET  B:", "#d6e7f5");
  diskA.position.set(42, 0.1, 18); diskA.rotation.y = -0.18;
  diskB.position.set(44, 0.28, 33); diskB.rotation.y = 0.12;
  root.add(tag(diskA, { action: "diskA", part: "disk" }), tag(diskB, { action: "diskB", part: "disk" }));
  parts.diskA = diskA; parts.diskB = diskB;
  parts.diskHome = { A: diskA.position.clone(), B: diskB.position.clone(), rA: diskA.rotation.y, rB: diskB.rotation.y };

  buildPeripherals(root, parts);
  // Straight run round the left of the unit to the rear DIN socket (in world coords).
  root.add(tube([[-26, 1.35, 18.5], [-29, 0.35, 12], [-29.5, 0.35, -18], [-20, 0.35, -28.5], [-10, 2.0, -26.2], [-8.5, 3.1, -25.6]], 0.2, M.cableBeige, 80));
  // monitor video + power cables behind (hidden while the monitor is moved aside)
  const monCables = new THREE.Group();
  root.add(monCables);
  parts.monCables = monCables;
  monCables.add(tube([[0, 22, -32], [-6, 14, -35], [-18, 6, -31], [-22, 8.4, -25.8]], 0.32, M.cable, 60));
  monCables.add(tube([[6, 22, -32], [14, 12, -35], [21, 8.5, -26.5]], 0.3, M.cable, 60));
  root.add(tube([[21, 11.5, -26.5], [22, 9, -32], [26, 0.4, -40], [40, 0.4, -55]], 0.35, M.cable, 60));

  return { root, parts };
}

export function buildPeripherals(root, parts) {
  const { unit } = parts;
  // ===== monitor (IBM 5153 style colour display) on top of the unit =====
  const mon = new THREE.Group();
  mon.position.set(0, unit.position.y + H + 0.45, -4.5);
  root.add(mon);
  parts.monitor = mon;
  const MW = 38, MH = 31;
  const mfz = 17.2;
  // front shell
  mon.add(box(MW, MH, 7, M.beige, 0, MH / 2, mfz - 3.5, 0.9));
  // tapered rear body
  const back = new THREE.Group();
  const frus = (w1, h1, w2, h2, d) => {
    const g = new THREE.BoxGeometry(1, 1, d, 1, 1, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const front = p.getZ(i) > 0;
      p.setX(i, Math.sign(p.getX(i)) * (front ? w1 : w2) / 2);
      p.setY(i, Math.sign(p.getY(i)) * (front ? h1 : h2) / 2);
    }
    g.computeVertexNormals();
    return g;
  };
  const rearShell = new THREE.Mesh(frus(35, 28, 22, 18, 26), M.beige);
  rearShell.castShadow = true; rearShell.receiveShadow = true;
  rearShell.position.set(0, 15.2, mfz - 7 - 13);
  back.add(rearShell);
  // vent slots on the top of the rear shell
  for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) {
    const v = box(1.6, 0.1, 0.35, M.slot, -7.2 + i * 1.8, 0, 0, 0);
    const z = mfz - 11 - r * 4;
    const t = (mfz - 7 - z) / 26; // 0 at front of the frustum, 1 at the back
    v.position.set(-7.2 + i * 1.8, 15.2 + (28 - (28 - 18) * t) / 2 + 0.02, z);
    v.rotation.x = Math.atan2((28 - 18) / 2, 26);
    back.add(v);
  }
  mon.add(back);
  // screen surround: dark recessed frame and the tube
  mon.add(box(31.5, 24.5, 0.6, new THREE.MeshStandardMaterial({ color: 0x2d2c29, roughness: 0.8 }), -1.4, MH / 2 + 1.4, mfz + 0.05, 0.6));
  const crtMat = makeCrtMaterial();
  const crt = new THREE.Mesh(makeCrtGeometry(28.6, 21.6, 0.9), crtMat);
  crt.position.set(-1.4, MH / 2 + 1.4, mfz + 0.42);
  mon.add(tag(crt, { part: "crt", screen: true }));
  parts.crt = crt;
  parts.crtMat = crtMat;
  // controls column on the right: power knob, LED, brightness/contrast
  const pwr = cyl(0.75, 0.9, M.beigeDark, 24); pwr.rotation.x = Math.PI / 2; pwr.position.set(16.2, 4.0, mfz + 0.4);
  mon.add(tag(pwr, { part: "monitorPower", action: "monitorPower" }));
  parts.monitorPower = pwr;
  const mled = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 12), M.greenLedOff.clone());
  mled.position.set(16.2, 6.2, mfz + 0.05); mon.add(mled);
  parts.monitorLed = mled;
  [[15.4, 26], [15.4, 23.4]].forEach(([x, y]) => {
    const k = cyl(0.55, 0.6, M.beigeDark, 20); k.rotation.x = Math.PI / 2; k.position.set(x + 0.8, y, mfz + 0.3); mon.add(k);
    // knurl ribs
    for (let j = 0; j < 12; j++) {
      const rib = box(0.08, 0.08, 0.62, M.beige, 0, 0, 0, 0);
      const a = (j / 12) * Math.PI * 2;
      rib.position.set(x + 0.8 + Math.cos(a) * 0.56, y + Math.sin(a) * 0.56, mfz + 0.3);
      mon.add(rib);
    }
  });
  const mBadge = decal(textTexture("Color Display", { w: 256, h: 48, fg: "#4c4940", font: "500 26px 'IBM Plex Sans', Arial" }), 5, 0.95);
  mBadge.position.set(-14, 2.0, mfz + 0.01); mon.add(mBadge);
  // Lower plinth joins the rear feet to the tapered enclosure.
  mon.add(box(31, 0.6, 27, M.beigeDark, 0, 0.35, 0.3, 0.12));
  mon.add(box(21, 5.4, 20, M.beige, 0, 3.35, -2, 0.3));
  // monitor feet resting on the unit cover
  for (const x of [-14, 14]) for (const z of [mfz - 3, mfz - 30]) { const f = cyl(0.9, 0.5, M.rubber, 16); f.position.set(x, -0.2, z); mon.add(f); }

  // ===== keyboard (83 keys) =====
  const kb = new THREE.Group();
  kb.position.set(-2, 0.35, 33);
  root.add(kb);
  parts.keyboard = kb;
  const KW = 49.5, KD = 21, KHf = 2.6, KHb = 5.0;
  const prof = new THREE.Shape();
  prof.moveTo(-KD / 2, 0); prof.lineTo(KD / 2, 0); prof.lineTo(KD / 2, KHf); prof.lineTo(KD / 2 - 1.2, KHf + 0.15);
  prof.lineTo(-KD / 2 + 1.0, KHb); prof.lineTo(-KD / 2, KHb - 0.4); prof.lineTo(-KD / 2, 0);
  const kbGeo = new THREE.ExtrudeGeometry(prof, { depth: KW, bevelEnabled: true, bevelSize: 0.35, bevelThickness: 0.35, bevelSegments: 3 });
  kbGeo.translate(0, 0, -KW / 2);
  kbGeo.rotateY(-Math.PI / 2);
  const kbBody = new THREE.Mesh(kbGeo, M.beige);
  kbBody.castShadow = true; kbBody.receiveShadow = true;
  kb.add(kbBody);
  // tilt of the top deck
  const tilt = Math.atan2(KHb - KHf, KD);
  const deck = new THREE.Group();
  deck.position.set(0, (KHf + KHb) / 2, 0.4);
  deck.rotation.x = tilt;
  kb.add(deck);
  // key well (dark recess the caps stand in)
  const { keys, widthU, rows } = layoutKeys();
  const u = 1.9;
  const wellW = widthU * u + 0.9, wellD = rows * u + 0.9;
  deck.add(box(wellW, 0.3, wellD, new THREE.MeshStandardMaterial({ color: 0x3b3934, roughness: 0.8 }), 0, 0.02, 1.0, 0.2));
  // key caps
  parts.keys = new Map();
  const atlas = makeKeyAtlas(keys);
  keys.forEach((k, i) => {
    const w = k.w * u - 0.28, d = k.h * u - 0.28;
    const g = new THREE.Group();
    const capH = 1.05;
    const cap = box(w, capH, d, k.dark ? M.keyDark : M.keyLight, 0, capH / 2, 0, 0.22);
    // dished top: a slightly smaller, lighter top face
    const topFace = box(w - 0.3, 0.06, d - 0.3, k.dark ? M.keyDark : M.keyLight, 0, capH + 0.01, 0, 0.12);
    g.add(cap, topFace);
    if (k.label) {
      const side = Math.min(w - 0.25, d - 0.25, 1.55);
      const geo = new THREE.PlaneGeometry(side, side);
      const cell = atlas.cells[i];
      const uv = geo.attributes.uv;
      for (let j = 0; j < uv.count; j++) uv.setXY(j, cell.u0 + uv.getX(j) * cell.du, cell.v0 + uv.getY(j) * cell.dv);
      const lab = new THREE.Mesh(geo, atlas.material);
      lab.rotation.x = -Math.PI / 2;
      lab.position.set(0, capH + 0.05, 0);
      g.add(lab);
    }
    const cx = (k.x + k.w / 2) * u - (widthU * u) / 2;
    const cz = (k.row + k.h / 2) * u - (rows * u) / 2 + 1.0;
    g.position.set(cx, 0.15, cz);
    deck.add(tag(g, { key: k.id }));
    parts.keys.set(k.id, { group: g, def: k, baseY: 0.15, press: 0 });
  });
  // badge strip above the keys
  const kbBadge = decal(textTexture("Personal Computer", { w: 512, h: 64, fg: "#3a3832", font: "500 30px 'IBM Plex Sans', Arial" }), 7.5, 0.95);
  kbBadge.rotation.x = -Math.PI / 2; kbBadge.position.set(-15, 0.2, -wellD / 2 - 0.6); deck.add(kbBadge);
  // the coiled cable leaves at the back
  const cableStart = new THREE.Vector3(-14, 2.2, -KD / 2 - 0.2);
  // coiled section
  const coil = [];
  for (let i = 0; i <= 140; i++) {
    const t = i / 140;
    const a = t * Math.PI * 2 * 14;
    coil.push([-14 - t * 10 + Math.cos(a) * 0.45, 1.0 + Math.sin(a) * 0.45, -KD / 2 - 1 - t * 4]);
  }
  kb.add(tube([[cableStart.x, cableStart.y, cableStart.z], [-14, 1.0, -KD / 2 - 0.8], ...coil.slice(1)], 0.13, M.cableBeige, 900));
  // keyboard feet
  for (const x of [-22, 22]) { const f = box(3, 0.6, 1.2, M.rubber, x, 0.3, -KD / 2 + 1.5, 0.2); kb.add(f); }
  return { root, parts };
}

// One atlas for every key legend.
function makeKeyAtlas(keys) {
  const N = Math.ceil(Math.sqrt(keys.length));
  const cell = 128;
  const c = document.createElement("canvas");
  c.width = c.height = N * cell;
  const g = c.getContext("2d");
  const cells = [];
  keys.forEach((k, i) => {
    const cx = (i % N) * cell, cy = Math.floor(i / N) * cell;
    g.fillStyle = k.dark ? "#1d1c19" : "#2a2925";
    const parts = k.label.split(" ");
    const long = k.label.length > 3;
    g.textAlign = "center"; g.textBaseline = "middle";
    if (parts.length > 1 && long) {
      g.font = "600 30px Arial";
      parts.slice(0, 2).forEach((p, j) => g.fillText(p, cx + cell / 2, cy + cell / 2 + (j - 0.5) * 38));
    } else {
      g.font = long ? "600 34px Arial" : "600 62px Arial";
      g.fillText(k.label, cx + cell / 2, cy + cell / 2);
    }
    const S = N * cell;
    cells.push({ u0: cx / S, du: cell / S, v0: 1 - (cy + cell) / S, dv: cell / S });
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const material = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
  return { cells, material };
}
