// 1642: Pascaline, Blaise Pascal's adding machine (station 27 of "Before computers", PLAN-ONCESI E3).
// Realism level M, mechanism model: the carry chain is computed by the museum's engine (src/museum/pre/engine/
// masterpieces.ts, pascalAdd), tooth by tooth; the wheels, drums and carry levers move with it. No wear and no play,
// and the layout is simplified: the dials, the counting wheels and the result drums sit in one plane per digit,
// the gear train between them is left out. Six digits; surviving machines have 5 to 8 (assumed for the model).
// Units cm, y up, desk top at y = 0. The lid is hinged at the back and stands up behind the case when opened.
import { THREE, mat, M, box, cyl, group, tag } from "../kit3d.js";
import { lang } from "../i18n.js";
import { pascalAdd, digitsValue, ninesComplement } from "../pre/engine/masterpieces.ts";

const T = (tr, en) => (lang === "en" ? en : tr);
const N = 6;                        // digits
const X = (i) => 15 - i * 6;        // x of digit i (0 = units, on the right as on the real machine)
const L = 40, D = 13, H = 6.5, WALL = 0.6, BASE = 0.6;
const BRASS = mat(0xb8913f, 0.38, 0.85), BRASS_D = mat(0x8c6a2a, 0.45, 0.8), STEEL = M.steel, WOOD = mat(0x5a3a22, 0.7);
const DARK = mat(0x2a2418, 0.6);
const SAUTOIR = mat(0x9a7b3a, 0.4, 0.8);

// shared between the 3D model and the "OS" (one device per page)
const K = { digits: Array(N).fill(0), cnt: Array(N).fill(0), lever: Array(N).fill(-9), dirty: true, window: "add", missing: () => false };

/* ---------- textures ---------- */
function canvasTex(w, h, draw) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d"); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return { t, g, c };
}
// numbers around a dial rim (read from the front)
const rimTex = () => canvasTex(256, 256, (g, w) => {
  g.fillStyle = "#c9a650"; g.beginPath(); g.arc(w / 2, w / 2, w / 2, 0, 7); g.fill();
  g.fillStyle = "#2a2010"; g.font = "600 30px 'IBM Plex Mono', monospace"; g.textAlign = "center"; g.textBaseline = "middle";
  for (let d = 0; d < 10; d++) { const a = -Math.PI / 2 + (d * Math.PI) / 5; g.fillText(String(d), w / 2 + Math.cos(a) * 108, w / 2 + Math.sin(a) * 108); }
}).t;
// the spoked wheel: ten holes for the stylus
const spokeTex = () => canvasTex(256, 256, (g, w) => {
  g.fillStyle = "#a8832f"; g.beginPath(); g.arc(w / 2, w / 2, w / 2, 0, 7); g.fill();
  g.strokeStyle = "#6e5420"; g.lineWidth = 3; g.beginPath(); g.arc(w / 2, w / 2, w / 2 - 3, 0, 7); g.stroke();
  for (let d = 0; d < 10; d++) {
    const a = -Math.PI / 2 + (d * Math.PI) / 5;
    g.fillStyle = "#1c160a"; g.beginPath(); g.arc(w / 2 + Math.cos(a) * 88, w / 2 + Math.sin(a) * 88, 15, 0, 7); g.fill();
    g.strokeStyle = "#6e5420"; g.beginPath(); g.moveTo(w / 2, w / 2); g.lineTo(w / 2 + Math.cos(a + Math.PI / 10) * 118, w / 2 + Math.sin(a + Math.PI / 10) * 118); g.stroke();
  }
}).t;
// a result drum: 0-9 around it, each glyph turned so that it reads upright from the front when it is on top
const drumTex = () => canvasTex(640, 64, (g, w, h) => {
  g.fillStyle = "#efe6cc"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#1f1a10"; g.font = "600 44px 'IBM Plex Mono', monospace"; g.textAlign = "center"; g.textBaseline = "middle";
  for (let d = 0; d < 10; d++) { g.save(); g.translate((d + 0.5) * (w / 10), h / 2); g.rotate(-Math.PI / 2); g.fillText(String(d), 0, 2); g.restore(); }
}).t;

