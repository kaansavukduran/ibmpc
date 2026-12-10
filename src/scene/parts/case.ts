// The case for the guided build, lying on its right side with the open side up (as on a real workbench).
// Case frame: x = rear (I/O) → front, z = top of the tower → bottom, y up out of the open side; cm.
// The board frame uses the same x and z, so the board drops in without turning.
// Sizes are a generic teaching case (ASSUMED): room for the class's largest board, a PSU zone below it.
import { THREE, M, box, cyl, group, mat, tag } from "../kit";
import { FORM_FACTORS } from "../../data/formfactors";
import { CASES, type CaseKind } from "../../data/classes";
import type { BoardLayout } from "./board-layout";
import type { Install } from "../../assembly/guide";
import { from, tween } from "../anim";

const shell = mat(0x2b2f35, 0.55, 0.4);
const inner = mat(0x1d2024, 0.7, 0.3);
const glass = mat(0x8fb4d9, 0.1, 0.1, { transparent: true, opacity: 0.18, depthWrite: false });
const brass = mat(0xc9a54a, 0.35, 0.8);
const ring = mat(0x5a6068, 0.5, 0.5);
const pad = mat(0x000000, 1, 0, { transparent: true, opacity: 0.12, depthWrite: false });
const fanBlade = mat(0x111214, 0.6);
const ok = mat(0x3ddc84, 0.4, 0, { emissive: 0x1d7a45, emissiveIntensity: 0.6 });

export interface CaseGeo {
  Dc: number;
  Hc: number;
  Wc: number;
  /** Where the board's origin goes when it is in the case. */
  boardAt: THREE.Vector3;
  standoffs: THREE.Vector3[];
  fans: Record<string, { pos: THREE.Vector3; axis: "x" }>;
  psu: THREE.Vector3;
  io: { pos: THREE.Vector3; h: number; len: number };
}

/** Target ids the case can show and the guide can ask for. */
export const CASE_TARGETS = ["panel", "standoffs", "ioslot", "tray", "psubay", "fan-front-0", "fan-front-1", "fan-rear", "gpuout", "powerbtn"] as const;
/** Installed parts that live on the case, not on the board. */
export const CASE_PARTS: Install["part"][] = ["panel", "panelon", "standoffs", "ioshield", "board", "psu", "casefan", "monitor", "mains", "poweron"];

export function caseGeo(kind: CaseKind, L: BoardLayout): CaseGeo {
  const max = FORM_FACTORS[CASES[kind].maxForm];
  const mD = Math.max(max.depthMm, L.D) / 10;
  const mW = Math.max(max.widthMm, L.W) / 10;
  const Dc = mD + 16;
  const Hc = mW + 14;
  const Wc = kind === "itx" ? 17 : 21;
  const x0 = -Dc / 2 + 1.5;
  const z0 = -Hc / 2 + 3;
  const bD = L.D / 10, bW = L.W / 10;
  const boardAt = new THREE.Vector3(x0 + bD / 2, 0.9, z0 + bW / 2);
  const us = [0.6, bD / 2, bD - 0.6];
  const vs = L.form === "ITX" ? [1, bW - 1] : [1, bW / 2, bW - 1];
  const standoffs: THREE.Vector3[] = [];
  for (const u of L.form === "ITX" ? [0.6, bD - 0.6] : us) for (const v of vs) standoffs.push(new THREE.Vector3(x0 + u, 0.3, z0 + v));
  const io = L.rects.find((r) => r.id === "io")!;
  return {
    Dc, Hc, Wc, boardAt, standoffs,
    fans: {
      "fan-front-0": { pos: new THREE.Vector3(Dc / 2 - 0.6, Wc / 2, -Hc / 2 + 9), axis: "x" },
      "fan-front-1": { pos: new THREE.Vector3(Dc / 2 - 0.6, Wc / 2, -Hc / 2 + 22), axis: "x" },
      "fan-rear": { pos: new THREE.Vector3(-Dc / 2 + 0.6, Wc - 6.8, z0 + (io.v + io.dv / 2) / 10), axis: "x" },
    },
    psu: new THREE.Vector3(-Dc / 2 + 7.4, 0.3 + 7.6, Hc / 2 - 0.3 - 4.4),
    io: { pos: new THREE.Vector3(-Dc / 2 + 0.3, 0.9 + 0.16 + 2.2, z0 + (io.v + io.dv / 2) / 10), h: 4.4, len: io.dv / 10 + 0.4 },
  };
}

