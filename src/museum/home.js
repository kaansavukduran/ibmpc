import { museumRoute } from "./museum-route.js";
import { service } from "./service.js";
import "./museum.css";
import { referenceCards } from "./catalog-queue.js";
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
    const k = d.year <= -3500 ? (lang === "en" ? "Prehistory" : "Tarih öncesi") : d.year < 500 ? (lang === "en" ? "Antiquity" : "Antik Çağ") : Math.floor(d.year / 10) * 10;
    if (!decades.has(k)) decades.set(k, []);
    decades.get(k).push(d);
  }
  $("#timeline").innerHTML = [...decades].map(([dec, items]) => `
    <section class="m-dec"><h2>${dec}${typeof dec === "string" ? "" : t("'ler")}</h2>
      ${items.map((d) => `
      <article class="m-card${ready(d) ? "" : " soon"}" style="--k:${KINDS[d.kind].color}">
        <div class="m-year">${d.period?.[lang === "en" ? 1 : 0] ?? d.year}</div>
        <div class="m-body">
          <div class="m-kind">${t(KINDS[d.kind].name)}${d.level === "emu" ? ` · <b>${t("gerçek emülasyon")}</b>` : d.level === "cpu" ? ` · <b>${t("gerçek işlemci emülasyonu")}</b>` : ""}${(d.kind==="konsol" || service(d.id,false)) && !d.rom ? (lang==="en"?" · Simulation · No ROM support":" · Simülasyon · ROM desteği yok") : ""}${d.rom ? ` · <b>${t("gerçek emülasyon: ROM yükle")}</b>` : ""}${d.mon ? ` · <b>${t("gerçek işlemci: makine kodu")}</b>` : ""}${d.verified === false ? ` · <span class=warn>${t("doğrulanmadı")}</span>` : ""}${done[d.id] ? ` · <b>${t("✓ kursu bitti")}</b>` : ""}</div>
          <h3>${(lang === "en" && d.nameEn) || d.name}</h3>
          <p>${story(d)}</p>
          <ul>${specs(d).map((s) => `<li>${s}</li>`).join("")}</ul>
          ${service(d.id, lang==="en") ? `<p class="m-src">${service(d.id,lang==="en")}</p>` : ""}
          ${d.sources ? `<p class="m-src">${t("Kaynaklar")}: ${d.sources.map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${n}</a>`).join(" · ")}</p>` : ""}
          ${ready(d) ? `<a class="m-go" href="${deviceUrl(d)}">${t("Aç ve kullan →")}</a>` : `<span class="m-soon">${t("Hazırlanıyor")}</span>`}
          ${PC_ERA[d.id] ? `<a class="m-go m-app" href="./pc-topla.html?view=eras&amp;era=${PC_ERA[d.id]}">${t("Bu dönemin PC'sini topla →")}</a>` : ""}
        </div>
      </article>`).join("")}
    ${referenceCards(dec,filter,lang)}</section>`).join("");
}

$("#filter").innerHTML = [["hepsi", t("Hepsi")], ...Object.entries(KINDS).filter(([k]) => DEVICES.some((d) => d.kind === k)).map(([k, v]) => [k, t(v.name)])]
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
    museumRoute(lang==="en")+PATHS.map((p) => {
      const ok = p.stops.map(([d, l]) => doneLessons(d).includes(l));
      const n = ok.filter(Boolean).length;
      return `<details class="m-path"${n === p.stops.length ? " data-done" : ""}><summary><span>${lang === "en" ? p.titleEn : p.title}</span><span class="m-pcount">${n} / ${p.stops.length}</span></summary>
        <ol>${p.stops.map(([d, l, tr, en], i) => { const dev = byId[d];
          return `<li${ok[i] ? " class=ok" : ""}><a href="./device.html?d=${d}&ders=${l}"><b>${ok[i] ? "✓ " : ""}${(lang === "en" && dev?.nameEn) || dev?.name || d}</b> <span>${dev?.period?.[lang === "en" ? 1 : 0] ?? dev?.year ?? ""}</span></a><p>${lang === "en" ? en : tr}</p></li>`; }).join("")}</ol></details>`;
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
onProgress(() => {
  renderBadges();
  const route=$("#paths .m-route");
  if(!route)return;
  const next=document.createElement("template");
  next.innerHTML=museumRoute(lang==="en");
  const updated=next.content.firstElementChild;
  route.querySelector(".m-pcount").textContent=updated.querySelector(".m-pcount").textContent;
  route.toggleAttribute("data-done",updated.hasAttribute("data-done"));
  const rows=updated.querySelectorAll("li");
  route.querySelectorAll("li").forEach((row,i)=>{
    row.classList.toggle("ok",rows[i].classList.contains("ok"));
    row.querySelector("b").textContent=rows[i].querySelector("b").textContent;
  });
});

// Wings 1 and 3 load their data in a separate chunk, so the home page entry does not grow (PLAN-BIRLESIK B5.4).
renderWings();
async function renderWings() {
  const [{ renderPre }, { ERAS: BUILD_ERAS }] = await Promise.all([import("./pre-view.js"), import("../apps/pctopla/src/eras/eras.ts")]);
  const L = (o) => o[lang === "en" ? "en" : "tr"];
  // Wing 1: before computers, the 39 GearsGears stations as catalogue cards (PLAN-BIRLESIK E1).
  const pre = renderPre($("#oncesi"));

  // Wing 3: build it yourself (PC Topla eras, one source: src/apps/pctopla/src/eras/eras.ts).
  $("#topla").innerHTML = `<h2 id="topla-h">${t("PC'yi kendin topla")}</h2>
    <p class="m-pnote">${t("Müzede kullandığın PC'lerin içini kendin kur: parçayı seç, 3B'de tak, BIOS'u ayarla, çalıştır.")}</p>
    <ul class="m-eras">${BUILD_ERAS.map((e) => `<li class="m-era"><h3>${L(e.title)}</h3><span class="m-span">${e.from}–${e.to}</span>
        <p>${L(e.summary)}</p><p><a href="./pc-topla.html?view=eras&amp;era=${e.id}">${t("Bu dönemi aç →")}</a></p></li>`).join("")}</ul>
    <p class="m-bridge">${t("Öncesi")}: <a href="#cag">${t("Bilgisayar çağı")} ↑</a> · <a href="./lab.html">${t("Atölye: 1981 ve 1993 PC'sini topla")}</a></p>`;
  await pre;
  if (location.hash && !location.hash.startsWith("#st-")) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}
