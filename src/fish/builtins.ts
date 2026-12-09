// fish builtins and the fish functions that act like builtins (cd, abbr, alias, history, help ...).
import type { FCtx, FishShell } from './shell';
import { ExitSignal, registry, globToRegex, cmpLocale } from '../shell/shell';
import { FsError } from '../shell/vfs';

type BFn = (c: FCtx) => number | Promise<number>;

/** input lines when a builtin gets no arguments and stdin is a pipe */
const stdinLines = (c: FCtx): string[] => (c.inTTY || !c.stdin ? [] : c.stdin.replace(/\n$/, '').split('\n'));

const quote = (s: string) => (s === '' ? "''" : /^[\w@%+=:,./-]+$/.test(s) ? s : `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`);

/** run a registry (bash engine) builtin such as test or printf */
const viaRegistry = (name: string): BFn => (c) => registry.get(name)!.fn({ sh: c.sh, args: c.args, stdin: c.stdin, out: c.out, err: c.err, isTTY: c.isTTY, inTTY: c.inTTY, name: c.name });

/** fish ships these as functions in /usr/share/fish/functions; the simulator runs them as code */
const AS_FUNCTION = new Set(['cd', 'funcsave', 'abbr', 'alias', 'history', 'help', 'export', 'prevd', 'nextd', 'dirh', 'isatty']);

const VALID_NAME = /^[A-Za-z_][A-Za-z0-9_]*$/;

// ------------------------------------------------------------------ set
const set: BFn = (c) => {
  const { sh } = c;
  let scope: 'auto' | 'local' | 'global' = 'auto';
  let exp: boolean | undefined;
  let erase = false;
  let query = false;
  let append = false;
  let prepend = false;
  let show = false;
  let names = false;
  const args = [...c.args];
  while (args.length && args[0].startsWith('-') && args[0] !== '-' && args[0] !== '--') {
    const o = args.shift()!;
    const long: Record<string, string> = { '--local': 'l', '--global': 'g', '--universal': 'U', '--export': 'x', '--unexport': 'u', '--erase': 'e', '--query': 'q', '--append': 'a', '--prepend': 'p', '--show': 'S', '--names': 'n', '--function': 'f' };
    const flags = o.startsWith('--') ? long[o] ?? '' : o.slice(1);
    if (o.startsWith('--') && !long[o]) {
      c.err(`set: ${o}: unknown option\n`);
      return 2;
    }
    for (const f of flags) {
      if (f === 'l' || f === 'f') scope = 'local';
      else if (f === 'g' || f === 'U') scope = 'global';
      else if (f === 'x') exp = true;
      else if (f === 'u') exp = false;
      else if (f === 'e') erase = true;
      else if (f === 'q') query = true;
      else if (f === 'a') append = true;
      else if (f === 'p') prepend = true;
      else if (f === 'S') show = true;
      else if (f === 'n') names = true;
      else {
        c.err(`set: -${f}: unknown option\n`);
        return 2;
      }
    }
  }
  if (args[0] === '--') args.shift();
  const all = () => {
    const m = new Map<string, string[]>();
    for (const [k, v] of sh.globals) m.set(k, v);
    for (const f of sh.frames) for (const [k, v] of f) m.set(k, v);
    m.set('PWD', [sh.cwd]);
    m.set('status', [String(sh.lastCode)]);
    return [...m.entries()].filter(([k]) => exp === undefined || sh.exported.has(k) === exp).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  };
  if (names) {
    for (const [k] of all()) c.out(k + '\n');
    return 0;
  }
  if (query) {
    let missing = 0;
    for (const n of args) {
      const m = /^(\w+)(?:\[(\d+)\])?$/.exec(n);
      const v = m ? sh.getList(m[1]) : undefined;
      if (!v || (m?.[2] && Number(m[2]) > v.length)) missing++;
    }
    return missing;
  }
  if (show) {
    for (const n of args) {
      const v = sh.getList(n);
      if (!v) {
        c.out(`$${n}: not set in any scope\n`);
        continue;
      }
      const sc = sh.frames.some((f) => f.has(n)) ? 'local' : 'global';
      c.out(`$${n}: set in ${sc} scope, ${sh.exported.has(n) ? 'exported' : 'unexported'}, with ${v.length} elements\n`);
      v.forEach((x, k) => c.out(`$${n}[${k + 1}]: |${x}|\n`));
    }
    return 0;
  }
  if (!args.length) {
    if (erase) {
      c.err('set: --erase: option requires an argument\n');
      return 2;
    }
    for (const [k, v] of all()) c.out(`${k}${v.length ? ' ' + v.map(quote).join(' ') : ''}\n`);
    return 0;
  }
  const target = args.shift()!;
  const m = /^(\w+)(?:\[([^\]]+)\])?$/.exec(target);
  if (!m || !VALID_NAME.test(m[1])) {
    c.err(`set: Variable name '${target}' is not valid. See \`help identifiers\`.\n`);
    return 2;
  }
  const name = m[1];
  if (['status', 'PWD', 'pipestatus', 'fish_pid', 'version', 'history', 'argv'].includes(name) && name !== 'argv') {
    c.err(`set: Tried to change the read-only variable '${name}'\n`);
    return 1;
  }
  if (erase) {
    if (!sh.eraseVar(name)) return 4;
    sh.exported.delete(name);
    return 0;
  }
  let vals = args;
  if (m[2]) {
    // set x[2] value
    const cur = [...(sh.getList(name) ?? [])];
    const idx = m[2].split(/\s+/).map(Number);
    idx.forEach((ix, k) => {
      const at = ix < 0 ? cur.length + ix : ix - 1;
      while (cur.length < at) cur.push('');
      cur[at] = vals[k] ?? '';
    });
    vals = cur;
  } else if (append) vals = [...(sh.getList(name) ?? []), ...vals];
  else if (prepend) vals = [...vals, ...(sh.getList(name) ?? [])];
  if (name === 'argv') {
    sh.argv = vals;
    return 0;
  }
  sh.setList(name, vals, scope, exp);
  return 0;
};