/* ---------- 3D model ---------- */
function gearMesh() {
  const g = group(cyl(2.0, 0.5, BRASS, 40));
  for (let k = 0; k < 10; k++) { const a = (k * Math.PI) / 5; const t = box(0.34, 0.5, 0.5, BRASS, Math.cos(a) * 2.12, 0, Math.sin(a) * 2.12, 0.04); t.rotation.y = -a; g.add(t); }
  // two pins that lift the carry lever as the wheel goes from 0 towards 9
  for (const a of [0.6, 2.6]) g.add(cyl(0.12, 0.4, STEEL, 10, Math.cos(a) * 1.4, 0.45, Math.sin(a) * 1.4));
  return g;
}

function build() {
  const root = new THREE.Group();
  const parts = {};
  // case: base, four walls (hollow), brass rails
  root.add(box(L, BASE, D, WOOD, 0, BASE / 2, 0, 0.1));
  root.add(box(L, H - BASE, WALL, BRASS_D, 0, (H + BASE) / 2, D / 2 - WALL / 2, 0.06));
  root.add(box(L, H - BASE, WALL, BRASS_D, 0, (H + BASE) / 2, -D / 2 + WALL / 2, 0.06));
  for (const s of [-1, 1]) root.add(box(WALL, H - BASE, D - 2 * WALL, BRASS_D, s * (L / 2 - WALL / 2), (H + BASE) / 2, 0, 0.06));

  // inside, per digit: a post and its counting wheel, a pawl, the result drum on an axle; carry levers between digits
  const gears = new THREE.Group(), drums = new THREE.Group(), pawls = new THREE.Group(), carries = new THREE.Group();
  const gearObjs = [], drumObjs = [], levers = [];
  const dt = drumTex();
  for (let i = 0; i < N; i++) {
    const x = X(i);
    root.add(cyl(0.3, 2.0, STEEL, 12, x, BASE + 1.0, 1.5));                        // wheel post, 0.6..2.6
    const gm = gearMesh(); gm.position.set(x, 2.85, 1.5); gears.add(gm); gearObjs.push(gm);   // 2.6..3.1
    root.add(cyl(0.2, 2.0, STEEL, 10, x + 2.75, BASE + 1.0, 1.5));                  // pawl post
    pawls.add(box(0.6, 0.5, 0.4, DARK, x + 2.75, 2.85, 1.5, 0.05));                  // pawl, 2.6..3.1
    // drum: axis along x, radius 1.5, length 3; the inner mesh turns about its own axis
    const dm = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 3, 40), new THREE.MeshStandardMaterial({ map: dt, roughness: 0.55 }));
    dm.castShadow = dm.receiveShadow = true;
    const dg = new THREE.Group(); dg.position.set(x, 3.2, -3.4); dg.rotation.z = -Math.PI / 2; dg.add(dm);
    drums.add(dg); drumObjs.push(dm);
    // axle stubs between the drums and into the side walls
    const a0 = x - 1.5, a1 = i === N - 1 ? -(L / 2 - WALL) : X(i + 1) + 1.5;
    const ax = cyl(0.3, a0 - a1, STEEL, 12, (a0 + a1) / 2, 3.2, -3.4); ax.rotation.z = Math.PI / 2; root.add(ax);
    if (i === 0) { const ax2 = cyl(0.3, L / 2 - WALL - (x + 1.5), STEEL, 12, (x + 1.5 + L / 2 - WALL) / 2, 3.2, -3.4); ax2.rotation.z = Math.PI / 2; root.add(ax2); }
    // carry lever (sautoir) from digit i to i+1: pivot post between them, the arm passes over both wheels' pins
    if (i < N - 1) {
      const px = x - 3;
      root.add(cyl(0.25, 3.0, STEEL, 10, px, BASE + 1.5, 4.3));                     // 0.6..3.6
      const arm = group(box(5, 0.4, 0.5, SAUTOIR, 0, 0.2, 0, 0.05), box(1.0, 0.8, 0.6, SAUTOIR, -2.1, 0.4, 0, 0.05)); // arm + weight
      arm.position.set(px, 3.6, 4.3);
      if (i === 0) parts.carry1 = arm; else carries.add(arm);
      levers.push(arm);
    }
  }
  root.add(gears, drums, pawls, carries, parts.carry1);
  Object.assign(parts, { gears, drums, pawls, carries });

  // lid: hinged at the back top edge; dials in front, the result windows and their slide behind them
  const lid = new THREE.Group(); lid.position.set(0, H + 0.5, -D / 2);
  lid.add(box(L, 0.5, D, BRASS, 0, -0.25, D / 2, 0.08));
  for (const s of [-1, 1]) { const k = cyl(0.35, 1.2, STEEL, 12, s * 17, -0.25, 0); k.rotation.z = Math.PI / 2; lid.add(k); } // hinge knuckles
  const rim = rimTex(), sp = spokeTex();
  const dials = new THREE.Group(), stops = new THREE.Group();
  const wheels = [];
  for (let i = 0; i < N; i++) {
    const x = X(i), z = 9.3;
    lid.add(cyl(2.7, 0.15, BRASS_D, 40, x, 0.075, z));
    const rp = new THREE.Mesh(new THREE.CircleGeometry(2.7, 40), new THREE.MeshStandardMaterial({ map: rim, roughness: 0.5, metalness: 0.4 }));
    rp.rotation.x = -Math.PI / 2; rp.position.set(x, 0.152, z); lid.add(rp);
    const w = new THREE.Group(); w.position.set(x, 0.15, z);
    w.add(cyl(2.15, 0.2, BRASS, 40, 0, 0.1, 0));
    const wp = new THREE.Mesh(new THREE.CircleGeometry(2.15, 40), new THREE.MeshStandardMaterial({ map: sp, roughness: 0.45, metalness: 0.5 }));
    wp.rotation.x = -Math.PI / 2; wp.position.y = 0.202; w.add(wp);
    w.add(cyl(0.35, 0.3, STEEL, 16, 0, 0.35, 0));
    tag(w, { act: `dial:${i}` });
    dials.add(w); wheels.push(w);
    // finger stop: the stylus stops here (just past 9 on the rim)
    const st = box(0.35, 0.45, 0.9, STEEL, 0, 0.375, 0, 0.05);
    const a = -Math.PI / 2 + (9.6 * Math.PI) / 5;
    st.position.set(x + Math.cos(a) * 2.45, 0.375, z + Math.sin(a) * 2.45); st.rotation.y = -a;
    stops.add(st);
  }
  lid.add(dials, stops);
  // the window plate: top row the sum, bottom row the nines' complement; the slide covers one of them
  const win = canvasTex(1024, 160, () => {});
  const wpm = new THREE.Mesh(new THREE.PlaneGeometry(36, 5.6), new THREE.MeshStandardMaterial({ map: win.t, roughness: 0.6 }));
  wpm.rotation.x = -Math.PI / 2; wpm.position.set(0, 0.01, 3.6); lid.add(wpm);
  const slide = box(36.4, 0.3, 2.3, BRASS_D, 0, 0.15, 4.9, 0.06);
  tag(slide, { act: "slide" }); lid.add(slide);
  root.add(lid);
  Object.assign(parts, { dials, stop: stops, slide });

  // the stylus, lying on the desk in front of the machine
  const stylus = group(cyl(0.25, 11, mat(0x2b2b2b, 0.5), 12), cyl(0.12, 1.2, STEEL, 10, 0, 6.1, 0));
  stylus.rotation.z = Math.PI / 2; stylus.position.set(-4, 0.25, 11);
  root.add(stylus); parts.stylus = stylus;

  // result windows
  function drawWindows() {
    const g = win.g, w = 1024, h = 160;
    g.fillStyle = "#c9a650"; g.fillRect(0, 0, w, h);
    const has = !K.missing("drums");
    const rows = [K.digits, ninesComplement(K.digits)];
    g.font = "600 46px 'IBM Plex Mono', monospace"; g.textAlign = "center"; g.textBaseline = "middle";
    for (let r = 0; r < 2; r++) for (let i = 0; i < N; i++) {
      const cx = ((X(i) + 18) / 36) * w, cy = r ? 116 : 44;
      g.fillStyle = "#1c160a"; g.fillRect(cx - 30, cy - 30, 60, 60);
      g.fillStyle = "#efe6cc"; g.fillRect(cx - 24, cy - 26, 48, 52);
      g.fillStyle = "#1f1a10"; g.fillText(has ? String(rows[r][i]) : "·", cx, cy + 2);
    }
    win.t.needsUpdate = true;
  }

  let slideZ = 4.9, hadDrums = false;
  const shown = Array(N).fill(0);
  return {
    root, parts,
    objects: { dial0: wheels[0], dial1: wheels[1] },
    lid(p) { lid.rotation.x = -p * (100 * Math.PI) / 180; },
    // parts on the lid come off along the lid's face; the rest lift straight up
    outDir(name) {
      if (["dials", "stop", "slide"].includes(name)) {
        const n = new THREE.Vector3(0, 1, 0).applyQuaternion(lid.getWorldQuaternion(new THREE.Quaternion()));
        return { dir: n, dist: 10 };
      }
      return { dir: new THREE.Vector3(0, 1, 0), dist: 22 };
    },
    tick(dt, now) {
      // wheels, drums and dials follow the count; at most two turns a second, so a big addition spins visibly
      for (let i = 0; i < N; i++) {
        const goal = K.cnt[i];
        shown[i] += Math.sign(goal - shown[i]) * Math.min(Math.abs(goal - shown[i]), dt * 20);
        const a = (shown[i] * Math.PI) / 5;
        gearObjs[i].rotation.y = -a;
        drumObjs[i].rotation.y = 1.5 * Math.PI - (2 * Math.PI * (((shown[i] % 10) + 10) % 10 + 0.5)) / 10;
        wheels[i].rotation.y = -a;
      }
      // a carry lever rises as its pins lift it, then falls by its own weight (0.35 s)
      for (let i = 0; i < N - 1; i++) {
        const age = (now - K.lever[i] * 1000) / 1000;
        const up = age < 0 || age > 0.35 ? 0 : age < 0.15 ? age / 0.15 : 1 - (age - 0.15) / 0.2;
        levers[i].rotation.z = 0.45 * up;   // the end over wheel i rises, then drops
      }
      const sz = K.window === "sub" ? 2.3 : 4.9;   // covers the complement row (front) or the sum row (back)
      slideZ += (sz - slideZ) * Math.min(1, dt * 10);
      slide.position.z = slideZ;
      const dr = K.missing("drums");
      if (dr !== hadDrums) { hadDrums = dr; K.dirty = true; }
      if (K.dirty) { K.dirty = false; drawWindows(); }
    },
  };
}

