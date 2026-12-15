// Small procedural-modelling kit shared by every museum device. Units: cm, y up, desk top at y = 0.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export { THREE };

const matCache = new Map();
/** Standard material, cached by its options. */
export function mat(color, roughness = 0.6, metalness = 0, extra = {}) {
  const k = JSON.stringify([color, roughness, metalness, extra]);
  if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra }));
  return matCache.get(k);
}

export const M = {
  black: mat(0x141414, 0.5),
  slot: mat(0x050505, 0.9),
  steel: mat(0xa9adb0, 0.38, 0.75),
  zinc: mat(0x8f9396, 0.45, 0.6),
  pcb: mat(0x1f5a3a, 0.55),
  pcbBlue: mat(0x1d3f6a, 0.55),
  chip: mat(0x1b1b1d, 0.45),
  gold: mat(0xc9a54a, 0.3, 0.9),
  copper: mat(0xb87333, 0.35, 0.8),
  rubber: mat(0x1c1c1c, 0.95),
  glassDark: mat(0x0b0d0c, 0.15, 0, { envMapIntensity: 1.2 }),
  desk: mat(0x5b3d27, 0.7),
  red: mat(0xc62a1f, 0.45),
  white: mat(0xeeeeea, 0.5),
};

export function box(w, h, d, m, x = 0, y = 0, z = 0, r = 0.08) {
  const rr = Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001);
  const g = rr > 0.01 ? new RoundedBoxGeometry(w, h, d, 2, rr) : new THREE.BoxGeometry(w, h, d);
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
}

export function cyl(r, h, m, seg = 24, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m);
  o.position.set(x, y, z);
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
}

export function group(...kids) {
  const g = new THREE.Group();
  kids.forEach((k) => k && g.add(k));
  return g;
}

export function at(o, x, y, z, rx = 0, ry = 0, rz = 0) {
  o.position.set(x, y, z);
  o.rotation.set(rx, ry, rz);
  return o;
}

export function textTexture(lines, { w = 256, h = 64, bg = null, fg = "#222", font = "600 30px Arial, sans-serif", align = "center" } = {}) {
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

/** A flat label lying on the surface it is placed on (faces +z unless rotated). */
export function label(text, w, h, opt = {}) {
  const px = 64;
  const tex = textTexture(text, { w: Math.round(w * px / h * 1) || 256, h: px, ...opt, font: opt.font || `600 ${Math.round(px * 0.62)}px Arial, sans-serif` });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.6 }));
  return o;
}

/** Painted texture from a draw callback (canvas 2D). */
export function paint(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function plane(w, h, m) {
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  o.receiveShadow = true;
  return o;
}

export function tube(points, r, m, seg = 64) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, "catmullrom", 0.3);
  const o = new THREE.Mesh(new THREE.TubeGeometry(curve, seg, r, 10, false), m);
  o.castShadow = true;
  return o;
}

/**
 * Where a cable leaves an object: a point on one face of its bounding box, in root space (the device root sits at the
 * origin). side: "back" (-z) | "front" (+z) | "left" (-x) | "right" (+x); fx: 0..1 along the face, fy: 0..1 up the face.
 */
/**
 * Phases for setting something aside (Kaan, 2026-12-11: "when the cover came off it went into the screen"): first lift
 * it (up 0..1), then carry it while it is clear (move 0..1), only then set it down (down 0..1). Moving and lowering at
 * once takes a corner through whatever it passes over; tools/museum-3d-audit.mjs checks every opening step by step.
 */
export function liftMoveDrop(t) {
  const c = (x) => Math.max(0, Math.min(1, x));
  return [c(t / 0.2), c((t - 0.2) / 0.55), c((t - 0.75) / 0.25)];
}

export function port(obj, side = "back", fx = 0.5, fy = 0.3) {
  obj.updateWorldMatrix(true, true);
  const b = new THREE.Box3().setFromObject(obj), L = (a, c, t) => a + (c - a) * t, y = L(b.min.y, b.max.y, fy);
  if (side === "front") return { p: [L(b.min.x, b.max.x, fx), y, b.max.z], out: [0, 1] };
  if (side === "left") return { p: [b.min.x, y, L(b.min.z, b.max.z, fx)], out: [-1, 0] };
  if (side === "right") return { p: [b.max.x, y, L(b.min.z, b.max.z, fx)], out: [1, 0] };
  return { p: [L(b.min.x, b.max.x, fx), y, b.min.z], out: [0, -1] };
}