// ------------------------------------------------------------------ echo
const echo: BFn = (c) => {
  let args = c.args;
  let nl = true;
  let esc = false;
  let space = true;
  while (args.length && /^-[nesE]+$/.test(args[0])) {
    for (const f of args[0].slice(1)) {
      if (f === 'n') nl = false;
      if (f === 'e') esc = true;
      if (f === 'E') esc = false;
      if (f === 's') space = false;
    }
    args = args.slice(1);
  }
  let text = args.join(space ? ' ' : '');
  if (esc) {
    let stop = false;
    text = text.replace(/\\([ntabefrv\\c]|0[0-7]{0,3}|x[0-9a-fA-F]{1,2})/g, (_, e: string) => {
      if (stop) return '';
      const map: Record<string, string> = { n: '\n', t: '\t', a: '\x07', b: '\b', e: '\x1b', f: '\f', r: '\r', v: '\v', '\\': '\\' };
      if (e === 'c') {
        stop = true;
        return '';
      }
      if (e[0] === '0') return String.fromCharCode(parseInt(e.slice(1) || '0', 8));
      if (e[0] === 'x') return String.fromCharCode(parseInt(e.slice(1), 16));
      return map[e];
    });
    if (stop) nl = false;
  }
  c.out(text + (nl ? '\n' : ''));
  return 0;
};

// ------------------------------------------------------------------ cd and the directory stack
function changeDir(c: FCtx, target: string, quiet = false): number {
  const { sh } = c;
  const abs = sh.abs(target);
  const node = sh.fs.lookup(abs);
  if (!node) {
    let notDir = false;
    try {
      sh.fs.stat(abs);
    } catch (e) {
      notDir = (e as FsError).code === 'ENOTDIR';
    }
    if (!quiet) c.err(notDir ? `cd: '${target}' is not a directory\n` : `cd: The directory '${target}' does not exist\n`);
    return 1;
  }
  if (node.type !== 'dir') {
    if (!quiet) c.err(`cd: '${target}' is not a directory\n`);
    return 1;
  }
  if (!sh.fs.asRoot && !sh.root && !(node.owner === sh.opt.user ? node.mode & 0o100 : node.mode & 0o001)) {
    if (!quiet) c.err(`cd: Permission denied: '${target}'\n`);
    return 1;
  }
  if (abs !== sh.cwd) {
    sh.dirprev.push(sh.cwd);
    if (sh.dirprev.length > 25) sh.dirprev.shift();
  }
  sh.oldpwd = sh.cwd;
  sh.cwd = abs;
  sh.vars.set('PWD', abs);
  return 0;
}

const cd: BFn = (c) => {
  const args = c.args[0] === '--' ? c.args.slice(1) : c.args;
  if (args.length > 1) {
    c.err('Too many args for cd command\n');
    return 1;
  }
  if (args[0] === '-') return prevd({ ...c, args: [] });
  return changeDir(c, args[0] ?? c.sh.getVar('HOME') ?? '/');
};

const prevd: BFn = (c) => {
  const prev = c.sh.dirprev.pop();
  if (!prev) {
    c.err('prevd: Hit beginning of history.\n');
    return 1;
  }
  const r = changeDir(c, prev);
  c.sh.dirprev.pop();
  return r;
};

const dirh: BFn = (c) => {
  const { sh } = c;
  sh.dirprev.forEach((d, k) => c.out(`${String(sh.dirprev.length - k).padStart(2)}) ${sh.tildify(d)}\n`));
  c.out(`    \x1b[4m${sh.tildify(sh.cwd)}\x1b[24m\n`);
  return 0;
};

