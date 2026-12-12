// The interactive side of Nushell (reedline): syntax colors, history hints and completions.
// Colors follow the default color_config (shape_internalcall cyan bold, shape_string green ...).
import { join } from '../shell/vfs';
import type { NuShell } from './shell';
import { NU_COMMANDS } from './commands';
import { SUBCOMMANDS, literal } from './parse';

const KEYWORDS = new Set(['let', 'mut', 'const', 'def', 'if', 'else', 'for', 'in', 'while', 'loop', 'break', 'continue', 'return', 'alias', 'match', 'try', 'catch']);
const C = {
  internal: '\x1b[1;36m',
  external: '\x1b[36m',
  resolved: '\x1b[1;93m',
  keyword: '\x1b[1;36m',
  string: '\x1b[32m',
  number: '\x1b[1;35m',
  variable: '\x1b[35m',
  flag: '\x1b[1;34m',
  pipe: '\x1b[1;35m',
  operator: '\x1b[33m',
  bracket: '\x1b[1;36m',
  bool: '\x1b[96m',
  reset: '\x1b[0m',
};

export function nuCommandNames(sh: NuShell): Set<string> {
  const names = new Set<string>();
  for (const n of Object.keys(NU_COMMANDS)) names.add(n.split(' ')[0]);
  for (const n of sh.defs.keys()) names.add(n);
  for (const n of sh.nuAliases.keys()) names.add(n);
  return names;
}

function isExternal(sh: NuShell, w: string): boolean {
  const r = sh.resolveCommand(w);
  return !!r && r.kind === 'script';
}

