import { references, canCertify } from "./data/reference";
import { markDone, isDone } from "../../../shared/progress";
import "./style.css";
import { t, getLang, setLang, pick, type Key } from "./i18n";
import { FORM_FACTORS, FF_ORDER } from "./data/formfactors";
import { cpuMemMax, gpuBandwidthGBs, type Chipset, type Cpu, type FormFactor, type Gpu, type MemType } from "./data/schema";
import { CHIPSETS, CPUS, GPUS, sockets, cpusForSocket, chipsetsForSocket, cpuGen, gpuVendors } from "./data/catalog";
import { boardLayout } from "./scene/parts/board-layout";
import { check, dualChannelSlots, peakPowerW, type BoardSpec, type Build } from "./engine/compat";
import { Guide, SCENARIOS, partName, type ClickResult, type GuideMode, type Install } from "./assembly/guide";
import { decodeChoices, deleteSaved, encodeChoices, loadSaved, saveBuild, type Choices } from "./share";
import { BiosView } from "./bios/view";
import { renderBench, type Run } from "./bench/view";
import { LabView } from "./lab/view";
import { FAULTS } from "./lab/faults";
import { LESSONS } from "./course/lessons";
import { CourseView } from "./course/view";
import { ErasView } from "./eras/view";
import { bench, igpuScore } from "./engine/perf";
import { balance, driveOf, systemLoad } from "./engine/system";
import { effects, loadSettings, post, postLines, saveSettings, type BiosSettings } from "./bios/model";
import { CABLES, CASES, COOLERS, MONITORS, gpuPlug, PSU_WATTS, RAM_HEIGHT_MM, psuPreset, type Cable, type CaseKind, type CoolerKind, type Lighting, type Os, type PsuStd } from "./data/classes";
import { boardClass } from "./data/boards";

const SPEEDS: Record<MemType, number[]> = { DDR2: [800], DDR3: [1600], DDR4: [2666, 3200, 3600], DDR5: [4800, 5200, 5600, 6000, 6400] };

const byDate = (a: Cpu | Gpu | Chipset, b: Cpu | Gpu | Chipset) => b.released.localeCompare(a.released) || a.name.localeCompare(b.name);
const firstSocket = sockets().includes("AM5") ? "AM5" : sockets()[0]!;
const state = { form: "ATX" as FormFactor, socket: firstSocket, cpuId: cpusForSocket(firstSocket).sort(byDate)[0]!.id, mem: "DDR5" as MemType, mts: 6000, chipsetId: "",
  gpuVendor: "none" as Gpu["vendor"] | "none", gpuId: "", gpuLen: null as number | null, caseMaxGpu: CASES.mid.maxGpuMm,
  caseKind: "mid" as CaseKind, coolerKind: "tower" as CoolerKind, psuW: 750, psuStd: "ATX 3.x" as PsuStd, pcie8: psuPreset(750, "ATX 3.x").pcie8,
  // v0.20: details for PLAN §5 rules 8, 14, 15, 16, 18–22 (class values, ASSUMED unless a source is named)
  ramTall: false, coolerKit: "current" as "current" | "old", m2: 1, sata: 0, monitor: "1440p144", cable: "DP 1.4" as Cable, os: "win11" as Os, caseFans: 3, lighting: "none" as Lighting };

// A share link (#pc=...) sets the part choices before the first render.
const DEFAULT_STATE = { ...state } as Choices;
const fromLink = typeof location === "undefined" ? null : decodeChoices(location.hash, DEFAULT_STATE);
const presetId = typeof location==="undefined" ? null : new URLSearchParams(location.search).get("build");
const preset = references.find(r=>r.id===presetId);
if (fromLink) Object.assign(state, fromLink);
else if (preset) Object.assign(state,preset.choices);
const store = () => (typeof localStorage === "undefined" ? undefined : localStorage);
// Same key as scene/stage.ts (kept here so that the first render does not load three.js).
const isLow = () => store()?.getItem("pctopla.lowDetail") === "1";
const setLow = (on: boolean) => {
  try {
    store()?.setItem("pctopla.lowDetail", on ? "1" : "0");
  } catch {
    /* private mode */
  }
};

const app = document.querySelector<HTMLDivElement>("#app")!;
document.documentElement.lang = getLang();
/** The card's power plug in words, with an ASSUMED tag when it is a rule of thumb. */
function plugText(g: Gpu): string {
  const p = gpuPlug(g);
  const txt = p.kind === "none" ? pick({ tr: "Yok (yuvadan 75 W yeter)", en: "None (the slot's 75 W is enough)" }) : p.kind === "pcie" ? `${p.count} × PCIe 8 pin` : `1 × ${p.kind} (16 pin)`;
  return esc(txt) + (p.status === "ASSUMED" ? ` <span class="tag" title="${esc(p.basis)}">${t("cpu.assumed")}</span>` : "");
}

/** iGPU figures under the name: shaders, clock and FP32, with the status of the FP32 figure. */
function igpuLine(c: Cpu): string {
  const sc = igpuScore(c);
  const s = c.igpuSpec;
  if (!sc || !s) return "";
  const units = s.eu ? `${s.eu} EU` : s.cu ? `${s.cu} CU` : "";
  const parts = [units, s.shaders ? `${s.shaders} ${pick({ tr: "gölgelendirici", en: "shaders" })}` : "", s.mhz ? `${s.mhz} MHz` : "", `${sc.tflops} TFLOPS FP32`].filter(Boolean);
  return `<br><small>${parts.join(" · ")}${sc.status === "ASSUMED" ? ` <span class="tag">${t("cpu.assumed")}</span>` : ""}</small>`;
}
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

const cpu = () => CPUS.find((c) => c.id === state.cpuId)!;
const chipset = () => CHIPSETS.find((c) => c.id === state.chipsetId)!;
const gpu = () => (state.gpuVendor === "none" ? null : (GPUS.find((g) => g.id === state.gpuId) ?? null));
const gpusOf = (v: string) => GPUS.filter((g) => g.vendor === v).sort(byDate);
/** Memory types the chosen socket can use: union over its CPUs. */
const socketMems = (s: string) => [...new Set(cpusForSocket(s).flatMap((c) => c.mem))].sort().reverse() as MemType[];

function normalise() {
  const list = cpusForSocket(state.socket);
  if (!list.some((c) => c.id === state.cpuId)) state.cpuId = list.sort(byDate)[0]!.id;
  const chips = chipsetsForSocket(state.socket).sort(byDate);
  if (!chips.some((c) => c.id === state.chipsetId)) state.chipsetId = chips[0]!.id;
  const mems = socketMems(state.socket);
  if (!mems.includes(state.mem)) state.mem = mems[0]!;
  if (state.gpuVendor !== "none" && !gpusOf(state.gpuVendor).some((g) => g.id === state.gpuId)) {
    // Saved links from before v0.32 name a card without its memory size: take the first size of that card.
    const sized = gpusOf(state.gpuVendor).find((g) => state.gpuId && g.id.startsWith(state.gpuId + "-") && /-\d+gb$/.test(g.id));
    state.gpuId = (sized ?? gpusOf(state.gpuVendor)[0]!).id;
  }
  if (!SPEEDS[state.mem].includes(state.mts)) state.mts = SPEEDS[state.mem]![SPEEDS[state.mem]!.length - 1]!;
}

function options<T extends string | number>(list: T[], sel: T, label: (v: T) => string = String) {
  return list.map((v) => `<option value="${esc(String(v))}" ${v === sel ? "selected" : ""}>${esc(label(v))}</option>`).join("");
}

