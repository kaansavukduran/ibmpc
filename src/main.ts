import "./style.css";
import { t, getLang, setLang, pick, type Key } from "./i18n";
import { FORM_FACTORS, FF_ORDER } from "./data/formfactors";
import { cpuMemMax, type Cpu, type FormFactor, type MemType } from "./data/schema";
import { CPUS, sockets, cpusForSocket } from "./data/catalog";
import { boardLayout } from "./scene/parts/board-layout";
import { check, dualChannelSlots, type BoardSpec, type Build } from "./engine/compat";

const SPEEDS: Record<MemType, number[]> = { DDR2: [800], DDR3: [1600], DDR4: [2666, 3200, 3600], DDR5: [4800, 5600, 6000, 6400] };

const byDate = (a: Cpu, b: Cpu) => b.released.localeCompare(a.released) || a.name.localeCompare(b.name);
const firstSocket = sockets().includes("AM5") ? "AM5" : sockets()[0]!;
const state = { form: "ATX" as FormFactor, socket: firstSocket, cpuId: cpusForSocket(firstSocket).sort(byDate)[0]!.id, mem: "DDR5" as MemType, mts: 6000 };

const app = document.querySelector<HTMLDivElement>("#app")!;
document.documentElement.lang = getLang();
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

const cpu = () => CPUS.find((c) => c.id === state.cpuId)!;
/** Memory types the chosen socket can use: union over its CPUs. */
const socketMems = (s: string) => [...new Set(cpusForSocket(s).flatMap((c) => c.mem))].sort().reverse() as MemType[];

function normalise() {
  const list = cpusForSocket(state.socket);
  if (!list.some((c) => c.id === state.cpuId)) state.cpuId = list.sort(byDate)[0]!.id;
  const mems = socketMems(state.socket);
  if (!mems.includes(state.mem)) state.mem = mems[0]!;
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
        <label>${t("pick.socket")}<select id="socket">${options(sockets().sort(), state.socket)}</select></label>
        <label>${t("pick.cpu")}<select id="cpu"></select></label>
        <label>${t("board.label")}<select id="ff">${options(FF_ORDER, state.form)}</select></label>
        <div class="row">
          <label>RAM<select id="mem"></select></label>
          <label>${t("pick.ramSpeed")}<select id="mts"></select></label>
        </div>
        <section aria-labelledby="h-compat"><h2 id="h-compat">${t("compat.title")}</h2><ul id="findings" class="findings"></ul></section>
        <section aria-labelledby="h-cpu"><h2 id="h-cpu" class="cpu-name"></h2><dl id="cpufacts"></dl><p class="note" id="cpusrc"></p></section>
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
  app.querySelector("#lang")!.addEventListener("click", () => {
    setLang(getLang() === "tr" ? "en" : "tr");
    stage?.dispose();
    stage = null;
    render();
  });
  on("socket", (v) => (state.socket = v));
  on("cpu", (v) => (state.cpuId = v));
  on("ff", (v) => (state.form = v as FormFactor));
  on("mem", (v) => (state.mem = v as MemType));
  on("mts", (v) => (state.mts = Number(v)));
  void mountScene();
}

function build(): Build {
  const c = cpu();
  const board: BoardSpec = { socket: state.socket, mem: state.mem, form: state.form, dimmSlots: state.form === "ITX" ? 2 : 4, pcieGen: c.pcieGen };
  return { cpu: c, board, ram: { type: state.mem, modules: 2, mts: state.mts, slots: dualChannelSlots(board.dimmSlots) }, gpu: null };
}

function panels() {
  normalise();
  const $ = (id: string) => app.querySelector<HTMLElement>("#" + id)!;
  $("cpu").innerHTML = options(cpusForSocket(state.socket).sort(byDate).map((c) => c.id), state.cpuId, (id) => CPUS.find((c) => c.id === id)!.name);
  $("mem").innerHTML = options(socketMems(state.socket), state.mem);
  $("mts").innerHTML = options(SPEEDS[state.mem], state.mts);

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

  const ff = FORM_FACTORS[state.form];
  const L = boardLayout(state.form, state.mem);
  $("facts").innerHTML = (
    [
      [t("board.size"), `${ff.widthMm} × ${ff.depthMm} mm`],
      ["RAM", `${L.dimmCount} × ${state.mem}`],
      ["PCIe x16 / x1", `${L.pcieX16} / ${L.pcieX1}`],
    ] as [string, string][]
  )
    .map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`)
    .join("");
}

type StageMod = typeof import("./scene/stage");
let stage: ReturnType<StageMod["createStage"]> | null = null;
let buildBoard: typeof import("./scene/parts/motherboard").buildMotherboard | null = null;

async function mountScene() {
  panels();
  const host = app.querySelector<HTMLElement>("#scene")!;
  const [{ createStage, webglAvailable }, mb] = await Promise.all([import("./scene/stage"), import("./scene/parts/motherboard")]);
  if (!webglAvailable()) {
    host.querySelector(".msg")!.textContent = t("scene.nowebgl");
    return;
  }
  host.querySelector(".msg")?.remove();
  buildBoard = mb.buildMotherboard;
  stage = createStage(host);
  shown = ""; // a new stage is empty: draw the board again
  update();
}

let shown = "";
function update() {
  panels();
  const key = `${state.form}|${state.mem}`;
  if (stage && buildBoard && key !== shown) {
    stage.setSubject(buildBoard(state.form, state.mem));
    shown = key;
  }
}

render();
