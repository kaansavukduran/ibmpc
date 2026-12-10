// Placeholder page for an app that is being merged in (PLAN-BIRLESIK B0.6).
import { lang } from "./lang.ts";
import { mountNav, type NavId } from "./nav.ts";

type Copy = { title: string; text: string };
const COPY: Record<string, { tr: Copy; en: Copy }> = {
  terminal: {
    tr: { title: "Terminal Kadıköy", text: "Gerçek bir kabuğu (fish) adım adım öğreten uygulama buraya taşınıyor. Hazırlanıyor." },
    en: { title: "Terminal Kadıköy", text: "The app that teaches a real shell (fish) step by step is moving here. Coming soon." },
  },
};

export function mountStub(id: NavId): void {
  mountNav(id);
  const c = COPY[id]?.[lang === "en" ? "en" : "tr"];
  if (!c) return;
  document.title = c.title;
  const main = document.querySelector("main") ?? document.body.appendChild(document.createElement("main"));
  main.className = "stub";
  main.innerHTML = "";
  const h1 = document.createElement("h1");
  h1.textContent = c.title;
  const p = document.createElement("p");
  p.textContent = c.text;
  const a = document.createElement("a");
  a.href = "./index.html";
  a.className = "m-go";
  a.textContent = lang === "en" ? "Back to the museum" : "Müzeye dön";
  main.append(h1, p, a);
}
