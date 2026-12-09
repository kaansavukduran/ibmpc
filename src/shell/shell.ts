import { VFS, FsError, ERRTEXT, normalize, join, basename } from './vfs';
import { parse, Node, Redir, IncompleteInput, ShellSyntaxError } from './parser';
import { arith } from './arith';
import { MANPAGES } from './manpages';

export type ShellName = 'bash' | 'zsh' | 'sh';
export type Flavor = 'gnu' | 'bsd';

export interface Host {
  readLine(prompt: string, hidden?: boolean): Promise<string | null>;
  pager(text: string, title?: string): Promise<void>;
  editor?(path: string, content: string): Promise<string | null>;
  clear(): void;
  cols(): number;
  rows(): number;
  setClipboard?(s: string): void;
  getClipboard?(): Promise<string>;
  openUrl?(url: string): void;
  speak?(s: string): void;
}

export interface Ctx {
  sh: Shell;
  args: string[];
  stdin: string;
  out(s: string): void;
  err(s: string): void;
  isTTY: boolean;
  inTTY: boolean;
  name: string;
}

export type CmdFn = (ctx: Ctx) => Promise<number> | number;

export interface CommandDef {
  fn: CmdFn;
  /** where the binary "lives"; undefined for builtins */
  dir?: string;
  /** only available for these flavors */
  only?: Flavor;
  builtin?: boolean;
  /** the command prints its own --help text */
  ownHelp?: boolean;
}

export const registry = new Map<string, CommandDef>();
export function def(name: string, d: CommandDef | CmdFn) {
  registry.set(name, typeof d === 'function' ? { fn: d, dir: '/usr/bin' } : d);
}

export class ExitSignal {
  constructor(public code: number) {}
}
class ReturnSignal {
  constructor(public code: number) {}
}
class Interrupt {}

export interface ShellOptions {
  name: ShellName;
  flavor: Flavor;
  user: string;
  host: string;
  home: string;
  /** Ubuntu prints "x: command not found" via command-not-found handler */
  ubuntuCnf?: boolean;
}

export interface ExecRecord {
  line: string;
  code: number;
  out: string;
  err: string;
}

export class Shell {
  fs: VFS;
  opt: ShellOptions;
  cwd: string;
  oldpwd = '';
  vars = new Map<string, string>();
  exported = new Set<string>();
  aliases = new Map<string, string>();
  funcs = new Map<string, Node>();
  history: string[] = [];
  positional: string[] = [];
  lastCode = 0;
  pid = 2000 + Math.floor(Math.random() * 3000);
  umask = 0o002;
  root = false;
  interrupted = false;
  write: (s: string) => void = () => {};
  host: Host;
  /** observers (lesson engine) */
  onExec: ((r: ExecRecord) => void)[] = [];
  /** called when an interactive command line starts (before it runs) */
  onStart: ((line: string) => void)[] = [];
  private aliasDepth = new Set<string>();
  startTime = Date.now();
  sudoUntil = 0;
  /** extra message for an unknown command (Ubuntu command-not-found) */
  cnfHook?: (name: string) => string | null;

  constructor(fs: VFS, opt: ShellOptions, host: Host) {
    this.fs = fs;
    this.opt = opt;
    this.host = host;
    this.cwd = opt.home;
    fs.user = opt.user;
    fs.group = opt.user;
    const env: Record<string, string> = {
      HOME: opt.home,
      USER: opt.user,
      LOGNAME: opt.user,
      SHELL: opt.name === 'zsh' ? '/bin/zsh' : '/bin/bash',
      PATH: opt.flavor === 'bsd' ? '/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin' : '/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin',
      PWD: opt.home,
      LANG: 'en_US.UTF-8',
      TERM: opt.flavor === 'bsd' ? 'xterm-256color' : 'xterm-256color',
      HOSTNAME: opt.host,
    };
    for (const [k, v] of Object.entries(env)) {
      this.vars.set(k, v);
      if (k !== 'HOSTNAME') this.exported.add(k);
    }
  }

