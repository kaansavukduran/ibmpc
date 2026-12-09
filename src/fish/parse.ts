// fish syntax: tokenizer and parser (a subset of fish 3.7).
import { IncompleteInput } from '../shell/parser';

/** a fish syntax error; pos/len point into the source for the ^~~^ marker */
export class FishSyntaxError extends Error {
  constructor(
    message: string,
    public pos: number,
    public len = 1,
  ) {
    super(message);
  }
}

export interface FRedir {
  fd: number;
  op: '>' | '>>' | '<' | '>?' | '>&' | '&>' | '&>>';
  target: string;
}

export interface Word {
  raw: string;
  pos: number;
}

export type FNode =
  | { t: 'cmd'; words: Word[]; redirs: FRedir[] }
  | { t: 'pipe'; cmds: FNode[] }
  | { t: 'andor'; first: FNode; rest: ['&&' | '||', FNode][] }
  | { t: 'not'; body: FNode }
  | { t: 'and' | 'or'; body: FNode }
  | { t: 'list'; items: FNode[] }
  | { t: 'if'; clauses: [FNode, FNode][]; else?: FNode; redirs: FRedir[] }
  | { t: 'while'; cond: FNode; body: FNode; redirs: FRedir[] }
  | { t: 'for'; v: Word; words: Word[]; body: FNode; redirs: FRedir[] }
  | { t: 'func'; name: Word; opts: Word[]; body: FNode; src: string }
  | { t: 'switch'; word: Word; cases: { pats: Word[]; body: FNode }[]; redirs: FRedir[] }
  | { t: 'begin'; body: FNode; redirs: FRedir[] };

type Tok =
  | { t: 'w'; v: string; pos: number }
  | { t: 'end'; pos: number } // ; or newline
  | { t: 'op'; v: '|' | '&&' | '||' | '&'; pos: number }
  | { t: 'redir'; r: Omit<FRedir, 'target'> & { target?: string }; pos: number };

const WORD_STOP = ' \t\n;|&<>';

/** read to the matching ) from i (src[i] === '('); quotes inside are skipped */
function skipParens(src: string, i: number): number {
  let depth = 0;
  for (let j = i; j < src.length; j++) {
    const c = src[j];
    if (c === '\\') {
      j++;
      continue;
    }
    if (c === "'" || c === '"') {
      j = skipQuote(src, j);
      continue;
    }
    if (c === '(') depth++;
    else if (c === ')') {
      depth--;
      if (!depth) return j;
    }
  }
  throw new IncompleteInput(')');
}

/** src[i] is a quote; returns the index of the closing quote */
function skipQuote(src: string, i: number): number {
  const q = src[i];
  for (let j = i + 1; j < src.length; j++) {
    if (src[j] === '\\') {
      j++;
      continue;
    }
    if (src[j] === q) return j;
    if (q === '"' && src[j] === '$' && src[j + 1] === '(') {
      j = skipParens(src, j + 1);
    }
  }
  throw new IncompleteInput(q);
}