// ------------------------------------------------------------------ math
function mathEval(expr: string): number {
  let i = 0;
  const s = expr;
  const err = (m: string, at = i, len = 1): never => {
    throw Object.assign(new Error(m), { at, len });
  };
  const ws = () => {
    while (s[i] === ' ' || s[i] === '\t') i++;
  };
  const FUNCS: Record<string, (...a: number[]) => number> = {
    abs: Math.abs, acos: Math.acos, asin: Math.asin, atan: Math.atan, ceil: Math.ceil, cos: Math.cos, cosh: Math.cosh, exp: Math.exp, floor: Math.floor,
    ln: Math.log, log: Math.log10, log10: Math.log10, log2: Math.log2, round: (x) => (x < 0 ? -Math.round(-x) : Math.round(x)), sin: Math.sin, sinh: Math.sinh, sqrt: Math.sqrt,
    tan: Math.tan, tanh: Math.tanh, pow: Math.pow, max: Math.max, min: Math.min, fac: (x) => { let r = 1; for (let k = 2; k <= x; k++) r *= k; return r; },
    ncr: (n, r) => { let x = 1; for (let k = 1; k <= r; k++) x = (x * (n - r + k)) / k; return x; },
  };
  const CONSTS: Record<string, number> = { pi: Math.PI, e: Math.E, tau: 2 * Math.PI };
  function primary(): number {
    ws();
    const c = s[i];
    if (c === '(') {
      i++;
      const v = add();
      ws();
      if (s[i] !== ')') err('Missing closing parenthesis');
      i++;
      return v;
    }
    if (c === '-') {
      i++;
      return -power();
    }
    if (c === '+') {
      i++;
      return power();
    }
    const num = /^(0x[0-9a-fA-F]+|\d+(\.\d*)?([eE][-+]?\d+)?|\.\d+)/.exec(s.slice(i));
    if (num) {
      i += num[0].length;
      return Number(num[0]);
    }
    const id = /^[a-z_][a-z0-9_]*/i.exec(s.slice(i));
    if (id) {
      const at = i;
      i += id[0].length;
      const name = id[0].toLowerCase();
      if (CONSTS[name] !== undefined) return CONSTS[name];
      const f = FUNCS[name];
      if (!f) err('Unknown function', at, id[0].length);
      ws();
      if (s[i] !== '(') {
        // fish also accepts `sqrt 4`
        return f!(power());
      }
      i++;
      const a: number[] = [];
      ws();
      if (s[i] !== ')') {
        a.push(add());
        ws();
        while (s[i] === ',') {
          i++;
          a.push(add());
          ws();
        }
      }
      if (s[i] !== ')') err('Missing closing parenthesis');
      i++;
      return f!(...a);
    }
    if (i >= s.length) err('Too few arguments', i);
    return err('Unexpected token', i);
  }
  function power(): number {
    const b = primary();
    ws();
    if (s[i] === '^') {
      i++;
      return Math.pow(b, power());
    }
    return b;
  }
  function mul(): number {
    let v = power();
    while (true) {
      ws();
      const c = s[i];
      if (c === '*' || c === '/' || c === '%' || (c === 'x' && !/[a-z]/i.test(s[i + 1] ?? ''))) {
        const at = i;
        i++;
        const r = power();
        if ((c === '/' || c === '%') && r === 0) err('Division by zero', at, 1);
        v = c === '/' ? v / r : c === '%' ? v % r : v * r;
      } else return v;
    }
  }
  function add(): number {
    let v = mul();
    while (true) {
      ws();
      const c = s[i];
      if (c === '+' || c === '-') {
        i++;
        const r = mul();
        v = c === '+' ? v + r : v - r;
      } else return v;
    }
  }
  const v = add();
  ws();
  if (i < s.length) err(s[i] === ')' ? 'Too many closing parentheses' : 'Unexpected token', i);
  return v;
}

const math: BFn = (c) => {
  let scale = 6;
  const args: string[] = [];
  for (let k = 0; k < c.args.length; k++) {
    const a = c.args[k];
    const m = /^(?:-s|--scale=?)(\d+)?$/.exec(a);
    if (m) {
      scale = Number(m[1] ?? c.args[++k]);
      continue;
    }
    args.push(a);
  }
  if (!args.length && !c.inTTY && c.stdin) args.push(c.stdin.trim());
  if (!args.length) {
    c.err('math: expected >= 1 arguments; got 0\n');
    return 2;
  }
  const expr = args.join(' ');
  try {
    const v = mathEval(expr);
    if (!Number.isFinite(v)) {
      c.err(`math: Error: Result is infinite\n'${expr}'\n`);
      return 2;
    }
    let s: string;
    if (scale === 0) s = String(Math.trunc(v));
    else {
      s = v.toFixed(scale);
      if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
      if (s === '-0') s = '0';
    }
    c.out(s + '\n');
    return 0;
  } catch (e) {
    const at = (e as any).at ?? 0;
    const len = (e as any).len ?? 1;
    const mark = len === 1 ? '^' : '^' + '~'.repeat(Math.max(0, len - 2)) + '^';
    c.err(`math: Error: ${(e as Error).message}\n'${expr}'\n${' '.repeat(at + 1)}${mark}\n`);
    return 1;
  }
};

