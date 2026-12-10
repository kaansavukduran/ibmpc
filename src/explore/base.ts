// Shared types and helpers for the "parts up close" models.
import { THREE, M, box, cyl, group, mat } from "../scene/kit";
import type { L } from "../data/schema";

export const l = (tr: string, en: string): L => ({ tr, en });
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export interface Comp {
  id: string;
  label: L;
  text: L;
  obj: THREE.Object3D;
  /** Where the numbered marker sits, in the model's frame. */
  anchor: THREE.Vector3;
  /** Where the component moves to in the exploded view (added to its position). */
  explode: THREE.Vector3;
}

export interface Flow {
  label: L;
  color: number;
  /** Path through the model, in the model's frame. */
  path: THREE.Vector3[];
}

export interface Built {
  root: THREE.Group;
  comps: Comp[];
  flows: Flow[];
  /** Objects that turn while the part works (fans). */
  spinners: THREE.Object3D[];
  /** Objects that glow while the part works (chips under load). */
  glows: THREE.Mesh[];
  camera: THREE.Vector3;
  target: THREE.Vector3;
  /** Extra motion each frame (HDD arm, paste spreading). k: 0 stopped → 1 working, eased. */
  tick?: (t: number, k: number) => void;
}

export interface PartModel {
  id: string;
  title: L;
  intro: L;
  /** Where the part sits in a PC. */
  where: L;
  build(): Built;
}

/** Give each mesh of a component its own material, so one component can light up alone. */
function own(o: THREE.Object3D) {
  o.traverse((m) => {
    if (m instanceof THREE.Mesh) m.material = (m.material as THREE.Material).clone();
  });
  return o;
}

export function comp(id: string, label: L, text: L, obj: THREE.Object3D, anchor: THREE.Vector3, explode: THREE.Vector3): Comp {
  obj.name = id;
  obj.userData.part = id;
  return { id, label, text, obj: own(obj), anchor, explode };
}

export const glowChip = () => mat(0x1b1b1d, 0.45, 0, { emissive: 0xff5a1f, emissiveIntensity: 0 });
const fanBlade = mat(0x111214, 0.6);

export function fan(r: number, t: number) {
  const rotor = group(cyl(r * 0.3, t * 1.05, M.black, 24));
  for (let i = 0; i < 9; i++) {
    const b = box(r * 0.62, t * 0.3, r * 0.24, fanBlade, r * 0.56, 0, 0, 0.01);
    b.rotation.x = 0.35;
    const pivot = new THREE.Group();
    pivot.rotation.y = (i / 9) * Math.PI * 2;
    pivot.add(b);
    rotor.add(pivot);
  }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(r, t * 0.18, 8, 40), mat(0x202226, 0.6));
  ring.rotation.x = Math.PI / 2;
  return { fan: group(ring, rotor), rotor };
}

export function finStackFlat(w: number, h: number, d: number, n: number) {
  const g = new THREE.Group();
  const pitch = w / n;
  for (let i = 0; i < n; i++) g.add(box(pitch * 0.35, h, d, M.alu, -w / 2 + pitch * (i + 0.5), h / 2 + 0.6, 0, 0.01));
  return g;
}
