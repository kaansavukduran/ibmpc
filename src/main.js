import { partStudy, studyToggle } from "./museum/part-study.js";
import { partView } from "./museum/tour-camera.js";
import "./style.css";
import { practice } from "./museum/live/practice.js";
import { mountDesk } from "./museum/desk.js";
import * as THREE from "three";
import { onTheme, cssVar, themeButton } from "./shared/theme.ts";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { buildPC } from "./pc-model.js";
import { Beam } from "./crt.js";
import { Machine } from "./emulator.js";
import { PART_INFO as INFO_TR } from "./lessons.js";
import { initTutor } from "./tutor.js";
import { hardware, extraParts } from "./tour.js";
import { lang, setLang } from "./shared/lang.ts";
import { mountSteps } from "./museum/chronology.js";
import { localizeDesk } from "./desk-en.js";
import { installKeyboard, installLiveInput } from "./input.js";
import { MODIFIER_SC } from "./keyboard-layout.js";

const $ = (s) => document.querySelector(s);
const en = lang === "en";
const { TOUR, REMOVABLE } = hardware(lang);
mountSteps("ibmpc");
const PART_INFO = en ? localizeDesk(TOUR) : { ...INFO_TR };
for (const [id, labels] of Object.entries(extraParts)) {
  PART_INFO[id] ??= [labels[+en], labels[2 + +en]];
}
$("#btn-lang").addEventListener("click", async () => {
  await machine.persist();
  setLang(en ? "tr" : "en");
});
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
scene.fog = new THREE.Fog(0xd9d2be, 260, 520);
onTheme(() => { const c = cssVar("--scene-bg", "#1D1C19"); scene.background = new THREE.Color(c); scene.fog.color.set(c); });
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
  camGoal = { pos, target, t0: performance.now() };
  document.querySelectorAll("[data-view]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.view === name));
}
camera.position.set(...VIEWS.genel.pos);
controls.target.set(...VIEWS.genel.target);

function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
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
  monitorOn: false, // the 5153 has its own switch; learners turn it on first
  clicked: new Set(),
  rebooted: false,
  rebootReq: 0,
};
machine.diskA = "sistem";
machine.diskB = null;

function setStatus(t) { $("#status").textContent = t; }

function updateBeam() {
  beam.set(state.on && state.monitorOn && !deadBoot && !partOut("cga"));
  // no display card: the sharp 2D picture goes dark too
  document.body.classList.toggle("nosignal", state.on && (deadBoot || partOut("cga")));
}
function setMonitor(on) {
  state.monitorOn = on;
  $("#btn-monitor").setAttribute("aria-pressed", on);
  updateBeam();
  if (state.on) setStatus(on ? (en ? "On · monitor on" : "Açık · monitör açıldı") : (en ? "On · monitor off, PC still running" : "Açık · monitör kapalı (PC çalışmaya devam ediyor)"));
  else if (on) setStatus((en ? "Monitor on · press the red PC switch" : "Monitör açık · şimdi PC'nin kırmızı şalterine bas"));
}
async function setPower(on) {
  if (on === state.on || machine.booting) return;
  if (on && partOut("psu")) {
    setStatus((en ? "Power supply missing" : "Güç kaynağı takılı değil"));
    toast(REMOVABLE.psu.out);
    return;
  }
  // no CPU, no BIOS or no memory: the fan turns, nothing else happens
  const dead = on && ["cpu", "rom", "ram"].find(partOut);
  if (dead) {
    state.on = true; deadBoot = true;
    document.body.classList.add("on");
    $("#btn-power").setAttribute("aria-pressed", true);
    $("#btn-power").textContent = (en ? "Turn off" : "Kapat");
    updateBeam();
    setStatus((en ? "Power on · missing component" : "Açık ama çalışmıyor: bir parça eksik"));
    toast(REMOVABLE[dead].out);
    return;
  }
  if (!on && deadBoot) {
    state.on = false; deadBoot = false; updateBeam();
    document.body.classList.remove("on");
    $("#btn-power").setAttribute("aria-pressed", false);
    $("#btn-power").textContent = (en ? "Turn on" : "Aç");
    setStatus((en ? "Off" : "Kapalı"));
    return;
  }
  // drive or controller missing: the system disk cannot be read
  if (on) {
    const noDrive = partOut("fdc") || partOut("driveA");
    if (partOut("fdc") && machine.diskB) machine.ejectB();
    else if (!partOut("fdc") && state.diskB && !machine.diskB) await machine.insertB();
    if (noDrive && machine.diskA) machine.ejectA();
    else if (!noDrive && state.diskA && !machine.diskA) await machine.insertA("sistem");
  }
  state.on = on;
  document.body.classList.toggle("on", on);
  $("#btn-power").setAttribute("aria-pressed", on);
  $("#btn-power").textContent = on ? (en ? "Turn off" : "Kapat") : (en ? "Turn on" : "Aç");
  beam.set(false);
  if (on) {
    setStatus((en ? "Starting…" : "Açılıyor…"));
    try {
      await machine.powerOn();
      updateBeam();
      const miss = ["cga", "fdc", "driveA", "speaker"].find(partOut);
      if (miss) {
        toast(REMOVABLE[miss].out);
        setStatus({ cga: (en ? "No video · adapter missing" : "Açık · görüntü yok: ekran kartı eksik"), fdc: (en ? "Disk unreadable · adapter missing" : "Açık · disket okunamıyor: disket kartı eksik"),
          driveA: (en ? "Disk unreadable · drive A missing" : "Açık · disket okunamıyor: A: sürücüsü eksik"), speaker: (en ? "No sound · speaker missing" : "Açık · ses yok: hoparlör eksik") }[miss]);
      } else setStatus(!state.monitorOn ? (en ? "On · press the monitor button at bottom right" : "Açık · ama monitör kapalı: monitörün sağ alttaki düğmesine bas")
        : state.diskA ? (en ? "On · booting from A" : "Açık · A: diskinden yükleniyor") : (en ? "On · drive A empty" : "Açık · A: boş, disket yok"));
      focusKeyboard();
    } catch (e) {
      state.on = false;
      setStatus((en ? "Emulator failed to start · " : "Emülatör başlatılamadı: ") + e.message);
    }
  } else {
    machine.powerOff();
    setStatus((en ? "Off" : "Kapalı"));
  }
}