/* ---------- the machine's state ("OS") ---------- */
function createOS(ctx) {
  const state = { digits: K.digits, value: 0, window: "add", turns: 0, lastChain: 0, brokenSeen: 0, panelOpen: false };
  K.window = "add"; K.missing = ctx.missing;
  const queue = [];
  let busy = false;
  const broken = () => {
    const s = new Set();
    if (ctx.missing("carry1")) s.add(0);
    if (ctx.missing("carries")) for (let i = 1; i < N; i++) s.add(i);
    return s;
  };
  const sync = () => { state.value = digitsValue(K.digits); state.digits = [...K.digits]; K.dirty = true; ctx.redraw(); };
  // apply one engine step: which digit moved, did a lever fall
  function apply(step, prev, animate) {
    for (let i = 0; i < N; i++) if (step.digits[i] !== prev[i]) K.cnt[i]++;
    if (step.carryFrom != null && animate) K.lever[step.carryFrom] = performance.now() / 1000;
    for (let i = 0; i < N; i++) K.digits[i] = step.digits[i];
  }
  function run() {
    if (busy || !queue.length) return;
    busy = true;
    const { steps, chain } = queue.shift();
    let k = 0;
    const next = () => {
      if (k >= steps.length) { busy = false; state.lastChain = chain; sync(); run(); return; }
      const prev = [...K.digits]; apply(steps[k++], prev, true); sync();
      setTimeout(next, 220);
    };
    next();
  }
  function blockedReason() {
    if (ctx.missing("gears")) return T("Sayma çarkları yok: kadran döner ama içeride hiçbir şey ilerlemez.", "The counting wheels are out: the dial turns but nothing inside moves on.");
    if (ctx.missing("dials")) return T("Giriş kadranları yok: çevirecek bir şey yok. Hesap penceresi yine çalışır.", "The input dials are out: there is nothing to turn. The calculation window still works.");
    return null;
  }
  // one tooth on digit i, animated so the carry chain can be watched
  function dial(i) {
    const why = blockedReason(); if (why) { ctx.toast(why, 4200); return; }
    const b = broken();
    const steps = pascalAdd(K.digits, i, 1, b);
    const chain = steps.filter((s) => s.carryFrom != null).length;
    // a lever is missing where a carry was due: compare with an intact machine and say what went wrong
    if (b.size && digitsValue(steps.at(-1).digits) !== digitsValue(pascalAdd(K.digits, i, 1).at(-1).digits)) {
      state.brokenSeen++;
      ctx.toast(b.has(0) && K.digits[0] === 9 && i === 0
        ? T("Birler 9'dan 0'a geçti ama elde kolu yok: onlar ilerlemedi. Sonuç yanlış.", "The units went from 9 to 0 but the carry lever is out: the tens did not move. The result is wrong.")
        : T("Bir elde kolu eksik: elde zinciri o hanede koptu. Sonuç yanlış.", "A carry lever is out: the carry chain broke at that digit. The result is wrong."), 5200);
    }
    state.turns++;
    queue.push({ steps, chain });
    run();
  }
  // a whole number at once (the calculation window): every digit dialled, units first; shown without the slow animation
  function add(n) {
    if (blockedReason()) { ctx.toast(blockedReason(), 4200); return; }
    const b = broken();
    let s = String(Math.max(0, Math.floor(n))).split("").reverse().map(Number);
    s = s.slice(0, N);
    let chain = 0;
    s.forEach((amt, place) => {
      if (!amt) return;
      const steps = pascalAdd(K.digits, place, amt, b);
      chain += steps.filter((x) => x.carryFrom != null).length;
      for (const st of steps) apply(st, [...K.digits], false);
    });
    state.lastChain = chain;
    sync();
  }
  function reset() {
    // the real machine is cleared by turning each wheel to zero; here every digit goes forward to 0, so the wheels still only turn one way
    for (let i = 0; i < N; i++) { const d = K.digits[i]; if (d) K.cnt[i] += 10 - d; K.digits[i] = 0; }
    queue.length = 0; state.lastChain = 0;
    sync();
  }
  sync();
  return {
    state,
    action(a) {
      if (a.startsWith("dial:")) dial(Number(a.slice(5)));
      else if (a === "slide") { state.window = K.window = state.window === "add" ? "sub" : "add"; K.dirty = true; ctx.redraw(); }
    },
    dial, add, reset,
    addAt(place, amt) { add(amt * 10 ** place); },
  };
}

