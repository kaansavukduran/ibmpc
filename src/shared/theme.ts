// Colour theme (Kaan, 2026-12-11): dark by default, light (the 1981 paper) as a setting.
// The choice lives in localStorage "muze-tema"; every page's <head> applies it before the first paint.
export type Theme = "dark" | "light";
const KEY = "muze-tema";

export function getTheme(): Theme {
  try { return localStorage.getItem(KEY) === "light" ? "light" : "dark"; } catch { return "dark"; }
}

export function applyTheme(t: Theme = getTheme()): void {
  if (t === "light") document.documentElement.dataset.theme = "light";
  else delete document.documentElement.dataset.theme;
}

export function setTheme(t: Theme): void {
  try { localStorage.setItem(KEY, t); } catch { /* private mode: the choice lasts for this page only */ }
  applyTheme(t);
  dispatchEvent(new CustomEvent("muze-theme", { detail: t }));
}

/** A CSS colour from the theme, e.g. cssVar("--scene-bg"), for the 3D scenes. */
export function cssVar(name: string, fallback = ""): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}

/** Calls fn now and after every theme change (3D scenes repaint their background). */
export function onTheme(fn: (t: Theme) => void): void {
  fn(getTheme());
  addEventListener("muze-theme", () => fn(getTheme()));
}

/** The settings switch: a button that says which theme it turns on. */
export function themeButton(en: boolean, className = ""): HTMLButtonElement {
  const b = document.createElement("button");
  b.type = "button";
  if (className) b.className = className;
  const paint = () => {
    const light = getTheme() === "light";
    b.textContent = light ? (en ? "Dark theme" : "Koyu tema") : (en ? "Light theme" : "Açık tema");
    b.setAttribute("aria-pressed", String(light));
    b.title = en ? "Switch the colour theme" : "Renk temasını değiştir";
  };
  paint();
  b.addEventListener("click", () => { setTheme(getTheme() === "light" ? "dark" : "light"); paint(); });
  return b;
}

applyTheme();
