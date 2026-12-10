import tr from "./tr.json";
import en from "./en.json";
import type { L, Lang } from "../data/schema";
import { lang as museumLang, setLang as setMuseumLang } from "../../../../shared/lang.ts";

export const DICTS: Record<Lang, Record<string, string>> = { tr, en };
export type Key = keyof typeof tr;

const KEY = "pctopla.lang";

function initial(): Lang {
  if (typeof location === "undefined" || typeof localStorage === "undefined") return "tr";
  // In the museum the language is one setting for every app (src/shared/lang.ts reads ?lang=, "muze-dil", then this app's old key).
  return museumLang;
}

let lang: Lang = initial();

export const getLang = () => lang;
export function setLang(next: Lang) {
  lang = next;
  if (typeof localStorage !== "undefined") { localStorage.setItem(KEY, next); setMuseumLang(next, false); }
  if (typeof document !== "undefined") document.documentElement.lang = next;
}
export const t = (key: Key) => DICTS[lang][key] ?? key;
export const pick = (value: L) => value[lang];