machine.addEventListener("status", (e) => setStatus(e.detail));

// ---------- disks and drives ----------
const diskAnim = { A: state.diskA ? 1 : 0, B: 0 }; // 1 = inside the drive
async function toggleDisk(drive) {
  if (partOut("fdc") || (drive === "A" && partOut("driveA"))) {
    toast(REMOVABLE[partOut("fdc") ? "fdc" : "driveA"].out);
    return;
  }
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
  $("#btn-diskA").textContent = state.diskA ? (en ? "Eject A" : "A: çıkar") : (en ? "Insert A" : "A: tak");
  $("#btn-diskB").textContent = state.diskB ? (en ? "Eject B" : "B: çıkar") : (en ? "Insert blank B" : "B: boş disket tak");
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
  if (sc === 0x1c) tutor.track.enter();
  else if (sc === 0x0e) tutor.track.backspace();
  else if (sc === 0x39) tutor.track.char(" ");
  else if (k.def.label.length === 1 && !held.has(0x1d) && !held.has(0x38)) tutor.track.char(held.has(0x2a) || held.has(0x36) ? shiftOf(k.def.label) : k.def.label);
  if (held.size) {
    machine.sendScancodes([...held].map((s) => s | 0x80));
    held.clear();
    renderHeld();
  }
}
const SHIFTED = { 1: "!", 2: "@", 3: "#", 4: "$", 5: "%", 6: "^", 7: "&", 8: "*", 9: "(", 0: ")", "-": "_", "=": "+", "[": "{", "]": "}", ";": ":", "'": '"', "`": "~", "\\": "|", ",": "<", ".": ">", "/": "?" };
const shiftOf = (c) => SHIFTED[c] || c;
function renderHeld() {
  for (const [, k] of parts.keys) if (MODIFIER_SC.has(k.def.sc)) k.held = held.has(k.def.sc);
}
const codeToKey = new Map();
for (const [id, k] of parts.keys) for (const c of k.def.codes || []) codeToKey.set(c, id);
function keyVisual(code, down) {
  const id = codeToKey.get(code);
  if (!id) return;
  const k = parts.keys.get(id);
  k.down = down;
  if (down) k.press = 1;
}
function focusKeyboard() {
  if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
}
window.addEventListener("blur", () => { for (const [, k] of parts.keys) k.down = false; });