export function tokenize(src: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  const n = src.length;
  while (i < n) {
    const c = src[i];
    if (c === ' ' || c === '\t') {
      i++;
      continue;
    }
    if (c === '\\' && src[i + 1] === '\n') {
      i += 2;
      continue;
    }
    if (c === '#') {
      while (i < n && src[i] !== '\n') i++;
      continue;
    }
    if (c === '\n' || c === ';') {
      out.push({ t: 'end', pos: i });
      i++;
      continue;
    }
    if (src.startsWith('&&', i) || src.startsWith('||', i)) {
      out.push({ t: 'op', v: src.slice(i, i + 2) as '&&' | '||', pos: i });
      i += 2;
      continue;
    }
    // redirections: 2>&1, >&2, 2>>, &>, &>>, >?, >>, >, <
    const rm = /^(\d)?(>>|>\?|>&|>|<)(\d)?|^(&>>|&>)/.exec(src.slice(i));
    if (rm && (rm[1] === undefined || true)) {
      if (rm[4]) {
        out.push({ t: 'redir', r: { fd: 1, op: rm[4] as '&>' | '&>>' }, pos: i });
        i += rm[4].length;
        continue;
      }
      const fd = rm[1] !== undefined ? Number(rm[1]) : rm[2] === '<' ? 0 : 1;
      if (rm[2] === '>&') {
        const m2 = /^(\d)?>&(\d|-)/.exec(src.slice(i));
        if (m2) {
          out.push({ t: 'redir', r: { fd, op: '>&', target: m2[2] }, pos: i });
          i += m2[0].length;
          continue;
        }
      }
      out.push({ t: 'redir', r: { fd, op: rm[2] as FRedir['op'] }, pos: i });
      i += (rm[1] ?? '').length + rm[2].length;
      continue;
    }
    if (c === '|') {
      out.push({ t: 'op', v: '|', pos: i });
      i++;
      continue;
    }
    if (c === '&') {
      out.push({ t: 'op', v: '&', pos: i });
      i++;
      continue;
    }
    // word
    const start = i;
    while (i < n && !WORD_STOP.includes(src[i])) {
      const ch = src[i];
      if (ch === '\\') {
        if (i + 1 >= n) throw new IncompleteInput();
        i += 2;
        continue;
      }
      if (ch === "'" || ch === '"') {
        i = skipQuote(src, i) + 1;
        continue;
      }
      if (ch === '(') {
        i = skipParens(src, i) + 1;
        continue;
      }
      i++;
    }
    out.push({ t: 'w', v: src.slice(start, i), pos: start });
  }
  return out;
}

const BLOCK_NAMES: Record<string, string> = { if: 'if statement', while: 'while loop', for: 'for loop', function: 'function definition', switch: 'switch statement', begin: 'begin' };

