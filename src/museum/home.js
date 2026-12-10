import "./museum.css";
import { DEVICES, KINDS, deviceUrl } from "./catalog.js";
import { READY } from "./devices/index.js";
import { EN } from "./catalog-en.js";
import { t, lang, applyStatic } from "./i18n.js";
import { mountNav } from "../shared/nav.ts";
import { PATHS, doneLessons } from "./paths.js";
import { BADGES, earnedBadges, earnBadge, labBuilt, ibmQuiz } from "./badges.js";
import { onProgress } from "../shared/progress.ts";


mountNav("museum");
applyStatic();
if (lang === "en") { document.title = t("Bilgisayar Müzesi"); document.querySelector(".dilnot").hidden = false; }
// PC eras in PC Topla (src/apps/pctopla/src/eras/eras.ts): use the machine here, then build one of its era there.
const PC_ERA = { ibmpcat: "1984", win3: "1984", pentium: "1984", win95: "1995", winxp: "1995", athlon64: "1995",
  core: "2006", win10: "2006", win11: "2016", copilotpc: "2016", pantherlake: "2016" };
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
          <div class="m-kind">${t(KINDS[d.kind].name)}${d.level === "emu" ? ` · <b>${t("gerçek emülasyon")}</b>` : d.level === "cpu" ? ` · <b>${t("gerçek işlemci emülasyonu")}</b>` : ""}${d.rom ? ` · <b>${t("gerçek emülasyon: ROM yükle")}</b>` : ""}${d.mon ? ` · <b>${t("gerçek işlemci: makine kodu")}</b>` : ""}${d.verified === false ? ` · <span class=warn>${t("doğrulanmadı")}</span>` : ""}${done[d.id] ? ` · <b>${t("✓ kursu bitti")}</b>` : ""}</div>
          <h3>${(lang === "en" && d.nameEn) || d.name}</h3>
          <p>${story(d)}</p>
          <ul>${specs(d).map((s) => `<li>${s}</li>`).join("")}</ul>
          ${d.sources ? `<p class="m-src">${t("Kaynaklar")}: ${d.sources.map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${n}</a>`).join(" · ")}</p>` : ""}
          ${ready(d) ? `<a class="m-go" href="${deviceUrl(d)}">${t("Aç ve kullan →")}</a>` : `<span class="m-soon">${t("Hazırlanıyor")}</span>`}
          ${PC_ERA[d.id] ? `<a class="m-go m-app" href="./pc-topla.html?view=eras&amp;era=${PC_ERA[d.id]}">${t("Bu dönemin PC'sini topla →")}</a>` : ""}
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

// Mastery badges: closed-book exams on device lessons, plus the workshop PC build.
async function renderBadges() {
  const byId = Object.fromEntries(DEVICES.map((d) => [d.id, d]));
  const built = labBuilt();
  for (const b of BADGES) if (b.lab && built >= b.lab) earnBadge(b.id);
  const [quizOk, quizAll] = await ibmQuiz().catch(() => [0, 0]);
  if (quizAll && quizOk === quizAll) earnBadge("ibmpc");
  const got = earnedBadges();
  $("#rozetler").innerHTML = `<h2 id="rozet-h">${t("Ustalık rozetleri")} <span class="m-pcount">${BADGES.filter((b) => got[b.id]).length} / ${BADGES.length}</span></h2><p class="m-pnote">${t("Her rozet kapalı kitap bir sınav: yalnız hedef yazar, yardım yok.")}</p>
    <div class="m-badges">${BADGES.map((b) => { const dev = byId[b.d];
      // app badges (terminal, PC builder, gears) are earned inside the app; they say where in where / whereEn
      if (b.app) return `<div class="m-badge${got[b.id] ? " got" : ""}"><span class="m-medal" aria-hidden="true">${got[b.id] ? "🏅" : "○"}</span><div><b>${lang === "en" ? b.titleEn : b.title}</b>
        <small>${lang === "en" ? b.whereEn : b.where}${got[b.id] ? ` · ✓ ${t("kazanıldı")} ${got[b.id]}` : ""}</small><p>${lang === "en" ? b.goalEn : b.goal}</p>
        <a href="${b.href}">${t("Uygulamaya git →")}</a></div></div>`;
      const where = b.lab ? `${t("Atölye")} · ${Math.min(built, b.lab)} / ${b.lab} ${t("dönem")}` : b.quiz ? `IBM PC 5150 · ${quizOk} / ${quizAll} ${t("bölüm")}` : `${(lang === "en" && dev?.nameEn) || dev?.name}`;
      const href = b.lab ? "./lab.html" : b.quiz ? "./ibm-pc.html" : `./device.html?d=${b.d}&sinav=${b.id}`;
      return `<div class="m-badge${got[b.id] ? " got" : ""}"><span class="m-medal" aria-hidden="true">${got[b.id] ? "🏅" : "○"}</span><div><b>${lang === "en" ? b.titleEn : b.title}</b>
        <small>${where}${got[b.id] ? ` · ✓ ${t("kazanıldı")} ${got[b.id]}` : ""}</small><p>${lang === "en" ? b.goalEn : b.goal}</p>
        <a href="${href}">${b.lab ? t("Atölyeye git →") : b.quiz ? t("IBM PC kursuna git →") : t("Sınava gir →")}</a></div></div>`; }).join("")}</div>`;
}
renderBadges();
// a badge earned in another tab (an app page) shows up here without a reload
onProgress(() => renderBadges());

// Wings 1 and 3 load their data in a separate chunk, so the home page entry does not grow (PLAN-BIRLESIK B5.4).
renderWings();
async function renderWings() {
  const [{ ERAS: PRE_ERAS, STATIONS }, { ERAS: BUILD_ERAS }] = await Promise.all([
    import("./pre/data/stations.ts"), import("../apps/pctopla/src/eras/eras.ts")]);
  // Wing 1: before computers (GearsGears content, PLAN-BIRLESIK 1.2 E1). Until the stations open here, each era lists them.
  const L = (o) => o[lang === "en" ? "en" : "tr"];
  const GG_SITE = "https://kaansavukduran.github.io/gearsgears/";
  $("#oncesi").innerHTML = `<h2 id="oncesi-h">${t("Bilgisayardan önce")}</h2>
    <p class="m-pnote">${t("Kaldıraçtan Curta'ya 39 durak, 6 çağ. Dişli çarpar, kam program okur, elde zinciri taşar: bilgisayarın fikirleri makinelerde doğdu.")}</p>
    <ul class="m-eras">${PRE_ERAS.map((e) => { const st = STATIONS.filter((x) => x.era === e.id);
      return `<li class="m-era"><h3>${L(e.name)}</h3><span class="m-span">${L(e.span)} · ${st.length} ${t("durak")}</span>
        <p>${st.map((x) => L(x.name)).join(" · ")}</p></li>`; }).join("")}</ul>
    <p class="m-bridge">${t("Duraklar müzeye taşınıyor; o zamana kadar")} <a href="${GG_SITE}" target="_blank" rel="noopener">${t("GearsGears sitesinde")} ↗</a>. ${t("Sonrası")}: <a href="#cag">${t("Bilgisayar çağı")} ↓</a></p>`;

  // Wing 3: build it yourself (PC Topla eras, one source: src/apps/pctopla/src/eras/eras.ts).
  $("#topla").innerHTML = `<h2 id="topla-h">${t("PC'yi kendin topla")}</h2>
    <p class="m-pnote">${t("Müzede kullandığın PC'lerin içini kendin kur: parçayı seç, 3B'de tak, BIOS'u ayarla, çalıştır.")}</p>
    <ul class="m-eras">${BUILD_ERAS.map((e) => `<li class="m-era"><h3>${L(e.title)}</h3><span class="m-span">${e.from}–${e.to}</span>
        <p>${L(e.summary)}</p><p><a href="./pc-topla.html?view=eras&amp;era=${e.id}">${t("Bu dönemi aç →")}</a></p></li>`).join("")}</ul>
    <p class="m-bridge">${t("Öncesi")}: <a href="#cag">${t("Bilgisayar çağı")} ↑</a> · <a href="./lab.html">${t("Atölye: 1981 ve 1993 PC'sini topla")}</a></p>`;
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}
