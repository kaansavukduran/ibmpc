import "./style.css";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { buildPC } from "./pc-model.js";
import { Beam } from "./crt.js";
import { Machine } from "./emulator.js";
import { MISSIONS, PART_INFO } from "./lessons.js";
import { MODIFIER_SC } from "./keyboard-layout.js";

const $ = (s) => document.querySelector(s);
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- renderer / scene ----------
const canvas = $("#scene");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x17181b);
scene.fog = new THREE.Fog(0x17181b, 260, 520);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.55;

const camera = new THREE.PerspectiveCamera(38, 1, 1, 1200);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 25;
controls.maxDistance = 260;
controls.maxPolarAngle = Math.PI * 0.49;

const hemi = new THREE.HemisphereLight(0xfff4e0, 0x2a2018, 0.55);
scene.add(hemi);
const key = new THREE.DirectionalLight(0xfff1dc, 2.1);
key.position.set(70, 120, 90);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = -90; key.shadow.camera.right = 90;
key.shadow.camera.top = 90; key.shadow.camera.bottom = -90;
key.shadow.camera.near = 20; key.shadow.camera.far = 320;
key.shadow.bias = -0.0004;
key.shadow.normalBias = 0.04;
scene.add(key);
const fill = new THREE.DirectionalLight(0xc8d8ff, 0.5);
fill.position.set(-90, 60, 40);
scene.add(fill);
// soft glow the tube throws onto the keyboard and desk
const screenGlow = new THREE.PointLight(0x9fd0ff, 0, 70, 2);
scene.add(screenGlow);

const { root, parts } = buildPC();
scene.add(root);
screenGlow.position.set(-1.4, 31, 22);