/** Parse fish source. Throws IncompleteInput when a block is still open. */
export function parseFish(src: string): FNode {
  const toks = tokenize(src);
  let p = 0;
  const peek = () => toks[p];
  const isW = (v?: string) => {
    const t = toks[p];
    return t?.t === 'w' && (v === undefined || t.v === v);
  };
  const skipEnds = () => {
    while (toks[p]?.t === 'end') p++;
  };
  /** open blocks, for "Missing end to balance this ..." */
  const open: { name: string; pos: number }[] = [];

  /** statements until one of the terminator keywords (not consumed) */
  function list(terms: string[]): FNode {
    const items: FNode[] = [];
    while (true) {
      skipEnds();
      const t = peek();
      if (!t) break;
      if (t.t === 'w' && terms.includes(t.v)) break;
      items.push(statement(terms));
      const nx = peek();
      if (nx && nx.t === 'op' && nx.v === '&') p++;
      if (nx && nx.t === 'end') p++;
    }
    return items.length === 1 ? items[0] : { t: 'list', items };
  }

  function statement(terms: string[]): FNode {
    const first = pipeline(terms);
    const rest: ['&&' | '||', FNode][] = [];
    while (peek()?.t === 'op' && ((peek() as any).v === '&&' || (peek() as any).v === '||')) {
      const op = (peek() as any).v;
      p++;
      while (peek()?.t === 'end' && src[(peek() as any).pos] === '\n') p++;
      rest.push([op, pipeline(terms)]);
    }
    return rest.length ? { t: 'andor', first, rest } : first;
  }

  function pipeline(terms: string[]): FNode {
    const cmds = [command(terms)];
    while (peek()?.t === 'op' && (peek() as any).v === '|') {
      p++;
      while (peek()?.t === 'end' && src[(peek() as any).pos] === '\n') p++;
      const t = peek();
      if (t?.t === 'w' && ['end', 'else', 'case'].includes(t.v)) throw new FishSyntaxError(`Expected a command, but found keyword '${t.v}'`, t.pos, t.v.length);
      if (!t || t.t === 'end') throw new FishSyntaxError('Expected a command, but found end of the statement', t ? t.pos : src.length);
      cmds.push(command(terms));
    }
    return cmds.length === 1 ? cmds[0] : { t: 'pipe', cmds };
  }

  function redirs(): FRedir[] {
    const out: FRedir[] = [];
    while (peek()?.t === 'redir') {
      const r = (peek() as any).r as FRedir;
      const pos = peek().pos;
      p++;
      if (r.target === undefined) {
        const w = peek();
        if (!w || w.t !== 'w') throw new FishSyntaxError('Expected a string, but found a redirection', pos);
        out.push({ ...r, target: w.v });
        p++;
      } else out.push({ ...r });
    }
    return out;
  }

  function blockEnd(name: string, pos: number): FRedir[] {
    skipEnds();
    if (!peek()) {
      open.push({ name, pos });
      throw new IncompleteInput('end');
    }
    if (!isW('end')) throw new FishSyntaxError(`Missing end to balance this ${BLOCK_NAMES[name]}`, pos, name.length);
    p++;
    return redirs();
  }

  /** a job up to ; or newline, used as an if/while condition */
  function condition(): FNode {
    const items: FNode[] = [statement([])];
    // `if a; and b` : and/or lines right after the condition belong to it
    while (true) {
      const save = p;
      skipEnds();
      if (isW('and') || isW('or')) {
        items.push(statement([]));
        continue;
      }
      p = save;
      break;
    }
    if (peek()?.t === 'end') p++;
    return items.length === 1 ? items[0] : { t: 'list', items };
  }

  function words(): Word[] {
    const ws: Word[] = [];
    while (peek()?.t === 'w') {
      const t = peek() as { v: string; pos: number };
      ws.push({ raw: t.v, pos: t.pos });
      p++;
    }
    return ws;
  }

  function command(terms: string[]): FNode {
    const t = peek();
    if (!t) throw new IncompleteInput();
    if (t.t !== 'w') {
      if (t.t === 'redir') return { t: 'cmd', words: [], redirs: redirs() };
      throw new FishSyntaxError(`Unexpected '${(t as any).v ?? ';'}'`, t.pos);
    }
    const kw = t.v;
    switch (kw) {
      case 'not':
      case '!':
        p++;
        return { t: 'not', body: pipeline(terms) };
      case 'and':
      case 'or':
        p++;
        return { t: kw, body: pipeline(terms) };
      case 'begin': {
        p++;
        const body = list(['end']);
        return { t: 'begin', body, redirs: blockEnd('begin', t.pos) };
      }
      case 'if': {
        p++;
        const clauses: [FNode, FNode][] = [];
        let cond = condition();
        let body = list(['else', 'end']);
        clauses.push([cond, body]);
        let els: FNode | undefined;
        while (isW('else')) {
          p++;
          if (isW('if')) {
            p++;
            cond = condition();
            body = list(['else', 'end']);
            clauses.push([cond, body]);
            continue;
          }
          els = list(['end']);
          break;
        }
        return { t: 'if', clauses, else: els, redirs: blockEnd('if', t.pos) };
      }
      case 'while': {
        p++;
        const cond = condition();
        const body = list(['end']);
        return { t: 'while', cond, body, redirs: blockEnd('while', t.pos) };
      }
      case 'for': {
        p++;
        const v = peek();
        if (!v || v.t !== 'w') throw v ? new FishSyntaxError('Expected a variable name after for', t.pos) : new IncompleteInput('end');
        p++;
        if (!isW('in')) {
          const bad = peek();
          throw bad ? new FishSyntaxError("Missing 'in' in for loop", t.pos, 3) : new IncompleteInput('end');
        }
        p++;
        const ws = words();
        const body = list(['end']);
        return { t: 'for', v: { raw: (v as any).v, pos: v.pos }, words: ws, body, redirs: blockEnd('for', t.pos) };
      }
      case 'function': {
        p++;
        const ws = words();
        if (!ws.length) throw new FishSyntaxError('function: function name required', t.pos, 8);
        const bodyStart = peek()?.pos ?? src.length;
        const body = list(['end']);
        const bodyEnd = peek()?.pos ?? src.length;
        blockEnd('function', t.pos);
        return { t: 'func', name: ws[0], opts: ws.slice(1), body, src: src.slice(bodyStart, bodyEnd) };
      }
      case 'switch': {
        p++;
        const w = peek();
        if (!w || w.t !== 'w') throw w ? new FishSyntaxError("switch: Expected exactly one argument, got 0", t.pos, 6) : new IncompleteInput('end');
        p++;
        const cases: { pats: Word[]; body: FNode }[] = [];
        while (true) {
          skipEnds();
          if (!peek()) {
            open.push({ name: 'switch', pos: t.pos });
            throw new IncompleteInput('end');
          }
          if (isW('end')) break;
          if (!isW('case')) {
            const bad = peek();
            throw new FishSyntaxError("Expected 'case' in switch statement", bad.pos);
          }
          p++;
          const pats = words();
          const body = list(['case', 'end']);
          cases.push({ pats, body });
        }
        return { t: 'switch', word: { raw: (w as any).v, pos: w.pos }, cases, redirs: blockEnd('switch', t.pos) };
      }
      case 'end':
        if (!terms.includes('end')) throw new FishSyntaxError("'end' outside of a block", t.pos, 3);
        break;
      case 'else':
        if (!terms.includes('else')) throw new FishSyntaxError("'else' builtin not inside of if block", t.pos, 4);
        break;
      case 'case':
        if (!terms.includes('case')) throw new FishSyntaxError("'case' builtin not inside of switch block", t.pos, 4);
        break;
    }
    // simple command: words and redirections in any order
    const ws: Word[] = [];
    const rs: FRedir[] = [];
    while (peek() && (peek().t === 'w' || peek().t === 'redir')) {
      if (peek().t === 'redir') rs.push(...redirs());
      else {
        const w = peek() as { v: string; pos: number };
        ws.push({ raw: w.v, pos: w.pos });
        p++;
      }
    }
    return { t: 'cmd', words: ws, redirs: rs };
  }

  const tree = list([]);
  if (p < toks.length) {
    const t = peek();
    throw new FishSyntaxError(`Unexpected '${(t as any).v ?? ''}'`, t.pos);
  }
  checkVars(src, toks);
  return tree;
}

