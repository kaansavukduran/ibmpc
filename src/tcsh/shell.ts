// tcsh 6.24 (FreeBSD's /bin/tcsh): the C shell syntax on top of the bash engine.
// Handled here: set, setenv, unset, unsetenv, alias, unalias, foreach, if/then/else/endif,
// $status, $cwd, csh error messages, >& and |&. Other lines run in the shared engine.
import { Shell, Host, ShellOptions, ExitSignal } from '../shell/shell';
import { VFS } from '../shell/vfs';
import { IncompleteInput } from '../shell/parser';

/** shell variables that tcsh always has */
const SPECIAL = new Set(['status', 'cwd', 'user', 'home', 'path', 'shell', 'term', 'prompt', 'version', 'tcsh', 'histchars', 'history', 'savehist', '?', '$', '0', 'HOME', 'PATH', 'USER', 'SHELL', 'TERM', 'PWD', 'LANG', 'EDITOR', 'PAGER', 'ENV', 'BLOCKSIZE', 'HOSTNAME', 'OLDPWD']);

export class TcshShell extends Shell {
  /** shell variables (set) that are not environment variables (setenv) */
  cshVars = new Map<string, string>();

  constructor(fs: VFS, opt: ShellOptions, host: Host) {
    super(fs, opt, host);
    this.cshVars.set('prompt', '%N@%m:%~ %# ');
    this.cshVars.set('shell', '/bin/tcsh');
    this.cshVars.set('version', 'tcsh 6.24.16 (Astron) 2025-07-09 (x86_64-amd-FreeBSD) options wide,nls,dl,al,kan,sm,rh,color,filec');
    this.cshVars.set('history', '1000');
    this.cshVars.set('autolist', 'ambiguous');
  }

  /** the value of a variable the way tcsh sees it */
  cshGet(name: string): string | undefined {
    switch (name) {
      case 'status':
      case '?':
        return String(this.lastCode);
      case 'cwd':
        return this.cwd;
      case 'user':
        return this.root ? 'root' : this.opt.user;
      case 'home':
        return this.getVar('HOME');
      case 'term':
        return this.getVar('TERM');
      case 'path':
        return (this.getVar('PATH') ?? '').split(':').join(' ');
    }
    return this.cshVars.get(name) ?? this.getVar(name);
  }

  shErr(arg: string, code: Parameters<Shell['shErr']>[1]): string {
    if (code === 'notfound') return `${arg}: Command not found.\n`;
    if (code === 'perm') return `${arg}: Permission denied.\n`;
    return super.shErr(arg, code).replace(/^tcsh: (.*)\n$/, '$1.\n');
  }

  builtinErr(builtin: string, msg: string): string {
    // tcsh: "x: No such file or directory." without the builtin name
    if (builtin === 'cd') return `${msg.replace(/^can't cd to /, '')}.\n`;
    return `${builtin}: ${msg}.\n`;
  }

