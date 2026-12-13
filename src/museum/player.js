import { partRole } from "./part-role.js";
import { partStudy, studyToggle } from "./part-study.js";
import { purpose } from "./purpose.js";
import { walkthroughs } from "./walkthroughs.js";
import { partView } from "./tour-camera.js";
import { service } from "./service.js";
// Generic museum device player: loads one device module and gives it a desk, a camera, a screen,
// power, case opening, the parts tour with removal, a coach card with lessons, and phone input.
import "../style.css";
import "./player.css";
import { electronics } from "./live/electronics.js";
import { liveBench } from "./live/bench.js";
import { mountDesk } from "./desk.js";
import * as THREE from "three";
import { onTheme, cssVar, themeButton } from "../shared/theme.ts";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { DEVICES } from "./catalog.js";
import { linksFor } from "./connections.js";
import { LOADERS } from "./devices/index.js";
import { desk } from "./kit3d.js";
import { t, lang, applyStatic, langButton } from "./i18n.js";
import { EN as CAT_EN } from "./catalog-en.js";
import { LESSONS_EN } from "./lessons-en.js";
import { TOUR_EN } from "./tour-en.js";
import { screenEn, installScreenEn } from "./screen-en.js";
import { mountSteps } from "./chronology.js";
import { realChecklist } from "./real.js";
import { markDone } from "../shared/progress.ts";
import { Q_LOADERS } from "./q/index.js";

applyStatic();
if (lang === "en") installScreenEn();
document.querySelector(".brand strong")?.append(langButton());

const $ = (s) => document.querySelector(s);
const id = new URLSearchParams(location.search).get("d") || "spectrum";
const meta = DEVICES.find((d) => d.id === id);

async function start() {
  if (!meta || !LOADERS[id]) {
    $("#status").textContent = t("Bu cihaz henüz hazır değil.");
    $("#dev-name").textContent = meta ? meta.name : "Bilinmeyen cihaz";
    return;
  }
  mountSteps(id);
  if (lang === "en" && meta.nameEn) meta.name = meta.nameEn;
  document.title = `${meta.name} · ${t("Bilgisayar Müzesi")}`;
  $("#dev-name").textContent = meta.name;
  // honesty label: what actually runs inside this device (plan section 5)
  const lv = meta.level === "mech" ? ["M · Mekanizma modeli", "lv-mech"] : meta.level === "emu" ? ["Gerçek emülasyon", "lv-emu"] : meta.level === "cpu" ? ["Gerçek işlemci emülasyonu", "lv-emu"]
    : meta.rom ? ["Simülasyon + gerçek emülasyon (ROM)", "lv-mix"] : meta.mon ? ["Simülasyon + gerçek işlemci (makine kodu)", "lv-mix"] : ["Öğretici simülasyon", "lv-sim"];
  const tip = { "lv-mech": "Dişli oranları ve elde zinciri gerçekten hesaplanır; aşınma ve boşluk (oynama) yok, düzen sadeleştirildi.", "lv-emu": "Gerçek makine kodu çalışır.", "lv-mix": meta.mon ? "BASIC ve ekran simülasyon; yazdığın makine kodu (Apple II'de CALL -151 monitörü, Commodore'larda SYS, Spectrum ve TRS-80'de USR) gerçek bir işlemci çekirdeğinde çalışır." : "Menü ve mini oyunlar simülasyon; Demo ROM ve senin ROM dosyan gerçek emülasyonla çalışır.", "lv-sim": "Ekran ve davranış aslına göre canlandırıldı; içinde özgün yazılım çalışmaz. Terminaller ve BASIC'ler müzenin kendi motorlarıdır, yazdığın komutlar gerçekten çalışır." }[lv[1]];
  const badge = document.createElement("span");
  badge.className = "lvl " + lv[1]; badge.textContent = t(lv[0]); badge.title = t(tip);
  $("#dev-name").after(badge);
  const dev = (await LOADERS[id]()).default;
  if (dev.mechanical) badge.title = lang === "en" ? dev.simNoteEn : dev.simNote;
  run(dev);
}

