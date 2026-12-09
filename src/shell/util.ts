import type { Ctx } from './shell';
import { FsError, ERRTEXT, VNode } from './vfs';

export interface Opts {
  flags: Set<string>;
  vals: Map<string, string>;
  rest: string[];
  bad?: string;
}

/**
 * Parse options. `withArg` lists short/long options that take a value (e.g. ['n','d','f','name']).
 * Long options are stored without dashes. Supports -abc, -n5, -n 5, --long, --long=value, --.
 */
export function parseOpts(args: string[], withArg: string[] = [], known?: string): Opts {
  const flags = new Set<string>();
  const vals = new Map<string, string>();
  const rest: string[] = [];
  let bad: string | undefined;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--') {
      rest.push(...args.slice(i + 1));
      break;
    }
    if (a.startsWith('--') && a.length > 2) {
      const [k, v] = a.slice(2).split(/=(.*)/s);
      if (withArg.includes(k) && v === undefined) {
        vals.set(k, args[++i] ?? '');
      } else if (v !== undefined) vals.set(k, v);
      else flags.add(k);
      continue;
    }
    if (a.startsWith('-') && a.length > 1 && !/^-\d+$/.test(a)) {
      for (let j = 1; j < a.length; j++) {
        const c = a[j];
        if (withArg.includes(c)) {
          const v = a.slice(j + 1) || args[++i];
          vals.set(c, v ?? '');
          break;
        }
        if (known !== undefined && !known.includes(c) && !bad) bad = c;
        flags.add(c);
      }
      continue;
    }
    rest.push(a);
  }
  return { flags, vals, rest, bad };
}

export function gnu(ctx: Ctx) {
  return ctx.sh.opt.flavor === 'gnu';
}

/** GNU style quoting of a file name inside messages: 'name' */
export function q(name: string): string {
  if (name.includes("'")) return `"${name}"`;
  return `'${name}'`;
}

/** GNU curly quotes used by some coreutils messages (mkdir) */
export function cq(name: string): string {
  return `‘${name}’`;
}

export function errCode(e: unknown): FsError['code'] {
  return e instanceof FsError ? e.code : 'EINVAL';
}

export function errText(e: unknown): string {
  return ERRTEXT[errCode(e)];
}

export function invalidOption(ctx: Ctx, c: string, usage?: string): number {
  const name = ctx.name;
  if (gnu(ctx)) {
    ctx.err(`${name}: invalid option -- '${c}'\nTry '${name} --help' for more information.\n`);
    return name === 'ls' ? 2 : 1;
  }
  ctx.err(`${name}: illegal option -- ${c}\n${usage ?? `usage: ${name} [options] [file ...]`}\n`);
  return 1;
}

export function missingOperand(ctx: Ctx, what = 'operand', usage?: string): number {
  if (gnu(ctx)) ctx.err(`${ctx.name}: missing ${what}\nTry '${ctx.name} --help' for more information.\n`);
  else ctx.err(`${usage ?? `usage: ${ctx.name} [options] file ...`}\n`);
  return 1;
}

/**
 * Read standard input. If stdin is the terminal, read lines interactively until Ctrl+D,
 * like a real `cat` or `sort` with no file argument.
 */
export async function readInput(ctx: Ctx): Promise<string> {
  if (!ctx.inTTY) return ctx.stdin;
  let buf = '';
  while (true) {
    const line = await ctx.sh.host.readLine('');
    if (line === null) break;
    buf += line + '\n';
    (ctx as any).onLine?.(line);
  }
  return buf;
}

/** Read each operand file (or stdin with '-' / none). Calls fn for each. */
export async function eachInput(
  ctx: Ctx,
  files: string[],
  fn: (text: string, name: string | null) => void | Promise<void>,
  onErr: (name: string, e: unknown) => void,
): Promise<number> {
  let code = 0;
  if (!files.length) {
    await fn(await readInput(ctx), null);
    return 0;
  }
  for (const f of files) {
    if (f === '-') {
      await fn(await readInput(ctx), null);
      continue;
    }
    try {
      await fn(ctx.sh.fs.readFile(ctx.sh.abs(f)), f);
    } catch (e) {
      onErr(f, e);
      code = 1;
    }
  }
  return code;
}

export function modeString(n: VNode): string {
  const t = n.type === 'dir' ? 'd' : n.type === 'link' ? 'l' : '-';
  const m = n.mode;
  const bits = 'rwxrwxrwx';
  let s = '';
  for (let i = 0; i < 9; i++) s += m & (1 << (8 - i)) ? bits[i] : '-';
  // the sticky bit (as on /tmp): t, or T without x for others
  if (m & 0o1000) s = s.slice(0, 8) + (m & 0o001 ? 't' : 'T');
  return t + s;
}

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const p2 = (n: number) => String(n).padStart(2, '0');

export function lsDate(ms: number, now = Date.now()): string {
  const d = new Date(ms);
  const six = 1000 * 60 * 60 * 24 * 182;
  const day = String(d.getDate()).padStart(2, ' ');
  if (Math.abs(now - ms) < six) return `${MON[d.getMonth()]} ${day} ${p2(d.getHours())}:${p2(d.getMinutes())}`;
  return `${MON[d.getMonth()]} ${day}  ${d.getFullYear()}`;
}

export function tzAbbrev(d: Date): string {
  const off = -d.getTimezoneOffset();
  const sign = off >= 0 ? '+' : '-';
  const h = Math.floor(Math.abs(off) / 60);
  const m = Math.abs(off) % 60;
  try {
    const name = new Intl.DateTimeFormat('en-US', { timeZoneName: 'short' }).formatToParts(d).find((p) => p.type === 'timeZoneName')?.value;
    if (name && /^[A-Z]{3,4}$/.test(name)) return name;
  } catch {
    /* ignore */
  }
  return `${sign}${p2(h)}${m ? p2(m) : ''}`;
}