  get name() {
    return this.opt.name;
  }

  // ---------- path helpers ----------
  abs(p: string): string {
    if (p === '~' || p.startsWith('~/')) p = this.opt.home + p.slice(1);
    return this.fs.resolve(this.cwd, p);
  }

  /** Display path with ~ for home */
  tildify(p: string): string {
    const h = this.opt.home;
    if (p === h) return '~';
    if (p.startsWith(h + '/')) return '~' + p.slice(h.length);
    return p;
  }

  getVar(name: string): string | undefined {
    switch (name) {
      case '?':
        return String(this.lastCode);
      case '$':
        return String(this.pid);
      case '#':
        return String(this.positional.length);
      case '@':
      case '*':
        return this.positional.join(' ');
      case '0':
        return this.opt.name === 'zsh' ? 'zsh' : 'bash';
      case 'RANDOM':
        return String(Math.floor(Math.random() * 32768));
      case 'PWD':
        return this.cwd;
      case 'OLDPWD':
        return this.oldpwd || undefined;
      case 'SECONDS':
        return String(Math.floor((Date.now() - this.startTime) / 1000));
      case 'UID':
        return this.root ? '0' : '1000';
    }
    if (/^[1-9]$/.test(name)) return this.positional[Number(name) - 1];
    return this.vars.get(name);
  }

  setVar(name: string, value: string) {
    this.vars.set(name, value);
  }

  // ---------- error text ----------
  /** shell-level error like "bash: x: No such file or directory" */
  shErr(arg: string, code: FsError['code'] | 'notfound' | 'perm'): string {
    const text = code === 'notfound' ? 'command not found' : code === 'perm' ? 'Permission denied' : ERRTEXT[code];
    if (this.opt.name === 'zsh') return `zsh: ${text.charAt(0).toLowerCase() + text.slice(1)}: ${arg}\n`;
    if (code === 'notfound' && this.opt.ubuntuCnf) return `${arg}: command not found\n`;
    return `${this.opt.name}: ${arg}: ${text}\n`;
  }

  /** builtin error, e.g. bash: cd: x: No such file or directory */
  builtinErr(builtin: string, msg: string): string {
    if (this.opt.name === 'zsh') return `${builtin}: ${msg}\n`;
    return `${this.opt.name}: ${builtin}: ${msg}\n`;
  }

  // ---------- run ----------
  /** Throws IncompleteInput if more lines are needed. */
  check(src: string): void {
    parse(src);
  }

  async run(src: string, opts: { history?: boolean } = {}): Promise<number> {
    const line = src;
    if (opts.history !== false && src.trim()) {
      if (this.history[this.history.length - 1] !== src) this.history.push(src);
    }
    for (const f of this.onStart) f(src);
    let tree: Node;
    const errChunks: string[] = [];
    const outChunks: string[] = [];
    const origWrite = this.write;
    // tee output for lesson observers
    this.write = (s) => {
      outChunks.push(s);
      origWrite(s);
    };
    this.interrupted = false;
    try {
      try {
        tree = parse(src);
      } catch (e) {
        if (e instanceof ShellSyntaxError) {
          const msg = this.opt.name === 'zsh' ? `zsh: parse error near \`${e.token === 'newline' ? '\\n' : e.token}'\n` : `${this.opt.name}: ${e.message}\n`;
          errChunks.push(msg);
          this.write(msg);
          this.lastCode = 2;
          return 2;
        }
        throw e;
      }
      const code = await this.exec(tree, { stdin: '', out: this.write, err: (s) => { errChunks.push(s); this.write(s); }, isTTY: true, inTTY: true });
      this.lastCode = code;
      return code;
    } catch (e) {
      if (e instanceof ExitSignal) throw e;
      if (e instanceof Interrupt) {
        this.lastCode = 130;
        return 130;
      }
      if (e instanceof IncompleteInput) throw e;
      if (e instanceof ZshNoMatch) {
        const m = `zsh: ${e.message}\n`;
        errChunks.push(m);
        this.write(m);
        this.lastCode = 1;
        return 1;
      }
      const msg = `${this.opt.name}: internal error: ${(e as Error).message}\n`;
      this.write(msg);
      this.lastCode = 1;
      return 1;
    } finally {
      this.write = origWrite;
      const rec = { line, code: this.lastCode, out: outChunks.join(''), err: errChunks.join('') };
      for (const f of this.onExec) f(rec);
    }
  }

