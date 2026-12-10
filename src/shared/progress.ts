// One progress record for the museum and the apps (plan PLAN-BIRLESIK, B0.5).
// Key "muze-ilerleme": { badges: { id: "2026-12-10" }, done: { app: { key: "2026-12-10" } } }.
// Badges earned before this module ("muze-rozet") are carried over on first read; that key is kept up to date
// as well, so older code that still reads it sees the same badges. Each app keeps its own detailed saves under
// its own keys; this record holds only what the museum shows (badges and finished work).
// Every change dispatches a "muze:progress" event on window; other tabs see the "storage" event.
export const PROGRESS_KEY = "muze-ilerleme";
const OLD_BADGES = "muze-rozet";
/** GearsGears (same origin, kaansavukduran.github.io) kept finished stations here: a JSON array of station ids. */
export const GEARS_OLD = "gearsgears.done";

export type AppId = "museum" | "terminal" | "pctopla" | "gears";
export interface Progress { badges: Record<string, string>; done: Partial<Record<AppId, Record<string, string>>>; migrated?: Record<string, string> }

const store = (): Storage | null => { try { return globalThis.localStorage ?? null; } catch { return null; } };
const today = () => new Date().toISOString().slice(0, 10);
const parse = <T>(v: string | null | undefined, d: T): T => { try { return v ? (JSON.parse(v) as T) ?? d : d; } catch { return d; } };

export function loadProgress(): Progress {
  const ls = store();
  const p = parse<Progress>(ls?.getItem(PROGRESS_KEY), { badges: {}, done: {} });
  p.badges ??= {}; p.done ??= {};
  // carry over the museum's earlier badge record
  const old = parse<Record<string, string>>(ls?.getItem(OLD_BADGES), {});
  let moved = false;
  for (const [id, d] of Object.entries(old)) if (!p.badges[id]) { p.badges[id] = d; moved = true; }
  // carry over GearsGears' finished stations once (PLAN-ONCESI: "gearsgears.done" -> done.gears); the old key stays untouched
  if (ls && !p.migrated?.gears) {
    const ids = parse<unknown>(ls.getItem(GEARS_OLD), []);
    if (Array.isArray(ids)) for (const id of ids) if (typeof id === "string" && id) (p.done.gears ??= {})[id] ??= today();
    (p.migrated ??= {}).gears = today();
    moved = true;
  }
  if (moved) ls?.setItem(PROGRESS_KEY, JSON.stringify(p));
  return p;
}

function save(p: Progress, change: { kind: "badge" | "done"; app?: AppId; id: string }) {
  const ls = store();
  ls?.setItem(PROGRESS_KEY, JSON.stringify(p));
  ls?.setItem(OLD_BADGES, JSON.stringify(p.badges));
  const w = globalThis as { dispatchEvent?: (e: Event) => boolean };
  if (typeof CustomEvent !== "undefined") w.dispatchEvent?.(new CustomEvent("muze:progress", { detail: change }));
}

export const earnedBadges = (): Record<string, string> => loadProgress().badges;

/** Record a badge (first date wins). Returns true if it is new. */
export function earnBadge(id: string): boolean {
  const p = loadProgress();
  if (p.badges[id]) return false;
  p.badges[id] = today();
  save(p, { kind: "badge", id });
  return true;
}

/** Record a finished piece of work in an app (a lesson, a station, a build). Returns true if it is new. */
export function markDone(app: AppId, key: string): boolean {
  const p = loadProgress();
  const a = (p.done[app] ??= {});
  if (a[key]) return false;
  a[key] = today();
  save(p, { kind: "done", app, id: key });
  return true;
}

export const doneCount = (app: AppId): number => Object.keys(loadProgress().done[app] ?? {}).length;
export const isDone = (app: AppId, key: string): boolean => !!loadProgress().done[app]?.[key];

/** Call fn whenever progress changes in this tab or another one. Returns a function that stops listening. */
export function onProgress(fn: () => void): () => void {
  const w = globalThis as unknown as Window;
  if (!w.addEventListener) return () => {};
  const s = (e: StorageEvent) => { if (e.key === PROGRESS_KEY) fn(); };
  w.addEventListener("muze:progress", fn);
  w.addEventListener("storage", s);
  return () => { w.removeEventListener("muze:progress", fn); w.removeEventListener("storage", s); };
}
