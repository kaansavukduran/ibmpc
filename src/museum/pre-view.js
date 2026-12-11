// Wing 1 of the home page: "Before computers", the 39 GearsGears stations as catalogue cards (PLAN-BIRLESIK E1).
// One source for the facts: src/museum/pre/data/stations.ts (station) and sources.json (sources and status, by station number).
// The long texts (story, how it works, in the computer) load only when a card is opened, in their own chunk.
// A station links to its museum device when available; the other stations can still be opened on GearsGears (K1).
import { t, lang } from "./i18n.js";
import { DEVICES, deviceUrl } from "./catalog.js";
import { READY } from "./devices/index.js";
import { Q_LOADERS } from "./q/index.js";
import { loadProgress } from "../shared/progress.ts";

export const PRE_COLOR = "#d9a55b"; // KINDS.mekanik; #111 on it measures 8.53:1
const GG_SITE = "https://kaansavukduran.github.io/gearsgears/";
// The labels say how far the date and the claim are checked, not how sure history is.
export const STATUS = {
  SOURCED: { tr: "kaynaklı", en: "sourced", tipTr: "Aramada kaynak bulundu; tam metin henüz okunmadı.", tipEn: "A source was found; its full text is not read yet." },
  DISPUTED: { tr: "tartışmalı", en: "disputed", tipTr: "Kaynaklar tarih ya da yer konusunda ayrışıyor.", tipEn: "The sources disagree on the date or the place." },
  ASSUMED: { tr: "doğrulanmadı", en: "unverified", tipTr: "Kaynak bulunamadı; bilgi varsayım.", tipEn: "No source found; the entry is an assumption." },
};
const TYPE = { encyclopedia: ["ansiklopedi", "encyclopedia"], secondary: ["ikincil kaynak", "secondary source"], museum: ["müze", "museum"],
  paper: ["makale", "paper"], primary: ["birincil kaynak", "primary source"] };

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const L = (o) => (o ? o[lang === "en" ? "en" : "tr"] : "");
const rich = (s) => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>");
const two = (n) => String(n).padStart(2, "0");
const T = (tr, en) => (lang === "en" ? en : tr);

