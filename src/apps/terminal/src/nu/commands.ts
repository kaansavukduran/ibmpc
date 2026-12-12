// Nushell built-in commands (the subset the lessons and free practice use).
import type { IO } from '../shell/shell';
import type { NuShell } from './shell';
import type { Elem, Span } from './parse';
import { NuVal, NOTHING, int, float, str, bool, list, rec, fsize, toText, toNuon, toJson, fromJs, typeName, items, equal, compare, isTable, tableColumns, display, floatText, filesizeText } from './value';

export interface NuCtx {
  sh: NuShell;
  input: NuVal;
  pos: NuVal[];
  posSpans: Span[];
  flags: Map<string, NuVal | true>;
  flagSpans: Map<string, Span>;
  span: Span;
  callSpan: Span;
  io: IO;
  toTerm: boolean;
  el: Extract<Elem, { k: 'cmd' }>;
}

type Cmd = (c: NuCtx) => NuVal | Promise<NuVal>;

// lazy import: shell.ts imports this file
const err = async (code: string, msg: string, labels: { span: Span; text: string }[], help?: string): Promise<never> => {
  const { NuError } = await import('./shell');
  throw new NuError(code, msg, labels, help);
};
let NuErrorClass: any;
function fail(code: string, msg: string, labels: { span: Span; text: string }[], help?: string): never {
  throw new NuErrorClass(code, msg, labels, help);
}
export function bindError(cls: any) {
  NuErrorClass = cls;
}
void err;

const flag = (c: NuCtx, ...names: string[]) => names.some((n) => c.flags.has(n));
const flagVal = (c: NuCtx, ...names: string[]): NuVal | undefined => {
  for (const n of names) {
    const v = c.flags.get(n);
    if (v && v !== true) return v;
  }
  return undefined;
};

function needList(c: NuCtx): NuVal[] {
  const a = items(c.input);
  if (a) return a;
  if (c.input.t === 'nothing') fail('nu::shell::pipeline_mismatch', 'Pipeline empty.', [{ span: c.span, text: 'no input value was piped in' }]);
  fail('nu::shell::only_supports_this_input_type', 'Input type not supported.', [{ span: c.span, text: `only list, binary, raw data or range input data is supported` }]);
}

function posInt(c: NuCtx, i: number, def: number): number {
  const v = c.pos[i];
  if (!v) return def;
  if (v.t !== 'int') fail('nu::shell::cant_convert', 'Can\'t convert to int.', [{ span: c.posSpans[i], text: `can't convert ${typeName(v)} to int` }]);
  return v.v;
}

function cellPath(c: NuCtx, v: NuVal, key: NuVal, span: Span): NuVal {
  const keys = key.t === 'string' ? key.v.split('.').map((k) => (/^\d+$/.test(k) ? Number(k) : k)) : key.t === 'int' ? [key.v] : [toText(key)];
  let cur = v;
  let s = span.s;
  for (const k of keys) {
    const len = String(k).length;
    cur = c.sh.getPath(cur, { key: k, optional: false, span: { s, e: s + len } }, c.span);
    s += len + 1;
  }
  return cur;
}

const strIn = (c: NuCtx, f: (s: string) => NuVal): NuVal => {
  const map = (v: NuVal): NuVal => {
    if (v.t === 'string') return f(v.v);
    const a = items(v);
    if (a) return list(a.map(map));
    return fail('nu::shell::only_supports_this_input_type', 'Input type not supported.', [{ span: c.span, text: `only string input data is supported` }]);
  };
  return map(c.input);
};

function lsEntry(c: NuCtx, path: string, name: string, long: boolean): NuVal {
  const n = c.sh.fs.lookup(path, false)!;
  const t = n.type === 'dir' ? 'dir' : n.type === 'link' ? 'symlink' : 'file';
  const size = n.type === 'dir' ? 4096 : n.type === 'link' ? (n.target ?? '').length : [...new TextEncoder().encode(n.content ?? '')].length;
  const fields: [string, NuVal][] = [
    ['name', str(name)],
    ['type', str(t)],
  ];
  if (long) {
    if (t === 'symlink') fields.push(['target', str(n.target ?? '')]);
    const m = n.mode;
    const bits = (x: number) => `${x & 4 ? 'r' : '-'}${x & 2 ? 'w' : '-'}${x & 1 ? 'x' : '-'}`;
    fields.push(['readonly', bool(!(m & 0o200))], ['mode', str(bits(m >> 6) + bits(m >> 3) + bits(m))], ['num_links', int(n.type === 'dir' ? 2 + [...(n.children?.values() ?? [])].filter((x) => x.type === 'dir').length : 1)], ['inode', int(1000 + name.length * 7)], ['user', str(n.owner)], ['group', str(n.group)]);
  }
  fields.push(['size', fsize(size)], ['modified', { t: 'date', v: n.mtime }]);
  if (long) fields.push(['accessed', { t: 'date', v: n.mtime }], ['created', { t: 'date', v: n.mtime }]);
  return rec(fields);
}

function parseCsv(text: string, sep = ','): NuVal {
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = '';
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"' && text[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') q = false;
      else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === sep) {
      row.push(cur);
      cur = '';
    } else if (ch === '\n') {
      row.push(cur);
      rows.push(row);
      row = [];
      cur = '';
    } else if (ch !== '\r') cur += ch;
  }
  if (cur || row.length) {
    row.push(cur);
    rows.push(row);
  }
  const [head, ...body] = rows;
  if (!head) return list([]);
  const conv = (s: string): NuVal => {
    if (/^-?\d+$/.test(s)) return int(Number(s));
    if (/^-?\d*\.\d+$/.test(s)) return float(Number(s));
    if (s === 'true' || s === 'false') return bool(s === 'true');
    return str(s);
  };
  return list(body.filter((r) => r.length > 1 || r[0] !== '').map((r) => rec(head.map((h, i) => [h, conv(r[i] ?? '')] as [string, NuVal]))));
}

