// Nushell values and how Nushell shows them (default config: rounded tables, metric file sizes,
// float_precision 2 inside tables). Rules from the Nushell book (nushell.github.io/book).

export type NuVal =
  | { t: 'int'; v: number }
  | { t: 'float'; v: number }
  | { t: 'string'; v: string }
  | { t: 'bool'; v: boolean }
  | { t: 'nothing' }
  | { t: 'filesize'; v: number }
  | { t: 'duration'; v: number } // nanoseconds
  | { t: 'date'; v: number } // ms since epoch
  | { t: 'list'; v: NuVal[] }
  | { t: 'record'; v: Map<string, NuVal> }
  | { t: 'range'; from: number; to: number; step: number }
  | { t: 'closure'; params: string[]; body: unknown; src: string; id: number }
  | { t: 'glob'; v: string };

export const NOTHING: NuVal = { t: 'nothing' };
export const int = (v: number): NuVal => ({ t: 'int', v: Math.trunc(v) });
export const float = (v: number): NuVal => ({ t: 'float', v });
export const str = (v: string): NuVal => ({ t: 'string', v });
export const bool = (v: boolean): NuVal => ({ t: 'bool', v });
export const list = (v: NuVal[]): NuVal => ({ t: 'list', v });
export const rec = (o: Record<string, NuVal> | [string, NuVal][]): NuVal => ({ t: 'record', v: new Map(Array.isArray(o) ? o : Object.entries(o)) });
export const fsize = (v: number): NuVal => ({ t: 'filesize', v: Math.trunc(v) });

/** a list whose items are all records is shown as a table */
export function isTable(v: NuVal): boolean {
  return v.t === 'list' && v.v.length > 0 && v.v.every((x) => x.t === 'record');
}

export function rangeItems(r: Extract<NuVal, { t: 'range' }>): NuVal[] {
  const out: NuVal[] = [];
  if (r.step === 0) return out;
  for (let i = r.from; r.step > 0 ? i <= r.to : i >= r.to; i += r.step) {
    out.push(int(i));
    if (out.length > 100000) break;
  }
  return out;
}

/** list-like values as an array (ranges become lists) */
export function items(v: NuVal): NuVal[] | null {
  if (v.t === 'list') return v.v;
  if (v.t === 'range') return rangeItems(v);
  return null;
}

// ------------------------------------------------------------------ type names (describe)
export function typeName(v: NuVal, deep = true): string {
  switch (v.t) {
    case 'list': {
      if (!deep) return 'list';
      if (isTable(v)) {
        const cols = tableColumns(v.v);
        const first = v.v[0] as Extract<NuVal, { t: 'record' }>;
        return `table<${cols.map((c) => `${c}: ${colType(v.v, c, first)}`).join(', ')}>`;
      }
      const ts = [...new Set(v.v.map((x) => typeName(x)))];
      if (!ts.length) return 'list<any>';
      if (ts.length === 1) return `list<${ts[0]}>`;
      if (ts.every((t) => t === 'int' || t === 'float')) return 'list<number>';
      return 'list<any>';
    }
    case 'record':
      return deep ? `record<${[...v.v].map(([k, x]) => `${k}: ${typeName(x)}`).join(', ')}>` : 'record';
    case 'range':
      return 'range';
    default:
      return v.t;
  }
}

function colType(rows: NuVal[], c: string, _first: unknown): string {
  const ts = [...new Set(rows.map((r) => ((r as any).v as Map<string, NuVal>).get(c)).filter(Boolean).map((x) => typeName(x!)))];
  if (ts.length === 1) return ts[0];
  return ts.length ? `oneof<${ts.join(', ')}>` : 'nothing';
}

export function tableColumns(rows: NuVal[]): string[] {
  const cols: string[] = [];
  for (const r of rows) if (r.t === 'record') for (const k of r.v.keys()) if (!cols.includes(k)) cols.push(k);
  return cols;
}

// ------------------------------------------------------------------ scalar text
export function floatText(v: number): string {
  if (Number.isInteger(v) && Math.abs(v) < 1e16) return v.toFixed(1);
  if (!Number.isFinite(v)) return v > 0 ? 'inf' : v < 0 ? '-inf' : 'NaN';
  return String(v);
}

export function filesizeText(b: number): string {
  const a = Math.abs(b);
  if (a < 1000) return `${b} B`;
  const units = ['kB', 'MB', 'GB', 'TB', 'PB', 'EB'];
  let u = -1;
  let n = a;
  while (n >= 1000 && u < units.length - 1) {
    n /= 1000;
    u++;
  }
  // one decimal, cut off (not rounded)
  const t = Math.floor(n * 10) / 10;
  return `${b < 0 ? '-' : ''}${t.toFixed(1)} ${units[u]}`;
}

