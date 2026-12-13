// One lesson layout for the museum player and the standalone IBM 5150.
// Move the original controls so keyboard shortcuts and simulation state stay shared.
import { DEVICES, KINDS } from "./catalog.js";
import { dateLabel, label } from "./chronology.js";
import { lang, t } from "./i18n.js";
import "./desk.css";
import { applications } from "./live/applications.js";
import { phoneReading } from "./reading.js";

const en = lang === "en";
const $ = selector => document.querySelector(selector);
const icon = path => `<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;

export function mountDesk(id, { state, mechanical, openTour, closeTour } = {}) {
  const device = DEVICES.find(d => d.id===id);
  const bar = $(".bar"), brand = $(".brand"), tools = $(".tools"), more = $(".more");
  const nav = $(".desk-steps"), home = $(".brand .home"), status = $("#status");
  const lessons = $("#btn-lessons"), language = $("#btn-lang") || $(".brand .lang-btn");
  const badge = $(".lvl"), panel = $("#btn-panel"), guide = $("#guide");
  const stage = document.createElement("div");
  stage.className = "model-stage";
  const expand = document.createElement("button");
  expand.className = "expand-model";
  const zoom = on => {
    stage.classList.toggle("wide",on);
    expand.setAttribute("aria-pressed",String(on));
    expand.title = on ? (en?"Return to lesson":"Derse dön") : (en?"Enlarge model":"Modeli büyüt");
    expand.setAttribute("aria-label",expand.title);
    expand.innerHTML = icon(on ? "M9 4v5H4M20 9h-5V4M4 15h5v5M15 20v-5h5" : "M4 9V4h5M15 4h5v5M4 15v5h5M20 15v5h-5");
  };
  zoom(false);
  expand.onclick = () => zoom(!stage.classList.contains("wide"));
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape") { if(stage.classList.contains("wide")) zoom(false); more.open=false; }
  });
  stage.append($("#scene"), $("#screen2d") || $("#v86"), expand);
  const head = document.createElement("section");
  head.className = "device-intro";
  head.innerHTML = `<div class="period">${dateLabel(device)} ${icon("m9 6 6 6-6 6")} ${t(KINDS[device.kind].name)}</div>
    <h1>${label(device)}</h1><div class="course-position"><div><i></i></div><span></span></div>`;
  const tabs = document.createElement("nav");
  tabs.className = "desk-tabs";
  tabs.setAttribute("aria-label",en?"Device views":"Cihaz görünümleri");
  const tab = text => {
    const b = document.createElement("button"); b.textContent=text; tabs.append(b); return b;
  };
  const lesson = tab(en?"Lesson":"Ders");
  const parts = $("#btn-inside").hidden ? null : tab(en?"Parts":"Parçalar");
  const use = $("#btn-use");
  const extra = mechanical && panel ? panel : !use.hidden ? use : panel;
  if (extra===use) {
    const screen = tab(en?"Screen":"Ekran");
    screen.onclick=()=>{ dismiss(); closePanel(); closeParts(); use.click(); };
  } else if (extra) tabs.append(extra);
  const extraTab = tabs.lastElementChild;
  const assemble = document.createElement("a");
  assemble.href = "./parca.html?d=" + encodeURIComponent(id) + "&montaj=1";
  assemble.textContent = en ? "Assembly" : "Montaj";
  tabs.insertBefore(assemble, extra ? extraTab : null);
  if (badge) $(".menu").prepend(badge);
  home.innerHTML = `<b>PC</b> ${en?"Computer Museum":"Bilgisayar Müzesi"}`;
  brand.replaceChildren(home);
  lessons.innerHTML = icon("M3 6h18M3 12h18M3 18h18") + (en?"Lessons":"Dersler");
  const summary = more.querySelector("summary");
  summary.title = en?"Tools":"Araçlar";
  summary.setAttribute("aria-label",summary.title);
  summary.innerHTML = icon("M4 6h6m4 0h6M4 12h11m4 0h1M4 18h2m4 0h10M10 4v4m5 2v4m-9 2v4");
  tools.replaceChildren(language,lessons,more);
  const shell = document.createElement("main");
  shell.className = "study";
  document.body.prepend(shell);
  shell.append(bar,tabs,head,stage,status,guide,$("#tour"),$(".typebar"),nav);
  document.body.classList.add("studying");
  const closeParts = () => {
    if (document.body.classList.contains("tour") || $("#btn-inside").getAttribute("aria-pressed")==="true")
      (closeTour || (()=>$("#btn-inside").click()))();
  };
  function closePanel() {
    if (panel?.getAttribute("aria-pressed")==="true") panel.click();
  }
  function dismiss() {
    more.open=false;
    if (!$("#lessons").hidden) $("#lessons-close").click();
  }
  lesson.onclick=()=>{
    dismiss(); closePanel(); closeParts();
    if(use.getAttribute("aria-pressed")==="true") use.click();
    guide.hidden=false;
  };
  if (parts) parts.onclick=()=>{
    dismiss(); closePanel();
    if(document.body.classList.contains("tour")) closeParts();
    else if(openTour) openTour();
    else $("#btn-inside").click();
  };
  if (panel && panel===extra) panel.addEventListener("click",()=>{dismiss();closeParts();},true);
  lessons.addEventListener("click",()=>{ more.open=false; closePanel(); closeParts(); },true);
  more.addEventListener("toggle",()=>{ if(more.open) closePanel(); });
  document.addEventListener("click",e=>{if(!more.contains(e.target))more.open=false;});
  const updateMode = () => {
    const active = document.body.classList.contains("tour") && parts ? parts :
      (extra?.getAttribute("aria-pressed")==="true" ? extraTab : lesson);
    for(const b of tabs.children) b.setAttribute("aria-current",String(b===active));
  };
  const modeObserver = new MutationObserver(updateMode);
  modeObserver.observe(document.body,{attributes:true,attributeFilter:["class"]});
  if(extra) modeObserver.observe(extra,{attributes:true,attributeFilter:["aria-pressed"]});
  updateMode();
  const tour=$("#tour");
  const updateLesson = () => {
    const showingParts=!tour.hidden && document.body.classList.contains("tour");
    const active=showingParts?tour:guide;
    const tag=active.querySelector(".g-tag")?.textContent || "";
    const m=tag.match(/(\d+)\s*\/\s*(\d+)/);
    head.querySelector(".course-position span").textContent=showingParts&&m
      ? (en?"Part ":"Parça ")+m[0] : tag;
    head.querySelector(".course-position i").style.width=(m ? Number(m[1])*100/Number(m[2]) : 100)+"%";
    active.scrollTop=0;
  };
  const progress=new MutationObserver(updateLesson);
  progress.observe(guide,{childList:true});
  progress.observe(tour,{childList:true,attributes:true,attributeFilter:["hidden"]});
  updateLesson();
  phoneReading(guide,en);
  phoneReading(tour,en);
  if(id==="wedge"){
    const measurements=document.createElement("div");
    measurements.className="measurements";
    measurements.innerHTML=`<span>${en?"Travel":"Alınan yol"} <b></b></span><span>${en?"Rise":"Yükselme"} <b></b></span>`;
    status.after(measurements);
    status.classList.add("status-reading");
    const [travel,rise]=measurements.querySelectorAll("b");
    const refresh=()=>{
      travel.textContent=state.distance+" cm";
      rise.textContent=state.rise.toLocaleString(lang)+" cm";
    };
    new MutationObserver(refresh).observe(status,{childList:true});
    refresh();
  }
  return applications(id,en,mechanical,guide);
}