// ------------------------------------------------------------------ string
const string: BFn = (c) => {
  const [sub, ...rest] = c.args;
  const opts = new Map<string, string | true>();
  const pos: string[] = [];
  const withVal = new Set(['-m', '--max', '-s', '--start', '-l', '--length', '-e', '--end', '-n', '--count', '-c', '--chars', '-w', '--width', '-f', '--fields']);
  for (let k = 0; k < rest.length; k++) {
    const a = rest[k];
    if (a === '--') {
      pos.push(...rest.slice(k + 1));
      break;
    }
    if (/^--[a-z-]+=/.test(a)) {
      const [o, v] = a.split(/=(.*)/s);
      opts.set(o, v);
      continue;
    }
    if (withVal.has(a)) {
      opts.set(a, rest[++k] ?? '');
      continue;
    }
    const sm = /^(-[mslenc w])(\d+)$/.exec(a);
    if (sm) {
      opts.set(sm[1], sm[2]);
      continue;
    }
    if (/^-[a-zA-Z]+$/.test(a) && !pos.length) {
      for (const f of a.slice(1)) opts.set('-' + f, true);
      continue;
    }
    if (/^--[a-z-]+$/.test(a) && !pos.length) {
      opts.set(a, true);
      continue;
    }
    pos.push(a);
  }
  const has = (...names: string[]) => names.some((n) => opts.has(n));
  const val = (...names: string[]) => {
    for (const n of names) if (opts.has(n)) return String(opts.get(n));
    return undefined;
  };
  const quiet = has('-q', '--quiet');
  const out = (s: string) => {
    if (!quiet) c.out(s + '\n');
  };
  /** the strings to work on: arguments after the pattern, or stdin lines */
  const inputs = (skip: number) => (pos.length > skip ? pos.slice(skip) : stdinLines(c));
  switch (sub) {
    case 'length': {
      let any = false;
      for (const s of inputs(0)) {
        const n = [...s].length;
        if (n) any = true;
        out(String(n));
      }
      return any ? 0 : 1;
    }
    case 'upper':
    case 'lower': {
      let changed = false;
      for (const s of inputs(0)) {
        const r = sub === 'upper' ? s.toUpperCase() : s.toLowerCase();
        if (r !== s) changed = true;
        out(r);
      }
      return changed ? 0 : 1;
    }
    case 'replace': {
      if (pos.length < 2) {
        c.err(`string replace: Expected at least 2 arguments, got ${pos.length}\n`);
        return 2;
      }
      const [pat, rep] = pos;
      const all = has('-a', '--all');
      const re = has('-r', '--regex');
      const ic = has('-i', '--ignore-case');
      let any = false;
      for (const s of inputs(2)) {
        let r: string;
        if (re) {
          const rx = new RegExp(pat, (all ? 'g' : '') + (ic ? 'i' : ''));
          r = s.replace(rx, rep.replace(/\\(\d)/g, '$$$1'));
        } else {
          const rx = new RegExp(pat.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), (all ? 'g' : '') + (ic ? 'i' : ''));
          r = s.replace(rx, () => rep);
        }
        if (r !== s) any = true;
        if (!has('-f', '--filter') || r !== s) out(r);
      }
      return any ? 0 : 1;
    }
    case 'split': {
      if (!pos.length) {
        c.err('string split: Expected at least 1 argument, got 0\n');
        return 2;
      }
      const sep = pos[0];
      const max = Number(val('-m', '--max') ?? Infinity);
      const right = has('-r', '--right');
      let any = false;
      for (const s of inputs(1)) {
        let parts: string[];
        if (sep === '') parts = [...s];
        else {
          parts = s.split(sep);
          if (parts.length - 1 > max) {
            parts = right ? [parts.slice(0, parts.length - max).join(sep), ...parts.slice(parts.length - max)] : [...parts.slice(0, max), parts.slice(max).join(sep)];
          }
        }
        if (has('-n', '--no-empty')) parts = parts.filter(Boolean);
        if (parts.length > 1) any = true;
        for (const pp of parts) out(pp);
      }
      return any ? 0 : 1;
    }
    case 'join': {
      if (!pos.length) {
        c.err('string join: Expected at least 1 argument, got 0\n');
        return 2;
      }
      const items = inputs(1);
      out(items.join(pos[0]));
      return items.length > 1 ? 0 : 1;
    }
    case 'sub': {
      const start = Number(val('-s', '--start') ?? 1);
      const len = val('-l', '--length');
      const end = val('-e', '--end');
      for (const s of inputs(0)) {
        const ch = [...s];
        let a = start > 0 ? start - 1 : Math.max(0, ch.length + start);
        let b = ch.length;
        if (len !== undefined) b = Math.min(ch.length, a + Number(len));
        if (end !== undefined) b = Number(end) >= 0 ? Number(end) : ch.length + Number(end);
        out(ch.slice(a, b).join(''));
        void a;
      }
      return 0;
    }
    case 'trim': {
      const chars = val('-c', '--chars') ?? ' \t\n\r';
      const esc = chars.replace(/[\]\\^-]/g, '\\$&');
      const l = has('-l', '--left') || !has('-r', '--right');
      const r = has('-r', '--right') || !has('-l', '--left');
      let any = false;
      for (const s of inputs(0)) {
        let x = s;
        if (l) x = x.replace(new RegExp(`^[${esc}]+`), '');
        if (r) x = x.replace(new RegExp(`[${esc}]+$`), '');
        if (x !== s) any = true;
        out(x);
      }
      return any ? 0 : 1;
    }
    case 'repeat': {
      const count = Number(val('-n', '--count') ?? pos.shift() ?? 1);
      const items = pos.length ? pos : stdinLines(c);
      for (const s of items) {
        const r = s.repeat(count);
        if (has('-N', '--no-newline')) c.out(r);
        else out(r);
      }
      return 0;
    }
    case 'match': {
      if (!pos.length) {
        c.err('string match: Expected at least 1 argument, got 0\n');
        return 2;
      }
      const pat = pos[0];
      const re = has('-r', '--regex');
      const ic = has('-i', '--ignore-case');
      const inv = has('-v', '--invert');
      const groups = has('-g', '--groups-only');
      let n = 0;
      for (const s of inputs(1)) {
        if (re) {
          const m = new RegExp(pat, ic ? 'i' : '').exec(s);
          if (!!m !== inv) {
            n++;
            if (inv) out(s);
            else if (groups) for (const g of m!.slice(1)) out(g ?? '');
            else for (const g of m!) out(g ?? '');
          }
        } else {
          const rx = globToRegex(pat);
          const ok = new RegExp(rx.source, ic ? 'i' : '').test(s);
          if (ok !== inv) {
            n++;
            out(s);
          }
        }
      }
      return n ? 0 : 1;
    }
    case 'escape': {
      for (const s of inputs(0)) out(quote(s));
      return 0;
    }
    case 'pad': {
      const width = Number(val('-w', '--width') ?? 0);
      const ch = val('-c', '--char') ?? ' ';
      const items = inputs(0);
      const w = Math.max(width, ...items.map((s) => [...s].length));
      for (const s of items) out(has('-r', '--right') ? s + ch.repeat(w - [...s].length) : ch.repeat(w - [...s].length) + s);
      return 0;
    }
    case 'collect': {
      const t = inputs(0).join('\n');
      c.out(t);
      return t ? 0 : 1;
    }
    case undefined:
      c.err('string: missing subcommand\n');
      return 2;
    default:
      c.err(`string: Subcommand '${sub}' is not valid\n`);
      return 2;
  }
};