export function durationText(ns: number): string {
  if (ns === 0) return '0sec';
  const neg = ns < 0;
  let r = Math.abs(ns);
  const parts: string[] = [];
  const units: [string, number][] = [
    ['wk', 7 * 864e11],
    ['day', 864e11],
    ['hr', 36e11],
    ['min', 6e10],
    ['sec', 1e9],
    ['ms', 1e6],
    ['µs', 1e3],
    ['ns', 1],
  ];
  for (const [u, n] of units) {
    const k = Math.floor(r / n);
    if (k) {
      parts.push(`${k}${u}`);
      r -= k * n;
    }
  }
  return (neg ? '-' : '') + parts.join(' ');
}

export function humanAgo(ms: number, now = Date.now()): string {
  const d = (now - ms) / 1000;
  const fut = d < 0;
  const s = Math.abs(d);
  const fmt = (n: number, u: string) => (n === 1 ? `${u === 'hour' ? 'an' : 'a'} ${u}` : `${n} ${u}s`);
  let t: string;
  if (s < 1) return 'now';
  if (s < 60) t = fmt(Math.floor(s), 'second');
  else if (s < 3600) t = fmt(Math.floor(s / 60), 'minute');
  else if (s < 86400) t = fmt(Math.floor(s / 3600), 'hour');
  else if (s < 86400 * 7) t = fmt(Math.floor(s / 86400), 'day');
  else if (s < 86400 * 30) t = fmt(Math.floor(s / 86400 / 7), 'week');
  else if (s < 86400 * 365) t = fmt(Math.floor(s / 86400 / 30), 'month');
  else t = fmt(Math.floor(s / 86400 / 365), 'year');
  if (t.startsWith('a ') || t.startsWith('an ')) t = t; // "a day ago"
  return fut ? `in ${t}` : `${t} ago`;
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** RFC 2822 in local time, as Nushell prints a date on its own */
export function rfc2822(ms: number): string {
  const d = new Date(ms);
  const off = -d.getTimezoneOffset();
  const p = (n: number) => String(n).padStart(2, '0');
  const tz = `${off >= 0 ? '+' : '-'}${p(Math.floor(Math.abs(off) / 60))}${p(Math.abs(off) % 60)}`;
  return `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())} ${tz}`;
}

/** text of a value the way `into string` / string interpolation gives it */
export function toText(v: NuVal): string {
  switch (v.t) {
    case 'int':
      return String(v.v);
    case 'float':
      return floatText(v.v);
    case 'string':
    case 'glob':
      return v.v;
    case 'bool':
      return String(v.v);
    case 'nothing':
      return '';
    case 'filesize':
      return filesizeText(v.v);
    case 'duration':
      return durationText(v.v);
    case 'date':
      return `${rfc2822(v.v)} (${humanAgo(v.v)})`;
    case 'list':
      return `[${v.v.map((x) => toText(x)).join(', ')}]`;
    case 'range':
      return `${v.from}..${v.to}`;
    case 'record':
      return `{${[...v.v].map(([k, x]) => `${k}: ${toText(x)}`).join(', ')}}`;
    case 'closure':
      return `closure_${v.id}`;
  }
}

// ------------------------------------------------------------------ nuon / json
const bareOk = (s: string) => /^[A-Za-z_][\w-]*$/.test(s) && !['true', 'false', 'null'].includes(s);
export function toNuon(v: NuVal): string {
  switch (v.t) {
    case 'string':
      return bareOk(v.v) ? v.v : JSON.stringify(v.v);
    case 'nothing':
      return 'null';
    case 'list':
      return `[${v.v.map(toNuon).join(', ')}]`;
    case 'record':
      return `{${[...v.v].map(([k, x]) => `${bareOk(k) ? k : JSON.stringify(k)}: ${toNuon(x)}`).join(', ')}}`;
    case 'filesize':
      return `${v.v}b`;
    case 'float':
      return floatText(v.v);
    default:
      return toText(v);
  }
}

export function toJs(v: NuVal): unknown {
  switch (v.t) {
    case 'int':
    case 'float':
    case 'filesize':
    case 'duration':
      return v.v;
    case 'string':
    case 'glob':
      return v.v;
    case 'bool':
      return v.v;
    case 'nothing':
      return null;
    case 'list':
      return v.v.map(toJs);
    case 'range':
      return rangeItems(v).map(toJs);
    case 'record':
      return Object.fromEntries([...v.v].map(([k, x]) => [k, toJs(x)]));
    case 'date':
      return new Date(v.v).toISOString();
    case 'closure':
      return null;
  }
}

export function fromJs(x: unknown): NuVal {
  if (x === null || x === undefined) return NOTHING;
  if (typeof x === 'number') return Number.isInteger(x) ? int(x) : float(x);
  if (typeof x === 'string') return str(x);
  if (typeof x === 'boolean') return bool(x);
  if (Array.isArray(x)) return list(x.map(fromJs));
  if (typeof x === 'object') return rec(Object.entries(x as object).map(([k, v]) => [k, fromJs(v)]));
  return NOTHING;
}

/** JSON as Nushell's `to json` writes it: two-space indent, ': ' after keys */
export function toJson(v: NuVal, raw = false, indent = 2): string {
  const js = toJs(v);
  if (raw) return JSON.stringify(js);
  return JSON.stringify(js, null, indent);
}

// ------------------------------------------------------------------ equality and order
export function equal(a: NuVal, b: NuVal): boolean {
  if ((a.t === 'int' || a.t === 'float') && (b.t === 'int' || b.t === 'float')) return a.v === b.v;
  if (a.t !== b.t) return false;
  if (a.t === 'list') return a.v.length === (b as any).v.length && a.v.every((x, i) => equal(x, (b as any).v[i]));
  if (a.t === 'record') {
    const bm = (b as any).v as Map<string, NuVal>;
    return a.v.size === bm.size && [...a.v].every(([k, x]) => bm.has(k) && equal(x, bm.get(k)!));
  }
  if (a.t === 'nothing') return true;
  return (a as any).v === (b as any).v;
}

const ORDER = ['bool', 'int', 'float', 'filesize', 'duration', 'date', 'string', 'list', 'record', 'nothing'];
export function compare(a: NuVal, b: NuVal): number {
  const num = (x: NuVal) => x.t === 'int' || x.t === 'float';
  if (num(a) && num(b)) return (a as any).v - (b as any).v;
  if (a.t === b.t && 'v' in a && (typeof a.v === 'number' || typeof a.v === 'string' || typeof a.v === 'boolean')) {
    const x = a.v as any;
    const y = (b as any).v;
    return x < y ? -1 : x > y ? 1 : 0;
  }
  return ORDER.indexOf(a.t === 'float' ? 'int' : a.t) - ORDER.indexOf(b.t === 'float' ? 'int' : b.t);
}

// ------------------------------------------------------------------ tables
export interface RenderOpts {
  width: number;
  color: boolean;
  now?: number;
}

const C = {
  head: '\x1b[1;32m',
  reset: '\x1b[0m',
  filesize: '\x1b[36m',
  bool: '\x1b[96m',
  date: '\x1b[35m',
  dim: '\x1b[2m',
};
const vis = (s: string) => s.replace(/\x1b\[[0-9;]*m/g, '');
const width = (s: string) => [...vis(s)].length;

function paint(s: string, c: string, o: RenderOpts) {
  return o.color && c && s ? c + s + C.reset : s;
}

/** one cell of a table: nested data is folded to a short summary */
function cellText(v: NuVal, o: RenderOpts): { text: string; right: boolean } {
  switch (v.t) {
    case 'int':
      return { text: String(v.v), right: true };
    case 'float':
      return { text: v.v.toFixed(2), right: true };
    case 'filesize':
      return { text: paint(filesizeText(v.v), C.filesize, o), right: true };
    case 'duration':
      return { text: durationText(v.v), right: true };
    case 'date':
      return { text: paint(humanAgo(v.v, o.now), C.date, o), right: false };
    case 'bool':
      return { text: paint(String(v.v), C.bool, o), right: false };
    case 'list':
      return { text: isTable(v) ? `[table ${v.v.length} row${v.v.length === 1 ? '' : 's'}]` : `[list ${v.v.length} item${v.v.length === 1 ? '' : 's'}]`, right: false };
    case 'range':
      return { text: `[list ${rangeItems(v).length} items]`, right: false };
    case 'record':
      return { text: `{record ${v.v.size} field${v.v.size === 1 ? '' : 's'}}`, right: false };
    case 'nothing':
      return { text: '', right: false };
    case 'closure':
      return { text: `closure_${v.id}`, right: false };
    default:
      return { text: toText(v), right: false };
  }
}

function pad(s: string, w: number, align: 'l' | 'r' | 'c') {
  const n = w - width(s);
  if (n <= 0) return s;
  if (align === 'r') return ' '.repeat(n) + s;
  if (align === 'c') return ' '.repeat(Math.floor(n / 2)) + s + ' '.repeat(n - Math.floor(n / 2));
  return s + ' '.repeat(n);
}

/** draw a grid: rows of cell lines; header row optional */
function grid(header: string[] | null, rows: { text: string; right: boolean }[][], o: RenderOpts, firstColHead = true): string[] {
  const ncol = Math.max(header?.length ?? 0, ...rows.map((r) => r.length));
  const cellLines = rows.map((r) => r.map((c) => c.text.split('\n')));
  const w: number[] = [];
  for (let c = 0; c < ncol; c++) {
    let m = header ? width(header[c] ?? '') : 0;
    for (const r of cellLines) for (const l of r[c] ?? ['']) m = Math.max(m, width(l));
    w.push(m);
  }
  const line = (l: string, m: string, r: string) => l + w.map((x) => '─'.repeat(x + 2)).join(m) + r;
  const out: string[] = [line('╭', '┬', '╮')];
  if (header) {
    out.push('│' + header.map((h, c) => ' ' + paint(pad(h, w[c], 'c'), C.head, o) + ' ').join('│') + '│');
    out.push(line('├', '┼', '┤'));
  }
  rows.forEach((r, ri) => {
    const h = Math.max(1, ...cellLines[ri].map((x) => x.length));
    for (let k = 0; k < h; k++) {
      const parts: string[] = [];
      for (let c = 0; c < ncol; c++) {
        const lines = cellLines[ri][c] ?? [''];
        const cell = r[c];
        // a one-line cell next to a nested table sits on the first row inside that table
        const txt = lines.length > 1 || h === 1 ? lines[k] ?? '' : k === (h > 2 ? 1 : 0) ? lines[0] : '';
        const styled = c === 0 && firstColHead && txt ? paint(vis(txt), C.head, o) : txt;
        parts.push(' ' + pad(styled, w[c], cell?.right ? 'r' : 'l') + ' ');
      }
      out.push('│' + parts.join('│') + '│');
    }
  });
  out.push(line('╰', '┴', '╯'));
  return out;
}

/** a value inside a list or record: nested data is drawn as a table */
function nestedText(v: NuVal, o: RenderOpts): { text: string; right: boolean } {
  if (v.t === 'list' || v.t === 'record' || v.t === 'range') {
    const n = items(v);
    if ((n && n.length) || (v.t === 'record' && v.v.size)) return { text: renderLines(v, o).join('\n'), right: false };
  }
  return cellText(v, o);
}

export function renderLines(v: NuVal, o: RenderOpts): string[] {
  if (v.t === 'range') v = list(rangeItems(v));
  if (v.t === 'list') {
    if (!v.v.length) return ['╭────────────╮', '│ empty list │', '╰────────────╯'];
    const idxRight = true;
    if (isTable(v)) {
      const cols = tableColumns(v.v);
      const rows = v.v.map((r, i) => [{ text: String(i), right: idxRight }, ...cols.map((c) => cellText((r as any).v.get(c) ?? NOTHING, o))]);
      return fit(['#', ...cols], rows, o);
    }
    const rows = v.v.map((x, i) => [{ text: String(i), right: idxRight }, nestedText(x, o)]);
    return grid(null, rows, o);
  }
  if (v.t === 'record') {
    if (!v.v.size) return ['╭──────────────╮', '│ empty record │', '╰──────────────╯'];
    const rows = [...v.v].map(([k, x]) => [{ text: k, right: false }, nestedText(x, o)]);
    // record values are left aligned
    for (const r of rows) r[1].right = false;
    return grid(null, rows, o);
  }
  return [toText(v)];
}

/** drop columns that do not fit the terminal and mark them with … */
function fit(header: string[], rows: { text: string; right: boolean }[][], o: RenderOpts): string[] {
  let h = header;
  let r = rows;
  for (;;) {
    const lines = grid(h, r, o);
    if (width(lines[0]) <= o.width || h.length <= 2) return lines;
    const keep = h.length - (h[h.length - 1] === '…' ? 2 : 1);
    h = [...h.slice(0, keep), '…'];
    r = r.map((row) => [...row.slice(0, keep), { text: '…', right: false }]);
  }
}

/** how a value at the end of a pipeline is printed (empty string = nothing printed) */
export function display(v: NuVal, o: RenderOpts): string {
  switch (v.t) {
    case 'nothing':
      return '';
    case 'list':
    case 'record':
    case 'range':
      return renderLines(v, o).join('\n') + '\n';
    case 'float':
      return floatText(v.v) + '\n';
    default:
      return toText(v) + '\n';
  }
}
