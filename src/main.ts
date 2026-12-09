import "./style.css";
import { t, getLang, setLang } from "./i18n";
import { FORM_FACTORS, FF_ORDER } from "./data/formfactors";
import type { FormFactor, MemType } from "./data/schema";
import { boardLayout } from "./scene/parts/board-layout";

const MEMS: MemType[] = ["DDR5", "DDR4", "DDR3", "DDR2"];
const state = { form: "ATX" as FormFactor, mem: "DDR5" as MemType };

const app = document.querySelector<HTMLDivElement>("#app")!;
document.documentElement.lang = getLang();

function render() {
  app.innerHTML = `
    <header>
      <h1>${t("app.title")}</h1>
      <p>${t("app.tagline")}</p>
      <button id="lang" type="button">${t("lang.switch")}</button>
    </header>
    <main>
      <div id="scene" role="img" aria-label="${t("scene.label")}"><div class="msg">${t("scene.loading")}</div></div>
      <aside>
        <label>${t("board.label")}
          <select id="ff">${FF_ORDER.map((f) => `<option ${f === state.form ? "selected" : ""}>${f}</option>`).join("")}</select>
        </label>
        <label>RAM
          <select id="mem">${MEMS.map((m) => `<option ${m === state.mem ? "selected" : ""}>${m}</option>`).join("")}</select>
        </label>
        <dl id="facts"></dl>
        <p class="note">${t("status.dev")}</p>
        <p class="note">${t("note.brand")}</p>
      </aside>
    </main>`;
  app.querySelector("#lang")!.addEventListener("click", () => {
    setLang(getLang() === "tr" ? "en" : "tr");
    stage?.dispose();
    stage = null;
    render();
  });
  app.querySelector<HTMLSelectElement>("#ff")!.addEventListener("change", (e) => {
    state.form = (e.target as HTMLSelectElement).value as FormFactor;
    update();
  });
  app.querySelector<HTMLSelectElement>("#mem")!.addEventListener("change", (e) => {
    state.mem = (e.target as HTMLSelectElement).value as MemType;
    update();
  });
  void mountScene();
}

function facts() {
  const ff = FORM_FACTORS[state.form];
  const L = boardLayout(state.form, state.mem);
  const rows: [string, string][] = [
    [t("board.size"), `${ff.widthMm} × ${ff.depthMm} mm`],
    ["RAM", `${L.dimmCount} × ${state.mem}`],
    ["PCIe x16", String(L.pcieX16)],
    ["PCIe x1", String(L.pcieX1)],
  ];
  app.querySelector("#facts")!.innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("");
}

type StageMod = typeof import("./scene/stage");
let stage: ReturnType<StageMod["createStage"]> | null = null;
let build: typeof import("./scene/parts/motherboard").buildMotherboard | null = null;

async function mountScene() {
  facts();
  const host = app.querySelector<HTMLElement>("#scene")!;
  const [{ createStage, webglAvailable }, mb] = await Promise.all([import("./scene/stage"), import("./scene/parts/motherboard")]);
  if (!webglAvailable()) {
    host.querySelector(".msg")!.textContent = t("scene.nowebgl");
    return;
  }
  host.querySelector(".msg")?.remove();
  build = mb.buildMotherboard;
  stage = createStage(host);
  update();
}

function update() {
  facts();
  if (stage && build) stage.setSubject(build(state.form, state.mem));
}

render();