  /** run and capture output (for $(...) and tests) */
  async capture(src: string): Promise<{ out: string; err: string; code: number }> {
    let out = '';
    let err = '';
    const tree = parse(src);
    const code = await this.exec(tree, { stdin: '', out: (s) => (out += s), err: (s) => (err += s), isTTY: false, inTTY: false });
    return { out, err, code };
  }

  interrupt() {
    this.interrupted = true;
  }

  checkInterrupt() {
    if (this.interrupted) throw new Interrupt();
  }

  sleep(ms: number): Promise<void> {
    return new Promise((res, rej) => {
      const start = Date.now();
      const tick = () => {
        if (this.interrupted) return rej(new Interrupt());
        if (Date.now() - start >= ms) return res();
        setTimeout(tick, Math.min(50, ms));
      };
      tick();
    });
  }

  private async exec(n: Node, io: IO): Promise<number> {
    this.checkInterrupt();
    switch (n.t) {
      case 'simple':
        return this.execSimple(n, io);
      case 'pipe': {
        let input = io.stdin;
        let code = 0;
        for (let i = 0; i < n.cmds.length; i++) {
          const last = i === n.cmds.length - 1;
          let buf = '';
          code = await this.exec(n.cmds[i], {
            stdin: input,
            out: last ? io.out : (s) => (buf += s),
            err: io.err,
            isTTY: last ? io.isTTY : false,
            inTTY: i === 0 ? io.inTTY : false,
          });
          input = buf;
        }
        if (n.neg) code = code === 0 ? 1 : 0;
        this.lastCode = code;
        return code;
      }
      case 'andor': {
        let code = await this.exec(n.first, io);
        this.lastCode = code;
        for (const [op, node] of n.rest) {
          if ((op === '&&' && code === 0) || (op === '||' && code !== 0)) {
            code = await this.exec(node, io);
            this.lastCode = code;
          }
        }
        return code;
      }
      case 'list': {
        let code = 0;
        for (const it of n.items) {
          if (it.bg) {
            // background jobs run to completion immediately in this simulator
            io.out(`[1] ${this.pid + 17}\n`);
          }
          code = await this.exec(it.node, io);
          this.lastCode = code;
          if (it.bg) io.out(`[1]+  Done                    ${'(job)'}\n`);
        }
        return code;
      }
      case 'if': {
        for (const [cond, body] of n.clauses) {
          const c = await this.exec(cond, io);
          if (c === 0) return this.exec(body, io);
        }
        if (n.else) return this.exec(n.else, io);
        return 0;
      }
      case 'for': {
        const words: string[] = [];
        if (n.words === null) words.push(...this.positional);
        else for (const w of n.words) words.push(...(await this.expand(w)));
        let code = 0;
        for (const w of words) {
          this.setVar(n.v, w);
          code = await this.exec(n.body, io);
        }
        return code;
      }
      case 'while': {
        let code = 0;
        let guard = 0;
        while (true) {
          const c = await this.exec(n.cond, io);
          if ((c === 0) === n.until) break;
          code = await this.exec(n.body, io);
          if (++guard > 10000) {
            io.err(`${this.opt.name}: loop stopped after 10000 iterations (simulator limit)\n`);
            return 1;
          }
          await new Promise((r) => setTimeout(r, 0));
        }
        return code;
      }
      case 'func':
        this.funcs.set(n.name, n.body);
        return 0;
      case 'group': {
        if (n.subshell) {
          const saved = { cwd: this.cwd, vars: new Map(this.vars) };
          try {
            return await this.exec(n.body, io);
          } finally {
            this.cwd = saved.cwd;
            this.vars = saved.vars;
          }
        }
        return this.exec(n.body, io);
      }
    }
  }

