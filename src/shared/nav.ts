// Shared top menu for every app in the museum (PLAN-BIRLESIK B0.4).
// Plain DOM, no framework; keyboard and screen-reader friendly.
import { lang, setLang } from "./lang.ts";
import "./nav.css";
import { themeButton } from "./theme.ts";

export type NavId = "museum" | "lab" | "terminal" | "pctopla" | "gears";

// In the order of the timeline: before computers, the museum, the workshop, building a PC; the terminal is a layer of every era.
const ITEMS: { id: NavId; href: string; tr: string; en: string }[] = [
  { id: "gears", href: "./index.html#oncesi", tr: "Mekanik", en: "Mechanics" },
  { id: "museum", href: "./index.html", tr: "Müze", en: "Museum" },
  { id: "lab", href: "./lab.html", tr: "Atölye", en: "Workshop" },
  { id: "pctopla", href: "./pc-topla.html", tr: "PC Topla", en: "PC Builder" },
  { id: "terminal", href: "./terminal.html", tr: "Terminal", en: "Terminal" },
];

export function buildNav(current: NavId, opts: { langButton?: boolean; language?: "en" | "tr" } = {}): HTMLElement {
  const en = (opts.language ?? lang) === "en";
  const nav = document.createElement("nav");
  nav.className = "app-nav";
  nav.setAttribute("aria-label", en ? "Apps" : "Uygulamalar");
  const ul = document.createElement("ul");
  for (const it of ITEMS) {
    const li = document.createElement("li");
    const a = document.createElement("a");
    a.href = it.href;
    a.textContent = en ? it.en : it.tr;
    if (it.id === current) a.setAttribute("aria-current", "page");
    li.append(a);
    ul.append(li);
  }
  const brand = document.createElement("span");
  brand.className = "app-nav-title";
  const mark = document.createElement("b");
  mark.textContent = "PC";
  brand.append(mark, en ? "Computer Museum" : "Bilgisayar Müzesi");
  nav.append(brand, ul);
  nav.append(themeButton(en, "app-nav-lang app-nav-theme"));
  if (opts.langButton === false) return nav;
  const b = document.createElement("button");
  b.type = "button";
  b.className = "app-nav-lang";
  b.lang = en ? "tr" : "en";
  b.textContent = en ? "TR" : "EN";
  b.setAttribute("aria-label", en ? "TR · Türkçe" : "EN · English");
  b.addEventListener("click", () => setLang(en ? "tr" : "en"));
  nav.append(b);
  return nav;
}

/** Puts the menu at the very top of <body> (before the skip target). */
export function mountNav(current: NavId, opts: { langButton?: boolean; language?: "en" | "tr" } = {}): HTMLElement {
  document.documentElement.lang = lang;
  const nav = buildNav(current, opts);
  document.body.prepend(nav);
  return nav;
}