// ---------- camera presets ----------
const VIEWS = {
  genel: { pos: [62, 66, 118], target: [0, 14, 6] },
  ekran: { pos: [-1.4, 31, 86], target: [-1.4, 30, 10] },
  klavye: { pos: [-2, 52, 66], target: [-2, 2, 30] },
  ic: { pos: [30, 70, 52], target: [-2, 4, -6] },
  arka: { pos: [-40, 40, -95], target: [0, 10, -20] },
};
let camGoal = null;
function goView(name) {
  const v = VIEWS[name];
  const target = new THREE.Vector3(...v.target);
  const pos = new THREE.Vector3(...v.pos);
  // narrow, tall screens: step back so the whole subject fits across
  const aspect = canvas.clientWidth / canvas.clientHeight;
  if (aspect < 1) pos.sub(target).multiplyScalar(Math.min(1.9, 1 / aspect ** 0.7)).add(target);
  camGoal = { pos, target };
  document.querySelectorAll("[data-view]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.view === name));
}
camera.position.set(...VIEWS.genel.pos);
controls.target.set(...VIEWS.genel.target);
if (innerWidth < 700) document.getElementById("lessons").hidden = false;

function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  // keep the machine centred in the space the lessons panel leaves free
  const panel = document.getElementById("lessons");
  const side = !panel.hidden && w > 900 ? panel.offsetWidth + 20 : 0;
  const below = !panel.hidden && w <= 900 ? panel.offsetHeight + 20 : 0;
  if (side || below) camera.setViewOffset(w + side, h + below, side, below, w, h);
  else camera.clearViewOffset();
  // phones: pull back so the whole machine fits a tall screen
  camera.fov = w < h ? 58 : 38;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(canvas);
resize();

// ---------- machine ----------
const machine = new Machine($("#v86"));
const beam = new Beam(parts.crtMat);
let screenTex = null;
let lastTexW = 0, lastTexH = 0;

const state = {
  on: false,
  diskA: true, // the system disk starts in drive A
  diskB: false,
  caseOpen: false,
  partsSeen: new Set(),
  editSeen: false,
  editClosed: false,
};
machine.diskA = "sistem";
machine.diskB = null;

function setStatus(t) { $("#status").textContent = t; }

async function setPower(on) {
  if (on === state.on) return;
  state.on = on;
  $("#btn-power").setAttribute("aria-pressed", on);
  $("#btn-power").textContent = on ? "Kapat" : "Aç";
  beam.set(false);
  if (on) {
    setStatus("Açılıyor…");
    try {
      await machine.powerOn();
      beam.set(true);
      setStatus(state.diskA ? "Açık · A: diskinden yükleniyor" : "Açık · A: boş, disket yok");
      focusKeyboard();
    } catch (e) {
      state.on = false;
      setStatus("Emülatör başlatılamadı: " + e.message);
    }
  } else {
    machine.powerOff();
    setStatus("Kapalı");
  }
}

machine.addEventListener("status", (e) => setStatus(e.detail));

// ---------- disks and drives ----------
const diskAnim = { A: state.diskA ? 1 : 0, B: 0 }; // 1 = inside the drive
async function toggleDisk(drive) {
  if (drive === "A") {
    state.diskA = !state.diskA;
    if (state.diskA) await machine.insertA("sistem"); else machine.ejectA();
  } else {
    state.diskB = !state.diskB;
    if (state.diskB) await machine.insertB("bos"); else machine.ejectB();
  }
  updateDiskButtons();
}
function updateDiskButtons() {
  $("#btn-diskA").textContent = state.diskA ? "A: çıkar" : "A: tak";
  $("#btn-diskB").textContent = state.diskB ? "B: çıkar" : "B: boş disket tak";
}

// ---------- keyboard: sticky modifiers for clicks on the 3D keys ----------
const held = new Set();
function pressKey(id, animateOnly = false) {
  const k = parts.keys.get(id);
  if (!k) return;
  k.press = 1;
  k.t = performance.now();
  if (animateOnly) return;
  const sc = k.def.sc;
  if (MODIFIER_SC.has(sc)) {
    if (held.has(sc)) { held.delete(sc); machine.sendScancodes([sc | 0x80]); }
    else { held.add(sc); machine.sendScancodes([sc]); }
    renderHeld();
    return;
  }
  machine.sendScancodes([sc, sc | 0x80]);
  if (held.size) {
    machine.sendScancodes([...held].map((s) => s | 0x80));
    held.clear();
    renderHeld();
  }
}
function renderHeld() {
  for (const [, k] of parts.keys) if (MODIFIER_SC.has(k.def.sc)) k.held = held.has(k.def.sc);
}
const codeToKey = new Map();
for (const [id, k] of parts.keys) for (const c of k.def.codes || []) codeToKey.set(c, id);
window.addEventListener("keydown", (e) => {
  const id = codeToKey.get(e.code);
  if (id) { const k = parts.keys.get(id); k.down = true; k.press = 1; }
  if (state.on && ["Tab", "F1", "F3", "F5", "F6", "F7", "F10", "Backspace", "Space"].includes(e.code) && e.target === document.body) e.preventDefault();
});
window.addEventListener("keyup", (e) => {
  const id = codeToKey.get(e.code);
  if (id) parts.keys.get(id).down = false;
});
function focusKeyboard() {
  if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
}

// typing bar (phones and tablets, or anyone who prefers it)
const typeBar = $("#typebar-input");
typeBar.addEventListener("keydown", (e) => {
  e.stopPropagation(); // keep these keys away from the emulator's own listener
  if (e.key === "Enter") {
    e.preventDefault();
    const t = typeBar.value;
    typeBar.value = "";
    machine.typeText(t + "\n");
  }
});
typeBar.addEventListener("keyup", (e) => e.stopPropagation());
$("#typebar-send").addEventListener("click", () => {
  const t = typeBar.value; typeBar.value = "";
  machine.typeText(t + "\n");
});
document.querySelectorAll("[data-sc]").forEach((b) => b.addEventListener("click", () => {
  const codes = b.dataset.sc.split(",").map((x) => parseInt(x, 16));
  machine.sendScancodes(codes);
}));

// ---------- picking ----------
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
let downAt = null;
function pick(ev) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hits = ray.intersectObject(root, true);
  for (const h of hits) {
    if (!h.object.visible) continue;
    const d = h.object.userData;
    if (d.key || d.action || d.part) return d;
    return null;
  }
  return null;
}
canvas.addEventListener("pointerdown", (e) => { downAt = [e.clientX, e.clientY]; });
canvas.addEventListener("pointerup", (e) => {
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;
  const d = pick(e);
  if (!d) { hideInfo(); return; }
  if (d.key) { pressKey(d.key); return; }
  if (d.action === "power") { setPower(!state.on); showInfo("power"); return; }
  if (d.action === "diskA" || (d.action === "driveA")) { toggleDisk("A"); showInfo(d.part === "disk" ? "disk" : "driveA"); return; }
  if (d.action === "diskB" || (d.action === "driveB")) { toggleDisk("B"); showInfo(d.part === "disk" ? "disk" : "driveB"); return; }
  if (d.part) showInfo(d.part);
});
const tip = $("#tip");
canvas.addEventListener("pointermove", (e) => {
  if (e.buttons) { tip.hidden = true; return; }
  const d = pick(e);
  const name = d?.key ? null : d?.part && PART_INFO[d.part]?.[0];
  canvas.style.cursor = d ? "pointer" : "grab";
  if (name) {
    tip.hidden = false;
    tip.textContent = name;
    tip.style.left = e.clientX + 14 + "px";
    tip.style.top = e.clientY + 12 + "px";
  } else tip.hidden = true;
});
canvas.addEventListener("pointerleave", () => { tip.hidden = true; });