  private async execSimple(n: Extract<Node, { t: 'simple' }>, io: IO): Promise<number> {
    // alias expansion
    if (n.words.length && this.aliases.has(n.words[0]) && !this.aliasDepth.has(n.words[0])) {
      const name = n.words[0];
      const src = [this.aliases.get(name)!, ...n.words.slice(1)].join(' ') + n.redirs.map((r) => ` ${r.fd === 1 && r.op !== '&>' ? '' : r.fd}${r.op} ${r.target}`).join('');
      this.aliasDepth.add(name);
      try {
        const pre = n.assigns.map(([k, v]) => `${k}=${v} `).join('');
        return await this.exec(parse(pre + src), io);
      } finally {
        this.aliasDepth.delete(name);
      }
    }

    const words: string[] = [];
    for (const w of n.words) words.push(...(await this.expand(w)));

    const assigns: [string, string][] = [];
    for (const [k, v] of n.assigns) assigns.push([k, (await this.expand(v, false)).join(' ')]);

    if (!words.length) {
      for (const [k, v] of assigns) this.setVar(k, v);
      // redirections with no command still create files
      return this.applyRedirs(n.redirs, io, async () => 0);
    }

    return this.applyRedirs(n.redirs, io, async (rio) => {
      const savedEnv: [string, string | undefined][] = [];
      for (const [k, v] of assigns) {
        savedEnv.push([k, this.vars.get(k)]);
        this.vars.set(k, v);
      }
      try {
        return await this.invoke(words, rio);
      } finally {
        for (const [k, v] of savedEnv) {
          if (v === undefined) this.vars.delete(k);
          else this.vars.set(k, v);
        }
      }
    });
  }

  private async applyRedirs(redirs: Redir[], io: IO, body: (io: IO) => Promise<number>): Promise<number> {
    const rio: IO = { ...io };
    const files: { path: string; append: boolean; buf: string[] }[] = [];
    for (const r of redirs) {
      const target = (await this.expand(r.target)).join(' ');
      if (r.op === '>&') {
        if (target === '1' && r.fd === 2) rio.err = rio.out;
        else if (target === '2' && r.fd === 1) rio.out = rio.err;
        continue;
      }
      const path = this.abs(target);
      if (r.op === '<') {
        try {
          rio.stdin = this.fs.readFile(path);
          rio.inTTY = false;
        } catch (e) {
          io.err(this.shErr(target, (e as FsError).code ?? 'ENOENT'));
          return 1;
        }
        continue;
      }
      // output redirection: create/truncate now
      try {
        const node = this.fs.lookup(path);
        if (node?.type === 'dir') throw new FsError('EISDIR');
        if (r.op === '>>') {
          if (!node) this.fs.writeFile(path, '');
        } else this.fs.writeFile(path, '');
      } catch (e) {
        io.err(this.shErr(target, (e as FsError).code ?? 'ENOENT'));
        return 1;
      }
      const f = { path, append: true, buf: [] as string[] };
      files.push(f);
      const sink = (s: string) => this.fs.writeFile(path, s, true);
      if (r.op === '&>') {
        rio.out = sink;
        rio.err = sink;
      } else if (r.fd === 2) rio.err = sink;
      else rio.out = sink;
      if (r.fd === 1 || r.op === '&>') rio.isTTY = false;
    }
    return body(rio);
  }

