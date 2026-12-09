// A parser for the Nushell language subset that the lessons use.
// Nushell is context sensitive: command arguments are parsed as "argument values" (bare words are
// strings), while `if`, `where`, `let` right sides and plain values are math expressions.
import { IncompleteInput } from '../shell/parser';
import { NuVal, int, float, str, bool, NOTHING, fsize } from './value';

export interface Span {
  s: number;
  e: number;
}

export class NuParseError extends Error {
  constructor(
    public code: string,
    message: string,
    public labels: { span: Span; text: string }[],
    public help?: string,
  ) {
    super(message);
  }
}

export type PathSeg = { key: string | number; optional: boolean; span: Span };

export type Expr =
  | { k: 'lit'; v: NuVal; span: Span }
  | { k: 'interp'; parts: (string | Block)[]; span: Span }
  | { k: 'var'; name: string; path: PathSeg[]; span: Span }
  | { k: 'col'; name: string; path: PathSeg[]; span: Span }
  | { k: 'list'; items: Expr[]; span: Span }
  | { k: 'table'; cols: Expr[]; rows: Expr[][]; span: Span }
  | { k: 'record'; fields: [Expr, Expr][]; span: Span }
  | { k: 'closure'; params: string[]; body: Block; src: string; span: Span }
  | { k: 'sub'; body: Block; path: PathSeg[]; span: Span }
  | { k: 'bin'; op: string; l: Expr; r: Expr; opSpan: Span; span: Span }
  | { k: 'not'; e: Expr; span: Span }
  | { k: 'neg'; e: Expr; span: Span }
  | { k: 'range'; from: Expr | null; to: Expr | null; incl: boolean; span: Span }
  | { k: 'if'; cond: Expr; then: Block; else: Block | Expr | null; span: Span }
  | { k: 'block'; body: Block; span: Span };

export type Arg = { k: 'flag'; name: string; value: Expr | null; span: Span } | { k: 'pos'; e: Expr; span: Span };

export type Elem = { k: 'cmd'; name: string; nameSpan: Span; args: Arg[]; external: boolean; span: Span } | { k: 'expr'; e: Expr; span: Span };

export interface Param {
  name: string;
  optional: boolean;
  rest: boolean;
  flag?: string;
  def?: Expr;
}

export type Stmt =
  | { k: 'let'; mut: boolean; name: string; value: Elem[]; span: Span; nameSpan: Span }
  | { k: 'assign'; name: string; path: PathSeg[]; op: string; value: Elem[]; span: Span; nameSpan: Span }
  | { k: 'def'; name: string; params: Param[]; body: Block; src: string; span: Span }
  | { k: 'for'; v: string; iter: Expr; body: Block; span: Span }
  | { k: 'while'; cond: Expr; body: Block; span: Span }
  | { k: 'loop'; body: Block; span: Span }
  | { k: 'alias'; name: string; value: string; span: Span }
  | { k: 'break' | 'continue'; span: Span }
  | { k: 'return'; value: Expr | null; span: Span }
  | { k: 'pipe'; elems: Elem[]; span: Span };

export type Block = Stmt[];

/** commands whose first word is followed by a subcommand word */
export const SUBCOMMANDS: Record<string, string[]> = {
  str: ['upcase', 'downcase', 'length', 'trim', 'replace', 'contains', 'starts-with', 'ends-with', 'join', 'reverse', 'substring', 'capitalize', 'index-of', 'distance', 'camel-case', 'snake-case', 'kebab-case', 'title-case', 'stats'],
  math: ['sum', 'avg', 'min', 'max', 'round', 'floor', 'ceil', 'abs', 'sqrt', 'median', 'product', 'mode', 'stddev', 'variance'],
  split: ['row', 'column', 'chars', 'words', 'list'],
  to: ['json', 'csv', 'tsv', 'nuon', 'text', 'md', 'yaml', 'toml', 'html'],
  from: ['json', 'csv', 'tsv', 'nuon', 'yaml', 'toml', 'ssv'],
  path: ['exists', 'basename', 'dirname', 'extension', 'join', 'parse', 'split', 'expand', 'type'],
  into: ['int', 'string', 'float', 'bool', 'filesize', 'datetime', 'duration', 'record'],
  date: ['now', 'format', 'humanize', 'to-timezone'],
  random: ['int', 'float', 'bool', 'chars', 'uuid', 'dice'],
  sys: ['host', 'cpu', 'mem', 'disks', 'net', 'temp', 'users'],
  format: ['date', 'filesize', 'duration', 'pattern'],
  config: ['nu', 'env', 'reset'],
  help: ['commands', 'aliases', 'operators', 'escapes', 'modules', 'externs'],
  'group-by': [],
  url: ['parse', 'join', 'encode', 'decode'],
  http: ['get', 'post'],
  scope: ['commands', 'variables', 'aliases'],
};