function render() {
  normalise();
  app.innerHTML = `
    <header>
      <h1>${t("app.title")}</h1>
      <p>${t("app.tagline")}</p>
      <button id="low" type="button" aria-pressed="${isLow()}" title="${pick({ tr: "Zayıf telefonlar için: gölge ve kenar yumuşatma kapanır", en: "For weak phones: shadows and anti-aliasing turn off" })}">${pick({ tr: "Düşük detay", en: "Low detail" })}${isLow() ? " ✓" : ""}</button>
      <button id="lang" type="button">${t("lang.switch")}</button>
    </header>
    <main>
      <div id="scene" role="img" aria-label="${t("scene.label")}"><div class="msg">${t("scene.loading")}</div></div>
      <aside>
        <section class="guide"><h2>${t("explore.title")}</h2><button id="explore-open" type="button" class="primary">${t("explore.open")}</button><p class="note">${t("explore.note")}</p></section>
        <section class="guide"><h2>${t("nav.course")}</h2><button id="course-open" type="button" class="primary">${t("course.open")}</button><p class="note">${t("course.note").replace("{n}", String(LESSONS.length)).replace("{c}", String(new Set(LESSONS.map((x) => x.chapter)).size))}</p></section>
        <section class="guide"><h2>${t("eras.title")}</h2><button id="eras-open" type="button" class="primary">${t("eras.open")}</button><p class="note">${t("eras.note")}</p></section>
        <section id="guide" class="guide" aria-live="polite"></section>
        <section class="guide" id="saved"></section>
        <section class="guide"><h2>${pick({ tr: "A4 kontrol listesi", en: "A4 checklist" })}</h2><a class="btnlink" id="print-open" href="?print=checklist" target="_blank" rel="noopener">${pick({ tr: "Kontrol listesini aç (yazdır / PDF)", en: "Open the checklist (print / PDF)" })}</a><p class="note">${pick({ tr: "Bu PC için adımlar, kutucuklar ve ön panel pin haritası. A4'e yazdır veya PDF olarak kaydet.", en: "Steps with tick boxes for this PC and the front-panel pin map. Print on A4 or save as PDF." })} ${pick({ tr: "Hazır PDF (örnek PC)", en: "Ready PDF (sample PC)" })}: <a href="${import.meta.env.BASE_URL}pctopla-checklist-tr.pdf">TR</a> · <a href="${import.meta.env.BASE_URL}pctopla-checklist-en.pdf">EN</a></p></section>
        <section class="guide"><h2>BIOS</h2><button id="bios-open" type="button" class="primary">${t("bios.open")}</button><p class="note">${t("bios.note")}</p></section>
        <section class="guide"><h2>Benchmark</h2><button id="bench-open" type="button" class="primary">${t("bench.open")}</button><p class="note">${t("bench.note")}</p></section>
        <section class="guide"><h2>${t("lab.title")}</h2><button id="lab-open" type="button" class="primary">${t("lab.open")}</button><p class="note">${t("lab.note")}</p></section>
        <label>${t("pick.socket")}<select id="socket">${options(sockets().sort(), state.socket)}</select></label>
        <label>${t("pick.cpu")}<select id="cpu"></select></label>
        <label>${t("pick.chipset")}<select id="chipset"></select></label>
        <label>${t("board.label")}<select id="ff">${options(FF_ORDER, state.form)}</select></label>
        <div class="row">
          <label>RAM<select id="mem"></select></label>
          <label>${t("pick.ramSpeed")}<select id="mts"></select></label>
        </div>
        <label>${t("pick.gpuVendor")}<select id="gpuv">${options(["none", ...gpuVendors()], state.gpuVendor, (v) => (v === "none" ? t("gpu.none") : v))}</select></label>
        <label id="gpuwrap">${t("pick.gpu")}<select id="gpu"></select></label>
        <div class="row">
          <label>${t("gpu.len")}<input id="gpulen" type="number" min="100" max="500" step="1" inputmode="numeric" value="${state.gpuLen ?? ""}" /></label>
          <label>${t("case.maxGpu")}<input id="casemax" type="number" min="150" max="500" step="1" inputmode="numeric" value="${state.caseMaxGpu}" /></label>
        </div>
        <div class="row">
          <label>${t("pick.case")}<select id="case">${options(Object.keys(CASES) as CaseKind[], state.caseKind, (k) => t(("case." + k) as Key))}</select></label>
          <label>${t("pick.cooler")}<select id="cooler">${options(Object.keys(COOLERS) as CoolerKind[], state.coolerKind, (k) => t(("cooler." + k) as Key))}</select></label>
        </div>
        <div class="row">
          <label>${t("pick.psu")}<select id="psuw">${options(PSU_WATTS, state.psuW, (w) => w + " W")}</select></label>
          <label>${t("psu.std")}<select id="psustd">${options(["ATX12V 2.x", "ATX 3.x"] as PsuStd[], state.psuStd)}</select></label>
          <label>${t("psu.pcie8")}<select id="pcie8">${options([0, 1, 2, 3, 4, 5, 6], state.pcie8)}</select></label>
        </div>
        <p class="note">${t("class.note")}</p>
        <details class="more"><summary>${pick({ tr: "Ek ayrıntılar: bellek boyu, diskler, monitör, işletim sistemi, fanlar", en: "More details: memory height, drives, monitor, operating system, fans" })}</summary>
          <div class="row">
            <label>${pick({ tr: "Bellek boyu", en: "Memory height" })}<select id="ramh">${options(["low", "tall"], state.ramTall ? "tall" : "low", (v) => (v === "tall" ? pick({ tr: "Yüksek soğutuculu (44 mm)", en: "Tall spreader (44 mm)" }) : pick({ tr: "Alçak (32 mm)", en: "Low profile (32 mm)" })))}</select></label>
            <label>${pick({ tr: "Soğutucu montaj kiti", en: "Cooler mounting kit" })}<select id="ckit">${options(["current", "old"], state.coolerKit, (v) => (v === "old" ? pick({ tr: "Eski (LGA1700 öncesi)", en: "Older (before LGA1700)" }) : pick({ tr: "Güncel", en: "Current" })))}</select></label>
          </div>
          <div class="row">
            <label>${pick({ tr: "M.2 SSD sayısı", en: "M.2 SSDs" })}<select id="nm2">${options([0, 1, 2, 3, 4], state.m2)}</select></label>
            <label>${pick({ tr: "SATA disk sayısı", en: "SATA drives" })}<select id="nsata">${options([0, 1, 2, 3, 4, 5, 6], state.sata)}</select></label>
          </div>
          <div class="row">
            <label>${pick({ tr: "Monitör", en: "Monitor" })}<select id="mon">${options(MONITORS.map((m) => m.id), state.monitor, (id) => { const m = MONITORS.find((x) => x.id === id)!; return `${m.w}×${m.h} ${m.hz} Hz`; })}</select></label>
            <label>${pick({ tr: "Kablo", en: "Cable" })}<select id="cable">${options(CABLES, state.cable)}</select></label>
          </div>
          <div class="row">
            <label>${pick({ tr: "İşletim sistemi", en: "Operating system" })}<select id="os">${options(["win11", "win10", "linux"] as Os[], state.os, (v) => ({ win11: "Windows 11", win10: "Windows 10", linux: "Linux" })[v])}</select></label>
            <label>${pick({ tr: "Kasa fanı", en: "Case fans" })}<select id="cfans">${options([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], state.caseFans)}</select></label>
            <label>${pick({ tr: "Fan ışığı", en: "Fan lighting" })}<select id="light">${options(["none", "argb", "rgb12"] as Lighting[], state.lighting, (v) => ({ none: pick({ tr: "Yok", en: "None" }), argb: "ARGB 5 V", rgb12: "RGB 12 V" })[v])}</select></label>
          </div>
          <p class="note">${pick({ tr: "Anakart değerleri yonga setinin sınıfından gelir (giriş, orta, üst); gerçek kartlar farklıdır. Kılavuza bakın.", en: "Board values come from the chipset's class (entry, mid, high); real boards differ. See the manual." })}</p>
        </details>
        <section aria-labelledby="h-compat"><h2 id="h-compat">${t("compat.title")}</h2><ul id="findings" class="findings"></ul></section>
        <section aria-labelledby="h-cpu"><h2 id="h-cpu" class="cpu-name"></h2><dl id="cpufacts"></dl><p class="note" id="cpusrc"></p></section>
        <section aria-labelledby="h-gpu" id="gpusec"><h2 id="h-gpu" class="cpu-name"></h2><dl id="gpufacts"></dl><p class="note" id="gpusrc"></p></section>
        <section aria-labelledby="h-chip"><h2 id="h-chip" class="cpu-name"></h2><dl id="chipfacts"></dl><p class="note" id="chipsrc"></p></section>
        <section><dl id="facts"></dl></section>
        <p class="note">${t("status.dev")}</p>
        <p class="note">${t("data.license")} ${t("note.brand")}</p>
      </aside>
    </main>`;
  const on = (id: string, fn: (v: string) => void) =>
    app.querySelector<HTMLSelectElement>("#" + id)!.addEventListener("change", (e) => {
      fn((e.target as HTMLSelectElement).value);
      update();
    });
  app.querySelector("#bios-open")!.addEventListener("click", openBios);
  app.querySelector("#bench-open")!.addEventListener("click", openBench);
  app.querySelector("#lab-open")!.addEventListener("click", () => openLab());
  app.querySelector("#course-open")!.addEventListener("click", openCourse);
  app.querySelector("#explore-open")!.addEventListener("click", () => void openExplore());
  app.querySelector("#eras-open")!.addEventListener("click", () => {
    if (eras && !eras.closed) eras.close();
    eras = new ErasView(app.querySelector<HTMLElement>("#scene")!, (id) => void openExplore(id));
  });
  app.querySelector("#low")!.addEventListener("click", () => {
    setLow(!isLow());
    stage?.dispose();
    stage = null;
    render();
  });
  app.querySelector("#lang")!.addEventListener("click", () => {
    bios?.close();
    bios = null;
    benchEl?.remove();
    benchEl = null;
    lab?.close();
    lab = null;
    course?.close();
    course = null;
    eras?.close();
    eras = null;
    explore?.close();
    explore = null;
    setLang(getLang() === "tr" ? "en" : "tr");
    stage?.dispose();
    stage = null;
    render();
  });
  app.querySelector("#findings")!.addEventListener("click", (e) => {
    const ids = (e.target as HTMLElement).closest<HTMLElement>("[data-parts]")?.dataset.parts?.split(",");
    if (!ids || !stage) return;
    const objs = ids.map(findingObj).filter((o): o is import("three").Object3D => !!o);
    if (!objs.length) return;
    if (!guide && !faultShown && caseMod && sceneRoot) {
      findMarks?.removeFromParent();
      findMarks = caseMod.markBoxes(objs);
      sceneRoot.add(findMarks);
    }
    glide(objs, 0.8);
  });
  // The checklist link carries this build.
  app.querySelector<HTMLAnchorElement>("#print-open")!.addEventListener("click", (e) => {
    (e.currentTarget as HTMLAnchorElement).href = `?print=checklist&lang=${getLang()}#pc=${encodeChoices({ ...state } as Choices)}`;
  });
  renderSaved();
  on("socket", (v) => (state.socket = v));
  on("cpu", (v) => (state.cpuId = v));
  on("chipset", (v) => (state.chipsetId = v));
  on("ff", (v) => (state.form = v as FormFactor));
  on("mem", (v) => (state.mem = v as MemType));
  on("mts", (v) => (state.mts = Number(v)));
  on("gpuv", (v) => (state.gpuVendor = v as typeof state.gpuVendor));
  on("gpu", (v) => (state.gpuId = v));
  const num = (id: string, fn: (n: number | null) => void) =>
    app.querySelector<HTMLInputElement>("#" + id)!.addEventListener("input", (e) => {
      const v = (e.target as HTMLInputElement).valueAsNumber;
      fn(Number.isFinite(v) && v > 0 ? v : null);
      update();
    });
  num("gpulen", (n) => (state.gpuLen = n));
  num("casemax", (n) => (state.caseMaxGpu = n ?? CASES[state.caseKind].maxGpuMm));
  const resetPsu = () => (state.pcie8 = psuPreset(state.psuW, state.psuStd).pcie8);
  on("case", (v) => {
    state.caseKind = v as CaseKind;
    state.caseMaxGpu = CASES[state.caseKind].maxGpuMm;
    app.querySelector<HTMLInputElement>("#casemax")!.value = String(state.caseMaxGpu);
  });
  on("cooler", (v) => (state.coolerKind = v as CoolerKind));
  on("psuw", (v) => ((state.psuW = Number(v)), resetPsu()));
  on("psustd", (v) => ((state.psuStd = v as PsuStd), resetPsu()));
  on("pcie8", (v) => (state.pcie8 = Number(v)));
  on("ramh", (v) => (state.ramTall = v === "tall"));
  on("ckit", (v) => (state.coolerKit = v as "current" | "old"));
  on("nm2", (v) => (state.m2 = Number(v)));
  on("nsata", (v) => (state.sata = Number(v)));
  on("mon", (v) => (state.monitor = v));
  on("cable", (v) => (state.cable = v as Cable));
  on("os", (v) => (state.os = v as Os));
  on("cfans", (v) => (state.caseFans = Number(v)));
  on("light", (v) => (state.lighting = v as Lighting));
  void mountScene();
}