  /** find the command and run it */
  async invoke(words: string[], io: IO): Promise<number> {
    const [name, ...args] = words;
    // functions
    const fn = this.funcs.get(name);
    if (fn) {
      const saved = this.positional;
      this.positional = args;
      try {
        return await this.exec(fn, io);
      } catch (e) {
        if (e instanceof ReturnSignal) return e.code;
        throw e;
      } finally {
        this.positional = saved;
      }
    }
    const resolved = this.resolveCommand(name);
    if (!resolved) {
      if (name.includes('/')) {
        io.err(this.shErr(name, 'ENOENT'));
        return 127;
      }
      const extra = this.cnfHook?.(name);
      io.err(extra ?? this.shErr(name, 'notfound'));
      return 127;
    }
    if (resolved.kind === 'script') {
      const node = this.fs.lookup(resolved.path)!;
      if (node.type === 'dir') {
        io.err(this.shErr(name, 'EISDIR'));
        return 126;
      }
      if (!(node.mode & 0o111)) {
        io.err(this.shErr(name, 'perm'));
        return 126;
      }
      const content = node.content ?? '';
      const binary = /^#!binary/.test(content);
      if (binary) {
        const def = registry.get(basename(resolved.path));
        if (def) return this.callDef(def, name, args, io);
        io.err(this.shErr(name, 'notfound'));
        return 127;
      }
      return this.runScript(content, args, io);
    }
    return this.callDef(resolved.def, name, args, io);
  }

  private async callDef(d: CommandDef, name: string, args: string[], io: IO): Promise<number> {
    const ctx: Ctx = { sh: this, args, stdin: io.stdin, out: io.out, err: io.err, isTTY: io.isTTY, inTTY: io.inTTY, name: basename(name) };
    const base = basename(name);
    const page = MANPAGES[base];
    if (args.slice(0, Math.max(0, args.indexOf('--')) || args.length).includes('--help') && this.opt.flavor === 'gnu' && !d.builtin && page && !d.ownHelp) {
      let s = page.synopsis.map((x, i) => `${i ? '  or:  ' : 'Usage: '}${x}`).join('\n') + '\n';
      s += page.body[0] + '\n';
      if (page.options?.length) {
        s += '\n' + page.options.map(([o, t]) => {
          const left = o.startsWith('--') ? `      ${o}` : `  ${o}`;
          return left.length < 30 ? `${left.padEnd(30)}${t}` : `${left}\n${' '.repeat(30)}${t}`;
        }).join('\n') + '\n';
      }
      s += '      --help'.padEnd(30) + 'display this help and exit\n';
      s += `\nFull documentation <https://www.gnu.org/software/coreutils/${base}>\nor available locally via: info '(coreutils) ${base} invocation'\n`;
      io.out(s);
      return 0;
    }
    return d.fn(ctx);
  }

  async runScript(content: string, args: string[], io: IO): Promise<number> {
    const saved = this.positional;
    const savedCwd = this.cwd;
    this.positional = args;
    try {
      const tree = parse(content);
      return await this.exec(tree, io);
    } catch (e) {
      if (e instanceof ExitSignal) return e.code;
      if (e instanceof ShellSyntaxError) {
        io.err(`${this.opt.name}: ${e.message}\n`);
        return 2;
      }
      if (e instanceof IncompleteInput) {
        io.err(`${this.opt.name}: syntax error: unexpected end of file\n`);
        return 2;
      }
      throw e;
    } finally {
      this.positional = saved;
      this.cwd = savedCwd;
    }
  }

  /** Source a file in the current shell (for `source` / `.`) */
  async source(content: string, io: IO): Promise<number> {
    const tree = parse(content);
    return this.exec(tree, io);
  }

  throwReturn(code: number): never {
    throw new ReturnSignal(code);
  }

