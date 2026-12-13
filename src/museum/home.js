import { findUse } from "./find-use.js";
import { purpose } from "./purpose.js";
import { phoneTimeline } from "./timeline-phone.js";
import { walkthroughLinks } from "./walkthroughs.js";
import { mechanism, bindStories } from "./pre-view.js";
import { label, dateLabel, lastStop } from "./chronology.js";
import { loadProgress } from "../shared/progress.ts";
import { service } from "./service.js";
import "./museum.css";
import { queued, referenceCards } from "./catalog-queue.js";
import { DEVICES, KINDS, deviceUrl } from "./catalog.js";
import { EN } from "./catalog-en.js";
import { t, lang, applyStatic } from "./i18n.js";
import { mountNav } from "../shared/nav.ts";
import { PATHS } from "./paths.js";
mountNav("museum");
applyStatic();
if (lang === "en") { document.title = t("Bilgisayar Müzesi"); document.querySelector(".dilnot").hidden = false; }
// PC eras in PC Topla (src/apps/pctopla/src/eras/eras.ts): use the machine here, then build one of its era there.
const PC_ERA = { ibmpcat: "1984", win3: "1984", pentium: "1984", win95: "1995", winxp: "1995", athlon64: "1995",
  core: "2006", win10: "2006", win11: "2016", copilotpc: "2016", pantherlake: "2016" };
const story = (d) => (lang === "en" && EN[d.id]?.story) || d.story;
const specs = (d) => (lang === "en" && EN[d.id]?.specs) || d.specs;

const $ = (s) => document.querySelector(s);
const en = lang === "en";
const sequence=phoneTimeline(en);
findUse(en);
const L = (tr, english) => en ? english : tr;
const eras = [
  [-Infinity, "oncesi", "İlk aletler ve antik makineler", "Early tools and ancient machines"],
  [1000,"saat","Saatler ve hareket aktarımı","Clocks and mechanical motion"],
  [1600,"hesap","Mekanik hesap makineleri","Mechanical calculators"],
  [1800,"kart","Delikli kartlar ve otomasyon","Punched cards and automation"],
  [1890,"cag","Veri işleme ve ilk bilgisayarlar","Data processing and early computers"],
  [1970,"mikro","Mikroişlemciler ve ev bilgisayarları","Microprocessors and home computing"],
  [1980,"topla","Kişisel bilgisayarlar ve konsollar","Personal computers and consoles"],
  [1990,"doksan","Grafik arayüzler ve taşınabilir cihazlar","Graphical interfaces and portable devices"],
  [2000,"mobil","Mobil çağ ve çok çekirdekli işlemciler","Mobile devices and multicore CPUs"],
  [2010,"yeni","Tabletler ve hibrit sistemler","Tablets and hybrid systems"],
  [2020,"bugun","Günümüzün cihazları","Current devices"]
];
const stop = d => "st-"+d.id;
const number = new Map(DEVICES.map((d,i)=>[d.id,i+1]));
const topics = new Map();
for (const path of PATHS) for (const [id,lesson,tr,english] of path.stops) {
  if (!topics.has(id)) topics.set(id,new Map());
  topics.get(id).set(lesson,L(tr,english));
}
const links = {
  ibmpc: ["./lab.html?era=1981#builder","1981 PC'sini topla","Build a 1981 PC"],
  linux: ["./terminal.html?lesson=linux:m1.l1","Terminalde dosyalara bak","Explore files in Terminal"],
  "first-gears": ["./lab.html#gears","Dişli atölyesi","Gear workshop"],
};
const card = d => {
  const n = number.get(d.id);
  const lessons = topics.get(d.id);
  const extra = links[d.id];
  const info = service(d.id,en);
  const kind = d.rom ? t("gerçek emülasyon: ROM yükle") : d.level==="emu" ? t("gerçek emülasyon") :
    d.level==="cpu" ? t("gerçek işlemci emülasyonu") : d.mon ? t("gerçek işlemci: makine kodu") :
    (d.kind==="konsol" || info) ? L("Simülasyon · ROM desteği yok","Simulation · No ROM support") : "";
  return `<article id="${stop(d)}" class="m-card" data-year="${d.year}" style="--k:${KINDS[d.kind].color}">
    <div class="m-year" aria-hidden="true">${String(n).padStart(2,"0")}</div>
    <div class="m-body">
      <div class="m-kind"><strong>${dateLabel(d)}</strong> · ${t(KINDS[d.kind].name)}${d.verified===false?` · <span class="warn">${t("doğrulanmadı")}</span>`:""}</div>
      <h3>${label(d)}</h3>
      <p>${purpose(d.id,lang).split(/(?<=\.) /)[0]}</p>
      <div class="m-actions"><a class="m-go" href="${deviceUrl(d)}">${L("Dersi aç","Open guide")} →</a>
      <a href="./parca.html?d=${d.id}">${L("Parçalar","Parts")}</a>
      <a href="./parca.html?d=${d.id}&amp;montaj=1">${L("Montaj","Assembly")}</a></div>
      ${walkthroughLinks(d.id,en)}
      <details class="m-info"><summary>${L("Nasıl çalışır?","How it works")}</summary>
        <p>${story(d)}</p>
        ${kind?`<p>${kind}</p>`:""}
        <ul>${specs(d).map(s=>`<li>${s}</li>`).join("")}</ul>
        ${info?`<p class="m-src">${info}</p>`:""}
        ${lessons?[...lessons].map(([i,desc])=>`<p><a href="device.html?d=${d.id}&amp;ders=${i}">${desc}</a></p>`).join(""):""}
        ${extra?`<p><a href="${extra[0]}">${extra[en?2:1]} →</a></p>`:""}
        ${PC_ERA[d.id]?`<p><a href="./pc-topla.html?view=eras&amp;era=${PC_ERA[d.id]}">${t("Bu dönemin PC'sini topla →")}</a></p>`:""}
        ${mechanism(d.id)}
        ${d.sources?`<p class="m-src">${t("Kaynaklar")} · ${d.sources.map(([name,url])=>`<a href="${url}" target="_blank" rel="noopener">${name}</a>`).join(" · ")}</p>`:""}
      </details>
    </div></article>`;
};