// ---------------------------------------------------------------- rule findings in 3D (red, pulsing boxes)
/** Scene object for a part name used in findings. */
function findingObj(id: string): import("three").Object3D | null {
  if (!boardObj) return null;
  if (id === "pcb") return boardObj;
  if (id === "monitor") return monitorObj;
  if (id === "psu") return caseObj?.children.find((c) => c.userData.part === "psubay") ?? null;
  return featureObj(id) ?? null;
}
let findMarks: import("three").Object3D | null = null;
/** Mark the places of errors and warnings on the board, unless the guide, a watch or a fault example uses the scene. */
function markFindings() {
  findMarks?.removeFromParent();
  findMarks = null;
  if (!sceneRoot || !caseMod || guide || faultShown || watching) return;
  const parts = [...new Set(check(build()).filter((x) => x.level !== "info").flatMap((x) => x.parts))];
  const objs = parts.map(findingObj).filter((o): o is import("three").Object3D => !!o);
  if (!objs.length) return;
  findMarks = caseMod.markBoxes(objs);
  findMarks.name = "findmarks";
  sceneRoot.add(findMarks);
}

// ---------------------------------------------------------------- saved builds and share link
function shareUrl() {
  return `${location.origin}${location.pathname}#pc=${encodeChoices({ ...state } as Choices)}`;
}
function renderSaved(note = "") {
  const el = app.querySelector<HTMLElement>("#saved");
  if (!el) return;
  const P = (tr: string, en: string) => pick({ tr, en });
  const list = loadSaved(store());
  el.innerHTML = `<h2>${P("Kayıtlı PC'ler", "Saved PCs")}</h2>
    <div class="row"><label>${P("Ad", "Name")}<input id="sv-name" type="text" maxlength="40" value="${esc(cpu().name)}" /></label><button id="sv-save" type="button" class="primary">${P("Kaydet", "Save")}</button></div>
    ${list.length ? `<ul class="savedlist">${list.map((x, i) => `<li><span>${esc(x.name)}</span><button type="button" data-sv="load:${i}">${P("Aç", "Open")}</button><button type="button" data-sv="del:${i}" aria-label="${P("Sil", "Delete")}: ${esc(x.name)}">${P("Sil", "Delete")}</button></li>`).join("")}</ul>` : `<p class="note">${P("Henüz kayıt yok. Kayıtlar yalnız bu tarayıcıda durur.", "No saved PCs yet. They stay in this browser only.")}</p>`}
    <div class="row"><button id="sv-link" type="button">${P("Paylaşım bağlantısı", "Share link")}</button></div>
    <p class="note" id="sv-note" aria-live="polite">${esc(note)}</p>`;
  el.querySelector("#sv-save")!.addEventListener("click", () => {
    const name = (el.querySelector<HTMLInputElement>("#sv-name")!.value.trim() || cpu().name).slice(0, 40);
    saveBuild(store(), { name, at: new Date().toISOString().slice(0, 10), c: { ...state } as Choices });
    renderSaved(P(`"${name}" kaydedildi.`, `"${name}" saved.`));
  });
  el.querySelectorAll<HTMLElement>("[data-sv]").forEach((b) => b.addEventListener("click", () => {
    const [k, i] = b.dataset.sv!.split(":");
    const x = loadSaved(store())[Number(i)];
    if (!x) return;
    if (k === "del") return renderSaved(deleteSaved(store(), x.name) && P(`"${x.name}" silindi.`, `"${x.name}" deleted.`));
    Object.assign(state, decodeChoices("#pc=" + encodeChoices(x.c), DEFAULT_STATE) ?? {});
    stage?.dispose();
    stage = null;
    render();
    renderSaved(P(`"${x.name}" açıldı.`, `"${x.name}" opened.`));
  }));
  el.querySelector("#sv-link")!.addEventListener("click", async () => {
    const url = shareUrl();
    history.replaceState(null, "", url);
    let copied = false;
    try {
      await navigator.clipboard.writeText(url);
      copied = true;
    } catch {
      /* no clipboard permission: the address bar has the link */
    }
    renderSaved(copied ? P("Bağlantı panoya kopyalandı. Adres çubuğunda da var.", "The link is copied. It is in the address bar too.") : P("Bağlantı adres çubuğunda. Oradan kopyala.", "The link is in the address bar. Copy it from there."));
  });
}

function build(): Build {
  const c = cpu();
  const cs = chipset();
  const dimms = state.form === "ITX" || (cs.dimmsMax ?? 4) < 4 ? 2 : 4;
  const board: BoardSpec = { socket: state.socket, mem: state.mem, form: state.form, dimmSlots: dimms, pcieGen: cs.gpuSlotGen ?? c.pcieGen, chipset: cs };
  return { cpu: c, board, ram: { type: state.mem, modules: 2, mts: state.mts, slots: dualChannelSlots(board.dimmSlots), heightMm: state.ramTall ? RAM_HEIGHT_MM.tall : RAM_HEIGHT_MM.low },
    coolerKit: state.coolerKit, storage: { m2: state.m2, sata: state.sata },
    display: { monitor: MONITORS.find((m) => m.id === state.monitor) ?? MONITORS[0]!, cable: state.cable },
    os: state.os, firmware: { tpm: biosSettings.tpm, secureBoot: biosSettings.secureBoot, csm: biosSettings.csm },
    caseFans: state.caseFans, lighting: state.lighting,
    gpu: gpu(), gpuLengthMm: state.gpuLen ?? undefined,
    case: { ...CASES[state.caseKind], maxGpuMm: state.caseMaxGpu },
    cooler: COOLERS[state.coolerKind],
    psu: { ...psuPreset(state.psuW, state.psuStd), pcie8: state.pcie8 } };
}