// ------------------------------------------------------------------ functions, abbreviations, aliases
const functions: BFn = (c) => {
  const { sh } = c;
  const args = c.args.filter((a) => !a.startsWith('-'));
  const flags = c.args.filter((a) => a.startsWith('-')).join('');
  if (/-q|--query/.test(flags)) return args.every((a) => sh.fishFuncs.has(a)) ? 0 : 1;
  if (/-e|--erase/.test(flags)) {
    for (const a of args) sh.fishFuncs.delete(a);
    return 0;
  }
  if (/-D|--details/.test(flags)) {
    for (const a of args) {
      const f = sh.fishFuncs.get(a);
      c.out((f ? (f.origin === 'interactive' ? 'stdin' : f.origin) : 'n/a') + '\n');
    }
    return 0;
  }
  if (!args.length || /-n|--names/.test(flags)) {
    const names = [...sh.fishFuncs.keys()].filter((k) => !k.startsWith('_')).sort(cmpLocale);
    if (c.isTTY && !/-n/.test(flags)) c.out(names.join(', ') + '\n');
    else for (const n of names) c.out(n + '\n');
    return 0;
  }
  let code = 0;
  for (const a of args) {
    const f = sh.fishFuncs.get(a);
    if (!f) {
      code = 1;
      continue;
    }
    c.out(funcText(a, f, c.isTTY));
  }
  return code;
};

export function funcText(name: string, f: { src: string; desc?: string; origin: string }, tty = false): string {
  const where = f.origin === 'interactive' ? '# Defined interactively' : `# Defined in ${f.origin} @ line 1`;
  const d = f.desc ? ` --description ${quote(f.desc)}` : '';
  // a terminal gets the text through fish_indent; a pipe gets the text as it was typed
  if (tty) return `${where}\nfunction ${name}${d}\n${fishIndent(f.src, 1)}end\n`;
  if (f.src.startsWith(';')) return `${where}\nfunction ${name}${d}\n${f.src.slice(1)}\nend\n`;
  const body = f.src.replace(/^\n/, '').replace(/\s+$/, '');
  return `${where}\nfunction ${name}${d}\n${body.startsWith(' ') || !body ? body : body.split('\n').map((l) => (l.startsWith('    ') ? l : '    ' + l.trim())).join('\n')}\nend\n`;
}

/** one statement per line, four spaces for each block level (like fish_indent) */
export function fishIndent(src: string, base = 0): string {
  const stmts: string[] = [];
  let cur = '';
  let q = '';
  let depth = 0;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (q) {
      if (ch === '\\' && q === '"') {
        cur += ch + (src[++i] ?? '');
        continue;
      }
      if (ch === q) q = '';
      cur += ch;
    } else if (ch === '\\') cur += ch + (src[++i] ?? '');
    else if (ch === '"' || ch === "'") {
      q = ch;
      cur += ch;
    } else if (ch === '(') {
      depth++;
      cur += ch;
    } else if (ch === ')') {
      depth--;
      cur += ch;
    } else if ((ch === ';' || ch === '\n') && depth <= 0) {
      stmts.push(cur.trim());
      cur = '';
    } else cur += ch;
  }
  stmts.push(cur.trim());
  let lvl = base;
  const stack: string[] = [];
  let out = '';
  for (const st of stmts) {
    if (!st) continue;
    const w = st.split(/\s+/)[0];
    if (w === 'end') {
      const top = stack.pop();
      lvl -= top === 'switch' && lvl > base + 1 ? 2 : 1;
      out += '    '.repeat(Math.max(0, lvl)) + st + '\n';
      continue;
    }
    if (w === 'else' || (w === 'case' && stack[stack.length - 1] === 'case')) {
      out += '    '.repeat(Math.max(0, lvl - 1)) + st + '\n';
      continue;
    }
    if (w === 'case') {
      // first case of a switch: the body goes one level deeper
      out += '    '.repeat(lvl) + st + '\n';
      stack[stack.length - 1] = 'case';
      lvl++;
      continue;
    }
    out += '    '.repeat(lvl) + st + '\n';
    if (['if', 'for', 'while', 'function', 'begin', 'switch'].includes(w)) {
      stack.push(w);
      lvl++;
    }
  }
  return out;
}