function fanRing(r: number) {
  const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.25, 8, 40), ring);
  const d = new THREE.Mesh(new THREE.CircleGeometry(r, 32), pad);
  return group(t, d).rotateY(Math.PI / 2);
}

export function buildCase(kind: CaseKind, L: BoardLayout): THREE.Group {
  caseRotors.length = 0;
  const G = caseGeo(kind, L);
  const { Dc, Hc, Wc } = G;
  const g = new THREE.Group();
  g.add(tag(box(Dc, 0.3, Hc, inner, 0, 0.15, 0, 0.05), "tray"));
  g.add(tag(group(box(0.3, Wc, Hc, shell, -Dc / 2, Wc / 2, 0, 0.05)), "rear"));
  g.add(tag(group(box(0.3, Wc, Hc, shell, Dc / 2, Wc / 2, 0, 0.05), box(0.6, Wc - 3, 4, mat(0x0e0f11, 0.9), Dc / 2 + 0.2, Wc / 2, -Hc / 2 + 34, 0.05)), "front"));
  g.add(box(Dc, Wc, 0.3, shell, 0, Wc / 2, -Hc / 2, 0.05), box(Dc, Wc, 0.3, shell, 0, Wc / 2, Hc / 2, 0.05));
  // PSU shroud wall and the drive cage behind it.
  g.add(box(Dc - 0.6, 2.4, 0.3, shell, 0, 1.5, Hc / 2 - 9.6, 0.05)); // low PSU shroud lip, so the PSU stays visible
  g.add(tag(box(9, 12, 7.6, mat(0x3a3f46, 0.6, 0.3), Dc / 2 - 6, 6.4, Hc / 2 - 4.6, 0.1), "bay35"));
  // PSU bay: the floor patch the supply sits on, plus its rear opening.
  g.add(tag(group(box(14, 0.06, 8.6, mat(0x262a30, 0.8), G.psu.x, 0.33, G.psu.z, 0), box(0.4, 7.6, 7.2, mat(0x0b0c0e, 0.9), -Dc / 2 - 0.05, G.psu.y, G.psu.z, 0.05)), "psubay"));
  // Standoffs (brass, factory-fitted for ATX in most cases).
  const so = new THREE.Group();
  for (const p of G.standoffs) so.add(cyl(0.3, 0.6, brass, 6, p.x, p.y + 0.3, p.z));
  g.add(tag(so, "standoffs"));
  // Rear I/O opening and expansion slot covers.
  g.add(tag(box(0.25, G.io.h, G.io.len, mat(0x0b0c0e, 0.9), G.io.pos.x, G.io.pos.y, G.io.pos.z, 0.02), "ioslot"));
  const covers = new THREE.Group();
  const coverZ = (r: { v: number; dv: number }) => G.boardAt.z - L.W / 20 + (r.v + r.dv / 2) / 10 + 1.2;
  for (const r of L.rects.filter((r) => r.id.startsWith("pcie") && r.id !== "pcie16-0")) covers.add(box(0.2, 11, 1.7, M.steel, -Dc / 2 + 0.35, 6.6, coverZ(r), 0.02));
  g.add(tag(covers, "slots"));
  // The first x16 slot's bracket: where the graphics card's outputs show at the back.
  const x16 = L.rects.find((r) => r.id === "pcie16-0");
  if (x16) {
    const o = group(box(0.2, 11, 1.7, M.steel, 0, 0, 0, 0.02), box(0.5, 1.0, 1.2, M.black, -0.3, 2.5, 0, 0.03), box(0.5, 1.0, 1.2, M.black, -0.3, 0.5, 0, 0.03), box(0.5, 1.0, 1.2, M.black, -0.3, -1.5, 0, 0.03));
    o.position.set(-Dc / 2 + 0.35, 6.6, coverZ(x16));
    g.add(tag(o, "gpuout"));
  }
  // Power button on the front edge near the top.
  const pb = group(box(1.2, 2.2, 2.2, M.black, 0, 0, 0, 0.3), new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.4, 24), mat(0xb9c0c8, 0.3, 0.7)).rotateZ(Math.PI / 2).translateY(-0.5));
  pb.position.set(Dc / 2 + 0.4, Wc - 3, -Hc / 2 + 3.5);
  g.add(tag(pb, "powerbtn"));
  for (const [id, f] of Object.entries(G.fans)) {
    const m = fanRing(5.8);
    m.position.copy(f.pos);
    g.add(tag(m, id));
  }
  // Glass side panel: closed on top until the guide opens it.
  g.add(tag(group(box(Dc, 0.4, Hc, glass, 0, 0, 0, 0.2)), "panel"));
  g.userData.geo = G;
  setPanel(g, false);
  return tag(g, "case", { geo: G });
}