function panels() {
  normalise();
  const $ = (id: string) => app.querySelector<HTMLElement>("#" + id)!;
  $("cpu").innerHTML = options(cpusForSocket(state.socket).sort(byDate).map((c) => c.id), state.cpuId, (id) => CPUS.find((c) => c.id === id)!.name);
  $("chipset").innerHTML = options(chipsetsForSocket(state.socket).sort(byDate).map((c) => c.id), state.chipsetId, (id) => CHIPSETS.find((c) => c.id === id)!.name);
  $("mem").innerHTML = options(socketMems(state.socket), state.mem);
  $("mts").innerHTML = options(SPEEDS[state.mem], state.mts);
  $("pcie8").innerHTML = options([0, 1, 2, 3, 4, 5, 6], state.pcie8);
  const g = gpu();
  $("gpuwrap").hidden = !g;
  $("gpusec").hidden = !g;
  if (g) $("gpu").innerHTML = options(gpusOf(state.gpuVendor).map((x) => x.id), state.gpuId, (id) => GPUS.find((x) => x.id === id)!.name);

  const findings = check(build());
  $("findings").innerHTML = findings.length
    ? findings.map((f) => `<li class="lvl-${f.level}"><b>${t(("level." + f.level) as Key)}</b> ${esc(pick(f.msg))}${f.parts.some((x) => findingObj(x)) ? ` <button type="button" class="see" data-parts="${f.parts.join(",")}">${pick({ tr: "3B'de göster", en: "Show in 3D" })}</button>` : ""}</li>`).join("")
    : `<li class="lvl-ok">${t("compat.ok")}</li>`;

  const c = cpu();
  const fs = c.fieldStatus ?? {};
  const mark = (k: string) => (fs[k] === "ASSUMED" ? ` <span class="tag">${t("cpu.assumed")}</span>` : "");
  $("h-cpu").textContent = c.name;
  const rows: [string, string][] = [
    [t("cpu.cores"), `${c.cores} / ${c.threads}${c.pCores ? ` (${c.pCores}P + ${c.eCores}E)` : ""}`],
    [t("cpu.clock"), `${c.baseGHz}–${c.boostGHz} GHz`],
    [t("cpu.l3"), `${c.l3MB} MB`],
    [t("cpu.tdp"), `${c.tdpW} W${c.maxPowerW ? ` (${c.maxPowerW} W)` : ""}`],
    [t("cpu.igpu"), esc(c.igpu ?? t("cpu.none")) + mark("igpu") + igpuLine(c)],
    [t("cpu.mem"), c.mem.map((m) => `${m}-${cpuMemMax(c, m)}`).join(" / ") + mark("memMaxMTs")],
    [t("cpu.pcie"), `${c.pcieGen}.0 · ${c.pcieLanes}` + mark("pcieLanes")],
    [t("cpu.released"), c.released + mark("released")],
    ...(c.launchUsd ? [[t("cpu.price"), `$${c.launchUsd}`] as [string, string]] : []),
  ];
  $("cpufacts").innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("");
  $("cpusrc").innerHTML = `${t("cpu.sources")}: ` + c.sources.map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a>`).join(", ");

  if (g) {
    const gm = (k: string) => (g.fieldStatus?.[k] === "ASSUMED" ? ` <span class="tag">${t("cpu.assumed")}</span>` : "");
    $("h-gpu").textContent = g.name;
    const gr: [string, string][] = [
      [t("gpu.shaders"), `${g.shaders} · ${esc(g.chip)} · ${esc(g.arch)}`],
      [t("gpu.clock"), `${g.boostMHz} MHz`],
      [t("gpu.vram"), `${g.vramGB} GB ${esc(g.memType)} · ${g.busBits}-bit`],
      [t("gpu.bandwidth"), `${Math.round(gpuBandwidthGBs(g))} GB/s`],
      [t("gpu.pcie"), `${g.pcieGen}.0 x${g.pcieLanes}` + gm("pcieGen") + gm("pcieLanes")],
      [t("gpu.power"), `${g.boardPowerW} W`],
      [pick({ tr: "Güç fişi", en: "Power plug" }), plugText(g)],
      [t("gpu.rt"), g.rayTracing ? t("yes") : t("no")],
      [t("cpu.released"), g.released + gm("released")],
      ...(g.launchUsd ? [[t("cpu.price"), `$${g.launchUsd}`] as [string, string]] : []),
    ];
    $("gpufacts").innerHTML = gr.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("");
    $("gpusrc").innerHTML = `${t("cpu.sources")}: ` + g.sources.map((x) => `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)}</a>`).join(", ");
  }

  const cs = chipset();
  const cm = (k: string) => (cs.fieldStatus?.[k] === "ASSUMED" ? ` <span class="tag">${t("cpu.assumed")}</span>` : "");
  const sup = (v: string) => t(("support." + v) as Key);
  $("h-chip").textContent = `${t("pick.chipset")}: ${cs.name}`;
  const cr: [string, string][] = [
    [t("chip.cpuOc"), t(("oc." + cs.cpuOverclock) as Key)],
    ...(cs.memOverclock !== undefined ? [[t("chip.memOc"), cs.memOverclock ? t("yes") : t("no")] as [string, string]] : []),
    [t("chip.gpuSlot"), (cs.gpuSlotGen ? `PCIe ${cs.gpuSlotGen}.0${cs.gpuSlotGen5 ? " (5.0: " + t("chip.optional") + ")" : ""}` : "?") + (cs.x16Split ? " · 1×16 / 2×8" : " · 1×16") + cm("gpuSlotGen")],
    ...(cs.m2CpuGen ? [[t("chip.m2"), `PCIe ${cs.m2CpuGen}.0${cs.m2CpuGen5 ? " (" + t("chip.optional") + ")" : ""}`] as [string, string]] : []),
    [t("chip.lanes"), cs.chipsetLanes.length ? cs.chipsetLanes.map((l) => `${l.lanes} × PCIe ${l.gen}.0`).join(" + ") : "0"],
    ...(cs.sataMax !== undefined ? [[t("chip.sata"), String(cs.sataMax)] as [string, string]] : []),
    ...(cs.link ? [[t("chip.link"), esc(cs.link)] as [string, string]] : []),
    [t("chip.support"), Object.entries(cs.cpuSupport).map(([k, v]) => `${esc(k)}: ${sup(v)}${k === cpuGen(cpu()) ? " ◂" : ""}`).join("<br>")],
    [t("cpu.released"), cs.released + cm("released")],
  ];
  $("chipfacts").innerHTML = cr.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("");
  $("chipsrc").innerHTML = `${t("cpu.sources")}: ` + cs.sources.map((x) => `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)}</a>`).join(", ");

  const ff = FORM_FACTORS[state.form];
  const L = boardLayout(state.form, state.mem);
  $("facts").innerHTML = (
    [
      [t("board.size"), `${ff.widthMm} × ${ff.depthMm} mm (${esc(ff.sourceName)})`],
      [t("power.peak"), `${peakPowerW(build())} W <span class="tag">${t("power.model")}</span>`],
      [t("power.psu"), (() => { const p = build().psu!; return `${p.watts} W · EPS ${p.eps} · PCIe 8 pin ${p.pcie8} · 12V-2x6 ${p.h12v2x6}`; })()],
      ["RAM", `${L.dimmCount} × ${state.mem}`],
      ["PCIe x16 / x1", `${L.pcieX16} / ${L.pcieX1}`],
      [pick({ tr: "Bu sınıfta tipik", en: "Typical for this class" }), (() => { const bc = boardClass(chipset(), state.form); return `M.2 ${bc.m2} · SATA ${bc.sata} · ${pick({ tr: "fan başlığı", en: "fan headers" })} ${bc.fanHeaders} · ARGB ${bc.argb} · RGB ${bc.rgb12} · ${bc.video.join("/")} <span class="tag" title="${esc(pick({ tr: "Gerçek kartlar farklıdır; kılavuza bakın. SATA üst sınırı yonga setinden (kaynaklı).", en: "Real boards differ; see the manual. The SATA limit comes from the chipset (sourced)." }))}">${t("cpu.assumed")}</span>`; })()],
    ] as [string, string][]
  )
    .map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`)
    .join("");
}

// ---------------------------------------------------------------- guided assembly
type Msg = { kind: "ok" | "wrong" | "info"; text: string } | null;
let guide: Guide | null = null;
let gmsg: Msg = null;
let installedParts: Install[] = [];

const guideCtx = () => ({ dimmSlots: boardLayout(state.form, state.mem).dimmCount as 2 | 4, cooler: state.coolerKind, hasGpu: !!gpu() });
const guideKey = () => (guide || faultShown ? `|g|${state.coolerKind}|${!!gpu()}|${state.caseKind}|${faultShown ?? ""}` : "");
// A part change during disassembly restarts the build guide (the parts on the board no longer match).

// A watch or an upgrade scenario can create a fully populated machine
// without the visitor assembling it. Only track guides started by hand.
let manualGuide:Guide|null=null;
function startGuide(mode: GuideMode = "build", keepWatch = false) {
  if (!keepWatch) stopWatch();
  faultShown = null;
  guide = new Guide(guideCtx(), mode);
  manualGuide = !keepWatch && mode!=="remove" ? guide : null;
  gmsg = mode === "free" ? { kind: "info", text: pick({ tr: "Serbest toplama: parlayan her yere tıklayabilirsin. Bir adım beklemek zorundaysa nedeni yazılır.", en: "Free build: you can click any glowing place. If a step has to wait, the reason is shown." }) } : null;
  if (mode === "remove") {
    refreshHighlight();
    renderGuide();
    return;
  }
  installedParts = [];
  shown = "";
  update();
  if (stage) (stage.camera.position.set(6, 92, 80), stage.controls.target.set(6, 0, -4));
  focused = "";
}

function stopGuide() {
  stopWatch();
  faultShown = null;
  guide = null;
  installedParts = [];
  gmsg = null;
  shown = "";
  update();
}

/** Upgrade scenario: the PC is built at once, then the scenario's steps run (no score). */
function startScenario(id: string) {
  const sc = SCENARIOS.find((x) => x.id === id);
  if (!sc) return;
  stopWatch();
  faultShown = null;
  if (sc.needsGpu && !gpu()) {
    // A scenario about the graphics card needs one: pick the newest card of the first vendor.
    state.gpuVendor = gpuVendors()[0] as typeof state.gpuVendor;
    state.gpuId = gpusOf(state.gpuVendor)[0]!.id;
  }
  const g = new Guide(guideCtx(), "build");
  const list: Install[] = [];
  while (!g.finished) {
    const r = g.step!.confirm ? g.confirm() : g.click(g.pending[0]!);
    if (r.kind === "ok") list.push(...r.install);
  }
  installedParts = list.filter((i) => !(sc.without ?? []).includes(i.part));
  guide = new Guide(guideCtx(), "build", sc);
  gmsg = { kind: "info", text: pick(sc.intro) };
  shown = "";
  focused = "";
  update();
  if (stage) glide([caseObj, monitorObj], 0.6, stage.camera.position.clone().set(0.2, 0.6, 1));
}

function onResult(r: ClickResult) {
  if (r.kind === "ignored") return;
  gmsg = { kind: r.kind, text: pick(r.msg) };
  if (r.kind === "ok")
    for (const i of r.install) {
      if (!i.remove) {
        installedParts.push(i);
        addInstalled(i, true);
        continue;
      }
      const k = installedParts.findIndex((x) => x.part === i.part && x.at === i.at);
      if (k >= 0) installedParts.splice(k, 1);
      removeInstalled(i);
    }
  if (r.kind === "ok" && r.install.length) drawCables(true);
  if (r.kind==="ok" && guide && guide===manualGuide && guide.finished && !watching && !faultShown &&
      installedParts.some(i=>i.part==="poweron") && powered && canCertify(build(),biosFlash.updated)) {
    const matched=references.find(ref=>Object.entries(ref.choices).every(([k,v])=>state[k as keyof typeof state]===v));
    markDone("pctopla",matched?"reference-"+matched.id:"custom-post");
    gmsg={kind:"ok",text:pick({tr:"Montaj ve POST tamam.",
      en:"Assembly and POST complete."})};
  }
  refreshHighlight();
  renderGuide();
}