const funcsave: BFn = (c) => {
  const { sh } = c;
  if (!c.args.length) {
    c.err('funcsave: expected at least 1 argument, got 0\n');
    return 1;
  }
  let code = 0;
  for (const n of c.args) {
    const f = sh.fishFuncs.get(n);
    if (!f) {
      c.err(`funcsave: Unknown function '${n}'\n`);
      code = 1;
      continue;
    }
    const dir = `${sh.opt.home}/.config/fish/functions`;
    sh.fs.mkdir(dir, true);
    const path = `${dir}/${n}.fish`;
    sh.fs.writeFile(path, `function ${n}${f.desc ? ` --description ${quote(f.desc)}` : ''}\n${fishIndent(f.src, 1)}end\n`);
    c.out(`funcsave: wrote ${path}\n`);
  }
  return code;
};

const abbr: BFn = (c) => {
  const { sh } = c;
  const a = c.args;
  if (!a.length || a[0] === '-s' || a[0] === '--show') {
    for (const [k, v] of [...sh.abbrs].sort()) c.out(`abbr -a -- ${quote(k)} ${quote(v)}\n`);
    return 0;
  }
  if (a[0] === '-l' || a[0] === '--list') {
    for (const k of [...sh.abbrs.keys()].sort()) c.out(k + '\n');
    return 0;
  }
  if (a[0] === '-e' || a[0] === '--erase') {
    let code = 0;
    for (const k of a.slice(1)) if (!sh.abbrs.delete(k)) code = 4;
    return code;
  }
  if (a[0] === '-q' || a[0] === '--query') return a.slice(1).every((k) => sh.abbrs.has(k)) ? 0 : 1;
  const rest = a[0] === '-a' || a[0] === '--add' ? a.slice(1) : a;
  const r = rest[0] === '--' ? rest.slice(1) : rest;
  if (r.length < 2) {
    c.err(`abbr: abbreviation '${r[0] ?? ''}' needs an expansion\n`);
    return 2;
  }
  sh.abbrs.set(r[0], r.slice(1).join(' '));
  return 0;
};

const alias: BFn = (c) => {
  const { sh } = c;
  if (!c.args.length) {
    for (const [k, f] of [...sh.fishFuncs].sort(([x], [y]) => (x < y ? -1 : 1))) if (f.desc?.startsWith('alias ')) c.out(`${f.desc}\n`);
    return 0;
  }
  let name: string;
  let body: string;
  const m = /^([^=]+)=(.*)$/s.exec(c.args[0]);
  if (m) {
    name = m[1];
    body = m[2];
  } else {
    name = c.args[0];
    body = c.args.slice(1).join(' ');
  }
  if (!body) {
    c.err(`alias: body cannot be empty\n`);
    return 1;
  }
  const first = body.split(/\s+/)[0];
  const src = `function ${name} --wraps '${body.replace(/'/g, "\\'")}' --description ${quote(`alias ${name}=${body}`)}\n    ${first === name ? 'command ' : ''}${body} $argv\nend`;
  return sh.sourceFish(src, [], { stdin: '', out: c.out, err: c.err, isTTY: false, inTTY: false }).then((code) => {
    const f = sh.fishFuncs.get(name);
    if (f) {
      f.desc = `alias ${name} ${quote(body)}`;
      f.origin = 'interactive';
    }
    return code;
  });
};

// ------------------------------------------------------------------ type, command, builtin
const type: BFn = (c) => {
  const { sh } = c;
  const flags = c.args.filter((a) => a.startsWith('-')).join(' ');
  const names = c.args.filter((a) => !a.startsWith('-'));
  const tOnly = /-t|--type/.test(flags);
  const pOnly = /-p|--path|-P/.test(flags);
  const q = /-q|--query/.test(flags);
  let code = 0;
  for (const n of names) {
    const f = sh.fishFuncs.get(n);
    if (f && !pOnly) {
      if (q) continue;
      if (tOnly) c.out('function\n');
      else c.out(`${n} is a function with definition\n${funcText(n, f, c.isTTY)}`);
      continue;
    }
    if (FISH_BUILTINS[n] && !pOnly) {
      if (q) continue;
      if (AS_FUNCTION.has(n)) {
        c.out(tOnly ? 'function\n' : `${n} is a function with definition\n# Defined in /usr/share/fish/functions/${n}.fish @ line 1\nfunction ${n}\n    # (the simulator runs this function as built-in code)\nend\n`);
        continue;
      }
      c.out(tOnly ? 'builtin\n' : `${n} is a builtin\n`);
      continue;
    }
    const p = sh.which(n);
    if (p) {
      if (q) continue;
      c.out(tOnly ? 'file\n' : pOnly ? p + '\n' : `${n} is ${p}\n`);
      continue;
    }
    if (!q) c.err(`type: Could not find '${n}'\n`);
    code = 1;
  }
  return code;
};

const command: BFn = (c) => {
  const { sh } = c;
  const args = [...c.args];
  let mode = '';
  while (args[0]?.startsWith('-')) {
    const o = args.shift()!;
    if (/^-[svq]+$/.test(o) || o === '--search' || o === '--query') mode += o;
  }
  if (!args.length) return 0;
  if (mode) {
    let code = 1;
    for (const n of args) {
      const p = sh.which(n);
      if (p) {
        code = 0;
        if (!mode.includes('q')) c.out(p + '\n');
      }
    }
    return code;
  }
  return sh.invokeNoFunc(args, c, false, true);
};

const builtin: BFn = (c) => {
  if (c.args[0] === '-n' || c.args[0] === '--names') {
    for (const n of Object.keys(FISH_BUILTINS).sort()) c.out(n + '\n');
    return 0;
  }
  if (!c.args.length) return 0;
  return c.sh.invokeNoFunc(c.args, c, true, false);
};

