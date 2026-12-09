// fish 3.7 engine. It reuses the file system and the external programs of the bash engine.
import { Shell, Host, ShellOptions, IO, ExitSignal, registry, globToRegex, cmpLocale } from '../shell/shell';
import { VFS, FsError, join, basename } from '../shell/vfs';
import { IncompleteInput } from '../shell/parser';
import { parseFish, FNode, FRedir, Word, FishSyntaxError, caretText } from './parse';
import { FISH_BUILTINS } from './builtins';

export const FISH_VERSION = '3.7.0';

/** variables that fish keeps as lists but other programs read joined by ':' */
const PATH_VARS = new Set(['PATH', 'MANPATH', 'CDPATH']);

/** bash builtins that fish does not have */
const NOT_IN_FISH = new Set(['unset', 'unalias', 'logout', ':', '[[', 'shift', 'local', '.', 'export', 'alias', 'history', 'type', 'exit', 'source', 'set', 'cd', 'read', 'return', 'help', 'echo']);

export class FishRuntimeError extends Error {
  constructor(
    message: string,
    public pos: number,
    public len: number,
    public code: number,
  ) {
    super(message);
  }
}
class BreakSignal {
  constructor(public cont: boolean) {}
}
class ReturnSignal {
  constructor(public code: number) {}
}

export interface FishFunc {
  body: FNode;
  src: string;
  desc?: string;
  /** where it came from, for `type` */
  origin: string;
}

export interface FCtx {
  sh: FishShell;
  args: string[];
  stdin: string;
  out(s: string): void;
  err(s: string): void;
  isTTY: boolean;
  inTTY: boolean;
  name: string;
}

export class FishShell extends Shell {
  /** global variables (lists) */
  globals = new Map<string, string[]>();
  /** function-local scopes, innermost last */
  frames: Map<string, string[]>[] = [];
  fishFuncs = new Map<string, FishFunc>();
  abbrs = new Map<string, string>();
  argv: string[] = [];
  /** a syntax error leaves the command line for editing */
  keepLine: string | null = null;
  /** the last run() did not parse */
  parseFailed = false;
  /** the source of the line that is running (for ^~~^ markers) */
  private src = '';
  dirprev: string[] = [];
  lastPipestatus: number[] = [0];

  constructor(fs: VFS, opt: ShellOptions, host: Host) {
    super(fs, { ...opt, name: 'fish' }, host);
    this.vars.set('SHELL', '/usr/bin/fish');
    for (const [k, v] of this.vars) this.globals.set(k, PATH_VARS.has(k) ? v.split(':') : [v]);
    this.globals.set('SHLVL', ['1']);
    this.exported.add('SHLVL');
    this.vars.set('SHLVL', '1');
    this.globals.set('fish_greeting', ['Welcome to fish, the friendly interactive shell', 'Type \x1b[32mhelp\x1b[m for instructions on how to use fish']);
    this.defineFunctions();
  }

  // ---------------------------------------------------------------- variables
  findScope(name: string): Map<string, string[]> | null {
    for (let i = this.frames.length - 1; i >= 0; i--) if (this.frames[i].has(name)) return this.frames[i];
    return this.globals.has(name) ? this.globals : null;
  }

  getList(name: string): string[] | undefined {
    switch (name) {
      case 'status':
        return [String(this.lastCode)];
      case 'pipestatus':
        return this.lastPipestatus.map(String);
      case 'argv':
        return this.argv;
      case 'PWD':
        return [this.cwd];
      case 'fish_pid':
        return [String(this.pid)];
      case 'version':
      case 'FISH_VERSION':
        return [FISH_VERSION];
      case 'history':
        return [...this.history].reverse();
      case 'hostname':
        return [this.opt.host];
      case 'USER':
        return [this.root ? 'root' : this.opt.user];
      case 'dirprev':
        return this.dirprev;
    }
    return this.findScope(name)?.get(name);
  }

  setList(name: string, val: string[], scope: 'auto' | 'local' | 'global' = 'auto', exportIt?: boolean) {
    let target: Map<string, string[]>;
    if (scope === 'local' && this.frames.length) target = this.frames[this.frames.length - 1];
    else if (scope === 'global' || scope === 'local') target = this.globals;
    else target = this.findScope(name) ?? (this.frames.length ? this.frames[this.frames.length - 1] : this.globals);
    target.set(name, val);
    if (exportIt === true) this.exported.add(name);
    if (exportIt === false) this.exported.delete(name);
    this.sync(name);
  }