function run(dev) {
  // ---------- renderer / scene ----------
  const canvas = $("#scene");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xd9d2be, 260, 520);
  onTheme(() => { const c = cssVar("--scene-bg", "#1D1C19"); scene.background = new THREE.Color(c); scene.fog.color.set(c); });
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  scene.add(new THREE.HemisphereLight(0xfff4e0, 0x2a2018, 0.55));
  const keyL = new THREE.DirectionalLight(0xfff1dc, 2.1);
  keyL.position.set(70, 120, 90);
  keyL.castShadow = true;
  keyL.shadow.mapSize.set(2048, 2048);
  Object.assign(keyL.shadow.camera, { left: -90, right: 90, top: 90, bottom: -90, near: 20, far: 320 });
  keyL.shadow.bias = -0.0004;
  keyL.shadow.normalBias = 0.04;
  scene.add(keyL);
  const fillL = new THREE.DirectionalLight(0xc8d8ff, 0.5);
  fillL.position.set(-90, 60, 40);
  scene.add(fillL);
  if (!dev.noDesk) scene.add(desk(dev.deskW || 210, dev.deskD || 120));

  const camera = new THREE.PerspectiveCamera(38, 1, 0.5, 1200);
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = !reduceMotion.matches;
  reduceMotion.addEventListener("change", () => { controls.enableDamping = !reduceMotion.matches; });
  controls.dampingFactor = 0.08;
  controls.minDistance = dev.minDistance || 10;
  controls.maxDistance = 260;
  controls.maxPolarAngle = Math.PI * 0.49;

  // ---------- device screen canvas ----------
  const W = dev.screen?.w || 0, H = dev.screen?.h || 0;
  const scr = document.createElement("canvas");
  scr.width = W || 2; scr.height = H || 2;
  scr.className = "dev-screen";
  const g = scr.getContext("2d");

  const built = dev.build({ scr, W, H });
  const cables = []; // laid again when an end moves (kit3d cable())
  built.root.traverse((o) => { if (o.userData.cable) cables.push(o); });
  scene.add(built.root);
  const parts = built.parts || {};
  const studyParts=built.studyParts||parts;
  const study=partStudy(built.root);
  let studyButton;
  const tourStops = dev.tour || [];
  if (lang === "en") for (const st of tourStops) {
    for (const k of ["name", "t", "like", "out"]) if (typeof st[k] === "string") st[k] = TOUR_EN[st[k]] ?? st[k];
    for (const o of st.swap || []) for (const k of ["name", "t"]) if (typeof o[k] === "string") o[k] = TOUR_EN[o[k]] ?? o[k];
  }

  // ---------- state ----------
  const P = {
    on: false, caseOpen: false, lidP: 0, sharp: false, tourOn: false,
    seen: new Set(), removedEver: false, booted: false, flags: new Set(),
  };
  const removed = new Map(); // part -> { out, p, home, spot }
  // S1 part lab: compatible alternatives for a part (tour stop "swap": [{ id, name, t }], the first is the stock part)
  const swapStops = tourStops.filter((s) => s.swap?.length > 1);
  const swaps = new Map();
  const swapTried = new Set();
  const swapOf = (part) => swaps.get(part) || tourStops.find((s) => s.part === part)?.swap?.[0]?.id || null;
  const partOut = (n) => !!removed.get(n)?.out;

  function toast(t, ms = 3200) {
    const el = $("#toast");
    el.textContent = lang === "en" ? screenEn(t) : t; el.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(() => (el.hidden = true), ms);
  }
  function setStatus(t) {
    const el=$("#status"), text=lang==="en"?screenEn(t):t;
    if(el.textContent!==text)el.textContent=text;
  }

  const store = {
    get(k, d = null) { try { return JSON.parse(localStorage.getItem(`muze-${id}-${k}`)) ?? d; } catch { return d; } },
    set(k, v) { localStorage.setItem(`muze-${id}-${k}`, JSON.stringify(v)); },
  };

  const ctx = {
    g, W, H, store, toast, setStatus,
    missing: (n) => partOut(n),
    swap: (n) => swapOf(n),
    flag: (f) => P.flags.add(f),
    get on() { return P.on; },
    redraw: () => (dirty = true),
  };
  const os = dev.createOS ? dev.createOS(ctx) : { state: {} };
  // a mechanical device (E3: Pascaline and the stations before computers) has no power switch and no screen
  if (dev.mechanical) for (const b of ["#btn-power", "#btn-use"]) { const e = $(b); if (e) e.hidden = true; }
  let dirty = true;

  // ---------- views ----------
  const bb = new THREE.Box3().setFromObject(built.root);
  if(id==="ctesibius")bb.max.y=22.25;
  if(id==="shaduf")bb.max.y=9.3;
  const c0 = bb.getCenter(new THREE.Vector3());
  const sz = bb.getSize(new THREE.Vector3());
  const R = Math.max(sz.x, sz.y * 1.4, sz.z) || 40;
  const VIEWS = {
    genel: { pos: [c0.x + R * 0.45, c0.y + R * 0.6, c0.z + R * 1.15], target: [c0.x, c0.y * 0.7, c0.z] },
    ...dev.views,
  };
  if (!VIEWS.ekran && built.screen) {
    const sp = built.screen.mesh.getWorldPosition(new THREE.Vector3());
    const n = new THREE.Vector3(0, 0, 1).applyQuaternion(built.screen.mesh.getWorldQuaternion(new THREE.Quaternion()));
    const d = Math.max(dev.screen.size?.[0] || 20, 10) * 2.4;
    VIEWS.ekran = { pos: sp.clone().addScaledVector(n, d).toArray(), target: sp.toArray() };
  }
  const VIEW_NAMES = Object.fromEntries(Object.entries({ genel: "Genel", ekran: "Ekran", ic: "İçi", arka: "Arka", klavye: "Klavye", panel: "Panel" }).map(([k, v]) => [k, t(v)]));
  $("#views").innerHTML = Object.keys(VIEWS).map((k) => `<button data-view="${k}">${VIEW_NAMES[k] || k}</button>`).join("");
  let camGoal = null, autoView = null;
  function goView(name) {
    autoView = name;
    const v = VIEWS[name];
    if (!v) return;
    const target = new THREE.Vector3(...v.target);
    const pos = new THREE.Vector3(...v.pos);
    const aspect = canvas.clientWidth / canvas.clientHeight;
    if (name==="genel") {
      // Keep the complete device inside the narrow dimension of the actual viewport.
      const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov/2));
      const back = pos.clone().sub(target).normalize();
      const right = camera.up.clone().cross(back).normalize();
      const up = back.clone().cross(right);
      let distance = pos.distanceTo(target);
      for (const x of [bb.min.x,bb.max.x]) for (const y of [bb.min.y,bb.max.y]) for (const z of [bb.min.z,bb.max.z]) {
        const point = new THREE.Vector3(x,y,z).sub(target);
        const extent = Math.max(Math.abs(point.dot(right))/aspect,Math.abs(point.dot(up)));
        distance = Math.max(distance,point.dot(back)+extent*1.08/tan);
      }
      controls.maxDistance = Math.max(260,distance+1);
      pos.copy(target).addScaledVector(back,distance);
    } else if (aspect < 1) {
      pos.sub(target).multiplyScalar(Math.min(1.9, 1 / aspect ** 0.7));
      pos.add(target);
    }
    camGoal = { pos, target, t0: performance.now() };
  }
  function focusPart(name) {
    if (!P.tourOn || tourStops[tourI]?.part !== name || !studyParts[name]) return;
    autoView = null;
    const r = removed.get(name);
    const path = r && (r.out || r.p>0) ? [r.home, r.spot, r.home.clone().add(r.lift), r.spot.clone().add(r.lift)] : study.path(studyParts[name]);
    const dir = new THREE.Vector3(...(dev.tourDir || [0.2, 1, 0.65]));
    camGoal = partView(camera,studyParts[name],path,dir,controls.minDistance);
    controls.maxDistance = Math.max(260,camGoal.pos.distanceTo(camGoal.target)+1);
  }
  document.querySelector("#views").addEventListener("click", (e) => {
    const b = e.target.closest("[data-view]"); if (b) goView(b.dataset.view);
  });
  const v0 = VIEWS.genel;
  camera.position.set(...v0.pos);
  controls.target.set(...v0.target);
  controls.addEventListener("start", () => { autoView=null; camGoal=null; });

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < h ? 58 : 38;
    camera.updateProjectionMatrix();
    if(autoView && !P.tourOn) goView(autoView);
  }
  new ResizeObserver(resize).observe(canvas);
  // the top bar can wrap to two rows on a phone: panels below it start under its real bottom edge
  const bar = document.querySelector(".bar");
  if (bar) new ResizeObserver(() => document.documentElement.style.setProperty("--bar-b", `${Math.round(bar.getBoundingClientRect().bottom) + 8}px`)).observe(bar);
  resize();


  // ---------- power ----------
  function screenLive() {
    return P.on && P.booted && !dead() && !(built.screenPart && partOut(built.screenPart)) && !tourStops.some((s) => s.effect === "noScreen" && partOut(s.part));
  }
  function dead() { return tourStops.find((s) => s.effect === "dead" && partOut(s.part)); }
  function setPower(on) {
    if (on && P.caseOpen && !dev.runsOpen) { toast(t("Önce kapağı kapat: içi açıkken açmak tehlikeli.")); return; }
    P.on = on;
    document.body.classList.toggle("on", on && !!os.key);
    $("#btn-power").textContent = on ? t("Kapat") : t("Aç");
    $("#btn-power").setAttribute("aria-pressed", on);
    built.onPower?.(on);
    if (on) {
      const d = dead();
      P.booted = !d;
      if (d) { setStatus(t("Açık ama çalışmıyor: bir parça eksik")); toast(d.out, 5000); }
      else {
        setStatus(t("Açık"));
        os.boot?.();
        const m = tourStops.find((s) => s.out && partOut(s.part));
        if (m) { toast(m.out, 5000); setStatus(t("Açık · ama bir parça eksik")); }
      }
    } else {
      P.booted = false;
      os.off?.();
      setStatus(t("Kapalı"));
    }
    built.screen?.setOn(screenLive());
    dirty = true;
  }
  $("#btn-power").addEventListener("click", () => setPower(!P.on));

  // ---------- case / tour ----------
  const tourLabel = lang === "en" ? "Explore parts" : "Parçaları incele";
  const exitLabel = lang === "en" ? "End tour" : "Turu bitir";
  if (dev.mechanical) $("#btn-inside").textContent = tourLabel;
  function setCase(open) {
    if (open && P.on && !dev.runsOpen) { toast(t("Önce cihazı kapat.")); return false; }
    P.caseOpen = open;
    $("#btn-inside").setAttribute("aria-pressed", open);
    $("#btn-inside").textContent = dev.mechanical ? (open ? exitLabel : tourLabel) : open ? t("Kapağı kapat") : t("İçini aç");
    if (!open) endTour();
    return true;
  }
  let tourI = 0;
  const adjustTour = () => {
    if (P.tourOn) focusPart(tourStops[tourI].part);
  };
  const tourLayout = new ResizeObserver(adjustTour);
  for (const el of [$("#tour"),bar,canvas]) tourLayout.observe(el);
  function renderTour() {
    const st = tourStops[tourI];
    if (!st) return;
    const out = partOut(st.part);
    const role=!dev.mechanical&&partRole(id,st.part,st.name,lang);
    const links = linksFor(id,st.part,tourStops,lang);
    $("#tour").innerHTML = `
      <div class="g-head"><span class="g-tag">${t("Donanım turu")} · ${tourI + 1} / ${tourStops.length}</span><span class="g-title"></span><button class="g-list" id="tour-x" aria-label="${t("Turu kapat")}">×</button></div>
      <div class="g-steps">${tourStops.map((_, i) => `<i class="${i < tourI ? "d" : i === tourI ? "n" : ""}"></i>`).join("")}</div>
      ${cur() && !cur().introduction ? `<p class="t-lesson">📘 ${cur().t}</p>` : ""}
      <div class="t-name">${st.name}</div>
      <div class="g-text">${role ? role+" " : ""}${st.t}</div>
      ${links.length ? `<div class="t-route"><b>${lang==="en"?"Follow the signal":"Sinyali izle"}</b>
        ${links.map(({index,label})=>`<button type="button" data-route="${index}">${label}</button>`).join("")}</div>` : ""}
      ${st.like ? `<p class="t-like">💡 ${st.like}</p>` : ""}
      ${st.out ? `<div class="t-swap">${out
        ? `<p>🧩 ${t("Masada duruyor.")} ${st.out}${dev.mechanical ? "" : " " + t("İstersen kapağı kapatıp cihazı açmayı dene.")}</p><button class="big" data-in>${t("Yerine tak")}</button>`
        : `<button class="big" data-out ${P.on ? "disabled" : ""}>${t("🔧 Sök")}</button>${P.on ? `<span class="dim">${t("Önce cihazı kapat.")}</span>` : ""}`}</div>` : ""}
      ${st.swap?.length > 1 ? (() => { const curId = swapOf(st.part), co = st.swap.find((o) => o.id === curId) || st.swap[0]; return `<div class="t-alt">
        <p>🔁 ${t("Başka uyumlu parçayla değiştir")}${P.on ? ` <span class="dim">(${t("Önce cihazı kapat.")})</span>` : ""}</p>
        <div class="t-alt-row">${st.swap.map((o, i) => `<button data-alt="${o.id}" aria-pressed="${o.id === co.id}" ${P.on ? "disabled" : ""}>${o.name}${i === 0 ? ` <span class="dim">· ${t("fabrika")}</span>` : ""}</button>`).join("")}</div>
        ${co.t ? `<p class="dim">${co.t}</p>` : ""}</div>`; })() : ""}
      ${[...removed.values()].filter((r) => r.out).length > Number(out) ? `<button class="link" id="tour-putback">${t("Sökülen tüm parçaları geri tak")}</button>` : ""}
      <div class="tools-row">
        <button data-go="-1" ${tourI === 0 ? "disabled" : ""}>${t("← Önceki")}</button>
        ${tourI < tourStops.length - 1 ? `<button class="big primary-next" data-go="1">${t("Sonraki parça →")}</button>` : `<button class="big primary-next" id="tour-end">${t("Turu bitir ✓")}</button>`}
      </div>`;
    adjustTour();
    $("#tour").querySelectorAll("[data-route]").forEach(b=>b.addEventListener("click",()=>{
      tourGo(Number(b.dataset.route));
      const name=$("#tour .t-name");
      name.tabIndex=-1;
      name.focus();
    }));
    $("#tour").querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => tourGo(tourI + Number(b.dataset.go))));
    const finish = () => dev.mechanical ? setCase(false) : endTour();
    $("#tour-end")?.addEventListener("click", finish);
    $("#tour-x").addEventListener("click", finish);
    $("#tour [data-out]")?.addEventListener("click", () => { setPartOut(st.part, true); renderTour(); });
    $("#tour [data-in]")?.addEventListener("click", () => { setPartOut(st.part, false); renderTour(); });
    $("#tour-putback")?.addEventListener("click", putBackAll);
    $("#tour").querySelectorAll("[data-alt]").forEach((b) => b.addEventListener("click", () => { setSwap(st.part, b.dataset.alt); renderTour(); }));
  }
  function setSwap(part, idv) {
    if (P.on) { toast(t("Önce cihazı kapat.")); return; }
    const st = tourStops.find((s) => s.part === part);
    if (!st?.swap?.some((o) => o.id === idv)) return;
    swaps.set(part, idv);
    if (idv !== st.swap[0].id) swapTried.add(`${part}:${idv}`);
    store.set("swaps", Object.fromEntries(swaps));
    built.onSwap?.(part, idv);
    dirty = true;
  }
  for (const [k, v] of Object.entries(store.get("swaps", {}))) {
    const st = tourStops.find((s) => s.part === k);
    if (st?.swap?.some((o) => o.id === v)) { swaps.set(k, v); built.onSwap?.(k, v); }
  }
  function tourGo(i) {
    tourI = Math.max(0, Math.min(tourStops.length - 1, i));
    const st = tourStops[tourI];
    P.seen.add(st.part);
    const direction=st.direction||built.outDir?.(st.part)?.dir?.toArray();
    studyButton.show(removed.has(st.part)?null:studyParts[st.part],direction);
    renderTour();
    focusPart(st.part);
  }
  function startTour() {
    if (!tourStops.length) return;
    if (!P.caseOpen && !setCase(true)) return;
    P.tourOn = true;
    document.body.classList.add("tour");
    $("#tour").hidden = false;
    exitSharp();
    tourGo(0);
  }
  function endTour() {
    if (!P.tourOn) return;
    P.tourOn = false;
    studyButton.show(null);
    document.body.classList.remove("tour");
    $("#tour").hidden = true;

    controls.maxDistance=260;
    goView(!dev.mechanical && VIEWS.ic ? "ic" : "genel");
  }
  $("#btn-inside").addEventListener("click", () => {
    if (P.caseOpen) { setCase(false); goView("genel"); }
    else startTour();
  });
  if (!tourStops.length) $("#btn-inside").hidden = true;

  // ---------- removing parts ----------
  function setPartOut(name, out) {
    if (P.on) { toast(t("Önce cihazı kapat.")); return; }
    const o = parts[name];
    if (!o) return;
    let r = removed.get(name);
    if (!r) {
      if (!out) return;
      const wp = o.getWorldPosition(new THREE.Vector3());
      const sb = dev.spotBase || [bb.max.x + Math.min(14,R/2), c0.z + Math.min(18,R/3)];
      const slot = Math.max(0,tourStops.filter(st=>st.out).findIndex(st=>st.part===name));
      const spotW = new THREE.Vector3(sb[0] + (slot % 3) * 12, wp.y - (new THREE.Box3().setFromObject(o).min.y) + 0.2, sb[1] + Math.floor(slot / 3) * 12);
      const parent = o.parent;
      // sökme yönü: parça gerçekte nereden çıkıyorsa (telefonda arkadan, kartta yuvadan dışarı); yoksa yukarı
      const travel = built.outDir?.(name) || { dir: new THREE.Vector3(0, 1, 0), dist: Math.min(R*0.4,22) };
      const liftW = wp.clone().addScaledVector(travel.dir, travel.dist);
      r = { p: 0, home: o.position.clone(), spot: parent.worldToLocal(spotW.clone()), lift: parent.worldToLocal(liftW).sub(o.position.clone()) };
      removed.set(name, r);
    }
    if(P.tourOn&&tourStops[tourI].part===name)studyButton.show(null);
    r.out = out;
    r.demo = false;
    if (out) P.removedEver = true;
    focusPart(name);
  }
  function putBackAll() {
    if (P.on) { toast(t("Önce cihazı kapat.")); return; }
    for (const [n, r] of removed) if (r.out) setPartOut(n, false);
    if (P.tourOn) renderTour();
  }
  $("#btn-putback").addEventListener("click", putBackAll);
  function updateParts(dt) {
    for (const [n, r] of removed) {
      if (r.demo && r.p===1) {
        r.demo -= dt;
        if (r.demo<=0) { setPartOut(n,false); if(P.tourOn) renderTour(); }
      }
      const goal = r.out ? 1 : 0;
      if (!goal && !r.p) { removed.delete(n); focusPart(n); continue; }
      r.p = reduceMotion.matches ? goal : r.p + Math.sign(goal - r.p) * Math.min(Math.abs(goal - r.p), dt * 0.9);
      const o = parts[n];
      // 0..0.3 lift, 0.3..0.7 move, 0.7..1 lower
      const p = r.p;
      const up = Math.min(1, p / 0.3) - Math.max(0, (p - 0.7) / 0.3);
      const mv = Math.min(1, Math.max(0, (p - 0.3) / 0.4));
      o.position.lerpVectors(r.home, r.spot, mv).addScaledVector(r.lift, up);
      if (r.p===0) {
        removed.delete(n);
        focusPart(n);
      }
    }
  }

  // ---------- picking ----------
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function pick(ev) {
    const rect = canvas.getBoundingClientRect();
    ndc.set(((ev.clientX - rect.left) / rect.width) * 2 - 1, -((ev.clientY - rect.top) / rect.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObject(built.root, true);
    return hits.find((h) => h.object.visible) || null;
  }
  let downAt = null, screenDrag = false;
  function cancelScreen(){
    if(!screenDrag)return;
    screenDrag=false;
    controls.enabled=true;
    os.pointer?.("up",-1,-1);
  }
  canvas.addEventListener("pointercancel",cancelScreen);
  window.addEventListener("blur",cancelScreen);
  canvas.addEventListener("pointerdown", (ev) => {
    downAt = { x: ev.clientX, y: ev.clientY };
    const h = pick(ev);
    if (h?.object.userData.screen && os.pointer && screenLive() && h.uv) {
      screenDrag = true; controls.enabled = false; downAt=null;
      canvas.setPointerCapture(ev.pointerId);
      ev.stopImmediatePropagation();
      os.pointer("down", h.uv.x * W, (1 - h.uv.y) * H);
    }
  },!dev.mechanical);
  canvas.addEventListener("pointermove", (ev) => {
    if (!screenDrag) return;
    const h = pick(ev);
    if (h?.object.userData.screen && h.uv) os.pointer("move", h.uv.x * W, (1 - h.uv.y) * H);
  });
  addEventListener("pointerup", (ev) => {
    if (screenDrag) {
      screenDrag = false; controls.enabled = true;
      const h = pick(ev);
      if (h?.uv) os.pointer("up", h.uv.x * W, (1 - h.uv.y) * H);
      else os.pointer("up", -1, -1);
      return;
    }
    if (!downAt || ev.target !== canvas) return;
    const moved = Math.hypot(ev.clientX - downAt.x, ev.clientY - downAt.y);
    downAt = null;
    if (moved > 6) return;
    const h = pick(ev);
    if (h) activate(h.object.userData);
  });
  function activate(d) {
    if (!d) return;
    if (d.action === "power") return setPower(!P.on);
    if (d.action === "lid") return P.caseOpen ? (setCase(false), goView("genel")) : startTour();
    if (d.key != null && os.key && P.on && P.booted && !noKeys()) { os.key(normKey(d.key)); flash(d); return; }
    if (d.act) { os.action?.(d.act); P.flags.add("act:" + d.act); return; }
    if (d.part) {
      const i = tourStops.findIndex((s) => s.part === d.part);
      if (P.tourOn && i >= 0) tourGo(i);
      else if (P.caseOpen && i >= 0) { startTour(); tourGo(i); }
    }
  }
  function flash() { /* key press feedback is drawn by the screen */ }

  // ---------- keyboard ----------
  function normKey(k) {
    if (typeof k === "object") return k;
    return { key: k, ctrl: false, alt: false, shift: false };
  }
  const noKeys = () => tourStops.some((s) => s.effect === "noKeys" && partOut(s.part));
  // Keyboard access (plan F4.5): the 3D canvas is focusable and stands for the device's own keyboard. While a page
  // control has focus, Tab, Enter and Space belong to the page, so the toolbar and the guide card work without a
  // mouse; from the canvas Shift+Tab leaves it. A control clicked with the mouse hands focus back to the canvas, so
  // typing after a click still reaches the device.
  const sceneEl = $("#scene");
  sceneEl.tabIndex = 0;
  $("#guide").setAttribute("aria-label", t("Ders kartı"));
  sceneEl.setAttribute("aria-label", t(sceneEl.getAttribute("aria-label")));
  // Tab stays with the device only when the canvas was entered with the pointer; reached with Tab it passes through,
  // so the canvas never traps a keyboard user
  // Camera keys are opt-in. Consoles and terminals retain their cursor keys by default.
  const orbitButton = $("#btn-orbit");
  const orbitKeys = () => orbitButton.getAttribute("aria-pressed") === "true";
  const stopOrbit = () => orbitButton.setAttribute("aria-pressed", "false");
  orbitButton.addEventListener("click", () => {
    const active = !orbitKeys();
    orbitButton.setAttribute("aria-pressed",String(active));
    orbitButton.closest("details").open = false;
    if (active) {
      setSharp(false);
      sceneEl.focus({preventScroll:true});
      toast(t("Ok tuşlarıyla döndür. Çıkmak için Esc."),4000);
    }
  });
  sceneEl.addEventListener("blur",stopOrbit);
  sceneEl.addEventListener("keydown", e => {
    if (!orbitKeys() || e.ctrlKey || e.metaKey || e.altKey) return;
    const step = Math.PI / 18;
    const move = {
      ArrowLeft: () => controls.rotateLeft(step), ArrowRight: () => controls.rotateLeft(-step),
      ArrowUp: () => controls.rotateUp(step), ArrowDown: () => controls.rotateUp(-step),
      Escape: stopOrbit,
    };
    if (!Object.hasOwn(move,e.key)) return;
    e.preventDefault();
    e.stopPropagation();
    camGoal = null;
    move[e.key]();
  });
  $("#btn-png").addEventListener("click", () => {
    const failed = () => toast(t("Görüntü kaydedilemedi."));
    try {
      // Read this frame immediately, without preserving the WebGL buffer on every draw.
      renderer.render(scene, camera);
      canvas.toBlob(blob => {
        if (!blob) return failed();
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = id + ".png";
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href),30000);
      }, "image/png");
    } catch { failed(); }
  });
  let sceneGrab = false;
  sceneEl.addEventListener("pointerdown", () => { sceneGrab = true; });
  sceneEl.addEventListener("blur", () => { sceneGrab = false; });
  document.addEventListener("click", (e) => {
    const c = e.detail && e.target.closest?.("button, summary");
    if (c && P.on && !c.closest(".more, #lessons, .typebar")) { sceneEl.focus({ preventScroll: true }); sceneGrab = true; }
  }, true);
  addEventListener("keydown", (e) => {
    if (!P.on || !os.key || !P.booted || noKeys()) return;
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    const t = e.target, onScene = t === sceneEl;
    if (!onScene && t !== document.body && t.closest?.("button, a, summary, select, [tabindex]") && (e.key === "Tab" || e.key === "Enter" || e.key === " ")) return;
    if (e.key === "Tab" && (t === document.body || (onScene && (e.shiftKey || !sceneGrab)))) return;
    if (e.metaKey) return;
    const k = { key: e.key, code: e.code, ctrl: e.ctrlKey, alt: e.altKey, shift: e.shiftKey };
    if (os.key(k) !== false) e.preventDefault();
  });
  // phone typing bar: diff the field so autocorrect and predictive text still work
  const inp = $("#typebar-input");
  let prev = "";
  inp.addEventListener("input", () => {
    const v = inp.value;
    if (!P.booted || noKeys()) { inp.value = ""; prev = ""; return; }
    let i = 0;
    while (i < prev.length && i < v.length && prev[i] === v[i]) i++;
    for (let k = 0; k < prev.length - i; k++) os.key?.(normKey("Backspace"));
    for (const ch of v.slice(i)) os.key?.(normKey(ch));
    prev = v;
    if (v.length > 40) { inp.value = ""; prev = ""; }
  });
  inp.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); os.key?.(normKey("Enter")); inp.value = ""; prev = ""; }
    else if (e.key === "Backspace" && !inp.value) os.key?.(normKey("Backspace"));
  });
  $("#typebar-enter").addEventListener("click", () => { os.key?.(normKey("Enter")); inp.value = ""; prev = ""; });
  if (dev.special) {
    $("#special").innerHTML = dev.special.map(([lab, k]) => `<button type="button" data-k="${k}">${lang === "en" ? screenEn(lab) : lab}</button>`).join("");
    $("#special").addEventListener("click", (e) => {
      const b = e.target.closest("[data-k]"); if (b) os.key?.(normKey(b.dataset.k));
    });
  }
  if (!os.key) document.querySelector(".typebar").hidden = true;

  // ---------- exploded-3d-q parts page (PLAN-BIRLESIK section 0): what each part is, how to make or get it ----------
  if (Q_LOADERS[id]) {
    const a = document.createElement("a");
    a.id = "btn-q"; a.className = "q-link"; a.href = `./parca.html?d=${id}`; a.textContent = t("Parçalar ve yapım");
    $("#btn-lessons").before(a);
  }

  // ---------- device side panel (e.g. the Altair CPU window) ----------
  if (dev.panel) {
    const pb = document.createElement("button");
    pb.id = "btn-panel"; pb.setAttribute("aria-pressed", "false");
    pb.textContent = lang === "en" ? dev.panel.labelEn || dev.panel.label : dev.panel.label;
    $("#btn-lessons").before(pb);
    const box = document.createElement("aside");
    box.id = "devpanel"; box.hidden = true; box.setAttribute("aria-label", pb.textContent);
    document.body.appendChild(box);
    const setPanel = (open) => {
      box.hidden = !open; pb.setAttribute("aria-pressed", open);
      if (os.state) os.state.panelOpen = open || os.state.panelOpen;
      if (open) dev.panel.update(box, os, { lang, on: P.on && P.booted });
    };
    dev.panel.mount(box, os, { lang, close: () => setPanel(false) });
    pb.addEventListener("click", () => setPanel(box.hidden));
    setInterval(() => { if (!box.hidden) dev.panel.update(box, os, { lang, on: P.on && P.booted }); }, 120);
  }

  // ---------- one path (Kaan, 2026-12-10): the guide card offers the one button a step needs; everything else waits in "Tools" ----------
  {
    const tools = document.querySelector(".tools"), more = tools.querySelector("details.more"), menu = more.querySelector(".menu");
    const row = document.createElement("div"); row.className = "menu-row menu-main";
    for (const el of [...tools.children]) if (el !== more && !(dev.mechanical && el.id === "btn-panel")) row.append(el);
    menu.prepend(row);
    more.querySelector("summary").textContent = t("Araçlar ▾");
    menu.querySelector("#views")?.after(themeButton(lang === "en"));
    menu.addEventListener("click", (e) => { if (e.target.closest(".menu-main button, .menu-main a")) more.open = false; });
  }

  // ---------- sharp screen ----------
  const s2 = $("#screen2d");
  if (W) s2.appendChild(scr);
  scr.style.aspectRatio = `${dev.screen?.aspect || W / H}`;
  s2.style.setProperty("--ar", dev.screen?.aspect || W / H);
  function setSharp(on) {
    if (!W) return;
    P.sharp = on;
    s2.hidden = !on;
    document.body.classList.toggle("sharp2", on);
    $("#btn-use").setAttribute("aria-pressed", on);
    $("#btn-use").textContent = on ? t("Geri çekil") : t("Ekrana yaklaş");
    if (on && P.tourOn) endTour();
  }
  function exitSharp() { if (P.sharp) setSharp(false); }
  $("#btn-use").addEventListener("click", () => setSharp(!P.sharp));
  if (!W) $("#btn-use").hidden = true;
  const toScr = (ev) => {
    const r = scr.getBoundingClientRect();
    return [((ev.clientX - r.left) / r.width) * W, ((ev.clientY - r.top) / r.height) * H];
  };
  scr.addEventListener("pointerdown", (ev) => { if (os.pointer && screenLive()) { scr.setPointerCapture(ev.pointerId); os.pointer("down", ...toScr(ev)); } });
  scr.addEventListener("pointermove", (ev) => { if (os.pointer && screenLive()) os.pointer(ev.buttons ? "move" : "hover", ...toScr(ev)); });
  scr.addEventListener("pointercancel",()=>os.pointer?.("up",-1,-1));
  scr.addEventListener("pointerup", (ev) => { if (os.pointer && screenLive()) os.pointer("up", ...toScr(ev)); });

  // ---------- lessons ----------
  const LESSONS = [
    { title: `${meta.name} ile tanış`, steps: [
      { t: purpose(id,lang), ack: t("İleri ›"), introduction:true },
      ...(dev.firstSteps || [{ t: "Cihazı aç: açma düğmesine bas.", target: "power", check: (S) => S.on }]),
    ] },
    ...(dev.lessons || []),
  ];
  if (tourStops.length) {
    const need = tourStops.length;
    const canRemove = tourStops.some((s) => s.out);
    // offOk: these helpers work with the device switched off (the parts are only touched when it is off)
    const powerOff = { t: t("Önce cihazı kapat."), target: "power", check: (S) => !S.on, doIt: () => setPower(false) };
    LESSONS.push({ title: "İçini tanı", steps: [
      powerOff,
      { t: dev.mechanical ? (lang === "en" ? "Tap <b>Explore parts</b> to see how the mechanism fits together." : "Mekanizmayı yakından görmek için <b>Parçaları incele</b> düğmesine dokun.") : "<b>İçini aç</b>'a bas. Donanım turu başlar.", check: (S) => S.tourOn || S.caseOpen, doIt: () => startTour(), offOk: true },
      { t: lang==="en" ? "Follow each part with <b>Next part</b> to see what it does." : "<b>Sonraki parça</b> ile her parçanın ne işe yaradığını sırayla gör.", check: (S) => S.seen.size >= need, offOk: true,
        doIt: () => { if (!P.tourOn) startTour(); for (let i = 0; i < need; i++) tourGo(i); } },
      ...(canRemove ? [{ t: dev.mechanical ? (lang === "en" ? "Remove a part and refit it." : "Parçayı <b>Sök</b>, ardından <b>Yerine tak</b>.") : "Bir parçayı <b>Sök</b>, sonra <b>Yerine tak</b>. İstersen eksikken cihazı açıp ne olduğunu gör.", check: (S) => S.removedEver && S.removedCount === 0, offOk: true,
        // önce kapat ve önceki derslerden eksik kalan parçaları da yerine tak; yoksa sayaç sıfıra inmez
        doIt: () => { if (P.on) setPower(false); for (const [n, r] of removed) if (r.out) setPartOut(n, false); const st = tourStops.find((x) => x.out && parts[x.part]); if (!st) return; if (!P.tourOn) startTour(); tourGo(tourStops.indexOf(st)); setPartOut(st.part, true); removed.get(st.part).demo=0.6; renderTour(); } }] : []),
      { t: dev.mechanical ? (lang === "en" ? "Tap <b>End tour</b> to return to the mechanism." : "Mekanizmaya dönmek için <b>Turu bitir</b> düğmesine dokun.") : "Bitince kapağı kapat: <b>Kapağı kapat</b>.", check: (S) => !S.caseOpen, doIt: () => { endTour(); setCase(false); goView("genel"); }, offOk: true },
    ] });
  }
  if (swapStops.length) {
    const names = swapStops.map((s) => `<b>${s.name}</b>`).join(", ");
    LESSONS.push({ title: "Parça laboratuvarı: değiştir ve dene", steps: [
      { t: t("Önce cihazı kapat."), target: "power", check: (S) => !S.on, doIt: () => setPower(false) },
      { t: lang === "en" ? `<b>Open it up</b> and in the tour swap a part marked 🔁 for another compatible one. Swappable: ${names}.`
          : `<b>İçini aç</b> ve turda 🔁 işaretli bir parçayı başka uyumlu parçayla değiştir. Değiştirilebilenler: ${names}.`,
        check: (S) => S.swapTried >= 1 && S.swapCount >= 1, offOk: true,
        doIt: () => { setPower(false); const st = swapStops[0]; setSwap(st.part, st.swap[1].id); },
        why: "Gerçek bilgisayarlar da böyle büyürdü: daha çok bellek, başka bir ekran, yeni bir ROM. Parça uyumluysa makine aynı kalır, yalnız yeteneği değişir." },
      { t: "Kapağı kapat ve cihazı <b>aç</b>. Farkı gör: açılış yazısı, renkler ya da bellek miktarı değişir.", target: "power",
        check: (S) => S.on && S.booted && S.swapCount >= 1, doIt: () => { setCase(false); setPower(true); }, offOk: true },
      ...(swapStops.reduce((n, s) => n + s.swap.length - 1, 0) >= 2 ? [{ t: "Başka bir parça seçeneğini de dene: toplam 2 farklı değişiklik.", check: (S) => S.swapTried >= 2, offOk: true,
        doIt: () => { setPower(false); const all = swapStops.flatMap((s) => s.swap.slice(1).map((o) => [s.part, o.id])); const [p, v] = all.find(([p, v]) => !swapTried.has(`${p}:${v}`)) || all[0]; setSwap(p, v); } }] : []),
      { t: "Bitince her şeyi fabrika parçalarına döndür (turda 'fabrika' yazan seçenekler) ve kapağı kapat.", check: (S) => S.swapCount === 0 && !S.caseOpen, offOk: true,
        doIt: () => { setPower(false); for (const st of swapStops) setSwap(st.part, st.swap[0].id); setCase(false); } },
    ], recap: "Uyumlu parça değişince makinenin kimliği aynı kalır, yeteneği değişir: daha çok bellek daha uzun program, başka ekran başka renk demektir." });
  }
  if (lang === "en") {
    const tr = (x) => (typeof x === "string" ? LESSONS_EN[x] ?? x : x);
    for (const L of LESSONS) {
      L.title = L.title.endsWith(" ile tanış") ? `Meet the ${meta.name}` : tr(L.title);
      L.recap = tr(L.recap);
      for (const st of L.steps) { st.t = tr(st.t); st.ack = tr(st.ack); st.label = tr(st.label); st.why = tr(st.why); }
    }
  }
  function simNote() {
    if (lang === "en") return dev.simNoteEn || (dev.simNote && /gerçek emülasyon|Gerçek emülasyon/.test(dev.simNote) ? "Two layers: the mini games are a visual simulation; <b>Demo ROM</b> and <b>ROM yükle</b> (load ROM) are real emulation. The file you load never leaves your device." : "Visual simulation: the screen and behavior are recreated to match the original; no real software runs inside.");
    return dev.simNote || "Görsel simülasyon: ekran ve davranış aslının aynısı olacak şekilde canlandırıldı; içinde gerçek yazılım çalışmaz.";
  }
  const prog = store.get("ilerleme", { l: 0, s: 0, done: [] });
  // a concept path on the home page links straight to one lesson: device.html?d=...&ders=N
  const wantRaw = new URLSearchParams(location.search).get("ders");
  const want = wantRaw === null || wantRaw === "" ? NaN : Number(wantRaw);
  if (Number.isInteger(want) && want >= 0 && want < LESSONS.length && want !== prog.l) { prog.l = want; prog.s = 0; }
  // Old bookmarks now open the corresponding guided lesson, with help available.
  const url = new URL(location.href);
  if (url.searchParams.has("sinav")) {
    const lesson = walkthroughs.find(([device,key])=>device===id && key===url.searchParams.get("sinav"))?.[2];
    url.searchParams.delete("sinav");
    if (wantRaw===null && Number.isInteger(lesson) && lesson<LESSONS.length) {
      url.searchParams.set("ders",String(lesson));
      if (prog.l!==lesson) { prog.l=lesson; prog.s=0; }
    }
    history.replaceState(null,"",url);
  }
  function S() {
    return { ...os.state, on: P.on, booted: P.booted, caseOpen: P.caseOpen, tourOn: P.tourOn, sharp: P.sharp, seen: P.seen,
      removedEver: P.removedEver, removedCount: [...removed.values()].filter((r) => r.out).length, flags: P.flags,
      swapTried: swapTried.size, swapCount: swapStops.filter((s) => swapOf(s.part) !== s.swap[0].id).length };
  }
  let acked = false, explored = false;
  const handsOn = s => s?.check && (dev.mechanical || s.choices) && prog.l < 1+(dev.lessons?.length || 0);
  function cur() { return LESSONS[prog.l]?.steps[prog.s]; }
  function saveProg() {
    store.set("ilerleme", prog);
    const pct = Math.round((prog.done.length / LESSONS.length) * 100);
    $("#progress-bar").style.width = pct + "%";
    $("#progress-text").textContent = `${prog.done.length} / ${LESSONS.length} ${lang === "en" ? "lessons" : "ders"}`;
    if (prog.done.length === LESSONS.length) {
      const all = JSON.parse(localStorage.getItem("muze-bitti") || "{}");
      all[id] = true;
      if (dev.mechanical) markDone("gears", id);
      localStorage.setItem("muze-bitti", JSON.stringify(all));
    }
  }
  function startStep() {
    acked = explored = false;
    if (P.tourOn) renderTour();
    const s = cur();
    s?.onStart?.(os, S());
    renderGuide();
  }
  // plan section 5: the course ends with what you would do on the real device
  function realList() {
    const items = realChecklist(id, lang);
    return items.length ? `<details class="g-real"><summary>${t("Gerçeğinde ne yaparsın?")}</summary><ul>${items.map((x) => `<li>${x}</li>`).join("")}</ul></details>` : "";
  }
  function renderGuide() {
    const L = LESSONS[prog.l];
    const el = $("#guide");
    el.hidden = false;
    if (!L) {
      el.innerHTML = `<div class="g-head"><span class="g-tag">${t("Tebrikler")}</span><span class="g-title"></span><button class="g-list" data-panel>☰</button></div>
        <div class="g-text g-done">✓ ${t("Kursu bitirdin:")} ${meta.name}!</div>
        ${realList()}
        <div class="g-nav"><button data-redo>${lang==="en"?"Start over":"Baştan başla"}</button><a class="big primary-next m-btn" href="./index.html">${t("Müzeye dön →")}</a></div>`;
      const next = $(".desk-steps a:last-child");
      if (next) {
        const link = el.querySelector("a.primary-next");
        link.href = next.href;
        link.title=next.textContent;
        if(DEVICES.at(-1).id!==id)link.textContent=lang==="en"?"Next device →":"Sıradaki cihaz →";
      }
      bindGuide(); return;
    }
    const s = L.steps[prog.s];
    if (!s) {
      el.innerHTML = `<div class="g-head"><span class="g-tag">${t("Ders")} ${prog.l + 1} / ${LESSONS.length}</span><span class="g-title">${L.title}</span><button class="g-list" data-panel>☰</button></div>
        ${skipped.has(prog.l) ? `<div class="g-text">${t("Ders sonu")}</div><p class="g-why">${lang === "en" ? "You can revisit any step." : "Dilediğinde bu adımlara geri dönebilirsin."}</p>`
          : `<div class="g-text g-done">✓ ${t("Bu dersi bitirdin!")}</div>${L.recap ? `<p class="g-why">${L.recap}</p>` : ""}`}
        <div class="g-nav"><button data-redo>${lang==="en"?"Restart":"Tekrar izle"}</button><button class="big primary-next" data-next>${t("Sonraki ders →")}</button></div>`;
      bindGuide(); return;
    }
    const tool = s.check && !s.ack ? toolFor(s) : null, tb = tool && $("#btn-" + tool);
    el.innerHTML = `<div class="g-head"><span class="g-tag">${t("Ders")} ${prog.l + 1} / ${LESSONS.length}</span><span class="g-title">${s.introduction?(lang==="en"?"What is it for?":"Ne işe yarar?"):L.title}</span><button class="g-list" data-panel title="${t("Ders listesi")}">☰</button><button class="g-list g-hide" title="${t("Kartı gizle")}">–</button></div>
      <div class="g-steps">${L.steps.map((_, i) => `<i class="${i < prog.s ? "d" : i === prog.s ? "n" : ""}"></i>`).join("")}</div>
      <div class="g-text">${s.t}</div>
      ${s.choices ? `<div class="g-choices">${s.choices.map(([text],i)=>`<button data-choice="${i}">${text}</button>`).join("")}</div>` : ""}
      ${tb && !tb.hidden ? `<div class="tools-row g-act"><button class="big primary-next" data-tool="${tool}">${tb.textContent}</button></div>` : ""}
      ${s.why ? `<details class="g-why"><summary>${t("Neden?")}</summary><p>${s.why}</p></details>` : ""}
      ${s.type || s.doIt ? `<div class="g-help">${s.type ? `<button class="link" data-type>${t("⌨ Benim yerime yaz")}</button>` : ""}${s.doIt ? `<button class="link" data-do>${t("⚡ Benim yerime yap")}</button>` : ""}</div>` : ""}
      <div class="g-nav">
        <button data-back ${prog.l === 0 && prog.s === 0 ? "disabled" : ""}>${t("‹ Geri")}</button>
        ${s.introduction ? `<a class="learn-parts" href="./parca.html?d=${id}&amp;lang=${lang}">${lang==="en"?"Explore parts":"Parçaları tanı"}</a>` : ""}
        ${s.ack || !s.check ? `<button class="big primary-next" data-ack>${s.ack || t("Tamam")}</button>` : `<button data-skip>${t("İleri ›")}</button>`}
      </div>`;
    if (s.choices) {
      const help = el.querySelector(".g-help");
      const why = el.querySelector(".g-why");
      const explain = document.createElement("button");
      explain.className = "link";
      explain.textContent = lang==="en" ? "How it works" : "Nasıl çalışır?";
      explain.setAttribute("aria-expanded","false");
      const detail = document.createElement("div");
      detail.className = "choice-note";
      detail.hidden=true;
      const note = document.createElement("p");
      note.textContent = s.why || L.recap || simNote().replace(/<[^>]*>/g,"");
      detail.append(note);
      why?.remove();
      if (help) detail.append(help);
      const nav=el.querySelector(".g-nav");
      nav.before(detail);
      nav.firstElementChild.after(explain);
      explain.onclick=()=>{
        detail.hidden=!detail.hidden;
        explain.setAttribute("aria-expanded",String(!detail.hidden));
        if(!detail.hidden) el.scrollTop=el.scrollHeight;
      };
    }
    bindGuide();
  }
  // a keyboard user who pressed a card button keeps the focus on the card when it changes to the next step
  let guideKb = false;
  $("#guide").addEventListener("click", (e) => { guideKb = e.detail === 0; }, true);
  function bindGuide() {
    const el = $("#guide");
    if (guideKb && !el.contains(document.activeElement)) {
      const b = ["[data-next]", "[data-type]", "[data-do]", "[data-ack]", "[data-exit]"].map((q) => el.querySelector(q)).find(Boolean);
      if (b) b.focus(); else { el.tabIndex = -1; el.focus({ preventScroll: true }); }
    }
    el.querySelector("[data-panel]")?.addEventListener("click", () => openPanel(true));
    el.querySelector("[data-next]")?.addEventListener("click", () => { skipped.delete(prog.l); prog.l++; prog.s = 0; saveProg(); startStep(); });
    el.querySelector("[data-ack]")?.addEventListener("click", () => { acked = true; hold = false; tick(); });
    el.querySelectorAll("[data-choice]").forEach(button => {
      button.onclick = () => {
        hold=false;
        const change=cur().choices[Number(button.dataset.choice)][1];
        os.set(change(os.state.position));
        tick();
      };
    });
    el.querySelector("[data-tool]")?.addEventListener("click", (e) => { hold = false; $("#btn-" + e.currentTarget.dataset.tool)?.click(); });
    el.querySelector("[data-back]")?.addEventListener("click", () => {
      if (prog.s > 0) prog.s--; else if (prog.l > 0) { prog.l--; prog.s = 0; }
      hold = true; saveProg(); startStep();
    });
    el.querySelector("[data-skip]")?.addEventListener("click", () => {
      if (handsOn(cur()) && (explored || cur().check(S(),os))) { hold=false; acked=true; tick(); return; }
      skipped.add(prog.l); hold = false; prog.s++; saveProg(); startStep(); });
    el.querySelector("[data-redo]")?.addEventListener("click", () => { skipped.delete(prog.l); if(!LESSONS[prog.l])prog.l=0; prog.s = 0; saveProg(); startStep(); });
    el.querySelector("[data-type]")?.addEventListener("click", () => { hold = false; typeText(cur().type); });
    el.querySelector("[data-do]")?.addEventListener("click", () => { hold = false; const s = cur(); if (!dev.mechanical && (!P.on || !P.booted) && !s.offOk) toast(t("Önce cihazı aç.")); else s.doIt(os); });
    el.querySelectorAll(".g-hide").forEach((b) => b.addEventListener("click", () => { el.hidden = true; showGuideBtn(true); }));
  }
  function showGuideBtn(on) { $("#btn-lessons").setAttribute("aria-pressed", !on); }
  function typeText(txt) {
    if (!P.on) { toast(t("Önce cihazı aç.")); return; }
    // Aynı metin hâlâ yazılıyorsa ikinci tık yok sayılır; farklı metin öncekini keser.
    // İki yazım iç içe geçerse harfler karışır (SAVE "SBAEVNEI M"...).
    if (typeText.busy === txt) return;
    const tok = (typeText.tok = (typeText.tok || 0) + 1);
    typeText.busy = txt;
    let i = 0;
    const step = () => {
      if (tok !== typeText.tok) return;
      if (i >= txt.length) { typeText.busy = null; return; }
      const ch = txt[i++];
      os.key?.(normKey(ch === "\n" ? "Enter" : ch));
      setTimeout(step, 45);
    };
    step();
  }
  // the step's own button: power, sharp screen, case/tour or the side panel, worked out from the step (property names survive minifying)
  function toolFor(s) {
    if (s.tool) return s.tool;
    if (dev.mechanical && dev.panel && !s.choices && !P.tourOn && !P.caseOpen && prog.l < 1+(dev.lessons?.length || 0)) return "panel";
    if (s.target === "power") return "power";
    if (s.target === "screen") return "use";
    const src = String(s.check);
    if (/panelOpen/.test(src)) return "panel";
    if (/!\w+\.caseOpen/.test(src)) return P.caseOpen || P.tourOn ? "inside" : null;
    if (/tourOn|caseOpen|seen\.size|removedEver|swapTried/.test(src)) return P.tourOn || P.caseOpen ? null : "inside";
    if (/\.sharp\b/.test(src)) return "use";
    return null;
  }
  const skipped = new Set(); // lessons with a skipped step: they end without counting as finished
  let hold = false; // after Back, a step that is already met waits for the learner instead of jumping ahead
  function tick() {
    if(free?.session.active||$("#guide").inert)return;
    const tb = $("#guide [data-tool]"); if (tb) tb.textContent = $("#btn-" + tb.dataset.tool)?.textContent ?? tb.textContent;
    const s = cur();
    if (s?.choices) for (const b of $("#guide").querySelectorAll("[data-choice]")) {
      const change = s.choices[Number(b.dataset.choice)][1];
      const active = change(os.state.position) === os.state.position;
      if (b.getAttribute("aria-pressed")!==String(active)) b.setAttribute("aria-pressed",String(active));
    }
    if (!s || (hold && !handsOn(s))) return;
    const ok = s.check ? s.check(S(), os) : acked;
    if (handsOn(s)) {
      if (ok && !explored) {
        explored = true;
        const next=$("#guide [data-skip]");
        if(next)next.dataset.ready="";
      }
      if (!acked || !explored) return;
    }
    if ((ok || explored) && (acked || !s.ack || s.check)) {
      prog.s++;
      if (prog.s >= LESSONS[prog.l].steps.length) { if (!prog.done.includes(prog.l) && !skipped.has(prog.l)) prog.done.push(prog.l); }
      saveProg();
      startStep();
    }
  }
  setInterval(tick, 300);
  function openPanel(on) {
    $("#lessons").hidden = !on;
    $("#btn-lessons").setAttribute("aria-pressed", on);
    if (!on) return;
    $("#lessons-title").textContent = lang === "en" ? `${meta.name} lessons` : `${meta.name} dersleri`;
    $("#lesson-list").innerHTML = `<ol>${LESSONS.map((L, i) => `<li><button data-l="${i}" aria-current="${i === prog.l}"><span class="mark">${prog.done.includes(i) ? "✓" : i + 1}</span>${L.title}</button></li>`).join("")}</ol>
      ${realList()}<h3>${t("Bu cihaz")}</h3><ul class="dev-specs">${((lang === "en" && CAT_EN[meta.id]?.specs) || meta.specs).map((x) => `<li>${x}</li>`).join("")}</ul>
      ${meta.sources ? `<h3>${t("Kaynaklar")}</h3><ul class="dev-specs">${meta.sources.map(([n, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${n}</a></li>`).join("")}</ul>` : ""}
      <p class="dim">${simNote()} ${service(meta.id,lang==="en")}</p>`;
    $("#lesson-list").querySelectorAll("[data-l]").forEach((b) => b.addEventListener("click", () => {
      prog.l = Number(b.dataset.l); prog.s = 0; saveProg(); startStep(); openPanel(false); $("#guide").hidden = false;
    }));
  }
  $("#btn-lessons").addEventListener("click", () => {
    if ($("#guide").hidden) { $("#guide").hidden = false; showGuideBtn(false); }
    else openPanel($("#lessons").hidden);
  });
  $("#lessons-close").addEventListener("click", () => openPanel(false));
  $("#btn-reset").addEventListener("click", () => {
    prog.l = 0; prog.s = 0; prog.done = []; saveProg(); startStep();
  });
  $("#dev-about").innerHTML = `<p class="dim">${simNote()} ${service(meta.id,lang==="en")}</p>`;
  const terminalProfile={linux:"gnome",rpi4:"gnome",steamdeck:"konsole",deckoled:"konsole",
    macosx:"mac-dark",win95:"conhost",winxp:"conhost",win10:"winps",win11:"wt"}[id];
  if(terminalProfile){
    const link=document.createElement("a");
    link.href="./terminal.html?profile="+terminalProfile;
    link.textContent=lang==="en"?"Practise commands in Terminal Kadıköy →":"Terminal Kadıköy’de komutları çalış →";
    $("#dev-about").append(link);
  }


  // ---------- O8: export / import this device's saves (disks, tapes, records, BIOS, part choices, progress) ----------
  const PFX = `muze-${id}-`;
  $("#btn-export").addEventListener("click", () => {
    const data = {};
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(PFX)) data[k.slice(PFX.length)] = localStorage.getItem(k); }
    const blob = new Blob([JSON.stringify({ muze: 1, device: id, date: new Date().toISOString(), data }, null, 1)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = `muze-${id}-kayit.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast(t("Kayıt dosyası indirildi") + ` (${Object.keys(data).length})`);
  });
  $("#btn-import").addEventListener("click", () => {
    const inp = document.createElement("input");
    inp.type = "file"; inp.accept = ".json,application/json";
    inp.onchange = async () => {
      const f = inp.files?.[0];
      if (!f) return;
      try {
        if (f.size > 4e6) throw new Error("big");
        const j = JSON.parse(await f.text());
        if (j.muze !== 1 || typeof j.data !== "object") throw new Error("format");
        if (j.device !== id) { toast(t("Bu dosya başka bir cihazın kaydı") + `: ${j.device}`, 4500); return; }
        for (const [k, v] of Object.entries(j.data)) if (typeof v === "string" && /^[\p{L}\p{N}_./-]+$/u.test(k)) localStorage.setItem(PFX + k, v);
        toast(t("Kayıtlar yüklendi, sayfa yenileniyor…"));
        setTimeout(() => location.reload(), 900);
      } catch { toast(t("Dosya okunamadı: müzenin kayıt dosyası değil.")); }
    };
    inp.click();
  });

  // ---------- pointer label ----------
  const pointer = $("#pointer");
  function targetObj(t) {
    if (t === "power") return built.power;
    if (t === "screen") return built.screen?.mesh;
    if (t.startsWith("part:")) return parts[t.slice(5)];
    if (t.startsWith("act:")) { let f = null; built.root.traverse((o) => { if (!f && o.userData.act === t.slice(4)) f = o; }); return f; }
    if (t.startsWith("obj:")) return built.objects?.[t.slice(4)];
    return null;
  }
  pointer.addEventListener("click", () => {
    const s = cur();
    if (!s?.target) return;
    if (s.target === "power") setPower(!P.on);
    else if (s.target === "screen") setSharp(true);
    else { const o = targetObj(s.target); if (o) { let d = o.userData; if (!d.act && !d.action && !d.part) o.traverse((c) => { if (!d.act && (c.userData.act || c.userData.action)) d = c.userData; }); activate(d); } }
  });
  const tmpV = new THREE.Vector3();
  function placePointer() {
    const s = cur();
    const o = !bench && s?.target && !P.tourOn && !P.sharp ? targetObj(s.target) : null;
    if (!o || (s.check && s.check(S(), os))) { pointer.hidden = true; return; }
    const b = new THREE.Box3().setFromObject(o);
    if (b.isEmpty()) o.getWorldPosition(tmpV); else { b.getCenter(tmpV); tmpV.y = b.max.y; }
    tmpV.project(camera);
    if (tmpV.z > 1 || Math.abs(tmpV.x)>1.05 || Math.abs(tmpV.y)>1.05) { pointer.hidden = true; return; }
    pointer.hidden = false;
    const rect = canvas.getBoundingClientRect();
    const x=rect.left+(tmpV.x+1)*rect.width/2, y=rect.top+(1-tmpV.y)*rect.height/2;
    const edge=pointer.offsetWidth/2+4;
    pointer.style.left = Math.max(rect.left+edge,Math.min(rect.right-edge,x))+"px";
    pointer.style.top = Math.max(rect.top+pointer.offsetHeight,Math.min(rect.bottom,y-6))+"px";
    const touch = matchMedia("(pointer: coarse)").matches;
    pointer.querySelector("span").textContent = s.target === "screen" ? t("Ekrana bak") : s.label || (touch ? t("Buraya dokun") : t("Buraya tıkla"));
  }

  // ---------- loop ----------
  let last = performance.now(), lastScr = 0, last3d = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
    last = now;
    // lid
    const goal = P.caseOpen ? 1 : 0;
    if (P.lidP !== goal) {
      P.lidP = reduceMotion.matches ? goal : P.lidP + Math.sign(goal - P.lidP) * Math.min(Math.abs(goal - P.lidP), dt * 1.6);
      built.lid?.(P.lidP);
    }
    free?.frame(dt);
    bench?.before(dt);
    built.tick?.(dt, now, P);
    bench?.after(dt);
    updateParts(dt);
    for (const c of cables) c.update();
    // device screen
    const live = screenLive();
    if (live && os.frame && now - lastScr > 33) {
      lastScr = now;
      if (os.frame(now, dt) !== false || dirty) { built.screen.texture.needsUpdate = true; dirty = false; }
    }
    built.screen?.setOn(live);
    if (W && !live) { g.fillStyle = "#000"; g.fillRect(0, 0, W, H); }
    if (camGoal) {
      const progress = reduceMotion.matches || now-camGoal.t0>1100 ? 1 : 1-Math.exp(-8*dt);
      camera.position.lerp(camGoal.pos, progress);
      controls.target.lerp(camGoal.target, progress);
      if (progress===1) camGoal=null;
    }
    controls.update();
    if (P.sharp && now - last3d < 250) return;
    last3d = now;
    placePointer();
    study.draw(renderer,scene,camera,dt,reduceMotion.matches,studyButton.apart);
  }
  requestAnimationFrame(frame);

  const applications=mountDesk(id, { state:os.state, mechanical:dev.mechanical, openTour:startTour, closeTour:()=>setCase(false) });
  const free=dev.mechanical?null:electronics({meta,en:lang==="en",scene,os,P,setPower,setSharp,dev});
  const bench=dev.mechanical?liveBench({applications,id,built,scene,canvas,camera,pick,os,P,en:lang==="en",setStatus,
    missing:()=>[...removed.values()].some(item=>item.out)}):null;
  studyButton=studyToggle(study,lang==="en");
  resize();
  goView("genel");
  saveProg();
  startStep();
  setStatus(t(dev.mechanical ? "Mekanik · elektrik gerekmez" : "Kapalı"));
  if (lang === "en") {
    const languageNote = document.createElement("p");
    languageNote.textContent = t("dilnot");
    $("#dev-about").append(languageNote);
  }
  // test hook: advance one step exactly as a passed step does (used by tools/museum-solve.mjs for hand-only steps)
  const skipStep = () => { prog.s++; if (prog.s >= LESSONS[prog.l].steps.length && !prog.done.includes(prog.l)) prog.done.push(prog.l); saveProg(); startStep(); };
  // lesson helpers ("Do it for me") for steps that need the museum itself: power and the parts on the table
  os.museum = {
    setPower, setCase, startTour, endTour, setPartOut,
    // power off, take a part out (or put it back), power on again: what the visitor does by hand in the tour
    // Zaten istenen durumdaysa ve cihaz açıksa dokunma: tekrar denemeler açılışı baştan başlatmasın.
    swapPart(name, out) {
      if (!!removed.get(name)?.out === !!out && P.on) return;
      setPower(false); setPartOut(name, out); setTimeout(() => setPower(true), 500);
    },
  };
  window.__dev = { skipStep, P, os, LESSONS, tourStops, setSwap, setPower, setCase, setPartOut, startTour, setSharp, tourGo, S, prog, built, camera, controls };
}

start();