function toCsv(v: NuVal, sep = ','): string {
  const rows = items(v) ?? [v];
  const cols = tableColumns(rows);
  const cell = (x: NuVal | undefined) => {
    const t = x ? toText(x) : '';
    return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
  };
  return [cols.join(sep), ...rows.map((r) => cols.map((k) => cell((r as any).v?.get(k))).join(sep))].join('\n') + '\n';
}

function fromJsonText(c: NuCtx, text: string): NuVal {
  try {
    return fromJs(JSON.parse(text));
  } catch (e) {
    return fail('nu::shell::cant_convert', "Can't convert to structured data.", [{ span: c.span, text: `error parsing JSON text: ${(e as Error).message}` }]);
  }
}

function openFile(c: NuCtx, p: string, raw: boolean, span: Span): NuVal {
  const sh = c.sh;
  const abs = sh.abs(p.replace(/^~(?=\/|$)/, sh.opt.home));
  const node = sh.fs.lookup(abs);
  if (!node) fail('nu::shell::io::file_not_found', 'I/O error', [{ span, text: 'File not found' }], `'${abs}' does not exist`);
  if (node.type === 'dir') fail('nu::shell::io::is_a_directory', 'I/O error', [{ span, text: 'Is a directory' }], `'${abs}' is a directory`);
  const text = node.content ?? '';
  if (raw) return str(text);
  const ext = p.split('.').pop()!.toLowerCase();
  if (ext === 'json') return fromJsonText(c, text);
  if (ext === 'csv') return parseCsv(text);
  if (ext === 'tsv') return parseCsv(text, '\t');
  if (ext === 'nuon') return fromJsonText(c, text);
  return str(text);
}

async function each(c: NuCtx, f: (v: NuVal, i: number) => Promise<NuVal>): Promise<NuVal[]> {
  const a = items(c.input) ?? [c.input];
  const out: NuVal[] = [];
  for (let i = 0; i < a.length; i++) out.push(await f(a[i], i));
  return out;
}

const mathFn = (f: (xs: number[]) => number, keepInt = true): Cmd => (c) => {
  const a = needList(c);
  if (!a.length) fail('nu::shell::unsupported_input', 'Unsupported input', [{ span: c.span, text: 'Empty input' }]);
  const nums = a.map((x) => {
    if (x.t === 'int' || x.t === 'float' || x.t === 'filesize' || x.t === 'duration') return x.v;
    return fail('nu::shell::unsupported_input', 'Unsupported input', [{ span: c.span, text: `only numeric values are supported, found ${typeName(x)}` }]);
  });
  const r = f(nums);
  if (a.every((x) => x.t === 'filesize')) return fsize(r);
  return keepInt && a.every((x) => x.t === 'int') && Number.isInteger(r) ? int(r) : float(r);
};

const HELP: Record<string, string> = {
  ls: 'List the filenames, sizes, and modification times of items in a directory.',
  cd: 'Change directory.',
  where: 'Filter values of an input list based on a condition.',
  select: 'Select only these columns or rows from the input. Opposite of `reject`.',
  get: 'Extract data using a cell path.',
  'sort-by': 'Sort by the given cell path or closure.',
  open: 'Load a file into a cell, converting to table if possible (avoid by appending \'--raw\').',
  save: 'Save a file.',
  each: 'Run a closure on each row of the input list, creating a new list with the results.',
  first: 'Return only the first several rows of the input. Counterpart of `last`. Opposite of `skip`.',
  length: 'Count the number of items in an input list, rows in a table, or bytes in binary data.',
  describe: 'Describe the type and structure of the value(s) piped in.',
  echo: 'Returns its arguments, ignoring the piped-in value.',
  print: 'Print the given values to stdout.',
  help: 'Display help information about different parts of Nushell.',
};

