import {phoneBench} from "./phone.js";
import { manualFit } from "./fit.js";
// exploded-3d-q engine for the museum (PLAN-BIRLESIK section 0). It is the ENGINE part of the skill's starter
// (.claude/skills/exploded-3d-q/assets/starter.html) moved into a module, in the museum's look (paper, ink, one cyan),
// in two languages. The DOM ids and window.__exploded are the ones the skill's check (audit.js + content rules) expects.
// Content: { title, parts: [{ id, name, group, color, explode, stage, mass, plain, like, without, detail, make, order?, build }],
//            motions: [{ name, duration, apply(t, ctx) }] }. Units cm, y up, the object stands on y = 0.
import { assemblyGuide } from "./assembly.js";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { onTheme, cssVar } from "../../shared/theme.ts";

export const UI = {
  tr: {
    diy: "Kendin yap", mod: "Hazırı uyarla", buy: "Hazır al",
    diyL: "Bu parçayı kendin yapabilirsin.", modL: "Hazır bir parça al ve onu değiştir ya da ona bir parça ekle.", buyL: "Bu parçayı evde yapmanın pratik bir yolu yok. Satın al.",
    summary: (n, c) => `${n} parça: ` + [[c.diy, "kendin yap"], [c.mod, "uyarla"], [c.buy, "hazır al"]].filter((x) => x[0]).map((x) => x.join(" ")).join(" · "),
    visible: (n) => `${n} görünür`, none: "Yok.", diff: "Zorluk", time: "Süre", qty: "Adet", nth: (i, n) => `${n} parçanın ${i}.'si`,
    what: "Ne işe yarar", like: "Benzetme", without: "Bu parça olmazsa", detail: "Ayrıntı", can: "Yapılabilir mi?",
    howMod: "Nasıl uyarlanır?", howDiy: "Nasıl yapılır?", mat: "Malzeme", tools: "Araç", steps: "Adımlar", check: "Doğru oldu mu",
    srcDiy: "Malzemeyi nereden bulursun?", srcBuy: "Nereden bulunur?", names: "Piyasadaki adı", spec: "Alırken bak",
    search: "Arama terimleri (dokun: kopyala)", where: "Nerelerde bulunur", alt: "Alternatif", joins: "Neye nasıl bağlanır?", safety: "Güvenlik",
    prev: "Önceki parça", next: "Sonraki parça", copied: "Kopyalandı",
    pick: "Bir parça seç", pickT: "Modele tıkla ya da listeden bir ad seç. Kart; parçanın ne işe yaradığını, nasıl yapıldığını ya da nereden alınacağını gösterir.",
    bomT: "Satıra dokun: parçanın kartı açılır. \"Ne gerekir\" sütunu: hazır alınacak parçada piyasa adı, yapılacak parçada ana malzeme.",
    part: "Parça", way: "Yol", need: "Ne gerekir", allTools: "Bütün iş için araçlar",
    prevStep: "Önceki adım", nextStep: "Sonraki adım", whole: "Bütün model", stepOf: (i, n) => `Adım ${i} / ${n}`, badge: (i, n, s) => `Montaj ${i}/${n}: ${s}`,
    explode: "Parçalara ayır", explodeAria: "Parçalara ayırma miktarı", btnExplode: "Ayır", btnColor: "Renk kodu", btnLabels: "Etiketler",
    btnIsolate: "Sadece seçili", btnMotion: "Hareket", btnReset: "Sıfırla", toCard: "Açıklamaya in",
    tabPart: "Parça", tabBom: "Malzeme listesi", tabBuild: "Montaj", parts: "Parçalar", view: "Görünüm",
    hint: "Sürükle: döndür · Parçaya dokun: tanı",
    canvas: "Döndürülebilir 3B model. Parçaları aşağıdaki listeden de seçebilirsin.",
    more: "Diğer araçlar", partN: (i, n) => `Parça ${i} / ${n}`, back: "‹ Geri", fwd: "İleri ›", done: "Bitti: bütün model",
    start: (t) => `${t}: parça parça tanı`, startT: (n) => `${n} parça var. Her adımda bir parça öne çıkar, altında kısa açıklaması yazar. İstediğin an modeli döndürebilirsin.`,
    startB: "Başla", orTap: "ya da modelde bir parçaya dokun", whyMake: "Neden bu yol", moreInfo: "Bu parça olmazsa ne olur",
  },
  en: {
    diy: "Make it", mod: "Adapt", buy: "Buy",
    diyL: "You can make this part yourself.", modL: "Buy a ready part and change it or add a piece to it.", buyL: "There is no practical way to make this part at home. Buy it.",
    summary: (n, c) => `${n} parts: ` + [[c.diy, "make"], [c.mod, "adapt"], [c.buy, "buy"]].filter((x) => x[0]).map((x) => x.join(" ")).join(" · "),
    visible: (n) => `${n} visible`, none: "None.", diff: "Difficulty", time: "Time", qty: "Qty", nth: (i, n) => `part ${i} of ${n}`,
    what: "What it does", like: "It is like", without: "Without this part", detail: "Detail", can: "Can you make it?",
    howMod: "How to adapt it?", howDiy: "How to make it?", mat: "Materials", tools: "Tools", steps: "Steps", check: "Is it right",
    srcDiy: "Where to get the materials?", srcBuy: "Where to get it?", names: "Market names", spec: "When buying, check",
    search: "Search terms (tap to copy)", where: "Where it is sold", alt: "Alternative", joins: "What does it connect to?", safety: "Safety",
    prev: "Previous part", next: "Next part", copied: "Copied",
    pick: "Pick a part", pickT: "Click the model or pick a name from the list. The card shows what the part does and how to make it or where to get it.",
    bomT: "Tap a row to open the part's card. \"What you need\": the market name for a part you buy, the main material for a part you make.",
    part: "Part", way: "Way", need: "What you need", allTools: "Tools for the whole job",
    prevStep: "Previous step", nextStep: "Next step", whole: "Whole model", stepOf: (i, n) => `Step ${i} / ${n}`, badge: (i, n, s) => `Assembly ${i}/${n}: ${s}`,
    explode: "Take apart", explodeAria: "How far apart", btnExplode: "Explode", btnColor: "Colour code", btnLabels: "Labels",
    btnIsolate: "Selected only", btnMotion: "Motion", btnReset: "Reset", toCard: "Go to the card",
    tabPart: "Part", tabBom: "Bill of materials", tabBuild: "Assembly", parts: "Parts", view: "View",
    hint: "Drag: rotate · Tap a part: learn it",
    canvas: "A 3D model you can rotate. You can also pick the parts from the list below.",
    more: "More tools", partN: (i, n) => `Part ${i} / ${n}`, back: "‹ Back", fwd: "Next ›", done: "Done: whole model",
    start: (t) => `${t}: one part at a time`, startT: (n) => `There are ${n} parts. Each step brings one part forward with a short note below. You can rotate the model at any time.`,
    startB: "Start", orTap: "or tap a part on the model", whyMake: "Why this way", moreInfo: "What happens without it",
  },
};

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const follow = (cur, goal, rate, dt) => cur + (goal - cur) * (1 - Math.exp(-rate * dt));
const ease = (t) => t * t * (3 - 2 * t);

