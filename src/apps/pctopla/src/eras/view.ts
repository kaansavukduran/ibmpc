// Eras screen over the 3D scene: a timeline from 1981 to today. Every era links to machines of its years in the museum.
import { pick } from "../i18n";
import { mountWorkbench } from "./workbench";
import type { L } from "../data/schema";
import { ERAS, IBMPC_SITE, srcUrl } from "./eras";

const l = (tr: string, en: string): L => ({ tr, en });
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

const WHERE: Record<string, L> = {
  ibmpc: l("Müzede", "In the museum"),
  planned: l("Planlı", "Planned"),
  app: l("Bu uygulamada", "In this app"),
};

export class ErasView {
  private el: HTMLDivElement;
  closed = false;

  constructor(host: HTMLElement, private onExplore?: (id: string) => void) {
    this.el = document.createElement("div");
    this.el.className = "eras";
    this.el.tabIndex = 0;
    this.el.setAttribute("role", "dialog");
    this.el.setAttribute("aria-label", pick(l("Dönemler", "Eras")));
    this.el.addEventListener("click", (e) => {
      const a = (e.target as HTMLElement).closest<HTMLElement>("[data-e]")?.dataset.e;
      if (a === "close" || a === "app") this.close();
      else if (a?.startsWith("x:")) (this.close(), this.onExplore?.(a.slice(2)));
    });
    this.el.addEventListener("keydown", (e) => e.key === "Escape" && this.close());
    host.append(this.el);
    this.render();
    for(const e of ERAS){
      const host=document.createElement("section");
      host.className="era-bench";
      mountWorkbench(host,e.id);
      if(host.childElementCount)this.el.querySelector("#era-"+e.id)?.append(host);
    }
    this.el.focus();
  }

  close() {
    this.closed = true;
    this.el.remove();
  }

  private render() {
    const cards = ERAS.map((e) => {
      const facts = e.facts.length
        ? `<ul class="facts">${e.facts.map((f) => `<li>${esc(pick(f.text))} ${f.src ? `<a href="${esc(srcUrl(f.src))}" target="_blank" rel="noopener" class="src">[${esc(f.src.title)}]</a>` : ""}</li>`).join("")}</ul>`
        : "";
      const links = e.links
        .map((k) =>
          k.inApp
            ? `<button type="button" class="primary" data-e="app">${esc(pick(k.label))}</button>`
            : k.explore
            ? `<button type="button" data-e="x:${esc(k.explore)}">${esc(pick(k.label))}</button>`
            : `<a class="btn" href="${esc(IBMPC_SITE + k.ibmpc)}">${esc(pick(k.label))} →</a>`,
        )
        .join("");
      return `<article class="era era-${e.where}" id="era-${e.id}">
        <header><span class="yrs">${e.from}–${e.to}</span><h3>${esc(pick(e.title))}</h3><span class="where">${esc(pick(WHERE[e.where]!))}</span></header>
        <p>${esc(pick(e.summary))}</p>${facts}
        <p class="bh">${pick(l("Toplarken", "When building"))}:</p><ul class="build">${e.build.map((b) => `<li>${esc(pick(b))}</li>`).join("")}</ul>
        ${links ? `<div class="row">${links}</div>` : ""}
      </article>`;
    }).join("");
    this.el.innerHTML = `<button class="bios-x" data-e="close" type="button" aria-label="${pick(l("Kapat", "Close"))}">×</button>
      <div class="eras-in">
        <h2>${pick(l("Dönemler: 1981'den bugüne PC toplama", "Eras: building a PC from 1981 to today"))}</h2>
        <p class="note">${pick(l("1981–1994 dönemleri müzede öğretilir (IBM PC, IBM PC/AT, Atölye). Her dönemde 'Müzede' bağlantısı o yılların makinesini açar: önce kullan, sonra burada topla. ATX dönemi (1995–2005) burada 3B olarak görünür. Tarihli bilgiler Wikipedia sürüm bağlantısı taşır.", "The 1981–1994 eras are taught in the museum (IBM PC, IBM PC/AT, Workshop). In every era an 'In the museum' link opens a machine of those years: use it first, then build one here. The ATX era (1995–2005) is shown here in 3D. Dated facts carry a Wikipedia revision link."))}</p>
        <div class="timeline">${cards}</div>
      </div>`;
  }
}