/** fish refuses bash variables like $? and ${x} at parse time */
function checkVars(src: string, toks: Tok[]) {
  for (const t of toks) {
    if (t.t !== 'w') continue;
    const v = t.v;
    let q: string | null = null;
    for (let i = 0; i < v.length; i++) {
      const c = v[i];
      if (c === '\\') {
        i++;
        continue;
      }
      if (q === "'") {
        if (c === "'") q = null;
        continue;
      }
      if (c === "'" && !q) {
        q = "'";
        continue;
      }
      if (c === '"') {
        q = q === '"' ? null : '"';
        continue;
      }
      if (c !== '$') continue;
      const nx = v[i + 1];
      const at = t.pos + i + 1;
      const msg: Record<string, string> = {
        '?': '$? is not the exit status. In fish, please use $status.',
        $: '$$ is not the pid. In fish, please use $fish_pid.',
        '#': "$# is not supported. In fish, please use 'count $argv'.",
        '@': '$@ is not supported. In fish, please use $argv.',
        '*': '$* is not supported. In fish, please use $argv.',
        '!': '$! is not a valid variable in fish.',
      };
      if (nx && msg[nx]) throw new FishSyntaxError(msg[nx], at, 1);
      if (nx === '{') {
        const m = /^\{(\w+)\}/.exec(v.slice(i + 1));
        throw new FishSyntaxError(`Variables cannot be bracketed. In fish, please use {$${m ? m[1] : ''}}.`, at, 1);
      }
    }
  }
  void src;
}

/** the "fish: message / line / ^~~^" error text */
export function caretText(src: string, pos: number, len: number): string {
  const ls = src.lastIndexOf('\n', pos - 1) + 1;
  let le = src.indexOf('\n', pos);
  if (le < 0) le = src.length;
  const line = src.slice(ls, le);
  const col = pos - ls;
  const n = Math.max(1, Math.min(len, line.length - col || 1));
  const mark = n === 1 ? '^' : n === 2 ? '^^' : '^' + '~'.repeat(n - 2) + '^';
  return `${line}\n${' '.repeat(col)}${mark}\n`;
}