/** Fill the page skeleton of parca.html (the stage and the learning panel). */
export function skeleton(el, L) {
  el.innerHTML = `
<div id="stage" role="region" aria-label="${esc(L.view)}">
  <canvas id="c" aria-label="${esc(L.canvas)}" tabindex="0"></canvas>
  <p class="q-hint">${esc(L.hint)}</p>
  <div id="stepBadge"></div>
  <button id="fitPart" hidden></button>
  <button id="toCard">${esc(L.toCard)}</button>
  <div id="bar" role="toolbar" aria-label="${esc(L.view)}">
    <button id="btnExplode" aria-pressed="false" title="E">${esc(L.btnExplode)}</button>
    <button id="btnMotion" aria-pressed="false" title="M" hidden>${esc(L.btnMotion)}</button>
    <button id="btnReset" title="R">${esc(L.btnReset)}</button>
    <button id="btnMore" aria-expanded="false" aria-controls="barMore">${esc(L.more)}</button>
    <div id="barMore" hidden>
      <label>${esc(L.explode)} <input id="explode" type="range" min="0" max="1" step="0.01" value="0" aria-label="${esc(L.explodeAria)}"></label>
      <button id="btnColor" aria-pressed="false" title="C">${esc(L.btnColor)}</button>
      <button id="btnLabels" aria-pressed="true" title="L">${esc(L.btnLabels)}</button>
      <button id="btnIsolate" aria-pressed="false" title="I">${esc(L.btnIsolate)}</button>
    </div>
  </div>
  <div id="labels"></div>
</div>
<div id="learn">
  <nav id="partsCol" aria-label="${esc(L.parts)}">
    <h2>${esc(L.parts)}</h2>
    <p id="summary"></p>
    <ul id="parts"></ul>
  </nav>
  <main id="main">
    <div id="tabs" role="tablist">
      <button role="tab" id="tabPart" aria-selected="true" aria-controls="card">${esc(L.tabPart)}</button>
      <button role="tab" id="tabBom" aria-selected="false" aria-controls="bom">${esc(L.tabBom)}</button>
      <button role="tab" id="tabBuild" aria-selected="false" aria-controls="build">${esc(L.tabBuild)}</button>
    </div>
    <div id="card" class="pane" role="tabpanel" aria-labelledby="tabPart" aria-live="polite"></div>
    <div id="bom" class="pane" role="tabpanel" aria-labelledby="tabBom" hidden></div>
    <div id="build" class="pane" role="tabpanel" aria-labelledby="tabBuild" hidden></div>
  </main>
</div>
<div id="tip" hidden></div>`;
}

