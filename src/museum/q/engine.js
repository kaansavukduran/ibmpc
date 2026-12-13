import {partView} from "../tour-camera.js";
import {lessonBench} from "./bench.js";
import { manualFit } from "./fit.js";
// exploded-3d-q engine for the museum (PLAN-BIRLESIK section 0). It is the ENGINE part of the skill's starter
// (.claude/skills/exploded-3d-q/assets/starter.html) moved into a module, in the museum's look (paper, ink, one cyan),
// in two languages. The DOM ids and window.__exploded are the ones the skill's check (audit.js + content rules) expects.
// Content: { title, parts: [{ id, name, group, color, explode, stage, mass, plain, like, without, detail, make, order?, build }],
//            motions: [{ name, duration, apply(t, ctx) }] }. Units cm, y up, the object stands on y = 0.
import { partPreview } from "./preview.js";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { onTheme, cssVar } from "../../shared/theme.ts";

export const UI = {
  tr: {
    diy: "Kendin yap", mod: "Hazırı uyarla", buy: "Hazır al",
    explode: "Parçalara ayır", explodeAria: "Parçalara ayırma miktarı", btnExplode: "Ayır", btnColor: "Renk kodu", btnLabels: "Etiketler",
    btnIsolate: "Sadece seçili", btnMotion: "Hareket", btnReset: "Sıfırla", toCard: "Açıklamaya in",
    tabPart: "Parça", tabBom: "Malzeme", tabBuild: "Montaj", parts: "Parçalar", view: "Görünüm",
    canvas: "Döndürülebilir 3B model. Parçaları aşağıdaki listeden de seçebilirsin.",
    more: "Diğer araçlar", partN: (i, n) => `Parça ${i} / ${n}`, back: "‹ Geri", fwd: "İleri ›", done: "Bitti: bütün model",
  },
  en: {
    diy: "Make it", mod: "Adapt", buy: "Buy",
    explode: "Take apart", explodeAria: "How far apart", btnExplode: "Explode", btnColor: "Colour code", btnLabels: "Labels",
    btnIsolate: "Selected only", btnMotion: "Motion", btnReset: "Reset", toCard: "Go to the card",
    tabPart: "Part", tabBom: "Materials", tabBuild: "Assembly", parts: "Parts", view: "View",
    canvas: "A 3D model you can rotate. You can also pick the parts from the list below.",
    more: "More tools", partN: (i, n) => `Part ${i} / ${n}`, back: "‹ Back", fwd: "Next ›", done: "Done: whole model",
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
  <div id="fitDock">
    <button id="replayFit" class="primary"></button>
    <button id="fitPart" hidden></button>
  </div>
  <button id="separate" hidden></button>
  <div id="bar" role="toolbar" aria-label="${esc(L.view)}">
    <button id="solo"></button>
    <button id="btnExplode" aria-pressed="false" title="E">${esc(L.btnExplode)}</button>
    <button id="btnMotion" aria-pressed="false" title="M" hidden>${esc(L.btnMotion)}</button>

    <button id="btnMore" aria-label="${esc(L.more)}" aria-expanded="false" aria-controls="barMore">•••</button>
    <div id="barMore" hidden>
      <button id="btnReset" title="R">${esc(L.btnReset)}</button>
      <label>${esc(L.explode)} <input id="explode" type="range" min="0" max="1" step="0.01" value="0" aria-label="${esc(L.explodeAria)}"></label>
      <button id="btnColor" aria-pressed="false" title="C">${esc(L.btnColor)}</button>
      <button id="btnLabels" aria-pressed="true" title="L">${esc(L.btnLabels)}</button>

    </div>
  </div>
  <div id="labels"></div>
</div>
<div id="learn">
  <main id="main">
    <div id="tabs" role="tablist">
      <button role="tab" id="tabPart" aria-selected="true" aria-controls="lesson">${esc(L.tabPart)}</button>
      <button role="tab" id="tabBom" aria-selected="false" aria-controls="lesson">${esc(L.tabBom)}</button>
      <button role="tab" id="tabBuild" aria-selected="false" aria-controls="lesson">${esc(L.tabBuild)}</button>
    </div>
    <div id="lesson" role="tabpanel" aria-labelledby="tabPart"></div>
  </main>
</div>
<div id="tip" hidden></div>`;
}

export function mountQ({ workshop, onAssembly, onSection, parts: PARTS, motions: MOTIONS = [], lang = "tr", background = null, title = "", note = "" }) {
  const L = UI[lang] || UI.tr;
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
    P.set(def.id, { def, obj, meshes, lift:0, home: obj.position.clone(), dir: new THREE.Vector3(...(def.explode || [0, 0, 0])), t: 0, vis: true, fade: 1 });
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

  const S = { apart:true, explode: 0, explodeGoal: 0, color: false, labels: true, isolate: false, sel: null, hover: null,
    motion: MOTIONS[0] || null, mt: 0, playing: false, audit: false, step: null, tab: "card" };
  function applyExplode(T) {
    const span = maxStage + 1;
    for (const [, p] of P) {
      const local = Math.min(Math.max(T * (span * 0.5 + 0.5) - (p.def.stage || 0) * 0.5, 0), 1);
      p.obj.position.copy(p.home).addScaledVector(p.dir, ease(local));
    }
  }

  const labelsEl = $("#labels");
  for (const [, p] of P) { const d = document.createElement("div"); d.className = "lbl"; d.textContent = p.def.name; d.style.borderColor = p.def.color; labelsEl.append(d); p.lbl = d; }

  let bench;
  let previewId=null;
  onTheme(()=>{previewId=S.sel;});
  function focusPart(id){
    applyExplode(0);
    const b=boundsOf(P.get(id).obj), c=b.getCenter(new THREE.Vector3());
    const r=Math.max(b.getSize(new THREE.Vector3()).length()/2,radius*.065);
    const dir=camera.position.clone().sub(controls.target).normalize();
    camGoal={pos:c.clone().addScaledVector(dir,fitDist(r)*1.18),target:c,t0:performance.now()};
  }
  // The selected part follows its own separation axis. A stationary support
  // slides sideways so the learner can also see its shape.
  for(const p of P.values()){
    p.shift=p.dir.clone();
    if(!p.shift.lengthSq())p.shift.set(1,0,0);
    const size=boundsOf(p.obj).getSize(new THREE.Vector3()).length();
    p.shift.setLength(Math.min(radius*.45,Math.max(radius*.16,size*.5)));
  }
  function inspect(id){
    const p=P.get(id);
    const dir=camera.position.clone().sub(controls.target);
    camGoal=partView(camera,p.obj,[p.home,p.home.clone().add(p.shift)],dir,radius*1.25);
  }
  function select(id, focus = false) {
    S.sel = id;
    S.apart=S.tab==="card"&&!S.isolate&&!S.explodeGoal;
    bench?.render();
    if(!id)return;
    if (focus && S.isolate) focusPart(id);
    else if (focus && S.apart) inspect(id);
    else if (focus) {
      const b = boundsOf(P.get(id).obj), c = b.getCenter(new THREE.Vector3()), r = Math.max(b.getSize(new THREE.Vector3()).length(), radius * 0.7);
      const dir = camera.position.clone().sub(controls.target).normalize();
      camGoal = { pos: c.clone().addScaledVector(dir, fitDist(r * 0.5) * 1.3), target: c, t0: performance.now() };
    }
  }

  // ---------- guided assembly ----------
  const stepIndex=new Map(ORDER.map((id,n)=>[id,n]));
  const en=lang==="en";
  const replayButton=$("#replayFit");
  const dock=$("#fitDock");
  const fit = $("#fitPart");
  const practice=document.createElement("button");
  practice.id="selfBuild";
  dock.before(practice);
  let handsOn=false;
  function practiceLabel(){
    dock.classList.toggle("manual",handsOn||reduced);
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
    dock.before(diagram,toggleSection);
    const showSection = open => {
      diagram.hidden = !open;
      onSection?.(open);
      dock.hidden=open||S.step===null;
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
    bench?.placement(handsOn && out);
    fit.textContent = out ? (lang==="en" ? "Fit part" : "Yerine tak") : (lang==="en" ? "Lift part" : "Parçayı ayır");
  }
  let manual=false;
  const hand=manualFit({canvas,camera,controls,pick,boundsOf,en:lang==="en",
    current:()=>S.step===null?null:P.get(ORDER[S.step]),
    read:()=>offset,
    write:t=>{endReplay();manual=true;camGoal=null;offset=t;toggleFit(t>0);}
  });
  // One repeatable out–hold–in motion. The part, its linked subassembly and
  // manual placement all use the same normalised distance and easing.
  let replayTime=null,replayStart=0,paused=false;
  function endReplay(){
    replayTime=null;
    paused=false;
    replayButton.style.removeProperty("--played");
    replayButton.textContent=en?"Watch fit":"Takılışı izle";
    replayButton.setAttribute("aria-pressed","false");
  }
  function replay(automatic=false){
    if(S.step===null)return;
    if(section && !$("#sectionView").hidden)$("#sectionToggle").click();
    if(handsOn || reduced)return;
    if(replayTime!==null&&!automatic)paused=!paused;
    else{
      manual=false;
      paused=false;
      replayStart=offset;
      replayTime=0;
    }
    if(paused)toggleFit(offset>=.5);
    replayButton.textContent=paused?(en?"Resume":"Devam et"):(en?"Pause":"Duraklat");
    replayButton.setAttribute("aria-pressed",String(!paused));
  }
  fit.onclick=()=>{
    const lift=replayTime===null?!lifted:offset<.5;
    endReplay();manual=false;toggleFit(lift);
  };
  replayButton.onclick=()=>replay();
  function setStep(n) {
    endReplay();
    const entering = S.step === null;
    stopMotion();
    if (section && !$("#sectionView").hidden) $("#sectionToggle").click();
    S.step = n;
    practice.hidden=n===null;
    dock.hidden=n===null;
    fit.hidden = true;
    manual=false;hand.show(false);
    if (n === null) {
      bench?.placement(false);

      if (S.tab==="build") select(null);
      return;
    }
    lastStep = n;

    const part = P.get(ORDER[n]), d = part.def;

    S.explode = S.explodeGoal = 0; slider.value = 0; $("#btnExplode").setAttribute("aria-pressed", false);
    S.sel = d.id;
    fit.hidden=false;
    hand.show(!fit.hidden);
    toggleFit(handsOn);
    offset = handsOn || !reduced ? 1 : 0;
    hand.sync(offset);
    bench?.render();
    if (entering) overview(false);
  }
  function goStep(n) {
    setStep(n);
    onAssembly?.(true, ORDER[n],handsOn);
  }
  function scrub(t){
    stopMotion();
    S.mt=t;
    S.motion.apply(t,ctx);
  }

  // ---------- tabs ----------
  function showTab(name, n = lastStep) {
    if(!$("#barMore").hidden)$("#btnMore").click();
    const leavingBuild = S.tab==="build" && name!=="build";
    S.tab = name;
    S.apart=name==="card"&&!S.isolate&&!S.explodeGoal;
    if(name!=="card")$("#separate").hidden=true;
    for (const [tab, pane] of [["tabPart", "card"], ["tabBom", "bom"], ["tabBuild", "build"]]) {
      $("#"+tab).setAttribute("aria-selected",pane===name);
      if(pane===name)$("#lesson").setAttribute("aria-labelledby",tab);
    }
    $("#q-root").classList.toggle("building",name==="build");
    resize();
    if (name==="build") {
      S.isolate=false;

      goStep(n);
    }
    else if (leavingBuild) {
      onAssembly?.(false, name==="card" ? S.sel : null);
      setStep(null);
      overview(false);
    }
    if(name!=="build")bench?.sync();
    if(S.apart&&S.sel)inspect(S.sel);

  }
  $("#tabPart").addEventListener("click", () => {if(S.tab!=="card")showTab("card");});
  $("#tabBom").addEventListener("click", () => showTab("bom"));
  $("#tabBuild").addEventListener("click", () => {
    if(S.tab!=="build")showTab("build",S.sel?stepIndex.get(S.sel):lastStep);
  });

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
    const id = pick(e); if (id) showTab("card"); select(id, !!id); if(!id){S.isolate=false;overview(false);}
  });
  const tip = $("#tip");
  canvas.addEventListener("pointermove", (e) => {
    if (e.buttons) { tip.hidden = true; return; }
    const id = pick(e); S.hover = id;
    canvas.style.cursor = id ? "pointer" : "grab";
    if (id) { tip.hidden = false; tip.textContent = `${P.get(id).def.name} · ${P.get(id).def.make.label || L[P.get(id).def.make.mode]}`; tip.style.left = e.clientX + 14 + "px"; tip.style.top = e.clientY + 12 + "px"; }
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
  slider.addEventListener("input", () => { stopMotion(); S.apart=false; S.isolate=false; S.explodeGoal = +slider.value; $("#btnExplode").setAttribute("aria-pressed", S.explodeGoal > 0.5); });
  $("#btnExplode").addEventListener("click", () => { stopMotion(); S.apart=false; if(S.explodeGoal===0)S.isolate=false; S.explodeGoal = S.explodeGoal > 0.5 ? 0 : 1; slider.value = S.explodeGoal; $("#btnExplode").setAttribute("aria-pressed", S.explodeGoal > 0.5); overview(S.explodeGoal > 0); bench.tools(); });
  slider.addEventListener("change", () => { overview(S.explodeGoal > 0); bench.tools(); });
  $("#btnMore").addEventListener("click", (e) => {
    const open = e.currentTarget.getAttribute("aria-expanded") !== "true";
    e.currentTarget.setAttribute("aria-expanded", open); $("#barMore").hidden = !open;
  });
  $("#btnColor").addEventListener("click", (e) => toggle(e.currentTarget, "color"));
  $("#btnLabels").addEventListener("click", (e) => toggle(e.currentTarget, "labels"));

  if (MOTIONS.length && !reduced) {
    const b = $("#btnMotion"); b.hidden = false; b.textContent = MOTIONS[0].name || L.btnMotion;
    b.addEventListener("click", () => {
      if (S.playing) return stopMotion();
      S.isolate=false;
      S.apart=false;
      if (S.step!==null) setStep(null);
      S.explodeGoal = 0;
      slider.value = 0;
      $("#btnExplode").setAttribute("aria-pressed", false);
      bench.tools();
      S.playing = true;
      b.setAttribute("aria-pressed", true);
      overview(false);
    });
  }
  $("#btnReset").addEventListener("click", () => {
    stopMotion();
    S.explodeGoal=0;
    slider.value=0;
    setStep(null);
    S.isolate=false;
    select(null);
    controls.target.copy(center);
    camera.position.copy(center).addScaledVector(VIEW_DIR, fitDist(radius));
    overview(false);
    if(!$("#barMore").hidden)$("#btnMore").click();
  });
  addEventListener("keydown", (e) => {
    if (e.target.closest?.("input, textarea, select, dialog") || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (S.tab==="build") {
      if (k==="escape") showTab("card");
      if (k==="arrowright" && S.step!==null) bench.advance(1);
      if (k==="arrowleft") bench.advance(-1);
      return;
    }
    if (k === "escape" && !$("#barMore").hidden) $("#btnMore").click();
    else if (k === "escape") { setStep(null); S.isolate=false; select(null); overview(!!S.explodeGoal); }
    else if (k === "e") $("#btnExplode").click();
    else if (k === "c") $("#btnColor").click();
    else if (k === "l") $("#btnLabels").click();
    else if (k === "i") $("#solo").click();
    else if (k === "r") $("#btnReset").click();
    else if (k === "m" && MOTIONS.length) $("#btnMotion").click();
    else if ((k === "arrowright" || k === "arrowleft") && S.sel) {
      const i = PARTS.findIndex((d) => d.id === S.sel) + (k === "arrowright" ? 1 : -1); if (PARTS[i]) select(PARTS[i].id, true);
    }
  });

  function resize() {
    const r = canvas.parentElement.getBoundingClientRect();
    if(!r.width || !r.height)return;
    const oldDist=fitDist(radius);
    renderer.setSize(r.width, r.height, false);
    // Reserve space for the bottom controls without changing the orbit target.
    camera.setViewOffset(r.width,r.height,0,Math.min(30,r.height*.1),r.width,r.height);
    const factor=fitDist(radius)/oldDist;
    const scale=(pos,target)=>pos.sub(target).multiplyScalar(factor).add(target);
    scale(camera.position,controls.target);
    if(camGoal)scale(camGoal.pos,camGoal.target);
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
      if(cycle)cycle.value=String(Math.round(100*S.mt));
    }
    applyExplode(S.explode);
    if (S.step!==null) {
      // Move the active joint or a model-specific subassembly, never the camera.
      if(replayTime!==null){
        if(!paused){
          replayTime+=dt;
          replayButton.style.setProperty("--played",Math.min(100,100*replayTime/2.45)+"%");
        }
        if(replayTime<.65)offset=replayStart+(1-replayStart)*replayTime/.65;
        else if(replayTime<1.1)offset=1;
        else offset=Math.max(0,1-(replayTime-1.1)/1.35);
        if(offset===0){endReplay();toggleFit(false);}
      }else if (!manual) offset = reduced ? Number(lifted) : THREE.MathUtils.clamp(offset + (lifted ? 1 : -1)*dt/0.95,0,1);
      hand.sync(offset);
      const active = P.get(ORDER[S.step]);
      const travel = Math.min(1, radius * 0.39 / (active.dir.length() || 1));
      if (!active.dir.lengthSq())active.obj.position.y+=radius*.35*ease(offset);
      else if (!workshop?.place?.(active.def.id, ease(offset), P))
        active.obj.position.addScaledVector(active.dir, travel*ease(offset));
    }
    const apart=S.tab==="card"&&S.apart&&!S.playing&&!S.isolate&&!S.explodeGoal;
    for(const [id,p] of P){
      const goal=Number(apart && id===S.sel);
      if(S.tab!=="card"||S.explodeGoal||S.isolate||S.playing)p.lift=0;
      else p.lift=reduced?goal:THREE.MathUtils.clamp(p.lift+Math.sign(goal-p.lift)*Math.min(dt/.85,Math.abs(goal-p.lift)),0,1);
      if(p.lift)p.obj.position.addScaledVector(p.shift,ease(p.lift));
    }
    const shown = [];
    const r = canvas.getBoundingClientRect();
    for (const [id, p] of P) {
      const built = S.step === null || stepIndex.get(id) <= S.step;
      const fadeGoal = !built || (S.tab!=="build" && !p.vis) ? 0 : S.step !== null ? (S.sel === id ? 1 : 0.78) : S.sel && S.sel !== id ? (S.isolate ? 0 : apart ? .10 : .45) : 1;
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
    if(previewId){
      const sample=$("#preview canvas");
      if(sample.clientWidth)partPreview(renderer,scene,P.get(previewId),sample,cssVar("--paper-2","#211F1B"));
      previewId=null;
    }
    renderer.render(scene, camera);
  }
  bench=lessonBench({S,P,ORDER,lang,workshop,select,showTab,overview,stopMotion,focusPart,
    note,motion:!!S.motion,scrub,replay,reduced,inspect,preview:id=>{previewId=id;}});
  bench.sync();
  if(S.sel)inspect(S.sel);
  requestAnimationFrame(frame);
  const api = { S, P, PARTS, ORDER, select, setStep, showTab, camera, controls, root, base, ctx, applyExplode, MOTIONS, THREE };
  window.__exploded = api; // test and audit hook (the skill's check reads this)
  return api;
}
