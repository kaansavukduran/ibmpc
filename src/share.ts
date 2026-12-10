// Saved builds and share links (PLAN §15 v0.22). A build is the part choices only: no personal data.
// Link form: <page>#pc=<base64url JSON>. Unknown keys and values of the wrong type are dropped on load.

export type Choices = Record<string, string | number | boolean | null>;

const b64url = (s: string) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64url = (s: string) => decodeURIComponent(escape(atob(s.replace(/-/g, "+").replace(/_/g, "/"))));

export function encodeChoices(c: Choices): string {
  return b64url(JSON.stringify(c));
}

/** Read choices from a link hash, keeping only keys of `like` with the same type (null allowed where `like` has null or a number). */
export function decodeChoices(hash: string, like: Choices): Partial<Choices> | null {
  const m = /(?:^#|&)pc=([A-Za-z0-9_-]+)/.exec(hash);
  if (!m) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(unb64url(m[1]!));
  } catch {
    return null;
  }
  if (!raw || typeof raw !== "object") return null;
  const out: Partial<Choices> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!(k in like)) continue;
    const want = like[k];
    const ok = v === null ? want === null || typeof want === "number" : want === null ? typeof v === "number" : typeof v === typeof want;
    if (ok && (typeof v !== "string" || v.length <= 80)) out[k] = v as Choices[string];
  }
  return out;
}

export interface Saved {
  name: string;
  /** ISO date of saving. */
  at: string;
  c: Choices;
}

export const SAVED_KEY = "pctopla.builds.v1";
export const MAX_SAVED = 20;

export function loadSaved(store: Pick<Storage, "getItem"> | undefined): Saved[] {
  try {
    const v = JSON.parse(store?.getItem(SAVED_KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => x && typeof x.name === "string" && x.c && typeof x.c === "object").slice(0, MAX_SAVED) : [];
  } catch {
    return [];
  }
}

/** Add or replace (same name) a saved build; newest first; at most MAX_SAVED. */
export function saveBuild(store: Pick<Storage, "getItem" | "setItem"> | undefined, s: Saved): Saved[] {
  const list = [s, ...loadSaved(store).filter((x) => x.name !== s.name)].slice(0, MAX_SAVED);
  try {
    store?.setItem(SAVED_KEY, JSON.stringify(list));
  } catch {
    /* private mode: the list lives for this visit only */
  }
  return list;
}

export function deleteSaved(store: Pick<Storage, "getItem" | "setItem"> | undefined, name: string): Saved[] {
  const list = loadSaved(store).filter((x) => x.name !== name);
  try {
    store?.setItem(SAVED_KEY, JSON.stringify(list));
  } catch {
    /* ignore */
  }
  return list;
}
