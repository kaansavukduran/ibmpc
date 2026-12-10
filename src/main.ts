import "./style.css";
import { t, getLang, setLang, pick, type Key } from "./i18n";
import { FORM_FACTORS, FF_ORDER } from "./data/formfactors";
import { cpuMemMax, gpuBandwidthGBs, type Chipset, type Cpu, type FormFactor, type Gpu, type MemType } from "./data/schema";
import { CHIPSETS, CPUS, GPUS, sockets, cpusForSocket, chipsetsForSocket, cpuGen, gpuVendors } from "./data/catalog";
import { boardLayout } from "./scene/parts/board-layout";
import { check, dualChannelSlots, peakPowerW, type BoardSpec, type Build } from "./engine/compat";
import { Guide, partName, type ClickResult, type GuideMode, type Install } from "./assembly/guide";
import { BiosView } from "./bios/view";
import { renderBench, type Run } from "./bench/view";
import { LabView } from "./lab/view";
import { CourseView } from "./course/view";
import { ErasView } from "./eras/view";
import { bench } from "./engine/perf";
import { DEFAULTS as BIOS_DEFAULTS, effects, type BiosSettings } from "./bios/model";
import { CASES, COOLERS, PSU_WATTS, psuPreset, type CaseKind, type CoolerKind, type PsuStd } from "./data/classes";

const SPEEDS: Record<MemType, number[]> = { DDR2: [800], DDR3: [1600], DDR4: [2666, 3200, 3600], DDR5: [4800, 5600, 6000, 6400] };

const byDate = (a: Cpu | Gpu | Chipset, b: Cpu | Gpu | Chipset) => b.released.localeCompare(a.released) || a.name.localeCompare(b.name);
const firstSocket = sockets().includes("AM5") ? "AM5" : sockets()[0]!;
const state = { form: "ATX" as FormFactor, socket: firstSocket, cpuId: cpusForSocket(firstSocket).sort(byDate)[0]!.id, mem: "DDR5" as MemType, mts: 6000, chipsetId: "",
  gpuVendor: "none" as Gpu["vendor"] | "none", gpuId: "", gpuLen: null as number | null, caseMaxGpu: CASES.mid.maxGpuMm,
  caseKind: "mid" as CaseKind, coolerKind: "tower" as CoolerKind, psuW: 750, psuStd: "ATX 3.x" as PsuStd, pcie8: psuPreset(750, "ATX 3.x").pcie8 };

const app = document.querySelector<HTMLDivElement>("#app")!;
document.documentElement.lang = getLang();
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
  if (state.gpuVendor !== "none" && !gpusOf(state.gpuVendor).some((g) => g.id === state.gpuId)) state.gpuId = gpusOf(state.gpuVendor)[0]!.id;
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
      <button id="lang" type="button">${t("lang.switch")}</button>
    </header>
    <main>
      <div id="scene" role="img" aria-label="${t("scene.label")}"><div class="msg">${t("scene.loading")}</div></div>
      <aside>
        <section class="guide"><h2>${t("explore.title")}</h2><button id="explore-open" type="button" class="primary">${t("explore.open")}</button><p class="note">${t("explore.note")}</p></section>
        <section class="guide"><h2>${t("nav.course")}</h2><button id="course-open" type="button" class="primary">${t("course.open")}</button><p class="note">${t("course.note")}</p></section>
        <section class="guide"><h2>${t("eras.title")}</h2><button id="eras-open" type="button" class="primary">${t("eras.open")}</button><p class="note">${t("eras.note")}</p></section>
        <section id="guide" class="guide" aria-live="polite"></section>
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
    eras = new ErasView(app.querySelector<HTMLElement>("#scene")!);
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
  void mountScene();
}

