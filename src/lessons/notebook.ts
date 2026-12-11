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

/** a card to test yourself: the meaning, with the command name hidden */
export interface Card {
  name: string;
  ex: string;
  clue: string;
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** hides the command name in a text (also inside the example) */
export function mask(text: string, name: string): string {
  return text.replace(new RegExp(`(^|[^\\w-])${esc(name)}(?![\\w-])`, 'gi'), '$1___');
}

/** up to n cards; commands used less often come first, ties in random order */
export function deck(nb: Notebook, track: string, meaning: (name: string, ex: string) => string, n = 5, rand = Math.random): Card[] {
  const all = entries(nb, track)
    .map(([name, e]) => ({ name, ex: e.ex, clue: meaning(name, e.ex), n: e.n, r: rand() }))
    .filter((c) => c.clue.trim());
  all.sort((a, b) => a.n - b.n || a.r - b.r);
  return all.slice(0, n).map(({ name, ex, clue }) => ({ name, ex, clue: mask(clue, name) }));
}

/** PowerShell and cmd do not care about letter case; Unix shells do */
export function isRight(answer: string, name: string, caseless: boolean): boolean {
  const a = answer.trim();
  return caseless ? a.toLowerCase() === name.toLowerCase() : a === name;
}