/** the command line with Nushell's default shape colors */
export function highlight(sh: NuShell, text: string): string {
  let out = '';
  let i = 0;
  let cmdPos = true;
  const internal = nuCommandNames(sh);
  while (i < text.length) {
    const ch = text[i];
    const rest = text.slice(i);
    if (/\s/.test(ch)) {
      out += ch;
      i++;
      continue;
    }
    if (ch === '|' || ch === ';') {
      out += C.pipe + ch + C.reset;
      cmdPos = true;
      i++;
      continue;
    }
    if ('[]{}()'.includes(ch)) {
      out += C.bracket + ch + C.reset;
      if (ch === '(' || ch === '{') cmdPos = true;
      i++;
      // closure parameters
      if (ch === '{') {
        const m = /^\s*\|[^|]*\|/.exec(text.slice(i));
        if (m) {
          out += C.variable + m[0] + C.reset;
          i += m[0].length;
        }
      }
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`' || (ch === '$' && (text[i + 1] === '"' || text[i + 1] === "'"))) {
      const start = i;
      if (ch === '$') i++;
      const q = text[i];
      i++;
      while (i < text.length && text[i] !== q) i += text[i] === '\\' && q === '"' ? 2 : 1;
      i = Math.min(text.length, i + 1);
      out += C.string + text.slice(start, i) + C.reset;
      cmdPos = false;
      continue;
    }
    if (ch === '$') {
      const m = /^\$[\w-]*(\.[\w?-]+)*/.exec(rest)!;
      out += C.variable + m[0] + C.reset;
      i += m[0].length;
      cmdPos = false;
      continue;
    }
    const m = /^[^\s|;()\[\]{}]+/.exec(rest)!;
    const w = m[0];
    i += w.length;
    if (cmdPos) {
      if (KEYWORDS.has(w)) {
        out += C.keyword + w + C.reset;
        cmdPos = w === 'else' || w === 'if' ? false : w === 'if';
        if (['let', 'mut', 'const', 'def', 'for', 'alias'].includes(w)) cmdPos = false;
        continue;
      }
      if (literal(w)) out += C.number + w + C.reset;
      else if (internal.has(w)) {
        // two-word commands: `str upcase`
        const sub = /^\s+([\w-]+)/.exec(text.slice(i));
        if (SUBCOMMANDS[w] && sub && SUBCOMMANDS[w].includes(sub[1])) {
          out += C.internal + w + text.slice(i, i + sub[0].length) + C.reset;
          i += sub[0].length;
        } else out += C.internal + w + C.reset;
      } else if (w.startsWith('^') || isExternal(sh, w)) out += (isExternal(sh, w.replace(/^\^/, '')) ? C.resolved : C.external) + w + C.reset;
      else out += C.external + w + C.reset;
      cmdPos = false;
      continue;
    }
    if (/^--?[A-Za-z]/.test(w)) out += C.flag + w + C.reset;
    else if (w === 'true' || w === 'false' || w === 'null') out += C.bool + w + C.reset;
    else if (literal(w)) out += C.number + w + C.reset;
    else if (/^(==|!=|<=|>=|<|>|=~|!~|\+|-|\*|\/|\*\*|\+\+|=|and|or|not|in|not-in|mod|starts-with|ends-with)$/.test(w)) out += C.operator + w + C.reset;
    else if (/\.\./.test(w)) out += '\x1b[1;33m' + w + C.reset;
    else out += C.string + w + C.reset;
  }
  return out;
}

export interface Cand {
  insert: string;
  show: string;
  dir: boolean;
}

export function completions(sh: NuShell, before: string): { start: number; word: string; cands: Cand[] } {
  let ws = before.length;
  while (ws > 0 && !/[\s|;(\[{]/.test(before[ws - 1])) ws--;
  const word = before.slice(ws);
  const head = before.slice(0, ws);
  const prev = head.trimEnd().split(/\s+/).pop() ?? '';
  const segment = head.split(/[|;({]/).pop()!.trim();
  const cands: Cand[] = [];
  if (word.startsWith('$')) {
    const names = ['env', 'nu', 'in', ...sh.allVarNames().filter((n) => !['it', 'true', 'false', 'null'].includes(n))];
    if (word.startsWith('$env.')) for (const k of [...sh.env.keys()].sort()) if (('$env.' + k).startsWith(word)) cands.push({ insert: '$env.' + k, show: '$env.' + k, dir: false });
    for (const n of [...new Set(names)].sort()) if (('$' + n).startsWith(word)) cands.push({ insert: '$' + n, show: '$' + n, dir: false });
    return { start: ws, word, cands };
  }
  if (!segment) {
    const names = new Set(nuCommandNames(sh));
    for (const dir of (sh.getVar('PATH') ?? '').split(':')) {
      const node = dir ? sh.fs.lookup(dir) : null;
      if (node?.type === 'dir') for (const c of node.children!.values()) if (c.type === 'file' && c.mode & 0o111) names.add(c.name);
    }
    for (const n of [...names].sort()) if (n.startsWith(word) && word) cands.push({ insert: n, show: n, dir: false });
    return { start: ws, word, cands };
  }
  if (SUBCOMMANDS[prev] && segment === prev) {
    for (const s of SUBCOMMANDS[prev]) if (s.startsWith(word)) cands.push({ insert: s, show: s, dir: false });
    return { start: ws, word, cands };
  }
  const dirPart = word.includes('/') ? word.slice(0, word.lastIndexOf('/') + 1) : '';
  const base = word.slice(dirPart.length);
  const lookup = dirPart.startsWith('~') ? sh.opt.home + dirPart.slice(1) : dirPart;
  const node = sh.fs.lookup(sh.abs(lookup || '.'));
  if (node?.type === 'dir') {
    for (const c of node.children!.values()) {
      if (!c.name.startsWith(base)) continue;
      if (c.name.startsWith('.') && !base.startsWith('.')) continue;
      const target = c.type === 'link' ? sh.fs.lookup(join(sh.abs(lookup || '.'), c.name)) : c;
      const isDir = target?.type === 'dir';
      cands.push({ insert: dirPart + c.name, show: c.name + (isDir ? '/' : ''), dir: isDir });
    }
  }
  cands.sort((a, b) => (a.show < b.show ? -1 : 1));
  return { start: ws, word, cands };
}

/** reedline's hint: the newest history line that starts with the text */
export function suggest(sh: NuShell, text: string): string {
  if (!text) return '';
  const h = sh.history;
  for (let i = h.length - 1; i >= 0; i--) if (h[i].length > text.length && h[i].startsWith(text) && !h[i].includes('\n')) return h[i].slice(text.length);
  return '';
}

/** a file name with spaces is quoted with backticks */
export function nuEscape(s: string): string {
  return /[\s'"|;()\[\]{}$]/.test(s) ? '`' + s + '`' : s;
}