export async function renderPre(el) {
  const [{ ERAS, STATIONS }, { default: SRC }] = await Promise.all([import("./pre/data/stations.ts"), import("./pre/data/sources.json")]);
  const done = loadProgress().done.gears ?? {};
  const playable = new Map(DEVICES.filter((d) => d.page || READY.includes(d.id)).map((d) => [d.id, d]));
  const count = (st) => STATIONS.filter((x) => x.status === st).length;
  const filters = [["all", T("Hepsi", "All"), STATIONS.length], ...Object.keys(STATUS).map((k) => [k, L(STATUS[k]), count(k)])];
  const card = (s) => {
    const src = SRC[String(s.n)]?.sources ?? [];
    const st = STATUS[s.status];
    const device = playable.get(s.id);
    const parts = Object.hasOwn(Q_LOADERS, s.id);
    return `<li class="p-st" data-status="${s.status}" id="st-${s.id}">
      <div class="p-n" aria-hidden="true">${two(s.n)}</div>
      <div class="p-body">
        <div class="m-kind" style="--k:${PRE_COLOR}">${T("Mekanik", "Mechanical")} · <span class="p-stat p-${s.status}" title="${esc(L({ tr: st.tipTr, en: st.tipEn }))}">${L(st)}</span>${done[s.id] ? ` · <b>${T("✓ bitti", "✓ done")}</b>` : ""}</div>
        <h4><span class="sr">${T("Durak", "Stop")} ${s.n}: </span>${esc(L(s.name))}</h4>
        <table class="p-tab"><tbody>
          <tr><th scope="row">${T("Tarih", "Date")}</th><td>${esc(L(s.date))}</td></tr>
          <tr><th scope="row">${T("Yer", "Place")}</th><td>${esc(L(s.place))}</td></tr>
          <tr><th scope="row">${T("Mekanizma", "Mechanism")}</th><td>${esc(L(s.mechanism))}</td></tr>
          <tr><th scope="row">${T("Bilgisayardaki karşılığı", "In a computer")}</th><td>${esc(L(s.code))}</td></tr>
          ${s.part ? `<tr><th scope="row">${T("Parça", "Part")}</th><td>${esc(L(s.part))}</td></tr>` : ""}
        </tbody></table>
        <details class="p-more" data-id="${s.id}"><summary>${T("Öyküsü, nasıl çalıştığı ve kaynakları", "Its story, how it works and its sources")}</summary>
          <div class="p-story"></div>
          <h5>${T("Kaynaklar", "Sources")}</h5>
          <ul class="p-src">${src.map((x) => `<li><a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)}</a> · ${esc(x.org)}${x.year ? ` · ${x.year}` : ""} <span class="p-type">${(TYPE[x.type] ?? [x.type, x.type])[lang === "en" ? 1 : 0]}</span></li>`).join("")}</ul>
        </details>
        <p class="p-go">${device
          ? `<a class="m-go" href="${deviceUrl(device)}">${t("Aç ve kullan →")}</a>${parts ? `<a class="m-go" href="./parca.html?d=${s.id}">${t("Parçalar ve yapım")}</a>` : ""}`
          : `<span class="m-soon">${t("Hazırlanıyor")}</span> <a href="${GG_SITE}#/station/${s.id}" target="_blank" rel="noopener">${T("GearsGears'ta aç", "Open on GearsGears")} ↗</a>`}</p>
      </div></li>`;
  };
  el.innerHTML = `<h2 id="oncesi-h">${t("Bilgisayardan önce")}</h2>
    <p class="m-pnote">${t("Kaldıraçtan Curta'ya 39 durak, 6 çağ. Dişli çarpar, kam program okur, elde zinciri taşar: bilgisayarın fikirleri makinelerde doğdu.")}</p>
    <p><a href="./lab.html#gears">${T("Atölyede dişli dizisi kur", "Build a gear train in the workshop")} →</a></p>
    <label class="p-era-filter" for="pre-era">${T("Çağ", "Era")}
      <select id="pre-era"><option value="">${T("Bütün çağlar", "All eras")}</option>
        ${ERAS.map((era) => `<option value="${era.id}">${esc(L(era.name))}</option>`).join("")}
      </select>
    </label>
    <div class="m-filter" id="pre-filter" role="toolbar" aria-label="${T("Kaynak durumuna göre süz", "Filter by source status")}">${filters.map(([k, n, c]) =>
      `<button type="button" data-s="${k}" aria-pressed="${k === "all"}">${n} <span class="p-c">${c}</span></button>`).join("")}</div>
    <p class="p-legend">${Object.values(STATUS).map((s) => `<b>${L(s)}</b>: ${L({ tr: s.tipTr, en: s.tipEn })}`).join(" ")}</p>
    <p id="pre-empty" hidden>${T("Bu çağda bu kaynak durumuyla eşleşen durak yok.", "No stops in this era match the source status.")}</p>
    ${ERAS.map((e, i) => { const st = STATIONS.filter((x) => x.era === e.id);
      return `<details class="p-era"${i === 0 ? " open" : ""} data-era="${e.id}"><summary><h3 class="p-eh"><span class="p-num">1.${e.id}</span> <span class="p-en">${esc(L(e.name))}</span>
        <span class="m-span">${esc(L(e.span))} · <span class="p-cnt">${st.length}</span> ${t("durak")}</span></h3></summary>
        <ol class="p-list">${st.map(card).join("")}</ol></details>`; }).join("")}
    <p class="m-bridge">${t("Sonrası")}: <a href="#cag">${t("Bilgisayar çağı")} ↓</a></p>`;

  // Filter by era and source status, keeping the counts in the era headings current.
  const eraSelect = el.querySelector("#pre-era");
  let status = "all";
  function applyFilters() {
    el.querySelectorAll("#pre-filter button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.s === status)));
    let total = 0;
    el.querySelectorAll(".p-era").forEach((era, i) => {
      let n = 0;
      const inEra = !eraSelect.value || era.dataset.era === eraSelect.value;
      era.querySelectorAll(".p-st").forEach((card) => {
        card.hidden = !inEra || (status !== "all" && card.dataset.status !== status);
        if (!card.hidden) n++;
      });
      era.querySelector(".p-cnt").textContent = n;
      era.hidden = n === 0;
      era.open = n > 0 && (status !== "all" || eraSelect.value || i === 0);
      total += n;
    });
    el.querySelector("#pre-empty").hidden = total > 0;
  }
  el.querySelector("#pre-filter").addEventListener("click", (ev) => {
    const b = ev.target.closest("button"); if (!b) return;
    status = b.dataset.s;
    applyFilters();
  });
  eraSelect.addEventListener("change", applyFilters);

  // long texts load when the first card opens
  el.addEventListener("toggle", async (ev) => {
    const d = ev.target;
    if (!d.classList?.contains("p-more") || !d.open || d.dataset.loaded) return;
    d.dataset.loaded = "1";
    const box = d.querySelector(".p-story");
    box.textContent = T("Yükleniyor…", "Loading…");
    const { CONTENT } = await import("./pre/content/index.ts");
    const c = CONTENT[d.dataset.id];
    box.innerHTML = c ? `<p>${rich(L(c.context))}</p>
      <h5>${T("Nasıl çalışır", "How it works")}</h5><ol>${c.how.map((h) => `<li>${rich(L(h))}</li>`).join("")}</ol>
      <h5>${T("Bilgisayarda", "In a computer")}</h5><p>${rich(L(c.code))}</p>` : "";
  }, true);

  function revealStation() {
    const h = location.hash.match(/^#st-(.+)$/);
    if (!h) return;
    const card = el.querySelector(`#st-${CSS.escape(h[1])}`);
    if (!card) return;
    if (card.hidden) {
      eraSelect.value = "";
      status = "all";
      applyFilters();
    }
    card.closest(".p-era").open = true;
    card.scrollIntoView();
  }
  revealStation();
  addEventListener("hashchange", revealStation);
}
