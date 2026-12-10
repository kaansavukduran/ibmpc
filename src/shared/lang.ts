// One language setting for the whole museum (plan PLAN-BIRLESIK, B0.3).
// The key is "muze-dil". The three apps that join the museum used their own keys; the first time a visitor
// arrives with one of those set and no museum key, that choice is carried over. setLang() also writes the old
// keys, so an app that still reads its own key agrees with the museum until it is wired to this module.
export type Lang = "tr" | "en";

export const LANG_KEY = "muze-dil";
/** Earlier per-app keys: [key, read the language from the stored value] */
const LEGACY: [string, (v: string) => string | undefined][] = [
  ["pctopla.lang", (v) => v],
  ["gearsgears.lang", (v) => v],
  ["terminal-kadikoy.v1", (v) => { try { return JSON.parse(v)?.lang; } catch { return undefined; } }],
];

const ok = (v: unknown): v is Lang => v === "tr" || v === "en";
const store = (): Storage | null => { try { return globalThis.localStorage ?? null; } catch { return null; } };

/** The language to use: ?lang= in the address, then the saved choice, then an old app key, then the browser. */
export function detectLang(search = globalThis.location?.search ?? "", nav = globalThis.navigator?.language ?? "tr"): Lang {
  const q = new URLSearchParams(search).get("lang");
  const ls = store();
  if (ok(q)) { ls?.setItem(LANG_KEY, q); return q; }
  const saved = ls?.getItem(LANG_KEY);
  if (ok(saved)) return saved;
  for (const [k, read] of LEGACY) {
    const v = ls?.getItem(k);
    const l = v == null ? undefined : read(v);
    if (ok(l)) { ls?.setItem(LANG_KEY, l); return l; }
  }
  return nav.toLowerCase().startsWith("tr") ? "tr" : "en";
}

export const lang: Lang = detectLang();

/** Save the choice under the museum key and the old app keys. reload: re-render the page in the new language. */
export function setLang(l: Lang, reload = true): void {
  const ls = store();
  if (ls) {
    ls.setItem(LANG_KEY, l);
    ls.setItem("pctopla.lang", l);
    ls.setItem("gearsgears.lang", l);
    const tk = ls.getItem("terminal-kadikoy.v1");
    if (tk) { try { const s = JSON.parse(tk); if (s && typeof s === "object") { s.lang = l; ls.setItem("terminal-kadikoy.v1", JSON.stringify(s)); } } catch { /* leave it */ } }
  }
  if (reload && globalThis.location) {
    // drop ?lang= so the saved choice wins after the reload
    const u = new URL(globalThis.location.href);
    if (u.searchParams.has("lang")) { u.searchParams.delete("lang"); globalThis.location.replace(u.toString()); }
    else globalThis.location.reload();
  }
}
