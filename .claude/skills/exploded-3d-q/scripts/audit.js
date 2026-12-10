// Physics audit for an exploded-3d page. Runs in the browser, on the page's own three.js instance.
// check.mjs loads it; it reads window.__exploded and returns a JSON report.
//
// Checks (units cm, y up, floor at y = 0):
//  1. penetration  - two different parts pass into each other (mesh triangles cross), at rest
//  2. inside       - one part sits fully inside a solid of another part
//  3. floor        - a part goes below the floor
//  4. floating     - a part is not connected to the floor through touching parts (gravity)
//  5. stability    - the centre of mass is outside the polygon of floor contacts (it would tip over)
//  6. explode-path - while the model comes apart, a part passes through another part or under the floor
//  7. motion       - in a motion (walking, opening) parts pass into each other, the model tips over,
//                    or a foot that stands on the floor slides (foot skating)
// Per-part options in PARTS: mass (kg), floating: true (allowed to hang free, e.g. a label),
// allowOverlap: { otherId: "reason" } (a real hole or press fit that the model does not cut out).
// Per-mesh options: userData.noCollide (decals, light cones), userData.foot (a foot or wheel contact).
import * as THREE from "three";
import { MeshBVH } from "three-mesh-bvh";

export function runAudit(opt = {}) {
  const h = window.__exploded;
  const { P, applyExplode, MOTIONS, ctx, root } = h;
  const EPS = opt.eps ?? 0.05;        // penetration tolerance (cm): touching faces are fine
  const CONTACT = opt.contact ?? 0.12; // gap that still counts as touching (cm)
  const GROUND = opt.ground ?? 0.12;   // height that counts as standing on the floor (cm)
  const SKATE = opt.skate ?? 0.3;      // a planted foot may move this much between samples (cm)
  const STEPS_EXPLODE = opt.explodeSteps ?? 24, STEPS_MOTION = opt.motionSteps ?? 72;
  h.S.audit = true;
  const errors = [], warnings = [], allowed = [];
  const err = (e) => errors.push(e);

  // Collidable items: every solid mesh of every part.
  const items = [];
  for (const [id, p] of P) for (const m of p.meshes) {
    if (m.userData.noCollide) continue;
    if (m.isInstancedMesh) { warnings.push({ type: "instanced-skipped", part: id }); continue; }
    const g = m.geometry; g.computeBoundingBox();
    const s = g.boundingBox.getSize(new THREE.Vector3());
    if (Math.min(s.x, s.y, s.z) < 1e-3) continue; // flat decal or label
    if (!g.boundsTree) g.boundsTree = new MeshBVH(g);
    items.push({ id, m, g, box: new THREE.Box3() });
  }
  const allow = (a, b) => P.get(a).def.allowOverlap?.[b] || P.get(b).def.allowOverlap?.[a];

  const M = new THREE.Matrix4(), inv = new THREE.Matrix4(), SH = new THREE.Matrix4(), T1 = new THREE.Matrix4();
  const v = new THREE.Vector3(), c = new THREE.Vector3(), s = new THREE.Vector3();
  function refresh() {
    root.parent.updateMatrixWorld(true);
    for (const it of items) it.box.setFromObject(it.m, true);
  }
  // matrix from b's geometry space into a's geometry space, b shrunk by EPS on every side
  function bToA(a, b, shrink) {
    inv.copy(a.m.matrixWorld).invert();
    M.multiplyMatrices(inv, b.m.matrixWorld);
    if (shrink) {
      b.g.boundingBox.getCenter(c); b.g.boundingBox.getSize(s);
      const f = (x) => (x > 4 * EPS ? (x - 2 * EPS) / x : 0.5);
      SH.makeTranslation(c.x, c.y, c.z).multiply(T1.makeScale(f(s.x), f(s.y), f(s.z))).multiply(new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z));
      M.multiply(SH);
    }
    return M;
  }
  const rayDir = new THREE.Vector3(1, 0.1234, 0.0567).normalize();
  function pointInside(a, pLocal) {
    const hits = a.g.boundsTree.raycast(new THREE.Ray(pLocal, rayDir), THREE.DoubleSide);
    const d = hits.map((x) => x.distance).sort((x, y) => x - y).filter((x, i, arr) => i === 0 || x - arr[i - 1] > 1e-5);
    return d.length % 2 === 1;
  }
  // "cross" | "inside" | null
  function penetrates(a, b) {
    const ab = a.box, bb = b.box;
    if (ab.min.x > bb.max.x - EPS || bb.min.x > ab.max.x - EPS || ab.min.y > bb.max.y - EPS || bb.min.y > ab.max.y - EPS ||
        ab.min.z > bb.max.z - EPS || bb.min.z > ab.max.z - EPS) return null;
    if (a.g.boundsTree.intersectsGeometry(b.g, bToA(a, b, true))) return "cross";
    if (ab.containsBox(bb)) { b.g.boundingBox.getCenter(v).applyMatrix4(b.m.matrixWorld).applyMatrix4(inv.copy(a.m.matrixWorld).invert()); if (pointInside(a, v)) return "inside"; }
    if (bb.containsBox(ab)) { a.g.boundingBox.getCenter(v).applyMatrix4(a.m.matrixWorld).applyMatrix4(inv.copy(b.m.matrixWorld).invert()); if (pointInside(b, v)) return "inside"; }
    return null;
  }
  function touching(a, b) {
    const ab = a.box, bb = b.box;
    if (ab.min.x > bb.max.x + CONTACT || bb.min.x > ab.max.x + CONTACT || ab.min.y > bb.max.y + CONTACT || bb.min.y > ab.max.y + CONTACT ||
        ab.min.z > bb.max.z + CONTACT || bb.min.z > ab.max.z + CONTACT) return false;
    const r = a.g.boundsTree.closestPointToGeometry(b.g, bToA(a, b, false), {}, {}, 0, CONTACT * 2);
    return !!r && r.distance <= CONTACT;
  }
  // all penetrating part pairs at the current pose
  function collisions() {
    const out = new Map();
    for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
      const a = items[i], b = items[j];
      if (a.id === b.id) continue;
      const key = a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`;
      if (out.has(key)) continue;
      const k = penetrates(a, b);
      if (k) out.set(key, k);
    }
    return out;
  }
  // part mass (kg): given, else an estimate from solid volume at plastic density (marked as assumed)
  const massOf = new Map();
  for (const [id, p] of P) {
    if (p.def.mass) { massOf.set(id, { kg: p.def.mass, assumed: false }); continue; }
    let vol = 0; for (const it of items) if (it.id === id) { it.g.boundingBox.getSize(s); vol += s.x * s.y * s.z * 0.6; }
    massOf.set(id, { kg: (vol * 1.2) / 1000, assumed: true });
  }
  const pb = new THREE.Box3();
  function partBox(id) { pb.makeEmpty(); for (const it of items) if (it.id === id) pb.union(it.box); return pb; }
  function centreOfMass() {
    let m = 0; const com = new THREE.Vector3();
    for (const [id] of P) { const b = partBox(id); if (b.isEmpty()) continue; const k = massOf.get(id).kg; com.addScaledVector(b.getCenter(v), k); m += k; }
    return com.multiplyScalar(1 / m);
  }
  function groundPoints() {
    const pts = [];
    for (const it of items) {
      if (it.box.min.y > GROUND) continue;
      const pos = it.g.attributes.position;
      for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(it.m.matrixWorld); if (v.y <= GROUND) pts.push([v.x, v.z]); }
    }
    return pts;
  }
  function hull(pts) {
    const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    if (p.length < 3) return p;
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], up = [];
    for (const q of p) { while (lo.length >= 2 && cr(lo.at(-2), lo.at(-1), q) <= 0) lo.pop(); lo.push(q); }
    for (const q of p.reverse()) { while (up.length >= 2 && cr(up.at(-2), up.at(-1), q) <= 0) up.pop(); up.push(q); }
    return lo.slice(0, -1).concat(up.slice(0, -1));
  }
  // signed distance of point inside a convex polygon (positive = inside), cm
  function margin(poly, x, z) {
    if (poly.length < 3) return -Infinity;
    let best = Infinity;
    for (let i = 0; i < poly.length; i++) {
      const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length];
      const ex = bx - ax, ez = bz - az, len = Math.hypot(ex, ez) || 1;
      best = Math.min(best, ((x - ax) * ez - (z - az) * ex) / len * -1);
    }
    return best;
  }
  function stability() {
    const com = centreOfMass(), poly = hull(groundPoints());
    return { com: [+com.x.toFixed(2), +com.y.toFixed(2), +com.z.toFixed(2)], margin: +margin(poly, com.x, com.z).toFixed(2), contacts: poly.length };
  }

  // ---------- 1-5: assembled, at rest ----------
  applyExplode(0); for (const m of MOTIONS) m.apply(0, ctx); refresh();
  const rest = collisions();
  for (const [key, kind] of rest) {
    const [a, b] = key.split("|"), why = allow(a, b);
    if (why) allowed.push({ a, b, why }); else err({ type: kind === "inside" ? "inside" : "penetration", a, b, when: "rest" });
  }
  for (const [id] of P) { const b = partBox(id); if (b.min.y < -EPS) err({ type: "floor", part: id, depth: +(-b.min.y).toFixed(2) }); }
  // gravity: every part must reach the floor through a chain of touching parts
  const ids = [...P.keys()], adj = new Map(ids.map((i) => [i, new Set()]));
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
    const a = items[i], b = items[j];
    if (a.id === b.id || adj.get(a.id).has(b.id)) continue;
    if (touching(a, b) || penetrates(a, b)) { adj.get(a.id).add(b.id); adj.get(b.id).add(a.id); }
  }
  const grounded = new Set(ids.filter((id) => partBox(id).min.y <= GROUND));
  const queue = [...grounded];
  while (queue.length) for (const n of adj.get(queue.shift())) if (!grounded.has(n)) { grounded.add(n); queue.push(n); }
  for (const id of ids) if (!grounded.has(id) && !P.get(id).def.floating) {
    const b = partBox(id); err({ type: "floating", part: id, bottom: +b.min.y.toFixed(2), hint: "touches nothing that reaches the floor" });
  }
  const st = stability();
  if (st.contacts < 3 || st.margin < 0) err({ type: "stability", when: "rest", ...st });
  else if (st.margin < 1) warnings.push({ type: "stability-low", when: "rest", ...st });

  // ---------- 6: explode path ----------
  const seen = new Set(rest.keys());
  for (let k = 1; k <= STEPS_EXPLODE; k++) {
    const T = k / STEPS_EXPLODE; applyExplode(T); refresh();
    for (const [key] of collisions()) {
      if (seen.has(key)) continue; seen.add(key);
      const [a, b] = key.split("|"); if (allow(a, b)) continue;
      err({ type: "explode-path", a, b, t: +T.toFixed(2), hint: "change explode direction or stage order" });
    }
    for (const [id] of P) { const b = partBox(id); if (b.min.y < -EPS && !seen.has(`floor|${id}`)) { seen.add(`floor|${id}`); err({ type: "explode-floor", part: id, t: +T.toFixed(2), hint: "the part goes under the floor while the model comes apart" }); } }
  }
  applyExplode(0);

  // ---------- 7: motions ----------
  const motionReport = [];
  for (const mo of MOTIONS) {
    const mseen = new Set(rest.keys()); let minMargin = Infinity, worst = null;
    const feet = items.filter((it) => it.m.userData.foot), last = new Map();
    for (let k = 0; k <= STEPS_MOTION; k++) {
      const t = k / STEPS_MOTION; mo.apply(t, ctx); refresh();
      for (const [key] of collisions()) {
        if (mseen.has(key)) continue; mseen.add(key);
        const [a, b] = key.split("|"); if (allow(a, b)) continue;
        err({ type: "motion-penetration", motion: mo.name, a, b, t: +t.toFixed(3) });
      }
      const sk = stability();
      if (sk.margin < minMargin) { minMargin = sk.margin; worst = { t: +t.toFixed(3), ...sk }; }
      for (const f of feet) {
        const down = f.box.min.y <= GROUND, p = f.box.getCenter(new THREE.Vector3());
        const prev = last.get(f);
        if (down && prev?.down) {
          const d = Math.hypot(p.x - prev.p.x, p.z - prev.p.z);
          if (d > SKATE) err({ type: "foot-skating", motion: mo.name, part: f.id, t: +t.toFixed(3), slide: +d.toFixed(2) });
        }
        last.set(f, { down, p });
      }
    }
    if (minMargin < 0) err({ type: "stability", when: `motion:${mo.name}`, ...worst });
    else if (minMargin < 1) warnings.push({ type: "stability-low", when: `motion:${mo.name}`, ...worst });
    motionReport.push({ motion: mo.name, minMargin: +minMargin.toFixed(2), worst });
    mo.apply(0, ctx);
  }
  refresh();
  h.S.audit = false;

  // dedupe repeated foot-skating lines: keep the first per part and motion
  const out = []; const once = new Set();
  for (const e of errors) { const k = e.type === "foot-skating" ? `${e.type}|${e.motion}|${e.part}` : JSON.stringify(e); if (once.has(k)) continue; once.add(k); out.push(e); }
  let total = 0, assumed = false; for (const [, m] of massOf) { total += m.kg; assumed ||= m.assumed; }
  return {
    ok: out.length === 0, errors: out, warnings, allowedOverlaps: allowed,
    stats: { parts: P.size, meshesChecked: items.length, massKg: +total.toFixed(3), massAssumed: assumed, rest: st, motions: motionReport },
  };
}
window.__runAudit = runAudit;