function build(): Build {
  const c = cpu();
  const cs = chipset();
  const dimms = state.form === "ITX" || (cs.dimmsMax ?? 4) < 4 ? 2 : 4;
  const board: BoardSpec = { socket: state.socket, mem: state.mem, form: state.form, dimmSlots: dimms, pcieGen: cs.gpuSlotGen ?? c.pcieGen, chipset: cs };
  return { cpu: c, board, ram: { type: state.mem, modules: 2, mts: state.mts, slots: dualChannelSlots(board.dimmSlots) },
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
    ? findings.map((f) => `<li class="lvl-${f.level}"><b>${t(("level." + f.level) as Key)}</b> ${esc(pick(f.msg))}</li>`).join("")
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
    [t("cpu.igpu"), esc(c.igpu ?? t("cpu.none")) + mark("igpu")],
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
const guideKey = () => (guide ? `|g|${state.coolerKind}|${!!gpu()}|${state.caseKind}` : "");
// A part change during disassembly restarts the build guide (the parts on the board no longer match).

function startGuide(mode: GuideMode = "build") {
  guide = new Guide(guideCtx(), mode);
  gmsg = null;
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
  guide = null;
  installedParts = [];
  gmsg = null;
  shown = "";
  update();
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
  refreshHighlight();
  renderGuide();
}

function renderGuide() {
  const el = app.querySelector<HTMLElement>("#guide");
  if (!el) return;
  const msg = gmsg ? `<p class="gmsg g-${gmsg.kind}">${esc(gmsg.text)}</p>` : "";
  if (!guide) {
    const near = pickedExplore && gmsg ? `<button id="g-near" type="button">${t("explore.near")}</button>` : "";
    el.innerHTML = `<button id="g-start" type="button" class="primary">${t("guide.start")}</button><p class="note">${t("guide.hint")}</p>${msg}${near}`;
    el.querySelector("#g-start")!.addEventListener("click", () => startGuide("build"));
    el.querySelector("#g-near")?.addEventListener("click", () => void openExplore(pickedExplore!));
    return;
  }
  const s = guide.step;
  const n = guide.list.length;
  el.innerHTML = s
    ? `<h2>${t("guide.step")} ${guide.index + 1} / ${n}: ${esc(pick(s.title))}</h2>
       <ol>${s.how.map((h) => `<li>${esc(pick(h))}</li>`).join("")}</ol>
       ${msg}
       <details><summary>${t("guide.mistake")}</summary><p>${esc(pick(s.mistake))}</p></details>
       <div class="row">${s.confirm ? `<button id="g-confirm" type="button" class="primary">${s.confirmLabel ? esc(pick(s.confirmLabel)) : t(guide.mode === "build" ? "guide.confirm" : "guide.confirmOff")}</button>` : ""}<button id="g-restart" type="button">${t("guide.restart")}</button><button id="g-stop" type="button">${t("guide.stop")}</button></div>`
    : guide.mode === "build"
      ? `<h2>${t("guide.done")}</h2>${msg}<p>${t("guide.doneText")}</p><div class="row"><button id="g-remove" type="button" class="primary">${t("guide.removeStart")}</button><button id="g-restart" type="button">${t("guide.restart")}</button><button id="g-stop" type="button">${t("guide.stop")}</button></div>`
      : `<h2>${t("guide.removed")}</h2>${msg}<p>${t("guide.removedText")}</p><div class="row"><button id="g-restart" type="button" class="primary">${t("guide.restart")}</button><button id="g-stop" type="button">${t("guide.stop")}</button></div>`;
  el.querySelector("#g-remove")?.addEventListener("click", () => startGuide("remove"));
  el.querySelector("#g-confirm")?.addEventListener("click", () => onResult(guide!.confirm()));
  el.querySelector("#g-restart")!.addEventListener("click", () => startGuide("build"));
  el.querySelector("#g-stop")!.addEventListener("click", stopGuide);
}

type InstMod = typeof import("./scene/parts/installed");
type CaseMod = typeof import("./scene/parts/case");
type AnimMod = typeof import("./scene/anim");
type CableMod = typeof import("./scene/parts/cables");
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

function addInstalled(i: Install, animate = false) {
  if (!inst || !boardObj) return;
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
  const pending = guide && guide.step && !guide.step.confirm ? guide.pending : [];
  hl = pending.length ? inst.buildHighlight(boardObj.userData.layout, pending) : null;
  if (hl) boardObj.add(hl);
  chl = caseObj && caseMod && pending.length ? caseMod.caseHighlight(caseObj, pending) : null;
  if (chl) caseObj!.add(chl);
  focusStep();
}

/** When a new step starts, glide the camera towards the places to click. */
let focused = "";
function focusStep() {
  if (!stage || !anim || !caseMod || !guide?.step || guide.step.confirm) return;
  const key = `${guide.mode}|${guide.index}`;
  if (key === focused || (!hl && !chl)) return;
  focused = key;
  const box = caseMod.worldBox([hl, chl, ...(guide.step.id === "board" ? [boardObj] : [])]);
  if (!box) return;
  const c = box.center;
  const dist = Math.min(110, Math.max(40, box.radius * 2.6));
  const dir = stage.camera.position.clone().sub(stage.controls.target).normalize();
  // Look down over the case walls: keep the heading, raise the angle (steeper for places inside the case).
  const minY = chl || has("board") ? 0.93 : 0.8;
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
  if (guide && guide.step && !guide.step.confirm) return onResult(guide.click(part));
  gmsg = { kind: "info", text: pick(partName(part)) };
  pickedExplore = EXPLORE_OF(part);
  renderGuide();
}

// ---------------------------------------------------------------- parts up close (3D, loaded on demand)
let explore: { close(): void; closed: boolean } | null = null;
async function openExplore(part?: string) {
  if (explore && !explore.closed) explore.close();
  const { ExploreView } = await import("./explore/view");
  explore = new ExploreView(app.querySelector<HTMLElement>("#scene")!, part);
}

// ---------------------------------------------------------------- BIOS
const biosSettings: BiosSettings = { ...BIOS_DEFAULTS };
// Flashback state belongs to the board: a new chipset means a board that was not updated.
const biosFlash = { updated: false, chipset: "" };
let bios: BiosView | null = null;
function openBios() {
  bios?.close();
  const host = app.querySelector<HTMLElement>("#scene")!;
  bios = new BiosView(host, build, biosSettings, biosFlash, () => {
    if (bios?.closed) bios = null;
    drawBench(); // BIOS changes (XMP/EXPO, power mode) show in an open benchmark
  });
}

let lab: LabView | null = null;
function openLab() {
  if (lab && !lab.closed) lab.close();
  lab = new LabView(app.querySelector<HTMLElement>("#scene")!, new URLSearchParams(location.search).get("fault") ?? undefined);
}
let course: CourseView | null = null;
let eras: ErasView | null = null;
function openCourse() {
  if (course && !course.closed) course.close();
  course = new CourseView(app.querySelector<HTMLElement>("#scene")!, (a) => {
    if (a.startsWith("show:")) void openExplore(a.slice(5));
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
  return { label, bench: bench(b, effects(b, biosSettings).memMts, biosSettings.power), power: biosSettings.power, kitMts: state.mts };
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
  const [{ createStage, webglAvailable }, mb, im, cm, am, cb] = await Promise.all([
    import("./scene/stage"), import("./scene/parts/motherboard"), import("./scene/parts/installed"), import("./scene/parts/case"), import("./scene/anim"), import("./scene/parts/cables"),
  ]);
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
  if (new URLSearchParams(location.search).has("test")) (window as unknown as { __pick: typeof onPick }).__pick = onPick;
  stage.onFrame((tt) => {
    am.step(tt);
    if (focusProxy && focusing) stage!.controls.target.copy(focusProxy.position);
    im.pulseHighlight(tt);
    cm.pulseCaseHighlight(tt);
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
      guide = new Guide(guideCtx(), "build");
      installedParts = [];
      gmsg = { kind: "info", text: t("guide.reset") };
    }
    anim?.finishAll();
    boardObj = buildBoard(state.form, state.mem);
    hl = chl = null;
    sceneRoot = caseMod!.sceneGroup();
    caseObj = guide && caseMod ? caseMod.buildCase(state.caseKind, boardObj.userData.layout) : null;
    if (caseObj) (caseObj.position.x = CASE_X, sceneRoot.add(caseObj));
    placeBoard();
    stage.setSubject(sceneRoot);
    for (const i of installedParts) addInstalled(i);
    placeBoard();
    drawCables(false);
    refreshHighlight();
    shown = key;
  }
  renderGuide();
  drawBench();
}

render();