/** Closed: on top of the case. Open: standing behind the case, out of the way. */
export function setPanel(caseObj: THREE.Object3D, open: boolean, animate = false) {
  const G = caseObj.userData.geo as CaseGeo;
  const p = caseObj.children.find((c) => c.userData.part === "panel");
  if (!p || (p.userData.open === open && animate)) return;
  p.userData.open = open;
  const pose = open
    ? { p: new THREE.Vector3(0, G.Hc / 2 + 0.3, -G.Hc / 2 - 3), r: new THREE.Euler(Math.PI / 2, 0, 0) }
    : { p: new THREE.Vector3(0, G.Wc + 0.2, 0), r: new THREE.Euler(0, 0, 0) };
  if (animate) {
    // Lift first, then move: the panel never passes through the case.
    const lift = new THREE.Vector3(0, G.Wc + G.Hc / 2 + 2, -G.Hc / 4);
    tween(p, { p: lift, r: new THREE.Euler(Math.PI / 4, 0, 0) }, 0.45, 0, () => tween(p, pose, 0.45));
  } else (p.position.copy(pose.p), p.rotation.copy(pose.r));
}

/** Install animation for a case part. */
export function animateCaseIn(o: THREE.Object3D, part: Install["part"]) {
  const v = (x: number, y: number, z: number) => o.position.clone().add(new THREE.Vector3(x, y, z));
  if (part === "psu") from(o, { p: v(0, 18, 0) }, 0.8);
  else if (part === "casefan") from(o, { p: v(0, 14, 0) }, 0.6);
  else if (part === "ioshield") from(o, { p: v(0, 10, 0) }, 0.6);
  else if (part === "standoffs") from(o, { s: new THREE.Vector3(1, 0.01, 1) }, 0.4);
}

function simpleFan(r: number, t: number) {
  const rotor = group(cyl(r * 0.3, t * 1.05, M.black, 24));
  for (let i = 0; i < 7; i++) {
    const b = box(r * 0.62, t * 0.3, r * 0.22, fanBlade, r * 0.55, 0, 0, 0.01);
    b.rotation.x = 0.35;
    const pivot = new THREE.Group();
    pivot.rotation.y = (i / 7) * Math.PI * 2;
    pivot.add(b);
    rotor.add(pivot);
  }
  const tor = new THREE.Mesh(new THREE.TorusGeometry(r + 0.2, 0.35, 8, 40), mat(0x202226, 0.6));
  tor.rotation.x = Math.PI / 2;
  const fr = group(tor, rotor);
  return { g: fr, rotor };
}

/** Rotors of installed case fans, so the scene can turn them after power-on. */
export const caseRotors: THREE.Object3D[] = [];