  eraseVar(name: string): boolean {
    const s = this.findScope(name);
    if (!s) return false;
    s.delete(name);
    this.sync(name);
    return true;
  }

  /** keep the joined copy that external programs read */
  private sync(name: string) {
    const v = this.findScope(name)?.get(name);
    if (v === undefined) {
      this.vars.delete(name);
      return;
    }
    this.vars.set(name, v.join(PATH_VARS.has(name) ? ':' : ' '));
  }

  override getVar(name: string): string | undefined {
    const l = this.getList(name);
    if (l) return l.join(PATH_VARS.has(name) ? ':' : ' ');
    return super.getVar(name);
  }

  override setVar(name: string, value: string) {
    this.setList(name, PATH_VARS.has(name) ? value.split(':') : [value]);
  }

  // ---------------------------------------------------------------- errors
  override shErr(arg: string, code: FsError['code'] | 'notfound' | 'perm'): string {
    if (code === 'notfound' || code === 'ENOENT') return `fish: Unknown command: ${arg}\n`;
    if (code === 'perm' || code === 'EISDIR') return `fish: Unknown command. '${arg}' exists but is not an executable file.\n`;
    return `fish: ${arg}: ${code}\n`;
  }

  override builtinErr(builtin: string, msg: string): string {
    return `${builtin}: ${msg}\n`;
  }

  // ---------------------------------------------------------------- run
  override check(src: string): void {
    try {
      parseFish(src);
    } catch (e) {
      if (e instanceof IncompleteInput) throw e;
    }
  }

  override async run(src: string, opts: { history?: boolean; tty?: boolean } = {}): Promise<number> {
    const tty = opts.tty !== false;
    this.parseFailed = false;
    this.keepLine = null;
    for (const f of this.onStart) f(src);
    const outChunks: string[] = [];
    const errChunks: string[] = [];
    const origWrite = this.write;
    this.write = (s) => {
      outChunks.push(s);
      origWrite(s);
    };
    const err = (s: string) => {
      errChunks.push(s);
      this.write(s);
    };
    this.interrupted = false;
    try {
      let tree: FNode;
      try {
        tree = parseFish(src);
      } catch (e) {
        if (e instanceof FishSyntaxError) {
          err(`fish: ${e.message}\n${caretText(src, e.pos, e.len)}`);
          this.keepLine = src;
          this.parseFailed = true;
          return this.lastCode;
        }
        if (e instanceof IncompleteInput) {
          const m = /^(\s*)(\w+)/.exec(src);
          err(`fish: Missing end to balance this ${m?.[2] === 'for' ? 'for loop' : m?.[2] === 'while' ? 'while loop' : m?.[2] === 'function' ? 'function definition' : m?.[2] === 'switch' ? 'switch statement' : m?.[2] === 'begin' ? 'begin' : 'if statement'}\n${caretText(src, m?.[1].length ?? 0, m?.[2].length ?? 1)}`);
          this.lastCode = 127;
          this.parseFailed = true;
          return 127;
        }
        throw e;
      }
      if (opts.history !== false && src.trim() && !src.startsWith(' ')) {
        const i = this.history.indexOf(src);
        if (i >= 0) this.history.splice(i, 1);
        this.history.push(src);
      }
      this.src = src;
      const io = { stdin: '', out: this.write, err, isTTY: tty, inTTY: tty };
      const code = tree.t === 'list' ? await this.execF(tree, io) : await this.job(tree, io);
      this.lastCode = code;
      return code;
    } catch (e) {
      if (e instanceof ExitSignal) throw e;
      if (e instanceof FishRuntimeError) {
        err(`fish: ${e.message}\n${caretText(this.src, e.pos, e.len)}`);
        this.lastCode = e.code;
        return e.code;
      }
      if (e instanceof ReturnSignal) {
        this.lastCode = e.code;
        return e.code;
      }
      if (e instanceof BreakSignal) return this.lastCode;
      if (e && (e as any).constructor?.name === 'Interrupt') {
        this.lastCode = 130;
        return 130;
      }
      err(`fish: internal error: ${(e as Error).message}\n`);
      this.lastCode = 1;
      return 1;
    } finally {
      this.write = origWrite;
      const rec = { line: src, code: this.lastCode, out: outChunks.join(''), err: errChunks.join('') };
      for (const f of this.onExec) f(rec);
    }
  }