// Ctrl+Alt+Del from any source (own keyboard, 3D keys, button) marks a reboot request
const mods = new Set();
const rawSend = machine.sendScancodes.bind(machine);
machine.sendScancodes = (codes) => {
  for (const c of codes) {
    if (c === 0x1d || c === 0x38) mods.add(c);
    else if (c === 0x9d) mods.delete(0x1d);
    else if (c === 0xb8) mods.delete(0x38);
    else if (c === 0x53 && mods.has(0x1d) && mods.has(0x38)) { state.rebootReq = Date.now(); state.rebooted = false; machine.clearGrid(); }
  }
  rawSend(codes);
};

// typing bar: on phones it is the keyboard (each letter goes in live)
const typeBar = $("#typebar-input");
document.querySelectorAll("[data-sc]").forEach((b) => b.addEventListener("click", () => {
  if (!state.on) { toast((en ? "Turn on the PC first" : "Önce bilgisayarı aç")); return; }
  const codes = b.dataset.sc.split(",").map((x) => parseInt(x, 16));
  machine.sendScancodes(codes);
  if (b.dataset.sc === "3d,bd") tutor.track.recall();
  if (b.dataset.sc.startsWith("1d,2e") || b.dataset.sc === "01,81") tutor.track.clear();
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
canvas.addEventListener("pointerdown", (e) => { downAt = [e.clientX, e.clientY]; camGoal = null; });
function activate(d) {
  if (d.key) { pressKey(d.key); return; }
  if (d.look) { state.clicked.add(d.part); showInfo(d.part); return; }
  if (d.part) state.clicked.add(d.part);
  if (d.action) state.clicked.add(d.action);
  if (d.action === "power") { setPower(!state.on); showInfo("power"); return; }
  if (d.action === "monitorPower") { setMonitor(!state.monitorOn); showInfo("monitorPower"); return; }
  if (d.action === "diskA" || (d.action === "driveA")) { toggleDisk("A"); showInfo(d.part === "disk" ? "disk" : "driveA"); return; }
  if (d.action === "diskB" || (d.action === "driveB")) { toggleDisk("B"); showInfo(d.part === "disk" ? "disk" : "driveB"); return; }
  if (d.screen && state.on) { enterUse(true); return; }
  if (d.part) showInfo(d.part);
}
canvas.addEventListener("pointerup", (e) => {
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;
  const d = pick(e);
  if (!d) { hideInfo(); return; }
  activate(d);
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
  clearTimeout(showInfo.h);
  showInfo.h = setTimeout(hideInfo, 7000);
  if (state.caseOpen && INTERIOR.has(part)) state.partsSeen.add(part);
}
function hideInfo() { $("#info").hidden = true; }
$("#info-close").addEventListener("click", hideInfo);

// ---------- case open / close ----------
let caseT = 0; // 0 closed .. 1 open
function setCase(open) {
  state.caseOpen = open;
  $("#btn-inside").textContent = open ? (en ? "Close case" : "Kasayı kapat") : (en ? "Open case" : "İçini aç");
  $("#btn-inside").setAttribute("aria-pressed", open);
  if (!open && tourOn) { endTour(false); }
  goView(open ? "ic" : "genel");
}

// ---------- toolbar ----------
// toolbar shortcut: like a real desk where the monitor switch is left on, both come up
$("#btn-power").addEventListener("click", () => { if (!state.on && !state.monitorOn) setMonitor(true); setPower(!state.on); });
$("#btn-monitor").addEventListener("click", () => setMonitor(!state.monitorOn));
$("#btn-diskA").addEventListener("click", () => toggleDisk("A"));
$("#btn-diskB").addEventListener("click", () => toggleDisk("B"));
document.querySelectorAll("[data-view]").forEach((b) => b.addEventListener("click", () => goView(b.dataset.view)));
function openPanel(tab) {
  const p = $("#lessons");
  p.hidden = false;
  if (tab) document.querySelector(`[data-tab="${tab}"]`)?.click();
  $("#btn-lessons").setAttribute("aria-pressed", true);
  resize();
}
function closePanel() {
  $("#lessons").hidden = true;
  $("#btn-lessons").setAttribute("aria-pressed", false);
  resize();
}
$("#btn-lessons").addEventListener("click", () => ($("#lessons").hidden ? openPanel("icerik") : closePanel()));
$("#lessons-close").addEventListener("click", closePanel);
// picking a lesson from the list: close the list, the card at the bottom takes over
$("#tab-icerik").addEventListener("click", (e) => { if (e.target.closest("[data-jump]")) closePanel(); });
// the "Diğer" menu closes once something in it was used
document.querySelectorAll(".menu button").forEach((b) => b.addEventListener("click", () => { b.closest("details").open = false; }));
$("#btn-keys").addEventListener("click", () => {
  const sp = $(".special");
  sp.hidden = !sp.hidden;
  $("#btn-keys").setAttribute("aria-pressed", !sp.hidden);
});
$("#img-input").addEventListener("change", async (e) => {
  const f = e.target.files[0];
  if (!f || partOut("driveA") || partOut("fdc")) return;
  const buf = await f.arrayBuffer();
  state.diskA = true;
  await machine.insertA("kendi", buf);
  updateDiskButtons();
  setStatus(`A: ${f.name}${en ? " inserted. Restart to boot this disk." : " takıldı. Bu diskten açmak için kapatıp aç."}`);
});
$("#btn-save").addEventListener("click", () => {
  const blob = machine.saveDisk("A");
  if (!blob) { toast((en ? "Turn on the PC first" : "Önce bilgisayarı aç")); return; }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "disket-a.img";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
});
updateDiskButtons();

// ---------- the course ----------
$("#typebar-enter").addEventListener("click", () => {
  if (!state.on) { toast((en ? "Turn on the PC first" : "Önce bilgisayarı aç")); return; }
  machine.sendScancodes([0x1c, 0x9c]);
  tutor.track.enter();
  typeBar.value = "";
});

setInterval(() => {
  const lines = machine.screenLines();
  // EDIT counts once its screen was seen and then the prompt came back
  const editOpen = lines.some((l) => /FreeDOS Edit|File\s+Edit\s+Search/.test(l));
  if (editOpen) { state.editSeen = true; state.editClosed = false; }
  else if (state.editSeen && lines.some((l) => /^[A-Z]>/.test(l))) state.editClosed = true;
  // a reboot is done when the BIOS shows up again after Ctrl+Alt+Del
  if (state.rebootReq && !state.rebooted && lines.some((l) => /Booting from|SeaBIOS/i.test(l))) state.rebooted = true;
  if(free.active){
    if(listDisk && state.on && machine.diskA==="sistem" && /^[A-Z]>$/.test(lines.filter(Boolean).at(-1)||"")){
      listDisk=false;
      setStatus(en?"DOS · Listing files on the disk":"DOS · Disketteki dosyalar");
      machine.typeText("dir\n",60);
    }
    return;
  }
  if($("#guide").inert)return;
  tutor.tick(lines);
  const ready = lines.some((l) => /^[A-Z]>/.test(l));
  if (ready && !wasReady) tutor.stepNow && onStep(tutor.stepNow());
  wasReady = ready;
}, 400);
let wasReady = false;

// ---------- 3D pointer: shows where to click ----------
const marker = new THREE.Group();
{
  const mat = new THREE.MeshBasicMaterial({ color: 0xffcf4a, transparent: true, opacity: 0.95, depthTest: false });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.8, 4.6, 24), mat);
  cone.rotation.x = Math.PI; // tip down
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.28, 8, 32), mat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -4.2;
  marker.add(cone, ring);
  marker.renderOrder = 10;
  marker.traverse((o) => { o.renderOrder = 10; });
}
marker.visible = false;
scene.add(marker);
let markerName = null;
const box = new THREE.Box3();
function targetObject(name) {
  switch (name) {
    case "power": return parts.powerRocker;
    case "driveA": case "lookDrive": return parts.drives[0].group;
    case "lookDisk": return state.diskB ? parts.diskA : parts.diskB;
    case "driveB": return parts.drives[1].group;
    case "diskA": return state.diskA ? parts.drives[0].group : parts.diskA;
    case "diskB": return state.diskB ? parts.drives[1].group : parts.diskB;
    case "screen": case "monitor": return parts.crt;
    case "monitorPower": return parts.monitorPower;
    case "keyboard": return parts.keyboard;
    case "unit": return parts.unit;
    default: return name?.startsWith("part:") ? partObject(name.slice(5)) : null;
  }
}
// first (outermost) object tagged with a part name
const partObjects = new Map();
root.traverse((o) => { const p = o.userData.part; if (p && !partObjects.has(p)) partObjects.set(p, o); });
const partObject = (p) => partObjects.get(p) || null;

// ---------- taking parts out and putting them back ----------
const removed = new Map(); // part -> { obj, home, desk, t, out }
function partOut(name) { return removed.get(name)?.out === true; }
function setPartOut(name, out) {
  if (state.on) { toast((en ? "Turn off the PC before removing parts." : "Önce bilgisayarı kapat: açıkken parça sökülmez.")); return; }
  const obj = partObject(name);
  if (!obj || !Object.hasOwn(REMOVABLE, name)) return;
  let r = removed.get(name);
  if (!r) {
    obj.updateWorldMatrix(true, true);
    const b = new THREE.Box3().setFromObject(obj);
    const wp = obj.getWorldPosition(new THREE.Vector3());
    const [x, z] = REMOVABLE[name].spot;
    const deskWorld = new THREE.Vector3(x, wp.y - b.min.y + 0.3, z);
    r = { obj, home: obj.position.clone(), desk: obj.parent.worldToLocal(deskWorld), t: 0, out };
    removed.set(name, r);
  }
  if(tourOn&&TOUR[tourI].part===name)studyButton.show(null);
  r.out = out;
  if (tourOn && TOUR[tourI].part===name) frameTourPart();
  toast(out ? `${TOUR.find((x) => x.part === name)?.name || name}${en ? " removed" : " söküldü"}` : (en ? "Refitted" : "Yerine takıldı"));
  // Disconnect the bundles before their endpoints leave the case.
  partObject("ribbon").visible = !partOut("fdc") && !partOut("driveA");
  partObject("leads").visible = !partOut("psu") && !partOut("driveA");
}
function updateParts(dt, rate) {
  for (const [id, r] of removed) {
    r.t = follow(r.t, r.out ? 1 : 0, 1.8 * rate, dt);
    if (!r.out && r.t<0.001) {
      r.obj.position.copy(r.home);
      removed.delete(id);
      if (tourOn && TOUR[tourI].part===id) frameTourPart();
      continue;
    }
    if (id === "driveA") {
      // Clear the front rails before travelling to the desk.
      const slide = Math.min(1, r.t / 0.4);
      const carry = Math.max(0, (r.t - 0.4) / 0.6);
      r.obj.position.lerpVectors(r.home, r.desk, carry);
      r.obj.position.z += 24 * slide * (1 - carry);
      r.obj.position.y += 15 * Math.sin(carry * Math.PI);
      continue;
    }
    const lift = 22;
    const p1 = Math.min(r.t / 0.3, 1), p2 = Math.min(Math.max((r.t - 0.3) / 0.5, 0), 1), p3 = Math.max((r.t - 0.8) / 0.2, 0);
    const top = r.home.y + lift;
    r.obj.position.set(
      r.home.x + (r.desk.x - r.home.x) * p2,
      p3 > 0 ? top + (r.desk.y - top) * p3 : r.home.y + lift * p1,
      r.home.z + (r.desk.z - r.home.z) * p2,
    );
  }
}

let deadBoot = false;
$("#btn-putback").addEventListener("click", () => {
  if (state.on) { toast((en ? "Turn off the PC first" : "Önce bilgisayarı kapat")); return; }
  for (const [n, r] of removed) if (r.out) setPartOut(n, false);
  if (tourOn) renderTour();
});
// bounds of a part; falls back to a small box around its position if three.js finds none
function fitBox(obj) {
  obj.updateWorldMatrix(true, true);
  box.setFromObject(obj);
  if (box.isEmpty() || !Number.isFinite(box.min.x)) {
    const p = obj.getWorldPosition(new THREE.Vector3());
    box.setFromCenterAndSize(p, new THREE.Vector3(10, 2, 8));
  }
  return box;
}
function setTarget(name, focus = false) {
  markerName = name;
  if (!focus || !name || useMode) return;
  if (name === "screen" || name === "monitor") { goView("ekran"); return; }
  if (name === "keyboard") { goView("klavye"); return; }
  const obj = targetObject(name);
  if (!obj) return;
  const c = fitBox(obj).getCenter(new THREE.Vector3());
  const off = name === "power" ? new THREE.Vector3(70, 22, 30)
    : name.startsWith("part:") ? new THREE.Vector3(14, 44, 36) : new THREE.Vector3(26, 34, 70);
  camGoal = { pos: c.clone().add(off), target: c, t0: performance.now() };
}
const pointer = $("#pointer");
const TARGET_HIT = {
  power: { action: "power", part: "power" },
  monitorPower: { action: "monitorPower", part: "monitorPower" },
  driveA: { action: "driveA" },
  driveB: { action: "driveB" },
  diskA: { action: "diskA", part: "disk" },
  diskB: { action: "diskB", part: "disk" },
  monitor: { part: "crt" },
  lookDrive: { part: "driveA", look: true },
  lookDisk: { part: "disk", look: true },
  screen: { part: "crt", screen: true },
};
pointer.addEventListener("click", () => {
  if (tourOn) { const m = $("#tour details"); if (m) m.open = !m.open; return; }
  const d = TARGET_HIT[markerName]; if (d) activate(d);
});
const touch = matchMedia("(pointer: coarse)").matches;
const pv = new THREE.Vector3();
function updateMarker() {
  marker.visible = false;
  const obj = markerName && targetObject(markerName);
  if (!obj || useMode || document.body.classList.contains("sharp")) { pointer.hidden = true; return; }
  fitBox(obj);
  const c = box.getCenter(pv);
  if (markerName === "power") pv.set(box.max.x, c.y + 1, c.z);
  else pv.set(c.x, box.max.y + 0.5, c.z);
  pv.project(camera);
  if (pv.z > 1 || Math.abs(pv.x) > 1.05 || Math.abs(pv.y) > 1.05) { pointer.hidden = true; return; }
  const r = canvas.getBoundingClientRect();
  pointer.hidden = false;
  pointer.firstChild.textContent = markerName.startsWith("part:") ? tourLabel() : markerName === "screen" ? (en ? "Look at the screen" : "Ekrana bak") : touch ? (en ? "Tap here" : "Buraya dokun") : (en ? "Click here" : "Buraya tıkla");
  pointer.style.left = r.left + ((pv.x + 1) / 2) * r.width + "px";
  pointer.style.top = r.top + ((1 - pv.y) / 2) * r.height + "px";
}

// ---------- usage mode: close to the screen, only the guide line left ----------
let useMode = false;
let panelWasOpen = false;
function enterUse(on) {
  if (on === useMode) return;
  useMode = on;
  document.body.classList.toggle("use", on);
  $("#btn-use").setAttribute("aria-pressed", on);
  $("#btn-use").textContent = on ? (en ? "Step back" : "Geri çekil") : (en ? "Zoom to screen" : "Ekrana yaklaş");
  const p = $("#lessons");
  if (on) { panelWasOpen = !p.hidden; p.hidden = true; }
  else p.hidden = !panelWasOpen;
  $("#btn-lessons").setAttribute("aria-pressed", !p.hidden);
  resize();
  goView(on ? "ekran" : "genel");
  // small screens: the 3D tube is too small to read, show the sharp picture
  if (innerWidth < 700) setSharp(on);
  if (on && matchMedia("(pointer: coarse)").matches) typeBar.focus();
  else focusKeyboard();
}
$("#btn-use").addEventListener("click", () => enterUse(!useMode));
canvas.addEventListener("dblclick", (e) => { if (pick(e)?.screen) enterUse(true); });

// sharp screen: the emulator's own picture, pixel for pixel, on top of the scene
function setSharp(on) {
  document.body.classList.toggle("sharp", on);
  $("#btn-sharp").setAttribute("aria-pressed", on);
}
$("#btn-sharp").addEventListener("click", () => setSharp(!document.body.classList.contains("sharp")));
$("#v86").addEventListener("click", () => {
  if (matchMedia("(pointer: coarse)").matches) typeBar.focus();
  else focusKeyboard();
});

// ---------- disks survive page reloads ----------
setInterval(() => { if (state.on) machine.persist(); }, 30000);
document.addEventListener("visibilitychange", () => { if (document.hidden && state.on) machine.persist(); });
addEventListener("pagehide", () => { if (state.on) machine.persist(); });
$("#btn-wipe").addEventListener("click", async () => {
  if (!confirm((en ? "Discard all disk changes? The PC will turn off and restore the original disks." : "Disketlerdeki tüm değişikliklerin silinsin mi? Bilgisayar kapanır, disketler ilk hâline döner."))) return;
  await machine.resetDisks();
  state.on = false;
  document.body.classList.remove("on");
  beam.set(false);
  $("#btn-power").setAttribute("aria-pressed", false);
  $("#btn-power").textContent = (en ? "Turn on" : "Aç");
  setStatus((en ? "Disks restored · press the power switch" : "Disketler ilk hâline döndü · açmak için şaltere bas"));
});

// ---------- hardware tour ----------
const study=partStudy(root);
let studyButton;
let tourOn = false;
let tourI = 0;
const tourLabel = () => TOUR[tourI].name;
function renderTour() {
  const st = TOUR[tourI];
  const info = PART_INFO[st.part];
  $("#tour").innerHTML = `
    <div class="g-head"><span class="g-tag">${en ? "Hardware tour" : "Donanım turu"} · ${tourI + 1} / ${TOUR.length}</span><span class="g-title"></span>
      <button class="g-list" data-tour-end title="${en ? "End tour" : "Turu bitir"}">×</button></div>
    <div class="g-steps">${TOUR.map((_, i) => `<i class="${i < tourI ? "d" : i === tourI ? "n" : ""}"></i>`).join("")}</div>
    <div class="t-name">${st.name}</div>
    <div class="g-text">${st.t}</div>
    <a class="home" href="./parca.html?d=ibmpc&part=${st.part}">${en ? "Parts and assembly" : "Parçalar ve montaj"} ↗</a>
    <p class="t-like">💡 ${st.like}</p>
    <details class="g-why"><summary>${en ? "More" : "Daha fazla"}</summary><p>${info ? info[1] : ""}</p></details>
    ${REMOVABLE[st.part] ? `<div class="t-swap">${partOut(st.part)
      ? `<p>🧩 ${en ? "On the desk." : "Masada duruyor."} ${REMOVABLE[st.part].out} ${en ? "Try closing the case and turning the PC on." : "İstersen kasayı kapatıp bilgisayarı açmayı dene."}</p><button class="big" data-part-in>${en ? "Refit" : "Yerine tak"}</button>`
      : `<button class="big" data-part-out ${state.on ? "disabled" : ""}>${en ? "🔧 Remove" : "🔧 Sök"}</button>${state.on ? `<span class="dim">${en ? "Turn off the PC first." : "Önce bilgisayarı kapat."}</span>` : ""}`}</div>` : ""}
    ${[...removed.values()].some((r) => r.out) ? `<button class="link" id="tour-putback">${en ? "Refit all parts" : "Sökülen tüm parçaları geri tak"}</button>` : ""}
    <div class="tools-row">
      <button data-tour-go="-1" ${tourI === 0 ? "disabled" : ""}>${en ? "← Previous" : "← Önceki"}</button>
      ${tourI < TOUR.length - 1 ? `<button class="big primary-next" data-tour-go="1">${en ? "Next part →" : "Sonraki parça →"}</button>` : `<button class="big primary-next" data-tour-end>${en ? "End tour" : "Turu bitir"} ✓</button>`}
    </div>`;
  $("#tour").querySelectorAll("[data-tour-go]").forEach((b) => b.addEventListener("click", () => tourGo(tourI + Number(b.dataset.tourGo))));
  $("#tour").querySelectorAll("[data-tour-end]").forEach((b) => b.addEventListener("click", () => endTour(true)));
  $("#tour [data-part-out]")?.addEventListener("click", () => { setPartOut(st.part, true); renderTour(); });
  $("#tour [data-part-in]")?.addEventListener("click", () => { setPartOut(st.part, false); renderTour(); });
  $("#tour-putback")?.addEventListener("click", () => $("#btn-putback").click());
}
function frameTourPart() {
  const name = TOUR[tourI].part;
  const obj = partObject(name);
  if (!obj || !tourOn) return;
  const r = removed.get(name);
  const lift = new THREE.Vector3(0,22,name==="driveA"?24:0);
  const path = r && (r.out || r.t>0) ? [r.home,r.desk,r.home.clone().add(lift),r.desk.clone().add(lift)] : study.path(obj);

  camGoal=partView(camera,obj,path,new THREE.Vector3(14,44,36),controls.minDistance);
  controls.maxDistance=Math.max(260,camGoal.pos.distanceTo(camGoal.target)+1);
}
new ResizeObserver(()=>{ if (tourOn) frameTourPart(); }).observe(canvas);
function tourGo(i) {
  tourI = Math.max(0, Math.min(TOUR.length - 1, i));
  const name=TOUR[tourI].part;
  studyButton.show(removed.has(name)?null:partObject(name));
  state.partsSeen.add(TOUR[tourI].part);
  state.clicked.add(TOUR[tourI].part);
  renderTour();
  hideInfo();
  setTarget("part:" + TOUR[tourI].part);
  frameTourPart();
}
function startTour() {
  if (useMode) enterUse(false);
  tourOn = true;
  document.body.classList.add("tour");
  $("#tour").hidden = false;
  if (!state.caseOpen) setCase(true);
  tourGo(0);
}
function endTour(close) {
  tourOn = false;
  studyButton.show(null);
  controls.maxDistance=260;
  document.body.classList.remove("tour");
  $("#tour").hidden = true;
  markerName = tutor.stepNow()?.target || null;
  if (close) setCase(false);
}
$("#btn-inside").addEventListener("click", () => (tourOn ? endTour(true) : startTour()));

const fromExample=["bugun","eskiden"].includes(new URLSearchParams(location.search).get("ornek"));
if (!fromExample && !localStorage.getItem("ibmpc-hosgeldin")) {
  $("#welcome").showModal();
  $("#welcome").addEventListener("close", () => localStorage.setItem("ibmpc-hosgeldin", "1"));
}
// start the course last: it points at 3D parts and reads the state above
// the camera follows the lesson: typing steps go close to the screen, clicking steps step back
function onStep(s) {
  if (!s || !state.on) return;
  if (s.cmd) enterUse(true);
  else if (s.target && s.target !== "screen") enterUse(false);
}
mountDesk("ibmpc");
let listDisk=false;
const free=practice({en,
  actions:[["DIR",()=>{listDisk=true;}]],
  cancel(){listDisk=false;},
  tip:en?"DIR lists the files on the disk. Try TYPE BENIOKU.TXT at the A> prompt.":"DIR disketteki dosyaları listeler. A> satırında TYPE BENIOKU.TXT yazıp Enter’a bas.",
  start(){listDisk=!state.on;setMonitor(true);if(!state.on)setPower(true);enterUse(true);},
  finish(){listDisk=false;enterUse(false);},
});
studyButton=studyToggle(study,en);
resize();
goView("genel");
const tutor = initTutor({ machine, state, onTarget: setTarget, onStep, toast, openPanel });
installKeyboard({ machine, onKeyVisual: keyVisual, track: tutor.track });
installLiveInput(typeBar, { machine, track: tutor.track });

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
const monPwrZ = parts.monitorPower.position.z;
let texTimer = 0;
let lastDraw = 0;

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
    // done when close, or after a moment (the orbit limits may keep it from the exact spot)
    if ((camera.position.distanceTo(camGoal.pos)<0.03 && controls.target.distanceTo(camGoal.target)<0.03) || nowT-camGoal.t0>2200) {
      camera.position.copy(camGoal.pos);
      controls.target.copy(camGoal.target);
      camGoal=null;
    }
  }
  controls.update();

  // case: the monitor slides aside first, then the cover lifts and moves back
  caseT = follow(caseT, state.caseOpen ? 1 : 0, 2.6 * r, dt);
  const a = Math.min(caseT / 0.5, 1), b = Math.max((caseT - 0.45) / 0.55, 0);
  parts.monitor.position.set(monHome.x - 62 * a, monHome.y - (monHome.y - 0.45) * a + Math.sin(a * Math.PI) * 8, monHome.z + 4 * a);
  // lift straight up, carry to the right and set it down on the desk
  const lift = Math.min(b / 0.35, 1), carry = Math.max((b - 0.3) / 0.7, 0);
  parts.cover.position.set(coverHome.x + 76 * carry, coverHome.y + 24 * lift - (24 + parts.unit.position.y) * carry * carry, coverHome.z + 4 * carry);
  parts.monCables.visible = caseT < 0.02;

  updateParts(dt, r);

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
    disk.rotation.y = (D === "A" ? parts.diskHome.rA : parts.diskHome.rB) * (1 - p1);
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
  const monLit = state.on && state.monitorOn;
  parts.monitorLed.material.emissive.setHex(monLit ? 0x2aff55 : 0);
  parts.monitorLed.material.emissiveIntensity = monLit ? 1.8 : 0;
  // the monitor's push switch sits in when it is on
  parts.monitorPower.position.z = follow(parts.monitorPower.position.z, monPwrZ - (state.monitorOn ? 0.35 : 0), 14, dt);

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

  updateMarker();
  // the sharp screen covers the scene: draw it rarely and leave the CPU to the emulator
  const covered = document.body.classList.contains("sharp");
  if (!covered || nowT - lastDraw > 250) { study.draw(renderer,scene,camera,dt,reduced,studyButton.apart); lastDraw = nowT; }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
goView("genel");

// expose for tests
window.__cam = () => [camera.position.toArray(), controls.target.toArray(), camGoal && camGoal.pos.toArray()];
window.__pc = { setPartOut, machine, state, setPower, setMonitor, toggleDisk, setCase, tutor, enterUse, setSharp };

// colour theme switch (Kaan, 2026-12-11): dark by default, light in the menu
document.querySelector('.more .menu-row[role="group"]')?.after(themeButton(document.documentElement.lang === "en"));