const INTERIOR = new Set(["cpu", "fpu", "rom", "ram", "support", "crystal", "dipsw", "slots", "cga", "fdc", "psu", "speaker", "driveA", "driveB"]);
function showInfo(part) {
  const info = PART_INFO[part];
  if (!info) return;
  $("#info-title").textContent = info[0];
  $("#info-body").textContent = info[1];
  $("#info").hidden = false;
  if (state.caseOpen && INTERIOR.has(part)) state.partsSeen.add(part);
}
function hideInfo() { $("#info").hidden = true; }
$("#info-close").addEventListener("click", hideInfo);

// ---------- case open / close ----------
let caseT = 0; // 0 closed .. 1 open
function setCase(open) {
  state.caseOpen = open;
  $("#btn-case").textContent = open ? "Kasayı kapat" : "Kasayı aç";
  $("#btn-case").setAttribute("aria-pressed", open);
  goView(open ? "ic" : "genel");
}

// ---------- toolbar ----------
$("#btn-power").addEventListener("click", () => setPower(!state.on));
$("#btn-case").addEventListener("click", () => setCase(!state.caseOpen));
$("#btn-diskA").addEventListener("click", () => toggleDisk("A"));
$("#btn-diskB").addEventListener("click", () => toggleDisk("B"));
document.querySelectorAll("[data-view]").forEach((b) => b.addEventListener("click", () => goView(b.dataset.view)));
$("#btn-lessons").addEventListener("click", () => {
  const p = $("#lessons");
  p.hidden = !p.hidden;
  $("#btn-lessons").setAttribute("aria-pressed", !p.hidden);
  resize();
});
$("#img-input").addEventListener("change", async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  const buf = await f.arrayBuffer();
  state.diskA = true;
  await machine.insertA("kendi", buf);
  updateDiskButtons();
  setStatus(`A: ${f.name} takıldı. Bu diskten açmak için kapatıp aç.`);
});
$("#btn-save").addEventListener("click", () => {
  const blob = machine.saveDisk("A");
  if (!blob) { setStatus("Önce bilgisayarı aç."); return; }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "disket-a.img";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
});
updateDiskButtons();

// ---------- lessons ----------
const LS = "ibmpc-ders-v1";
const done = new Set(JSON.parse(localStorage.getItem(LS) || "[]"));
let current = MISSIONS.findIndex((m) => !done.has(m.id));
if (current < 0) current = MISSIONS.length - 1;

