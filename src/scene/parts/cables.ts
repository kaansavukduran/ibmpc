// Power and signal cables in the case, as tubes along hand-placed routes (case frame, cm).
// Routes are a generic tidy build (ASSUMED): cables leave the PSU, run along the tray and come up beside their plug.
import { THREE, mat } from "../kit";
import type { CaseGeo } from "./case";

export interface CableSpec {
  id: string;
  /** Plug end, in the case frame. */
  to: THREE.Vector3;
  /** Start, in the case frame. */
  from: THREE.Vector3;
  /** Points between, in the case frame. */
  via: THREE.Vector3[];
  r: number;
  color: number;
}

const sleeve = (c: number) => mat(c, 0.85);

export function cableMesh(s: CableSpec): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3([s.from, ...s.via, s.to], false, "centripetal");
  const segs = 80;
  const geo = new THREE.TubeGeometry(curve, segs, s.r, 10, false);
  const m = new THREE.Mesh(geo, sleeve(s.color));
  m.castShadow = true;
  m.name = "cable:" + s.id;
  m.userData.cable = s.id;
  m.userData.drawMax = geo.index ? geo.index.count : 0;
  m.raycast = () => {};
  return m;
}

/** Show the first fraction k (0–1) of a cable: it grows from the power supply to the plug. */
export function grow(m: THREE.Mesh, k: number) {
  const max = m.userData.drawMax as number;
  const n = Math.floor((max * k) / 60) * 60; // whole rings of quads (10 radial × 6 indices)
  m.geometry.setDrawRange(0, Math.max(0, n));
}

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Plan the cables for the plugs that are in. Plug positions come in the case frame. */
export function planCables(G: CaseGeo, plugs: Partial<Record<"atx" | "eps" | "gpu" | "fp", THREE.Vector3>>, fans: string[]): CableSpec[] {
  const out: CableSpec[] = [];
  const P = G.psu.clone().add(V(7.4, 1.5, -1.0)); // modular panel, facing the front of the case
  const lane = G.Hc / 2 - 11; // just above the PSU shroud
  const front = G.Dc / 2 - 8; // between the board's front edge and the front fans
  if (plugs.atx) {
    const a = plugs.atx;
    out.push({ id: "atx24", from: P, via: [V(P.x + 3, 1.2, lane), V(front, 1.2, lane - 2), V(front, 1.2, a.z), V(a.x + 2.2, a.y + 0.4, a.z)], to: a.clone().add(V(0, 0.9, 0)), r: 0.85, color: 0x1b1b1b });
  }
  if (plugs.eps) {
    const e = plugs.eps;
    const top = -G.Hc / 2 + 1.6;
    out.push({ id: "eps", from: P.clone().add(V(0, 1.5, 0.6)), via: [V(P.x + 4, 1.4, lane + 0.8), V(front + 1.5, 1.4, lane), V(front + 1.5, 1.4, top), V(e.x + 1, 1.4, top), V(e.x, e.y + 1.4, e.z - 1.2)], to: e.clone().add(V(0, 1.0, 0)), r: 0.45, color: 0x222226 });
  }
  if (plugs.gpu) {
    const g = plugs.gpu;
    out.push({ id: "pcie", from: P.clone().add(V(0, 3.5, 0)), via: [V(P.x + 2, 9, lane - 0.5), V(g.x + 1.5, g.y + 3, g.z + 2)], to: g.clone().add(V(0, 0.5, 0)), r: 0.45, color: 0x222226 });
  }
  if (plugs.fp) {
    const f = plugs.fp;
    const start = V(G.Dc / 2 - 0.6, 3, G.Hc / 2 - 12);
    out.push({ id: "fpanel", from: start, via: [V(front + 2, 0.9, f.z + 1.2), V(f.x + 0.8, 0.9, f.z + 0.9)], to: f.clone().add(V(0, 0.4, 0)), r: 0.18, color: 0x8a6d1f });
  }
  for (const id of fans) {
    const f = G.fans[id];
    if (!f || !plugs.fp) continue;
    const end = plugs.fp.clone().add(V(-4 - out.length * 0.6, 0.2, -0.6));
    const side = id === "fan-rear" ? -G.Dc / 2 + 1.2 : G.Dc / 2 - 1.8;
    out.push({ id: "fan:" + id, from: f.pos.clone().add(V(id === "fan-rear" ? 1.5 : -1.5, -5.4, 0)), via: [V(side, 0.9, f.pos.z), V(side, 0.9, end.z + 1.5)], to: end, r: 0.15, color: 0x111111 });
  }
  return out;
}
