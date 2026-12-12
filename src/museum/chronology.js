import { DEVICES, deviceUrl } from "./catalog.js";
import { lang } from "../shared/lang.ts";

const en = lang === "en";
export const label = d => en && d.nameEn || d.name;
export const dateLabel = d => d.period?.[+en] ?? String(d.year);
const key = "muze-son-durak";
export function lastStop() {
  try { return DEVICES.find(d => d.id === localStorage.getItem(key)); } catch { return null; }
}

// Every desk, including the standalone 5150, follows the same chronological sequence.
export function mountSteps(id) {
  const i = DEVICES.findIndex(d => d.id === id);
  if (i < 0) return;
  try { localStorage.setItem(key,id); } catch { /* storage can be disabled */ }
  const brand = document.querySelector(".brand");
  brand.querySelector("a.home").href = "./index.html#st-" + id;
  const nav = document.createElement("nav");
  nav.className = "desk-steps";
  nav.setAttribute("aria-label",en ? "Timeline" : "Zaman çizgisi");
  const link = (d, text) => {
    const a = document.createElement("a");
    a.href = d ? deviceUrl(d) : "./index.html";
    a.textContent = text;
    if (d) a.title = dateLabel(d) + " · " + label(d);
    return a;
  };
  if (i) nav.append(link(DEVICES[i-1], en ? "← Previous" : "← Önceki"));
  const current = document.createElement("span");
  current.textContent = dateLabel(DEVICES[i]);
  nav.append(current);
  const next = DEVICES[i+1];
  nav.append(next ? link(next, (en ? "Next · " : "Sırada · ") + label(next) + " →")
    : link(null,en ? "Back to start" : "Başa dön"));
  brand.append(nav);
}