/**
 * A cable between two ports (Kaan, 2026-12-11: "the keyboard is not connected; make it real"). It leaves each port
 * straight for `lead` cm, drops to the desk and lies on it, through the desk waypoints `via` ([[x, z], ...]); a plug
 * sits at each end. a and b are ends: { obj, side, fx, fy, lead }. The player calls update() every frame: when an end
 * moves (a monitor set down beside the case, a keyboard taken out) the cable is laid again.
 */
export function cable(a, b, { r = 0.25, color = 0x1b1b1b, via = [], drop = 2.5 } = {}) {
  const m = mat(color, 0.55);
  const g = new THREE.Group();
  g.userData.cable = true;
  const plugs = [box(1.3, 1, 1.8, m), box(1.3, 1, 1.8, m)];
  g.add(...plugs);
  let tubeMesh = null, key = "";
  function lay() {
    const A = port(a.obj, a.side, a.fx, a.fy), B = port(b.obj, b.side, b.fx, b.fy);
    const la = a.lead ?? 1.2, lb = b.lead ?? 1.2;
    const off = (P, k, y) => new THREE.Vector3(P.p[0] + P.out[0] * k, y ?? P.p[1], P.p[2] + P.out[1] * k);
    const raw = [off(A, 0.9), off(A, la + 0.9), off(A, la + 0.9 + drop, r), ...via.map(([x, z]) => new THREE.Vector3(x, r, z)), off(B, lb + 0.9 + drop, r), off(B, lb + 0.9), off(B, 0.9)];
    // lay the curve on the desk: sample it, keep every point at or above the cable's radius, and run the tube through that
    const pts = new THREE.CatmullRomCurve3(raw, false, "centripetal").getPoints(raw.length * 14).map((v) => { v.y = Math.max(v.y, r); return v; });
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "centripetal"), pts.length, r, 8, false);
    if (tubeMesh) { tubeMesh.geometry.dispose(); tubeMesh.geometry = geo; }
    else { tubeMesh = new THREE.Mesh(geo, m); tubeMesh.castShadow = true; g.add(tubeMesh); }
    [A, B].forEach((P, i) => { plugs[i].position.copy(off(P, 0.9)); plugs[i].rotation.y = Math.atan2(P.out[0], P.out[1]); });
  }
  g.update = () => {
    const k = [a.obj, b.obj].map((o) => (o.updateWorldMatrix(true, false), o.matrixWorld.elements.map((v) => v.toFixed(2)).join())).join("|");
    if (k !== key) { key = k; lay(); }
  };
  g.update();
  return g;
}

/** DIP chip lying on a board (pins along x). */
export function dip(pins, labelText = null, m = M.chip) {
  const len = (pins / 2) * 0.254 + 0.15;
  const wid = pins >= 24 ? 1.52 : 0.76;
  const g = new THREE.Group();
  g.add(box(len, 0.35, wid, m, 0, 0.3, 0, 0.04));
  const pinMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.3, 0.12), M.steel, pins);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < pins / 2; i++) {
    const x = -len / 2 + 0.2 + i * 0.254;
    m4.makeTranslation(x, 0.17, wid / 2 + 0.03); pinMesh.setMatrixAt(i * 2, m4);
    m4.makeTranslation(x, 0.17, -wid / 2 - 0.03); pinMesh.setMatrixAt(i * 2 + 1, m4);
  }
  g.add(pinMesh);
  if (labelText) {
    const d = new THREE.Mesh(new THREE.PlaneGeometry(len * 0.85, wid * 0.55),
      new THREE.MeshStandardMaterial({ map: textTexture(labelText, { w: 256, h: 64, fg: "#cfcfcf", font: "600 26px monospace" }), transparent: true }));
    d.rotation.x = -Math.PI / 2; d.position.y = 0.481; g.add(d);
  }
  return g;
}