function renderGuide() {
  const el = app.querySelector<HTMLElement>("#guide");
  if (!el) return;
  const msg = gmsg ? `<p class="gmsg g-${gmsg.kind}">${esc(gmsg.text)}</p>` : "";
  const P = (tr: string, en: string) => pick({ tr, en });
  if (!guide) {
    const near = pickedExplore && gmsg ? `<button id="g-near" type="button">${t("explore.near")}</button>` : "";
    const count=references.filter(ref=>isDone("pctopla","reference-"+ref.id)).length;
    el.innerHTML = `<p class="note">${P("Montaj ve POST", "Assembly and POST")} · ${count}/${references.length}
      </p>
      <div class="row">${references.map(ref=>`<a class="btnlink" href="./pc-topla.html?build=${ref.id}">${ref.name}</a>`).join("")}</div>
      <button id="g-start" type="button" class="primary">${t("guide.start")}</button><p class="note">${t("guide.hint")}</p>
      <div class="row"><button id="g-free" type="button">${P("Serbest topla", "Free build")}</button></div>
      <p class="note">${P("Serbest toplamada sıra sende: parlayan her yere tıklayabilirsin; bir adım beklemek zorundaysa nedeni yazılır.", "In the free build you choose the order: click any glowing place; if a step has to wait, the reason is shown.")}</p>
      <h3>${P("Yükseltme senaryoları", "Upgrade scenarios")}</h3>
      <div class="row">${SCENARIOS.map((sc) => `<button type="button" data-sc="${sc.id}">${esc(pick(sc.title))}</button>`).join("")}</div>${msg}${near}`;
    el.querySelector("#g-start")!.addEventListener("click", () => startGuide("build"));
    el.querySelector("#g-free")!.addEventListener("click", () => startGuide("free"));
    el.querySelectorAll<HTMLElement>("[data-sc]").forEach((b) => b.addEventListener("click", () => startScenario(b.dataset.sc!)));
    el.querySelector("#g-near")?.addEventListener("click", () => void openExplore(pickedExplore!));
    return;
  }
  const close = `<button id="g-stop" type="button">${t("guide.stop")}</button>`;
  if (guide.mode === "free") {
    const open = new Set(guide.open.map((x) => x.id));
    const items = guide.list.map((x) => {
      const st = guide!.done.has(x.id) ? "done" : open.has(x.id) ? "open" : "wait";
      const mark = st === "done" ? "✓" : st === "open" ? "●" : "○";
      const body = st === "open" && x.confirm ? `<button type="button" class="primary" data-fc="${x.id}">${esc(pick(x.title))}</button>` : esc(pick(x.title));
      return `<li class="fs-${st}"><span aria-hidden="true">${mark}</span> ${body}</li>`;
    }).join("");
    el.innerHTML = `<h2>${guide.finished ? t("guide.done") : P("Serbest toplama", "Free build")} <span class="tag">${guide.done.size} / ${guide.list.length}</span></h2>${msg}
      <ol class="freelist">${items}</ol>
      <p class="note">${P("● şimdi yapılabilir, ○ başka bir adımı bekler, ✓ bitti.", "● can be done now, ○ waits for another step, ✓ done.")}</p>
      <div class="row"><button id="g-restart" type="button">${t("guide.restart")}</button>${close}</div>`;
    el.querySelectorAll<HTMLElement>("[data-fc]").forEach((b) => b.addEventListener("click", () => onResult(guide!.confirm(b.dataset.fc))));
    el.querySelector("#g-restart")!.addEventListener("click", () => startGuide("free"));
    el.querySelector("#g-stop")!.addEventListener("click", stopGuide);
    return;
  }
  const s = guide.step;
  const n = guide.list.length;
  const sc = guide.scenario;
  const head = sc ? `<p class="tag">${P("Senaryo", "Scenario")}: ${esc(pick(sc.title))}</p>` : "";
  el.innerHTML = s
    ? `${head}<h2>${t("guide.step")} ${guide.index + 1} / ${n}: ${esc(pick(s.title))}</h2>
       <ol>${s.how.map((h) => `<li>${esc(pick(h))}</li>`).join("")}</ol>
       ${msg}
       <details><summary>${t("guide.mistake")}</summary><p>${esc(pick(s.mistake))}</p></details>
       <div class="row">${s.confirm ? `<button id="g-confirm" type="button" class="primary">${s.confirmLabel ? esc(pick(s.confirmLabel)) : t(guide.mode === "build" ? "guide.confirm" : "guide.confirmOff")}</button>` : ""}${sc ? "" : `<button id="g-restart" type="button">${t("guide.restart")}</button>`}${close}</div>`
    : sc
      ? `${head}<h2>${P("Senaryo tamam", "Scenario done")}</h2>${msg}<p>${P("PC yeniden çalışıyor. Başka bir senaryo seçebilir veya rehberi kapatabilirsin.", "The PC runs again. You can choose another scenario or close the guide.")}</p><div class="row">${SCENARIOS.filter((x) => x.id !== sc.id).map((x) => `<button type="button" data-sc="${x.id}">${esc(pick(x.title))}</button>`).join("")}${close}</div>`
      : guide.mode === "build"
        ? `<h2>${t("guide.done")}</h2>${msg}<p>${t("guide.doneText")}</p><div class="row"><button id="g-remove" type="button" class="primary">${t("guide.removeStart")}</button><button id="g-restart" type="button">${t("guide.restart")}</button>${close}</div>`
        : `<h2>${t("guide.removed")}</h2>${msg}<p>${t("guide.removedText")}</p><div class="row"><button id="g-restart" type="button" class="primary">${t("guide.restart")}</button>${close}</div>`;
  const remove=el.querySelector<HTMLButtonElement>("#g-remove");
  if(remove && guide===manualGuide && !watching){
    const fitted=has("epsplug");
    const btn=document.createElement("button");
    btn.id="g-eps";
    btn.type="button";
    btn.textContent=fitted?P("EPS kablosunu çıkar ve dene","Test without EPS power"):
      P("EPS kablosunu tak ve POST’u dene","Reconnect EPS and retry POST");
    remove.disabled=!fitted;
    remove.before(btn);
    btn.onclick=()=>{
      anim?.finishAll();
      powerOff();
      if(fitted){
        installedParts=installedParts.filter(i=>i.part!=="epsplug");
        installedOn(boardObj,"epsplug").forEach(obj=>obj.removeFromParent());
      }else{
        const plug:Install={part:"epsplug",at:"eps"};
        installedParts.push(plug);
        addInstalled(plug,true);
      }
      drawCables(true);
      const result=powerOn(true);
      gmsg={kind:result.ok?"ok":"wrong",text:result.ok?"POST OK":result.why?pick(result.why):"POST"};
      renderGuide();
      el.querySelector<HTMLElement>("#g-eps")?.focus();
    };
  }
  el.querySelector("#g-remove")?.addEventListener("click", () => startGuide("remove"));
  el.querySelector("#g-confirm")?.addEventListener("click", () => onResult(guide!.confirm()));
  el.querySelector("#g-restart")?.addEventListener("click", () => startGuide("build"));
  el.querySelectorAll<HTMLElement>("[data-sc]").forEach((b) => b.addEventListener("click", () => startScenario(b.dataset.sc!)));
  el.querySelector("#g-stop")!.addEventListener("click", stopGuide);
}

type InstMod = typeof import("./scene/parts/installed");
type CaseMod = typeof import("./scene/parts/case");
type AnimMod = typeof import("./scene/anim");
type CableMod = typeof import("./scene/parts/cables");
type DeskMod = typeof import("./scene/parts/desk");
type BoardMod = typeof import("./scene/parts/motherboard");
let deskMod: DeskMod | null = null;
let boardMod: BoardMod | null = null;
let monitorObj: import("three").Object3D | null = null;
let powered = false;
let anim: AnimMod | null = null;
let cableMod: CableMod | null = null;
let inst: InstMod | null = null;
let caseMod: CaseMod | null = null;
let boardObj: import("three").Object3D | null = null;
let caseObj: import("three").Object3D | null = null;
let sceneRoot: import("three").Object3D | null = null;
let hl: import("three").Object3D | null = null;
let chl: import("three").Object3D | null = null;
/** With the case on the desk: the board waits on the mat to the left, the case stands to the right. */
const MAT_X = -19, CASE_X = 22;

const isCasePart = (p: Install["part"]) => !!caseMod && caseMod.CASE_PARTS.includes(p);
const has = (p: Install["part"]) => installedParts.some((x) => x.part === p);

/** Put the board on the mat or into the case, and the panel open or shut, from the installed list. */
function placeBoard(animate = false) {
  if (!boardObj || !sceneRoot) return;
  const was = boardObj.parent ? boardObj.getWorldPosition(boardObj.position.clone()) : null;
  boardObj.parent?.remove(boardObj);
  let host: import("three").Object3D = sceneRoot;
  if (caseObj && caseMod) {
    caseMod.setPanel(caseObj, has("panel") && !has("panelon"), animate);
    if (has("board")) {
      host = caseObj;
      boardObj.position.copy((caseObj.userData.geo as import("./scene/parts/case").CaseGeo).boardAt);
    } else boardObj.position.set(MAT_X, 0, 0);
  } else boardObj.position.set(0, 0, 0);
  host.add(boardObj);
  if (animate && was && anim && host.localToWorld(boardObj.position.clone()).distanceTo(was) > 1) {
    // Fly from where the board was: up, across, and down onto its new place.
    const target = boardObj.position.clone();
    host.updateMatrixWorld(true);
    const start = host.worldToLocal(was.clone());
    const high = start.clone().lerp(target, 0.5);
    high.y = Math.max(start.y, target.y) + 26;
    boardObj.position.copy(start);
    anim.tween(boardObj, { p: high }, 0.6, 0, () => anim!.tween(boardObj!, { p: target }, 0.6));
  }
}

const MONITOR_AT = { x: -30, z: -12 };

