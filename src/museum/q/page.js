// parca.html?d=<id>: the exploded-3d-q page of one museum object (model on top; part card, bill of materials and
// assembly order below).
import "../../shared/theme.css";
import "../../shared/fonts.css";
import "./q.css";
import "./phone.css";
import { lang } from "../i18n.js";
import { mountNav } from "../../shared/nav.ts";
import { DEVICES, deviceUrl } from "../catalog.js";
import { validTeeth } from "../pre/engine/bench.ts";
import { Q_LOADERS } from "./index.js";
import { skeleton, mountQ, UI } from "./engine.js";

mountNav("museum");
const id = new URLSearchParams(location.search).get("d") || "pascaline";
const meta = DEVICES.find((d) => d.id === id);
const back = document.querySelector("#q-back");
const h1 = document.querySelector("#title");
if (lang === "en") back.textContent = "‹ Museum";
if (meta) { back.href = deviceUrl(meta); back.textContent = lang === "en" ? `‹ ${meta.nameEn || meta.name}` : `‹ ${meta.name}`; }
const root = document.querySelector("#q-root");
// the wide layout fills the screen below the header: keep its height in step with the header's
const setTop = () => document.documentElement.style.setProperty("--qtop", `${Math.round(root.getBoundingClientRect().top + scrollY)}px`);
setTop(); addEventListener("resize", setTop);

if (!Object.hasOwn(Q_LOADERS,id)) {
  h1.textContent = lang === "en" ? "Parts and making" : "Parçalar ve yapım";
  root.innerHTML = `<p class="q-wait">${lang === "en" ? "This object's parts page is being prepared." : "Bu nesnenin parça sayfası hazırlanıyor."}</p>`;
} else {
  const params = new URLSearchParams(location.search);
  const teeth = (params.get("teeth") || "").split(",").map(Number);
  const bench = id === "first-gears" && validTeeth(teeth);
  const module = await Q_LOADERS[id]();
  const c = bench ? module.content(lang, false, teeth) : module.content(lang);
  if (bench) {
    back.href = "./lab.html#gears";
    back.textContent = lang === "en" ? "‹ Workshop" : "‹ Atölye";
  }
  if (meta && !bench && c.title===back.textContent.slice(2)) back.textContent = lang==="en" ? "‹ Lesson" : "‹ Derse dön";
  if (meta && !bench) c.workshop = {...c.workshop,lesson:deviceUrl(meta)};
  if (c.explore) {
    back.href = "./pc-topla.html?view=explore&part="+encodeURIComponent(c.explore);
    back.textContent = lang === "en" ? "‹ PC Builder" : "‹ PC Topla";
  }
  if(c.explore||bench)c.workshop={...c.workshop,lesson:back.href};
  h1.textContent = c.short||c.title;
  const narrow=matchMedia("(max-width:999px)");
  const heading=document.querySelector(".q-head");
  const nav=document.querySelector(".app-nav");
  const buttons=Array.from(nav.querySelectorAll("button"));
  const original={label:back.textContent,href:back.href};
  function compactHeader(){
    (narrow.matches?heading:nav).append(...buttons);
    const returnToTimeline=narrow.matches && meta && !bench && !c.explore;
    back.href=returnToTimeline?"./index.html#st-"+id:original.href;
    back.textContent=returnToTimeline?(lang==="en"?"‹ Museum":"‹ Müze"):original.label;
    setTop();
  }
  compactHeader();
  narrow.addEventListener("change",compactHeader);
  document.title = `${c.title} · ${lang === "en" ? "Computer Museum" : "Bilgisayar Müzesi"}`;
  setTop();
  skeleton(root, UI[lang] || UI.tr);
  // Keep shareable progress in this history entry. Back still returns to the lesson.
  function onAssembly(active,part,manual) {
    const url = new URL(location.href);
    if(active && manual) url.searchParams.set("kur","1");
    else url.searchParams.delete("kur");
    if (active) url.searchParams.set("montaj",part ? "1" : "all");
    else url.searchParams.delete("montaj");
    if (part) url.searchParams.set("part",part);
    else url.searchParams.delete("part");
    if (url.href !== location.href) history.replaceState(history.state,"",url);
  }
  function onSection(open) {
    const url = new URL(location.href);
    if(open) url.searchParams.set("kesit","1");
    else url.searchParams.delete("kesit");
    if(url.href!==location.href)history.replaceState(history.state,"",url);
  }
  const model = mountQ({ onSection, onAssembly, workshop: c.workshop, note: c.note, parts: c.parts, motions: c.motions || [], lang, title: c.short || c.title });
  const part = params.get("part");
  if (params.get("montaj") === "all") model.showTab("build",null);
  else if (params.get("montaj") === "1") model.showTab("build", Math.max(0, model.ORDER.indexOf(part)));
  else if (model.P.has(part)) model.select(part, true);
  if(params.get("kur")==="1" && model.S.step!==null)root.querySelector("#selfBuild").click();
  if (params.get("kesit")==="1" && ["1","all"].includes(params.get("montaj"))) {
    root.querySelector("#sectionToggle")?.click();
  }
}
