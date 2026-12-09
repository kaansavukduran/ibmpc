import "./museum.css";
import { DEVICES, KINDS, deviceUrl } from "./catalog.js";
import { READY } from "./devices/index.js";
import { EN } from "./catalog-en.js";
import { t, lang, applyStatic, langButton } from "./i18n.js";
import { PATHS, doneLessons } from "./paths.js";

applyStatic();
document.querySelector("#lang").append(langButton());
if (lang === "en") { document.title = t("Bilgisayar Müzesi"); document.querySelector(".dilnot").hidden = false; }
const story = (d) => (lang === "en" && EN[d.id]?.story) || d.story;
const specs = (d) => (lang === "en" && EN[d.id]?.specs) || d.specs;

const $ = (s) => document.querySelector(s);
const done = JSON.parse(localStorage.getItem("muze-bitti") || "{}");
let filter = "hepsi";

function ready(d) { return d.page || READY.includes(d.id); }

function render() {
  const list = DEVICES.filter((d) => filter === "hepsi" || d.kind === filter);
  const decades = new Map();
  for (const d of list) {
    const k = Math.floor(d.year / 10) * 10;
    if (!decades.has(k)) decades.set(k, []);
    decades.get(k).push(d);
  }
  $("#timeline").innerHTML = [...decades].map(([dec, items]) => `
    <section class="m-dec"><h2>${dec}${t("'ler")}</h2>
      ${items.map((d) => `
      <article class="m-card${ready(d) ? "" : " soon"}" style="--k:${KINDS[d.kind].color}">
        <div class="m-year">${d.year}</div>
        <div class="m-body">
          <div class="m-kind">${t(KINDS[d.kind].name)}${d.level === "emu" ? ` · <b>${t("gerçek emülasyon")}</b>` : d.level === "cpu" ? ` · <b>${t("gerçek işlemci emülasyonu")}</b>` : ""}${d.rom ? ` · <b>${t("gerçek emülasyon: ROM yükle")}</b>` : ""}${d.verified === false ? ` · <span class=warn>${t("doğrulanmadı")}</span>` : ""}${done[d.id] ? ` · <b>${t("✓ kursu bitti")}</b>` : ""}</div>
          <h3>${(lang === "en" && d.nameEn) || d.name}</h3>
          <p>${story(d)}</p>
          <ul>${specs(d).map((s) => `<li>${s}</li>`).join("")}</ul>
          ${ready(d) ? `<a class="m-go" href="${deviceUrl(d)}">${t("Aç ve kullan →")}</a>` : `<span class="m-soon">${t("Hazırlanıyor")}</span>`}
        </div>
      </article>`).join("")}
    </section>`).join("");
}

$("#filter").innerHTML = [["hepsi", t("Hepsi")], ...Object.entries(KINDS).map(([k, v]) => [k, t(v.name)])]
  .map(([k, n]) => `<button data-k="${k}" aria-pressed="${k === filter}">${n}</button>`).join("");
$("#filter").addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return;
  filter = b.dataset.k;
  document.querySelectorAll("#filter button").forEach((x) => x.setAttribute("aria-pressed", x === b));
  render();
});
render();

// Concept paths: one idea followed across devices; each stop opens the device straight at that lesson.
function renderPaths() {
  const byId = Object.fromEntries(DEVICES.map((d) => [d.id, d]));
  $("#paths").innerHTML = `<h2 id="paths-h">${t("Kavram yolları")}</h2><p class="m-pnote">${t("Bir fikri cihazdan cihaza izle. Her durak o cihazı doğrudan ilgili derste açar.")}</p>` +
    PATHS.map((p) => {
      const ok = p.stops.map(([d, l]) => doneLessons(d).includes(l));
      const n = ok.filter(Boolean).length;
      return `<details class="m-path"${n === p.stops.length ? " data-done" : ""}><summary><span>${lang === "en" ? p.titleEn : p.title}</span><span class="m-pcount">${n} / ${p.stops.length}</span></summary>
        <ol>${p.stops.map(([d, l, tr, en], i) => { const dev = byId[d];
          return `<li${ok[i] ? " class=ok" : ""}><a href="./device.html?d=${d}&ders=${l}"><b>${ok[i] ? "✓ " : ""}${(lang === "en" && dev?.nameEn) || dev?.name || d}</b> <span>${dev?.year || ""}</span></a><p>${lang === "en" ? en : tr}</p></li>`; }).join("")}</ol></details>`;
    }).join("");
}
renderPaths();
