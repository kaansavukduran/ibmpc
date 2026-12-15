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
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });

// Collect world-space triangles of every solid mesh, tagged with the removable part that owns it ("body" if none).
function grab(EPS, mover = false) {
  const A = window.__auditOpen, d = window.__dev;
  const root = mover ? A.root : d.built.root, parts = mover ? {} : d.built.parts || {};
  const owner = new Map(Object.entries(parts).map(([k, o]) => [o, k]));
  root.updateMatrixWorld(true);
  const out = [];
  root.traverse((m) => {
    if (!m.isMesh || m.isInstancedMesh || m.userData.noCollide) return;
    for (let o = m; o; o = o.parent) if (!o.visible) return;
    const mt = Array.isArray(m.material) ? m.material[0] : m.material;
    if (mt?.transparent && mt.opacity < 0.5) return; // glass, light cones
    let id = "body";
    if (mover) {
      // a cable is one flexible body: its plugs and its tube never count against each other
      const cab = (() => { for (let o = m; o; o = o.parent) if (o.userData.cable) return o; })();
      id = cab ? "cable:" + cab.id : "static";
      if (!cab) for (let o = m; o; o = o.parent) if (A.movers.has(o)) { id = A.movers.get(o); break; }
    }
    else for (let o = m; o; o = o.parent) if (owner.has(o)) { id = owner.get(o); break; }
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

// 3. opening path (Kaan, 2026-12-11: "when the cover came off it went into the screen"): the case is opened step by
// step (p = 0 .. 1 through the same function the page animates with); every object that moves on the way (monitor set
// aside, cover lifted off, lid swung up) is a group of its own, and no two groups may pass into each other at any step.
// Pairs that already touch when the case is closed are reported once as "closed".
function moversSetup(kind) {
  const A = window.__auditOpen = kind === "ibm"
    ? { root: window.__pc.root, set: (p) => window.__pc.caseAt(p) }
    : { root: window.__dev.built.root, set: (p) => { window.__dev.built.lid?.(p); window.__dev.built.root.traverse((o) => o.userData.cable && o.update()); } };
  const snap = () => { const m = new Map(); A.root.traverse((o) => m.set(o, [...o.position.toArray(), ...o.quaternion.toArray(), ...o.scale.toArray()].map((x) => x.toFixed(3)).join())); return m; };
  A.set(0); const s0 = snap(); A.set(0.5); const s5 = snap(); A.set(1); const s1 = snap();
  A.movers = new Map(); let n = 0;
  // readable names: the part or action it belongs to, else its first mesh's geometry, and its rest position
  const nameOf = (o) => { let t = o.userData.action || o.userData.part || o.name; if (!t) o.traverse((c) => { if (!t && c.isMesh) t = c.geometry.type.replace("Geometry", ""); }); return t || o.type; };
  A.root.traverse((o) => { if (s0.get(o) !== s1.get(o) || s0.get(o) !== s5.get(o)) A.movers.set(o, `${nameOf(o)}#${n++}@${o.getWorldPosition(o.position.clone()).toArray().map((x) => x.toFixed(0)).join(",")}`); });
  return [...new Set(A.movers.values())].length;
}
async function openingPath(page, kind, steps = 16) {
  await page.addScriptTag({ content: grab.toString() }); // grab() inside the page for the per-step calls below
  const n = await page.evaluate(moversSetup, kind);
  if (!n) return [];
  const errs = [], seen = new Set();
  for (let k = 0; k <= steps; k++) {
    const p = k / steps;
    const items = prep(await page.evaluate(([EPS, p]) => { window.__auditOpen.set(p); return grab(EPS, true); }, [EPS, p]));
    for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
      const A = items[i], B = items[j];
      if (A.id === B.id || (A.id === "static" && B.id === "static")) continue;
      if (A.id.startsWith("cable:") && B.id.startsWith("cable:")) continue; // cables on a desk lie over each other
      const key = [A.id, B.id].sort().join("|") + "|" + A.name + "|" + B.name;
      if (seen.has(key)) continue;
      if (hit(A, B)) { seen.add(key); const ov = A.box.clone().intersect(B.box); errs.push({ type: k ? "opening-path" : "closed", p: +p.toFixed(2), a: A.id, b: B.id, meshes: [A.name, B.name], depth: +Math.min(...ov.getSize(new THREE.Vector3()).toArray()).toFixed(2), at: ov.getCenter(new THREE.Vector3()).toArray().map((x) => +x.toFixed(1)) }); }
    }
  }
  await page.evaluate(() => window.__auditOpen.set(1));
  return errs;
}

const report = [];
let bad = 0;
for (const d of DEVICES.filter((x) => !x.page && (!only.length || only.includes(x.id)))) {
  const page = await browser.newPage({ viewport: { width: 900, height: 700 } });
  await page.goto(`${BASE}/device.html?d=${d.id}`);
  try {
    await page.waitForFunction(() => window.__dev?.built, null, { timeout: 20000 });
    await page.evaluate(() => { const d = window.__dev; d.setPower(false); d.setCase(true); });
    await page.waitForTimeout(2500); // lid animation
    const items = prep(await page.evaluate(grab, EPS));
    // the take-out direction the player uses (built.outDir), else straight up
    const dirs = await page.evaluate(() => { const b = window.__dev.built, r = {}; for (const k of Object.keys(b.parts || {})) { const o = b.outDir?.(k); if (o) r[k] = [o.dir.x, o.dir.y, o.dir.z, o.dist]; } return r; });
    // built.outFirst: { part: [parts that are taken out before it] } (a slot after the card standing in it)
    const first = await page.evaluate(() => window.__dev.built.outFirst || {});
    const ids = [...new Set(items.map((i) => i.id))].filter((i) => i !== "body");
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
    // 3. the opening itself
    errs.push(...await openingPath(page, "device"));
    bad += errs.length;
    report.push({ id: d.id, parts: ids.length, meshes: items.length, errors: errs });
    console.log(`${errs.length ? "FAIL" : "ok  "} ${d.id} (${ids.length} parts, ${items.length} meshes)${errs.length ? "\n  " + errs.map((e) => JSON.stringify(e)).join("\n  ") : ""}`);
  } catch (e) { bad++; console.log(`FAIL ${d.id}: ${e.message.split("\n")[0]}`); }
  await page.close();
}
// the IBM PC page (its own model, not a player device): only the opening path
if (!only.length || only.includes("ibmpc")) {
  const page = await browser.newPage({ viewport: { width: 900, height: 700 } });
  await page.addInitScript(() => localStorage.setItem("ibmpc-hosgeldin", "1"));
  await page.goto(`${BASE}/ibm-pc.html`);
  try {
    await page.waitForFunction(() => window.__pc?.caseAt, null, { timeout: 20000 });
    const errs = await openingPath(page, "ibm");
    bad += errs.length;
    report.push({ id: "ibmpc", errors: errs });
    console.log(`${errs.length ? "FAIL" : "ok  "} ibmpc (opening path)${errs.length ? "\n  " + errs.map((e) => JSON.stringify(e)).join("\n  ") : ""}`);
  } catch (e) { bad++; console.log(`FAIL ibmpc: ${e.message.split("\n")[0]}`); }
  await page.close();
}
await browser.close();
if (process.env.JSON) (await import("node:fs")).writeFileSync(process.env.JSON, JSON.stringify(report, null, 1));
console.log(`\n${report.length} devices, ${bad} problems`);
process.exit(bad ? 1 : 0);
