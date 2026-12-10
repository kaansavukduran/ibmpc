// Reusable 3D pieces for 1970s-80s machines: CRT monitors, keyboard computers, tape and disk drives.
import { THREE, M, mat, box, cyl, group, label, keyRows, screenSurface, tag, board, dip } from "../kit3d.js";

/** CRT monitor/TV. Returns { obj, screen, power } with the screen facing +z. */
export function crtMonitor(scr, { w = 38, h = 32, d = 34, color = 0xd8d1bd, bezel = 0x2a2a2a, sw = 28, sh = 21, sy = null, label: lab = null, knobs = true, slope = true } = {}) {
  const shell = mat(color, 0.6);
  const obj = group();
  obj.add(box(w, h, d * 0.55, shell, 0, h / 2, d * 0.2, 1.4));
  if (slope) {
    const back = box(w * 0.7, h * 0.75, d * 0.5, shell, 0, h * 0.45, -d * 0.25, 2);
    obj.add(back);
  }
  const syy = sy ?? h * 0.56;
  obj.add(box(sw + 3, sh + 3, 1, mat(bezel, 0.7), 0, syy, d * 0.475 + 0.3, 1));
  const screen = screenSurface(sw, sh, scr, { kind: "crt" });
  screen.mesh.position.set(0, syy, d * 0.475 + 0.85);
  obj.add(screen.mesh);
  let power = null;
  if (knobs) {
    power = cyl(0.8, 1, mat(0x2a2a2a, 0.5), 20, w / 2 - 3, 2.5, d * 0.475 + 0.5);
    power.rotation.x = Math.PI / 2;
    obj.add(power);
  }
  if (lab) {
    const l = label(lab, 8, 1.2, { fg: "#555", font: "700 34px Arial" });
    l.position.set(-w / 2 + 6, 2.4, d * 0.475 + 0.02);
    obj.add(l);
  }
  return { obj, screen, power };
}

/** A keyboard computer case ("wedge"): back height hb, front height hf. Keys from rows. */
// hollow: the case is a shell (sloped top plate, walls; floor if asked; open: [z0, z1] leaves a hole in the top plate
// for a separate cover). A solid wedge is fine only when nothing sits inside it (exploded-3d rule 1).
export function wedgeCase({ w, d, hb, hf, color, rows, keyOpts = {}, keyZ = 0, keyX = 0, keyScale = 1, hollow = false, floor = false, open = null }) {
  const g = group();
  const m = mat(color, 0.6);
  const yTop = (z) => hf + (hb - hf) * (0.5 - z / d);
  let shell;
  if (!hollow) {
    const geo = new THREE.BoxGeometry(w, hb, d, 1, 1, 1);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 0 && p.getZ(i) > 0) p.setY(i, p.getY(i) - (hb - hf));
    geo.computeVertexNormals();
    shell = new THREE.Mesh(geo, m);
    shell.position.y = hb / 2;
    shell.castShadow = shell.receiveShadow = true;
  } else {
    const t = 0.4, under = (z) => yTop(z) - t, y0 = floor ? t : 0;
    // a box over x0..x1, z0..z1 whose bottom follows lo(z) and top follows hi(z)
    const slab = (x0, x1, z0, z1, lo, hi) => {
      const geo = new THREE.BoxGeometry(x1 - x0, 1, z1 - z0);
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const z = (z0 + z1) / 2 + p.getZ(i);
        p.setY(i, p.getY(i) > 0 ? hi(z) : lo(z)); p.setX(i, p.getX(i) + (x0 + x1) / 2); p.setZ(i, z);
      }
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, m);
      mesh.castShadow = mesh.receiveShadow = true;
      return mesh;
    };
    shell = group();
    for (const [a, b] of open ? [[-d / 2, open[0]], [open[1], d / 2]] : [[-d / 2, d / 2]]) if (b - a > 0.01) shell.add(slab(-w / 2, w / 2, a, b, under, yTop));
    if (floor) shell.add(slab(-w / 2, w / 2, -d / 2, d / 2, () => 0, () => t));
    shell.add(slab(-w / 2, -w / 2 + t, -d / 2 + t, d / 2 - t, () => y0, under), slab(w / 2 - t, w / 2, -d / 2 + t, d / 2 - t, () => y0, under));
    shell.add(slab(-w / 2, w / 2, -d / 2, -d / 2 + t, () => y0, under), slab(-w / 2, w / 2, d / 2 - t, d / 2, () => y0, under));
  }
  g.add(shell);
  const slope = Math.atan2(hb - hf, d);
  let keys = null;
  if (rows) {
    keys = keyRows(rows, keyOpts);
    keys.scale.setScalar(keyScale);
    keys.rotation.x = slope;
    const yAt = (z) => hf + (hb - hf) * (0.5 - z / d);
    keys.position.set(keyX, yAt(keyZ) - 0.2, keyZ - ((rows.length - 1) * (keyOpts.unit || 1.9) * keyScale) / 2);
    g.add(keys);
  }
  return { obj: g, shell, keys, slope };
}

