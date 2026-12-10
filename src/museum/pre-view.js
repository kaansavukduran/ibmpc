// Wing 1 of the home page: "Before computers", the 39 GearsGears stations as catalogue cards (PLAN-BIRLESIK E1).
// One source for the facts: src/museum/pre/data/stations.ts (station) and sources.json (sources and status, by station number).
// The long texts (story, how it works, in the computer) load only when a card is opened, in their own chunk.
// No station plays in the museum yet: each card says "Coming soon" and links to the station on the GearsGears site (K1).
import { t, lang } from "./i18n.js";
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
  const count = (st) => STATIONS.filter((x) => x.status === st).length;
  const filters = [["all", T("Hepsi", "All"), STATIONS.length], ...Object.keys(STATUS).map((k) => [k, L(STATUS[k]), count(k)])];
  const card = (s) => {
    const src = SRC[String(s.n)]?.sources ?? [];
    const st = STATUS[s.status];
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
        <p class="p-go"><span class="m-soon">${t("Hazırlanıyor")}</span> <a href="${GG_SITE}#/station/${s.id}" target="_blank" rel="noopener">${T("GearsGears'ta aç", "Open on GearsGears")} ↗</a></p>
      </div></li>`;
  };
  el.innerHTML = `<h2 id="oncesi-h">${t("Bilgisayardan önce")}</h2>
    <p class="m-pnote">${t("Kaldıraçtan Curta'ya 39 durak, 6 çağ. Dişli çarpar, kam program okur, elde zinciri taşar: bilgisayarın fikirleri makinelerde doğdu.")}</p>
    <div class="m-filter" id="pre-filter" role="toolbar" aria-label="${T("Kaynak durumuna göre süz", "Filter by source status")}">${filters.map(([k, n, c]) =>
      `<button type="button" data-s="${k}" aria-pressed="${k === "all"}">${n} <span class="p-c">${c}</span></button>`).join("")}</div>
    <p class="p-legend">${Object.values(STATUS).map((s) => `<b>${L(s)}</b>: ${L({ tr: s.tipTr, en: s.tipEn })}`).join(" ")}</p>
    ${ERAS.map((e, i) => { const st = STATIONS.filter((x) => x.era === e.id);
      return `<details class="p-era"${i === 0 ? " open" : ""} data-era="${e.id}"><summary><h3 class="p-eh"><span class="p-num">1.${e.id}</span> <span class="p-en">${esc(L(e.name))}</span>
        <span class="m-span">${esc(L(e.span))} · <span class="p-cnt">${st.length}</span> ${t("durak")}</span></h3></summary>
        <ol class="p-list">${st.map(card).join("")}</ol></details>`; }).join("")}
    <p class="m-bridge">${t("Sonrası")}: <a href="#cag">${t("Bilgisayar çağı")} ↓</a></p>`;

  // filter by status: hide the other cards, open every era that still has some, show each era's count
  el.querySelector("#pre-filter").addEventListener("click", (ev) => {
    const b = ev.target.closest("button"); if (!b) return;
    const k = b.dataset.s;
    el.querySelectorAll("#pre-filter button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    el.querySelectorAll(".p-era").forEach((era, i) => {
      let n = 0;
      era.querySelectorAll(".p-st").forEach((c) => { const on = k === "all" || c.dataset.status === k; c.hidden = !on; n += on; });
      era.querySelector(".p-cnt").textContent = n;
      era.hidden = n === 0;
      era.open = k === "all" ? i === 0 : n > 0;
    });
  });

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

  const h = location.hash.match(/^#st-(.+)$/);
  if (h) { const c = el.querySelector(`#st-${CSS.escape(h[1])}`); if (c) { c.closest(".p-era").open = true; c.scrollIntoView(); } }
}
