// 3D physics audit for the museum's device models (exploded-3d rules 1 and 5).
// Needs a running preview (npm run build && npx vite preview --port 4173). Then:
//   node tools/museum-3d-audit.mjs [deviceId ...]     BASE=http://... to point elsewhere, V=1 for every pair
// For every device the case is opened (as in the hardware tour) and two things are checked:
//  1. rest:    no removable part passes into another part or into the body (case, board, desk). Touching is fine:
//              every mesh is shrunk by EPS/2 per side in its own axes first (EPS between two faces), as in the exploded-3d skill's audit.js.
//  2. removal: lifting a part straight up (the player's take-out path, 22 units) does not drag it through anything.
// A real hole or press fit that the model does not cut out goes into ALLOW below with a reason.
import { createRequire } from "node:module";
import * as THREE from "three";
import { MeshBVH } from "three-mesh-bvh";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const { DEVICES } = await import("../src/museum/catalog.js");

const BASE = process.env.BASE || "http://localhost:4173";
const EPS = 0.05, LIFT = 22, STEPS = 12;
// "device:partA|partB" -> reason. Body is called "body".
const ALLOW = {};
const only = process.argv.slice(2);
const devices = DEVICES.filter((d) => !d.page);
const unknown = only.filter((id) => !devices.some((d) => d.id === id));
if (unknown.length) {
  console.error(`No museum player model to audit: ${unknown.join(", ")}`);
  process.exit(1);
}
const targets = devices.filter((d) => !only.length || only.includes(d.id));
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });

// Collect world-space triangles of every solid mesh, tagged with the removable part that owns it ("body" if none).
function grab(EPS) {
  const d = window.__dev, root = d.built.root, parts = d.built.parts || {};
  const owner = new Map(Object.entries(parts).map(([k, o]) => [o, k]));
  root.updateMatrixWorld(true);
  const out = [];
  root.traverse((m) => {
    if (!m.isMesh || m.isInstancedMesh || m.userData.noCollide) return;
    for (let o = m; o; o = o.parent) if (!o.visible) return;
    const mt = Array.isArray(m.material) ? m.material[0] : m.material;
    if (mt?.transparent && mt.opacity < 0.5) return; // glass, light cones
    let id = "body";
    for (let o = m; o; o = o.parent) if (owner.has(o)) { id = owner.get(o); break; }
    const g = m.geometry, pos = g.attributes.position, idx = g.index, e = m.matrixWorld.elements;
    // shrink every mesh by EPS/2 on each side in its OWN axes (a world-axis shrink of a tilted slab can push a face outwards)
    g.computeBoundingBox();
    const lc = g.boundingBox.getCenter(new m.position.constructor()), ls = g.boundingBox.getSize(new m.position.constructor());
    const sc = m.getWorldScale(new m.position.constructor());
    const f = (len, k) => { const w = len * Math.abs(k); return w > 2 * EPS ? (w - EPS) / w : 0.5; };
    if (Math.min(ls.x * Math.abs(sc.x), ls.y * Math.abs(sc.y), ls.z * Math.abs(sc.z)) < 1e-3) return; // flat label, decal or screen plane
    const fx = f(ls.x, sc.x), fy = f(ls.y, sc.y), fz = f(ls.z, sc.z);
    const n = idx ? idx.count : pos.count, tri = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const k = idx ? idx.getX(i) : i, x = lc.x + (pos.getX(k) - lc.x) * fx, y = lc.y + (pos.getY(k) - lc.y) * fy, z = lc.z + (pos.getZ(k) - lc.z) * fz;
      tri[i * 3] = e[0] * x + e[4] * y + e[8] * z + e[12];
      tri[i * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
      tri[i * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    }
    out.push({ id, name: m.name || g.type, tri: Array.from(tri) });
  });
  return out;
}

function prep(list) {
  return list.map((m) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(m.tri), 3));
    g.computeBoundingBox();
    const s = g.boundingBox.getSize(new THREE.Vector3());
    if (Math.min(s.x, s.y, s.z) < 1e-3) return null; // flat label or decal
    g.boundsTree = new MeshBVH(g);
    return { ...m, g, box: g.boundingBox };
  }).filter(Boolean);
}
const v = new THREE.Vector3(), c = new THREE.Vector3(), s = new THREE.Vector3();
// b moved by d (the part's take-out direction times distance); both meshes are already shrunk in grab()
function shrinkMove(b, d) {
  return new THREE.Matrix4().makeTranslation(d.x, d.y, d.z);
}
const ray = new THREE.Vector3(1, 0.1234, 0.0567).normalize();
function inside(a, p) {
  const hits = a.g.boundsTree.raycast(new THREE.Ray(p, ray), THREE.DoubleSide).map((h) => h.distance).sort((x, y) => x - y);
  return hits.filter((x, i) => i === 0 || x - hits[i - 1] > 1e-5).length % 2 === 1;
}
function hit(a, b, d = null) {
  const off = d || new THREE.Vector3();
  const bb = b.box.clone().translate(off);
  if (!a.box.intersectsBox(bb)) return null;
  if (a.g.boundsTree.intersectsGeometry(b.g, shrinkMove(b, off))) return "cross";
  if (a.box.containsBox(bb) && inside(a, bb.getCenter(v))) return "inside";
  if (bb.containsBox(a.box) && inside(b, a.box.getCenter(v).sub(off))) return "inside";
  return null;
}