/** Monitor on the desk and its cable to the output the user chose. */
function addMonitor(at: string, animate: boolean) {
  if (!deskMod || !caseObj || !sceneRoot) return;
  monitorObj = deskMod.buildMonitor();
  monitorObj.position.set(MONITOR_AT.x, 0, MONITOR_AT.z);
  sceneRoot.add(monitorObj);
  if (animate && anim) anim.from(monitorObj, { p: monitorObj.position.clone().add({ x: 0, y: 30, z: 0 } as never), s: monitorObj.scale.clone().multiplyScalar(0.01) }, 0.7);
  const out = caseObj.children.find((c) => c.userData.part === at);
  if (!out) return;
  sceneRoot.updateMatrixWorld(true);
  const from = out.getWorldPosition(out.position.clone());
  from.x -= 0.8;
  const to = monitorObj.position.clone().add({ x: 0, y: 22, z: -4 } as never);
  const cable = deskMod.monitorCable(sceneRoot.worldToLocal(from), to);
  sceneRoot.add(cable);
  if (animate && anim && cableMod) anim.run((k) => cableMod!.grow(cable, k), 0.9, 0.5);
}

function removeMonitor() {
  for (const o of [monitorObj, sceneRoot?.getObjectByName("monitorcable")]) o?.parent?.remove(o);
  monitorObj = null;
}

/** Power-on: fans start, the debug lights run CPU → DRAM → VGA → BOOT, the monitor shows the POST or stays dark. */
function powerOn(animate: boolean): ReturnType<typeof post> {
  const b = build();
  const f = faultShown ? FAULTS.find((x) => x.id === faultShown) : null;
  const res: ReturnType<typeof post> = !f && guide?.finished && guide===manualGuide && !has("epsplug")
    ? {ok:false,led:"CPU",beep:null,why:{tr:"CPU · EPS gücü yok. İşlemci başlayamadı.",en:"CPU · EPS power missing. The processor cannot start."},needsFlashback:false}
    : f
    ? { ok: !f.symptoms.led && !FAULT_3D[f.id]?.dark, led: f.symptoms.led ?? null, beep: null, why: null, needsFlashback: false }
    : post(b, biosFlash.updated);
  if (f && !f.symptoms.fans) {
    powered = false; // nothing happens: no power reaches the board
    return { ...res, ok: false, led: null };
  }
  const order = ["CPU", "DRAM", "VGA", "BOOT"];
  const stopAt = res.ok || !res.led ? 4 : order.indexOf(res.led);
  const lines = postLines(b, biosSettings);
  const T = 0.55 * (stopAt + 1) + (res.ok ? 1.6 : 0.6);
  const show = (k: number) => {
    if (!boardObj || !boardMod || !deskMod) return;
    const tt = k * T;
    const step = Math.min(stopAt, Math.floor(tt / 0.55));
    boardMod.setLed(boardObj, (res.ok || !res.led) && step >= 4 ? null : order[step] ?? null);
    if (!monitorObj) return;
    if (!res.ok) deskMod.setScreen(monitorObj, tt > 0.55 * (stopAt + 1) ? { kind: "nosignal" } : { kind: "off" });
    else if (f && FAULT_3D[f.id]?.dark && step >= 4) deskMod.setScreen(monitorObj, { kind: "nosignal" });
    else if (step >= 4) deskMod.setScreen(monitorObj, { kind: "post", lines, hint: pick({ tr: "DEL veya F2: BIOS ayarları", en: "DEL or F2: BIOS setup" }), progress: Math.min(1, (tt - 2.2) / 1.2) });
    else deskMod.setScreen(monitorObj, { kind: "off" });
  };
  powered = true;
  if (animate && anim) anim.run(show, T);
  else show(1);
  return res;
}

// ---------------------------------------------------------------- fault examples in the 3D scene
let faultShown: string | null = null;
/** How each lab fault looks in the scene: parts left out, and changes to parts that are in. */
const FAULT_3D: Record<string, { drop?: { part: Install["part"]; at?: string }[]; dark?: boolean; monitorAt?: string; tweak?: () => void; mark: string[] }> = {
  "psu-off": { drop: [{ part: "mains" }], mark: ["psubay"] },
  fpanel: { drop: [{ part: "fpplug" }], mark: ["fpanel", "powerbtn"] },
  "no-eps": { drop: [{ part: "epsplug" }], mark: ["eps", "debugled"] },
  "loose-ram": { tweak: () => lift("ram", "dimm3", 0.9), mark: ["dimm3", "debugled"] },
  "gpu-power": { tweak: () => caseObj?.getObjectByName("cable:pcie")?.removeFromParent(), mark: ["pcie16-0", "debugled"] },
  "monitor-igpu": { monitorAt: "ioslot", dark: true, mark: ["ioslot", "gpuout"] },
  "bios-old": { mark: ["debugled", "cmos"] },
  "fan-reversed": { tweak: () => installedOn(caseObj, "casefan").filter((o) => String(o.userData.at).startsWith("fan-front")).forEach((o) => o.rotateZ(Math.PI)), mark: ["fan-front-0", "fan-front-1"] },
  "xmp-unstable": { mark: ["dimm1", "dimm3"] },
  "single-channel": { drop: [{ part: "ram", at: "dimm3" }], mark: ["dimm1", "dimm3"] },
};
/** Board features and case places by id (first match). */
const featureObj = (id: string) => boardObj?.children.find((c) => c.userData.part === id && !c.userData.installed) ?? caseObj?.children.find((c) => c.userData.part === id) ?? boardObj?.getObjectByName(id);
const installedOn = (host: import("three").Object3D | null, part: string) => host?.children.filter((c) => c.userData.installed === part) ?? [];
function lift(part: string, at: string, dy: number) {
  const o = boardObj?.children.find((c) => c.userData.installed === part && c.userData.part === at);
  if (o) (o.position.y += dy, o.rotation.z = 0.06);
}

/** Build the whole PC in the case, put the fault in, and press the power button. */
function showFault(id: string) {
  stopWatch();
  const fault = FAULTS.find((f) => f.id === id);
  if (!fault || !stage) return;
  const g = new Guide(guideCtx(), "build");
  const list: Install[] = [];
  while (!g.finished) {
    const s = g.step!;
    const r = s.confirm ? g.confirm() : g.click(g.pending[0]!);
    if (r.kind === "ok") list.push(...r.install);
  }
  const fx = FAULT_3D[id] ?? {};
  installedParts = list
    .filter((i) => !(fx.drop ?? []).some((d) => d.part === i.part && (!d.at || d.at === i.at)))
    .map((i) => (i.part === "monitor" && fx.monitorAt ? { ...i, at: fx.monitorAt } : i));
  if (!fault.symptoms.fans) installedParts = installedParts.filter((i) => i.part !== "poweron").concat({ part: "poweron", at: "powerbtn" });
  guide = null;
  faultShown = id;
  shown = "";
  gmsg = { kind: "info", text: `${pick({ tr: "Arıza örneği", en: "Fault example" })}: ${pick(fault.title)}. ${pick({ tr: "Onarım", en: "Fix" })}: ${pick(fault.fix)}` };
  update();
  fx.tweak?.();
  powerOn(true);
  const marks = fx.mark.map(featureObj).filter((o): o is import("three").Object3D => !!o);
  if (caseMod && sceneRoot) sceneRoot.add(caseMod.markBoxes(marks));
  glide(marks, 0.93, stage.camera.position.clone().set(0.1, 0.93, 0.4));
}

function powerOff() {
  powered = false;
  if (boardObj && boardMod) boardMod.setLed(boardObj, null);
  if (monitorObj && deskMod) deskMod.setScreen(monitorObj, { kind: "off" });
}

function addInstalled(i: Install, animate = false) {
  if (!inst || !boardObj) return;
  if (i.part === "monitor") return addMonitor(i.at, animate);
  if (i.part === "mains") return;
  if (i.part === "poweron") {
    const res = powerOn(animate);
    if (animate && stage) glide([monitorObj, caseObj], 0.45, stage.camera.position.clone().set(0.15, 0.45, 1));
    if (animate) gmsg = res.ok
      ? { kind: "ok", text: pick({ tr: "Açıldı. Işıklar sırayla yanıp söndü; monitörde açılış ekranı var.", en: "It started. The lights ran in turn; the monitor shows the start screen." }) }
      : { kind: "wrong", text: pick({ tr: `Açılış ${res.led} ışığında durdu. `, en: `The start stopped at the ${res.led} light. ` }) + (res.why ? pick(res.why) : "") };
    return;
  }
  if (isCasePart(i.part)) {
    if (!caseObj || !caseMod) return;
    const o = caseMod.buildCasePart(i, caseObj);
    if (o) (caseObj.add(o), animate && caseMod.animateCaseIn(o, i.part));
    else placeBoard(animate);
    return;
  }
  const o = inst.buildPart(i, boardObj.userData.layout, { cooler: state.coolerKind, gpuLenMm: state.gpuLen ?? 285 });
  boardObj.add(o);
  if (animate) inst.animateIn(o, i.part);
}

function removeInstalled(i: Install) {
  if (i.part === "monitor") return removeMonitor();
  if (i.part === "poweron") return powerOff();
  if (i.part === "mains") return;
  const host = isCasePart(i.part) ? caseObj : boardObj;
  const o = host?.children.find((c) => c.userData.installed === i.part && (c.userData.part === i.at || c.userData.at === i.at));
  if (o && inst) inst.animateOut(o, () => o.parent?.remove(o));
  if (isCasePart(i.part)) placeBoard(true);
}