  /** fish -c 'text' with stdout and stderr joined (tests) */
  async runC(src: string, write: (s: string) => void): Promise<number | null> {
    const origWrite = this.write;
    this.write = write;
    try {
      await this.run(src, { history: false, tty: false });
      // fish -c: a syntax error ends the shell with 127
      return this.parseFailed ? 127 : null;
    } catch (e) {
      if (e instanceof ExitSignal) return e.code;
      throw e;
    } finally {
      this.write = origWrite;
    }
  }

  override async capture(src: string): Promise<{ out: string; err: string; code: number }> {
    let out = '';
    let err = '';
    const tree = parseFish(src);
    const saved = this.src;
    this.src = src;
    try {
      const code = await this.execF(tree, { stdin: '', out: (s) => (out += s), err: (s) => (err += s), isTTY: false, inTTY: false });
      return { out, err, code };
    } finally {
      this.src = saved;
    }
  }

  // ---------------------------------------------------------------- execution
  /** one job: an expansion error stops only this job */
  async job(n: FNode, io: IO): Promise<number> {
    try {
      return await this.execF(n, io);
    } catch (e) {
      if (e instanceof FishRuntimeError) {
        io.err(`fish: ${e.message}\n${caretText(this.src, e.pos, e.len)}`);
        return e.code;
      }
      throw e;
    }
  }