  /** foreach ... end and if (...) then ... endif need more lines */
  check(src: string): void {
    let depth = 0;
    let kind = '';
    for (const raw of src.split('\n')) {
      const l = raw.trim();
      if (/^foreach\s/.test(l) || /^while\s*\(/.test(l)) {
        depth++;
        kind = l.startsWith('foreach') ? 'foreach' : 'while';
      } else if (/^if\s*\(.*\)\s*then$/.test(l)) {
        depth++;
        kind = 'if';
      } else if (l === 'end' || l === 'endif') depth--;
    }
    if (depth > 0) throw new IncompleteInput(kind);
  }

  /** run one interactive line (or a block of lines) */
  async run(src: string, opts: { history?: boolean } = {}): Promise<number> {
    const lines = src.split('\n');
    const first = lines[0].trim();
    // a block: foreach, while, if-then
    if (lines.length > 1 || /^(foreach|while)\b/.test(first) || /^if\s*\(.*\)\s*then$/.test(first)) return this.report(src, opts, () => this.block(lines));
    const out = this.cshLine(first);
    if (out !== null) return this.report(src, opts, out);
    const tr = this.translate(src);
    if (tr === src) return super.run(src, opts);
    // observers and history see the line as the user typed it
    if (opts.history !== false && src.trim() && this.history[this.history.length - 1] !== src) this.history.push(src);
    const ex = [...this.onExec];
    const st = [...this.onStart];
    this.onExec.splice(0, this.onExec.length, (r) => ex.forEach((f) => f({ ...r, line: src })));
    this.onStart.splice(0, this.onStart.length, () => st.forEach((f) => f(src)));
    try {
      return await super.run(tr, { history: false });
    } finally {
      this.onExec.splice(0, this.onExec.length, ...ex);
      this.onStart.splice(0, this.onStart.length, ...st);
    }
  }

  /** history, lesson observers and $status for lines handled here */
  private async report(src: string, opts: { history?: boolean }, body: (o: (s: string) => void, e: (s: string) => void) => Promise<number> | number): Promise<number> {
    if (opts.history !== false && src.trim() && this.history[this.history.length - 1] !== src) this.history.push(src);
    for (const f of this.onStart) f(src);
    const out: string[] = [];
    const err: string[] = [];
    let code = 1;
    // lines inside a block write through this.write: keep a copy for the observers
    const orig = this.write;
    this.write = (s) => {
      out.push(s);
      orig(s);
    };
    try {
      code = await body(
        (s) => this.write(s),
        (s) => {
          err.push(s);
          orig(s);
        },
      );
    } catch (e) {
      if (e instanceof ExitSignal) throw e;
      const m = `${(e as Error).message}\n`;
      err.push(m);
      orig(m);
      code = 1;
    } finally {
      this.write = orig;
    }
    this.lastCode = code;
    for (const f of this.onExec) f({ line: src, code, out: out.join(''), err: err.join('') });
    return code;
  }

  /** a variable that is not set: "x: Undefined variable." (outside single quotes) */
  private undefinedVar(line: string): string | null {
    let q = '';
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (q === "'") {
        if (c === "'") q = '';
        continue;
      }
      if (c === "'" && !q) q = "'";
      else if (c === '"') q = q ? '' : '"';
      else if (c === '\\') i++;
      else if (c === '$') {
        const m = /^\{?([A-Za-z_][A-Za-z0-9_]*|[?$0-9])/.exec(line.slice(i + 1));
        if (m && this.cshGet(m[1]) === undefined && !SPECIAL.has(m[1])) return m[1];
      }
    }
    return null;
  }

  /** csh syntax that the bash engine does not know; null: let the engine run the line */
  private cshLine(line: string): ((o: (s: string) => void, e: (s: string) => void) => number | Promise<number>) | null {
    const words = line.split(/\s+/);
    const w0 = words[0];
    if (!line) return null;
    if (/^\$\(/.test(line) || /\$\(/.test(line.replace(/'[^']*'/g, ''))) return (_o, e) => (e('Illegal variable name.\n'), 1);
    const undef = this.undefinedVar(line);
    if (undef && !/^(set|setenv|unset|unsetenv|alias)$/.test(w0)) return (_o, e) => (e(`${undef}: Undefined variable.\n`), 1);
    // Bourne shell forms
    if (/^[A-Za-z_][A-Za-z0-9_]*=/.test(w0)) return (_o, e) => (e(`${w0}: Command not found.\n`), 1);
    if (w0 === 'export') return (_o, e) => (e('export: Command not found.\n'), 1);
    if (w0 === 'set') return (o, e) => this.cshSet(line.slice(3).trim(), o, e);
    if (w0 === 'setenv') {
      return (o) => {
        if (words.length === 1) {
          for (const k of [...this.exported].sort()) o(`${k}=${this.getVar(k) ?? ''}\n`);
          return 0;
        }
        const v = this.cshExpand(words.slice(2).join(' '));
        this.setVar(words[1], v);
        this.exported.add(words[1]);
        return 0;
      };
    }
    if (w0 === 'unset' || w0 === 'unsetenv') {
      return () => {
        for (const n of words.slice(1)) {
          if (w0 === 'unset') this.cshVars.delete(n);
          else {
            this.vars.delete(n);
            this.exported.delete(n);
          }
        }
        return 0;
      };
    }
    if (w0 === 'alias') {
      return (o) => {
        if (words.length === 1) {
          for (const [k, v] of [...this.aliases].sort((a, b) => (a[0] < b[0] ? -1 : 1))) o(`${k}\t${/\s/.test(v) ? `(${v})` : v}\n`);
          return 0;
        }
        const rest = line.replace(/^alias\s+\S+\s*/, '');
        if (!rest) {
          const v = this.aliases.get(words[1]);
          if (v) o(v + '\n');
          return 0;
        }
        this.aliases.set(words[1], unquote(rest));
        return 0;
      };
    }
    if (w0 === 'unalias') return () => (words.slice(1).forEach((n) => this.aliases.delete(n)), 0);
    if (w0 === 'rehash') return () => 0;
    if (w0 === 'echo' && /\$\?[A-Za-z_]/.test(line)) {
      // $?name: 1 when the variable is set
      return (o) => (o(this.cshExpand(line.slice(5)).replace(/\$\?([A-Za-z_][A-Za-z0-9_]*)/g, (_m, n) => (this.cshGet(n) === undefined ? '0' : '1')) + '\n'), 0);
    }
    if (/^if\s*\(/.test(line)) {
      // if (expr) command
      const m = /^if\s*\((.*)\)\s*(.+)$/.exec(line);
      if (!m) return (_o, e) => (e('if: Empty if.\n'), 1);
      return async () => (this.test(m[1]) ? this.runInner(m[2]) : 0);
    }
    if (w0 === 'history') {
      return (o) => {
        const n = Number(words[1]) || this.history.length;
        const start = Math.max(0, this.history.length - n);
        const time = new Date();
        const hm = `${String(time.getHours()).padStart(2, ' ')}:${String(time.getMinutes()).padStart(2, '0')}`;
        this.history.slice(start).forEach((h, i) => o(`${String(start + i + 1).padStart(6)}  ${hm}   ${h}\n`));
        return 0;
      };
    }
    return null;
  }

  private cshSet(arg: string, o: (s: string) => void, e: (s: string) => void): number {
    if (!arg) {
      const all = new Map(this.cshVars);
      all.set('cwd', this.cwd);
      all.set('home', this.getVar('HOME') ?? '');
      all.set('path', `(${this.cshGet('path')})`);
      all.set('status', String(this.lastCode));
      all.set('user', this.cshGet('user')!);
      all.set('term', this.getVar('TERM') ?? '');
      for (const [k, v] of [...all].sort((a, b) => (a[0] < b[0] ? -1 : 1))) o(`${k}\t${v}\n`);
      return 0;
    }
    const m = /^([A-Za-z_][A-Za-z0-9_]*)\s*(?:=\s*(.*))?$/.exec(arg);
    if (!m) {
      e('set: Variable name must begin with a letter.\n');
      return 1;
    }
    let v = m[2] ?? '';
    if (/^\(.*\)$/.test(v)) v = v.slice(1, -1).trim().split(/\s+/).join(' ');
    v = this.cshExpand(unquote(v));
    if (m[1] === 'path') {
      this.setVar('PATH', v.split(/\s+/).join(':'));
      return 0;
    }
    this.cshVars.set(m[1], v);
    return 0;
  }

  /** $name and $status in a word (no command substitution) */
  private cshExpand(s: string): string {
    return s.replace(/\$\{?([A-Za-z_][A-Za-z0-9_]*|[?$])\}?/g, (_m, n) => this.cshGet(n) ?? '');
  }

  /** tcsh expressions: ==, !=, -e/-d/-f/-r/-w/-x file, !, numbers */
  test(expr: string): boolean {
    const x = this.cshExpand(expr.trim());
    let m = /^!\s*(.*)$/.exec(x);
    if (m) return !this.test(m[1]);
    m = /^-([edfrwxz])\s+(\S+)$/.exec(x);
    if (m) {
      const n = this.fs.lookup(this.abs(m[2]));
      switch (m[1]) {
        case 'e':
          return !!n;
        case 'd':
          return n?.type === 'dir';
        case 'f':
          return n?.type === 'file';
        case 'z':
          return !!n && (n.content ?? '').length === 0;
        default:
          return !!n;
      }
    }
    m = /^(.*?)\s*(==|!=|>=|<=|>|<|=~|!~)\s*(.*)$/.exec(x);
    if (m) {
      const a = unquote(m[1].trim());
      const b = unquote(m[3].trim());
      const na = Number(a);
      const nb = Number(b);
      switch (m[2]) {
        case '==':
          return a === b;
        case '!=':
          return a !== b;
        case '>':
          return na > nb;
        case '<':
          return na < nb;
        case '>=':
          return na >= nb;
        case '<=':
          return na <= nb;
        case '=~':
          return globMatch(a, b);
        case '!~':
          return !globMatch(a, b);
      }
    }
    return x !== '' && x !== '0';
  }

  /** run a line inside a block or an if */
  private async runInner(line: string): Promise<number> {
    const h = this.cshLine(line.trim());
    if (h) {
      const c = await h(this.write, this.write);
      this.lastCode = c;
      return c;
    }
    const was = [...this.onExec];
    const ws = [...this.onStart];
    this.onExec.length = 0;
    this.onStart.length = 0;
    try {
      return await super.run(this.translate(line), { history: false });
    } finally {
      this.onExec.push(...was);
      this.onStart.push(...ws);
    }
  }

  private async block(lines: string[]): Promise<number> {
    let i = 0;
    let code = 0;
    const body = (from: number, stopAt: RegExp[]): [string[], number] => {
      let depth = 0;
      const out: string[] = [];
      for (let k = from; k < lines.length; k++) {
        const l = lines[k].trim();
        if (/^(foreach|while)\b/.test(l) || /^if\s*\(.*\)\s*then$/.test(l)) depth++;
        if (depth === 0 && stopAt.some((r) => r.test(l))) return [out, k];
        if (l === 'end' || l === 'endif') depth--;
        out.push(lines[k]);
      }
      return [out, lines.length];
    };
    while (i < lines.length) {
      const l = lines[i].trim();
      const fe = /^foreach\s+([A-Za-z_][A-Za-z0-9_]*)\s*\((.*)\)\s*$/.exec(l);
      if (fe) {
        const [inner, end] = body(i + 1, [/^end$/]);
        const items = await this.words(fe[2]);
        for (const it of items) {
          this.cshVars.set(fe[1], it);
          code = await this.block(inner);
        }
        i = end + 1;
        continue;
      }
      if (/^foreach\b/.test(l)) {
        this.write('foreach: Words not parenthesized.\n');
        return 1;
      }
      const wh = /^while\s*\((.*)\)\s*$/.exec(l);
      if (wh) {
        const [inner, end] = body(i + 1, [/^end$/]);
        let guard = 0;
        while (this.test(wh[1]) && guard++ < 1000) code = await this.block(inner);
        i = end + 1;
        continue;
      }
      const iff = /^if\s*\((.*)\)\s*then$/.exec(l);
      if (iff) {
        const [yes, mid] = body(i + 1, [/^else$/, /^endif$/]);
        let no: string[] = [];
        let end = mid;
        if (lines[mid]?.trim() === 'else') [no, end] = body(mid + 1, [/^endif$/]);
        code = await this.block(this.test(iff[1]) ? yes : no);
        i = end + 1;
        continue;
      }
      if (l) code = await this.runInner(lines[i]);
      i++;
    }
    return code;
  }

  /** the words of a foreach list, with globs expanded by the engine */
  private async words(list: string): Promise<string[]> {
    const e = this.cshExpand(list);
    if (!/[*?[]/.test(e)) return e.trim().split(/\s+/).filter(Boolean);
    let out = '';
    const w = this.write;
    this.write = (s) => (out += s);
    const was = [...this.onExec];
    this.onExec.length = 0;
    try {
      await super.run(`printf '%s\\n' ${e}`, { history: false });
    } finally {
      this.write = w;
      this.onExec.push(...was);
    }
    return out.split('\n').filter(Boolean);
  }

  /** csh forms the engine understands differently: $status, $cwd, >&, |& */
  translate(line: string): string {
    let s = line.replace(/\$\{?status\}?/g, '$?').replace(/\$\{?cwd\}?/g, '$PWD');
    s = s.replace(/\|&/g, '2>&1 |').replace(/>&\s*(\S+)/g, '> $1 2>&1');
    // shell variables (set) become words; environment variables stay for the engine
    s = s.replace(/\$\{?([a-z_][A-Za-z0-9_]*)\}?/g, (m, n) => (this.cshVars.has(n) ? quoteVal(this.cshVars.get(n)!) : m));
    return s;
  }
}

function unquote(s: string): string {
  const t = s.trim();
  if ((t.startsWith("'") && t.endsWith("'")) || (t.startsWith('"') && t.endsWith('"'))) return t.slice(1, -1);
  return t;
}

function quoteVal(v: string): string {
  return /^[A-Za-z0-9_./:@%+-]*$/.test(v) ? v : `'${v.replace(/'/g, "'\\''")}'`;
}

function globMatch(s: string, pat: string): boolean {
  const re = new RegExp('^' + pat.replace(/[.+^${}()|\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$');
  return re.test(s);
}