function renderLessons() {
  const list = $("#mission-list");
  list.innerHTML = "";
  MISSIONS.forEach((m, i) => {
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.className = "mission-tab";
    b.setAttribute("aria-current", i === current);
    b.innerHTML = `<span class="mark">${done.has(m.id) ? "✓" : i + 1}</span><span>${m.title}</span>`;
    b.addEventListener("click", () => { current = i; renderLessons(); });
    li.append(b);
    list.append(li);
  });
  const m = MISSIONS[current];
  const d = $("#mission");
  d.innerHTML = `
    <h2>${current + 1}. ${m.title}${done.has(m.id) ? ' <span class="ok">tamam</span>' : ""}</h2>
    <p class="why">${m.why}</p>
    <ol class="steps">${m.steps.map((s) => `<li>${s}</li>`).join("")}</ol>
    ${m.commands ? `<div class="assist"><span>Benim yerime yaz:</span>${m.commands.map((c) => `<button class="cmd" data-cmd="${c.replace(/"/g, "&quot;")}">${c.replace(/</g, "&lt;")}</button>`).join("")}</div>` : ""}
    <p class="check">${done.has(m.id) ? "✓ Bu görev tamamlandı." : "Görev, ekrandaki sonucu görünce kendiliğinden tamamlanır."}</p>
    <div class="nav"><button id="prev" ${current === 0 ? "disabled" : ""}>Önceki</button><button id="next" ${current === MISSIONS.length - 1 ? "disabled" : ""}>Sonraki</button></div>`;
  d.querySelectorAll(".cmd").forEach((b) => b.addEventListener("click", () => {
    if (!state.on) { setStatus("Önce bilgisayarı aç (kırmızı şalter)."); return; }
    machine.typeText(b.dataset.cmd + "\n", 70);
  }));
  $("#prev").addEventListener("click", () => { current--; renderLessons(); });
  $("#next").addEventListener("click", () => { current++; renderLessons(); });
  $("#progress-bar").style.width = `${(done.size / MISSIONS.length) * 100}%`;
  $("#progress-text").textContent = `${done.size} / ${MISSIONS.length}`;
}
renderLessons();
$("#btn-reset").addEventListener("click", () => {
  done.clear(); localStorage.removeItem(LS); current = 0; renderLessons();
});

setInterval(() => {
  const lines = machine.screenLines();
  // EDIT counts once its screen was seen and then the prompt came back
  const editOpen = lines.some((l) => /FreeDOS Edit/.test(l));
  if (editOpen) { state.editSeen = true; state.editClosed = false; }
  else if (state.editSeen) state.editClosed = true;
  let changed = false;
  for (const m of MISSIONS) {
    if (done.has(m.id)) continue;
    try {
      if (m.check({ lines, state })) { done.add(m.id); changed = true; toast(`✓ ${m.title}`); }
    } catch { /* a check never breaks the page */ }
  }
  if (changed) {
    localStorage.setItem(LS, JSON.stringify([...done]));
    if (done.has(MISSIONS[current].id)) {
      const next = MISSIONS.findIndex((m) => !done.has(m.id));
      if (next >= 0) current = next;
    }
    renderLessons();
  }
}, 400);

function toast(t) {
  const el = $("#toast");
  el.textContent = t;
  el.hidden = false;
  clearTimeout(toast.h);
  toast.h = setTimeout(() => { el.hidden = true; }, 2600);
}

// ---------- frame loop ----------
let lastT = performance.now();
const follow = (cur, goal, rate, dt) => cur + (goal - cur) * (1 - Math.exp(-rate * dt));
const monHome = parts.monitor.position.clone();
const coverHome = parts.cover.position.clone();
let texTimer = 0;

