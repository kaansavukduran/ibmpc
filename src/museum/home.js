import "./museum.css";
import { DEVICES, KINDS, deviceUrl } from "./catalog.js";
import { READY } from "./devices/index.js";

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
    <section class="m-dec"><h2>${dec}'ler</h2>
      ${items.map((d) => `
      <article class="m-card${ready(d) ? "" : " soon"}" style="--k:${KINDS[d.kind].color}">
        <div class="m-year">${d.year}</div>
        <div class="m-body">
          <div class="m-kind">${KINDS[d.kind].name}${d.level === "emu" ? " · <b>gerçek emülasyon</b>" : ""}${d.verified === false ? " · <span class=warn>doğrulanmadı</span>" : ""}${done[d.id] ? " · <b>✓ kursu bitti</b>" : ""}</div>
          <h3>${d.name}</h3>
          <p>${d.story}</p>
          <ul>${d.specs.map((s) => `<li>${s}</li>`).join("")}</ul>
          ${ready(d) ? `<a class="m-go" href="${deviceUrl(d)}">Aç ve kullan →</a>` : `<span class="m-soon">Hazırlanıyor</span>`}
        </div>
      </article>`).join("")}
    </section>`).join("");
}

$("#filter").innerHTML = [["hepsi", "Hepsi"], ...Object.entries(KINDS).map(([k, v]) => [k, v.name])]
  .map(([k, n]) => `<button data-k="${k}" aria-pressed="${k === filter}">${n}</button>`).join("");
$("#filter").addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return;
  filter = b.dataset.k;
  document.querySelectorAll("#filter button").forEach((x) => x.setAttribute("aria-pressed", x === b));
  render();
});
render();