export function buildCasePart(inst: Install, caseObj: THREE.Object3D): THREE.Object3D | null {
  const G = caseObj.userData.geo as CaseGeo;
  let o: THREE.Object3D;
  switch (inst.part) {
    case "standoffs":
      o = group(...G.standoffs.map((p) => cyl(0.42, 0.08, ok, 12, p.x, p.y + 0.62, p.z)));
      break;
    case "ioshield":
      o = group(box(0.12, G.io.h, G.io.len, M.steel, G.io.pos.x + 0.2, G.io.pos.y, G.io.pos.z, 0.02));
      break;
    case "psu": {
      const p = G.psu;
      o = group(
        box(14, 15, 8.6, mat(0x16181b, 0.5, 0.5), p.x, p.y, p.z, 0.2),
        cyl(5.6, 0.2, mat(0x3a3d42, 0.6, 0.5), 32, p.x, p.y, p.z + 4.35).rotateX(Math.PI / 2),
        box(0.3, 6, 5, M.black, p.x + 7.1, p.y + 2, p.z - 0.5, 0.05),
      );
      break;
    }
    case "casefan": {
      const f = G.fans[inst.at];
      if (!f) return null;
      const sf = simpleFan(5.6, 2.5);
      sf.g.rotation.z = Math.PI / 2;
      sf.g.position.copy(f.pos).add(new THREE.Vector3(inst.at === "fan-rear" ? 1.3 : -1.3, 0, 0));
      caseRotors.push(sf.rotor);
      o = sf.g;
      break;
    }
    default:
      return null; // panel, panelon and board change the scene instead of adding a mesh
  }
  o.userData.installed = inst.part;
  o.userData.at = inst.at;
  o.traverse((m) => (m.raycast = () => {}));
  return o;
}

const hlMat = new THREE.MeshBasicMaterial({ color: 0x3ddc84, transparent: true, opacity: 0.35, depthWrite: false });

/** Green boxes over the case targets to click (in the case frame). */
export function caseHighlight(caseObj: THREE.Object3D, ids: string[]): THREE.Group {
  const g = new THREE.Group();
  caseObj.updateMatrixWorld(true);
  const inv = caseObj.matrixWorld.clone().invert();
  for (const id of ids) {
    const t = caseObj.children.find((c) => c.userData.part === id);
    if (!t) continue;
    const b = new THREE.Box3().setFromObject(t).applyMatrix4(inv);
    const s = b.getSize(new THREE.Vector3()).addScalar(0.6);
    if (id === "tray") s.y = 0.8;
    const m = new THREE.Mesh(new THREE.BoxGeometry(s.x, s.y, s.z), hlMat);
    b.getCenter(m.position);
    if (id === "tray") m.position.y = 0.5;
    m.raycast = () => {};
    g.add(m);
  }
  return g;
}

export function pulseCaseHighlight(t: number) {
  hlMat.opacity = 0.16 + 0.22 * (0.5 + 0.5 * Math.sin(t * 4));
}

/** An empty group for the scene root (main.ts does not import Three.js itself). */
export const sceneGroup = () => new THREE.Group();

/** World-space centre and radius of some objects together (null ones are skipped). */
export function worldBox(objs: (THREE.Object3D | null | undefined)[]) {
  const b = new THREE.Box3();
  for (const o of objs) if (o) (o.updateWorldMatrix(true, true), b.expandByObject(o));
  if (b.isEmpty()) return null;
  const s = b.getBoundingSphere(new THREE.Sphere());
  return { center: s.center, radius: s.radius };
}

const redMat = new THREE.MeshBasicMaterial({ color: 0xff3b30, transparent: true, opacity: 0.35, depthWrite: false });

/** Red boxes around objects, in world space (for showing where a fault is). Add the result to an untransformed root. */
export function markBoxes(objs: THREE.Object3D[]): THREE.Group {
  const g = new THREE.Group();
  g.name = "faultmarks";
  for (const o of objs) {
    o.updateWorldMatrix(true, true);
    const b = new THREE.Box3().setFromObject(o);
    if (b.isEmpty()) continue;
    const s = b.getSize(new THREE.Vector3()).addScalar(0.8);
    const m = new THREE.Mesh(new THREE.BoxGeometry(s.x, s.y, s.z), redMat);
    b.getCenter(m.position);
    m.raycast = () => {};
    g.add(m);
  }
  return g;
}

export function pulseMarks(t: number) {
  redMat.opacity = 0.2 + 0.25 * (0.5 + 0.5 * Math.sin(t * 5));
}