export function mountQ({ workshop, onAssembly, onSection, parts: PARTS, motions: MOTIONS = [], lang = "tr", background = null, title = "", note = "" }) {
  const L = UI[lang] || UI.tr;
  const MODES = { diy: { t: L.diy, long: L.diyL }, mod: { t: L.mod, long: L.modL }, buy: { t: L.buy, long: L.buyL } };
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s) => document.querySelector(s);
  const canvas = $("#c");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.6;
  const camera = new THREE.PerspectiveCamera(38, 1, 0.5, 2000);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  scene.add(new THREE.HemisphereLight(0xfff4e0, 0x2a2018, 0.6));
  const sun = new THREE.DirectionalLight(0xfff1dc, 2); sun.position.set(60, 100, 80); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -80, right: 80, top: 80, bottom: -80 }); sun.shadow.bias = -0.0004;
  scene.add(sun);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(400, 64), new THREE.ShadowMaterial({ opacity: 0.22 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  let grid = null;
  onTheme(() => {
    scene.background = new THREE.Color(background ?? cssVar("--scene-bg", "#1D1C19"));
    if (grid) { scene.remove(grid); grid.geometry.dispose(); grid.material.dispose(); }
    grid = new THREE.GridHelper(200, 40, cssVar("--grid-1", "#4A463D"), cssVar("--grid-2", "#34312B")); grid.position.y = 0.01; scene.add(grid);
  });

  // Build parts. Every mesh gets its own material copies so highlight and fade touch one part only.
  const base = new THREE.Group(); scene.add(base);
  const root = new THREE.Group(); base.add(root);
  const P = new Map();
  const maxStage = Math.max(...PARTS.map((p) => p.stage || 0));
  for (const def of PARTS) {
    const obj = def.build();
    const code = new THREE.MeshStandardMaterial({ color: def.color, roughness: 0.55, metalness: 0.05 });
    const meshes = [];
    obj.traverse((o) => {
      o.userData.part = def.id;
      if (o.isMesh) { o.material = o.material.clone(); o.userData.real = o.material; o.userData.code = code.clone(); meshes.push(o); }
    });
    root.add(obj);
    P.set(def.id, { def, obj, meshes, home: obj.position.clone(), dir: new THREE.Vector3(...(def.explode || [0, 0, 0])), t: 0, vis: true, fade: 1 });
  }
  // Assembly order: def.order if given; else carriers (explode 0) first, then the inner stages before the outer ones.
  const ORDER = PARTS.map((d, i) => ({ d, i })).sort((a, b) => {
    const oa = a.d.order ?? ((a.d.explode || [0, 0, 0]).every((v) => v === 0) ? -1 : 100 - (a.d.stage || 0));
    const ob = b.d.order ?? ((b.d.explode || [0, 0, 0]).every((v) => v === 0) ? -1 : 100 - (b.d.stage || 0));
    return oa - ob || a.i - b.i;
  }).map((x) => x.d.id);

  const ctx = { base, root, P, THREE };
  for (const m of MOTIONS) m.apply(0, ctx);

  const box3 = new THREE.Box3();
  const boundsOf = (obj) => { obj.updateWorldMatrix(true, true); return box3.setFromObject(obj).clone(); };
  const fitDist = (r) => { const v = THREE.MathUtils.degToRad(camera.fov / 2), h = Math.atan(Math.tan(v) * camera.aspect); return (r / Math.sin(Math.min(v, h))) * 1.08; };
  const VIEW_DIR = new THREE.Vector3(1.1, 0.75, 1.6).normalize();
  const all = boundsOf(root), center = all.getCenter(new THREE.Vector3());
  const radius = all.getSize(new THREE.Vector3()).length() * 0.5;
  for (const [, p] of P) p.obj.position.copy(p.home).add(p.dir);
  const allOut = boundsOf(root);
  for (const [, p] of P) p.obj.position.copy(p.home);
  const radiusOut = allOut.getSize(new THREE.Vector3()).length() * 0.5, centerOut = allOut.getCenter(new THREE.Vector3());
  controls.minDistance = radius * 0.4; controls.maxDistance = radiusOut * 8; controls.maxPolarAngle = Math.PI * 0.495;
  let camGoal = null;
  function overview(out) {
    const c = out ? centerOut : center, r = out ? radiusOut : radius;
    const dir = camera.position.clone().sub(controls.target); if (dir.lengthSq() < 1e-6) dir.copy(VIEW_DIR); dir.normalize();
    camGoal = { pos: c.clone().addScaledVector(dir, fitDist(r)), target: c.clone(), t0: performance.now() };
  }

  const S = { explode: 0, explodeGoal: 0, color: false, labels: true, isolate: false, sel: null, hover: null,
    motion: MOTIONS[0] || null, mt: 0, playing: false, audit: false, step: null, tab: "card" };
  function applyExplode(T) {
    const span = maxStage + 1;
    for (const [, p] of P) {
      const local = Math.min(Math.max(T * (span * 0.5 + 0.5) - (p.def.stage || 0) * 0.5, 0), 1);
      p.obj.position.copy(p.home).addScaledVector(p.dir, ease(local));
    }
  }

  // ---------- part list ----------
  const studyOnly=d=>d.make.inspect || (d.make.mode==="buy" && d.make.label);
  const supplies=PARTS.filter(d=>!studyOnly(d)), study=PARTS.filter(studyOnly);
  const studyHeading=lang==="en"?"Model notes":"Model bilgisi";
  if(!supplies.length)$("#tabBom").textContent=lang==="en"?"Components":"Bileşenler";
  const counts = { diy: 0, mod: 0, buy: 0 };
  for (const d of PARTS) counts[d.make?.mode] = (counts[d.make?.mode] || 0) + 1;
  const included = PARTS.filter(d=>d.make.label=== (lang==="en"?"On board":"Kartla gelir")).length;
  $("#summary").textContent = included
    ? (lang==="en" ? `${included} groups come with the board.` : `${included} parça grubu kartla birlikte gelir.`)
    : study.length ? (lang==="en" ? `${study.length} groups for inspection · ${supplies.length} external items` : `${study.length} inceleme grubu · ${supplies.length} harici parça`)
    : L.summary(PARTS.length, counts);
  const list = $("#parts");
  let lastGroup = null;
  for (const def of PARTS) {
    if (def.group !== lastGroup) { lastGroup = def.group; const g = document.createElement("li"); g.className = "grp"; g.textContent = def.group; list.append(g); }
    const mode = def.make?.mode || "buy";
    const li = document.createElement("li");
    li.innerHTML = `<input type="checkbox" checked aria-label="${esc(L.visible(def.name))}"><span class="sw" style="background:${def.color}"></span><button class="name"><span class="num">${PARTS.indexOf(def) + 1}</span><span class="nm">${esc(def.name)}</span><span class="tag ${mode}">${esc(def.make.label || MODES[mode].t)}</span></button>`;
    li.querySelector("input").addEventListener("change", (e) => { P.get(def.id).vis = e.target.checked; });
    const b = li.querySelector("button.name");
    b.addEventListener("click", () => { showTab("card"); select(def.id, true); });
    b.addEventListener("mouseenter", () => (S.hover = def.id));
    b.addEventListener("mouseleave", () => (S.hover = null));
    P.get(def.id).btn = b;
    list.append(li);
  }
  const labelsEl = $("#labels");
  for (const [, p] of P) { const d = document.createElement("div"); d.className = "lbl"; d.textContent = p.def.name; d.style.borderColor = p.def.color; labelsEl.append(d); p.lbl = d; }

  // ---------- explanation card ----------
  const ul = (a) => (a?.length ? `<ul>${a.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : `<p class="muted">${L.none}</p>`);
  const ol = (a) => (a?.length ? `<ol>${a.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>` : "");
  const sw = (c, n = 14) => `<span class="sw" style="display:inline-block;width:${n}px;height:${n}px;background:${c}"></span>`;
  // One part at a time: the short teaching text and Back/Next stay in view; making, sourcing, joining and the
  // "without it" note sit in closed drawers the learner opens when they want them (the open ones stay open).
  const openSec = new Set();
  const drawer = (k, title, body, cls = "") => `<details data-k="${k}" class="${cls}"${openSec.has(k) ? " open" : ""}><summary>${title}</summary><div class="dbody">${body}</div></details>`;
  function cardHTML(d) {
    const m = d.make || {}, mode = m.mode || "buy", i = PARTS.indexOf(d);
    const neighbours = (m.connects || []).map((id) => P.get(id)?.def).filter(Boolean);
    let h = `<div class="nav"><button data-nav="-1" ${i === 0 ? "disabled" : ""}>${L.back}</button>
      <span class="prog">${L.partN(i + 1, PARTS.length)}<span class="pbar"><i style="width:${((i + 1) / PARTS.length) * 100}%"></i></span></span>
      <button class="primary" data-nav="1">${i === PARTS.length - 1 ? L.done : L.fwd}</button></div>
    <h2>${sw(d.color)}${esc(d.name)}<span class="tag ${mode}">${esc(m.label || MODES[mode].t)}</span></h2>
    <p class="lead">${esc(d.plain)}</p>${d.like ? `<p class="like">${L.like}: ${esc(d.like)}</p>` : ""}
    <button data-assemble="${esc(d.id)}">${lang==="en" ? "Show in assembly" : "Montajda göster"} →</button>
    <div class="drawers">`;
    let how = `<p><b>${esc(m.label || MODES[mode].t)}.</b> ${esc(m.why || MODES[mode].long)}</p>
      <div class="meta">${m.difficulty ? `<span>${L.diff}: ${m.difficulty}/5</span>` : ""}${m.time ? `<span>${L.time}: ${esc(m.time)}</span>` : ""}${m.qty ? `<span>${L.qty}: ${esc(m.qty)}</span>` : ""}</div>`;
    if (m.safety) how += `<div class="safety"><b>${L.safety}:</b> ${esc(m.safety)}</div>`;
    if (mode !== "buy") how += `<div class="two"><div><h4>${L.mat}</h4>${ul(m.materials)}</div><div><h4>${L.tools}</h4>${ul(m.tools)}</div></div>`;
    if (m.steps?.length) how += `<h4 class="h4s">${L.steps}</h4>${ol(m.steps)}`;
    if (m.check) how += `<p class="chk"><b>${L.check}:</b> ${esc(m.check)}</p>`;
    h += drawer("how", mode === "mod" ? L.howMod : m.inspect ? L.check : mode === "buy" ? L.can : L.howDiy, how);
    const s = m.source;
    if (s) h += drawer("src", studyOnly(d) ? studyHeading : mode === "diy" ? L.srcDiy : L.srcBuy, `
        ${s.names?.length ? `<p><b>${studyOnly(d)?L.part:L.names}:</b> ${s.names.map(esc).join(" · ")}</p>` : ""}
        ${s.spec ? `<p><b>${studyOnly(d)?studyHeading:L.spec}:</b> ${esc(s.spec)}</p>` : ""}
        ${!studyOnly(d) && s.search?.length ? `<p class="muted mb0">${L.search}</p><div class="chips">${s.search.map((q) => `<button class="chip" data-copy="${esc(q)}">${esc(q)}</button>`).join("")}</div>` : ""}
        ${s.where?.length ? `<p class="mb2"><b>${L.where}:</b></p>${ul(s.where)}` : ""}
        ${s.alt ? `<p class="mt8"><b>${L.alt}:</b> ${esc(s.alt)}</p>` : ""}
        ${s.links?.length ? `<p class="mt8">${s.links.map((l) => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.t)}</a>`).join(" · ")}</p>` : ""}`);
    if (m.joins || neighbours.length) h += drawer("join", L.joins, `${m.joins ? `<p>${esc(m.joins)}</p>` : ""}
        ${neighbours.length ? `<div class="chips">${neighbours.map((n) => `<button class="chip" data-go="${n.id}" style="border-color:${n.color}">${esc(n.name)}</button>`).join("")}</div>` : ""}`);
    if (d.without || d.detail) h += drawer("more", L.moreInfo, `${d.without ? `<p>${esc(d.without)}</p>` : ""}${d.detail ? `<p class="like">${esc(d.detail)}</p>` : ""}`);
    return h + "</div>";
  }
  const startHTML = () => `<h2>${esc(L.start(title || L.parts))}</h2><p class="lead">${L.startT(PARTS.length)}</p>
    ${note ? `<p class="muted">${esc(note)}</p>` : ""}
    <div class="nav start"><button class="primary" data-nav="first">${L.startB}</button><span class="muted">${L.orTap}</span></div>`;
  const card = $("#card");
  card.innerHTML = startHTML();
  card.addEventListener("toggle", (e) => { const k = e.target.dataset?.k; if (k) e.target.open ? openSec.add(k) : openSec.delete(k); }, true);
  card.addEventListener("click", async (e) => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.assemble) return showTab("build", stepIndex.get(t.dataset.assemble));
    if (t.dataset.nav === "first") select(PARTS[0].id, true);
    else if (t.dataset.nav) {
      const i = PARTS.findIndex((d) => d.id === S.sel) + +t.dataset.nav;
      if (PARTS[i]) select(PARTS[i].id, true);
      else if (i >= PARTS.length) { select(null); card.innerHTML = startHTML(); overview(false); }
    }
    else if (t.dataset.go) select(t.dataset.go, true);
    else if (t.dataset.copy) { try { await navigator.clipboard.writeText(t.dataset.copy); t.textContent = L.copied; setTimeout(() => (t.textContent = t.dataset.copy), 1200); } catch { /* clipboard blocked: the text stays visible */ } }
  });
  let phone;
  function focusPart(id){
    applyExplode(0);
    const b=boundsOf(P.get(id).obj), c=b.getCenter(new THREE.Vector3());
    const r=Math.max(b.getSize(new THREE.Vector3()).length()/2,radius*.065);
    const dir=camera.position.clone().sub(controls.target).normalize();
    camGoal={pos:c.clone().addScaledVector(dir,fitDist(r)*1.18),target:c,t0:performance.now()};
  }
  function select(id, focus = false) {
    S.sel = id;
    for (const [k, p] of P) p.btn.setAttribute("aria-current", k === id ? "true" : "false");
    phone?.render();
    if (!id) { if (S.step === null) card.innerHTML = startHTML(); return; }
    if(S.tab!=="build") P.get(id).btn.scrollIntoView({ block: "nearest", inline: "nearest" });
    card.innerHTML = cardHTML(P.get(id).def);
    if (focus && S.isolate) focusPart(id);
    else if (focus) {
      const b = boundsOf(P.get(id).obj), c = b.getCenter(new THREE.Vector3()), r = Math.max(b.getSize(new THREE.Vector3()).length(), radius * 0.7);
      const dir = camera.position.clone().sub(controls.target).normalize();
      camGoal = { pos: c.clone().addScaledVector(dir, fitDist(r * 0.5) * 1.3), target: c, t0: performance.now() };
    }
    updateToCard();
  }

  // ---------- bill of materials ----------
  const TOOLS_ALL = [...new Set(PARTS.flatMap((d) => d.make?.tools || []))];
  const makeTable=(parts,study)=>`<div class="tw"><table><thead><tr><th>${L.part}</th><th>${L.way}</th>
    ${study?"":`<th>${L.qty}</th>`}<th>${study?studyHeading:L.need}</th></tr></thead><tbody>${parts.map(d=>{
      const m=d.make, mode=m.mode;
      const what=study ? (m.source?.spec || m.joins) : mode==="buy" ? m.source.names.join(" · ") : m.materials.join(", ");
      return `<tr class="pick" data-id="${d.id}"><td>${sw(d.color,10)} ${esc(d.name)}</td>
        <td><span class="tag ${mode}">${esc(m.label || MODES[mode].t)}</span></td>
        ${study?"":`<td>${esc(m.qty || "1")}</td>`}<td>${esc(what)}</td></tr>`;
    }).join("")}</tbody></table></div>`;
  $("#bom").innerHTML = (supplies.length ? `<p class="muted">${L.bomT}</p>${makeTable(supplies,false)}` : "") +
    (study.length ? `<h3 class="h3t">${lang==="en"?"On the model · no separate purchase":"Modelde incele · ayrıca alınmaz"}</h3>${makeTable(study,true)}` : "") +
    `    ${TOOLS_ALL.length ? `<h3 class="h3t">${L.allTools}</h3><div class="chips">${TOOLS_ALL.map((t) => `<span class="chip">${esc(t)}</span>`).join("")}</div>` : ""}`;
  $("#bom").addEventListener("click", (e) => { const r = e.target.closest("tr[data-id]"); if (r) { showTab("card"); select(r.dataset.id, true); } });

  // ---------- guided assembly ----------
  const stepIndex = new Map(ORDER.map((id, n) => [id, n]));
  const build = $("#build");
  const guide = assemblyGuide({build, ordered:ORDER.map(id=>P.get(id).def), workshop, lang, L, esc, ol,
    scrub:MOTIONS.length>0, motion: !reduced && MOTIONS.length ? (MOTIONS[0].name || L.btnMotion) : ""});
  if (guide.template) $("#bom").insertAdjacentHTML("afterbegin",guide.template+
    `<br><a class="pattern" href="./ibmpc-kaliplar.pdf" target="_blank" rel="noopener">${lang==="en"?"All ten A4 sheets · PDF":"10 A4 kalıbın tümü · PDF"}</a>`);
  const fit = $("#fitPart");
  const practice=document.createElement("button");
  practice.id="selfBuild";
  fit.before(practice);
  let handsOn=false;
  function practiceLabel(){
    practice.setAttribute("aria-pressed",String(handsOn));
    practice.textContent=handsOn?(lang==="en"?"Show me":"Rehbere dön"):(lang==="en"?"Build it":"Kendin kur");
  }
  practiceLabel();
  practice.onclick=()=>{
    handsOn=!handsOn;
    practiceLabel();
    goStep(S.step??0);
  };
  if(workshop?.lesson){
    const use=document.createElement("a");
    use.id="useDevice";use.href=workshop.lesson;
    use.textContent=lang==="en"?"Use →":"Kullanım →";
    $("#tabs").after(use);
    const row=document.createElement("div");
    row.className="bench-tabs";
    use.before(row);
    row.append($("#tabs"),use);
  }
  const section = workshop?.section;
  if (section) {
    const toggleSection = document.createElement("button");
    toggleSection.id = "sectionToggle";
    const diagram = document.createElement("div");
    diagram.id = "sectionView";
    diagram.innerHTML = section;
    workshop.setupSection?.(diagram);
    fit.before(diagram,toggleSection);
    const showSection = open => {
      diagram.hidden = !open;
      onSection?.(open);
      fit.inert = open;
      hand.show(!open && !fit.hidden);
      canvas.inert = open;
      toggleSection.setAttribute("aria-pressed",String(open));
      toggleSection.textContent = open ? (lang==="en" ? "3D model" : "3B model") : (workshop.sectionName || (lang==="en" ? "Cross section" : "Kesit"));
    };
    diagram.hidden=true;
    toggleSection.setAttribute("aria-pressed","false");
    toggleSection.textContent=workshop.sectionName || (lang==="en"?"Cross section":"Kesit");
    toggleSection.onclick = () => showSection(diagram.hidden);
  }
  let lastStep = 0, offset = 0, lifted = false;
  function toggleFit(out) {
    lifted = out;
    phone?.placement(handsOn && out);
    fit.textContent = out ? (lang==="en" ? "Fit part" : "Yerine tak") : (lang==="en" ? "Lift part" : "Parçayı ayır");
  }
  let manual=false;
  const hand=manualFit({canvas,camera,controls,pick,boundsOf,en:lang==="en",
    current:()=>S.step===null?null:P.get(ORDER[S.step]),
    read:()=>offset,
    write:t=>{manual=true;camGoal=null;offset=t;toggleFit(t>0);}
  });
  fit.onclick = () => {manual=false; toggleFit(!lifted);};
  function setStep(n) {
    const entering = S.step === null;
    stopMotion();
    if (section && !$("#sectionView").hidden) $("#sectionToggle").click();
    S.step = n;
    practice.hidden=n===null;
    const badge = $("#stepBadge");
    fit.hidden = true;
    manual=false;hand.show(false);
    if (n === null) {
      phone?.placement(false);
      badge.style.display = "none";
      if (S.tab==="build") { guide.render(null); select(null); }
      return;
    }
    lastStep = n;
    guide.render(n);
    const part = P.get(ORDER[n]), d = part.def;
    badge.style.display = "block"; badge.textContent = L.badge(n + 1, ORDER.length, d.name);
    S.explode = S.explodeGoal = 0; slider.value = 0; $("#btnExplode").setAttribute("aria-pressed", false);
    S.sel = d.id;
    for (const [k, p] of P) p.btn.setAttribute("aria-current", k === d.id ? "true" : "false");
    card.innerHTML = cardHTML(d);
    fit.hidden = !part.dir.lengthSq() && !handsOn;
    hand.show(!fit.hidden);
    toggleFit(handsOn);
    offset = handsOn || !reduced ? 1 : 0;
    phone?.render();
    if (entering) overview(false);
  }
  function goStep(n) {
    setStep(n);
    onAssembly?.(true, ORDER[n],handsOn);
    $("#learn").scrollTop = 0;
    if ($("#stage").getBoundingClientRect().top < 0) $("#stage").scrollIntoView({block:"start"});
  }
  function advance(dir) {
    const n = S.step === null ? ORDER.length-1 : S.step+dir;
    if (n>=0) goStep(n===ORDER.length ? null : n);
  }
  build.addEventListener("input",e=>{
    if(e.target.id!=="cycle")return;
    stopMotion();
    build.querySelector('[data-step="play"]')?.setAttribute("aria-pressed","false");
    S.mt=Number(e.target.value)/100;
    S.motion.apply(S.mt,ctx);
    e.target.nextElementSibling.value=e.target.value+"%";
  });
  build.addEventListener("click", e => {
    const trace=e.target.closest("[data-trace]");
    if(trace){
      const id=ORDER[Number(trace.dataset.trace)];
      const active=S.sel===id?null:id;
      select(active);
      const badge=$("#stepBadge");
      badge.style.display=active?"block":"none";
      badge.textContent=active?P.get(active).def.name:"";
      if(active && $("#stage").getBoundingClientRect().top<0) $("#stage").scrollIntoView({block:"start"});
      for(const b of build.querySelectorAll("[data-trace]"))b.setAttribute("aria-pressed",String(ORDER[Number(b.dataset.trace)]===active));
      $("#explain").textContent=active?P.get(active).def.make.joins:"";
      return;
    }
    const li = e.target.closest("#steps li");
    if (li) return goStep(+li.dataset.n);
    const b = e.target.closest("button[data-step]");
    if (!b) return;
    switch (b.dataset.step) {
      case "details": $("#instruction section").scrollIntoView({block:"start"}); break;
      case "prev": advance(-1); break;
      case "next": advance(1); break;
      case "restart": goStep(0); break;
      case "play":
        if (section && !$("#sectionView").hidden) $("#sectionToggle").click();
        $("#btnMotion").click();
        b.setAttribute("aria-pressed",String(S.playing));
        if ($("#stage").getBoundingClientRect().top<0) $("#stage").scrollIntoView({block:"start"});
        break;
    }
  });

  // ---------- tabs ----------
  function showTab(name, n = lastStep) {
    const leavingBuild = S.tab==="build" && name!=="build";
    S.tab = name;
    for (const [tab, pane] of [["tabPart", "card"], ["tabBom", "bom"], ["tabBuild", "build"]]) {
      $("#" + tab).setAttribute("aria-selected", pane === name); $("#" + pane).hidden = pane !== name;
    }
    $("#q-root").classList.toggle("building",name==="build");
    resize();
    if (name==="build") {
      S.isolate=false;
      $("#btnIsolate").setAttribute("aria-pressed","false");
      goStep(n);
    }
    else if (leavingBuild) {
      onAssembly?.(false, name==="card" ? S.sel : null);
      setStep(null);
      overview(false);
    }
    if(name!=="build")phone?.sync();
    updateToCard();
  }
  $("#tabPart").addEventListener("click", () => {if(S.tab!=="card")showTab("card");});
  $("#tabBom").addEventListener("click", () => showTab("bom"));
  $("#tabBuild").addEventListener("click", () => {
    if(S.tab!=="build")showTab("build",S.sel?stepIndex.get(S.sel):lastStep);
  });

  let cardVisible = false;
  new IntersectionObserver((es) => { cardVisible = es[0].isIntersecting; updateToCard(); }, { threshold: 0.05 }).observe($("#main"));
  function updateToCard() { $("#toCard").style.display = S.tab==="card" && S.sel && !cardVisible ? "block" : "none"; }
  $("#toCard").addEventListener("click", () => $("#main").scrollIntoView({ behavior: reduced ? "auto" : "smooth" }));

  // ---------- picking: a drag over 6 px rotates, a shorter one clicks ----------
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function pick(ev) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    for (const h of ray.intersectObject(root, true)) {
      const p = P.get(h.object.userData.part);
      if (!p || !p.obj.visible || p.fade < 0.3) continue;
      return h.object.userData.part;
    }
    return null;
  }
  let downAt = null;
  canvas.addEventListener("pointerdown", (e) => { downAt = [e.clientX, e.clientY]; camGoal = null; });
  canvas.addEventListener("pointerup", (e) => {
    if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;
    if (S.tab==="build") return;
    const id = pick(e); if (id) showTab("card"); select(id, !!id); if (!id) updateToCard();
  });
  const tip = $("#tip");
  canvas.addEventListener("pointermove", (e) => {
    if (e.buttons) { tip.hidden = true; return; }
    const id = pick(e); S.hover = id;
    canvas.style.cursor = id ? "pointer" : "grab";
    if (id) { tip.hidden = false; tip.textContent = `${P.get(id).def.name} · ${P.get(id).def.make.label || MODES[P.get(id).def.make.mode].t}`; tip.style.left = e.clientX + 14 + "px"; tip.style.top = e.clientY + 12 + "px"; }
    else tip.hidden = true;
  });
  canvas.addEventListener("pointerleave", () => { tip.hidden = true; S.hover = null; });

  // ---------- toolbar and keys ----------
  function stopMotion() {
    if (!S.playing && !S.mt) return;
    S.playing = false;
    S.mt = 0;
    S.motion.apply(0, ctx);
    $("#btnMotion").setAttribute("aria-pressed", false);
  }
  const slider = $("#explode");
  const toggle = (btn, key) => { S[key] = !S[key]; btn.setAttribute("aria-pressed", S[key]); };
  slider.addEventListener("input", () => { stopMotion(); S.explodeGoal = +slider.value; $("#btnExplode").setAttribute("aria-pressed", S.explodeGoal > 0.5); });
  $("#btnExplode").addEventListener("click", () => { stopMotion(); S.explodeGoal = S.explodeGoal > 0.5 ? 0 : 1; slider.value = S.explodeGoal; $("#btnExplode").setAttribute("aria-pressed", S.explodeGoal > 0.5); overview(S.explodeGoal > 0); });
  slider.addEventListener("change", () => { overview(S.explodeGoal > 0); });
  $("#btnMore").addEventListener("click", (e) => {
    const open = e.currentTarget.getAttribute("aria-expanded") !== "true";
    e.currentTarget.setAttribute("aria-expanded", open); $("#barMore").hidden = !open; $("#learn").classList.toggle("adv", open);
  });
  $("#btnColor").addEventListener("click", (e) => toggle(e.currentTarget, "color"));
  $("#btnLabels").addEventListener("click", (e) => toggle(e.currentTarget, "labels"));
  $("#btnIsolate").addEventListener("click", (e) => toggle(e.currentTarget, "isolate"));
  if (MOTIONS.length) {
    const b = $("#btnMotion"); b.hidden = false; b.textContent = MOTIONS[0].name || L.btnMotion;
    b.addEventListener("click", () => {
      if (S.playing) return stopMotion();
      if (S.step!==null) setStep(null);
      S.explodeGoal = 0;
      slider.value = 0;
      $("#btnExplode").setAttribute("aria-pressed", false);
      S.playing = true;
      b.setAttribute("aria-pressed", true);
      overview(false);
    });
  }
  $("#btnReset").addEventListener("click", () => { stopMotion(); S.explodeGoal = 0; slider.value = 0; setStep(null); select(null); updateToCard(); camera.position.copy(center).addScaledVector(VIEW_DIR, 1e-3 + radius); overview(false); $("#btnExplode").setAttribute("aria-pressed", false); });
  addEventListener("keydown", (e) => {
    if (e.target.closest?.("input, textarea, select") || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (S.tab==="build") {
      if (k==="escape") showTab("card");
      if (k==="arrowright" && S.step!==null) advance(1);
      if (k==="arrowleft") advance(-1);
      return;
    }
    if (k === "escape") { setStep(null); select(null); updateToCard(); }
    else if (k === "e") $("#btnExplode").click();
    else if (k === "c") $("#btnColor").click();
    else if (k === "l") $("#btnLabels").click();
    else if (k === "i") $("#btnIsolate").click();
    else if (k === "r") $("#btnReset").click();
    else if (k === "m" && MOTIONS.length) $("#btnMotion").click();
    else if ((k === "arrowright" || k === "arrowleft") && S.sel) {
      const i = PARTS.findIndex((d) => d.id === S.sel) + (k === "arrowright" ? 1 : -1); if (PARTS[i]) select(PARTS[i].id, true);
    }
  });

  function resize() {
    const r = canvas.parentElement.getBoundingClientRect();
    renderer.setSize(r.width, r.height, false); camera.aspect = r.width / r.height; camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas.parentElement); resize();
  camera.position.copy(center).addScaledVector(VIEW_DIR, fitDist(radius)); controls.target.copy(center);

  // ---------- frame loop ----------
  const tmp = new THREE.Vector3(), HL = new THREE.Color();
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    // The first RAF timestamp can predate setup. A negative delta overflows reduced-motion easing.
    const dt = Math.max(0, Math.min((now - last) / 1000, 0.05)); last = now;
    if (S.audit) return; // the audit owns the pose while it runs
    const rate = reduced ? 1e3 : 1;
    S.explode = follow(S.explode, S.explodeGoal, 3.2 * rate, dt);
    if (camGoal) {
      camera.position.lerp(camGoal.pos, 1 - Math.exp(-4 * rate * dt));
      controls.target.lerp(camGoal.target, 1 - Math.exp(-4 * rate * dt));
      if (now - camGoal.t0 > 1500 || (camera.position.distanceTo(camGoal.pos)<0.02 && controls.target.distanceTo(camGoal.target)<0.02)) {
        camera.position.copy(camGoal.pos);
        controls.target.copy(camGoal.target);
        camGoal=null;
      }
    }
    controls.minDistance=radius*(S.isolate ? .05 : .4);
    controls.update();
    if (S.motion && S.playing && S.explode < 0.001 && !reduced) { S.mt = (S.mt + dt / (S.motion.duration || 4)) % 1; S.motion.apply(S.mt, ctx); }
    if(S.playing && S.tab==="build"){
      const cycle=$("#cycle");
      if(cycle){cycle.value=String(Math.round(100*S.mt));cycle.nextElementSibling.value=cycle.value+"%";const range=$("#phoneCycle");if(range)range.value=cycle.value;}
    }
    applyExplode(S.explode);
    if (S.step!==null) {
      // Move the active joint or a model-specific subassembly, never the camera.
      if (!manual) offset = reduced ? Number(lifted) : THREE.MathUtils.clamp(offset + (lifted ? 1 : -1)*dt/0.95,0,1);
      hand.sync(offset);
      const active = P.get(ORDER[S.step]);
      const travel = Math.min(1, radius * 0.39 / (active.dir.length() || 1));
      if (handsOn && !active.dir.lengthSq())active.obj.position.y+=radius*.35*ease(offset);
      else if (!workshop?.place?.(active.def.id, ease(offset), P))
        active.obj.position.addScaledVector(active.dir, travel*ease(offset));
    }
    const shown = [];
    const r = canvas.getBoundingClientRect();
    for (const [id, p] of P) {
      const built = S.step === null || stepIndex.get(id) <= S.step;
      const fadeGoal = !built || (S.tab!=="build" && !p.vis) ? 0 : S.step !== null ? (S.sel === id ? 1 : 0.78) : S.sel && S.sel !== id ? (S.isolate ? 0 : 0.28) : 1;
      p.fade = follow(p.fade, fadeGoal, 8 * rate, dt);
      p.obj.visible = p.fade > 0.02;
      const hot = S.hover === id || S.sel === id;
      for (const m of p.meshes) {
        const mt = S.color ? m.userData.code : m.userData.real;
        if (m.material !== mt) m.material = mt;
        const tr = p.fade < 0.99 || !!mt.userData.glass; if (mt.transparent !== tr) { mt.transparent = tr; mt.needsUpdate = true; }
        mt.opacity = (mt.userData.glass ?? 1) * p.fade; mt.depthWrite = p.fade > 0.6;
        HL.set(p.def.color).multiplyScalar(hot ? (S.hover === id ? 0.3 : 0.16) : 0);
        if (mt.emissive && !mt.userData.glow) mt.emissive.copy(HL);
      }
      const show = S.tab!=="build" && S.labels && p.obj.visible && p.fade > 0.5 && (S.explode > 0.35 || S.sel === id || S.hover === id);
      if (show) {
        const b = boundsOf(p.obj); tmp.set((b.min.x + b.max.x) / 2, b.max.y, (b.min.z + b.max.z) / 2).project(camera);
        const vis = tmp.z < 1 && Math.abs(tmp.x) < 1.05 && Math.abs(tmp.y) < 1.05;
        p.lbl.style.left = ((tmp.x + 1) / 2) * r.width + "px"; p.lbl.style.top = ((1 - tmp.y) / 2) * r.height - 4 + "px";
        if (vis) shown.push({ p, x: ((tmp.x + 1) / 2) * r.width, y: ((1 - tmp.y) / 2) * r.height, pri: S.sel === id || S.hover === id ? 0 : 1 });
        else p.lbl.style.opacity = 0;
      } else p.lbl.style.opacity = 0;
    }
    shown.sort((a, b) => a.pri - b.pri);
    const placed = [];
    for (const Lb of shown) {
      const w = Lb.p.lbl.offsetWidth || 80, hh = 20, bx = { x0: Lb.x - w / 2, x1: Lb.x + w / 2, y0: Lb.y - hh, y1: Lb.y };
      const hit = placed.some((q) => bx.x0 < q.x1 && bx.x1 > q.x0 && bx.y0 < q.y1 && bx.y1 > q.y0);
      Lb.p.lbl.style.opacity = hit ? 0 : 1; if (!hit) placed.push(bx);
    }
    renderer.render(scene, camera);
  }
  phone=phoneBench({S,P,ORDER,lang,workshop,select,showTab,overview,stopMotion,focusPart});
  phone.sync();
  requestAnimationFrame(frame);
  const api = { S, P, PARTS, ORDER, select, setStep, showTab, camera, controls, root, base, ctx, applyExplode, MOTIONS, THREE };
  window.__exploded = api; // test and audit hook (the skill's check reads this)
  return api;
}