/** Square chip (QFP/BGA style) for modern boards. */
export function squareChip(s, labelText = null, m = M.chip, h = 0.25) {
  const g = group(box(s, h, s, m, 0, h / 2, 0, 0.05));
  if (labelText) {
    const d = new THREE.Mesh(new THREE.PlaneGeometry(s * 0.8, s * 0.3),
      new THREE.MeshStandardMaterial({ map: textTexture(labelText, { w: 256, h: 96, fg: "#cfcfcf", font: "600 34px Arial" }), transparent: true }));
    d.rotation.x = -Math.PI / 2; d.position.y = h + 0.002; g.add(d);
  }
  return g;
}

/** Circuit board with an array of chips scattered in rows (decorative). */
export function board(w, d, { m = M.pcb, chips = 0, seed = 1 } = {}) {
  const g = group(box(w, 0.16, d, m, 0, 0.08, 0, 0.02));
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < chips; i++) {
    const c = dip([14, 16, 16, 20][Math.floor(rnd() * 4)]);
    c.position.set((rnd() - 0.5) * (w - 4), 0.16, (rnd() - 0.5) * (d - 3));
    g.add(c);
  }
  return g;
}

/** Keyboard keys in rows. rows: array of arrays of [label, widthUnits]; returns a group, keys tagged {key: label}. */
export function keyRows(rows, { unit = 1.9, gap = 0.2, h = 0.9, m = mat(0x2a2a2a, 0.6), fg = "#ddd", font = 22, tilt = 0, bg = "#2a2a2a", depth } = {}) {
  const g = new THREE.Group();
  const keyD = depth || unit - gap;
  rows.forEach((row, r) => {
    let x = 0;
    const total = row.reduce((a, k) => a + (k[1] || 1), 0) * unit;
    row.forEach(([lab, wu = 1, kbg, kfg]) => {
      const w = wu * unit - gap;
      const key = box(w, h, keyD, kbg ? mat(kbg, 0.6) : m, x + w / 2 - total / 2, h / 2, r * unit, 0.12);
      if (lab) {
        const t = textTexture(lab, { w: Math.round(128 * Math.max(1, wu)), h: 128, bg: kbg || bg, fg: kfg || fg, font: `600 ${font * 2}px Arial, sans-serif` });
        const top = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.92, keyD * 0.92), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }));
        top.rotation.x = -Math.PI / 2; top.position.y = h / 2 + 0.01; top.userData.key = lab; key.add(top);
      }
      key.userData.key = lab;
      g.add(key);
      x += wu * unit;
    });
  });
  g.rotation.x = tilt;
  return g;
}

/** Desk with grain; returns mesh. */
export function desk(w = 210, d = 120, color = 0x5b3d27) {
  const g = group(box(w, 4, d, mat(color, 0.7), 0, -2, 6, 0.6));
  g.children[0].castShadow = false;
  for (let i = 0; i < 14; i++) {
    g.add(box(w, 0.02, 0.25 + (i % 3) * 0.15, mat(0x4e3320, 0.8), 0, 0.011, -52 + i * 8.3 + (i % 2) * 2, 0));
  }
  return g;
}

/**
 * Screen surface showing a canvas. Returns { mesh, setOn(on), texture }.
 * kind: "crt" (slightly curved, glowing) or "lcd" (flat).
 */
export function screenSurface(w, h, canvas, { kind = "crt", tint = 0xffffff, offColor = 0x1a1d1c } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  let geo;
  if (kind === "crt") {
    geo = new THREE.PlaneGeometry(w, h, 16, 12);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) / (w / 2), y = p.getY(i) / (h / 2);
      p.setZ(i, (1 - x * x * 0.5 - y * y * 0.5) * Math.min(w, h) * 0.04);
    }
    geo.computeVertexNormals();
  } else geo = new THREE.PlaneGeometry(w, h);
  const onMat = new THREE.MeshBasicMaterial({ map: tex, color: tint, toneMapped: false });
  const offMat = new THREE.MeshStandardMaterial({ color: offColor, roughness: 0.12, metalness: 0.1, envMapIntensity: 1.1 });
  const mesh = new THREE.Mesh(geo, offMat);
  mesh.userData.screen = true;
  return {
    mesh, texture: tex,
    setOn(on) { mesh.material = on ? onMat : offMat; },
  };
}

/** Tag every mesh in obj with userData fields (used for picking). */
export function tag(obj, data) {
  obj.traverse((o) => { o.userData = { ...o.userData, ...data }; });
  return obj;
}