/** flags that take a value, per command */
export const VALUE_FLAGS: Record<string, string[]> = {
  'math round': ['precision', 'p'],
  'to json': ['indent', 'i', 'tabs', 't'],
  'split row': ['number', 'n'],
  'str join': [],
  'into int': ['radix', 'r'],
  'random int': [],
  'str substring': [],
  'format date': [],
  'sort-by': [],
  'http get': ['headers', 'H'],
  'ls': [],
  'seq': [],
  'char': [],
  'table': ['width', 'w', 'theme', 't'],
  'error make': [],
  'input': [],
};

const OPS: [string, number][] = [
  ['**', 100],
  ['//', 95],
  ['*', 95],
  ['/', 95],
  ['mod', 95],
  ['++', 80],
  ['+', 90],
  ['-', 90],
  ['==', 80],
  ['!=', 80],
  ['<=', 80],
  ['>=', 80],
  ['=~', 80],
  ['!~', 80],
  ['<', 80],
  ['>', 80],
  ['not-in', 80],
  ['in', 80],
  ['starts-with', 80],
  ['ends-with', 80],
  ['not-like', 80],
  ['like', 80],
  ['bit-and', 75],
  ['bit-xor', 70],
  ['bit-or', 60],
  ['and', 50],
  ['xor', 45],
  ['or', 40],
];
const WORD_OPS = new Set(['mod', 'not-in', 'in', 'starts-with', 'ends-with', 'not-like', 'like', 'bit-and', 'bit-xor', 'bit-or', 'and', 'xor', 'or']);
const COMPARE = new Set(['==', '!=', '<=', '>=', '=~', '!~', '<', '>', 'not-in', 'in', 'starts-with', 'ends-with', 'like', 'not-like']);

const SIZE_UNITS: Record<string, number> = { b: 1, kb: 1e3, mb: 1e6, gb: 1e9, tb: 1e12, pb: 1e15, kib: 1024, mib: 1024 ** 2, gib: 1024 ** 3, tib: 1024 ** 4 };
const DUR_UNITS: Record<string, number> = { ns: 1, us: 1e3, µs: 1e3, ms: 1e6, sec: 1e9, min: 6e10, hr: 36e11, day: 864e11, wk: 6048e11 };

const isSpace = (c: string | undefined) => c === ' ' || c === '\t' || c === '\r';
const ENDS = new Set(['|', ';', '\n', ')', ']', '}', undefined as any]);

export function parseNu(src: string): Block {
  return new P(src).program();
}

class P {
  i = 0;
  constructor(public src: string) {}

  get c(): any {
    return this.src[this.i];
  }
  at(s: string) {
    return this.src.startsWith(s, this.i);
  }
  ws() {
    while (isSpace(this.c) || (this.c === '\\' && this.src[this.i + 1] === '\n')) this.i += this.c === '\\' ? 2 : 1;
    if (this.c === '#') while (this.c !== undefined && this.c !== '\n') this.i++;
  }
  /** spaces and newlines */
  wsnl() {
    for (;;) {
      this.ws();
      if (this.c === '\n') this.i++;
      else return;
    }
  }
  err(code: string, msg: string, span: Span, label: string, help?: string): never {
    throw new NuParseError(code, msg, [{ span, text: label }], help);
  }
  eof(closer: string, open: number): never {
    void closer;
    void open;
    throw new IncompleteInput(closer);
  }

  program(): Block {
    const b = this.block(null);
    if (this.i < this.src.length) {
      const ch = this.c!;
      this.err('nu::parser::unbalanced_delimiter', `Unbalanced delimiter.`, { s: this.i, e: this.i + 1 }, `unbalanced ${ch}`);
    }
    return b;
  }

