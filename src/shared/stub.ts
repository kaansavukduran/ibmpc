// Placeholder page for an app that is being merged in (PLAN-BIRLESIK B0.6).
import { lang } from "./lang.ts";
import { mountNav, type NavId } from "./nav.ts";

type Copy = { title: string; text: string };
const COPY: Record<string, { tr: Copy; en: Copy }> = {
  terminal: {
    tr: { title: "Terminal Kadıköy", text: "Gerçek bir kabuğu (fish) adım adım öğreten uygulama buraya taşınıyor. Hazırlanıyor." },
    en: { title: "Terminal Kadıköy", text: "The app that teaches a real shell (fish) step by step is moving here. Coming soon." },
  },
  pctopla: {
    tr: { title: "PC Topla", text: "Parça seçip uyumluluk kurallarıyla bilgisayar topladığın uygulama buraya taşınıyor. Hazırlanıyor." },
    en: { title: "PC Builder", text: "The app where you pick parts and build a PC with real compatibility rules is moving here. Coming soon." },
  },
  gears: {
    tr: { title: "Dişliler", text: "Dişli, kaldıraç ve mekanizma bulmacaları buraya taşınıyor. Hazırlanıyor." },
    en: { title: "Gears", text: "Gear, lever and mechanism puzzles are moving here. Coming soon." },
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