/** Cables from the power supply to every plug that is in (only with the board and the PSU in the case). */
function drawCables(animate: boolean) {
  if (!caseObj || !boardObj || !cableMod || !caseMod) return;
  const old = caseObj.getObjectByName("cables");
  const before = new Set(old ? old.children.map((c) => c.userData.cable as string) : []);
  if (old) caseObj.remove(old);
  if (!has("board") || !has("psu")) return;
  caseObj.updateMatrixWorld(true);
  // Use each plug's resting place (userData.home), not where its landing animation has it now.
  const local = (o: import("three").Object3D | undefined) => (o ? caseObj!.worldToLocal(boardObj!.localToWorld(((o.userData.home as import("three").Vector3 | undefined) ?? o.position).clone())) : undefined);
  const plugOf = (part: Install["part"]) => local(boardObj!.children.find((c) => c.userData.installed === part));
  const card = boardObj.children.find((c) => c.userData.installed === "gpu");
  const sock = card?.getObjectByName("gpupower");
  const plugs = { atx: plugOf("atxplug"), eps: plugOf("epsplug"), fp: plugOf("fpplug"), gpu: card && sock ? local(card)!.add(sock.position) : undefined };
  const fans = installedParts.filter((x) => x.part === "casefan").map((x) => x.at);
  const g = caseMod.sceneGroup();
  g.name = "cables";
  for (const spec of cableMod.planCables(caseObj.userData.geo, plugs, fans)) {
    const m = cableMod.cableMesh(spec);
    g.add(m);
    if (animate && anim && !before.has(spec.id)) anim.run((k) => cableMod!.grow(m, k), 0.9);
  }
  caseObj.add(g);
}

function refreshHighlight() {
  if (!inst || !boardObj) return;
  if (hl) boardObj.remove(hl);
  if (chl) caseObj?.remove(chl);
  const pending = guide && (guide.mode === "free" || (guide.step && !guide.step.confirm)) ? guide.pending : [];
  hl = pending.length ? inst.buildHighlight(boardObj.userData.layout, pending) : null;
  if (hl) boardObj.add(hl);
  chl = caseObj && caseMod && pending.length ? caseMod.caseHighlight(caseObj, pending) : null;
  if (chl) caseObj!.add(chl);
  focusStep();
}

/** When a new step starts, glide the camera towards the places to click. */
let focused = "";
function focusStep() {
  if (!guide?.step || guide.step.confirm) return;
  const key = `${guide.mode}|${guide.index}`;
  if (key === focused || (!hl && !chl)) return;
  focused = key;
  glide([hl, chl, ...(guide.step.id === "board" ? [boardObj] : [])], chl || has("board") ? 0.93 : 0.8);
}

/** Glide the camera to frame some objects, keeping its heading; minY sets how steeply it looks down. */
function glide(objs: (import("three").Object3D | null | undefined)[], minY: number, heading?: import("three").Vector3) {
  if (!stage || !anim || !caseMod) return;
  const box = caseMod.worldBox(objs);
  if (!box) return;
  const c = box.center;
  // On a portrait canvas the horizontal angle limits how much of the assembly fits.
  const camera = stage.camera;
  const halfAngle = Math.atan(Math.tan(camera.getEffectiveFOV() * Math.PI / 360) * Math.min(1, camera.aspect));
  const dist = Math.max(40, box.radius * 1.05 / Math.sin(halfAngle));
  stage.controls.maxDistance = Math.max(160, dist * 1.1);
  const dir = (heading ?? stage.camera.position.clone().sub(stage.controls.target)).clone().normalize();
  if (dir.y < minY) {
    const h = Math.hypot(dir.x, dir.z) || 1;
    const k = Math.sqrt(1 - minY * minY) / h;
    dir.set(dir.x * k, minY, dir.z * k);
  }
  anim.tween(stage.camera, { p: c.clone().addScaledVector(dir, dist) }, 0.9);
  focusProxy ??= caseMod.sceneGroup();
  focusProxy.position.copy(stage.controls.target);
  focusing = true;
  anim.tween(focusProxy, { p: c }, 0.9, 0, () => (focusing = false));
}
let focusProxy: import("three").Object3D | null = null;
let focusing = false;

/** Board feature → the part shown up close in 3D. */
const EXPLORE_OF = (part: string): string | null => {
  if (part === "socket") return "cpu";
  if (part.startsWith("dimm")) return "ram";
  if (part === "m2") return "ssd";
  if (part.startsWith("pcie16")) return "gpu";
  if (part === "atx24" || part === "eps") return "psu";
  if (part === "cpufan") return "air";
  if (part === "sata" || part === "bay35") return "hdd";
  if (part === "psubay") return "psu";
  if (part === "fpanel") return "fpanel";
  if (part.startsWith("fan-")) return "casefan";
  if (part === "motherboard" || part === "chipset" || part.startsWith("vrm") || part.startsWith("pcie1")) return "board";
  return null;
};
let pickedExplore: string | null = null;
function onPick(part: string) {
  if (watching) return; // the build plays by itself: clicks would race it
  if (guide && (guide.mode === "free" || (guide.step && !guide.step.confirm))) return onResult(guide.click(part));
  gmsg = { kind: "info", text: pick(partName(part)) };
  pickedExplore = EXPLORE_OF(part);
  renderGuide();
}

// ---------------------------------------------------------------- watch: the guided build plays by itself
/** A lesson's "watch" run: the build guide goes to step `from` at once, then plays until step `to` is done. */
let watching: { end: number; paused: boolean; timer: number; title: string } | null = null;
function watchBuild(from: string, to: string, title: string, mode: GuideMode = "build") {
  if (!stage) return;
  startGuide("build", true);
  let g = guide!;
  const jump = (upto: number) => {
    while (g.step && g.index < upto) {
      const r = g.step.confirm ? g.confirm() : g.click(g.pending[0]!);
      if (r.kind !== "ok") continue;
      for (const i of r.install) {
        if (!i.remove) installedParts.push(i);
        else installedParts = installedParts.filter((x) => !(x.part === i.part && x.at === i.at));
      }
    }
  };
  // Take-apart: build the whole PC at once first.
  if (mode === "remove") (jump(g.list.length), (guide = g = new Guide(guideCtx(), "remove")));
  const ids = g.list.map((s) => s.id);
  // A lesson step this PC does not have (e.g. the graphics card step without a card): use the nearest one before it.
  const start = Math.max(0, ids.indexOf(from));
  let end = ids.indexOf(to);
  if (end < 0) end = start;
  jump(start);
  shown = "";
  focused = "";
  update();
  watching = { end, paused: false, timer: 0, title };
  gmsg = null;
  renderWatch();
  renderGuide();
  watchNext(2.6);
}

function watchNext(sec: number) {
  if (!watching) return;
  clearTimeout(watching.timer);
  watching.timer = window.setTimeout(watchTick, sec * 1000);
}

function watchTick() {
  if (!watching || watching.paused) return;
  const g = guide;
  if (!g?.step || g.index > watching.end) return finishWatch();
  const before = g.index;
  const id = g.step.id;
  onResult(g.step.confirm ? g.confirm() : g.click(g.pending[0]!));
  renderWatch();
  if (g.finished || g.index > watching.end) return watchNext(id === "poweron" ? 5 : 2.4);
  // A new step: time to read it while the camera moves; the same step: the next click soon.
  const s = g.step!;
  watchNext(g.index !== before ? 2.2 + Math.min(4, s.how.reduce((n, h) => n + pick(h).length, 0) / 40) : 1.5);
}

function finishWatch() {
  if (!watching) return;
  clearTimeout(watching.timer);
  watching = { ...watching, paused: true, end: -1 };
  renderWatch();
}

function stopWatch() {
  if (watching) clearTimeout(watching.timer);
  watching = null;
  app.querySelector(".wcap")?.remove();
}

/** Caption over the scene while a build plays: the step and its instructions, with pause and stop. */
function renderWatch() {
  const host = app.querySelector<HTMLElement>("#scene");
  if (!host || !watching) return;
  let el = host.querySelector<HTMLDivElement>(".wcap");
  if (!el) {
    el = document.createElement("div");
    el.className = "wcap";
    el.setAttribute("aria-live", "polite");
    el.addEventListener("click", (e) => {
      const a = (e.target as HTMLElement).closest<HTMLElement>("[data-w]")?.dataset.w;
      if (!a || !watching) return;
      if (a === "stop") return stopWatch();
      if (a === "pause") {
        watching.paused = !watching.paused;
        if (!watching.paused) watchNext(0.6);
        else clearTimeout(watching.timer);
      }
      renderWatch();
    });
    host.append(el);
  }
  const done = watching.end < 0;
  const s = guide?.step;
  const body = done || !s
    ? `<p>${pick({ tr: "İzleme bitti. Aynı adımları şimdi kendin tıklayarak yapabilirsin: sol paneldeki rehber devam ediyor.", en: "The watch is over. You can now do the same steps by clicking: the guide in the left panel goes on." })}</p>`
    : `<p><b>${esc(pick(s.title))}</b> <span class="tag">${guide!.index + 1} / ${guide!.list.length}</span></p><ol>${s.how.map((h) => `<li>${esc(pick(h))}</li>`).join("")}</ol>`;
  el.innerHTML = `<p class="wtitle">▶ ${esc(watching.title)}</p>${body}${gmsg && !done ? `<p class="gmsg g-${gmsg.kind}">${esc(gmsg.text)}</p>` : ""}
    <div class="row">${done ? "" : `<button type="button" data-w="pause">${watching.paused ? pick({ tr: "Devam", en: "Play" }) : pick({ tr: "Duraklat", en: "Pause" })}</button>`}<button type="button" data-w="stop">${done ? pick({ tr: "Kapat", en: "Close" }) : pick({ tr: "İzlemeyi bitir", en: "End the watch" })}</button></div>`;
}

// ---------------------------------------------------------------- parts up close (3D, loaded on demand)
let explore: import("./explore/view").ExploreView | null = null;
async function openExplore(part?: string) {
  if (explore && !explore.closed) explore.close();
  const { ExploreView } = await import("./explore/view");
  explore = new ExploreView(app.querySelector<HTMLElement>("#scene")!, part);
  return explore;
}

