// The interactive side of fish: syntax highlighting, autosuggestions, completion and abbreviations.
// Colors follow the default fish 3.7 theme (fish_color_command blue, fish_color_param cyan ...).
import { registry } from '../shell/shell';
import { join } from '../shell/vfs';
import { FishShell } from './shell';
import { FISH_BUILTINS } from './builtins';

const KEYWORDS = new Set(['if', 'else', 'for', 'in', 'while', 'function', 'switch', 'case', 'begin', 'end', 'and', 'or', 'not', 'return', 'break', 'continue', 'time', 'command', 'builtin', 'exec']);
/** after these words the next word is a command again */
const PREFIX = new Set(['if', 'else', 'while', 'and', 'or', 'not', 'begin', 'time', 'command', 'builtin', 'exec', 'sudo', 'env']);
const NOT_IN_FISH = new Set(['unset', 'unalias', 'logout', ':', '[[', 'shift', 'local', '.']);

const C = {
  command: '\x1b[34m',
  error: '\x1b[91m',
  param: '\x1b[36m',
  quote: '\x1b[33m',
  end: '\x1b[32m',
  redir: '\x1b[1;36m',
  operator: '\x1b[96m',
  comment: '\x1b[31m',
  reset: '\x1b[0m',
  under: '\x1b[4m',
};

/** all names that run something: functions, builtins, programs in PATH */
export function commandNames(sh: FishShell): Set<string> {
  const names = new Set<string>();
  for (const n of sh.fishFuncs.keys()) if (!n.startsWith('__')) names.add(n);
  for (const n of Object.keys(FISH_BUILTINS)) names.add(n);
  for (const [n, d] of registry) if (d.builtin && (!d.only || d.only === sh.opt.flavor) && !NOT_IN_FISH.has(n)) names.add(n);
  for (const dir of (sh.getVar('PATH') ?? '').split(':')) {
    const node = dir ? sh.fs.lookup(dir) : null;
    if (node?.type === 'dir') for (const c of node.children!.values()) if (c.type === 'file' && c.mode & 0o111) names.add(c.name);
  }
  names.delete('[[');
  return names;
}

function isCommand(sh: FishShell, word: string): boolean {
  if (KEYWORDS.has(word) || sh.abbrs.has(word)) return true;
  if (word.includes('/') || word === '..' || word === '~') {
    // a path: a program, or a folder (fish changes into it: implicit cd)
    const node = sh.fs.lookup(sh.abs(word.startsWith('~') ? sh.opt.home + word.slice(1) : word));
    return !!node && (node.type === 'dir' || (node.type === 'file' && !!(node.mode & 0o111)));
  }
  return commandNames(sh).has(word);
}

/** true when a file or folder name starts with this text (fish underlines such words) */
function validPath(sh: FishShell, word: string): boolean {
  if (!word || word.startsWith('-') || /[*?$(){}]/.test(word)) return false;
  const p = word.startsWith('~') ? sh.opt.home + word.slice(1) : word;
  if (sh.fs.lookup(sh.abs(p))) return true;
  const dir = p.includes('/') ? p.slice(0, p.lastIndexOf('/') + 1) : '';
  const base = p.slice(dir.length);
  const node = sh.fs.lookup(sh.abs(dir || '.'));
  if (node?.type !== 'dir' || !base) return false;
  for (const c of node.children!.values()) if (c.name.startsWith(base)) return true;
  return false;
}

interface HTok {
  kind: 'word' | 'end' | 'redir' | 'comment' | 'space';
  text: string;
}