/* ---------- side panel: the calculation window ---------- */
const panel = {
  label: "Hesap penceresi", labelEn: "Calculation window",
  mount(box, os, { close }) {
    box.innerHTML = `<header><b>${T("Hesap penceresi", "Calculation window")}</b><button class="x" aria-label="${T("Kapat", "Close")}">×</button></header>
      <p class="cw-h">${T("Toplama penceresi", "Sum window")}</p><p class="pc-read" data-r="add"></p>
      <p class="cw-h">${T("9'a tümleyen penceresi", "Nines' complement window")}</p><p class="pc-read" data-r="sub"></p>
      <div class="cw-ctl">${[0, 1, 2].map((i) => `<button data-d="${i}">+1 ${[T("birler", "units"), T("onlar", "tens"), T("yüzler", "hundreds")][i]}</button>`).join("")}</div>
      <div class="cw-row"><label for="pc-n">${T("Sayı ekle", "Add a number")}</label><input id="pc-n" inputmode="numeric" maxlength="6" value="999" style="width:8em">
        <button data-add>${T("Ekle", "Add")}</button><button data-reset>${T("Sıfırla", "Clear")}</button></div>
      <p class="dim cw-note">${T("Gerçek makinede her hane kalemle ayrı çevrilir. Ekle düğmesi bunu senin yerine yapar; elde zincirini adım adım görmek için kadranlara ya da +1 düğmelerine bas.",
        "On the real machine each digit is turned with the stylus on its own. Add does that for you; to watch the carry chain step by step, use the dials or the +1 buttons.")}</p>`;
    box.querySelector(".x").addEventListener("click", close);
    box.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.d) os.dial(Number(b.dataset.d));
      else if ("add" in b.dataset) os.add(Number(box.querySelector("#pc-n").value.replace(/\D/g, "")) || 0);
      else if ("reset" in b.dataset) os.reset();
    });
  },
  update(box, os) {
    const d = os.state.digits;
    const fmt = (a) => [...a].reverse().join(" ");
    box.querySelector('[data-r="add"]').textContent = fmt(d);
    box.querySelector('[data-r="sub"]').textContent = fmt(ninesComplement(d));
  },
};