  async execF(n: FNode, io: IO): Promise<number> {
    this.checkInterrupt();
    switch (n.t) {
      case 'cmd':
        return this.execCmd(n, io);
      case 'list': {
        let code = this.lastCode;
        for (const it of n.items) {
          code = await this.job(it, io);
          this.lastCode = code;
        }
        return code;
      }
      case 'pipe': {
        let input = io.stdin;
        let code = 0;
        const codes: number[] = [];
        for (let i = 0; i < n.cmds.length; i++) {
          const last = i === n.cmds.length - 1;
          let buf = '';
          code = await this.execF(n.cmds[i], { stdin: input, out: last ? io.out : (s) => (buf += s), err: io.err, isTTY: last ? io.isTTY : false, inTTY: i === 0 ? io.inTTY : false });
          codes.push(code);
          input = buf;
        }
        this.lastPipestatus = codes;
        return code;
      }
      case 'andor': {
        let code = await this.execF(n.first, io);
        this.lastCode = code;
        for (const [op, node] of n.rest) {
          if ((op === '&&' && code === 0) || (op === '||' && code !== 0)) {
            code = await this.execF(node, io);
            this.lastCode = code;
          }
        }
        return code;
      }
      case 'not': {
        const c = await this.execF(n.body, io);
        return c === 0 ? 1 : 0;
      }
      case 'and':
        return this.lastCode === 0 ? this.execF(n.body, io) : this.lastCode;
      case 'or':
        return this.lastCode !== 0 ? this.execF(n.body, io) : this.lastCode;
      case 'begin':
        return this.withRedirs(n.redirs, io, async (rio) => {
          this.frames.push(new Map());
          try {
            return await this.execF(n.body, rio);
          } finally {
            this.frames.pop();
          }
        });
      case 'if':
        return this.withRedirs(n.redirs, io, async (rio) => {
          for (const [cond, body] of n.clauses) {
            const c = await this.execF(cond, rio);
            this.lastCode = c;
            if (c === 0) return this.execF(body, rio);
          }
          if (n.else) return this.execF(n.else, rio);
          return 0;
        });
      case 'while':
        return this.withRedirs(n.redirs, io, async (rio) => {
          let code = 0;
          let guard = 0;
          while (true) {
            const c = await this.execF(n.cond, rio);
            this.lastCode = c;
            if (c !== 0) break;
            try {
              code = await this.execF(n.body, rio);
            } catch (e) {
              if (e instanceof BreakSignal) {
                if (e.cont) continue;
                break;
              }
              throw e;
            }
            if (++guard > 10000) {
              rio.err('fish: loop stopped after 10000 iterations (simulator limit)\n');
              return 1;
            }
            await new Promise((r) => setTimeout(r, 0));
          }
          return code;
        });
      case 'for':
        return this.withRedirs(n.redirs, io, async (rio) => {
          const items: string[] = [];
          for (const w of n.words) items.push(...(await this.expandWord(w, false)));
          const name = (await this.expandWord(n.v, true))[0];
          let code = 0;
          for (const it of items) {
            this.setList(name, [it]);
            try {
              code = await this.execF(n.body, rio);
            } catch (e) {
              if (e instanceof BreakSignal) {
                if (e.cont) continue;
                break;
              }
              throw e;
            }
          }
          return code;
        });
      case 'func': {
        const name = (await this.expandWord(n.name, true))[0];
        const opts: string[] = [];
        for (const w of n.opts) opts.push(...(await this.expandWord(w, true)));
        let desc: string | undefined;
        for (let i = 0; i < opts.length; i++) if (opts[i] === '-d' || opts[i] === '--description') desc = opts[++i];
        this.fishFuncs.set(name, { body: n.body, src: n.src, desc, origin: 'interactive' });
        return 0;
      }
      case 'switch':
        return this.withRedirs(n.redirs, io, async (rio) => {
          const vals = await this.expandWord(n.word, false);
          const v = vals[0] ?? '';
          for (const c of n.cases) {
            for (const pw of c.pats) {
              for (const pat of await this.expandWord(pw, false, true)) {
                if (globToRegex(pat.replace(/\\/g, '\\\\').replace(/\[/g, '\\[')).test(v)) return this.execF(c.body, rio);
              }
            }
          }
          return 0;
        });
    }
  }

  private async execCmd(n: Extract<FNode, { t: 'cmd' }>, io: IO): Promise<number> {
    if (!n.words.length) return this.withRedirs(n.redirs, io, async () => 0);
    // bash-style assignment: x=1
    const first = n.words[0];
    const am = /^([A-Za-z_]\w*)=(.*)$/.exec(first.raw);
    if (am && n.words.length === 1) {
      throw new FishRuntimeError(`Unsupported use of '='. In fish, please use 'set ${am[1]} ${am[2]}'.`, first.pos, first.raw.length, 123);
    }
    const argv: string[] = [];
    // VAR=value cmd: a temporary environment for one command (fish 3.1+)
    const tmpEnv: [string, string][] = [];
    let k = 0;
    for (; k < n.words.length - 1; k++) {
      const m = /^([A-Za-z_]\w*)=(.*)$/.exec(n.words[k].raw);
      if (!m) break;
      tmpEnv.push([m[1], (await this.expandWord({ raw: m[2], pos: n.words[k].pos }, false)).join(' ')]);
    }
    for (const w of n.words.slice(k)) {
      const isCmd = w === n.words[k];
      const r = await this.expandWord(w, isCmd, false, argv[0]);
      argv.push(...r);
    }
    if (!argv.length) return this.lastCode;
    return this.withRedirs(n.redirs, io, async (rio) => {
      const saved: [string, string[] | undefined, boolean][] = tmpEnv.map(([kk]) => [kk, this.globals.get(kk), this.exported.has(kk)]);
      for (const [kk, v] of tmpEnv) this.setList(kk, [v], 'global', true);
      try {
        return await this.invokeF(argv, rio);
      } finally {
        for (const [kk, v, ex] of saved) {
          if (v === undefined) this.globals.delete(kk);
          else this.globals.set(kk, v);
          if (!ex) this.exported.delete(kk);
          this.sync(kk);
        }
      }
    });
  }

  /** run a command by name: fish function, fish builtin, then programs */
  async invokeF(argv: string[], io: IO): Promise<number> {
    const [name, ...args] = argv;
    const fn = this.fishFuncs.get(name);
    if (fn) return this.callFunction(name, fn, args, io);
    const b = FISH_BUILTINS[name];
    if (b) return b({ sh: this, args, stdin: io.stdin, out: io.out, err: io.err, isTTY: io.isTTY, inTTY: io.inTTY, name });
    // implicit cd: a folder written as a path (.., ./x, /x, ~/x or x/) works as a command
    if (!args.length && /^(\.|\/|~)|\/$/.test(name)) {
      const p = this.abs(name.startsWith('~') ? this.opt.home + name.slice(1) : name);
      if (this.fs.lookup(p)?.type === 'dir') return FISH_BUILTINS.cd({ sh: this, args: [name], stdin: io.stdin, out: io.out, err: io.err, isTTY: io.isTTY, inTTY: io.inTTY, name: 'cd' });
    }
    return super.invoke(argv, io);
  }

  /** `builtin` and `command` skip functions */
  async invokeNoFunc(argv: string[], io: IO, onlyBuiltin: boolean, onlyCommand: boolean): Promise<number> {
    const [name, ...args] = argv;
    const b = FISH_BUILTINS[name];
    if (b && !onlyCommand) return b({ sh: this, args, stdin: io.stdin, out: io.out, err: io.err, isTTY: io.isTTY, inTTY: io.inTTY, name });
    if (onlyBuiltin) {
      io.err(`fish: Unknown builtin '${name}'\n`);
      return 127;
    }
    return super.invoke(argv, io);
  }

  async callFunction(name: string, fn: FishFunc, args: string[], io: IO): Promise<number> {
    const savedArgv = this.argv;
    this.argv = args;
    this.frames.push(new Map([['argv', args]]));
    this.funcDepth++;
    try {
      return await this.execF(fn.body, io);
    } catch (e) {
      if (e instanceof ReturnSignal) return e.code;
      throw e;
    } finally {
      this.frames.pop();
      this.funcDepth--;
      this.argv = savedArgv;
    }
    void name;
  }

  throwFishReturn(code: number): never {
    throw new ReturnSignal(code);
  }
  throwBreak(cont: boolean): never {
    throw new BreakSignal(cont);
  }

  override resolveCommand(name: string) {
    if (NOT_IN_FISH.has(name) && registry.get(name)?.builtin) {
      // only a program with that name in PATH
      for (const dir of (this.getVar('PATH') ?? '').split(':')) {
        if (!dir) continue;
        const p = join(dir, name);
        const node = this.fs.lookup(p);
        if (node && node.type === 'file' && node.mode & 0o111) return { kind: 'script' as const, path: p };
      }
      return null;
    }
    return super.resolveCommand(name);
  }

  override async runScript(content: string, args: string[], io: IO, name?: string, as?: any): Promise<number> {
    const shebang = /^#!\s*(\S+)(?:\s+(\S+))?/.exec(content);
    const prog = shebang ? basename(shebang[2] && shebang[1].endsWith('env') ? shebang[2] : shebang[1]) : 'fish';
    if (prog === 'fish' && !as) return this.sourceFish(content, args, io);
    return super.runScript(content, args, io, name, as ?? (prog === 'bash' ? 'bash' : 'sh'));
  }

  /** run fish source in this shell (source, scripts) */
  async sourceFish(content: string, args: string[], io: IO): Promise<number> {
    const savedArgv = this.argv;
    const savedSrc = this.src;
    this.argv = args;
    try {
      let tree: FNode;
      try {
        tree = parseFish(content);
      } catch (e) {
        if (e instanceof FishSyntaxError) {
          io.err(`fish: ${e.message}\n${caretText(content, e.pos, e.len)}`);
          return 127;
        }
        if (e instanceof IncompleteInput) {
          io.err('fish: Missing end to balance this block\n');
          return 127;
        }
        throw e;
      }
      this.src = content;
      return await this.execF(tree, io);
    } catch (e) {
      if (e instanceof ReturnSignal) return e.code;
      throw e;
    } finally {
      this.argv = savedArgv;
      this.src = savedSrc;
    }
  }

  // ---------------------------------------------------------------- redirections
  private async withRedirs(redirs: FRedir[], io: IO, body: (io: IO) => Promise<number>): Promise<number> {
    if (!redirs.length) return body(io);
    const rio: IO = { ...io };
    for (const r of redirs) {
      if (r.op === '>&') {
        if (r.target === '-') {
          if (r.fd === 2) rio.err = () => {};
          else rio.out = () => {};
          continue;
        }
        const to = r.target === '1' ? io.out : io.err;
        if (r.fd === 2) rio.err = r.target === '1' ? rio.out : to;
        else {
          rio.out = r.target === '2' ? rio.err : to;
          if (r.target === '2') rio.isTTY = io.isTTY;
        }
        continue;
      }
      const target = (await this.expandWord({ raw: r.target, pos: 0 }, false))[0] ?? '';
      const path = this.abs(target);
      const warn = (m: string) => io.err(`warning: An error occurred while redirecting file '${target}'\n${m}\n`);
      if (r.op === '<') {
        const node = this.fs.lookup(path);
        if (!node) {
          warn(`warning: Path '${target}' does not exist`);
          return 1;
        }
        if (node.type === 'dir') {
          warn('open: Is a directory');
          return 1;
        }
        rio.stdin = this.fs.readFile(path);
        rio.inTTY = false;
        continue;
      }
      const node = this.fs.lookup(path);
      if (r.op === '>?' && node) {
        io.err(`warning: The file '${target}' already exists\n`);
        return 1;
      }
      if (node?.type === 'dir') {
        warn('open: Is a directory');
        return 1;
      }
      try {
        if (r.op === '>>' || r.op === '&>>') {
          if (!node) this.fs.writeFile(path, '');
        } else if (path !== '/dev/null') this.fs.writeFile(path, '');
      } catch (e) {
        const code = (e as FsError).code;
        warn(`open: ${code === 'EACCES' ? 'Permission denied' : 'No such file or directory'}`);
        return 1;
      }
      const sink = path === '/dev/null' ? () => {} : (s: string) => this.fs.writeFile(path, s, true);
      if (r.op === '&>' || r.op === '&>>') {
        rio.out = sink;
        rio.err = sink;
        rio.isTTY = false;
      } else if (r.fd === 2) rio.err = sink;
      else {
        rio.out = sink;
        rio.isTTY = false;
      }
    }
    return body(rio);
  }

  // ---------------------------------------------------------------- expansion
  /**
   * Expand one fish word into a list of arguments.
   * isCmd: the command position (abbreviations are not expanded here).
   * noGlobError: a pattern with no match gives nothing (set, for, count) instead of an error.
   */
  async expandWord(w: Word, isCmd: boolean, keepPattern = false, cmdName?: string): Promise<string[]> {
    const raw = w.raw;
    // each segment is a list of alternatives; the result is their product
    type Seg = { alts: string[]; quoted: boolean[][] };
    const segs: Seg[] = [];
    let lit = '';
    let litQ: boolean[] = [];
    const flush = () => {
      if (lit) segs.push({ alts: [lit], quoted: [litQ] });
      lit = '';
      litQ = [];
    };
    const addList = (items: string[], quoted: boolean) => {
      flush();
      segs.push({ alts: items, quoted: items.map((s) => Array(s.length).fill(quoted)) });
    };
    const push = (s: string, q: boolean) => {
      lit += s;
      for (let k = 0; k < s.length; k++) litQ.push(q);
    };
    let i = 0;
    const n = raw.length;
    if (raw[0] === '~' && (n === 1 || raw[1] === '/')) {
      push(this.globals.get('HOME')?.[0] ?? this.opt.home, true);
      i = 1;
    }
    const readVar = async (quoted: boolean): Promise<string[]> => {
      // raw[i] === '$'
      let j = i + 1;
      // $$x: the value of the variable named by $x
      let indirect = 0;
      while (raw[j] === '$') {
        indirect++;
        j++;
      }
      const m = /^[A-Za-z0-9_]+/.exec(raw.slice(j));
      if (!m) {
        i++;
        return ['$'];
      }
      let names = [m[0]];
      j += m[0].length;
      for (let d = 0; d < indirect; d++) names = names.flatMap((nm) => this.getList(nm) ?? []);
      let vals = names.flatMap((nm) => this.getList(nm) ?? []);
      // index: $x[1] $x[-1] $x[2..3] $x[1 3]
      if (raw[j] === '[') {
        const end = raw.indexOf(']', j);
        const idxSrc = raw.slice(j + 1, end);
        j = end + 1;
        const idxWords = (await this.expandWord({ raw: idxSrc.replace(/\s+/g, ' '), pos: w.pos }, false)).join(' ').split(' ').filter(Boolean);
        const picked: string[] = [];
        for (const iw of idxWords) {
          const rm = /^(-?\d+)?\.\.(-?\d+)?$/.exec(iw);
          const norm = (x: number) => (x < 0 ? vals.length + x + 1 : x);
          if (rm) {
            let a = norm(Number(rm[1] ?? 1));
            let b = norm(Number(rm[2] ?? -1));
            const step = a <= b ? 1 : -1;
            for (let x = a; step > 0 ? x <= b : x >= b; x += step) if (x >= 1 && x <= vals.length) picked.push(vals[x - 1]);
            void a;
            void b;
          } else {
            const x = norm(Number(iw));
            if (x >= 1 && x <= vals.length) picked.push(vals[x - 1]);
          }
        }
        vals = picked;
      }
      i = j;
      return quoted ? [vals.join(' ')] : vals;
    };
    const cmdSubst = async (start: number, quoted: boolean): Promise<string[]> => {
      // raw[start] === '('
      let depth = 0;
      let j = start;
      for (; j < n; j++) {
        const c = raw[j];
        if (c === '\\') {
          j++;
          continue;
        }
        if (c === "'" || c === '"') {
          const q = c;
          j++;
          while (j < n && raw[j] !== q) {
            if (raw[j] === '\\') j++;
            j++;
          }
          continue;
        }
        if (c === '(') depth++;
        else if (c === ')') {
          depth--;
          if (!depth) break;
        }
      }
      const inner = raw.slice(start + 1, j);
      i = j + 1;
      const r = await this.capture(inner).catch((e) => {
        if (e instanceof FishSyntaxError || e instanceof FishRuntimeError) throw e;
        return { out: '', err: '', code: 1 };
      });
      this.lastCode = r.code;
      const text = r.out.replace(/\n$/, '');
      if (quoted) return [text];
      return r.out === '' ? [] : text.split('\n');
    };

    while (i < n) {
      const c = raw[i];
      if (c === "'") {
        i++;
        while (i < n && raw[i] !== "'") {
          if (raw[i] === '\\' && (raw[i + 1] === "'" || raw[i + 1] === '\\')) {
            push(raw[i + 1], true);
            i += 2;
            continue;
          }
          push(raw[i], true);
          i++;
        }
        i++;
        if (!lit) push('', true);
        segs.push({ alts: [lit], quoted: [litQ] });
        lit = '';
        litQ = [];
        continue;
      }
      if (c === '"') {
        i++;
        let s = '';
        const parts: string[][] = [];
        while (i < n && raw[i] !== '"') {
          const d = raw[i];
          if (d === '\\' && '"$\\\n'.includes(raw[i + 1])) {
            if (raw[i + 1] !== '\n') s += raw[i + 1];
            i += 2;
            continue;
          }
          if (d === '$' && raw[i + 1] === '(') {
            parts.push([s]);
            s = '';
            i++;
            parts.push(await cmdSubst(i, true));
            continue;
          }
          if (d === '$' && /[A-Za-z0-9_$]/.test(raw[i + 1] ?? '')) {
            parts.push([s]);
            s = '';
            const v = await readVar(true);
            parts.push(v);
            continue;
          }
          s += d;
          i++;
        }
        i++;
        parts.push([s]);
        flush();
        const text = parts.map((x) => x.join(' ')).join('');
        segs.push({ alts: [text], quoted: [Array(text.length).fill(true)] });
        continue;
      }
      if (c === '\\') {
        const e = raw[i + 1];
        const map: Record<string, string> = { n: '\n', t: '\t', e: '\x1b', r: '\r', a: '\x07', b: '\b', f: '\f', v: '\v', '0': '\0' };
        if (e !== undefined && map[e] !== undefined) push(map[e], true);
        else if (e === 'x') {
          const hx = /^[0-9a-fA-F]{1,2}/.exec(raw.slice(i + 2))?.[0] ?? '';
          push(String.fromCharCode(parseInt(hx || '0', 16)), true);
          i += hx.length;
        } else if (e !== undefined) push(e, true);
        i += 2;
        continue;
      }
      if (c === '$') {
        if (raw[i + 1] === '(') {
          i++;
          addList(await cmdSubst(i, false), true);
          continue;
        }
        addList(await readVar(false), true);
        continue;
      }
      if (c === '(') {
        addList(await cmdSubst(i, false), true);
        continue;
      }
      if (c === '{' && !keepPattern) {
        // brace expansion {a,b}; {} and {x} stay as they are
        let depth = 0;
        let j = i;
        const commas: number[] = [];
        for (; j < n; j++) {
          if (raw[j] === '\\') {
            j++;
            continue;
          }
          if (raw[j] === '{') depth++;
          else if (raw[j] === '}') {
            depth--;
            if (!depth) break;
          } else if (raw[j] === ',' && depth === 1) commas.push(j);
        }
        if (j < n) {
          const pieces: string[] = [];
          let s0 = i + 1;
          for (const cpos of commas) {
            pieces.push(raw.slice(s0, cpos));
            s0 = cpos + 1;
          }
          pieces.push(raw.slice(s0, j));
          i = j + 1;
          const alts: string[] = [];
          for (const pc of pieces) alts.push(...(await this.expandWord({ raw: pc, pos: w.pos }, false, true)));
          if (!commas.length && alts.length === 1) {
            // {x} with no comma: fish drops the braces
            addList(alts, false);
          } else addList(alts, false);
          continue;
        }
      }
      push(c, false);
      i++;
    }
    flush();
    // product of the segments
    let results: { s: string; q: boolean[] }[] = [{ s: '', q: [] }];
    for (const seg of segs) {
      const next: { s: string; q: boolean[] }[] = [];
      // fish: the later segment changes slowest ({a,b}{1,2} -> a1 b1 a2 b2)
      seg.alts.forEach((a, k) => {
        for (const r of results) next.push({ s: r.s + a, q: [...r.q, ...seg.quoted[k]] });
      });
      results = next;
    }
    if (keepPattern) return results.map((r) => r.s);
    const out: string[] = [];
    for (const r of results) {
      const hasGlob = r.s.split('').some((ch, k) => !r.q[k] && (ch === '*' || ch === '?'));
      if (!hasGlob) {
        out.push(r.s);
        continue;
      }
      const pattern = r.s
        .split('')
        .map((ch, k) => (r.q[k] && '*?[]\\'.includes(ch) ? '\\' + ch : !r.q[k] && (ch === '[' || ch === ']') ? '\\' + ch : ch))
        .join('');
      const matches = this.fishGlob(pattern);
      if (matches.length) out.push(...matches);
      else if (isCmd || (cmdName !== undefined && !['set', 'for', 'count'].includes(cmdName))) {
        throw new FishRuntimeError(`No matches for wildcard '${raw}'. See \`help wildcards-globbing\`.`, w.pos, raw.length, 124);
      }
    }
    return out;
  }

  /** fish globbing: * ? and ** (any depth) */
  fishGlob(pattern: string): string[] {
    if (!pattern.includes('**')) return this.glob(pattern);
    const absPat = pattern.startsWith('/');
    const results: string[] = [];
    const walk = (rel: string) => {
      const abs = this.abs(rel || '.');
      let entries: string[] = [];
      try {
        entries = this.fs
          .readdir(abs)
          .map((e) => e.name)
          .filter((e) => !e.startsWith('.'))
          .sort(cmpLocale);
      } catch {
        return;
      }
      for (const e of entries) {
        const p = rel ? (rel.endsWith('/') ? rel + e : rel + '/' + e) : e;
        results.push(p);
        if (this.fs.lookup(this.abs(p))?.type === 'dir') walk(p);
      }
    };
    const idx = pattern.indexOf('**');
    const base = pattern.slice(0, idx).replace(/\/$/, '');
    walk(base || (absPat ? '/' : ''));
    const re = globToRegex(pattern.replace(/\*\*\/?/g, '\u0000')).source.replace(/\u0000/g, '(?:.*/)?.*');
    const rx = new RegExp(re);
    return results.filter((r) => rx.test(r)).sort(cmpLocale);
  }

  // ---------------------------------------------------------------- prompt
  /** prompt_pwd: ~/D/project keeps the last folder whole */
  promptPwd(): string {
    const p = this.tildify(this.cwd);
    if (p === '/' || p === '~') return p;
    const parts = p.split('/');
    return parts.map((s, k) => (k === parts.length - 1 || s === '' || s === '~' ? s : s.startsWith('.') ? s.slice(0, 2) : s[0])).join('/');
  }

  promptText(): string {
    const root = this.root;
    const status = this.lastPipestatus.length > 1 ? this.lastPipestatus : [this.lastCode];
    const failed = status.some((c) => c !== 0);
    const st = failed ? ` \x1b[31m[\x1b[1;31m${status.join('|')}\x1b[0m\x1b[31m]\x1b[0m` : '';
    return `\x1b[92m${root ? 'root' : this.opt.user}\x1b[0m@${this.opt.host} \x1b[${root ? '31' : '32'}m${this.promptPwd()}\x1b[0m${st}${root ? '#' : '>'} `;
  }

  /** window title: the folder at the prompt, the command while it runs */
  titleText(running?: string): string {
    const d = this.promptPwd();
    return running ? `${running.split(/\s/)[0]} ${d}` : d;
  }

  // ---------------------------------------------------------------- built-in functions
  private defineFunctions() {
    const fn = (name: string, src: string, desc: string) => {
      try {
        const tree = parseFish(src);
        if (tree.t === 'func') this.fishFuncs.set(name, { body: tree.body, src: tree.src, desc, origin: `/usr/share/fish/functions/${name}.fish` });
      } catch {
        /* a broken definition is a bug in this file */
      }
    };
    fn('ls', "function ls --description 'List contents of directory'\n    set -l opt --color=auto\n    isatty stdout\n    and set -a opt -F\n    command ls $opt $argv\nend", 'List contents of directory');
    fn('ll', "function ll --description 'List contents of directory using long format'\n    ls -lh $argv\nend", 'List contents of directory using long format');
    fn('la', "function la --description 'List contents of directory, including hidden files in directory using long format'\n    ls -lAh $argv\nend", 'List contents of directory, including hidden files in directory using long format');
    fn('grep', "function grep\n    command grep --color=auto $argv\nend", '');
  }
}

export function isFish(sh: unknown): sh is FishShell {
  return sh instanceof FishShell;
}