export function strftime(fmt: string, d: Date): string {
  const off = -d.getTimezoneOffset();
  const z = (off >= 0 ? '+' : '-') + p2(Math.floor(Math.abs(off) / 60)) + p2(Math.abs(off) % 60);
  const start = new Date(d.getFullYear(), 0, 1);
  const doy = Math.floor((d.getTime() - start.getTime()) / 86400000) + 1;
  const map: Record<string, () => string> = {
    Y: () => String(d.getFullYear()),
    y: () => p2(d.getFullYear() % 100),
    m: () => p2(d.getMonth() + 1),
    d: () => p2(d.getDate()),
    e: () => String(d.getDate()).padStart(2, ' '),
    H: () => p2(d.getHours()),
    I: () => p2(d.getHours() % 12 || 12),
    M: () => p2(d.getMinutes()),
    S: () => p2(d.getSeconds()),
    p: () => (d.getHours() < 12 ? 'AM' : 'PM'),
    a: () => DAY[d.getDay()],
    A: () => DAYL[d.getDay()],
    b: () => MON[d.getMonth()],
    h: () => MON[d.getMonth()],
    B: () => MONL[d.getMonth()],
    j: () => String(doy).padStart(3, '0'),
    u: () => String(d.getDay() || 7),
    w: () => String(d.getDay()),
    Z: () => tzAbbrev(d),
    z: () => z,
    s: () => String(Math.floor(d.getTime() / 1000)),
    F: () => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`,
    T: () => `${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`,
    R: () => `${p2(d.getHours())}:${p2(d.getMinutes())}`,
    D: () => `${p2(d.getMonth() + 1)}/${p2(d.getDate())}/${p2(d.getFullYear() % 100)}`,
    c: () => strftime('%a %b %e %H:%M:%S %Y', d),
    n: () => '\n',
    t: () => '\t',
    '%': () => '%',
  };
  return fmt.replace(/%([A-Za-z%])/g, (m, c) => (map[c] ? map[c]() : m));
}

export function humanSize(n: number, si = false): string {
  const base = si ? 1000 : 1024;
  if (n < base) return String(n);
  const units = si ? ['k', 'M', 'G', 'T'] : ['K', 'M', 'G', 'T'];
  let v = n;
  let u = -1;
  do {
    v /= base;
    u++;
  } while (v >= base && u < units.length - 1);
  const s = v < 10 ? (Math.ceil(v * 10) / 10).toFixed(1) : String(Math.ceil(v));
  return s + units[u];
}

/** strip ANSI escape sequences */
export function stripAnsi(s: string): string {
  return s.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '');
}

/** Lay out names in columns, column-major, like GNU ls. */
export function columns(names: string[], widths: number[], total: number, gap = 2): string {
  if (!names.length) return '';
  const n = names.length;
  for (let cols = n; cols >= 1; cols--) {
    const rows = Math.ceil(n / cols);
    const realCols = Math.ceil(n / rows);
    const colW: number[] = [];
    for (let c = 0; c < realCols; c++) {
      let w = 0;
      for (let r = 0; r < rows; r++) {
        const i = c * rows + r;
        if (i < n) w = Math.max(w, widths[i]);
      }
      colW.push(w);
    }
    const lineW = colW.reduce((a, b) => a + b, 0) + gap * (realCols - 1);
    if (lineW <= total || cols === 1) {
      let out = '';
      for (let r = 0; r < rows; r++) {
        let line = '';
        for (let c = 0; c < realCols; c++) {
          const i = c * rows + r;
          if (i >= n) continue;
          const isLast = c === realCols - 1 || (c + 1) * rows + r >= n;
          line += names[i] + (isLast ? '' : ' '.repeat(colW[c] - widths[i] + gap));
        }
        out += line + '\n';
      }
      return out;
    }
  }
  return names.join('\n') + '\n';
}

/** Convert a POSIX basic regular expression to a JS RegExp source. */
export function breToJs(re: string): string {
  let out = '';
  for (let i = 0; i < re.length; i++) {
    const c = re[i];
    if (c === '\\' && i + 1 < re.length) {
      const n = re[++i];
      if ('(){}|+?'.includes(n)) out += n;
      else out += '\\' + n;
      continue;
    }
    if ('(){}|+?'.includes(c)) {
      out += '\\' + c;
      continue;
    }
    out += c;
  }
  return posixClasses(out);
}

export function posixClasses(re: string): string {
  return re
    .replace(/\[:alpha:\]/g, 'a-zA-Z')
    .replace(/\[:digit:\]/g, '0-9')
    .replace(/\[:alnum:\]/g, 'a-zA-Z0-9')
    .replace(/\[:upper:\]/g, 'A-Z')
    .replace(/\[:lower:\]/g, 'a-z')
    .replace(/\[:space:\]/g, '\\s')
    .replace(/\[:punct:\]/g, '!-\\/:-@\\[-`{-~');
}

export const C = {
  reset: '\x1b[0m',
  dir: '\x1b[01;34m',
  exe: '\x1b[01;32m',
  link: '\x1b[01;36m',
  arch: '\x1b[01;31m',
  img: '\x1b[01;35m',
  match: '\x1b[01;31m\x1b[K',
  matchEnd: '\x1b[m\x1b[K',
  fname: '\x1b[35m\x1b[K',
  sep: '\x1b[36m\x1b[K',
  lnum: '\x1b[32m\x1b[K',
};