function frame() {
  const nowT = performance.now();
  const dt = Math.min((nowT - lastT) / 1000, 0.05);
  lastT = nowT;
  const r = reduced ? 1e3 : 1;

  // camera glide
  if (camGoal) {
    camera.position.x = follow(camera.position.x, camGoal.pos.x, 4 * r, dt);
    camera.position.y = follow(camera.position.y, camGoal.pos.y, 4 * r, dt);
    camera.position.z = follow(camera.position.z, camGoal.pos.z, 4 * r, dt);
    controls.target.lerp(camGoal.target, 1 - Math.exp(-4 * r * dt));
    if (camera.position.distanceTo(camGoal.pos) < 0.3) camGoal = null;
  }
  controls.update();

  // case: the monitor slides aside first, then the cover lifts and moves back
  caseT = follow(caseT, state.caseOpen ? 1 : 0, 2.6 * r, dt);
  const a = Math.min(caseT / 0.5, 1), b = Math.max((caseT - 0.45) / 0.55, 0);
  parts.monitor.position.set(monHome.x - 62 * a, monHome.y - (monHome.y) * a + Math.sin(a * Math.PI) * 8, monHome.z + 4 * a);
  // lift straight up, carry to the right and set it down on the desk
  const lift = Math.min(b / 0.35, 1), carry = Math.max((b - 0.3) / 0.7, 0);
  parts.cover.position.set(coverHome.x + 76 * carry, coverHome.y + 24 * lift - (24 + parts.unit.position.y) * carry * carry, coverHome.z + 4 * carry);
  parts.monCables.visible = caseT < 0.02;

  // power rocker
  parts.powerRocker.rotation.z = follow(parts.powerRocker.rotation.z, state.on ? 0.22 : -0.22, 14, dt);

  // floppies: into the slot, lever turns down when a disk is in
  for (const [i, D] of [["A", 0], ["B", 1]].map(([d, i]) => [i, d])) {
    const inside = D === "A" ? state.diskA : state.diskB;
    diskAnim[D] = follow(diskAnim[D], inside ? 1 : 0, 3.2 * r, dt);
    const disk = D === "A" ? parts.diskA : parts.diskB;
    const home = parts.diskHome[D];
    const t = diskAnim[D];
    const slot = new THREE.Vector3(parts.driveX[i], parts.unit.position.y + 7.6 + 1.25, parts.unit.position.z + 20.5 + 8);
    const p1 = Math.min(t / 0.6, 1), p2 = Math.max((t - 0.6) / 0.4, 0);
    // fly from the desk to stand in front of the slot, then slide in
    disk.position.set(
      home.x + (slot.x - home.x) * p1,
      home.y + (slot.y - home.y) * p1 + Math.sin(p1 * Math.PI) * 12,
      home.z + (slot.z - home.z) * p1 - 14 * p2,
    );
    disk.rotation.y = (D === "A" ? home.rA : home.rB) * (1 - p1);
    disk.rotation.x = 0;
    disk.visible = t < 0.985;
    const drv = parts.drives[i];
    drv.lever.rotation.z = follow(drv.lever.rotation.z, inside && t > 0.9 ? Math.PI / 2 : 0, 10, dt);
  }

  // drive LEDs follow the motor-enable bits of the floppy controller (DOR bits 4 and 5)
  let dor = 0;
  try { dor = state.on ? machine.emu?.v86?.cpu?.devices?.fdc?.dor ?? 0 : 0; } catch { dor = 0; }
  parts.drives.forEach((drv, i) => {
    const lit = (dor >> (4 + i)) & 1;
    drv.led.material.emissive.setHex(lit ? 0xff2a10 : 0x000000);
    drv.led.material.emissiveIntensity = lit ? 2.2 : 0;
  });
  parts.monitorLed.material.emissive.setHex(state.on ? 0x2aff55 : 0);
  parts.monitorLed.material.emissiveIntensity = state.on ? 1.8 : 0;

  // keys
  const now = performance.now();
  for (const [, k] of parts.keys) {
    const goal = k.down || k.held || (k.t && now - k.t < 110) ? 1 : 0;
    k.press = follow(k.press, goal, 30, dt);
    k.group.position.y = k.baseY - 0.42 * k.press;
  }

  // screen texture from the emulator canvas (30 fps is plenty for a CRT)
  beam.update(dt);
  texTimer += dt;
  if (state.on && texTimer > 1 / 30) {
    texTimer = 0;
    const src = $("#v86 canvas");
    if (src && src.width > 0 && src.height > 0) {
      if (!screenTex || src.width !== lastTexW || src.height !== lastTexH) {
        screenTex?.dispose();
        screenTex = new THREE.CanvasTexture(src);
        screenTex.colorSpace = THREE.SRGBColorSpace;
        screenTex.minFilter = THREE.LinearFilter;
        screenTex.generateMipmaps = false;
        lastTexW = src.width; lastTexH = src.height;
        parts.crtMat.uniforms.map.value = screenTex;
        parts.crtMat.uniforms.uHasMap.value = 1;
        parts.crtMat.uniforms.uSize.value.set(src.width, src.height);
      }
      screenTex.needsUpdate = true;
    }
  }
  screenGlow.position.copy(parts.crt.getWorldPosition(new THREE.Vector3())).add(new THREE.Vector3(0, 0, 6));
  screenGlow.intensity = 900 * parts.crtMat.uniforms.uBright.value;

  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
goView("genel");

// expose for tests
window.__pc = { machine, state, setPower, toggleDisk, setCase, done };