$("#intro").textContent=L("Kaldıraçtan günümüze her buluşu sırayla aç. Nasıl çalıştığını gör, sonra bir sonraki cihaza geç.",
  "Start with the lever. See how each invention works, then move on to the next device.");
$("#era-label").textContent=L("Döneme git","Jump to era");
$("#kind-label").textContent=L("Cihaz türü","Device type");
$("#filter").innerHTML = [["hepsi",t("Hepsi")], ...Object.entries(KINDS).filter(([k])=>DEVICES.some(d=>d.kind===k)).map(([k,v])=>[k,t(v.name)])]
  .map(([k,n])=>`<option value="${k}">${n}</option>`).join("");
function start() {
  const last = lastStop();
  $(".m-start").innerHTML = `<a class="m-go" href="${deviceUrl(last||DEVICES[0])}">${last?L("Devam et","Continue"):L("Baştan başla","Start here")} · ${label(last||DEVICES[0])} →</a>`+
    (last && last!==DEVICES[0]?`<a href="${deviceUrl(DEVICES[0])}">${L("Baştan başla","Start over")}</a>`:"");
}
function render() {
  const filter=$("#filter").value;
  const list=DEVICES.filter(d=>filter==="hepsi"||d.kind===filter);
  const options=[`<option value="">${L("Dönem seç","Select an era")}</option>`];
  $("#timeline").innerHTML=eras.map(([from,id,tr,english],i)=>{
    const to=eras[i+1]?.[0]??Infinity;
    const devices=list.filter(d=>d.year>=from&&d.year<to);
    if(!devices.length)return "";
    const title=L(tr,english);
    const range=i===0?L("Tarih öncesi – MS 235","Prehistory – 235 CE"):from+"–"+(to===Infinity?DEVICES.at(-1).year:to-1);
    options.push(`<option value="${id}">${range} · ${title}</option>`);
    const years = new Set([...devices, ...queued.filter(d=>d.year>=from&&d.year<to)].map(d=>d.year));
    const entries = [...years].sort((a,b)=>a-b).map(year=>
      devices.filter(d=>d.year===year).map(card).join("") + referenceCards(year,filter,lang,true));
    return `<section class="m-dec" id="${id}"><h2 tabindex="-1">${range} · ${title}</h2>${entries.join("")}</section>`;
  }).join("");
  $("#jump").innerHTML=options.join("");
  sequence.refresh();
}
function reveal(){
  const hash=location.hash.slice(1);
  if(!hash)return;
  const target=hash==="rozetler"?"st-altair":hash==="paths"?"timeline":hash;
  if(!document.getElementById(target)&&$("#filter").value!=="hepsi"){
    $("#filter").value="hepsi";
    render();
  }
  if(hash==="rozetler") document.querySelector("#st-altair .m-practice").open=true;
  sequence.show(document.getElementById(target));
  if(!document.body.classList.contains("one-stop"))document.getElementById(target)?.scrollIntoView();
}
$("#filter").onchange=()=>{ history.replaceState(null,"",location.pathname+location.search); render(); };
$("#jump").onchange=e=>{
  if(!e.target.value)return;
  location.hash=e.target.value;
  sequence.show(document.getElementById(e.target.value));
  document.getElementById(e.target.value).querySelector("h2").focus();
  e.target.value="";
};
loadProgress();
bindStories($("#timeline"));
start();
render();
reveal();
window.addEventListener("hashchange",reveal);
window.addEventListener("pageshow",start);