export const NU_COMMANDS: Record<string, Cmd> = {
  // ------------------------------------------------------------ file system
  ls: (c) => {
    const sh = c.sh;
    const all = flag(c, 'a', 'all');
    const long = flag(c, 'l', 'long');
    const pats = c.pos.length ? c.pos.map(toText) : ['.'];
    const out: NuVal[] = [];
    pats.forEach((p, i) => {
      const expanded = p.replace(/^~(?=\/|$)/, sh.opt.home);
      if (/[*?]/.test(expanded)) {
        const names = sh.globNames(expanded);
        if (!names.length) fail('nu::shell::io::not_found', 'I/O error', [{ span: c.posSpans[i], text: 'Pattern, file or folder not found' }], `no matches found for '${p}'`);
        for (const n of names) out.push(lsEntry(c, sh.abs(n), n, long));
        return;
      }
      const abs = sh.abs(expanded);
      const node = sh.fs.lookup(abs);
      if (!node) fail('nu::shell::io::not_found', 'I/O error', [{ span: c.posSpans[i] ?? c.span, text: 'Not found' }], `'${abs}' does not exist`);
      if (node.type !== 'dir') {
        out.push(lsEntry(c, abs, p, long));
        return;
      }
      const prefix = p === '.' ? '' : p.replace(/\/$/, '') + '/';
      const names = [...node.children!.keys()].filter((n) => all || !n.startsWith('.')).sort();
      for (const n of names) out.push(lsEntry(c, abs === '/' ? '/' + n : abs + '/' + n, prefix + n, long));
    });
    return list(out);
  },
  cd: (c) => {
    const sh = c.sh;
    const arg = c.pos[0] ? toText(c.pos[0]) : '~';
    let target = arg === '-' ? sh.oldpwd || sh.cwd : arg.replace(/^~(?=\/|$)/, sh.opt.home);
    target = sh.abs(target);
    const node = sh.fs.lookup(target);
    if (!node) fail('nu::shell::io::directory_not_found', 'I/O error', [{ span: c.posSpans[0] ?? c.span, text: 'Directory not found' }], `'${target}' does not exist`);
    if (node.type !== 'dir') fail('nu::shell::io::not_a_directory', 'I/O error', [{ span: c.posSpans[0], text: 'Is not a directory' }], `'${target}' is not a directory`);
    sh.oldpwd = sh.cwd;
    sh.cwd = target;
    sh.setEnv('PWD', str(target));
    sh.setEnv('OLDPWD', str(sh.oldpwd));
    return NOTHING;
  },
  pwd: (c) => str(c.sh.cwd),
  mkdir: (c) => {
    for (let i = 0; i < c.pos.length; i++) {
      const abs = c.sh.abs(toText(c.pos[i]));
      if (c.sh.fs.lookup(abs)?.type === 'dir') continue;
      c.sh.fs.mkdir(abs, true);
    }
    return NOTHING;
  },
  touch: (c) => {
    for (const p of c.pos) c.sh.fs.touch(c.sh.abs(toText(p)));
    return NOTHING;
  },
  rm: (c) => {
    c.pos.forEach((p, i) => {
      const t = toText(p);
      const names = /[*?]/.test(t) ? c.sh.globNames(t) : [t];
      for (const n of names) {
        const abs = c.sh.abs(n);
        const node = c.sh.fs.lookup(abs, false);
        if (!node) fail('nu::shell::io::not_found', 'I/O error', [{ span: c.posSpans[i], text: 'Not found' }], `'${abs}' does not exist`);
        if (node.type === 'dir' && !flag(c, 'r', 'recursive') && node.children!.size)
          fail('nu::shell::io::directory_not_empty', 'I/O error', [{ span: c.posSpans[i], text: 'Directory not empty' }], `'${abs}' is not empty; use \`rm -r\``);
        c.sh.fs.remove(abs, true);
      }
    });
    return NOTHING;
  },
  cp: (c) => {
    // a missing path is a parse error in Nushell, not an I/O error
    if (c.pos.length < 2)
      fail('nu::parser::missing_positional', 'Missing required positional argument.', [{ span: { s: c.callSpan.e, e: c.callSpan.e + 1 }, text: c.pos.length ? 'missing destination' : 'missing source' }], 'Usage: cp {flags} <source> <destination>');
    const [a, b] = c.pos.map(toText);
    // a wildcard in the source: each match goes into the target folder
    const names = /[*?]/.test(a) ? c.sh.globNames(a) : [a];
    if (!names.length) fail('nu::shell::io::not_found', 'I/O error', [{ span: c.posSpans[0], text: 'Not found' }], `No matches found for '${a}'`);
    const into = c.sh.fs.lookup(c.sh.abs(b))?.type === 'dir';
    if (names.length > 1 && !into) fail('nu::shell::io::not_a_directory', 'I/O error', [{ span: c.posSpans[1], text: 'Not a directory' }], `'${c.sh.abs(b)}' is not a directory`);
    for (const n of names) {
      const src = c.sh.abs(n);
      if (!c.sh.fs.lookup(src)) fail('nu::shell::io::not_found', 'I/O error', [{ span: c.posSpans[0], text: 'Not found' }], `'${src}' does not exist`);
      const dst = into ? c.sh.abs(b) + '/' + n.split('/').pop() : c.sh.abs(b);
      if (c.sh.fs.lookup(src)?.type === 'dir' && !flag(c, 'r', 'recursive')) fail('nu::shell::io::is_a_directory', 'I/O error', [{ span: c.posSpans[0], text: 'Is a directory' }], 'use `cp -r` to copy a folder');
      c.sh.fs.copy(src, dst);
    }
    return NOTHING;
  },
  mv: (c) => {
    // a missing path is a parse error in Nushell, not an I/O error
    if (c.pos.length < 2)
      fail('nu::parser::missing_positional', 'Missing required positional argument.', [{ span: { s: c.callSpan.e, e: c.callSpan.e + 1 }, text: c.pos.length ? 'missing destination' : 'missing source' }], 'Usage: mv {flags} <source> <destination>');
    const [a, b] = c.pos.map(toText);
    // a wildcard in the source: each match goes into the target folder
    const names = /[*?]/.test(a) ? c.sh.globNames(a) : [a];
    if (!names.length) fail('nu::shell::io::not_found', 'I/O error', [{ span: c.posSpans[0], text: 'Not found' }], `No matches found for '${a}'`);
    const into = c.sh.fs.lookup(c.sh.abs(b))?.type === 'dir';
    if (names.length > 1 && !into) fail('nu::shell::io::not_a_directory', 'I/O error', [{ span: c.posSpans[1], text: 'Not a directory' }], `'${c.sh.abs(b)}' is not a directory`);
    for (const n of names) {
      const src = c.sh.abs(n);
      if (!c.sh.fs.lookup(src, false)) fail('nu::shell::io::not_found', 'I/O error', [{ span: c.posSpans[0], text: 'Not found' }], `'${src}' does not exist`);
      const dst = into ? c.sh.abs(b) + '/' + n.split('/').pop() : c.sh.abs(b);
      c.sh.fs.move(src, dst);
    }
    return NOTHING;
  },
  open: (c) => {
    if (!c.pos.length) fail('nu::parser::missing_positional', 'Missing required positional argument.', [{ span: { s: c.callSpan.e, e: c.callSpan.e + 1 }, text: 'missing filename' }], 'Usage: open {flags} ...(files)');
    const vals = c.pos.map((p, i) => openFile(c, toText(p), flag(c, 'r', 'raw'), c.posSpans[i]));
    return vals.length === 1 ? vals[0] : list(vals);
  },
  save: (c) => {
    const p = toText(c.pos[0] ?? NOTHING);
    const abs = c.sh.abs(p);
    const exists = c.sh.fs.lookup(abs);
    const append = flag(c, 'a', 'append');
    if (exists && !flag(c, 'f', 'force') && !append) fail('nu::shell::io::already_exists', 'I/O error', [{ span: c.posSpans[0], text: 'Already exists' }], `'${abs}' already exists; use \`save -f\` to overwrite`);
    const ext = p.split('.').pop()!.toLowerCase();
    const v = c.input;
    let text: string;
    if (v.t === 'string') text = v.v;
    else if (ext === 'json') text = toJson(v) + '\n';
    else if (ext === 'csv') text = toCsv(v);
    else if (ext === 'nuon') text = toNuon(v) + '\n';
    else if (v.t === 'list' && !isTable(v)) text = v.v.map(toText).join('\n') + '\n';
    else text = toText(v);
    c.sh.fs.writeFile(abs, text, append);
    return NOTHING;
  },
  glob: (c) => list(c.sh.globNames(toText(c.pos[0] ?? str('*'))).map((n) => str(c.sh.abs(n)))),
  ps: () => {
    const procs: [number, number, string, string, string, number, number][] = [
      [1, 0, 'systemd', 'root', 'Sleeping', 0, 12.4e6],
      [612, 1, 'NetworkManager', 'root', 'Sleeping', 0.1, 19.8e6],
      [1201, 1, 'gnome-shell', 'kaan', 'Sleeping', 2.3, 310.5e6],
      [1888, 1201, 'gnome-terminal-server', 'kaan', 'Sleeping', 0.4, 61.2e6],
      [2051, 1888, 'nu', 'kaan', 'Running', 0.8, 42.1e6],
    ];
    return list(procs.map(([pid, ppid, name, user, status, cpu, mem]) => rec({ pid: int(pid), ppid: int(ppid), name: str(name), status: str(status), cpu: float(cpu), mem: fsize(mem), virtual: fsize(mem * 6) })));
  },
  'sys host': (c) => rec({ name: str('Ubuntu'), os_version: str('24.04'), long_os_version: str('Linux (Ubuntu 24.04)'), kernel_version: str('6.8.0-88-generic'), hostname: str(c.sh.opt.host), uptime: { t: 'duration', v: 3 * 36e11 + 12 * 6e10 } }),
  which: (c) => {
    const out: NuVal[] = [];
    for (const p of c.pos) {
      const n = toText(p);
      if (c.sh.defs.has(n)) out.push(rec({ command: str(n), path: str(''), type: str('custom') }));
      else if (NU_COMMANDS[n]) out.push(rec({ command: str(n), path: str(''), type: str('built-in') }));
      else {
        const r = c.sh.resolveCommand(n);
        if (r && r.kind === 'script') out.push(rec({ command: str(n), path: str(r.path), type: str('external') }));
      }
    }
    return list(out);
  },
  // ------------------------------------------------------------ filters
  get: (c) => {
    if (!c.pos.length) fail('nu::parser::missing_positional', 'Missing required positional argument.', [{ span: { s: c.callSpan.e, e: c.callSpan.e + 1 }, text: 'missing cell_path' }], 'Usage: get {flags} <cell_path> ...(rest)');
    const vals = c.pos.map((k, i) => cellPath(c, c.input, k, c.posSpans[i]));
    return vals.length === 1 ? vals[0] : list(vals);
  },
  select: (c) => {
    const keys = c.pos.map((k) => (k.t === 'int' ? k.v : toText(k)));
    const pick = (r: NuVal, i: number): NuVal => {
      if (r.t !== 'record') return r;
      const m: [string, NuVal][] = [];
      keys.forEach((k, j) => {
        const v = r.v.get(String(k));
        if (v === undefined) fail('nu::shell::column_not_found', `Cannot find column '${k}'`, [{ span: c.posSpans[j], text: `column '${k}' is missing in one or more values` }], `If some rows have this column, try using '${k}?' for optional access, or pre-fill using the \`default\` command`);
        m.push([String(k), v]);
      });
      void i;
      return rec(m);
    };
    if (c.input.t === 'record') return pick(c.input, 0);
    const a = needList(c);
    if (keys.every((k) => typeof k === 'number')) return list(keys.map((k) => a[k as number]).filter(Boolean));
    return list(a.map(pick));
  },
  reject: (c) => {
    const keys = c.pos.map(toText);
    const drop = (r: NuVal) => (r.t === 'record' ? rec([...r.v].filter(([k]) => !keys.includes(k))) : r);
    if (c.input.t === 'record') return drop(c.input);
    return list(needList(c).map(drop));
  },
  where: async (c) => {
    const a = needList(c);
    const arg = c.el.args.find((x) => x.k === 'pos');
    if (!arg || arg.k !== 'pos') return fail('nu::parser::missing_positional', 'Missing required positional argument.', [{ span: { s: c.callSpan.e, e: c.callSpan.e + 1 }, text: 'missing condition' }], 'Usage: where <condition>');
    const out: NuVal[] = [];
    for (const row of a) {
      let v: NuVal;
      if (c.pos[0]?.t === 'closure') v = await c.sh.callClosure(c.pos[0], [row], row, c.io);
      else {
        c.sh.scopes.push(new Map([['it', { v: row, mut: false }], ['in', { v: row, mut: false }]]));
        try {
          v = await c.sh.evalExpr(arg.e, c.io, true);
        } finally {
          c.sh.scopes.pop();
        }
      }
      if (v.t === 'bool' && v.v) out.push(row);
    }
    return list(out);
  },
  filter: async (c) => {
    const a = needList(c);
    const out: NuVal[] = [];
    for (const row of a) {
      const v = await c.sh.callClosure(c.pos[0], [row], row, c.io);
      if (v.t === 'bool' && v.v) out.push(row);
    }
    return list(out);
  },
  each: async (c) => {
    if (c.pos[0]?.t !== 'closure') fail('nu::parser::missing_positional', 'Missing required positional argument.', [{ span: { s: c.callSpan.e, e: c.callSpan.e + 1 }, text: 'missing closure' }], 'Usage: each {flags} <closure>');
    if (c.input.t === 'record') return c.sh.callClosure(c.pos[0], [c.input], c.input, c.io);
    const out = await each(c, (v) => c.sh.callClosure(c.pos[0], [v], v, c.io));
    return list(out.filter((x) => x.t !== 'nothing'));
  },
  'par-each': async (c) => NU_COMMANDS.each(c),
  reduce: async (c) => {
    const a = needList(c);
    const fold = flagVal(c, 'fold', 'f');
    let acc = fold ?? a[0];
    for (const v of fold ? a : a.slice(1)) acc = await c.sh.callClosure(c.pos[0], [v, acc], v, c.io);
    return acc;
  },
  sort: (c) => {
    const a = [...needList(c)].sort(compare);
    return list(flag(c, 'r', 'reverse') ? a.reverse() : a);
  },
  'sort-by': async (c) => {
    const a = needList(c);
    const keyed: { k: NuVal[]; v: NuVal }[] = [];
    for (const v of a) {
      const k: NuVal[] = [];
      for (let i = 0; i < c.pos.length; i++) k.push(c.pos[i].t === 'closure' ? await c.sh.callClosure(c.pos[i], [v], v, c.io) : cellPath(c, v, c.pos[i], c.posSpans[i]));
      keyed.push({ k, v });
    }
    keyed.sort((x, y) => {
      for (let i = 0; i < x.k.length; i++) {
        const d = compare(x.k[i], y.k[i]);
        if (d) return d;
      }
      return 0;
    });
    const out = keyed.map((x) => x.v);
    return list(flag(c, 'r', 'reverse') ? out.reverse() : out);
  },
  reverse: (c) => list([...needList(c)].reverse()),
  first: (c) => {
    if (c.input.t === 'string') return str(c.input.v.slice(0, posInt(c, 0, 1)));
    const a = needList(c);
    if (!c.pos.length) {
      if (!a.length) fail('nu::shell::access_empty_content', 'Cannot access empty content.', [{ span: c.span, text: 'empty content' }]);
      return a[0];
    }
    return list(a.slice(0, posInt(c, 0, 1)));
  },
  last: (c) => {
    const a = needList(c);
    if (!c.pos.length) {
      if (!a.length) fail('nu::shell::access_empty_content', 'Cannot access empty content.', [{ span: c.span, text: 'empty content' }]);
      return a[a.length - 1];
    }
    const n = posInt(c, 0, 1);
    return list(a.slice(Math.max(0, a.length - n)));
  },
  skip: (c) => list(needList(c).slice(posInt(c, 0, 1))),
  take: (c) => list(needList(c).slice(0, posInt(c, 0, 1))),
  length: (c) => {
    if (c.input.t === 'record') fail('nu::shell::only_supports_this_input_type', 'Input type not supported.', [{ span: c.span, text: 'only list, binary, raw data or range input data is supported' }]);
    return int(needList(c).length);
  },
  uniq: (c) => {
    const out: NuVal[] = [];
    for (const v of needList(c)) if (!out.some((x) => equal(x, v))) out.push(v);
    return list(out);
  },
  append: (c) => {
    const add = c.pos.flatMap((p) => items(p) ?? [p]);
    return list([...(items(c.input) ?? (c.input.t === 'nothing' ? [] : [c.input])), ...add]);
  },
  prepend: (c) => {
    const add = c.pos.flatMap((p) => items(p) ?? [p]);
    return list([...add, ...(items(c.input) ?? (c.input.t === 'nothing' ? [] : [c.input]))]);
  },
  flatten: (c) => list(needList(c).flatMap((v) => items(v) ?? [v])),
  compact: (c) => list(needList(c).filter((v) => v.t !== 'nothing')),
  enumerate: (c) => list(needList(c).map((v, i) => rec({ index: int(i), item: v }))),
  insert: (c) => {
    const k = c.pos[0];
    const v = c.pos[1] ?? NOTHING;
    if (c.input.t === 'record') {
      const key = toText(k);
      if (c.input.v.has(key)) fail('nu::shell::column_already_exists', 'Column already exists', [{ span: c.posSpans[0], text: 'column already exists' }]);
      return rec([...c.input.v, [key, v]]);
    }
    const a = needList(c);
    if (k.t === 'int') return list([...a.slice(0, k.v), v, ...a.slice(k.v)]);
    return list(a.map((r) => (r.t === 'record' ? rec([...r.v, [toText(k), v]]) : r)));
  },
  update: async (c) => {
    const k = c.pos[0];
    const f = async (old: NuVal, row: NuVal) => (c.pos[1]?.t === 'closure' ? c.sh.callClosure(c.pos[1], [row], old, c.io) : c.pos[1] ?? NOTHING);
    if (c.input.t === 'record') {
      const key = toText(k);
      if (!c.input.v.has(key)) fail('nu::shell::column_not_found', `Cannot find column '${key}'`, [{ span: c.posSpans[0], text: `column '${key}' is missing in one or more values` }]);
      const m = new Map(c.input.v);
      m.set(key, await f(m.get(key)!, c.input));
      return { t: 'record', v: m };
    }
    const a = needList(c);
    if (k.t === 'int') {
      const b = [...a];
      b[k.v] = await f(b[k.v], b[k.v]);
      return list(b);
    }
    const out: NuVal[] = [];
    for (const r of a) {
      if (r.t !== 'record') out.push(r);
      else {
        const m = new Map(r.v);
        m.set(toText(k), await f(m.get(toText(k)) ?? NOTHING, r));
        out.push({ t: 'record', v: m });
      }
    }
    return list(out);
  },
  upsert: async (c) => {
    const key = toText(c.pos[0]);
    const up = (r: NuVal) => {
      if (r.t !== 'record') return r;
      const m = new Map(r.v);
      m.set(key, c.pos[1] ?? NOTHING);
      return { t: 'record', v: m } as NuVal;
    };
    return c.input.t === 'record' ? up(c.input) : list(needList(c).map(up));
  },
  rename: (c) => {
    const names = c.pos.map(toText);
    const ren = (r: NuVal) => (r.t === 'record' ? rec([...r.v].map(([k, v], i) => [names[i] ?? k, v] as [string, NuVal])) : r);
    return c.input.t === 'record' ? ren(c.input) : list(needList(c).map(ren));
  },
  columns: (c) => list((c.input.t === 'record' ? [...c.input.v.keys()] : tableColumns(needList(c))).map(str)),
  values: (c) => (c.input.t === 'record' ? list([...c.input.v.values()]) : list(tableColumns(needList(c)).map((k) => list(needList(c).map((r) => (r as any).v.get(k) ?? NOTHING))))),
  transpose: (c) => {
    if (c.input.t === 'record') return list([...c.input.v].map(([k, v]) => rec({ column0: str(k), column1: v })));
    return c.input;
  },
  'group-by': async (c) => {
    const groups = new Map<string, NuVal[]>();
    for (const r of needList(c)) {
      const k = c.pos[0]?.t === 'closure' ? toText(await c.sh.callClosure(c.pos[0], [r], r, c.io)) : toText(cellPath(c, r, c.pos[0], c.posSpans[0]));
      groups.set(k, [...(groups.get(k) ?? []), r]);
    }
    return rec([...groups].map(([k, v]) => [k, list(v)] as [string, NuVal]));
  },
  wrap: (c) => {
    const k = toText(c.pos[0]);
    const a = items(c.input);
    return a ? list(a.map((v) => rec({ [k]: v }))) : rec({ [k]: c.input });
  },
  'is-empty': (c) => bool(c.input.t === 'nothing' || (c.input.t === 'string' && !c.input.v) || (items(c.input)?.length === 0) || (c.input.t === 'record' && !c.input.v.size)),
  'is-not-empty': (c) => bool(!(NU_COMMANDS['is-empty'](c) as any).v),
  default: (c) => (c.input.t === 'nothing' ? c.pos[0] : c.input),
  any: async (c) => {
    for (const v of needList(c)) if ((await c.sh.callClosure(c.pos[0], [v], v, c.io)) .t === 'bool' && (await c.sh.callClosure(c.pos[0], [v], v, c.io) as any).v) return bool(true);
    return bool(false);
  },
  all: async (c) => {
    for (const v of needList(c)) if (!((await c.sh.callClosure(c.pos[0], [v], v, c.io)) as any).v) return bool(false);
    return bool(true);
  },
  find: (c) => {
    const term = toText(c.pos[0] ?? str('')).toLowerCase();
    return list(needList(c).filter((v) => toText(v).toLowerCase().includes(term)));
  },
  range: (c) => {
    const r = c.pos[0];
    const a = needList(c);
    if (r?.t === 'range') return list(a.slice(r.from, r.to + 1));
    return list(a);
  },
  zip: (c) => {
    const a = needList(c);
    const b = items(c.pos[0]) ?? [];
    return list(a.slice(0, Math.min(a.length, b.length)).map((x, i) => list([x, b[i]])));
  },
  items: async (c) => {
    if (c.input.t !== 'record') return NOTHING;
    const out: NuVal[] = [];
    for (const [k, v] of c.input.v) out.push(await c.sh.callClosure(c.pos[0], [str(k), v], v, c.io));
    return list(out);
  },
  // ------------------------------------------------------------ text
  lines: (c) => {
    const t = c.input.t === 'string' ? c.input.v : toText(c.input);
    const ls = t.split('\n');
    if (ls[ls.length - 1] === '') ls.pop();
    return list(ls.map(str));
  },
  'split row': (c) => strIn(c, (s) => list(s.split(toText(c.pos[0] ?? str(' '))).map(str))),
  'split chars': (c) => strIn(c, (s) => list([...s].map(str))),
  'split words': (c) => strIn(c, (s) => list(s.split(/[^\p{L}\p{N}']+/u).filter(Boolean).map(str))),
  'split column': (c) => strIn(c, (s) => list([rec(s.split(toText(c.pos[0])).map((x, i) => [`column${i}`, str(x)] as [string, NuVal]))])),
  'str upcase': (c) => strIn(c, (s) => str(s.toUpperCase())),
  'str downcase': (c) => strIn(c, (s) => str(s.toLowerCase())),
  'str capitalize': (c) => strIn(c, (s) => str(s.charAt(0).toUpperCase() + s.slice(1))),
  'str length': (c) => strIn(c, (s) => int([...s].length)),
  'str reverse': (c) => strIn(c, (s) => str([...s].reverse().join(''))),
  'str trim': (c) => strIn(c, (s) => str(c.pos[0] ? s.split(toText(c.pos[0])).filter((_, i, a) => !(i === 0 && a[0] === '') && !(i === a.length - 1 && a[i] === '')).join(toText(c.pos[0])) : flag(c, 'l', 'left') ? s.trimStart() : flag(c, 'r', 'right') ? s.trimEnd() : s.trim())),
  'str contains': (c) => strIn(c, (s) => bool(flag(c, 'i', 'ignore-case') ? s.toLowerCase().includes(toText(c.pos[0]).toLowerCase()) : s.includes(toText(c.pos[0])))),
  'str starts-with': (c) => strIn(c, (s) => bool(s.startsWith(toText(c.pos[0])))),
  'str ends-with': (c) => strIn(c, (s) => bool(s.endsWith(toText(c.pos[0])))),
  'str index-of': (c) => strIn(c, (s) => int(s.indexOf(toText(c.pos[0])))),
  'str replace': (c) =>
    strIn(c, (s) => {
      const [a, b] = [toText(c.pos[0]), toText(c.pos[1] ?? str(''))];
      if (flag(c, 'r', 'regex')) {
        const rx = new RegExp(a, flag(c, 'a', 'all') ? 'g' : '');
        return str(s.replace(rx, b.replace(/\$\{?(\d+)\}?/g, '$$$1')));
      }
      return str(flag(c, 'a', 'all') ? s.split(a).join(b) : s.replace(a, () => b));
    }),
  'str join': (c) => str(needList(c).map(toText).join(c.pos[0] ? toText(c.pos[0]) : '')),
  'str substring': (c) =>
    strIn(c, (s) => {
      const r = c.pos[0];
      if (r?.t === 'range') return str([...s].slice(r.from, r.to + 1).join(''));
      return str(s);
    }),
  'str snake-case': (c) => strIn(c, (s) => str(s.replace(/([a-z])([A-Z])/g, '$1_$2').replace(/[\s-]+/g, '_').toLowerCase())),
  'str kebab-case': (c) => strIn(c, (s) => str(s.replace(/([a-z])([A-Z])/g, '$1-$2').replace(/[\s_]+/g, '-').toLowerCase())),
  'str title-case': (c) => strIn(c, (s) => str(s.replace(/\b\w/g, (m) => m.toUpperCase()))),
  // ------------------------------------------------------------ math
  'math sum': mathFn((xs) => xs.reduce((a, b) => a + b, 0)),
  'math product': mathFn((xs) => xs.reduce((a, b) => a * b, 1)),
  'math avg': (c) => {
    const s = mathFn((xs) => xs.reduce((a, b) => a + b, 0) / xs.length, false)(c) as NuVal;
    const a = needList(c);
    return a.every((x) => x.t === 'filesize') ? s : s.t === 'float' ? s : float((s as any).v);
  },
  'math min': (c) => needList(c).reduce((a, b) => (compare(b, a) < 0 ? b : a)),
  'math max': (c) => needList(c).reduce((a, b) => (compare(b, a) > 0 ? b : a)),
  'math median': mathFn((xs) => {
    const s = [...xs].sort((a, b) => a - b);
    const m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }, false),
  'math round': (c) => {
    const p = flagVal(c, 'precision', 'p');
    const f = (v: NuVal): NuVal => {
      if (v.t !== 'int' && v.t !== 'float') return v;
      if (p && p.t === 'int') return float(Math.round(v.v * 10 ** p.v) / 10 ** p.v);
      return int(Math.round(v.v));
    };
    return items(c.input) ? list(items(c.input)!.map(f)) : f(c.input);
  },
  'math floor': (c) => (items(c.input) ? list(items(c.input)!.map((v) => int(Math.floor((v as any).v)))) : int(Math.floor((c.input as any).v))),
  'math ceil': (c) => (items(c.input) ? list(items(c.input)!.map((v) => int(Math.ceil((v as any).v)))) : int(Math.ceil((c.input as any).v))),
  'math abs': (c) => {
    const f = (v: NuVal): NuVal => (v.t === 'int' ? int(Math.abs(v.v)) : float(Math.abs((v as any).v)));
    return items(c.input) ? list(items(c.input)!.map(f)) : f(c.input);
  },
  'math sqrt': (c) => float(Math.sqrt((c.input as any).v)),
  // ------------------------------------------------------------ conversions
  'into int': (c) => {
    const f = (v: NuVal): NuVal => {
      if (v.t === 'int') return v;
      if (v.t === 'float' || v.t === 'filesize' || v.t === 'duration') return int(Math.trunc(v.v));
      if (v.t === 'bool') return int(v.v ? 1 : 0);
      if (v.t === 'string' && /^\s*-?\d+\s*$/.test(v.v)) return int(Number(v.v));
      return fail('nu::shell::cant_convert', "Can't convert to int.", [{ span: c.span, text: `can't convert ${typeName(v)} to int` }]);
    };
    return items(c.input) ? list(items(c.input)!.map(f)) : f(c.input);
  },
  'into float': (c) => {
    const f = (v: NuVal): NuVal => (v.t === 'string' ? float(Number(v.v)) : float((v as any).v));
    return items(c.input) ? list(items(c.input)!.map(f)) : f(c.input);
  },
  'into string': (c) => (items(c.input) ? list(items(c.input)!.map((v) => str(toText(v)))) : str(toText(c.input))),
  'into bool': (c) => bool(c.input.t === 'string' ? c.input.v === 'true' : !!(c.input as any).v),
  'into filesize': (c) => fsize(c.input.t === 'string' ? Number(c.input.v) : (c.input as any).v),
  'to json': (c) => {
    const ind = flagVal(c, 'indent', 'i');
    return str(toJson(c.input, flag(c, 'r', 'raw'), ind && ind.t === 'int' ? ind.v : 2));
  },
  'to nuon': (c) => str(toNuon(c.input)),
  'to csv': (c) => str(toCsv(c.input)),
  'to tsv': (c) => str(toCsv(c.input, '\t')),
  'to text': (c) => str((items(c.input) ?? [c.input]).map(toText).join('\n') + (items(c.input) ? '\n' : '')),
  'to md': (c) => {
    const rows = items(c.input) ?? [];
    const cols = tableColumns(rows);
    return str([`|${cols.join('|')}|`, `|${cols.map(() => '-').join('|')}|`, ...rows.map((r) => `|${cols.map((k) => toText((r as any).v.get(k) ?? NOTHING)).join('|')}|`)].join('\n'));
  },
  'from json': (c) => fromJsonText(c, toText(c.input)),
  'from nuon': (c) => fromJsonText(c, toText(c.input)),
  'from csv': (c) => parseCsv(toText(c.input)),
  'from tsv': (c) => parseCsv(toText(c.input), '\t'),
  describe: (c) => str(typeName(c.input)),
  // ------------------------------------------------------------ paths
  'path exists': (c) => strIn(c, (s) => bool(!!c.sh.fs.lookup(c.sh.abs(s.replace(/^~(?=\/|$)/, c.sh.opt.home))))),
  'path basename': (c) => strIn(c, (s) => str(s.replace(/\/+$/, '').split('/').pop() ?? '')),
  'path dirname': (c) => strIn(c, (s) => str(s.replace(/\/+$/, '').split('/').slice(0, -1).join('/') || (s.startsWith('/') ? '/' : ''))),
  'path extension': (c) => strIn(c, (s) => str(/\.([^./]+)$/.exec(s)?.[1] ?? '')),
  'path join': (c) => strIn(c, (s) => str([s, ...c.pos.map(toText)].join('/').replace(/\/+/g, '/'))),
  'path expand': (c) => strIn(c, (s) => str(c.sh.abs(s.replace(/^~(?=\/|$)/, c.sh.opt.home)))),
  'path type': (c) => strIn(c, (s) => {
    const n = c.sh.fs.lookup(c.sh.abs(s), false);
    return n ? str(n.type === 'link' ? 'symlink' : n.type) : NOTHING;
  }),
  // ------------------------------------------------------------ values and output
  echo: (c) => (c.pos.length === 1 ? c.pos[0] : c.pos.length ? list(c.pos) : NOTHING),
  print: (c) => {
    const nl = !flag(c, 'n', 'no-newline');
    const vals = c.pos.length ? c.pos : c.input.t === 'nothing' ? [] : [c.input];
    for (const v of vals) {
      const t = v.t === 'list' || v.t === 'record' ? display(v, { width: c.sh.width, color: c.io.isTTY }) : toText(v) + (nl ? '\n' : '');
      (flag(c, 'e', 'stderr') ? c.io.err : c.io.out)(t);
    }
    return NOTHING;
  },
  table: (c) => {
    const t = display(c.input, { width: c.sh.width, color: c.io.isTTY });
    return str(t.replace(/\n$/, ''));
  },
  ignore: () => NOTHING,
  seq: (c) => {
    const nums = c.pos.map((p) => (p as any).v as number);
    let [a, step, b] = nums.length >= 3 ? [nums[0], nums[1], nums[nums.length - 1]] : nums.length === 2 ? [nums[0], 1, nums[1]] : [nums[0], 1, nums[0]];
    if (step === 0) fail('nu::shell::incorrect_value', 'Incorrect value.', [{ span: c.span, text: 'increment cannot be 0' }]);
    const out: NuVal[] = [];
    const isF = c.pos.some((p) => p.t === 'float');
    for (let k = 0; ; k++) {
      const v = a + k * step;
      if (step > 0 ? v > b + 1e-12 : v < b - 1e-12) break;
      out.push(isF ? float(Math.round(v * 1e12) / 1e12) : int(v));
      if (out.length > 100000) break;
    }
    void b;
    return list(out);
  },
  'date now': () => ({ t: 'date', v: Date.now() }),
  'random int': (c) => {
    const r = c.pos[0];
    const [lo, hi] = r?.t === 'range' ? [r.from, r.to] : [0, 2 ** 31];
    return int(lo + Math.floor(Math.random() * (hi - lo + 1)));
  },
  'random bool': () => bool(Math.random() < 0.5),
  'random uuid': () => str(crypto.randomUUID ? crypto.randomUUID() : '6f1e7c2a-3b4d-4e5f-8a9b-0c1d2e3f4a5b'),
  version: () => rec({ version: str('0.117.0'), major: int(0), minor: int(117), patch: int(0), branch: str(''), commit_hash: str(''), build_os: str('linux-x86_64'), build_target: str('x86_64-unknown-linux-gnu'), rust_version: str('rustc 1.91.0'), cargo_version: str('cargo 1.91.0'), build_time: str(''), build_rust_channel: str('release'), allocator: str('standard'), features: str('default'), installed_plugins: str('') }),
  history: (c) => list(c.sh.history.map((h, i) => rec({ command: str(h), index: int(i) }))),
  clear: (c) => {
    c.sh.host.clear();
    return NOTHING;
  },
  exit: async (c) => {
    const { ExitSignal } = await import('../shell/shell');
    throw new ExitSignal(c.pos[0] ? (c.pos[0] as any).v : 0);
  },
  'error make': (c) => {
    const r = c.pos[0];
    const msg = r?.t === 'record' ? toText(r.v.get('msg') ?? str('')) : 'error';
    return fail('nu::shell::error', msg, [], undefined);
  },
  sleep: async (c) => {
    const d = c.pos[0];
    const ms = d?.t === 'duration' ? d.v / 1e6 : 0;
    await new Promise((r) => setTimeout(r, Math.min(ms, 3000)));
    return NOTHING;
  },
  'load-env': (c) => {
    if (c.pos[0]?.t === 'record') for (const [k, v] of c.pos[0].v) c.sh.setEnv(k, v);
    return NOTHING;
  },
  'hide-env': (c) => {
    for (const p of c.pos) {
      c.sh.env.delete(toText(p));
      c.sh.vars.delete(toText(p));
    }
    return NOTHING;
  },
  char: (c) => {
    const n = toText(c.pos[0] ?? str(''));
    const m: Record<string, string> = { newline: '\n', nl: '\n', tab: '\t', space: ' ', lp: '(', rp: ')', pipe: '|', eol: '\n' };
    return str(m[n] ?? '');
  },
  'format filesize': (c) => str(filesizeText((c.input as any).v)),
  'help commands': (c) => list(Object.keys(NU_COMMANDS).sort().map((n) => rec({ name: str(n), category: str(n.split(' ')[0]), description: str(HELP[n] ?? '') }))),
  help: (c) => {
    if (!c.pos.length) {
      c.io.out(
        `Welcome to Nushell.\n\nHere are some tips to help you get started.\n  * help -h or help help - show available help commands\n  * help commands - list all available commands\n  * help <name> - display help about a particular command, alias, or module\n  * help --find <text to search> - search through all help commands table\n\nNushell works on the idea of a "pipeline". Pipelines are commands connected with the '|' character.\nEach stage in the pipeline works together to load, parse, and display information to you.\n\n[Examples]\n\nList the files in the current directory, sorted by size:\n    ls | sort-by size\n\nGet the current system host name:\n    sys host | get hostname\n\nGet the processes on your system actively using CPU:\n    ps | where cpu > 0\n\nYou can also learn more at https://www.nushell.sh/book/\n`,
      );
      return NOTHING;
    }
    const n = c.pos.map(toText).join(' ');
    if (!NU_COMMANDS[n] && !c.sh.defs.has(n)) fail('nu::parser::not_found', 'Not found.', [{ span: c.posSpans[0], text: 'did not find anything under this name' }]);
    c.io.out(`${HELP[n] ?? n}\n\nUsage:\n  > ${n} {flags} ...\n\nFlags:\n  -h, --help: Display the help message for this command\n`);
    return NOTHING;
  },
};

export { floatText };