const report = [];
let bad = 0;
for (const d of targets) {
  const page = await browser.newPage({ viewport: { width: 900, height: 700 } });
  let phase = "load";
  try {
    const response = await page.goto(`${BASE}/device.html?d=${d.id}`);
    if (!response?.ok()) throw new Error(`HTTP ${response?.status() ?? "no response"}`);
    await page.waitForFunction(() => window.__dev?.built, null, { timeout: 20000 });
    phase = "open-case";
    await page.evaluate(() => { const d = window.__dev; d.setPower(false); d.setCase(true); });
    await page.waitForFunction(() => window.__dev.P.lidP === 1, null, { timeout: 30000 });
    phase = "geometry";
    const items = prep(await page.evaluate(grab, EPS));
    // the take-out direction the player uses (built.outDir), else straight up
    const dirs = await page.evaluate(() => { const b = window.__dev.built, r = {}; for (const k of Object.keys(b.parts || {})) { const o = b.outDir?.(k); if (o) r[k] = [o.dir.x, o.dir.y, o.dir.z, o.dist]; } return r; });
    // built.outFirst: { part: [parts that are taken out before it] } (a slot after the card standing in it)
    const first = await page.evaluate(() => window.__dev.built.outFirst || {});
    const ids = [...new Set(items.map((i) => i.id))].filter((i) => i !== "body");
    if (!ids.length) throw new Error("No removable part geometry");
    const errs = [];
    const allow = (a, b) => ALLOW[`${d.id}:${a}|${b}`] || ALLOW[`${d.id}:${b}|${a}`];
    const seen = new Set();
    // 1. at rest
    for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
      const A = items[i], B = items[j];
      if (A.id === B.id || (A.id === "body" && B.id === "body")) continue;
      const key = [A.id, B.id].sort().join("|");
      if (seen.has(key) || allow(A.id, B.id)) continue;
      const k = hit(A, B);
      if (k) { seen.add(key); const ov = A.box.clone().intersect(B.box).getSize(new THREE.Vector3()); errs.push({ type: k === "inside" ? "inside" : "penetration", a: A.id, b: B.id, meshes: [A.name, B.name], depth: +Math.min(ov.x, ov.y, ov.z).toFixed(2), at: B.box.getCenter(new THREE.Vector3()).toArray().map((x) => +x.toFixed(1)) }); }
    }
    // 2. removal path: move each part along its take-out direction
    for (const id of ids) {
      const mine = items.filter((i) => i.id === id), others = items.filter((i) => i.id !== id);
      let found = null;
      const dv = dirs[id] ? new THREE.Vector3(dirs[id][0], dirs[id][1], dirs[id][2]) : new THREE.Vector3(0, 1, 0), dist = dirs[id]?.[3] ?? LIFT;
      for (let k = 1; k <= STEPS && !found; k++) {
        const dy = (dist * k) / STEPS, off = dv.clone().multiplyScalar(dy);
        for (const B of mine) for (const A of others) {
          if ((first[id] || []).includes(A.id)) continue;
          const key = [A.id, id].sort().join("|");
          if (seen.has(key) || allow(A.id, id)) continue;
          if (hit(A, B, off)) { found = { type: "removal-path", part: id, through: A.id, mesh: A.name, dy: +dy.toFixed(1), blocker: [A.box.min.toArray(), A.box.max.toArray()].map((p) => p.map((x) => +x.toFixed(1))) }; break; }
        }
      }
      if (found) errs.push(found);
    }
    bad += errs.length;
    report.push({ id: d.id, parts: ids.length, partIds: ids, meshes: items.length, errors: errs });
    console.log(`${errs.length ? "FAIL" : "ok  "} ${d.id} (${ids.length} parts, ${items.length} meshes)${errs.length ? "\n  " + errs.map((e) => JSON.stringify(e)).join("\n  ") : ""}`);
  } catch (e) {
    bad++;
    const message = e.message.split("\n")[0];
    report.push({ id: d.id, parts: null, meshes: null, errors: [{ type: e.name === "TimeoutError" ? "timeout" : "audit", phase, message }] });
    console.log(`FAIL ${d.id} (${phase}): ${message}`);
  } finally {
    await page.close();
  }
}
await browser.close();
if (process.env.JSON) (await import("node:fs")).writeFileSync(process.env.JSON, JSON.stringify(report, null, 1));
console.log(`\n${report.length} devices, ${bad} problems`);
process.exit(bad ? 1 : 0);