export function datasette(color = 0x2b2b2b) {
  const g = group(box(15, 5, 20, mat(color, 0.6), 0, 2.5, 0, 0.5));
  g.add(box(10, 0.4, 6.5, mat(0x111418, 0.2), 0, 5.05, -3.5, 0.2));
  for (let i = 0; i < 6; i++) g.add(box(2, 1, 1.8, mat(0x8c8c8c, 0.5), -5.5 + i * 2.2, 5.2, 7.6, 0.2));
  return g;
}

/** 5.25" floppy drive box with a slot and lever. */
export function floppy525(color = 0xd8d1bd, { w = 20, h = 8, d = 28 } = {}) {
  const g = group(box(w, h, d, mat(color, 0.6), 0, h / 2, 0, 0.6));
  g.add(box(w * 0.75, 0.6, 0.3, M.slot, 0, h * 0.55, d / 2 + 0.05, 0.1));
  g.add(box(2.4, 1.2, 0.6, mat(0x222222, 0.5), w * 0.2, h * 0.3, d / 2 + 0.2, 0.2));
  const led = cyl(0.3, 0.2, mat(0x330000, 0.3), 12, -w * 0.38, h * 0.3, d / 2 + 0.05);
  led.rotation.x = Math.PI / 2;
  g.add(led);
  return { obj: g, led };
}

export function ledOn(m, on, color = 0xff2a1a) {
  m.material = on ? mat(color, 0.3, 0, { emissive: color, emissiveIntensity: 1.6 }) : mat(0x330000, 0.3);
}

/** A main board with named parts placed on it. spec: [{ name, obj, x, z, ry }] */
export function mainboard(w, d, spec, parts, pcbMat = M.pcb) {
  const b = board(w, d, { m: pcbMat });
  for (const s of spec) {
    // a bare mesh keeps its own height offset (box(..., y = h/2) stands on the board instead of sinking into it)
    s.obj.position.set(s.x, 0.16 + (s.obj.isMesh ? s.obj.position.y : 0), s.z);
    if (s.ry) s.obj.rotation.y = s.ry;
    tag(s.obj, { part: s.name });
    parts[s.name] = s.obj;
    b.add(s.obj);
  }
  return b;
}

/** A row of identical DIP chips (memory banks). */
export function chipRow(n, pins, text, gap = 1.3, vertical = true) {
  const g = group();
  for (let i = 0; i < n; i++) {
    const c = dip(pins, text);
    c.position.x = (i - (n - 1) / 2) * gap;
    if (vertical) c.rotation.y = Math.PI / 2;
    g.add(c);
  }
  return g;
}

/** Hinged lid: wraps obj in a pivot at its back edge (z = -d/2). Returns { pivot, set(p) }. */
export function hinge(obj, d, y, maxAngle = 1.5, axis = "x") {
  const pivot = group(obj);
  obj.position.z += d / 2;
  pivot.position.set(0, y, -d / 2);
  return { pivot, set: (p) => { pivot.rotation[axis] = -p * maxAngle; } };
}

export { box, cyl, group, mat, M, label, tag, dip, THREE };