// ------------------------------------------------------------------ status and control
const status: BFn = (c) => {
  const [sub] = c.args;
  const { sh } = c;
  switch (sub) {
    case undefined:
      c.out('This is not a login shell\nJob control: Only on interactive jobs\n');
      return 0;
    case 'is-interactive':
    case '--is-interactive':
    case '-i':
      return c.inTTY || c.isTTY ? 0 : 1;
    case 'is-login':
    case '--is-login':
    case '-l':
      return 1;
    case 'is-command-substitution':
    case '--is-command-substitution':
      return c.isTTY ? 1 : 0;
    case 'current-command':
      c.out('status\n');
      return 0;
    case 'fish-path':
      c.out('/usr/bin/fish\n');
      return 0;
    case 'current-filename':
    case 'filename':
      c.out('Standard input\n');
      return 0;
    default:
      c.err(`status: ${sub}: invalid subcommand\n`);
      void sh;
      return 2;
  }
};

const exit: BFn = (c) => {
  const n = c.args[0] === undefined ? c.sh.lastCode : Number(c.args[0]);
  if (Number.isNaN(n)) {
    c.err(`exit: Argument '${c.args[0]}' must be an integer\n`);
    return 2;
  }
  throw new ExitSignal(n & 255);
};

const ret: BFn = (c) => {
  const n = c.args[0] === undefined ? c.sh.lastCode : Number(c.args[0]);
  if (!c.sh.funcDepth) {
    // fish 3.7: return outside a function ends the current command line
    c.sh.lastCode = n;
  }
  return c.sh.throwFishReturn(n);
};

const loopCtl = (cont: boolean): BFn => (c) => c.sh.throwBreak(cont);

const count: BFn = (c) => {
  const n = c.args.length ? c.args.length : stdinLines(c).length;
  c.out(n + '\n');
  return n ? 0 : 1;
};

const contains: BFn = (c) => {
  const args = [...c.args];
  let idx = false;
  if (args[0] === '-i' || args[0] === '--index') {
    idx = true;
    args.shift();
  }
  if (args[0] === '--') args.shift();
  const [key, ...vals] = args;
  if (key === undefined) {
    c.err('contains: Key not specified\n');
    return 2;
  }
  const k = vals.indexOf(key);
  if (k < 0) return 1;
  if (idx) c.out(k + 1 + '\n');
  return 0;
};

// ------------------------------------------------------------------ input and colors
const read: BFn = async (c) => {
  const { sh } = c;
  const args = [...c.args];
  let prompt = 'read> ';
  let scope: 'auto' | 'local' | 'global' = 'auto';
  let exp: boolean | undefined;
  let silent = false;
  let list = false;
  const names: string[] = [];
  while (args.length) {
    const a = args.shift()!;
    if (a === '-P' || a === '--prompt-str') prompt = args.shift() ?? '';
    else if (a === '-p' || a === '--prompt') prompt = (await sh.capture(args.shift() ?? '')).out;
    else if (a === '-l' || a === '--local') scope = 'local';
    else if (a === '-g' || a === '--global') scope = 'global';
    else if (a === '-x' || a === '--export') exp = true;
    else if (a === '-s' || a === '--silent') silent = true;
    else if (a === '-a' || a === '--list') list = true;
    else names.push(a);
  }
  let line: string | null;
  if (c.inTTY) line = await sh.host.readLine(prompt, silent);
  else {
    const nl = c.stdin.indexOf('\n');
    line = c.stdin ? (nl < 0 ? c.stdin : c.stdin.slice(0, nl)) : null;
  }
  if (line === null) return 1;
  if (!names.length) {
    c.out(line + '\n');
    return 0;
  }
  if (list) {
    sh.setList(names[0], line.split(/\s+/).filter(Boolean), scope, exp);
    return 0;
  }
  const parts = line.trim().split(/\s+/);
  names.forEach((n, k) => sh.setList(n, [k === names.length - 1 ? parts.slice(k).join(' ') : parts[k] ?? ''], scope, exp));
  return 0;
};

const COLORS: Record<string, number> = { black: 0, red: 1, green: 2, yellow: 3, blue: 4, magenta: 5, cyan: 6, white: 7 };
const set_color: BFn = (c) => {
  let s = '';
  let bg = false;
  for (const a of c.args) {
    if (a === '-b' || a === '--background') {
      bg = true;
      continue;
    }
    const m = /^--background=(.+)$/.exec(a);
    const name = (m ? m[1] : a).toLowerCase();
    const isBg = bg || !!m;
    if (a === '-o' || a === '--bold') s += '\x1b[1m';
    else if (a === '-u' || a === '--underline') s += '\x1b[4m';
    else if (a === '-i' || a === '--italics') s += '\x1b[3m';
    else if (a === '-d' || a === '--dim') s += '\x1b[2m';
    else if (a === '-r' || a === '--reverse') s += '\x1b[7m';
    else if (name === 'normal' || name === 'reset') s += '\x1b(B\x1b[m';
    else if (name.startsWith('br') && COLORS[name.slice(2)] !== undefined) s += `\x1b[${(isBg ? 100 : 90) + COLORS[name.slice(2)]}m`;
    else if (COLORS[name] !== undefined) s += `\x1b[${(isBg ? 40 : 30) + COLORS[name]}m`;
    else if (/^#?[0-9a-f]{3}([0-9a-f]{3})?$/.test(name)) {
      let h = name.replace('#', '');
      if (h.length === 3) h = h.split('').map((x) => x + x).join('');
      s += `\x1b[${isBg ? 48 : 38};2;${parseInt(h.slice(0, 2), 16)};${parseInt(h.slice(2, 4), 16)};${parseInt(h.slice(4), 16)}m`;
    } else {
      c.err(`set_color: Unknown color '${a}'\n`);
      return 1;
    }
    if (m) bg = false;
  }
  c.out(s);
  return 0;
};

