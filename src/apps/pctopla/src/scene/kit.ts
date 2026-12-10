// Procedural modelling kit (TypeScript port of ibmpc src/museum/kit3d.js). Units: cm, y up, desk top at y = 0.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export { THREE };

const matCache = new Map<string, THREE.MeshStandardMaterial>();
/** Standard material, cached by its options. */
export function mat(color: number, roughness = 0.6, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) {
  const k = JSON.stringify([color, roughness, metalness, extra]);
  let m = matCache.get(k);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
    matCache.set(k, m);
  }
  return m;
}

export const M = {
  black: mat(0x141414, 0.5),
  slot: mat(0x0a0a0a, 0.8),
  slotLight: mat(0x3a3d42, 0.7),
  steel: mat(0xa9adb0, 0.38, 0.75),
  alu: mat(0x6d7278, 0.35, 0.8),
  pcb: mat(0x1d2125, 0.6),
  pcbGreen: mat(0x1f5a3a, 0.55),
  chip: mat(0x1b1b1d, 0.45),
  gold: mat(0xc9a54a, 0.3, 0.9),
  copper: mat(0xb87333, 0.35, 0.8),
  white: mat(0xe8e8e4, 0.55),
  connector: mat(0xf2f0e8, 0.6),
  rubber: mat(0x1c1c1c, 0.95),
  mat: mat(0x3a4a5a, 0.95),
  desk: mat(0x6b4a32, 0.7),
};

/** Rounded box centred at (x, y, z). */
export function box(w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0, r = 0.08) {
  const rr = Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001);
  const g = rr > 0.01 ? new RoundedBoxGeometry(w, h, d, 2, rr) : new THREE.BoxGeometry(w, h, d);
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
}

export function cyl(r: number, h: number, m: THREE.Material, seg = 24, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m);
  o.position.set(x, y, z);
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
}

export function group(...kids: (THREE.Object3D | null | undefined | false)[]) {
  const g = new THREE.Group();
  for (const k of kids) if (k) g.add(k);
  return g;
}

export function at<T extends THREE.Object3D>(o: T, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): T {
  o.position.set(x, y, z);
  o.rotation.set(rx, ry, rz);
  return o;
}

/** Mark an object as a named, pickable part (used by tours, hints and the snap system). */
export function tag<T extends THREE.Object3D>(o: T, part: string, extra: Record<string, unknown> = {}): T {
  o.name = part;
  o.userData = { ...o.userData, part, ...extra };
  return o;
}

/** Fin stack heatsink: n fins along x. */
export function finStack(w: number, h: number, d: number, n: number, m: THREE.Material = M.alu) {
  const g = new THREE.Group();
  g.add(box(w, h * 0.25, d, m, 0, h * 0.125, 0, 0.05));
  const pitch = w / n;
  for (let i = 0; i < n; i++) g.add(box(pitch * 0.45, h, d, m, -w / 2 + pitch * (i + 0.5), h / 2, 0, 0.02));
  return g;
}

export function textTexture(text: string, { w = 256, h = 64, bg = null as string | null, fg = "#ddd", font = "600 34px system-ui, sans-serif" } = {}) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  if (bg) {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
  }
  g.fillStyle = fg;
  g.font = font;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, w / 2, h / 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Silk-screen label lying flat on a board (faces +y). */
export function silk(text: string, w: number, h: number) {
  const o = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({ map: textTexture(text, { w: Math.max(64, Math.round((w / h) * 64)), h: 64, fg: "#c9ccd1" }), transparent: true, roughness: 0.7 }),
  );
  o.rotation.x = -Math.PI / 2;
  return o;
}
