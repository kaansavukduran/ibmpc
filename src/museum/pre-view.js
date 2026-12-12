import { lang } from "./i18n.js";
import { STATIONS } from "./pre/data/stations.ts";
import SRC from "./pre/data/sources.json";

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
const T = (tr, en) => lang === "en" ? en : tr;
const byId = new Map(STATIONS.map(s => [s.id, s]));
export function mechanism(id) {
    const s = byId.get(id);
    if (!s) return "";
    const src = SRC[String(s.n)]?.sources ?? [];
    const st = STATUS[s.status];
    return `<section class="p-st" data-status="${s.status}">
        <span class="p-stat p-${s.status}" title="${esc(L({ tr: st.tipTr, en: st.tipEn }))}">${L(st)}</span>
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
      </section>`;
}

export function bindStories(el) {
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

}