const isatty: BFn = (c) => {
  const fd = c.args[0] ?? 'stdin';
  if (fd === 'stdout' || fd === '1') return c.isTTY ? 0 : 1;
  if (fd === 'stdin' || fd === '0') return c.inTTY ? 0 : 1;
  return 0;
};

// ------------------------------------------------------------------ history, help, source, eval, export
const history: BFn = (c) => {
  const { sh } = c;
  const [sub, ...rest] = c.args;
  if (sub === 'clear' || sub === 'clear-session') {
    sh.history.length = 0;
    c.out('Cleared history.\n');
    return 0;
  }
  if (sub === 'delete') {
    for (const r of rest) {
      const k = sh.history.indexOf(r);
      if (k >= 0) sh.history.splice(k, 1);
    }
    return 0;
  }
  const term = sub === 'search' ? rest.filter((x) => !x.startsWith('-'))[0] ?? '' : sub && !sub.startsWith('-') ? sub : '';
  const items = [...sh.history].reverse().filter((h) => h.includes(term));
  for (const h of items) c.out(h + '\n');
  return 0;
};

const help: BFn = (c) => {
  const topic = c.args[0];
  const url = `https://fishshell.com/docs/3.7/${topic ? (topic.includes('-') ? `language.html#${topic}` : `cmds/${topic}.html`) : 'index.html'}`;
  c.sh.host.openUrl?.(url);
  c.out('help: Help is being displayed in your default browser.\n');
  return 0;
};

const source: BFn = async (c) => {
  const { sh } = c;
  const file = c.args[0];
  if (file === undefined || file === '-') return sh.sourceFish(c.stdin, c.args.slice(1), c);
  const node = sh.fs.lookup(sh.abs(file));
  if (!node || node.type !== 'file') {
    c.err(`source: Error encountered while sourcing file '${file}':\nsource: No such file or directory\n`);
    return 1;
  }
  return sh.sourceFish(node.content ?? '', c.args.slice(1), c);
};

const evalB: BFn = (c) => c.sh.sourceFish(c.args.join(' '), c.sh.argv, c);

const exportB: BFn = (c) => {
  if (!c.args.length) {
    for (const k of [...c.sh.exported].sort()) c.out(`${k} ${c.sh.getVar(k) ?? ''}\n`);
    return 0;
  }
  for (const a of c.args) {
    const m = /^([^=]+)=(.*)$/s.exec(a);
    if (m) c.sh.setList(m[1], m[1] === 'PATH' ? m[2].split(':') : [m[2]], 'auto', true);
    else c.sh.setList(a, c.sh.getList(a) ?? [], 'auto', true);
  }
  return 0;
};

const random: BFn = (c) => {
  const a = c.args;
  if (a[0] === 'choice') {
    if (a.length < 2) {
      c.err('random: nothing to choose from\n');
      return 2;
    }
    c.out(a[1 + Math.floor(Math.random() * (a.length - 1))] + '\n');
    return 0;
  }
  let lo = 0;
  let hi = 32767;
  if (a.length === 2) [lo, hi] = a.map(Number);
  if (a.length === 3) [lo, , hi] = a.map(Number);
  if (hi <= lo) {
    c.err('random: END must be greater than START\n');
    return 2;
  }
  c.out(lo + Math.floor(Math.random() * (hi - lo + 1)) + '\n');
  return 0;
};

/** fish `test`: like POSIX test, with fish error text for `==` */
const test: BFn = (c) => {
  const args = c.name === '[' ? c.args.slice(0, -1) : c.args;
  if (c.name === '[' && c.args[c.args.length - 1] !== ']') {
    c.err('[: the last argument must be \']\'\n');
    return 2;
  }
  const bad = args.indexOf('==');
  if (bad >= 0) {
    const line = args.join(' ');
    const col = args.slice(0, bad).join(' ').length + (bad ? 1 : 0);
    c.err(`test: unexpected argument at index ${bad + 1}: '=='\n${line}\n${' '.repeat(col)}^\n`);
    return 1;
  }
  return viaRegistry('test')({ ...c, args });
};

export const FISH_BUILTINS: Record<string, BFn> = {
  funcsave,
  set,
  echo,
  cd,
  prevd,
  dirh,
  math,
  string,
  functions,
  abbr,
  alias,
  type,
  command,
  builtin,
  status,
  exit,
  return: ret,
  break: loopCtl(false),
  continue: loopCtl(true),
  count,
  contains,
  read,
  set_color,
  isatty,
  history,
  help,
  source,
  eval: evalB,
  export: exportB,
  random,
  test,
  '[': test,
  printf: viaRegistry('printf'),
  pwd: viaRegistry('pwd'),
  true: () => 0,
  false: () => 1,
};

export type { FishShell };
