import type { Part } from './explain';

/** one command the learner ran with success: an example line, how many times, last time */
export interface NoteEntry {
  ex: string;
  n: number;
  t: number;
}
/** key = track, then command name */
export type Notebook = Record<string, Record<string, NoteEntry>>;

export const NOTE_MAX = 200;
const EX_MAX = 120;

/** adds each command of a successful line; the first part of each pipeline stage is a command */
export function note(nb: Notebook, track: string, line: string, parts: Part[], now = Date.now()): string[] {
  const names = [...new Set(parts.filter((p) => p.kind === 'cmd').map((p) => p.text))].filter((n) => n.length <= 40 && !/[\\/]/.test(n) && n !== '..');
  if (!names.length) return [];
  const book = (nb[track] ??= {});
  const ex = line.trim().slice(0, EX_MAX);
  for (const name of names) {
    const e = book[name];
    if (e) {
      e.n++;
      e.t = now;
      // a short line is a clearer example
      if (ex.length < e.ex.length || e.ex.length > 60) e.ex = ex;
    } else book[name] = { ex, n: 1, t: now };
  }
  const keys = Object.keys(book);
  if (keys.length > NOTE_MAX) {
    keys.sort((a, b) => book[a].t - book[b].t);
    for (const k of keys.slice(0, keys.length - NOTE_MAX)) delete book[k];
  }
  return names;
}

/** entries of one track, alphabetical (case-insensitive) */
export function entries(nb: Notebook, track: string): [string, NoteEntry][] {
  return Object.entries(nb[track] ?? {}).sort(([a], [b]) => a.toLowerCase().localeCompare(b.toLowerCase(), 'en'));
}

/** plain text for copy or print: one command per line */
export function asText(nb: Notebook, track: string, meaning: (name: string) => string): string {
  return entries(nb, track)
    .map(([name, e]) => `${name}\t${meaning(name)}\n\t${e.ex}`)
    .join('\n');
}