function split(text: string): HTok[] {
  const toks: HTok[] = [];
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (ch === ' ' || ch === '\t' || ch === '\n') {
      let j = i;
      while (j < text.length && /[ \t\n]/.test(text[j])) j++;
      toks.push({ kind: 'space', text: text.slice(i, j) });
      i = j;
      continue;
    }
    if (ch === '#') {
      const j = text.indexOf('\n', i);
      const e = j < 0 ? text.length : j;
      toks.push({ kind: 'comment', text: text.slice(i, e) });
      i = e;
      continue;
    }
    const op = /^(&&|\|\||[;|&])/.exec(text.slice(i));
    if (op) {
      toks.push({ kind: 'end', text: op[0] });
      i += op[0].length;
      continue;
    }
    const rd = /^(\d?>>?\??(&\d?)?|<|&>>?)/.exec(text.slice(i));
    if (rd) {
      toks.push({ kind: 'redir', text: rd[0] });
      i += rd[0].length;
      continue;
    }
    let j = i;
    let q = '';
    let depth = 0;
    while (j < text.length) {
      const c = text[j];
      if (q) {
        if (c === '\\' && q === '"') j++;
        else if (c === q) q = '';
      } else if (c === '\\') j++;
      else if (c === '"' || c === "'") q = c;
      else if (c === '(') depth++;
      else if (c === ')') depth = Math.max(0, depth - 1);
      else if (!depth && (/[ \t\n;|&<>#]/.test(c))) break;
      j++;
    }
    toks.push({ kind: 'word', text: text.slice(i, Math.min(j, text.length)) });
    i = Math.min(j, text.length);
  }
  return toks;
}

/** color quotes and variables inside a parameter */
function paramColor(word: string, base: string): string {
  let out = '';
  let i = 0;
  while (i < word.length) {
    const c = word[i];
    if (c === "'" || c === '"') {
      let j = i + 1;
      while (j < word.length && word[j] !== c) j += word[j] === '\\' && c === '"' ? 2 : 1;
      out += C.quote + word.slice(i, j + 1) + C.reset + base;
      i = j + 1;
    } else if (c === '$') {
      const m = /^\$[A-Za-z0-9_]*/.exec(word.slice(i))!;
      out += C.operator + m[0] + C.reset + base;
      i += m[0].length;
    } else if (c === '\\' && i + 1 < word.length) {
      out += C.operator + word.slice(i, i + 2) + C.reset + base;
      i += 2;
    } else {
      out += c;
      i++;
    }
  }
  return base + out + C.reset;
}

/** the command line with fish's default colors */
export function highlight(sh: FishShell, text: string): string {
  let out = '';
  let cmdPos = true;
  let afterRedir = false;
  for (const t of split(text)) {
    switch (t.kind) {
      case 'space':
        out += t.text;
        if (t.text.includes('\n')) cmdPos = true;
        break;
      case 'comment':
        out += C.comment + t.text + C.reset;
        break;
      case 'end':
        out += C.end + t.text + C.reset;
        cmdPos = true;
        break;
      case 'redir':
        out += C.redir + t.text + C.reset;
        afterRedir = true;
        break;
      case 'word': {
        if (afterRedir) {
          out += paramColor(t.text, C.param + (validPath(sh, t.text) ? C.under : ''));
          afterRedir = false;
        } else if (cmdPos) {
          const plain = t.text.replace(/\\(.)/g, '$1').replace(/^['"]|['"]$/g, '');
          out += (isCommand(sh, plain) ? C.command : C.error) + t.text + C.reset;
          cmdPos = PREFIX.has(plain);
        } else out += paramColor(t.text, C.param + (validPath(sh, t.text.replace(/\\(.)/g, '$1')) ? C.under : ''));
        break;
      }
    }
  }
  return out;
}

export interface Cand {
  insert: string;
  show: string;
  dir: boolean;
}

/** fish escapes special characters with a backslash */
export function fishEscape(s: string): string {
  return s.replace(/([ '"\\$&;|()<>*?#{}~\[\]])/g, (m, c, i) => (c === '~' && i > 0 ? c : '\\' + c));
}

/** completion candidates for the text before the cursor; start is where the word begins */
export function completions(sh: FishShell, before: string): { start: number; word: string; cands: Cand[] } {
  let ws = before.length;
  while (ws > 0 && !(/[\s|;&<>()]/.test(before[ws - 1]) && before[ws - 2] !== '\\')) ws--;
  const word = before.slice(ws);
  const unesc = word.replace(/\\(.)/g, '$1');
  const toks = split(before.slice(0, ws)).filter((t) => t.kind !== 'space');
  const last = toks[toks.length - 1];
  const cmdPos = !last || last.kind === 'end' || (last.kind === 'word' && PREFIX.has(last.text) && (toks.length === 1 || toks[toks.length - 2].kind === 'end'));
  const cands: Cand[] = [];
  if (unesc.startsWith('$')) {
    const names = new Set<string>([...sh.globals.keys(), ...sh.vars.keys()]);
    for (const f of sh.frames) for (const n of f.keys()) names.add(n);
    for (const n of [...names].sort()) if (('$' + n).startsWith(unesc)) cands.push({ insert: '$' + n, show: '$' + n, dir: false });
    return { start: ws, word, cands };
  }
  if (cmdPos && !unesc.includes('/')) {
    for (const n of [...commandNames(sh)].sort()) if (n.startsWith(unesc) && unesc) cands.push({ insert: n, show: n, dir: false });
    // folders can be commands too (implicit cd), but only when they are written as a path
    return { start: ws, word, cands };
  }
  const dirPart = unesc.includes('/') ? unesc.slice(0, unesc.lastIndexOf('/') + 1) : '';
  const base = unesc.slice(dirPart.length);
  const lookup = dirPart.startsWith('~') ? sh.opt.home + dirPart.slice(1) : dirPart;
  const node = sh.fs.lookup(sh.abs(lookup || '.'));
  if (node?.type === 'dir') {
    for (const c of node.children!.values()) {
      if (!c.name.startsWith(base)) continue;
      if (c.name.startsWith('.') && !base.startsWith('.')) continue;
      const target = c.type === 'link' ? sh.fs.lookup(join(sh.abs(lookup || '.'), c.name)) : c;
      const isDir = target?.type === 'dir';
      if (cmdPos && !isDir && !(c.mode & 0o111)) continue;
      cands.push({ insert: dirPart + c.name, show: c.name + (isDir ? '/' : ''), dir: isDir });
    }
  }
  cands.sort((a, b) => (a.show.toLowerCase() < b.show.toLowerCase() ? -1 : 1));
  return { start: ws, word, cands };
}

/** the grey autosuggestion after the cursor: history first, then a single completion */
export function suggest(sh: FishShell, text: string): string {
  if (!text.trim()) return '';
  const h = sh.history;
  for (let i = h.length - 1; i >= 0; i--) if (h[i].length > text.length && h[i].startsWith(text) && !h[i].includes('\n')) return h[i].slice(text.length);
  const { word, cands } = completions(sh, text);
  if (cands.length !== 1 || !word) return '';
  const c = cands[0];
  const full = fishEscape(c.insert) + (c.dir ? '/' : '');
  return full.startsWith(word) ? full.slice(word.length) : '';
}

/** if the word before the cursor is an abbreviation in command position, return its expansion */
export function abbrAt(sh: FishShell, before: string): { start: number; text: string } | null {
  const m = /(^|[;|&]\s*|\b(?:and|or|not|if|while)\s+)([^\s;|&]+)$/.exec(before);
  if (!m) return null;
  const word = m[2];
  const v = sh.abbrs.get(word);
  if (v === undefined) return null;
  return { start: before.length - word.length, text: v };
}

/** open blocks in a pending multi-line command (for the indentation of the next line) */
export function blockDepth(src: string): number {
  let d = 0;
  for (const line of src.split('\n')) {
    const w = /^\s*(\S+)/.exec(line)?.[1];
    if (!w) continue;
    if (['if', 'for', 'while', 'function', 'switch', 'begin'].includes(w)) d++;
    else if (w === 'end') d = Math.max(0, d - 1);
  }
  return d;
}