  /** statements until the closing char (or end) */
  block(close: string | null): Block {
    const out: Block = [];
    for (;;) {
      this.wsnl();
      while (this.c === ';') {
        this.i++;
        this.wsnl();
      }
      if (this.c === undefined) {
        if (close) this.eof(close, this.i);
        return out;
      }
      if (close && this.c === close) return out;
      if (this.c === ')' || this.c === '}' || this.c === ']') {
        if (!close) return out;
        this.err('nu::parser::unbalanced_delimiter', 'Unbalanced delimiter.', { s: this.i, e: this.i + 1 }, `unbalanced ${this.c}`);
      }
      out.push(this.stmt());
      this.ws();
      if (this.c === ';' || this.c === '\n') this.i++;
    }
  }

  peekWord(): { w: string; s: number; e: number } {
    const s = this.i;
    let e = s;
    while (e < this.src.length && !/[\s|;(){}\[\]]/.test(this.src[e])) e++;
    return { w: this.src.slice(s, e), s, e };
  }

  stmt(): Stmt {
    const start = this.i;
    const { w, e } = this.peekWord();
    if (w === 'let' || w === 'mut' || w === 'const') {
      this.i = e;
      this.ws();
      const n = this.peekWord();
      const name = n.w.replace(/^\$/, '');
      if (!/^[A-Za-z_][\w-]*$/.test(name)) this.err('nu::parser::variable_name_not_supported', 'Variable name not supported.', { s: n.s, e: n.e }, 'variable name not supported');
      this.i = n.e;
      this.ws();
      if (this.c === ':') {
        // a type annotation: skip it
        this.i++;
        this.ws();
        this.peekWordSkip();
        this.ws();
      }
      if (this.c !== '=') this.err('nu::parser::missing_positional', 'Missing required positional argument.', { s: this.i, e: this.i + 1 }, 'missing =');
      this.i++;
      this.wsnl();
      const value = this.pipeline();
      return { k: 'let', mut: w === 'mut', name, value, span: { s: start, e: this.i }, nameSpan: { s: n.s, e: n.e } };
    }
    if (w.startsWith('$') && /^\$[A-Za-z_][\w-]*/.test(w)) {
      // $x = ..., $x += ..., $x.a = ...
      const save = this.i;
      const nm = /^\$([A-Za-z_][\w-]*)/.exec(w)!;
      this.i += nm[0].length;
      const path = this.cellPath();
      const nameEnd = this.i;
      this.ws();
      const op = /^(\+\+=|\+=|-=|\*=|\/=|=)(?!=|~)/.exec(this.src.slice(this.i));
      if (op) {
        this.i += op[0].length;
        this.wsnl();
        const value = this.pipeline();
        return { k: 'assign', name: nm[1], path, op: op[1], value, span: { s: start, e: this.i }, nameSpan: { s: start, e: nameEnd } };
      }
      this.i = save;
    }
    if (w === 'def' || w === 'def-env') {
      this.i = e;
      this.ws();
      const n = this.peekWord();
      let name = n.w;
      if (/^["']/.test(name)) {
        const v = this.stringLit();
        name = v;
      } else this.i = n.e;
      this.ws();
      if (this.c !== '[') this.err('nu::parser::missing_positional', 'Missing required positional argument.', { s: this.i, e: this.i + 1 }, 'missing parameters');
      const params = this.params();
      this.ws();
      if (this.c === ':') {
        // input/output types: skip to the body
        while (this.c !== undefined && this.c !== '{') this.i++;
      }
      if (this.c !== '{') this.err('nu::parser::missing_positional', 'Missing required positional argument.', { s: this.i, e: this.i + 1 }, 'missing block');
      const bs = this.i;
      this.i++;
      const body = this.block('}');
      this.i++;
      return { k: 'def', name, params, body, src: this.src.slice(bs, this.i), span: { s: start, e: this.i } };
    }
    if (w === 'for') {
      this.i = e;
      this.ws();
      const v = this.peekWord();
      this.i = v.e;
      this.ws();
      const inw = this.peekWord();
      if (inw.w !== 'in') this.err('nu::parser::expected_keyword', 'Expected keyword.', { s: inw.s, e: inw.e || inw.s + 1 }, "expected 'in'");
      this.i = inw.e;
      this.ws();
      const iter = this.expr(false);
      this.ws();
      const body = this.braceBlock();
      return { k: 'for', v: v.w.replace(/^\$/, ''), iter, body, span: { s: start, e: this.i } };
    }
    if (w === 'while') {
      this.i = e;
      this.ws();
      const cond = this.expr(false);
      this.ws();
      return { k: 'while', cond, body: this.braceBlock(), span: { s: start, e: this.i } };
    }
    if (w === 'loop') {
      this.i = e;
      this.ws();
      return { k: 'loop', body: this.braceBlock(), span: { s: start, e: this.i } };
    }
    if (w === 'break' || w === 'continue') {
      this.i = e;
      return { k: w, span: { s: start, e } };
    }
    if (w === 'return') {
      this.i = e;
      this.ws();
      const value = ENDS.has(this.c as any) ? null : this.expr(false);
      return { k: 'return', value, span: { s: start, e: this.i } };
    }
    if (w === 'alias') {
      this.i = e;
      this.ws();
      const n = this.peekWord();
      this.i = n.e;
      this.ws();
      if (this.c !== '=') this.err('nu::parser::missing_positional', 'Missing required positional argument.', { s: this.i, e: this.i + 1 }, 'missing =');
      this.i++;
      this.ws();
      const vs = this.i;
      while (this.c !== undefined && this.c !== ';' && this.c !== '\n') this.i++;
      return { k: 'alias', name: n.w, value: this.src.slice(vs, this.i).trim(), span: { s: start, e: this.i } };
    }
    const elems = this.pipeline();
    return { k: 'pipe', elems, span: { s: start, e: this.i } };
  }

  peekWordSkip() {
    let depth = 0;
    while (this.c !== undefined) {
      if (this.c === '<') depth++;
      else if (this.c === '>') depth--;
      else if (depth === 0 && /[\s=]/.test(this.c)) break;
      this.i++;
    }
  }

  params(): Param[] {
    const open = this.i;
    this.i++;
    const out: Param[] = [];
    for (;;) {
      this.wsnl();
      if (this.c === ',') {
        this.i++;
        continue;
      }
      if (this.c === undefined) this.eof(']', open);
      if (this.c === ']') {
        this.i++;
        return out;
      }
      const m = /^(\.\.\.)?(--[\w-]+|[\w-]+)(\(-\w\))?(\?)?/.exec(this.src.slice(this.i));
      if (!m) this.err('nu::parser::parse_mismatch', 'Parse mismatch during operation.', { s: this.i, e: this.i + 1 }, 'expected parameter');
      this.i += m[0].length;
      const p: Param = { name: m[2].replace(/^--/, ''), optional: !!m[4] || m[2].startsWith('--'), rest: !!m[1], flag: m[2].startsWith('--') ? m[2].slice(2) : undefined };
      this.ws();
      if (this.c === ':') {
        this.i++;
        this.ws();
        this.peekWordSkip();
        this.ws();
      }
      if (this.c === '=') {
        this.i++;
        this.ws();
        p.def = this.argValue();
        p.optional = true;
      }
      out.push(p);
    }
  }

  braceBlock(): Block {
    if (this.c !== '{') this.err('nu::parser::parse_mismatch', 'Parse mismatch during operation.', { s: this.i, e: this.i + 1 }, 'expected block');
    this.i++;
    const b = this.block('}');
    this.i++;
    return b;
  }

  pipeline(): Elem[] {
    const elems: Elem[] = [];
    for (;;) {
      this.ws();
      elems.push(this.elem());
      this.ws();
      if (this.at('&&')) this.err('nu::parser::shell_andand', "The '&&' operator is not supported in Nushell", { s: this.i, e: this.i + 2 }, "instead of '&&', use ';' or 'and'", "use ';' instead of the shell '&&', or 'and' instead of the boolean '&&'");
      if (this.at('||')) this.err('nu::parser::shell_oror', "The '||' operator is not supported in Nushell", { s: this.i, e: this.i + 2 }, "instead of '||', use 'try' or 'or'", "use 'try' instead of the shell '||', or 'or' instead of the boolean '||'");
      if (this.c === '|') {
        this.i++;
        this.wsnl();
        continue;
      }
      // a pipe at the start of the next line continues the pipeline
      const save = this.i;
      this.wsnl();
      if (this.c === '|' && this.src[this.i + 1] !== '|') {
        this.i++;
        this.wsnl();
        continue;
      }
      this.i = save;
      return elems;
    }
  }

  elem(): Elem {
    const start = this.i;
    const c = this.c;
    if (c === undefined || c === '|') this.err('nu::parser::parse_mismatch', 'Parse mismatch during operation.', { s: this.i, e: this.i + 1 }, 'expected command');
    const { w, e } = this.peekWord();
    const isValueStart = /^[$\[{("'`]/.test(c!) || /^-?\d/.test(w) || ['true', 'false', 'null', 'not', 'if'].includes(w) || /^-?\.\./.test(w) || /^\$["']/.test(w);
    if (isValueStart) {
      const ex = this.expr(false);
      return { k: 'expr', e: ex, span: { s: start, e: this.i } };
    }
    let external = false;
    let name = w;
    let nameEnd = e;
    if (w.startsWith('^')) {
      external = true;
      name = w.slice(1);
    } else {
      // two-word commands such as `str upcase`
      const subs = SUBCOMMANDS[w];
      if (subs) {
        let j = e;
        while (isSpace(this.src[j])) j++;
        let k = j;
        while (k < this.src.length && !/[\s|;(){}\[\]]/.test(this.src[k])) k++;
        const sub = this.src.slice(j, k);
        if (subs.includes(sub)) {
          name = `${w} ${sub}`;
          nameEnd = k;
        }
      }
      if (w === 'error') {
        let j = e;
        while (isSpace(this.src[j])) j++;
        if (this.src.startsWith('make', j)) {
          name = 'error make';
          nameEnd = j + 4;
        }
      }
    }
    this.i = nameEnd;
    const args: Arg[] = [];
    const rowCond = name === 'where' || name === 'filter' && false;
    for (;;) {
      this.ws();
      const ch = this.c;
      if (ENDS.has(ch as any) || this.at('&&') || this.at('||')) break;
      const as = this.i;
      if (rowCond) {
        args.push({ k: 'pos', e: this.expr(true), span: { s: as, e: this.i } });
        continue;
      }
      if (!external && ch === '-' && /^--?[A-Za-z][\w-]*/.test(this.src.slice(this.i)) && !/^-\d/.test(this.src.slice(this.i))) {
        const m = /^--?([A-Za-z][\w-]*)(=)?/.exec(this.src.slice(this.i))!;
        this.i += m[0].length;
        let value: Expr | null = null;
        const takes = (VALUE_FLAGS[name] ?? []).includes(m[1]);
        if (m[2]) value = this.argValue();
        else if (takes) {
          this.ws();
          value = this.argValue();
        }
        // short flags can be stacked: -la
        if (m[0].startsWith('-') && !m[0].startsWith('--') && m[1].length > 1 && !takes) {
          for (const f of m[1]) args.push({ k: 'flag', name: f, value: null, span: { s: as, e: this.i } });
          continue;
        }
        args.push({ k: 'flag', name: m[1], value, span: { s: as, e: this.i } });
        continue;
      }
      if (external) {
        // externals get words as they are written (quotes removed)
        args.push({ k: 'pos', e: this.argValue(true), span: { s: as, e: this.i } });
        continue;
      }
      args.push({ k: 'pos', e: this.argValue(), span: { s: as, e: this.i } });
    }
    return { k: 'cmd', name, nameSpan: { s: start, e: nameEnd }, args, external, span: { s: start, e: this.i } };
  }

  // ---------------------------------------------------------------- expressions
  /** a math expression; rowCond: bare words before a comparison are column names */
  expr(rowCond: boolean, minPrec = 0): Expr {
    this.ws();
    let left = this.unary(rowCond);
    for (;;) {
      const save = this.i;
      this.ws();
      if (this.at('&&')) this.err('nu::parser::shell_andand', "The '&&' operator is not supported in Nushell", { s: this.i, e: this.i + 2 }, "instead of '&&', use ';' or 'and'", "use ';' instead of the shell '&&', or 'and' instead of the boolean '&&'");
      if (this.at('||')) this.err('nu::parser::shell_oror', "The '||' operator is not supported in Nushell", { s: this.i, e: this.i + 2 }, "instead of '||', use 'try' or 'or'", "use 'try' instead of the shell '||', or 'or' instead of the boolean '||'");
      const op = OPS.find(([o]) => this.at(o) && (!WORD_OPS.has(o) || /[\s(]/.test(this.src[this.i + o.length] ?? ' ')));
      if (!op || op[1] < minPrec || (op[0] === '-' && this.src[this.i + 1] === '-')) {
        this.i = save;
        return left;
      }
      const opSpan = { s: this.i, e: this.i + op[0].length };
      this.i += op[0].length;
      this.wsnl();
      if (this.c === undefined) this.eof('expression', this.i);
      const right = this.expr(rowCond && !COMPARE.has(op[0]), op[1] + (op[0] === '**' ? 0 : 1));
      if (rowCond && COMPARE.has(op[0]) && left.k === 'lit' && left.v.t === 'string' && (left as any).bare) {
        left = { k: 'col', name: left.v.v, path: [], span: left.span };
      }
      left = { k: 'bin', op: op[0], l: left, r: right, opSpan, span: { s: left.span.s, e: right.span.e } };
    }
  }

  unary(rowCond: boolean): Expr {
    const s = this.i;
    if (this.at('not') && /[\s(]/.test(this.src[this.i + 3] ?? '')) {
      this.i += 3;
      this.ws();
      const e = this.expr(rowCond, 55);
      return { k: 'not', e, span: { s, e: e.span.e } };
    }
    if (this.at('if') && /\s/.test(this.src[this.i + 2] ?? '')) return this.ifExpr();
    const v = this.argValue(false, rowCond);
    if (rowCond && v.k === 'lit' && v.v.t === 'string' && (v as any).bare) {
      // a bare word alone in a row condition is a column (a bool column)
      const save = this.i;
      this.ws();
      const next = OPS.find(([o]) => this.at(o));
      this.i = save;
      if (!next) return { k: 'col', name: v.v.v, path: [], span: v.span };
    }
    return v;
  }

  ifExpr(): Expr {
    const s = this.i;
    this.i += 2;
    this.ws();
    const cond = this.expr(false);
    this.ws();
    const then = this.braceBlock();
    let els: Block | Expr | null = null;
    const save = this.i;
    this.ws();
    if (this.at('else') && /[\s{]/.test(this.src[this.i + 4] ?? '')) {
      this.i += 4;
      this.ws();
      if (this.at('if') && /\s/.test(this.src[this.i + 2] ?? '')) els = this.ifExpr();
      else els = this.braceBlock();
    } else this.i = save;
    return { k: 'if', cond, then, else: els, span: { s, e: this.i } };
  }

  cellPath(): PathSeg[] {
    const path: PathSeg[] = [];
    while (this.c === '.' && this.src[this.i + 1] !== '.') {
      this.i++;
      const s = this.i;
      let key: string | number;
      if (this.c === '"' || this.c === "'" || this.c === '`') key = this.stringLit();
      else {
        const m = /^[^\s.|;(){}\[\]?,]+/.exec(this.src.slice(this.i));
        if (!m) break;
        this.i += m[0].length;
        key = /^\d+$/.test(m[0]) ? Number(m[0]) : m[0];
      }
      let optional = false;
      if (this.c === '?') {
        optional = true;
        this.i++;
      }
      path.push({ key, optional, span: { s, e: this.i } });
    }
    return path;
  }

  stringLit(): string {
    const q = this.c!;
    const open = this.i;
    this.i++;
    let out = '';
    while (this.c !== q) {
      if (this.c === undefined) this.eof(q, open);
      if (q === '"' && this.c === '\\') {
        const n = this.src[this.i + 1];
        const map: Record<string, string> = { n: '\n', t: '\t', r: '\r', '"': '"', '\\': '\\', '/': '/', '(': '(', ')': ')', '{': '{', '}': '}', $: '$', e: '\x1b', '0': '\0' };
        if (n === 'u' && this.src[this.i + 2] === '{') {
          const end = this.src.indexOf('}', this.i);
          out += String.fromCodePoint(parseInt(this.src.slice(this.i + 3, end), 16));
          this.i = end + 1;
          continue;
        }
        out += map[n] ?? '\\' + n;
        this.i += 2;
        continue;
      }
      out += this.c;
      this.i++;
    }
    this.i++;
    return out;
  }

  /** $"...(expr)..." and $'...(expr)...' */
  interp(): Expr {
    const s = this.i;
    this.i++;
    const q = this.c!;
    const open = this.i;
    this.i++;
    const parts: (string | Block)[] = [];
    let cur = '';
    while (this.c !== q) {
      if (this.c === undefined) this.eof(q, open);
      if (this.c === '(') {
        if (cur) parts.push(cur);
        cur = '';
        this.i++;
        parts.push(this.block(')'));
        this.i++;
        continue;
      }
      if (q === '"' && this.c === '\\') {
        const n = this.src[this.i + 1];
        const map: Record<string, string> = { n: '\n', t: '\t', '"': '"', '\\': '\\', '(': '(', ')': ')' };
        cur += map[n] ?? '\\' + n;
        this.i += 2;
        continue;
      }
      cur += this.c;
      this.i++;
    }
    this.i++;
    if (cur) parts.push(cur);
    return { k: 'interp', parts, span: { s, e: this.i } };
  }

  /** one value: literal, variable, list, record, closure, subexpression, string or bare word */
  argValue(rawWords = false, rowCond = false): Expr {
    const s = this.i;
    const c = this.c;
    let ex: Expr;
    if (c === '$' && (this.src[this.i + 1] === '"' || this.src[this.i + 1] === "'")) ex = this.interp();
    else if (c === '$') {
      const m = /^\$([A-Za-z_][\w-]*|\$)/.exec(this.src.slice(this.i));
      if (!m) this.err('nu::parser::parse_mismatch', 'Parse mismatch during operation.', { s, e: s + 1 }, 'expected variable');
      this.i += m[0].length;
      const path = this.cellPath();
      ex = { k: 'var', name: m[1], path, span: { s, e: this.i } };
    } else if (c === '"' || c === "'" || c === '`') {
      const v = this.stringLit();
      ex = { k: 'lit', v: str(v), span: { s, e: this.i } };
    } else if (c === '[') ex = this.listLit();
    else if (c === '{') ex = this.braceValue();
    else if (c === '(') {
      this.i++;
      const body = this.block(')');
      this.i++;
      const path = this.cellPath();
      ex = { k: 'sub', body, path, span: { s, e: this.i } };
    } else {
      ex = this.word(rawWords, rowCond);
    }
    // ranges: 1..5, $a..$b
    if (!rawWords && this.at('..') && ex.k !== 'range') {
      this.i += 2;
      let incl = true;
      if (this.c === '<') {
        incl = false;
        this.i++;
      }
      const to = /[\s|;)\]}]/.test(this.c ?? ' ') ? null : this.argValue();
      ex = { k: 'range', from: ex, to, incl, span: { s, e: this.i } };
    }
    return ex;
  }

  word(raw: boolean, rowCond: boolean): Expr {
    const s = this.i;
    const m = /^[^\s|;()\[\]{},]+/.exec(this.src.slice(this.i));
    if (!m) {
      if (this.c === undefined) this.eof('value', s);
      this.err('nu::parser::parse_mismatch', 'Parse mismatch during operation.', { s, e: s + 1 }, 'expected value');
    }
    let w = m[0];
    // stop a word before `..` so `1..5` is a range
    const dots = w.indexOf('..');
    if (!raw && dots > 0 && /^-?\d/.test(w)) w = w.slice(0, dots);
    if (rowCond) {
      // stop before an operator glued to the word: size>10b
      const om = /^[A-Za-z_][\w-]*(?=[<>=!])/.exec(w);
      if (om) w = om[0];
    }
    this.i += w.length;
    const span = { s, e: this.i };
    if (raw) return { k: 'lit', v: str(w), span };
    const lit = literal(w);
    if (lit) return { k: 'lit', v: lit, span };
    const e: Expr = { k: 'lit', v: str(w.replace(/^~(?=\/|$)/, '~')), span };
    (e as any).bare = true;
    return e;
  }

  listLit(): Expr {
    const s = this.i;
    this.i++;
    const items: Expr[] = [];
    for (;;) {
      this.wsnl();
      if (this.c === ',') {
        this.i++;
        continue;
      }
      if (this.c === undefined) this.eof(']', s);
      if (this.c === ']') {
        this.i++;
        break;
      }
      if (this.c === ';' && items.length === 1 && items[0].k === 'list') {
        // table literal: [[a b]; [1 2] [3 4]]
        this.i++;
        const cols = (items[0] as any).items as Expr[];
        const rows: Expr[][] = [];
        for (;;) {
          this.wsnl();
          if (this.c === ',') {
            this.i++;
            continue;
          }
          if (this.c === undefined) this.eof(']', s);
          if (this.c === ']') {
            this.i++;
            return { k: 'table', cols, rows, span: { s, e: this.i } };
          }
          const r = this.listLit();
          rows.push((r as any).items);
        }
      }
      items.push(this.argValue());
    }
    return { k: 'list', items, span: { s, e: this.i } };
  }

  /** `{a: 1}` is a record, `{|x| ...}` and `{ ... }` are closures */
  braceValue(): Expr {
    const s = this.i;
    let j = this.i + 1;
    while (/\s/.test(this.src[j] ?? '')) j++;
    const rest = this.src.slice(j);
    const isRecord = rest.startsWith('}') || /^("[^"]*"|'[^']*'|[^\s:|{}()\[\]$"']+)\s*:(?!:)/.test(rest);
    if (isRecord) {
      this.i++;
      const fields: [Expr, Expr][] = [];
      for (;;) {
        this.wsnl();
        if (this.c === ',') {
          this.i++;
          continue;
        }
        if (this.c === undefined) this.eof('}', s);
        if (this.c === '}') {
          this.i++;
          break;
        }
        let key: Expr;
        const ks = this.i;
        if (this.c === '"' || this.c === "'") key = { k: 'lit', v: str(this.stringLit()), span: { s: ks, e: this.i } };
        else {
          const m = /^[^\s:,{}]+/.exec(this.src.slice(this.i))!;
          this.i += m[0].length;
          key = { k: 'lit', v: str(m[0]), span: { s: ks, e: this.i } };
        }
        this.ws();
        if (this.c !== ':') this.err('nu::parser::parse_mismatch', 'Parse mismatch during operation.', { s: this.i, e: this.i + 1 }, "expected ':'");
        this.i++;
        this.wsnl();
        fields.push([key, this.argValue()]);
      }
      return { k: 'record', fields, span: { s, e: this.i } };
    }
    this.i++;
    let params: string[] = [];
    this.ws();
    if (this.c === '|') {
      const end = this.src.indexOf('|', this.i + 1);
      if (end < 0) this.eof('|', this.i);
      params = this.src
        .slice(this.i + 1, end)
        .split(',')
        .map((x) => x.trim().replace(/:.*$/, ''))
        .filter(Boolean);
      this.i = end + 1;
    }
    const body = this.block('}');
    this.i++;
    return { k: 'closure', params, body, src: this.src.slice(s, this.i), span: { s, e: this.i } };
  }
}

/** numbers, sizes, durations, booleans and null written as a word */
export function literal(w: string): NuVal | null {
  if (w === 'true') return bool(true);
  if (w === 'false') return bool(false);
  if (w === 'null') return NOTHING;
  const n = /^(-?)(0x[0-9a-fA-F]+|0b[01]+|0o[0-7]+|\d[\d_]*(?:\.\d[\d_]*)?(?:[eE][+-]?\d+)?|\.\d+)([A-Za-zµ]*)$/.exec(w);
  if (!n) return null;
  const sign = n[1] ? -1 : 1;
  const numText = n[2].replace(/_/g, '');
  const num = /^0[xbo]/.test(numText) ? parseInt(numText.slice(2), numText[1] === 'x' ? 16 : numText[1] === 'b' ? 2 : 8) : Number(numText);
  const unit = n[3];
  if (!unit) return /[.eE]/.test(numText) && !/^0x/.test(numText) ? float(sign * num) : int(sign * num);
  const u = unit.toLowerCase();
  if (u in SIZE_UNITS) return fsize(sign * num * SIZE_UNITS[u]);
  if (unit in DUR_UNITS) return { t: 'duration', v: sign * num * DUR_UNITS[unit] };
  return null;
}