// ---------------------------------------------------------------- BIOS
// BIOS settings stay between visits, like the board's CMOS memory.
const biosStore = typeof localStorage === "undefined" ? undefined : localStorage;
const biosSettings: BiosSettings = loadSettings(biosStore);
// Flashback state belongs to the board: a new chipset means a board that was not updated.
const biosFlash = { updated: false, chipset: "" };
let bios: BiosView | null = null;
function openBios() {
  bios?.close();
  const host = app.querySelector<HTMLElement>("#scene")!;
  bios = new BiosView(host, build, biosSettings, biosFlash, () => {
    if (bios?.closed) bios = null;
    saveSettings(biosStore, biosSettings);
    drawBench(); // BIOS changes (XMP/EXPO, power mode) show in an open benchmark
    panels(); // and in the findings (TPM, Secure Boot, CSM for Windows 11)
    markFindings();
  });
}

let lab: LabView | null = null;
function openLab() {
  if (lab && !lab.closed) lab.close();
  lab = new LabView(app.querySelector<HTMLElement>("#scene")!, new URLSearchParams(location.search).get("fault") ?? undefined, showFault);
}
let course: CourseView | null = null;
let eras: ErasView | null = null;
function openCourse() {
  if (course && !course.closed) course.close();
  course = new CourseView(app.querySelector<HTMLElement>("#scene")!, (a) => {
    if (a.startsWith("show:")) void openExplore(a.slice(5));
    else if (a === "eras") app.querySelector<HTMLElement>("#eras-open")?.click();
    else if (/^(tour|build|unbuild|fault):/.test(a)) {
      const ls = LESSONS.find((x) => x.id === a.split(":")[1]);
      if (!ls) return;
      const title = pick(ls.title);
      if (a.startsWith("tour:") && ls.tour) void openExplore(ls.tour[0]!.m).then((x) => x.play(ls.tour!, title));
      else if (a.startsWith("build:") && ls.build) watchBuild(ls.build[0], ls.build[1], title);
      else if (a.startsWith("unbuild:") && ls.unbuild) watchBuild(ls.unbuild[0], ls.unbuild[1], title, "remove");
      else if (ls.fault) showFault(ls.fault);
    }
    else if (a === "bios") openBios();
    else if (a === "bench") openBench();
    else if (a === "lab") openLab();
    else if (a === "guide") {
      if (!guide) startGuide("build");
      app.querySelector("#guide")?.scrollIntoView({ block: "nearest" });
    }
  });
}

// ---------------------------------------------------------------- benchmark
let benchEl: HTMLDivElement | null = null;
let benchSaved: Run | null = null;
function benchRun(): Run {
  const b = build();
  const label = [b.cpu?.name, b.gpu?.name, `${state.mem}-${effects(b, biosSettings).memMts}`].filter(Boolean).join(" · ");
  return { label, bench: bench(b, effects(b, biosSettings).memMts, biosSettings.power), power: biosSettings.power, kitMts: state.mts,
    sys: { load: systemLoad(b, biosSettings), drive: driveOf(b), balance: balance(b) } };
}
function drawBench() {
  if (!benchEl) return;
  const cur = benchRun();
  benchEl.innerHTML = `<button class="bios-x" data-b="close" type="button" aria-label="${t("bios.close")}">×</button>${renderBench(cur, benchSaved)}
    <div class="row"><button data-b="save" type="button" class="primary">${t("bench.save")}</button>${benchSaved ? `<button data-b="clear" type="button">${t("bench.clear")}</button>` : ""}</div>
    <p class="note">${t("bench.live")}</p>`;
}
function openBench() {
  benchEl?.remove();
  benchEl = document.createElement("div");
  benchEl.className = "bench";
  benchEl.setAttribute("role", "dialog");
  benchEl.setAttribute("aria-label", "Benchmark");
  benchEl.tabIndex = 0;
  benchEl.addEventListener("click", (e) => {
    const a = (e.target as HTMLElement).closest<HTMLElement>("[data-b]")?.dataset.b;
    if (a === "close") (benchEl!.remove(), (benchEl = null));
    else if (a === "save") ((benchSaved = { ...benchRun(), label: "A: " + benchRun().label }), drawBench());
    else if (a === "clear") ((benchSaved = null), drawBench());
  });
  benchEl.addEventListener("keydown", (e) => {
    if (e.key === "Escape") (benchEl!.remove(), (benchEl = null));
  });
  app.querySelector<HTMLElement>("#scene")!.append(benchEl);
  drawBench();
  benchEl.focus();
}

type StageMod = typeof import("./scene/stage");
let stage: ReturnType<StageMod["createStage"]> | null = null;
let buildBoard: typeof import("./scene/parts/motherboard").buildMotherboard | null = null;

async function mountScene() {
  panels();
  const host = app.querySelector<HTMLElement>("#scene")!;
  const [{ createStage, webglAvailable }, mb, im, cm, am, cb, dk] = await Promise.all([
    import("./scene/stage"), import("./scene/parts/motherboard"), import("./scene/parts/installed"), import("./scene/parts/case"), import("./scene/anim"), import("./scene/parts/cables"), import("./scene/parts/desk"),
  ]);
  deskMod = dk;
  boardMod = mb;
  inst = im;
  anim = am;
  cableMod = cb;
  caseMod = cm;
  if (!webglAvailable()) {
    host.querySelector(".msg")!.textContent = t("scene.nowebgl");
    return;
  }
  host.querySelector(".msg")?.remove();
  buildBoard = mb.buildMotherboard;
  stage = createStage(host);
  stage.onPick(onPick);
  // Test hook (only with ?test in the address): lets browser tests click a board feature by name.
  if (new URLSearchParams(location.search).has("test"))
    Object.assign(window, {
      __pick: onPick,
      __buildReport: () => ({issues:check(build()).filter(f=>f.level==="error").map(f=>f.rule),
        post:post(build(),biosFlash.updated).ok,eps:has("epsplug"),cpu:state.cpuId}),
      // End-to-end tests read the guide's current step to drive a full build and take-apart (e2e/run.cjs).
      __guide: () => (guide ? { step: guide.step?.id ?? null, confirm: !!guide.step?.confirm, pending: guide.pending, finished: guide.finished, mode: guide.mode } : null),
    });
  let lastT = 0;
  stage.onFrame((tt) => {
    am.step(tt);
    if (powered) for (const r of cm.caseRotors) r.rotation.y += Math.min(0.05, tt - lastT) * 18;
    lastT = tt;
    if (focusProxy && focusing) stage!.controls.target.copy(focusProxy.position);
    im.pulseHighlight(tt);
    cm.pulseCaseHighlight(tt);
    cm.pulseMarks(tt);
  });
  shown = ""; // a new stage is empty: draw the board again
  update();
}

let shown = "";
function update() {
  panels();
  if (biosFlash.chipset !== state.chipsetId) Object.assign(biosFlash, { updated: false, chipset: state.chipsetId });
  const key = `${state.form}|${state.mem}${guideKey()}`;
  if (stage && buildBoard && key !== shown) {
    if (guide && shown) {
      guide = new Guide(guideCtx(), guide.mode === "free" ? "free" : "build");
      installedParts = [];
      gmsg = { kind: "info", text: t("guide.reset") };
    }
    anim?.finishAll();
    powered = false;
    monitorObj = null;
    boardObj = buildBoard(state.form, state.mem);
    hl = chl = null;
    sceneRoot = caseMod!.sceneGroup();
    caseObj = (guide || faultShown) && caseMod ? caseMod.buildCase(state.caseKind, boardObj.userData.layout) : null;
    if (caseObj) (caseObj.position.x = CASE_X, sceneRoot.add(caseObj));
    placeBoard();
    stage.setSubject(sceneRoot);
    for (const i of installedParts) addInstalled(i);
    placeBoard();
    drawCables(false);
    refreshHighlight();
    shown = key;
    panels(); // the findings' "show in 3D" buttons need the new board
  }
  markFindings();
  renderGuide();
  drawBench();
}

// ?print=checklist (with the #pc=... of a build): the A4 checklist instead of the app.
if (new URLSearchParams(location.search).get("print") === "checklist") void printChecklist();
else {
  render();
  // Museum links: pc-topla.html?view=eras&era=1995 opens the eras screen at that era.
  const q = new URLSearchParams(location.search);
  if (q.get("view") === "explore") void openExplore(q.get("part") || undefined);
  if (q.get("view") === "eras") {
    app.querySelector<HTMLElement>("#eras-open")?.click();
    const era = q.get("era");
    if (era && /^\d{4}$/.test(era)) document.getElementById(`era-${era}`)?.scrollIntoView({ block: "start" });
  }
}

async function printChecklist() {
  const [{ checklistHtml }, { steps }] = await Promise.all([import("./print/checklist"), import("./assembly/guide")]);
  normalise();
  const b = build();
  const g = gpu();
  const m = MONITORS.find((x) => x.id === state.monitor) ?? MONITORS[0]!;
  const P = (tr: string, en: string) => pick({ tr, en });
  const rows: [string, string][] = [
    [t("pick.cpu"), cpu().name],
    [t("pick.chipset"), `${chipset().name} · ${state.form}`],
    ["RAM", `${state.mem}-${state.mts} · 2 × ${P("modül", "modules")}`],
    [P("Ekran kartı", "Graphics card"), g ? g.name : t("gpu.none")],
    [t("pick.case"), t(("case." + state.caseKind) as Key)],
    [t("pick.cooler"), t(("cooler." + state.coolerKind) as Key)],
    [t("pick.psu"), `${state.psuW} W · ${state.psuStd}`],
    [P("Monitör", "Monitor"), `${m.w}×${m.h} ${m.hz} Hz · ${state.cable}`],
    [P("İşletim sistemi", "Operating system"), ({ win11: "Windows 11", win10: "Windows 10", linux: "Linux" })[state.os]],
  ];
  const findings = check(b).map((f) => ({ level: t(("level." + f.level) as Key), text: pick(f.msg) }));
  const html = checklistHtml(getLang() === "en" ? "en" : "tr", { rows, findings }, steps(guideCtx()), new Date().toISOString().slice(0, 10));
  document.open();
  document.write(html);
  document.close();
}