export default {
  mechanical: true,
  runsOpen: true,
  noDesk: false, deskW: 120, deskD: 70,
  minDistance: 8,
  spotBase: [30, 16],
  tourDir: [0.15, 1, 0.75],
  views: {
    genel: { pos: [18, 34, 46], target: [0, 4, 2] },
    panel: { pos: [0, 30, 22], target: [0, 6, 2] },
    ic: { pos: [0, 40, 16], target: [0, 2, 0] },
  },
  panel,
  build() {
    const b = build();
    return b;
  },
  createOS(ctx) {
    const os = createOS(ctx);
    return os;
  },
  tour: [
    { part: "dials", name: T("Giriş kadranları (6 hane)", "Input dials (6 digits)"), t: T("Her hanenin bir kadranı var. Kalemi istediğin rakamın deliğine sok ve durdurucuya kadar saat yönünde çevir: o kadar diş ilerler.", "Each digit has a dial. Put the stylus in the hole of the digit you want and turn clockwise to the stop: the wheel moves on by that many teeth."),
      like: T("Eski telefonların çevirmeli kadranı.", "The rotary dial of an old telephone."), out: T("Kadranlar yok: girdi verilemez. Hesap penceresi yine çalışır.", "No dials: no input. The calculation window still works.") },
    { part: "stop", name: T("Durdurucu", "Finger stop"), t: T("Kalem burada durur. Böylece hangi delikten başladıysan tam o kadar diş çevirirsin.", "The stylus stops here, so you turn exactly as many teeth as the hole you started from."),
      like: T("Cetvelin ucu.", "The end of a ruler."), out: T("Durdurucu yok: gerçek makinede kalem nerede duracağını bilmez ve fazla çevirirsin. Bu modelde her dokunuş bir diştir, sonuç değişmez.", "No stop: on the real machine the stylus would not know where to stop and you would overshoot. In this model each touch is one tooth, so the result does not change.") },
    { part: "slide", name: T("Pencere sürgüsü", "Window slide"), t: T("İki sıra pencere var: üstte toplam, altta her hanenin 9'dan farkı (9'a tümleyen). Sürgü birini örter. Çıkarma tümleyen sırasıyla yapılır.", "There are two rows of windows: the sum on top, and below it each digit taken from 9 (the nines' complement). The slide covers one row. Subtraction is done with the complement row."),
      like: T("Bir sayfanın iki yüzü.", "Two sides of a page.") },
    { part: "stylus", name: T("Kalem", "Stylus"), t: T("Kadranları çevirmek için ince metal çubuk.", "A thin metal rod to turn the dials."), like: T("Telefon kadranında parmak.", "A finger on a phone dial."),
      out: T("Kalem masada: parmağınla da çevirebilirsin, yalnız daha yavaş.", "The stylus is on the table: a finger works too, only slower.") },
    { part: "gears", name: T("Sayma çarkları", "Counting wheels"), t: T("Her hanenin on dişli bir çarkı var. Bir diş = bir birim. Çark yalnız bir yöne döner.", "Each digit has a ten-tooth wheel. One tooth = one unit. The wheel turns only one way."),
      like: T("Kilometre sayacının tekerleği.", "A wheel of an odometer."), out: T("Çarklar yok: kadran döner ama içeride hiçbir şey ilerlemez.", "No wheels: the dial turns but nothing inside moves on.") },
    { part: "carry1", name: T("Elde kolu (sautoir), birlerden onlara", "Carry lever (sautoir), units to tens"), t: T("Çark 0'dan 9'a dönerken iki pim bu kolu yavaşça kaldırır. Çark 9'dan 0'a geçince kol kendi ağırlığıyla düşer ve sonraki çarkı bir diş iter: elde.", "As the wheel turns from 0 to 9, two pins slowly lift this lever. When the wheel passes from 9 to 0, the lever falls by its own weight and pushes the next wheel one tooth: the carry."),
      like: T("Elle toplamada 'elde var bir'.", "'Carry the one' in written addition."), out: T("Bu kol yok: birler 9'dan 0'a geçince onlar ilerlemez. 999 + 1 = 990 olur. Kapağı kapat ve dene.", "This lever is out: when the units pass from 9 to 0 the tens do not move. 999 + 1 becomes 990. Close the lid and try.") },
    { part: "carries", name: T("Diğer elde kolları", "The other carry levers"), t: T("Her hane arasında bir kol var. Ağırlıkla çalıştıkları için 999 + 1'de üçü sırayla düşer; uzun zincirde bile her kol yalnız kendi ağırlığını taşır.", "There is a lever between every two digits. They work by weight, so in 999 + 1 three of them fall one after another; even in a long chain each lever only carries its own weight."),
      like: T("Domino taşları.", "Dominoes."), out: T("Onlar ve üstündeki kollar yok: elde zinciri birlerden sonra kopar. 999 + 1 = 900 olur.", "The tens lever and those above are out: the carry chain breaks after the units. 999 + 1 becomes 900.") },
    { part: "drums", name: T("Sonuç silindirleri", "Result drums"), t: T("Her silindirin çevresinde iki dizi rakam var: biri toplam, biri 9'a tümleyen. Pencereden bakınca o an üstteki rakamı okursun.", "Each drum carries two rows of digits around it: the sum and the nines' complement. Through the window you read the digit that is on top."),
      like: T("Kilometre sayacının rakam halkaları.", "The number rings of an odometer."), out: T("Silindirler yok: makine yine sayar ama pencerede rakam görünmez.", "No drums: the machine still counts but no digit shows in the window.") },
    { part: "pawls", name: T("Kilit tırnakları", "Pawls"), t: T("Çarkın geri dönmesini önler. Bu yüzden Pascaline yalnız toplar; çıkarma tümleyenle toplamaya çevrilir.", "They keep the wheel from turning back. That is why the Pascaline only adds; subtraction is turned into addition with the complement."),
      like: T("Cırcırlı tornavida.", "A ratchet screwdriver."), out: T("Tırnaklar yok: gerçek makinede düşen elde kolu çarkı fazla itebilir ve sonuç kayar. Bu modelde boşluk ve sarsıntı yok, sonuç doğru kalır.", "No pawls: on the real machine a falling lever could push a wheel too far and the result would slip. This model has no play or jolts, so the result stays right.") },
  ],
  firstSteps: [
    { t: T("Birler kadranına (en sağdaki) bir kez dokun: çark bir diş ilerler, pencerede 1 görünür.", "Touch the units dial (on the far right) once: the wheel moves one tooth and the window shows 1."),
      target: "act:dial:0", check: (S) => S.turns >= 1, doIt: (os) => os.action("dial:0") },
  ],
  lessons: [
    { title: T("Toplama: kadranla çevir", "Adding: turn the dials"), steps: [
      { t: T("Başlamadan sayacı sıfırla: <b>Hesap penceresi</b>'ni aç, <b>Sıfırla</b>'ya bas.", "Clear the counter first: open the <b>Calculation window</b> and press <b>Clear</b>."), check: (S) => S.value === 0, doIt: (os) => os.reset(),
        why: T("Gerçek makinede her çark tek tek sıfıra çevrilir.", "On the real machine each wheel is turned to zero one by one.") },
      { t: T("Birler kadranına 3 kez dokun. Pencere: 3.", "Touch the units dial 3 times. The window shows 3."), target: "act:dial:0", check: (S) => S.value === 3,
        doIt: (os) => { os.reset(); os.addAt(0, 3); }, why: T("Her dokunuş bir diş: kalemi 3 numaralı delikten durdurucuya çevirmek gibi.", "Each touch is one tooth: like turning the stylus from hole 3 to the stop.") },
      { t: T("Onlar kadranına (sağdan ikinci) 2 kez dokun. Pencere: 23.", "Touch the tens dial (second from the right) 2 times. The window shows 23."), target: "act:dial:1", check: (S) => S.value === 23,
        doIt: (os) => { os.reset(); os.add(23); }, why: T("Her hanenin kendi çarkı var: onlar çarkındaki bir diş 10 eder.", "Each digit has its own wheel: one tooth on the tens wheel is worth 10.") },
    ] },
    { title: T("Elde zinciri: 999 + 1", "The carry chain: 999 + 1"), steps: [
      { t: T("Sayacı 999 yap: Hesap penceresinde 999 yaz ve <b>Ekle</b>'ye bas.", "Set the counter to 999: type 999 in the Calculation window and press <b>Add</b>."), check: (S) => S.value === 999,
        doIt: (os) => { os.reset(); os.add(999); } },
      { t: T("Şimdi birler kadranına bir kez dokun ve izle: üç elde kolu sırayla düşer, pencere 1000 olur.", "Now touch the units dial once and watch: three carry levers fall one after another and the window shows 1000."),
        target: "act:dial:0", check: (S) => S.value === 1000 && S.lastChain >= 3, doIt: (os) => { if (os.state.value !== 999) { os.reset(); os.add(999); } os.dial(0); },
        why: T("Birler 9'dan 0'a geçerken kolu düşer ve onları iter; onlar da 9'dan 0'a geçer ve yüzleri iter. Pascal'ın kolları ağırlıkla çalıştığı için zincir ne kadar uzun olursa olsun kuvvet artmaz.", "As the units pass from 9 to 0 their lever falls and pushes the tens; the tens pass from 9 to 0 and push the hundreds. Pascal's levers work by weight, so a longer chain needs no more force.") },
      { t: T("Bilgisayardaki karşılığı: her hane bir <code>if (hane &gt; 9)</code> koşulu. Bilgisayardaki toplayıcı devre de eldeyi haneden haneye böyle aktarır.", "In a computer: each digit is an <code>if (digit &gt; 9)</code>. A computer's adder circuit passes the carry from digit to digit in the same way."), ack: T("Anladım", "Got it") },
    ] },
    { title: T("Çıkarma: 9'a tümleyen (42 − 17)", "Subtracting: the nines' complement (42 − 17)"), steps: [
      { t: T("Sayacı sıfırla.", "Clear the counter."), check: (S) => S.value === 0, doIt: (os) => os.reset() },
      { t: T("Sayacı 57 yap: 42'nin 9'a tümleyeni (9 − 4 = 5, 9 − 2 = 7).", "Set the counter to 57: the nines' complement of 42 (9 − 4 = 5, 9 − 2 = 7)."), check: (S) => S.value === 57,
        doIt: (os) => { os.reset(); os.add(57); } },
      { t: T("17 ekle: onlar kadranına 1, birler kadranına 7 dokunuş. Sayaç 74 olur.", "Add 17: 1 touch on the tens dial, 7 on the units dial. The counter shows 74."), check: (S) => S.value === 74,
        doIt: (os) => { os.reset(); os.add(74); } },
      { t: T("Pencere sürgüsüne dokun: tümleyen sırası açılır. Son iki hane 25: 42 − 17 = 25. Baştaki 9'lar boş hanelerin tümleyeni.", "Touch the window slide: the complement row opens. The last two digits read 25: 42 − 17 = 25. The leading 9s are the complement of the empty digits."),
        target: "act:slide", check: (S) => S.window === "sub" && S.value === 74, doIt: (os) => { if (os.state.window !== "sub") os.action("slide"); },
        why: T("Makine yalnız toplar. Tümleyenle a − b, 99 − ((99 − a) + b) olur. Bilgisayarlar da negatif sayılar için ikinin tümleyenini kullanır.", "The machine only adds. With the complement, a − b becomes 99 − ((99 − a) + b). Computers use the two's complement for negative numbers in the same spirit.") },
    ] },
  ],
  simNote: "Mekanizma modeli: elde zinciri müzenin motoruyla diş diş hesaplanır, kollar ve çarklar ona göre döner. Aşınma, boşluk ve sarsıntı yok; kadran, çark ve silindir arasındaki dişli takımı sadeleştirildi. Altı hane seçildi (müzedeki makineler 5 ile 8 hane arası). Ölçüler yaklaşık.",
  simNoteEn: "Mechanism model: the carry chain is computed tooth by tooth by the museum's engine, and the levers and wheels move with it. No wear, no play and no jolts; the gearing between dial, wheel and drum is simplified. Six digits were chosen (surviving machines have 5 to 8). Sizes are approximate.",
};