  resolveCommand(name: string): { kind: 'def'; def: CommandDef; path?: string } | { kind: 'script'; path: string } | null {
    if (name.includes('/')) {
      const p = this.abs(name);
      if (this.fs.lookup(p)) return { kind: 'script', path: p };
      return null;
    }
    const d = registry.get(name);
    if (d?.builtin && (!d.only || d.only === this.opt.flavor)) return { kind: 'def', def: d };
    for (const dir of (this.getVar('PATH') ?? '').split(':')) {
      if (!dir) continue;
      const p = join(dir, name);
      const node = this.fs.lookup(p);
      if (node && node.type === 'file' && node.mode & 0o111) return { kind: 'script', path: p };
    }
    return null;
  }

  /** Where `which` would find a command */
  which(name: string): string | null {
    for (const dir of (this.getVar('PATH') ?? '').split(':')) {
      if (!dir) continue;
      const p = join(dir, name);
      const node = this.fs.lookup(p);
      if (node && node.type === 'file' && node.mode & 0o111) return p;
    }
    return null;
  }

  // ---------------- expansion ----------------
  async expand(raw: string, split = true): Promise<string[]> {
    const out: string[] = [];
    for (const b of braceExpand(raw)) out.push(...(await this.expandOne(b, split)));
    return out;
  }

  private async expandOne(raw: string, split: boolean): Promise<string[]> {
    type Ch = { c: string; q: boolean };
    const fields: Ch[][] = [[]];
    let hadQuote = false;
    let cur = fields[0];
    const pushLit = (s: string, q: boolean) => {
      for (const c of s) cur.push({ c, q });
    };
    const pushExpanded = (s: string, quoted: boolean) => {
      if (quoted || !split) return pushLit(s, true);
      // word splitting on IFS whitespace
      const parts = s.split(/[ \t\n]+/);
      for (let k = 0; k < parts.length; k++) {
        if (k > 0) {
          if (cur.length || hadQuote) {
            cur = [];
            fields.push(cur);
          }
        }
        pushLit(parts[k], true);
      }
    };

    let i = 0;
    const n = raw.length;
    if (raw[0] === '~' && (n === 1 || raw[1] === '/')) {
      pushLit(this.opt.home, true);
      i = 1;
    }
    const readDollar = async (quoted: boolean): Promise<void> => {
      // raw[i] === '$'
      const nx = raw[i + 1];
      if (nx === '(' && raw[i + 2] === '(') {
        const end = raw.indexOf('))', i);
        const expr = raw.slice(i + 3, end);
        i = end + 2;
        try {
          pushExpanded(String(arith(expr, (v) => this.getVar(v) ?? '0')), quoted);
        } catch {
          throw new Error(`${expr}: syntax error`);
        }
        return;
      }
      if (nx === '(') {
        let depth = 0;
        let j = i + 1;
        for (; j < n; j++) {
          if (raw[j] === '(') depth++;
          if (raw[j] === ')') {
            depth--;
            if (!depth) break;
          }
        }
        const src = raw.slice(i + 2, j);
        i = j + 1;
        const r = await this.capture(src).catch(() => ({ out: '', err: '', code: 1 }));
        pushExpanded(r.out.replace(/\n+$/, ''), quoted);
        return;
      }
      if (nx === '{') {
        const end = raw.indexOf('}', i);
        const inner = raw.slice(i + 2, end);
        i = end + 1;
        let m: RegExpExecArray | null;
        if ((m = /^#(\w+)$/.exec(inner))) return pushExpanded(String((this.getVar(m[1]) ?? '').length), quoted);
        if ((m = /^(\w+):?-(.*)$/.exec(inner))) {
          const v = this.getVar(m[1]);
          return pushExpanded(v ? v : (await this.expand(m[2], false)).join(' '), quoted);
        }
        return pushExpanded(this.getVar(inner) ?? '', quoted);
      }
      const m = /^([A-Za-z_][A-Za-z0-9_]*|[0-9?$#@*!-])/.exec(raw.slice(i + 1));
      if (!m) {
        pushLit('$', quoted);
        i++;
        return;
      }
      i += 1 + m[1].length;
      pushExpanded(this.getVar(m[1]) ?? '', quoted);
    };

    while (i < n) {
      const c = raw[i];
      if (c === "'") {
        hadQuote = true;
        const end = raw.indexOf("'", i + 1);
        pushLit(raw.slice(i + 1, end), true);
        i = end + 1;
        continue;
      }
      if (c === '"') {
        hadQuote = true;
        i++;
        while (i < n && raw[i] !== '"') {
          const d = raw[i];
          if (d === '\\' && '$`"\\\n'.includes(raw[i + 1])) {
            pushLit(raw[i + 1], true);
            i += 2;
            continue;
          }
          if (d === '$') {
            await readDollar(true);
            continue;
          }
          if (d === '`') {
            const end = raw.indexOf('`', i + 1);
            const r = await this.capture(raw.slice(i + 1, end)).catch(() => ({ out: '' }));
            pushLit(r.out.replace(/\n+$/, ''), true);
            i = end + 1;
            continue;
          }
          pushLit(d, true);
          i++;
        }
        i++;
        continue;
      }
      if (c === '\\') {
        hadQuote = true;
        if (i + 1 < n) pushLit(raw[i + 1], true);
        i += 2;
        continue;
      }
      if (c === '$') {
        await readDollar(false);
        continue;
      }
      if (c === '`') {
        const end = raw.indexOf('`', i + 1);
        const r = await this.capture(raw.slice(i + 1, end)).catch(() => ({ out: '' }));
        pushExpanded(r.out.replace(/\n+$/, ''), false);
        i = end + 1;
        continue;
      }
      pushLit(c, false);
      i++;
    }

    const result: string[] = [];
    for (const f of fields) {
      if (!f.length && !hadQuote) continue;
      const hasGlob = split && f.some((ch) => !ch.q && '*?['.includes(ch.c));
      const text = f.map((ch) => ch.c).join('');
      if (hasGlob) {
        const pattern = f.map((ch) => (ch.q && '*?[]\\'.includes(ch.c) ? '\\' + ch.c : ch.c)).join('');
        const matches = this.glob(pattern);
        if (matches.length) {
          result.push(...matches);
          continue;
        }
        if (this.opt.name === 'zsh') {
          throw new ZshNoMatch(text);
        }
      }
      result.push(text);
    }
    return result;
  }

  glob(pattern: string): string[] {
    const absPat = pattern.startsWith('/');
    const parts = pattern.split('/').filter((p, idx) => p || idx === 0);
    let bases: string[] = [absPat ? '/' : ''];
    const startIdx = absPat ? 1 : 0;
    for (let k = startIdx; k < parts.length; k++) {
      const part = parts[k];
      if (part === '') continue;
      const next: string[] = [];
      const isPat = /(^|[^\\])[*?[]/.test(part);
      for (const b of bases) {
        const dirAbs = this.abs(b || '.');
        if (!isPat) {
          const lit = part.replace(/\\(.)/g, '$1');
          const cand = b ? (b.endsWith('/') ? b + lit : b + '/' + lit) : lit;
          if (this.fs.lookup(this.abs(cand))) next.push(cand);
          continue;
        }
        let entries: string[] = [];
        try {
          entries = this.fs.readdir(dirAbs).map((e) => e.name);
        } catch {
          continue;
        }
        const re = globToRegex(part);
        for (const e of entries.sort(cmpLocale)) {
          if (e.startsWith('.') && !part.startsWith('.')) continue;
          if (re.test(e)) next.push(b ? (b.endsWith('/') ? b + e : b + '/' + e) : e);
        }
      }
      bases = next;
      if (!bases.length) break;
    }
    return bases.filter((b) => b !== '' && b !== '/');
  }
}

export class ZshNoMatch extends Error {
  constructor(public pattern: string) {
    super(`no matches found: ${pattern}`);
  }
}

export interface IO {
  stdin: string;
  out(s: string): void;
  err(s: string): void;
  isTTY: boolean;
  inTTY: boolean;
}

export function cmpLocale(a: string, b: string): number {
  // approximates en_US.UTF-8 collation used by GNU ls on Ubuntu
  const ka = a.replace(/^[._-]+/, '').toLowerCase();
  const kb = b.replace(/^[._-]+/, '').toLowerCase();
  if (ka < kb) return -1;
  if (ka > kb) return 1;
  return a < b ? -1 : a > b ? 1 : 0;
}

export function cmpBytes(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function globToRegex(g: string): RegExp {
  let re = '^';
  for (let i = 0; i < g.length; i++) {
    const c = g[i];
    if (c === '\\') {
      re += '\\' + (g[++i] ?? '\\');
    } else if (c === '*') re += '.*';
    else if (c === '?') re += '.';
    else if (c === '[') {
      const end = g.indexOf(']', i + 2);
      if (end < 0) re += '\\[';
      else {
        let cls = g.slice(i + 1, end);
        if (cls[0] === '!') cls = '^' + cls.slice(1);
        re += '[' + cls.replace(/\\/g, '\\\\') + ']';
        i = end;
      }
    } else re += c.replace(/[.+^${}()|\\]/g, '\\$&');
  }
  return new RegExp(re + '$');
}

export function braceExpand(raw: string): string[] {
  // find first unquoted { ... } containing , or ..
  let q: string | null = null;
  for (let i = 0; i < raw.length; i++) {
    const c = raw[i];
    if (q) {
      if (c === q) q = null;
      else if (c === '\\' && q === '"') i++;
      continue;
    }
    if (c === '\\') {
      i++;
      continue;
    }
    if (c === "'" || c === '"') {
      q = c;
      continue;
    }
    if (c === '{' && raw[i - 1] !== '$') {
      let depth = 0;
      let j = i;
      const commas: number[] = [];
      for (; j < raw.length; j++) {
        if (raw[j] === '{') depth++;
        else if (raw[j] === '}') {
          depth--;
          if (!depth) break;
        } else if (raw[j] === ',' && depth === 1) commas.push(j);
      }
      if (j >= raw.length) return [raw];
      const pre = raw.slice(0, i);
      const body = raw.slice(i + 1, j);
      const post = raw.slice(j + 1);
      let alts: string[] | null = null;
      if (commas.length) {
        alts = [];
        let s = i + 1;
        for (const c2 of commas) {
          alts.push(raw.slice(s, c2));
          s = c2 + 1;
        }
        alts.push(raw.slice(s, j));
      } else {
        const m = /^(-?\d+)\.\.(-?\d+)$/.exec(body) || /^([a-zA-Z])\.\.([a-zA-Z])$/.exec(body);
        if (m) {
          alts = [];
          const isNum = /\d/.test(m[1]);
          const a = isNum ? Number(m[1]) : m[1].charCodeAt(0);
          const b = isNum ? Number(m[2]) : m[2].charCodeAt(0);
          const step = a <= b ? 1 : -1;
          const width = isNum && (/^-?0\d/.test(m[1]) || /^-?0\d/.test(m[2])) ? Math.max(m[1].length, m[2].length) : 0;
          for (let v = a; step > 0 ? v <= b : v >= b; v += step) {
            alts.push(isNum ? String(v).padStart(width, '0') : String.fromCharCode(v));
          }
        }
      }
      if (!alts) {
        // not an expansion; keep scanning after the brace
        const rest = braceExpand(raw.slice(j + 1));
        return rest.map((r) => raw.slice(0, j + 1) + r);
      }
      const out: string[] = [];
      for (const a of alts) out.push(...braceExpand(pre + a + post));
      return out;
    }
  }
  return [raw];
}

export { normalize, join };
