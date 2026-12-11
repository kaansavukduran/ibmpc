import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import { Shell, Host, ExitSignal, registry, type ExecRecord } from '../shell/shell';
import { IncompleteInput } from '../shell/parser';
import { createShell, SystemSpec, OsId, AnyShell, FREEBSD_MOTD, OPENBSD_MOTD } from '../shell/setup';
import type { PwshShell } from '../pwsh/shell';
import type { CmdShell } from '../cmd/shell';
import type { FishShell } from '../fish/shell';
import type { NuShell } from '../nu/shell';
import { E, need } from '../engines';
import { VFS, join } from '../shell/vfs';
import { stripAnsi, columns, strftime } from '../shell/util';
import { Profile, UBUNTU_VT } from './profiles';
import { facesFor } from '../ui/fonts';
import { Pager } from './pager';
import { Editor } from './editor';
import { Vim } from './vim';
import { type Pane, type Layout, type Rect, newVt, layoutRects, panesOf, splitIn, removeFrom, neighbour, paintPane, paintBorders } from './panes';
import { gitBranch } from '../shell/commands/git';

// the shells of the other engines, when their chunk is loaded
const isPwsh = (x: unknown): x is PwshShell => !!E.win && x instanceof E.win.PwshShell;
const isCmd = (x: unknown): x is CmdShell => !!E.win && x instanceof E.win.CmdShell;
const isFish = (x: unknown): x is FishShell => !!E.fish && x instanceof E.fish.FishShell;
const isNu = (x: unknown): x is NuShell => !!E.nu && x instanceof E.nu.NuShell;

type Mode = 'prompt' | 'running' | 'read' | 'pager' | 'editor' | 'exited' | 'search';

export interface SessionEvents {
  onTitle?(t: string): void;
  onKey?(k: string): void;
  onExit?(): void;
  onBell?(): void;
  onHint?(id: string): void;
  onMenu?(x: number, y: number, hasSelection: boolean): void;
  /** a Linux text console is on the screen (its look), or the desktop again (null) */
  onConsole?(p: Profile | null): void;
  /** a command line finished in the shell of the window */
  onExec?(r: ExecRecord, sh: AnyShell): void;
  /** the sticky Ctrl key of the key bar was used (it is off again) */
  onCtrl?(on: boolean): void;
  /** F6 / Shift+F6: the keyboard leaves the terminal (Tab stays in it) */
  onLeave?(back: boolean): void;
}

const KEY_RE = /^(\x1b\[[0-9;]*[A-Za-z~]|\x1bO[A-Za-z]|\x1b[\x20-\x7f]|[\s\S])/;

/** One terminal window: xterm.js view + line editor + simulated shell. */
export class TermSession implements Host {
  /** the terminal as the session code sees it: the active tmux pane while a window is split */
  term: Terminal;
  /** the visible xterm.js terminal */
  view: Terminal;
  fit = new FitAddon();
  sh!: AnyShell;
  // ---- tmux: sessions, windows (each with its own shell) and the prefix key Ctrl+b
  private tmuxCur: TmuxSession | null = null;
  private tmuxAll: TmuxSession[] = [];
  private tmuxOuter: AnyShell | null = null;
  private tmuxPrefix = false;
  private tmuxAfter: (() => void | boolean) | null = null;
  private tmuxIds = 0;
  private tmuxConfirm: (() => void) | null = null;
  /** Zellij: the input mode (Ctrl+p pane, Ctrl+t tab, Ctrl+o session) */
  private zjMode: 'normal' | 'pane' | 'tab' | 'session' = 'normal';
  /** PSReadLine Tab cycling state */
  private psMenu: { items: string[]; idx: number; start: number; end: number; line: string } | null = null;
  mode: Mode = 'prompt';
  private line: string[] = [];
  private cur = 0;
  private drawnRows = 0;
  private drawnCursorRow = 0;
  private pending = '';
  private histIdx = -1;
  private saved = '';
  private tabCount = 0;
  private zshMenu: { items: string[]; idx: number; start: number; end: number } | null = null;
  private killRing = '';
  private search: { q: string; idx: number; failed: boolean } | null = null;
  private readState: { prompt: string; hidden: boolean; buf: string; resolve: (v: string | null) => void } | null = null;
  private pagerView: Pager | null = null;
  private editorView: Editor | Vim | null = null;
  private editorKind: 'nano' | 'vim' = 'nano';
  private lastChar = '\n';
  private primary = '';
  private clip = '';
  private typing = false;
  private typeahead = '';
  /** fish: the completion pager below the line, and the command that runs now (window title) */
  private fishMenu: { items: string[]; shows: string[]; idx: number; start: number; end: number; prefix: number } | null = null;
  private running = '';
  /** true while the finished line is drawn a last time (no grey hint on it) */
  private noHint = false;
  /** fish: history search with the text typed before Up was pressed */
  private histQuery = '';
  spec: SystemSpec;

  constructor(
    container: HTMLElement,
    public profile: Profile,
    spec: SystemSpec,
    private ev: SessionEvents = {},
    fs?: VFS,
  ) {
    this.spec = { ...spec, ps: profile.ps ?? spec.ps, unix: profile.unix };
    this.view = new Terminal({
      fontFamily: profile.fontFamily,
      fontSize: profile.fontSize,
      lineHeight: profile.lineHeight ?? 1.15,
      theme: profile.theme,
      cursorStyle: profile.cursorStyle,
      cursorBlink: profile.cursorBlink,
      allowProposedApi: true,
      scrollback: 5000,
      macOptionIsMeta: true,
      rightClickSelectsWord: false,
      drawBoldTextInBrightColors: true,
      convertEol: false,
    });
    const view = this.view;
    this.term = new Proxy(view, {
      get: (t, k) => {
        const vt = this.paneVt();
        if (vt) {
          if (k === 'write') return (d: string | Uint8Array, cb?: () => void) => vt.write(d, () => (this.paneDraw(false), cb?.()));
          if (k === 'rows' || k === 'cols' || k === 'buffer') return vt[k];
          if (k === 'clear') return () => (vt.clear(), this.paneDraw(false));
        }
        const v = Reflect.get(t, k, t);
        return typeof v === 'function' ? v.bind(t) : v;
      },
      set: (t, k, v) => Reflect.set(t, k, v, t),
    });
    this.term.loadAddon(this.fit);
    this.term.open(container);
    this.fitNow();
    this.term.onData((d) => this.input(d));
    this.term.onBell(() => this.ev.onBell?.());
    this.term.onSelectionChange(() => {
      const s = this.term.getSelection();
      if (s) this.primary = s;
    });
    this.term.attachCustomKeyEventHandler((e) => this.keyFilter(e));
    container.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      this.emit('right-click');
      if (this.profile.rightClick === 'copyPaste') {
        // Windows Terminal / console: right click copies the selection, or pastes when nothing is selected
        if (this.term.hasSelection()) {
          this.copy();
          this.term.clearSelection();
        } else this.paste();
        return;
      }
      this.ev.onMenu?.(e.clientX, e.clientY, this.term.hasSelection());
    });
    container.addEventListener('mousedown', (e) => {
      if (e.button === 1) e.preventDefault();
    });
    container.addEventListener('auxclick', (e) => {
      if (e.button === 1 && this.profile.middlePaste) {
        e.preventDefault();
        this.emit('middle-click');
        if (this.primary) this.input(this.primary);
      }
    });
    this.start(fs);
  }

  // ------------------------------------------------------------------ lifecycle
  start(fs?: VFS, cwd?: string) {
    // a new start ends tmux: its sessions belong to the old shell
    this.tmuxCur = null;
    this.tmuxAll = [];
    this.tmuxOuter = null;
    this.tmuxPrefix = false;
    this.tmuxAfter = null;
    if (this.vcCur !== 2) {
      this.vcCur = 2;
      this.applyLook(this.profile);
      this.ev.onConsole?.(null);
    }
    this.vcs.clear();
    this.vcDesk = null;
    this.sh = createShell(this.spec, this, fs);
    this.profileEnv();
    if (cwd) this.sh.cwd = cwd;
    this.sh.write = (s) => this.out(s);
    const sh = this.sh;
    sh.onExec.push((r: ExecRecord) => this.ev.onExec?.(r, sh));
    this.mode = 'prompt';
    this.term.write('\x1bc'); // full reset through the write queue, after pending output
    if (this.spec.os === 'windows' && this.spec.ps === 'cmd') {
      this.out(`Microsoft Windows [Version ${need('win').WIN_VERSION}]\n(c) Microsoft Corporation. All rights reserved.\n\n`);
    } else if (this.spec.os === 'windows') {
      this.out(this.spec.ps === '5' ? 'Windows PowerShell\nCopyright (C) Microsoft Corporation. All rights reserved.\n\nInstall the latest PowerShell for new features and improvements! https://aka.ms/PSWindows\n\n' : 'PowerShell 7.6.10\n');
    }
    if (this.fish) {
      this.out('Welcome to fish, the friendly interactive shell\nType \x1b[32mhelp\x1b[m for instructions on how to use fish\n');
    }
    if (this.nu) this.out(this.nu.banner());
    if (this.sh instanceof Shell && this.sh.opt.env === 'wsl') {
      const u = this.sh.opt.user;
      this.out(`Welcome to Ubuntu 24.04.3 LTS (GNU/Linux 6.18.54.1-microsoft-standard-WSL2 x86_64)\n\n * Documentation:  https://help.ubuntu.com\n * Management:     https://landscape.canonical.com\n * Support:        https://ubuntu.com/pro\n\nThis message is shown once a day. To disable it please create the\n/home/${u}/.hushlogin file.\n`);
    }
    if (this.sh instanceof Shell && this.sh.opt.env === 'freebsd') {
      // the vt(4) console: getty, login, motd(5) and a fortune from ~/.profile or ~/.login
      const d = new Date(Date.now() - 3600 * 1000 * 20);
      this.out(`\nFreeBSD/amd64 (freebsd) (ttyv0)\n\nlogin: ${this.sh.opt.user}\nPassword:\nLast login: ${strftime('%a %b %e %T', d)} on ttyv0\n${FREEBSD_MOTD}Need to quickly return to your home directory? Type "cd".\n\t\t-- Dru <genesis@istar.ca>\n`);
    }
    if (this.sh instanceof Shell && this.sh.opt.env === 'openbsd') {
      // wscons console: getty, login(1), motd(5)
      const d = new Date(Date.now() - 3600 * 1000 * 20);
      this.out(`\nOpenBSD/amd64 (openbsd.my.domain) (ttyC0)\n\nlogin: ${this.sh.opt.user}\nPassword:\nLast login: ${strftime('%a %b %e %T', d)} on ttyC0\n${OPENBSD_MOTD}`);
    }
    if (this.sh instanceof Shell && this.sh.opt.env === 'alpine') {
      // the host shell started the container; BusyBox ash prints no banner
      this.out(`\x1b[1;32m${this.spec.user}@kadikoy\x1b[m:\x1b[1;34m~\x1b[m$ docker run -it --rm alpine\n`);
    }
    if (this.spec.os === 'macos') {
      const d = new Date(Date.now() - 3600 * 1000 * 2);
      this.out(`Last login: ${strftime('%a %b %e %T', d)} on ttys000\n`);
    }
    this.prompt();
    this.updateTitle();
  }

  restart(fs?: VFS, cwd?: string) {
    this.pagerView = null;
    this.editorView = null;
    this.readState = null;
    this.line = [];
    this.cur = 0;
    this.pending = '';
    this.start(fs, cwd);
  }

  get ps(): PwshShell | null {
    return isPwsh(this.sh) ? this.sh : null;
  }

  get cmd(): CmdShell | null {
    return isCmd(this.sh) ? this.sh : null;
  }

  get fish(): FishShell | null {
    return isFish(this.sh) ? this.sh : null;
  }

  /** Git Bash (bash of MSYS2 in MinTTY); null in a nested sh */
  get gitbash(): Shell | null {
    return this.sh instanceof Shell && !(isFish(this.sh)) && !(isNu(this.sh)) && this.sh.opt.env === 'gitbash' && !this.sh.posix ? this.sh : null;
  }

  /** PS1 of Git for Windows: an empty line, then user@host MSYSTEM path (branch) */
  private gitbashHeader(): string {
    const sh = this.gitbash!;
    const b = gitBranch(sh);
    return `\n\x1b[32m${sh.opt.user}@${sh.opt.host} \x1b[35mUCRT64 \x1b[33m${sh.tildify(sh.cwd)}\x1b[36m${b ? ` (${b})` : ''}\x1b[0m\n`;
  }

  /** tcsh's second prompt "%R? ": the word the block waits for (foreach, if, while) */
  private tcshPending(): string {
    try {
      this.sh instanceof Shell && this.sh.check(this.pending);
    } catch (e) {
      if (e instanceof IncompleteInput && e.expecting) return e.expecting;
    }
    return 'foreach';
  }

  get nu(): NuShell | null {
    return isNu(this.sh) ? this.sh : null;
  }

  /** sh (dash): no line editor, the terminal driver's plain line input */
  get dash(): Shell | null {
    return this.sh instanceof Shell && this.sh.posix && !['freebsd', 'openbsd', 'alpine'].includes(this.sh.opt.env ?? '') ? this.sh : null;
  }

  /** the VS Code terminal tells programs where they run */
  private profileEnv() {
    if (!(this.sh instanceof Shell)) return;
    for (const [k, v] of [['TERM_PROGRAM', 'vscode'], ['TERM_PROGRAM_VERSION', '1.107.0']]) {
      if (this.profile.chrome === 'vscode') {
        this.sh.vars.set(k, v);
        this.sh.exported.add(k);
      } else if (this.sh.vars.get(k) === v) {
        this.sh.vars.delete(k);
        this.sh.exported.delete(k);
      }
    }
  }

  setProfile(p: Profile) {
    this.profile = p;
    this.profileEnv();
    // a text console keeps its own look until the desktop comes back
    this.applyLook(this.vcCur !== 2 ? UBUNTU_VT : p);
    this.updateTitle();
  }

  private applyLook(p: Profile) {
    const o = this.view.options;
    o.theme = p.theme;
    o.fontFamily = p.fontFamily;
    o.fontSize = p.fontSize;
    o.lineHeight = p.lineHeight ?? 1.15;
    o.cursorStyle = p.cursorStyle;
    o.cursorBlink = p.cursorBlink;
    this.fitNow();
    // a font that is not loaded yet: measure the cells again when it is there
    const faces = typeof document !== 'undefined' && document.fonts ? facesFor(p.fontFamily) : [];
    if (faces.some((f) => !document.fonts.check(f)))
      void Promise.all(faces.map((f) => document.fonts.load(f))).then(() => {
        if (o.fontFamily !== p.fontFamily) return;
        o.fontFamily = 'monospace';
        o.fontFamily = p.fontFamily;
        this.fitNow();
      }, () => null);
  }

  fitNow() {
    try {
      this.fit.fit();
    } catch {
      /* container hidden */
    }
    if (this.tmuxCur) this.view.write(`\x1b[1;${this.view.rows - 1}r`);
    const w = this.curWin();
    if (w?.layout) {
      this.paneFit(w);
      this.paneDraw();
    }
    this.tmuxBar();
    this.updateTitle();
  }

  focus() {
    this.term.focus();
  }

  dispose() {
    this.term.dispose();
  }

  private emit(k: string) {
    this.ev.onKey?.(k);
  }

  // ------------------------------------------------------------------ output
  private out(s: string) {
    if (!s) return;
    this.lastChar = s[s.length - 1];
    this.term.write(s.replace(/\r?\n/g, '\r\n'));
  }

  promptText(): string {
    const { sh } = this;
    if (isPwsh(sh)) return this.pending ? '>> ' : `PS ${sh.winCwd}> `;
    if (isCmd(sh)) return this.pending ? 'More? ' : sh.promptText();
    if (isNu(sh)) return this.pending ? '::: ' : sh.promptText();
    if (isFish(sh)) return this.pending ? '    '.repeat(Math.max(1, need('fish').blockDepth(this.pending))) : sh.promptText();
    if (sh.opt.env === 'freebsd') {
      // sh: PS1="\u@\h:\w \\$ " (~/.shrc); tcsh: set prompt = "%N@%m:%~ %# " (~/.cshrc)
      if (this.pending) return sh.opt.name === 'tcsh' ? `${this.tcshPending()}? ` : '> ';
      const home = sh.root ? '/root' : sh.opt.home;
      const w = sh.cwd === home ? '~' : sh.cwd.startsWith(home + '/') ? '~' + sh.cwd.slice(home.length) : sh.cwd;
      const mark = sh.root ? '#' : sh.opt.name === 'tcsh' ? '%' : '$';
      return `${sh.root ? 'root' : sh.opt.user}@${sh.opt.host}:${w} ${mark} `;
    }
    if (sh.opt.env === 'openbsd') {
      // ksh(1): the default PS1 is the first part of the hostname, then "$ " ("# " for root)
      if (this.pending) return '> ';
      return `openbsd${sh.root ? '#' : '$'} `;
    }
    if (sh.opt.env === 'alpine') {
      // BusyBox ash, no /etc/profile in a non-login shell: PS1='\w \$ '
      if (this.pending) return '> ';
      return `${sh.tildify(sh.cwd)} ${sh.root ? '#' : '$'} `;
    }
    if (this.pending) return '> ';
    if (sh.posix) return sh.root ? '# ' : '$ ';
    // Git Bash: the first line of the prompt (user, MSYSTEM, path) is printed by prompt()
    if (this.gitbash) return '$ ';
    if (sh.opt.env === 'arch' || sh.opt.env === 'fedora') {
      // PS1='[\u@\h \W]\$ ' (Arch /etc/skel/.bashrc, Fedora /etc/bashrc)
      const cwd = sh.tildify(sh.cwd);
      const w = cwd === '~' || cwd === '/' ? cwd : cwd.split('/').pop()!;
      return `[${sh.opt.user}@${sh.opt.host} ${w}]${sh.root ? '#' : '$'} `;
    }
    if (sh.opt.name === 'zsh') {
      const cwd = sh.tildify(sh.cwd);
      const short = cwd === '~' || cwd === '/' ? cwd : cwd.split('/').pop()!;
      return `${sh.opt.user}@${sh.opt.host} ${short} %${' '}`;
    }
    // TERM=linux: Ubuntu's ~/.bashrc turns the colour prompt off
    if (this.vcCur !== 2) return `${sh.root ? 'root' : sh.opt.user}@${sh.opt.host}:${sh.tildify(sh.cwd)}${sh.root ? '#' : '$'} `;
    return `\x1b[01;32m${sh.opt.user}@${sh.opt.host}\x1b[00m:\x1b[01;34m${sh.tildify(sh.cwd)}\x1b[00m$ `;
  }

  private prompt() {
    this.line = [];
    this.cur = 0;
    this.histIdx = -1;
    this.drawnRows = 0;
    this.drawnCursorRow = 0;
    this.mode = 'prompt';
    // finished background jobs: bash and zsh report them before the prompt
    if (this.sh instanceof Shell && !this.pending) this.out(this.sh.jobNotices());
    if (this.gitbash && !this.pending) this.out(this.gitbashHeader());
    this.out(this.promptText());
    if (this.nu && !this.pending) this.redraw();
    this.updateTitle();
    this.tmuxBar();
    if (this.typeahead) {
      const ta = this.typeahead;
      this.typeahead = '';
      const nl = ta.indexOf('\r');
      this.line = [...(nl >= 0 ? ta.slice(0, nl) : ta)];
      this.cur = this.line.length;
      this.redraw();
      if (nl >= 0) {
        // Enter was pressed too: run the line, keep the rest for the next prompt
        this.typeahead = ta.slice(nl + 1);
        queueMicrotask(() => this.mode === 'prompt' && this.enter());
      }
    }
  }

  updateTitle() {
    if (!this.sh) return;
    const { sh } = this;
    const c = this.term.cols;
    const r = this.term.rows;
    const dir = sh.tildify(sh.cwd);
    let t: string;
    switch (this.profile.chrome) {
      case 'mintty':
        // Git Bash sets the title to $MSYSTEM:$PWD
        t = `UCRT64:${sh.cwd}`;
        break;
      case 'wt':
        if (sh instanceof Shell && sh.opt.env === 'wsl') {
          // Ubuntu's .bashrc puts user@host: dir in the title
          t = `${sh.opt.user}@${sh.opt.host}: ${dir}`;
          break;
        }
      // falls through
      case 'conhost':
        t = isCmd(sh) ? sh.title : this.spec.ps === '5' ? 'Windows PowerShell' : 'PowerShell';
        break;
      case 'kgx':
      case 'gnome':
      case 'ptyxis':
        if (sh instanceof Shell && !(isFish(sh)) && !(isNu(sh)) && (sh.opt.env === 'arch' || sh.opt.env === 'fedora') && !sh.posix) {
          // /etc/bash.bashrc (Arch) and /etc/bashrc (Fedora): printf "\033]0;%s@%s:%s\007"
          t = `${sh.opt.user}@${sh.opt.host}:${dir}`;
          break;
        }
        // dash does not set the window title
        if (isFish(sh)) t = sh.titleText(this.mode === 'running' ? this.running : undefined);
        else if (isNu(sh)) t = sh.titleText();
        else t = sh instanceof Shell && sh.posix && !sh.nest.length ? 'Terminal' : `${sh.opt.user}@${sh.opt.host}: ${dir}`;
        break;
      case 'mac':
        t = `${sh.opt.user} — ${this.mode === 'pager' ? 'less' : this.mode === 'editor' ? (this.editorKind === 'vim' ? 'vim' : this.spec.os === 'macos' ? 'pico' : 'nano') : '-zsh'} — ${c}×${r}`;
        break;
      case 'iterm':
        t = `${dir} (-zsh)`;
        break;
      case 'konsole':
        t = `${dir === '~' ? '~' : dir.split('/').pop()} : bash — Konsole`;
        break;
      default:
        t = `${sh.opt.user}@${sh.opt.host}: ${dir}`;
    }
    this.ev.onTitle?.(t);
  }

  /** Redraw the edited line (handles wrapping over several rows). */
  private redraw() {
    const cols = this.term.cols;
    const p = stripAnsi(this.promptText()).length;
    let s = '';
    if (this.drawnCursorRow > 0) s += `\x1b[${this.drawnCursorRow}A`;
    s += '\r';
    const text = this.line.join('');
    const ps = this.ps;
    const fish = this.fish;
    const nu = this.nu;
    s += this.promptText() + (ps ? ps.highlight(text) : fish ? need('fish').highlight(fish, text) : nu ? need('nu').highlight(nu, text) : text) + '\x1b[J';
    const total = p + this.line.length;
    const hint = this.prediction();
    if (hint) s += (fish || nu ? '\x1b[90m' : '\x1b[97;2;3m') + hint.slice(0, Math.max(0, cols - (total % cols) - 1)) + '\x1b[0m';
    if (nu && !this.pending && this.mode === 'prompt') {
      // reedline draws the right prompt on the first row while the input does not reach it
      const rp = nu.rightPrompt();
      const w = stripAnsi(rp).length;
      if (total + hint.length + 1 < cols - w) s += `\x1b7\x1b[${cols - w + 1}G${rp}\x1b8`;
    }
    if (total > 0 && total % cols === 0) s += ' \b';
    const endRow = Math.floor(total / cols);
    const curPos = p + this.cur;
    const curRow = Math.floor(curPos / cols);
    if (endRow > curRow) s += `\x1b[${endRow - curRow}A`;
    s += `\x1b[${(curPos % cols) + 1}G`;
    this.drawnRows = endRow;
    this.drawnCursorRow = curRow;
    this.term.write(s);
  }

  /** PSReadLine (PowerShell 7) shows a grey guess from history after the cursor */
  private prediction(): string {
    if (this.noHint) return '';
    if (this.fish || this.nu) {
      if (this.mode !== 'prompt' || this.typing || this.fishMenu || this.cur !== this.line.length) return '';
      return this.nu ? need('nu').suggest(this.nu, this.line.join('')) : need('fish').suggest(this.fish!, this.line.join(''));
    }
    if (!this.ps || this.ps.ps !== '7' || this.mode !== 'prompt' || this.pending || this.typing) return '';
    if (this.cur !== this.line.length || !this.line.length) return '';
    const text = this.line.join('');
    const h = this.sh.history;
    for (let i = h.length - 1; i >= 0; i--) if (h[i].length > text.length && h[i].toLowerCase().startsWith(text.toLowerCase())) return h[i].slice(text.length);
    return '';
  }

  // ------------------------------------------------------------------ keyboard filter (copy/paste)
  private keyFilter(e: KeyboardEvent): boolean {
    if (e.type !== 'keydown') return true;
    const mac = this.profile.os === 'macos';
    const k = e.key.toLowerCase();
    // F6 takes the keyboard out of the terminal: no keyboard trap (WCAG 2.1.2)
    if (k === 'f6' && !e.ctrlKey && !e.altKey && !e.metaKey && this.ev.onLeave) {
      e.preventDefault();
      this.ev.onLeave(e.shiftKey);
      return false;
    }
    // Ctrl+Alt+F1..F6 switch the virtual console (Alt+Fn is enough on a text console)
    if (/^f[1-6]$/.test(k) && e.altKey && (e.ctrlKey || this.vcCur !== 2) && this.consoleKey(+k.slice(1))) {
      e.preventDefault();
      return false;
    }
    if (this.profile.chrome === 'mintty') {
      // MinTTY: Ctrl+Insert copies, Shift+Insert pastes; a selection is copied at once
      if (e.ctrlKey && k === 'insert') {
        e.preventDefault();
        this.copy();
        return false;
      }
      if (e.shiftKey && k === 'insert') {
        e.preventDefault();
        this.paste();
        return false;
      }
      if (e.ctrlKey && !e.shiftKey && !e.altKey && k === 'v') {
        e.preventDefault();
        this.ev.onHint?.('paste-mintty');
        return false;
      }
    }
    if (this.profile.os === 'windows' || this.profile.chrome === 'wt') {
      // Windows Terminal and the console: Ctrl+C copies a selection (else it is an interrupt), Ctrl+V pastes
      if (e.ctrlKey && !e.altKey && k === 'c' && (e.shiftKey || this.term.hasSelection())) {
        e.preventDefault();
        this.copy();
        this.term.clearSelection();
        return false;
      }
      if (e.ctrlKey && !e.altKey && k === 'v') {
        e.preventDefault();
        this.paste();
        return false;
      }
      if (e.shiftKey && k === 'tab' && !e.ctrlKey) {
        e.preventDefault();
        this.input('\x1b[Z');
        return false;
      }
      return true;
    }
    if (mac && e.metaKey) {
      if (k === 'c') {
        this.copy();
        e.preventDefault();
        return false;
      }
      if (k === 'v') {
        e.preventDefault();
        this.paste();
        return false;
      }
      if (k === 'k') {
        this.term.clear();
        e.preventDefault();
        return false;
      }
      if (k === 'a') {
        this.term.selectAll();
        e.preventDefault();
        return false;
      }
      return true;
    }
    if (!mac && e.ctrlKey && e.shiftKey && (k === 'c' || k === 'v')) {
      e.preventDefault();
      if (k === 'c') this.copy();
      else this.paste();
      return false;
    }
    if (!mac && e.shiftKey && k === 'insert') {
      e.preventDefault();
      this.emit('paste');
      if (this.primary) this.input(this.primary);
      return false;
    }
    if (e.ctrlKey && !e.shiftKey && !e.altKey && k === 'v') {
      // Linux and macOS terminals do not paste with Ctrl+V
      e.preventDefault();
      this.ev.onHint?.(mac ? 'paste-mac' : 'paste-linux');
      return false;
    }
    if (e.ctrlKey && !e.shiftKey && k === 'c' && this.term.hasSelection()) {
      // the terminal still sends Ctrl+C (interrupt); the selection is not copied
      this.ev.onHint?.(mac ? 'copy-mac' : 'copy-linux');
    }
    return true;
  }

  copy() {
    const s = this.term.getSelection();
    if (!s) return;
    this.clip = s;
    navigator.clipboard?.writeText(s).catch(() => {});
    this.emit('copy');
  }

  async paste() {
    let s = this.clip;
    try {
      const t = await navigator.clipboard.readText();
      if (t) s = t;
    } catch {
      /* permission denied: use internal clipboard */
    }
    this.emit('paste');
    if (s) this.input(s);
  }

  selectAll() {
    this.term.selectAll();
  }

  // ------------------------------------------------------------------ Host interface
  readLine(prompt: string, hidden = false): Promise<string | null> {
    return new Promise((resolve) => {
      const prev = this.mode;
      this.out(prompt);
      this.readState = {
        prompt,
        hidden,
        buf: '',
        resolve: (v) => {
          this.readState = null;
          this.mode = prev === 'read' ? 'running' : prev;
          resolve(v);
        },
      };
      this.mode = 'read';
    });
  }

  async pager(text: string, title?: string) {
    const prev = this.mode;
    this.mode = 'pager';
    this.updateTitle();
    this.pagerView = new Pager(this.term, text, title, (k) => this.emit(k));
    await this.pagerView.done;
    this.pagerView = null;
    this.mode = prev;
    this.lastChar = '\n';
    this.updateTitle();
  }

  async editor(path: string, content: string, kind: 'nano' | 'vim' = 'nano'): Promise<string | null> {
    const prev = this.mode;
    this.mode = 'editor';
    this.editorKind = kind;
    this.updateTitle();
    this.emit(kind === 'vim' ? 'vim-open' : 'editor-open');
    this.editorView = kind === 'vim' ? new Vim(this.term, path, content, (k) => this.emit(k)) : new Editor(this.term, path, content, this.spec.os === 'macos', (k) => this.emit(k));
    const r = await this.editorView.done;
    this.editorView = null;
    this.mode = prev;
    this.lastChar = '\n';
    this.updateTitle();
    return r;
  }

  clear() {
    this.term.write('\x1b[H\x1b[2J\x1b[3J');
    this.term.clear();
  }

  cols() {
    return this.term.cols;
  }

  rows() {
    return this.term.rows;
  }

  setClipboard(s: string) {
    this.clip = s;
    navigator.clipboard?.writeText(s).catch(() => {});
  }

  async getClipboard() {
    try {
      return await navigator.clipboard.readText();
    } catch {
      return this.clip;
    }
  }

  openUrl(url: string) {
    window.open(url, '_blank', 'noopener');
  }

  speak(s: string) {
    try {
      speechSynthesis.speak(new SpeechSynthesisUtterance(s));
    } catch {
      /* not supported */
    }
  }

  // ------------------------------------------------------------------ input dispatch
  /** the key bar's Ctrl: the next letter becomes a control key (phones have no Ctrl key) */
  ctrlArmed = false;

  input(data: string) {
    if (this.ctrlArmed && data.length === 1 && /[a-z@[\\\]^_ ]/i.test(data)) {
      data = String.fromCharCode(data.toUpperCase().charCodeAt(0) & 31);
      this.ctrlArmed = false;
      this.ev.onCtrl?.(false);
    }
    if (this.mode === 'pager') {
      if (this.pagerView) for (const k of splitKeys(data)) this.pagerView.key(k);
      return;
    }
    if (this.mode === 'editor') {
      if (!this.editorView) return;
      if (data.length > 1 && !data.startsWith('\x1b')) this.editorView.key(data);
      else for (const k of splitKeys(data)) this.editorView.key(k);
      return;
    }
    if (this.mode === 'exited') {
      if (data === '\r') {
        this.ev.onKey?.('restart');
      }
      return;
    }
    // pasted text with several lines: run line by line
    for (const k of splitKeys(data)) this.key(k);
  }

  /** why the terminal cannot take a demo or a solution now; null when it can */
  get busy(): 'typing' | 'running' | 'read' | 'pager' | 'editor' | 'exited' | 'search' | 'pending' | null {
    if (this.typing) return 'typing';
    if (this.mode !== 'prompt') return this.mode;
    return this.pending ? 'pending' : null;
  }

  private typingWarned = false;
  private hiddenWarned = false;

  private key(k: string) {
    // a demo is typing: the learner's keys would go into its command line
    if (this.typing && this.mode === 'prompt') {
      if (!this.typingWarned) this.ev.onHint?.('demo-typing');
      this.typingWarned = true;
      return;
    }
    if (this.tmuxCur && this.mode === 'prompt' && this.tmuxKey(k)) return;
    switch (this.mode) {
      case 'running':
        if (k === '\x1a' && this.sh instanceof Shell && !(isNu(this.sh))) {
          // Ctrl+Z: the terminal shows ^Z and the command stops (sleep, fg)
          this.emit('ctrl-z');
          this.out('^Z');
          this.sh.suspend();
          return;
        }
        if (k === '\x03') {
          this.emit('ctrl-c');
          this.out('^C');
          this.typeahead = '';
          this.sh.interrupt();
        } else if (k === '\r' && !this.typing) {
          this.typeahead += k;
          this.out('\n');
        } else if (k.length === 1 && k >= ' ' && k !== '\x7f' && !this.typing) {
          // the tty echoes keys typed while a command runs; the shell reads them later
          this.typeahead += k;
          this.out(k);
        }
        return;
      case 'read':
        return this.readKey(k);
      case 'search':
        return this.searchKey(k);
      case 'prompt':
        return this.promptKey(k);
    }
  }

  private readKey(k: string) {
    const r = this.readState;
    if (!r) return;
    if (k === '\r') {
      if (!r.hidden) this.out('\n');
      r.resolve(r.buf);
    } else if (k === '\x03') {
      this.out('^C');
      this.emit('ctrl-c');
      this.sh.interrupt();
      r.resolve(null);
    } else if (k === '\x04') {
      if (!r.buf) {
        this.emit('ctrl-d');
        r.resolve(null);
      }
    } else if (k === '\x7f' || k === '\b') {
      if (r.buf.length) {
        r.buf = r.buf.slice(0, -1);
        if (!r.hidden) this.term.write('\b \b');
      }
    } else if (k === '\x15') {
      if (!r.hidden) this.term.write('\b \b'.repeat(r.buf.length));
      r.buf = '';
    } else if (!k.startsWith('\x1b') && k >= ' ') {
      r.buf += k;
      if (!r.hidden) this.term.write(k);
      // a real terminal shows nothing while you type a password: say once that this is normal
      else if (!this.hiddenWarned) {
        this.hiddenWarned = true;
        this.ev.onHint?.('hidden-input');
      }
    }
  }

  // ------------------------------------------------------------------ line editing
  private insert(s: string) {
    this.line.splice(this.cur, 0, ...s);
    this.cur += [...s].length;
  }

  private promptKey(k: string) {
    if (this.ps && this.psKey(k)) return;
    if (this.cmd && this.cmdKey(k)) return;
    if (this.dash) return this.dashKey(k);
    if ((this.fish || this.nu) && this.fishKey(k)) return;
    if (k !== '\t') {
      this.tabCount = 0;
      if (this.zshMenu && k !== '\t') this.zshMenu = null;
    }
    switch (k) {
      case '\r':
        return void this.enter();
      case '\x7f':
      case '\b':
        if (this.cur > 0) {
          this.line.splice(this.cur - 1, 1);
          this.cur--;
          this.redraw();
        } else this.bell();
        return;
      case '\x1b[3~':
        if (this.cur < this.line.length) {
          this.line.splice(this.cur, 1);
          this.redraw();
        }
        return;
      case '\x1b[D':
      case '\x02':
        if (this.cur > 0) {
          this.cur--;
          this.redraw();
        }
        return;
      case '\x1b[C':
      case '\x06':
        if (this.cur < this.line.length) {
          this.cur++;
          this.redraw();
        }
        return;
      case '\x1b[H':
      case '\x1bOH':
      case '\x01':
        this.emit('ctrl-a');
        this.cur = 0;
        this.redraw();
        return;
      case '\x1b[F':
      case '\x1bOF':
      case '\x05':
        this.emit('ctrl-e');
        this.cur = this.line.length;
        this.redraw();
        return;
      case '\x1b[A':
      case '\x10':
        this.emit('up');
        return this.history(-1);
      case '\x1b[B':
      case '\x0e':
        this.emit('down');
        return this.history(1);
      case '\x15':
        this.emit('ctrl-u');
        this.killRing = this.line.slice(0, this.cur).join('');
        this.line.splice(0, this.cur);
        this.cur = 0;
        this.redraw();
        return;
      case '\x0b':
        this.emit('ctrl-k');
        this.killRing = this.line.slice(this.cur).join('');
        this.line.splice(this.cur);
        this.redraw();
        return;
      case '\x17':
      case '\x1b\x7f': {
        this.emit('ctrl-w');
        let i = this.cur;
        while (i > 0 && this.line[i - 1] === ' ') i--;
        while (i > 0 && this.line[i - 1] !== ' ' && (k === '\x17' || /\w/.test(this.line[i - 1]))) i--;
        this.killRing = this.line.slice(i, this.cur).join('');
        this.line.splice(i, this.cur - i);
        this.cur = i;
        this.redraw();
        return;
      }
      case '\x19':
        this.insert(this.killRing);
        this.redraw();
        return;
      case '\x1bb':
      case '\x1b[1;5D':
      case '\x1b[1;3D': {
        let i = this.cur;
        while (i > 0 && !/\w/.test(this.line[i - 1])) i--;
        while (i > 0 && /\w/.test(this.line[i - 1])) i--;
        this.cur = i;
        this.redraw();
        return;
      }
      case '\x1bf':
      case '\x1b[1;5C':
      case '\x1b[1;3C': {
        let i = this.cur;
        while (i < this.line.length && !/\w/.test(this.line[i])) i++;
        while (i < this.line.length && /\w/.test(this.line[i])) i++;
        this.cur = i;
        this.redraw();
        return;
      }
      case '\x03':
        this.emit('ctrl-c');
        this.out('^C\n');
        this.pending = '';
        this.prompt();
        return;
      case '\x04':
        if (!this.line.length) {
          this.emit('ctrl-d');
          if (this.pending) return this.bell();
          this.out(this.sh instanceof Shell && this.sh.nest.at(-1)?.remote ? 'logout\n' : this.sh.name === 'bash' ? 'exit\n' : '\n');
          return this.leaveOrExit();
        }
        if (this.cur < this.line.length) {
          this.line.splice(this.cur, 1);
          this.redraw();
        }
        return;
      case '\x0c':
        this.emit('ctrl-l');
        this.term.write('\x1b[H\x1b[2J');
        this.drawnCursorRow = 0;
        this.tmuxBar();
        // bash draws the whole PS1 again; Git Bash's PS1 has two lines
        if (this.gitbash && !this.pending) this.out(this.gitbashHeader());
        this.redraw();
        return;
      case '\x12':
        this.emit('ctrl-r');
        this.search = { q: '', idx: this.sh.history.length, failed: false };
        this.mode = 'search';
        this.drawSearch();
        return;
      case '\t':
        this.emit('tab');
        return this.complete();
      default:
        if (k.startsWith('\x1b') || (k < ' ' && k !== '\t')) return;
        this.insert(k);
        this.redraw();
    }
  }

  /** what the terminal driver echoes for a typed character (control keys as ^X) */
  private static caret(c: string): string {
    if (c === '\t' || c >= ' ') return c === '\x7f' ? '^?' : c;
    return '^' + String.fromCharCode(c.charCodeAt(0) + 64);
  }

  /** redraw the dash input line: tabs go to the next tab stop, control keys show as ^X */
  private dashDraw() {
    const p = stripAnsi(this.promptText()).length;
    const cols = this.term.cols;
    let col = p;
    let vis = '';
    for (const c of this.line.join('')) {
      if (c === '\t') {
        const n = 8 - (col % 8);
        vis += ' '.repeat(n);
        col += n;
      } else {
        const t = TermSession.caret(c);
        vis += t;
        col += t.length;
      }
    }
    let s = '';
    if (this.drawnCursorRow > 0) s += `\x1b[${this.drawnCursorRow}A`;
    s += '\r' + this.promptText() + vis + '\x1b[J';
    if (col > 0 && col % cols === 0) s += ' \b';
    this.drawnCursorRow = Math.floor(col / cols);
    this.drawnRows = this.drawnCursorRow;
    this.cur = this.line.length;
    this.term.write(s);
  }

  /** dash keys: only Enter, Backspace, Ctrl+U, Ctrl+W, Ctrl+C and Ctrl+D do something */
  private dashKey(k: string) {
    const named: Record<string, string> = { '\x1b[A': 'up', '\x1b[B': 'down', '\t': 'tab', '\x0c': 'ctrl-l', '\x01': 'ctrl-a', '\x12': 'ctrl-r', '\x1b[D': 'left', '\x1b[C': 'right' };
    if (named[k]) this.emit(named[k]);
    switch (k) {
      case '\r':
        return void this.enter();
      case '\x7f':
      case '\b':
        this.line.pop();
        return this.dashDraw();
      case '\x15':
        this.emit('ctrl-u');
        this.line = [];
        return this.dashDraw();
      case '\x17': {
        this.emit('ctrl-w');
        while (this.line.length && /\s/.test(this.line[this.line.length - 1])) this.line.pop();
        while (this.line.length && !/\s/.test(this.line[this.line.length - 1])) this.line.pop();
        return this.dashDraw();
      }
      case '\x03':
        this.emit('ctrl-c');
        this.out('^C\n');
        this.pending = '';
        this.prompt();
        return;
      case '\x04':
        if (this.line.length) return;
        this.emit('ctrl-d');
        this.out('\n');
        return this.leaveOrExit();
      case '\x1a':
      case '\x1c':
        return;
    }
    // everything else goes into the line as it is: arrows become ^[[A
    this.line.push(...k);
    this.dashDraw();
  }

  /** exit: back to the outer shell after `sh` or `bash`, else the window ends */
  private leaveOrExit(code = 0) {
    const sh = this.sh;
    if (sh instanceof Shell && sh.leave()) {
      this.prompt();
      return;
    }
    if (this.tmuxCur) return this.tmuxCloseWindow();
    // logout on a text console: getty clears the screen and asks for a login again
    if (this.vcCur !== 2) return this.vcGetty(this.vcCur);
    return this.exited(code);
  }

  /** PSReadLine keys (Windows edit mode). Returns true when the key was handled. */
  private psKey(k: string): boolean {
    if (k !== '\t' && k !== '\x1b[Z') this.psMenu = null;
    switch (k) {
      case '\t':
      case '\x1b[Z':
        this.emit(k === '\t' ? 'tab' : 'shift-tab');
        this.psComplete(k === '\t' ? 1 : -1);
        return true;
      case '\x1b':
        this.emit('escape');
        this.line = [];
        this.cur = 0;
        this.redraw();
        return true;
      case '\x03':
        // PSReadLine leaves the line on screen and starts a new prompt
        this.emit('ctrl-c');
        this.cur = this.line.length;
        this.redraw();
        this.term.write('\x1b[0m\r\n');
        this.pending = '';
        this.prompt();
        return true;
      case '\x04':
        if (this.cur < this.line.length) {
          this.line.splice(this.cur, 1);
          this.redraw();
        }
        return true;
      case '\x1b[C':
      case '\x06': {
        const hint = this.prediction();
        if (hint && this.cur === this.line.length) {
          this.emit('accept-prediction');
          this.insert(hint);
          this.redraw();
          return true;
        }
        return false;
      }
      case '\x1b[1;5C':
      case '\x1b[1;5D':
        return false;
      case '\x15':
      case '\x0b':
      case '\x17':
      case '\x19':
      case '\x01':
      case '\x05':
      case '\x02':
      case '\x10':
      case '\x0e':
        // these are emacs keys; Windows mode ignores them
        return true;
      default:
        return false;
    }
  }

  /** keys of the cmd.exe line editor (the console's own). Returns true when the key was handled. */
  private cmdKey(k: string): boolean {
    if (k !== '\t' && k !== '\x1b[Z') this.psMenu = null;
    switch (k) {
      case '\t':
      case '\x1b[Z':
        this.emit(k === '\t' ? 'tab' : 'shift-tab');
        this.psComplete(k === '\t' ? 1 : -1);
        return true;
      case '\x1b':
        this.emit('escape');
        this.line = [];
        this.cur = 0;
        this.redraw();
        return true;
      case '\x03':
        this.emit('ctrl-c');
        this.cur = this.line.length;
        this.redraw();
        this.out('^C\n');
        this.pending = '';
        this.prompt();
        return true;
      case '\x1b[A':
      case '\x1b[B':
      case '\x1b[D':
      case '\x1b[C':
      case '\x1b[H':
      case '\x1b[F':
      case '\x1bOH':
      case '\x1bOF':
      case '\x1b[3~':
      case '\x1b[1;5C':
      case '\x1b[1;5D':
      case '\r':
      case '\x7f':
      case '\b':
        return false;
      default:
        // emacs keys (Ctrl+A, Ctrl+R ...) do nothing in the console
        return k.length === 1 ? k < ' ' : k.startsWith('\x1b');
    }
  }

  private psComplete(dir: number) {
    const ps = (this.ps ?? this.cmd)!;
    const text = this.line.join('');
    let m = this.psMenu;
    if (!m || m.line !== text) {
      const r = ps.complete(text, this.cur);
      if (!r.items.length) {
        this.psMenu = null;
        return;
      }
      m = this.psMenu = { items: r.items, idx: dir > 0 ? -1 : 0, start: r.start, end: r.end, line: text };
    }
    m.idx = (m.idx + dir + m.items.length) % m.items.length;
    const ins = m.items[m.idx];
    this.line.splice(m.start, m.end - m.start, ...ins);
    m.end = m.start + [...ins].length;
    this.cur = m.end;
    m.line = this.line.join('');
    this.redraw();
  }

  // ------------------------------------------------------------------ fish line editor
  /** keys that fish handles in its own way; false lets the common editor handle the key */
  private fishKey(k: string): boolean {
    const nu = this.nu;
    const atEnd = this.cur === this.line.length;
    if (this.fishMenu) {
      if (k === '\t' || k === '\x1b[Z') {
        this.emit('tab');
        this.fishCycle(k === '\t' ? 1 : -1);
        return true;
      }
      const chosen = this.fishMenu.idx >= 0;
      this.fishMenu = null;
      if (k === '\r' && chosen) {
        // Enter in the pager takes the selection, it does not run the line
        this.redraw();
        return true;
      }
      if (k === '\x1b' || k === '\x03') {
        this.redraw();
        return true;
      }
      this.redraw();
    }
    if (k !== '\x1b[A' && k !== '\x1b[B' && k !== '\x10' && k !== '\x0e') this.histQuery = '';
    switch (k) {
      case '\x1b[C':
      case '\x06':
      case '\x1b[F':
      case '\x1bOF':
      case '\x05': {
        // at the end of the line these keys take the grey suggestion
        const hint = atEnd ? this.prediction() : '';
        if (!hint) return false;
        this.emit(k === '\x05' ? 'ctrl-e' : 'right');
        this.insert(hint);
        this.redraw();
        return true;
      }
      case '\x1b[1;3C':
      case '\x1bf': {
        const hint = atEnd ? this.prediction() : '';
        if (!hint) return false;
        const m = /^\s*[^\s/]*\/?/.exec(hint)!;
        this.emit('alt-right');
        this.insert(m[0] || hint);
        this.redraw();
        return true;
      }
      case '\x1b[A':
      case '\x10':
      case '\x1b[B':
      case '\x0e':
        this.emit(k === '\x1b[A' || k === '\x10' ? 'up' : 'down');
        this.fishHistory(k === '\x1b[A' || k === '\x10' ? -1 : 1);
        return true;
      case ' ': {
        if (!nu) this.expandAbbr();
        return false;
      }
      case '\t':
        this.emit('tab');
        this.fishComplete();
        return true;
      case '\x03':
        if (nu) {
          // reedline leaves the text on its row and starts a new prompt
          this.emit('ctrl-c');
          this.cur = this.line.length;
          this.noHint = true;
          this.redraw();
          this.noHint = false;
          this.term.write('\r\n');
          this.pending = '';
          this.prompt();
          return true;
        }
        // fish shows an inverse ^C after the text and starts a new line
        this.emit('ctrl-c');
        this.cur = this.line.length;
        this.redraw();
        this.term.write('\x1b[7m^C\x1b[27m\r\n');
        this.pending = '';
        this.prompt();
        return true;
      case '\x12':
        // fish 3.7 opens a history pager here; not simulated
        return true;
      case '\x04':
        if (!nu || this.line.length) return false;
        // reedline: Ctrl+D on an empty line ends the shell
        this.emit('ctrl-d');
        this.out('\n');
        this.leaveOrExit();
        return true;
    }
    return false;
  }

  /** replace an abbreviation before the cursor with its text */
  private expandAbbr() {
    const fish = this.fish;
    if (!fish || !fish.abbrs.size) return;
    const before = this.line.slice(0, this.cur).join('');
    const a = need('fish').abbrAt(fish, before);
    if (!a) return;
    this.emit('abbr');
    this.line.splice(a.start, this.cur - a.start, ...a.text);
    this.cur = a.start + [...a.text].length;
    this.redraw();
  }

  /** fish history: Up finds older lines that contain the typed text */
  private fishHistory(dir: number) {
    const h = this.sh.history;
    if (this.histIdx === -1) {
      if (dir > 0) return this.bell();
      this.saved = this.line.join('');
      this.histQuery = this.saved;
      this.histIdx = h.length;
    }
    let n = this.histIdx + dir;
    const seen = new Set<string>();
    for (let i = this.histIdx + 1; i < h.length; i++) seen.add(h[i]);
    const match = (x: string) => (this.nu ? x.startsWith(this.histQuery) : x.includes(this.histQuery));
    while (n >= 0 && n < h.length && (!match(h[n]) || h[n] === this.saved || (dir < 0 && seen.has(h[n])))) n += dir;
    if (n < 0) return this.bell();
    if (n >= h.length) {
      this.histIdx = -1;
      this.line = [...this.saved];
    } else {
      this.histIdx = n;
      this.line = [...h[n]];
    }
    this.cur = this.line.length;
    this.redraw();
  }

  private fishComplete() {
    const nu = this.nu;
    const before = this.line.slice(0, this.cur).join('');
    const { start, word, cands } = nu ? need('nu').completions(nu, before) : need('fish').completions(this.fish!, before);
    const esc = nu ? need('nu').nuEscape : need('fish').fishEscape;
    if (!cands.length) return this.bell();
    const put = (s: string) => {
      this.line.splice(start, this.cur - start, ...s);
      this.cur = start + [...s].length;
    };
    if (cands.length === 1) {
      const c = cands[0];
      // nushell adds a space after a command name, not after a path or a variable
      put(esc(c.insert) + (c.dir ? '/' : nu ? (start === 0 || /^\s*$/.test(before.slice(0, start).split(/[|;({]/).pop()!) ? ' ' : '') : ' '));
      this.redraw();
      return;
    }
    let lcp = cands[0].insert;
    for (const c of cands) while (!c.insert.startsWith(lcp)) lcp = lcp.slice(0, -1);
    const unesc = nu ? word.replace(/^`|`$/g, '') : word.replace(/\\(.)/g, '$1');
    if (lcp.length > unesc.length) put(esc(lcp));
    const base = lcp.includes('/') ? lcp.slice(lcp.lastIndexOf('/') + 1) : lcp;
    this.fishMenu = {
      items: cands.map((c) => esc(c.insert) + (c.dir ? '/' : '')),
      shows: cands.map((c) => c.show),
      idx: -1,
      start,
      end: this.cur,
      prefix: base.length,
    };
    if (nu) {
      // nushell's columnar menu opens with the first item chosen
      this.fishCycle(1);
      return;
    }
    this.redraw();
    this.drawFishMenu();
  }

  private fishCycle(dir: number) {
    const m = this.fishMenu!;
    m.idx = m.idx < 0 ? (dir > 0 ? 0 : m.items.length - 1) : (m.idx + dir + m.items.length) % m.items.length;
    this.line.splice(m.start, m.end - m.start, ...m.items[m.idx]);
    m.end = m.start + [...m.items[m.idx]].length;
    this.cur = m.end;
    this.redraw();
    this.drawFishMenu();
  }

  /** the completion pager under the command line; the common prefix is bold and underlined */
  private drawFishMenu() {
    const m = this.fishMenu;
    if (!m) return;
    const nu = this.nu;
    const styled = m.shows.map((s, i) => {
      // nushell: green items, the chosen one in reverse green
      if (nu) return i === m.idx ? `\x1b[7;32m${s}\x1b[0m` : `\x1b[32m${s}\x1b[0m`;
      const body = `\x1b[1;4m${s.slice(0, m.prefix)}\x1b[22;24m${s.slice(m.prefix)}`;
      return i === m.idx ? `\x1b[7m${body}\x1b[27m` : body;
    });
    let list = columns(styled, m.shows.map((s) => s.length), this.term.cols, 2).trimEnd();
    let rows = list.split('\n');
    const max = Math.max(1, this.term.rows - 2);
    if (rows.length > max) {
      const more = rows.length - max + 1;
      rows = rows.slice(0, max - 1);
      rows.push(`\x1b[7m…and ${more} more rows\x1b[27m`);
    }
    list = rows.join('\r\n');
    const room = this.term.rows - 1 - this.term.buffer.active.cursorY - (this.drawnRows - this.drawnCursorRow);
    let s = '\x1b7';
    if (this.drawnRows > this.drawnCursorRow) s += `\x1b[${this.drawnRows - this.drawnCursorRow}B`;
    s += '\r\n' + list + '\x1b[0m\x1b8';
    if (room < rows.length) s += `\x1b[${rows.length - room}A`;
    this.term.write(s);
  }

  private bell() {
    this.term.write('\x07');
  }

  private history(dir: number) {
    const h = this.sh.history;
    if (!h.length) return this.bell();
    if (this.histIdx === -1) {
      if (dir > 0) return this.bell();
      this.saved = this.line.join('');
      this.histIdx = h.length;
    }
    const n = this.histIdx + dir;
    if (n < 0) return this.bell();
    if (n >= h.length) {
      this.histIdx = -1;
      this.line = [...this.saved];
    } else {
      this.histIdx = n;
      this.line = [...h[n]];
    }
    this.cur = this.line.length;
    this.redraw();
  }

  // ------------------------------------------------------------------ reverse search (Ctrl+R)
  private drawSearch() {
    const s = this.search!;
    const match = s.idx < this.sh.history.length ? this.sh.history[s.idx] : '';
    const label = this.sh.name === 'zsh' || this.ps ? '' : `(${s.failed ? 'failed ' : ''}reverse-i-search)\`${s.q}': `;
    let out = '';
    if (this.drawnCursorRow > 0) out += `\x1b[${this.drawnCursorRow}A`;
    out += '\r\x1b[J';
    if (this.sh.name === 'zsh' || this.ps) {
      out += this.promptText() + match + `\r\n${s.failed ? 'failing ' : ''}bck-i-search: ${s.q}_\x1b[1A\r\x1b[${stripAnsi(this.promptText()).length + match.length + 1}G`;
      this.drawnCursorRow = 0;
    } else {
      out += label + match;
      this.drawnCursorRow = Math.floor((label.length + match.length) / this.term.cols);
    }
    this.term.write(out);
  }

  private searchKey(k: string) {
    const s = this.search!;
    const find = (from: number) => {
      for (let i = from; i >= 0; i--) if (this.sh.history[i]?.includes(s.q)) return i;
      return -1;
    };
    if (k === '\x12') {
      const i = find(s.idx - 1);
      if (i >= 0) s.idx = i;
      else s.failed = true;
      return this.drawSearch();
    }
    if (k === '\x7f') {
      s.q = s.q.slice(0, -1);
      const i = find(this.sh.history.length - 1);
      s.idx = i >= 0 ? i : this.sh.history.length;
      s.failed = false;
      return this.drawSearch();
    }
    if (!k.startsWith('\x1b') && k >= ' ') {
      s.q += k;
      const i = find(Math.min(s.idx, this.sh.history.length - 1));
      if (i >= 0) {
        s.idx = i;
        s.failed = false;
      } else s.failed = true;
      return this.drawSearch();
    }
    // leave search mode
    const match = s.idx < this.sh.history.length ? this.sh.history[s.idx] : '';
    this.search = null;
    this.mode = 'prompt';
    if (k === '\x07' || k === '\x03') {
      if (this.sh.name === 'zsh' || this.ps) this.term.write('\x1b[1B\r\x1b[K\x1b[1A');
      this.line = [];
      this.cur = 0;
      this.redraw();
      return;
    }
    if (this.sh.name === 'zsh' || this.ps) this.term.write('\x1b[1B\r\x1b[K\x1b[1A');
    this.line = [...match];
    this.cur = this.line.length;
    this.redraw();
    if (k === '\r') this.enter();
    else if (k !== '\x1b') this.promptKey(k);
  }

  // ------------------------------------------------------------------ tab completion
  private complete() {
    if (!(this.sh instanceof Shell)) return;
    const sh = this.sh;
    const before = this.line.slice(0, this.cur).join('');
    // word start: last unescaped space or shell operator
    let ws = before.length;
    while (ws > 0 && !(/[\s|;&<>()]/.test(before[ws - 1]) && before[ws - 2] !== '\\')) ws--;
    const word = before.slice(ws);
    const head = before.slice(0, ws).trim();
    const cmdPos = !head || /[|;&(]$/.test(head) || /^(sudo|which|man|type)$/.test(head.split(/\s+/).pop() ?? '') && head.split(/[|;&]/).pop()!.trim().split(/\s+/).length === 1;

    // zsh menu cycling on repeated Tab
    if (this.zshMenu && sh.name === 'zsh') {
      const m = this.zshMenu;
      m.idx = (m.idx + 1) % m.items.length;
      this.line.splice(m.start, m.end - m.start, ...m.items[m.idx]);
      m.end = m.start + [...m.items[m.idx]].length;
      this.cur = m.end;
      this.redraw();
      return;
    }

    type Cand = { insert: string; show: string; dir: boolean };
    let cands: Cand[] = [];
    const unesc = word.replace(/\\(.)/g, '$1');
    if (cmdPos && !word.includes('/')) {
      const names = new Set<string>();
      for (const [n, d] of registry) if (d.builtin && (!d.only || d.only === sh.opt.flavor)) names.add(n);
      for (const n of sh.aliases.keys()) names.add(n);
      for (const n of sh.funcs.keys()) names.add(n);
      for (const dir of (sh.getVar('PATH') ?? '').split(':')) {
        const node = sh.fs.lookup(dir);
        if (node?.type === 'dir') for (const c of node.children!.values()) if (c.mode & 0o111 && c.type === 'file') names.add(c.name);
      }
      for (const kw of ['if', 'then', 'else', 'elif', 'fi', 'for', 'while', 'do', 'done', 'until']) names.add(kw);
      cands = [...names].filter((n) => n.startsWith(unesc) && n !== '[' && n !== '[[').sort().map((n) => ({ insert: n, show: n, dir: false }));
    } else {
      let dirPart = unesc.includes('/') ? unesc.slice(0, unesc.lastIndexOf('/') + 1) : '';
      const base = unesc.slice(dirPart.length);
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
      void dirPart;
    }
    const esc = (s: string) => s.replace(/([ '"\\$&;|()<>*?!])/g, '\\$1');
    if (!cands.length) return this.bell();
    if (cands.length === 1) {
      const c = cands[0];
      const ins = esc(c.insert) + (c.dir ? '/' : ' ');
      this.line.splice(ws, this.cur - ws, ...ins);
      this.cur = ws + [...ins].length;
      this.redraw();
      return;
    }
    // longest common prefix
    let lcp = cands[0].insert;
    for (const c of cands) while (!c.insert.startsWith(lcp)) lcp = lcp.slice(0, -1);
    if (lcp.length > unesc.length) {
      const ins = esc(lcp);
      this.line.splice(ws, this.cur - ws, ...ins);
      this.cur = ws + [...ins].length;
      this.redraw();
      if (sh.name === 'bash') return;
    }
    this.tabCount++;
    if (sh.name === 'bash' && this.tabCount < 2) return this.bell();
    // show the list
    const shows = cands.map((c) => c.show);
    const list = columns(shows, shows.map((s) => s.length), this.term.cols, 2);
    if (sh.name === 'bash') {
      if (cands.length > 100) {
        this.term.write(`\r\nDisplay all ${cands.length} possibilities? (y or n)`);
      }
      this.term.write('\r\n' + list.replace(/\n/g, '\r\n'));
      this.drawnCursorRow = 0;
      this.out(this.promptText());
      this.term.write(this.line.join(''));
      const cols = this.term.cols;
      const p = stripAnsi(this.promptText()).length;
      this.drawnCursorRow = Math.floor((p + this.line.length) / cols);
      this.redraw();
    } else {
      // zsh: list below, keep the prompt line in place; next Tab cycles
      const rows = list.split('\n').length - 1;
      this.term.write('\x1b7\r\n' + list.trimEnd().replace(/\n/g, '\r\n') + '\x1b8');
      const buf = this.term.buffer.active;
      const room = this.term.rows - 1 - buf.cursorY;
      if (room < rows) this.term.write(`\x1b[${rows - room}A`);
      this.zshMenu = { items: cands.map((c) => esc(c.insert) + (c.dir ? '/' : '')), idx: -1, start: ws, end: this.cur };
    }
  }

  // ------------------------------------------------------------------ run a command line
  async typeAndRun(cmd: string, delay = 45, demo = true): Promise<void> {
    if (this.mode !== 'prompt' || this.typing) return;
    this.typing = true;
    this.typingWarned = false;
    this.line = [];
    this.cur = 0;
    this.redraw();
    for (const ch of cmd) {
      this.insert(ch);
      this.redraw();
      await new Promise((r) => setTimeout(r, delay));
    }
    this.typing = false;
    await this.enter(demo);
  }

  /** run a command without showing it (used to prepare lesson state) */
  async runSilently(cmd: string) {
    const w = this.sh.write;
    this.sh.write = () => {};
    try {
      await this.sh.run(cmd, { history: false });
    } finally {
      this.sh.write = w;
    }
  }

  private historyExpand(src: string): string | null {
    if (!src.includes('!') || this.sh.name !== 'bash' && this.sh.name !== 'zsh') return src;
    const h = this.sh.history;
    let failed: string | null = null;
    const r = src.replace(/(^|[^\\'])!(!|-?\d+|[A-Za-z][\w.-]*)/g, (m, pre, ref) => {
      let v: string | undefined;
      if (ref === '!') v = h[h.length - 1];
      else if (/^-?\d+$/.test(ref)) v = Number(ref) < 0 ? h[h.length + Number(ref)] : h[Number(ref) - 1];
      else v = [...h].reverse().find((x) => x.startsWith(ref));
      if (v === undefined) {
        failed = '!' + ref;
        return m;
      }
      return pre + v;
    });
    if (failed) {
      this.out(this.sh.name === 'zsh' ? `zsh: event not found: ${String(failed).slice(1)}\n` : `bash: ${failed}: event not found\n`);
      return null;
    }
    if (r !== src) this.out(r + '\n');
    return r;
  }

  private async enter(demo = false) {
    if (this.fish) this.expandAbbr();
    if (this.fishMenu) this.fishMenu = null;
    const text = this.line.join('');
    // move the cursor to the end of the input before the newline
    this.cur = this.line.length;
    this.noHint = true;
    this.redraw();
    this.noHint = false;
    this.term.write('\r\n');
    this.lastChar = '\n';
    let full = this.pending ? this.pending + '\n' + text : text;
    const dash = this.dash;
    if (dash) dash.countLine();
    try {
      this.sh.check(full);
    } catch (e) {
      if (e instanceof IncompleteInput) {
        this.pending = full;
        this.prompt();
        return;
      }
    }
    this.pending = '';
    if (!full.trim()) {
      this.prompt();
      return;
    }
    const expanded = this.historyExpand(full);
    if (expanded === null) {
      this.prompt();
      return;
    }
    full = expanded;
    if (dash) dash.lineBase = dash.linesRead - full.split('\n').length + 1;
    this.mode = 'running';
    if (this.fish || this.nu) {
      this.running = full;
      this.updateTitle();
    }
    (this.sh as any).demo = demo;
    try {
      const code = await this.sh.run(full);
      if (code === 130 && this.lastChar !== '\n') this.out('\n');
    } catch (e) {
      if (E.win && e instanceof E.win.PsExit) return this.exited(e.code);
      if (e instanceof ExitSignal) {
        // a login shell over ssh says logout
        if (this.sh instanceof Shell && this.sh.nest.at(-1)?.remote) this.out('logout\n');
        else if (this.sh.name === 'bash') this.out('exit\n');
        return this.leaveOrExit();
      }
      throw e;
    } finally {
      (this.sh as any).demo = false;
    }
    const cmd = this.cmd;
    if (cmd && cmd.echoOn && !cmd.cleared) {
      // cmd.exe starts a new line before each prompt
      this.out('\n');
    }
    if (cmd) this.updateTitle();
    if (this.fish) {
      this.running = '';
      if (this.lastChar !== '\n') {
        // fish marks output without a final newline with a dim return symbol
        // (the spaces wrap to the next row, where the prompt starts)
        this.term.write('\x1b[2m\u23ce\x1b[0m' + ' '.repeat(Math.max(0, this.term.cols - 1)) + '\r\x1b[K');
      }
      // after a syntax error fish keeps the text on the command line
      const keep = this.fish.keepLine;
      if (keep !== null && !keep.includes('\n')) this.typeahead = keep + this.typeahead;
    }
    if (this.tmuxAfter) {
      const f = this.tmuxAfter;
      this.tmuxAfter = null;
      if (f() === true) return;
    }
    if (this.sh.name === 'zsh' && this.lastChar !== '\n') {
      // zsh marks output without a final newline with an inverse %
      this.term.write('\x1b[7m%\x1b[27m' + ' '.repeat(Math.max(0, this.term.cols - 1)) + '\r\x1b[K');
      this.term.write('\r\n');
    }
    this.prompt();
  }

  // ------------------------------------------------------------------ virtual consoles
  // Ubuntu: GDM is on tty1, the desktop (this terminal window) on tty2, getty waits on tty3 to tty6.
  private vcCur = 2;
  private vcs = new Map<number, VcState>();
  /** the shell of the desktop terminal: lessons watch it, the consoles share its files */
  private vcDesk: AnyShell | null = null;

  /** a real Ubuntu computer with a screen: not WSL, Git Bash, another distribution, ssh, tmux or VS Code */
  private vcOk(): boolean {
    const p = this.profile;
    if (p.os !== 'linux' || p.hostOs || this.spec.unix || p.chrome === 'vscode' || this.tmuxCur) return false;
    return !(this.sh instanceof Shell && this.sh.nest.some((n) => n.remote));
  }

  /** Ctrl+Alt+Fn (a key or a button of the key bar): false when this terminal has no consoles */
  consoleKey(n: number): boolean {
    if (!this.vcOk() || (this.mode !== 'prompt' && this.mode !== 'read')) return false;
    this.vcGo(n <= 2 ? 2 : n);
    return true;
  }

  /** the key bar shows the console keys only where they work */
  get hasConsoles(): boolean {
    const p = this.profile;
    return p.os === 'linux' && !p.hostOs && !this.spec.unix && p.chrome !== 'vscode';
  }

  /** Host: the device of a text console */
  ttyName(): string | null {
    return this.vcCur !== 2 ? `/dev/tty${this.vcCur}` : null;
  }

  /** Host: chvt N (as root). The switch happens when the command has finished. */
  chvt(n: number, _out: (s: string) => void, err: (s: string) => void): number {
    if (!this.vcOk()) {
      err("Couldn't get a file descriptor referring to the console.\n");
      return 1;
    }
    if (n > 6) return 0; // no getty there: this simulator keeps the screen
    this.tmuxAfter = () => {
      this.prompt();
      this.vcGo(n <= 2 ? 2 : n);
      return true;
    };
    return 0;
  }

  /** switch to console n when the output written so far is on the screen */
  private vcGo(n: number) {
    if (n === this.vcCur) return;
    this.view.write('', () => this.vcSwitch(n));
  }

  private vcSwitch(n: number) {
    if (n === this.vcCur) return;
    const b = this.view.buffer.active;
    if (!this.vcDesk) this.vcDesk = this.vcCur === 2 ? this.sh : null;
    this.vcs.set(this.vcCur, {
      snap: paintPane(this.view as unknown as Parameters<typeof paintPane>[0], { x: 0, y: 0, w: this.view.cols, h: this.view.rows }),
      cx: b.cursorX,
      cy: b.cursorY,
      mode: this.mode,
      read: this.readState,
      line: this.line,
      cur: this.cur,
      pending: this.pending,
      sh: this.sh,
    });
    this.vcCur = n;
    const look = n === 2 ? this.profile : UBUNTU_VT;
    this.ev.onConsole?.(n === 2 ? null : look);
    this.applyLook(look);
    this.view.write('\x1bc');
    this.emit(`vt ${n}`);
    const st = this.vcs.get(n);
    if (!st) return this.vcGetty(n);
    this.view.write(st.snap + `\x1b[0m\x1b[${st.cy + 1};${st.cx + 1}H`);
    this.sh = st.sh;
    this.mode = st.mode;
    this.readState = st.read;
    this.line = st.line;
    this.cur = st.cur;
    this.pending = st.pending;
    this.updateTitle();
  }

  /** getty on console n: /etc/issue, then login(1) asks for the user name and the password */
  private vcGetty(n: number) {
    const desk = this.vcDesk!;
    const spec = { ...this.spec };
    const sh = createShell(spec, this, desk.fs);
    sh.write = (s) => this.out(s);
    sh.onExec = [(r) => desk.onExec.forEach((f) => f(r))];
    if (sh instanceof Shell) {
      sh.vars.set('TERM', 'linux');
      sh.exported.add('TERM');
    }
    this.sh = sh;
    this.line = [];
    this.cur = 0;
    this.pending = '';
    this.mode = 'prompt';
    this.view.write('\x1bc');
    this.vcs.delete(n);
    const host = sh instanceof Shell ? sh.opt.host : 'kadikoy';
    this.out(`\nUbuntu 24.04.3 LTS ${host} tty${n}\n\n`);
    void this.vcLogin(n, sh, host);
  }

  private async vcLogin(n: number, sh: AnyShell, host: string) {
    for (;;) {
      const user = await this.readLine(`${host} login: `);
      if (this.sh !== sh) return; // the console was reset
      if (!user) {
        if (user === null) this.out('\n');
        continue;
      }
      const pw = await this.readLine('Password: ', true);
      if (this.sh !== sh) return;
      this.out('\n');
      // root has no password on Ubuntu: only the first user can log in here
      if (pw && user.trim() === this.spec.user) break;
      await new Promise((r) => setTimeout(r, 600));
      this.out('Login incorrect\n');
    }
    this.out(`Welcome to Ubuntu 24.04.3 LTS (GNU/Linux 6.8.0-88-generic x86_64)\n\n * Documentation:  https://help.ubuntu.com\n * Management:     https://landscape.canonical.com\n * Support:        https://ubuntu.com/pro\n\n`);
    this.emit(`login tty${n}`);
    this.prompt();
  }

  // ------------------------------------------------------------------ tmux
  /** Host: the tmux command (new, ls, attach, detach, kill-session, kill-server) */
  tmux(args: string[], out: (s: string) => void, err: (s: string) => void): number {
    const [sub = 'new-session', ...rest] = args;
    const opt = (f: string) => (rest.includes(f) ? rest[rest.indexOf(f) + 1] : undefined);
    const nested = 'sessions should be nested with care, unset $TMUX to force\n';
    const all = this.tmuxAll.filter((x) => x.kind === 'tmux');
    const find = (t?: string) => (t === undefined ? all[all.length - 1] : all.find((x) => x.id === t));
    if (this.sh instanceof Shell && this.sh.nest.some((n) => n.remote)) return err('tmux: in this simulator, tmux runs on the local computer (exit the ssh session first)\n'), 1;
    if (this.tmuxCur && this.tmuxCur.kind !== 'tmux' && /^(new|new-session|a|at|attach|attach-session)$/.test(sub)) return err(`tmux: in this simulator, tmux does not run inside ${this.tmuxCur.kind}\n`), 1;
    const inTmux = this.tmuxCur?.kind === 'tmux';
    switch (sub) {
      case 'new':
      case 'new-session': {
        if (this.tmuxCur) return err(nested), 1;
        const id = opt('-s') ?? String(this.tmuxIds++);
        if (all.some((x) => x.id === id)) return err(`duplicate session: ${id}\n`), 1;
        const sess: TmuxSession = { kind: 'tmux', id, created: new Date(), wins: [], cur: 0, last: -1 };
        this.tmuxAll.push(sess);
        this.tmuxAfter = () => this.tmuxAttach(sess);
        return 0;
      }
      case 'a':
      case 'at':
      case 'attach':
      case 'attach-session': {
        if (this.tmuxCur) return err(nested), 1;
        if (!all.length) return err('no sessions\n'), 1;
        const sess = find(opt('-t'));
        if (!sess) return err(`can't find session: ${opt('-t')}\n`), 1;
        this.tmuxAfter = () => this.tmuxAttach(sess);
        return 0;
      }
      case 'ls':
      case 'list-sessions':
        if (!all.length) return err(`no server running on /tmp/tmux-${this.uid()}/default\n`), 1;
        for (const x of all) out(`${x.id}: ${Math.max(1, x.wins.length)} windows (created ${strftime('%a %b %e %T %Y', x.created)})${x === this.tmuxCur ? ' (attached)' : ''}\n`);
        return 0;
      case 'detach':
      case 'detach-client':
        if (!inTmux) return err('no current client\n'), 1;
        this.tmuxAfter = () => this.tmuxDetach();
        return 0;
      case 'kill-session': {
        if (!all.length) return err(`no server running on /tmp/tmux-${this.uid()}/default\n`), 1;
        const sess = find(opt('-t') ?? this.tmuxCur?.id);
        if (!sess) return err(`can't find session: ${opt('-t')}\n`), 1;
        this.tmuxAll = this.tmuxAll.filter((x) => x !== sess);
        if (sess === this.tmuxCur) this.tmuxAfter = () => this.tmuxLeave('[exited]');
        return 0;
      }
      case 'kill-server':
        if (!all.length) return err(`no server running on /tmp/tmux-${this.uid()}/default\n`), 1;
        this.tmuxAll = this.tmuxAll.filter((x) => x.kind !== 'tmux');
        if (inTmux) this.tmuxAfter = () => this.tmuxLeave('[server exited]');
        return 0;
      case 'split-window':
      case 'splitw':
        if (!inTmux) return err('no current client\n'), 1;
        this.tmuxAfter = () => this.paneSplit(rest.includes('-h') ? 'h' : 'v', true);
        return 0;
      case 'kill-pane':
      case 'killp':
        if (!inTmux) return err('no current client\n'), 1;
        this.tmuxAfter = () => {
          const w = this.curWin()!;
          if (w.layout) this.paneClose(w.act!);
          else this.tmuxCloseWindow(false);
        };
        return 0;
      case '-V':
        out('tmux 3.4\n');
        return 0;
      default:
        err(`unknown command: ${sub}\n`);
        return 1;
    }
  }

  /** Host: GNU screen 4.9 (new session, -S, -ls, -r, -v); inside screen, `screen` opens a new window */
  screen(args: string[], out: (s: string) => void, err: (s: string) => void): number {
    const all = this.tmuxAll.filter((x) => x.kind === 'screen');
    const sh = this.tmuxOuter ?? this.sh;
    const user = sh instanceof Shell ? sh.opt.user : 'user';
    const host = (sh instanceof Shell ? sh.opt.host : 'localhost').split('.')[0];
    const dir = `/run/screen/S-${user}`;
    const a = args[0];
    if (this.sh instanceof Shell && this.sh.nest.some((n) => n.remote)) return err('screen: in this simulator, screen runs on the local computer (exit the ssh session first)\n'), 1;
    const row = (x: TmuxSession) => `\t${x.sty}\t(${strftime('%m/%d/%Y %I:%M:%S %p', x.created)})\t(${x === this.tmuxCur ? 'Attached' : 'Detached'})\n`;
    if (a === '-v' || a === '--version') return out('Screen version 4.09.01 (GNU) 20-Aug-23\n'), 0;
    if (a === '-ls' || a === '-list' || a === 'ls') {
      if (!all.length) return out(`No Sockets found in ${dir}.\n\n`), 1;
      out(`There ${all.length === 1 ? 'is a screen' : 'are screens'} on:\n${all.map(row).join('')}${all.length} Socket${all.length === 1 ? '' : 's'} in ${dir}.\n\n`);
      return 0;
    }
    if (this.tmuxCur && this.tmuxCur.kind !== 'screen') return err(`screen: in this simulator, screen does not run inside ${this.tmuxCur.kind}\n`), 1;
    if (a === '-r' || a === '-x' || a === '-d' && args[1] === '-r') {
      const name = args.filter((x) => !x.startsWith('-'))[0];
      if (this.tmuxCur) return err('Attaching from inside of screen?\n'), 1;
      const free = all.filter((x) => (!name || x.sty!.startsWith(name + '.') || x.sty!.split('.').slice(1).join('.') === name || x.sty!.endsWith('.' + name) || x.sty === name));
      if (!free.length) return out(name ? `There is no screen to be resumed matching ${name}.\n` : 'There is no screen to be resumed.\n'), 1;
      if (free.length > 1) return out(`There are several suitable screens on:\n${free.map(row).join('')}Type "screen [-d] -r [pid.]tty.host" to resume one of them.\n`), 1;
      const sess = free[0];
      this.tmuxAfter = () => this.tmuxAttach(sess);
      return 0;
    }
    if (this.tmuxCur?.kind === 'screen') {
      // screen inside screen: a new window of the same session
      const sess = this.tmuxCur;
      this.tmuxAfter = () => this.tmuxNewWindow(sess);
      return 0;
    }
    if (a && a.startsWith('-') && a !== '-S') return err(`Error: Unknown option ${a.slice(1)}\n`), 1;
    const pid = 4321 + this.tmuxIds++;
    const sty = a === '-S' && args[1] ? `${pid}.${args[1]}` : `${pid}.pts-0.${host}`;
    const sess: TmuxSession = { kind: 'screen', sty, id: sty, created: new Date(), wins: [], cur: 0, last: -1 };
    this.tmuxAll.push(sess);
    this.tmuxAfter = () => this.tmuxAttach(sess);
    return 0;
  }

  private uid() {
    return this.spec.os === 'macos' ? 501 : 1000;
  }

  /** the lines above the cursor: what the window shows (colours are not kept) */
  private tmuxSnap(w: TmuxWin) {
    if (w.layout) return;
    const b = this.view.buffer.active;
    w.lines = [];
    for (let i = 0; i < b.cursorY; i++) w.lines.push(b.getLine(b.baseY + i)?.translateToString(true) ?? '');
  }

  private curWin(): TmuxWin | undefined {
    const s = this.tmuxCur;
    return s ? s.wins[s.cur] : undefined;
  }

  /** the headless terminal of the active pane, while the current window is split */
  private paneVt() {
    const w = this.tmuxCur ? this.tmuxCur.wins[this.tmuxCur.cur] : undefined;
    return w?.layout ? w.act!.vt : null;
  }

  private paneRects(w: TmuxWin) {
    const zj = this.tmuxCur?.kind === 'zellij';
    // Zellij: the tab bar on the first row, two status rows at the bottom; tmux: the status bar on the last row
    const area: Rect = zj ? { x: 0, y: 1, w: this.view.cols, h: this.view.rows - 3 } : { x: 0, y: 0, w: this.view.cols, h: this.view.rows - 1 };
    if (w.zoom) return { rects: new Map<Pane, Rect>([[w.act!, area]]), borders: [] as Rect[] };
    return layoutRects(w.layout!, area);
  }

  /** the part of a pane's rectangle that shows its terminal (Zellij draws a frame around each pane) */
  private inner(r: Rect): Rect {
    return this.tmuxCur?.kind === 'zellij' ? { x: r.x + 1, y: r.y + 1, w: r.w - 2, h: r.h - 2 } : r;
  }

  /** each pane's terminal gets the size of its rectangle */
  private paneFit(w: TmuxWin) {
    for (const [p, r0] of this.paneRects(w).rects) {
      const r = this.inner(r0);
      if (p.vt.cols !== r.w || p.vt.rows !== r.h) p.vt.resize(Math.max(2, r.w), Math.max(1, r.h));
    }
  }

  /** draw the panes of the current window (all, or only the active one) and put the cursor in the active pane */
  private paneDraw(all = true) {
    const w = this.curWin();
    if (!w?.layout) return;
    const zj = this.tmuxCur!.kind === 'zellij';
    const { rects, borders } = this.paneRects(w);
    const act = w.act!;
    let s = '\x1b[?25l';
    if (all) {
      if (zj) {
        // the gaps between frames are empty
        for (const bd of borders) for (let y = bd.y; y < bd.y + bd.h; y++) s += `\x1b[0m\x1b[${y + 1};${bd.x + 1}H${' '.repeat(bd.w)}`;
        const ps = panesOf(w.layout);
        for (const [p, r] of rects) s += this.zjFrame(r, p === act, `Pane #${ps.indexOf(p) + 1}`);
      } else s += paintBorders(borders, rects.get(act));
      for (const [p, r] of rects) s += paintPane(p.vt, this.inner(r));
    } else s += paintPane(act.vt, this.inner(rects.get(act)!));
    const r = this.inner(rects.get(act)!);
    const b = act.vt.buffer.active;
    s += `\x1b[0m\x1b[${r.y + b.cursorY + 1};${r.x + Math.min(b.cursorX, r.w - 1) + 1}H\x1b[?25h`;
    this.view.write(s);
    if (all) this.tmuxBar();
  }

  /** Zellij: a rounded frame with the pane title; the focused pane's frame is green */
  private zjFrame(r: Rect, active: boolean, title: string): string {
    const c = active ? '\x1b[0;1;32m' : '\x1b[0;2m';
    const t = ` ${title} `.slice(0, Math.max(0, r.w - 4));
    let s = `\x1b[${r.y + 1};${r.x + 1}H${c}╭─${t}${'─'.repeat(Math.max(0, r.w - 3 - t.length))}╮`;
    for (let y = 1; y < r.h - 1; y++) s += `\x1b[${r.y + y + 1};${r.x + 1}H│\x1b[${r.y + y + 1};${r.x + r.w}H│`;
    s += `\x1b[${r.y + r.h};${r.x + 1}H╰${'─'.repeat(Math.max(0, r.w - 2))}╯\x1b[0m`;
    return s;
  }

  /** a new shell for a window or a pane */
  private tmuxShell(sess: TmuxSession): AnyShell {
    const outer = this.tmuxOuter!;
    const sh = createShell(this.spec, this, outer.fs);
    sh.cwd = this.sh.cwd;
    sh.write = (s) => this.out(s);
    // lesson and sandbox observers watch the shell outside tmux
    sh.onExec = [(r) => outer.onExec.forEach((f) => f(r))];
    if (sh instanceof Shell) {
      if (sess.kind === 'zellij') {
        sh.vars.set('ZELLIJ', '0');
        sh.vars.set('ZELLIJ_SESSION_NAME', sess.id);
        sh.exported.add('ZELLIJ');
        sh.exported.add('ZELLIJ_SESSION_NAME');
      } else if (sess.kind === 'screen') {
        sh.vars.set('STY', sess.sty!);
        sh.vars.set('WINDOW', String(sess.wins.length));
        sh.vars.set('TERM', 'screen.xterm-256color');
        sh.exported.add('STY');
        sh.exported.add('WINDOW');
      } else {
        sh.vars.set('TMUX', `/tmp/tmux-${this.uid()}/default,4242,${sess.id}`);
        sh.vars.set('TERM', 'tmux-256color');
        sh.exported.add('TMUX');
      }
    }
    return sh;
  }

  private tmuxShow(sess: TmuxSession, i: number) {
    const cur = sess.wins[sess.cur];
    if (cur && i !== sess.cur) {
      this.tmuxSnap(cur);
      sess.last = sess.cur;
    }
    sess.cur = i;
    const w = sess.wins[i];
    this.sh = w.sh;
    this.pending = '';
    if (w.layout) {
      // the prompt is drawn again in the active pane
      this.view.write('\x1b[H\x1b[2J');
      this.paneFit(w);
      w.act!.vt.write('\r\x1b[K', () => this.paneDraw());
      return;
    }
    this.view.write('\x1b[H\x1b[2J' + w.lines.map((l) => l + '\r\n').join(''));
  }

  private tmuxNewWindow(sess: TmuxSession) {
    const sh = this.tmuxShell(sess);
    const cur = sess.wins[sess.cur];
    if (cur) this.tmuxSnap(cur);
    sess.wins.push({ sh, name: sess.kind === 'zellij' ? `Tab #${sess.wins.length + 1}` : String(sh.name), lines: [] });
    if (cur) sess.last = sess.cur;
    sess.cur = sess.wins.length - 1;
    this.sh = sh;
    this.view.write('\x1b[H\x1b[2J');
    if (sess.kind === 'zellij') {
      const w = sess.wins[sess.cur];
      const p: MuxPane = { vt: newVt(2, 1), sh };
      w.layout = { pane: p };
      w.act = p;
      this.paneFit(w);
      this.paneDraw();
    }
  }

  /** split the active pane: 'h' puts the new pane on the right (Ctrl+b %), 'v' below (Ctrl+b ") */
  private paneSplit(dir: 'h' | 'v', afterCommand = false) {
    const sess = this.tmuxCur!;
    const w = sess.wins[sess.cur];
    if (!w.layout) {
      // the window's screen becomes the first pane
      const b = this.view.buffer.active;
      const vt = newVt(this.view.cols, this.view.rows - 1);
      // the screen with its colours, then the cursor where it was
      vt.write(paintPane(this.view as unknown as Parameters<typeof paintPane>[0], { x: 0, y: 0, w: this.view.cols, h: b.cursorY + 1 }) + `\x1b[0m\x1b[${b.cursorY + 1};${b.cursorX + 1}H`);
      const p: MuxPane = { vt, sh: w.sh };
      w.layout = { pane: p };
      w.act = p;
    }
    const old = w.act!;
    if (afterCommand) old.vt.write(this.promptText());
    const n: MuxPane = { vt: newVt(2, 1), sh: this.tmuxShell(sess) };
    w.layout = splitIn(w.layout, old, dir, n);
    w.zoom = false;
    w.act = n;
    w.sh = n.sh;
    this.sh = n.sh;
    this.pending = '';
    // the first pane's text is parsed first, then every pane gets its size
    old.vt.write('', () => {
      this.paneFit(w);
      if (this.curWin() === w) this.paneDraw();
    });
    this.paneFit(w);
    this.paneDraw();
  }

  /** make another pane the active one; its prompt is drawn again */
  private paneSelect(to: MuxPane) {
    const w = this.curWin()!;
    if (to === w.act) return false;
    if (w.zoom) {
      w.zoom = false;
      this.paneFit(w);
    }
    w.act = to;
    w.sh = to.sh;
    this.sh = to.sh;
    this.pending = '';
    to.vt.write('\r\x1b[K', () => this.paneDraw());
    return true;
  }

  /** close a pane; with one pane left, the window is a plain window again */
  private paneClose(p: MuxPane) {
    const w = this.curWin()!;
    const sess = this.tmuxCur!;
    const idx = panesOf(w.layout!).indexOf(p);
    const left = removeFrom(w.layout!, p);
    if (!left) {
      // Zellij: the last pane of a tab closes the tab; the last tab ends the session
      w.layout = undefined;
      w.act = undefined;
      sess.wins.splice(sess.cur, 1);
      if (!sess.wins.length) {
        this.tmuxAll = this.tmuxAll.filter((x) => x !== sess);
        this.tmuxLeave('Bye from Zellij!');
        return;
      }
      const next = Math.min(sess.cur, sess.wins.length - 1);
      sess.cur = -1;
      this.tmuxShow(sess, next);
      return;
    }
    w.layout = left;
    const rest = panesOf(w.layout) as MuxPane[];
    const next = rest[Math.max(0, Math.min(idx - 1, rest.length - 1))];
    w.zoom = false;
    w.act = next;
    w.sh = next.sh;
    this.sh = next.sh;
    this.pending = '';
    if (rest.length > 1 || sess.kind === 'zellij') {
      this.paneFit(w);
      this.view.write('\x1b[H\x1b[2J');
      next.vt.write('\r\x1b[K', () => this.paneDraw());
      return;
    }
    // one pane: its text goes back to the visible terminal
    const area: Rect = { x: 0, y: 0, w: this.view.cols, h: this.view.rows - 1 };
    next.vt.resize(area.w, area.h);
    const b = next.vt.buffer.active;
    this.view.write('\x1b[H\x1b[2J' + paintPane(next.vt, area) + `\x1b[0m\x1b[${b.cursorY + 1};1H\x1b[K`);
    w.layout = undefined;
    w.act = undefined;
  }

  private tmuxAttach(sess: TmuxSession) {
    this.tmuxOuter = this.sh;
    this.tmuxCur = sess;
    // the alternate screen keeps the shell's screen for later; the last row is the status bar (tmux)
    this.view.write(`\x1b[?1049h\x1b[H\x1b[2J` + (sess.kind === 'tmux' ? `\x1b[1;${this.view.rows - 1}r` : ''));
    if (!sess.wins.length) this.tmuxNewWindow(sess);
    else this.tmuxShow(sess, sess.cur);
  }

  /** back to the shell outside tmux */
  private tmuxLeave(msg: string) {
    const sess = this.tmuxCur!;
    if (sess.wins[sess.cur]) this.tmuxSnap(sess.wins[sess.cur]);
    this.view.write('\x1b[r\x1b[?1049l');
    this.sh = this.tmuxOuter!;
    this.tmuxOuter = null;
    this.tmuxCur = null;
    this.tmuxConfirm = null;
    this.zjMode = 'normal';
    this.pending = '';
    this.out(msg + '\n');
  }

  private tmuxDetach() {
    const s = this.tmuxCur!;
    this.tmuxLeave(s.kind === 'screen' ? `[detached from ${s.sty}]` : s.kind === 'zellij' ? 'Session detached' : `[detached (from session ${s.id})]`);
  }

  /** exit in a window: the pane or the window closes; the last one ends the session */
  private tmuxCloseWindow(prompt = true) {
    const sess = this.tmuxCur!;
    const w = sess.wins[sess.cur];
    if (w.layout) {
      this.paneClose(w.act!);
      if (prompt) this.prompt();
      return;
    }
    sess.wins.splice(sess.cur, 1);
    if (!sess.wins.length) {
      this.tmuxAll = this.tmuxAll.filter((x) => x !== sess);
      this.tmuxLeave(sess.kind === 'screen' ? '[screen is terminating]' : '[exited]');
      if (prompt) this.prompt();
      return;
    }
    const next = sess.last >= 0 && sess.last < sess.wins.length && sess.last !== sess.cur ? sess.last : Math.min(sess.cur, sess.wins.length - 1);
    sess.cur = -1;
    sess.last = -1;
    this.tmuxShow(sess, next);
    if (prompt) this.prompt();
  }

  /** the prefix key (tmux Ctrl+b, screen Ctrl+a), then a key */
  private tmuxKey(k: string): boolean {
    const sess = this.tmuxCur!;
    const screen = sess.kind === 'screen';
    if (this.tmuxConfirm) {
      const f = this.tmuxConfirm;
      this.tmuxConfirm = null;
      this.tmuxBar();
      if (k === 'y' || k === 'Y') f();
      return true;
    }
    if (sess.kind === 'zellij') return this.zjKey(k);
    if (!this.tmuxPrefix) {
      if (k !== (screen ? '\x01' : '\x02')) return false;
      this.tmuxPrefix = true;
      this.emit(screen ? 'ctrl-a' : 'ctrl-b');
      return true;
    }
    this.tmuxPrefix = false;
    this.emit(`${screen ? 'screen' : 'tmux'} ${k}`);
    const n = sess.wins.length;
    const w = sess.wins[sess.cur];
    if (screen) {
      switch (k) {
        case 'c':
        case '\x03':
          this.tmuxNewWindow(sess);
          break;
        case 'n':
        case ' ':
          if (n === 1) return this.screenMsg('This is the only window'), true;
          this.tmuxShow(sess, (sess.cur + 1) % n);
          break;
        case 'p':
          if (n === 1) return this.screenMsg('This is the only window'), true;
          this.tmuxShow(sess, (sess.cur + n - 1) % n);
          break;
        case 'd':
          this.tmuxDetach();
          break;
        case 'w':
          this.screenMsg(sess.wins.map((x, i) => `${i}${i === sess.cur ? '*' : i === sess.last ? '-' : ''}$ ${x.name}`).join('  '));
          return true;
        case 'k':
          this.screenMsg(`Really kill this window [y/n]`, true);
          this.tmuxConfirm = () => {
            this.out('\r\n');
            this.tmuxCloseWindow();
          };
          return true;
        case 'a':
          // Ctrl+a, a: the program gets Ctrl+a (bash: start of the line)
          this.promptKey('\x01');
          return true;
        case '\x01':
          // Ctrl+a twice: the last window
          if (sess.last < 0 || sess.last >= n) return this.screenMsg('No other window.'), true;
          this.tmuxShow(sess, sess.last);
          break;
        default:
          if (/^[0-9]$/.test(k)) {
            if (+k >= n) return this.screenMsg(`Window ${k} (bash) does not exist`.replace(' (bash)', '')), true;
            if (+k === sess.cur) return this.screenMsg(`This IS window ${k} (${w.name}).`), true;
            this.tmuxShow(sess, +k);
            break;
          }
          return true;
      }
      this.prompt();
      return true;
    }
    const arrows: Record<string, 'up' | 'down' | 'left' | 'right'> = { '\x1b[A': 'up', '\x1b[B': 'down', '\x1b[C': 'right', '\x1b[D': 'left' };
    switch (k) {
      case 'c':
        this.tmuxNewWindow(sess);
        break;
      case 'n':
        this.tmuxShow(sess, (sess.cur + 1) % n);
        break;
      case 'p':
        this.tmuxShow(sess, (sess.cur + n - 1) % n);
        break;
      case 'l':
        if (sess.last < 0 || sess.last >= n) return true;
        this.tmuxShow(sess, sess.last);
        break;
      case 'd':
        this.tmuxDetach();
        break;
      case '%':
      case '"':
        this.paneSplit(k === '%' ? 'h' : 'v');
        break;
      case 'o': {
        if (!w.layout) return true;
        const ps = panesOf(w.layout) as MuxPane[];
        if (this.paneSelect(ps[(ps.indexOf(w.act!) + 1) % ps.length])) this.prompt();
        return true;
      }
      case 'z':
        if (!w.layout) return true;
        w.zoom = !w.zoom;
        this.paneFit(w);
        this.view.write('\x1b[H\x1b[2J');
        this.paneDraw();
        return true;
      case 'x': {
        const ps = w.layout ? panesOf(w.layout) : [];
        const p = w.act;
        this.tmuxBar(`kill-pane ${w.layout ? ps.indexOf(p!) : 0}? (y/n)`);
        this.tmuxConfirm = () => {
          if (w.layout && p) {
            this.paneClose(p);
            this.prompt();
          } else {
            this.out('\r\n');
            this.tmuxCloseWindow();
          }
        };
        return true;
      }
      case '\x02':
        // Ctrl+b twice sends Ctrl+b to the program
        return false;
      default:
        if (arrows[k]) {
          if (!w.layout) return true;
          const to = neighbour(this.paneRects({ ...w, zoom: false }).rects, w.act!, arrows[k]);
          if (to && this.paneSelect(to as MuxPane)) this.prompt();
          return true;
        }
        if (/^[0-9]$/.test(k) && +k < n) {
          if (+k !== sess.cur) this.tmuxShow(sess, +k);
          else return true;
          break;
        }
        // other keys (copy mode [, layouts) are not in this simulator
        return true;
    }
    this.prompt();
    return true;
  }

  /** Zellij keys: Ctrl+p (pane), Ctrl+t (tab), Ctrl+o (session) modes; Ctrl+q quits */
  private zjKey(k: string): boolean {
    const sess = this.tmuxCur!;
    const w = sess.wins[sess.cur];
    const mode = this.zjMode;
    const set = (m: typeof this.zjMode) => {
      this.zjMode = m;
      this.zjBars();
    };
    if (mode === 'normal') {
      const to = ({ '\x10': 'pane', '\x14': 'tab', '\x0f': 'session' } as Record<string, typeof this.zjMode>)[k];
      if (to) {
        this.emit(`zellij ${to}`);
        set(to);
        return true;
      }
      if (k === '\x11') {
        this.emit('zellij quit');
        this.tmuxAll = this.tmuxAll.filter((x) => x !== sess);
        this.tmuxLeave('Bye from Zellij!');
        this.prompt();
        return true;
      }
      return false;
    }
    this.emit(`zellij ${mode} ${k}`);
    if (k === '\x1b' || k === '\r') return set('normal'), true;
    const dirs: Record<string, 'up' | 'down' | 'left' | 'right'> = { h: 'left', j: 'down', k: 'up', l: 'right', '\x1b[D': 'left', '\x1b[B': 'down', '\x1b[A': 'up', '\x1b[C': 'right' };
    if (mode === 'pane') {
      if (k === 'n' || k === 'd' || k === 'r') {
        // n: Zellij picks the side with more room; d: below, r: on the right
        const r = this.paneRects(w).rects.get(w.act!)!;
        this.zjMode = 'normal';
        this.paneSplit(k === 'd' ? 'v' : k === 'r' ? 'h' : r.w / 2 > r.h * 1.0 ? 'h' : 'v');
        this.view.write('\x1b[H\x1b[2J');
        this.paneDraw();
        this.prompt();
        return true;
      }
      if (k === 'x') {
        this.zjMode = 'normal';
        this.paneClose(w.act!);
        this.prompt();
        return true;
      }
      if (k === 'f') {
        this.zjMode = 'normal';
        w.zoom = !w.zoom;
        this.paneFit(w);
        this.view.write('\x1b[H\x1b[2J');
        this.paneDraw();
        return true;
      }
      if (dirs[k]) {
        const to = neighbour(this.paneRects({ ...w, zoom: false }).rects, w.act!, dirs[k]);
        if (to && this.paneSelect(to as MuxPane)) this.prompt();
        return true;
      }
      return true;
    }
    if (mode === 'tab') {
      const n = sess.wins.length;
      if (k === 'n') {
        this.zjMode = 'normal';
        this.tmuxNewWindow(sess);
        this.prompt();
        return true;
      }
      if (k === 'x') {
        this.zjMode = 'normal';
        for (const p of panesOf(w.layout!).slice(1)) w.layout = removeFrom(w.layout!, p)!;
        this.paneClose((w.act = panesOf(w.layout!)[0] as MuxPane));
        this.prompt();
        return true;
      }
      if (dirs[k] || /^[1-9]$/.test(k)) {
        const to = /^[1-9]$/.test(k) ? +k - 1 : dirs[k] === 'left' || dirs[k] === 'up' ? (sess.cur + n - 1) % n : (sess.cur + 1) % n;
        if (to < n && to !== sess.cur) {
          this.tmuxShow(sess, to);
          this.prompt();
        }
        if (/^[1-9]$/.test(k)) set('normal');
        return true;
      }
      return true;
    }
    // session mode
    if (k === 'd') {
      this.tmuxDetach();
      this.prompt();
    }
    return true;
  }

  /** Zellij: the tab bar on the first row and the two rows of key hints at the bottom */
  private zjBars() {
    const sess = this.tmuxCur!;
    const cols = this.view.cols;
    const R = this.view.rows;
    let top = `\x1b[0;30;42m Zellij (${sess.id}) \x1b[0m `;
    for (let i = 0; i < sess.wins.length; i++) top += (i === sess.cur ? '\x1b[0;30;42m' : '\x1b[0;37;100m') + ` ${sess.wins[i].name}${sess.wins[i].zoom ? ' (FULLSCREEN)' : ''} \x1b[0m `;
    const m = this.zjMode;
    const key = (k: string, label: string, on = false) => `${on ? '\x1b[0;30;42m' : '\x1b[0;97;100m'} <${k}> ${label} \x1b[0m`;
    const line1 = ' \x1b[1mCtrl +\x1b[0m ' + [key('g', 'LOCK'), key('p', 'PANE', m === 'pane'), key('t', 'TAB', m === 'tab'), key('n', 'RESIZE'), key('h', 'MOVE'), key('s', 'SEARCH'), key('o', 'SESSION', m === 'session'), key('q', 'QUIT')].join(' ');
    const line2 =
      m === 'pane'
        ? ' <←↓↑→> Move focus / <n> New / <x> Close / <f> Fullscreen / <d> Down / <r> Right / <ESC> Back'
        : m === 'tab'
          ? ' <←→> Move focus / <n> New / <x> Close / <1-9> Go to tab / <ESC> Back'
          : m === 'session'
            ? ' <d> Detach / <ESC> Back'
            : ' Tip: Ctrl + p, then n opens a new pane. Ctrl + t, then n opens a new tab.';
    this.view.write(`\x1b7\x1b[1;1H\x1b[0m\x1b[K${top}\x1b[${R - 1};1H\x1b[0m\x1b[K${line1}\x1b[${R};1H\x1b[0m\x1b[K\x1b[2m${line2.slice(0, cols)}\x1b[0m\x1b8`);
  }

  /** Host: zellij (new session, -s name, attach, ls, kill-session, --version) */
  zellij(args: string[], out: (s: string) => void, err: (s: string) => void): number {
    const all = this.tmuxAll.filter((x) => x.kind === 'zellij');
    const [sub, ...rest] = args;
    if (this.sh instanceof Shell && this.sh.nest.some((n) => n.remote)) return err('zellij: in this simulator, Zellij runs on the local computer (exit the ssh session first)\n'), 1;
    if (sub === '--version' || sub === '-V') return out('zellij 0.43.1\n'), 0;
    if (sub === 'ls' || sub === 'list-sessions') {
      if (!all.length) return out('No active zellij sessions found.\n'), 1;
      for (const x of all) out(`${x.id} [Created ${Math.max(0, Math.round((Date.now() - x.created.getTime()) / 1000))}s ago]${x === this.tmuxCur ? ' (current)' : ''}\n`);
      return 0;
    }
    if (this.tmuxCur) return err(this.tmuxCur.kind === 'zellij' ? 'Error: You are already inside a Zellij session.\n' : `zellij: in this simulator, Zellij does not run inside ${this.tmuxCur.kind}\n`), 1;
    if (sub === 'a' || sub === 'attach') {
      const name = rest[0];
      const sess = name ? all.find((x) => x.id === name) : all[all.length - 1];
      if (!sess) return err(name ? `No session with the name ${name} found!\n` : 'No active zellij sessions found.\n'), 1;
      this.tmuxAfter = () => this.tmuxAttach(sess);
      return 0;
    }
    if (sub === 'k' || sub === 'kill-session') {
      const sess = all.find((x) => x.id === rest[0]);
      if (!sess) return err(`No session named ${rest[0] ?? ''} found.\n`), 1;
      this.tmuxAll = this.tmuxAll.filter((x) => x !== sess);
      return 0;
    }
    if (sub && sub !== '-s' && sub !== '--session') return err(`error: unrecognized subcommand '${sub}'\n`), 2;
    const adj = ['gentle', 'brave', 'quiet', 'sunny', 'clever', 'tidy'];
    const noun = ['piano', 'harbor', 'lantern', 'meadow', 'compass', 'orchid'];
    const id = sub ? rest[0] ?? 'session' : `${adj[this.tmuxIds % 6]}-${noun[(this.tmuxIds * 5 + 1) % 6]}`;
    this.tmuxIds++;
    if (all.some((x) => x.id === id)) return err(`Session with name "${id}" already exists. Use attach command to connect to it or specify a different name.\n`), 1;
    const sess: TmuxSession = { kind: 'zellij', id, created: new Date(), wins: [], cur: 0, last: -1 };
    this.tmuxAll.push(sess);
    this.tmuxAfter = () => this.tmuxAttach(sess);
    return 0;
  }

  /** screen: a message on the last row, in reverse video, until the next key */
  private screenMsg(m: string, ask = false) {
    const cols = this.view.cols;
    this.view.write(`\x1b7\x1b[${this.view.rows};1H\x1b[7m${m.slice(0, cols)}\x1b[27m\x1b[K\x1b8`);
    if (!ask) setTimeout(() => this.tmuxCur?.kind === 'screen' && this.view.write(`\x1b7\x1b[${this.view.rows};1H\x1b[K\x1b8`), 1500);
  }

  /** the green status bar on the last row (tmux only) */
  private tmuxBar(msg = '') {
    const sess = this.tmuxCur;
    if (!sess || sess.kind === 'screen') return;
    if (sess.kind === 'zellij') return this.zjBars();
    const cols = this.view.cols;
    const left = `[${sess.id}] ` + sess.wins.map((w, i) => `${i}:${w.name}${i === sess.cur ? '*' : i === sess.last ? '-' : ''}${w.zoom ? 'Z' : ''}`).join(' ');
    const host = (this.tmuxOuter && 'opt' in this.tmuxOuter ? (this.tmuxOuter as Shell).opt.host : 'localhost').split('.')[0];
    const right = `"${host}" ${strftime('%H:%M %d-%b-%y', new Date())}`;
    const text = msg ? msg.padEnd(cols) : left + ' '.repeat(Math.max(1, cols - left.length - right.length)) + right;
    this.view.write(`\x1b7\x1b[${this.view.rows};1H${msg ? '\x1b[30;43m' : '\x1b[30;42m'}${text.slice(0, cols)}\x1b[0m\x1b8`);
  }

  private exited(code = 0) {
    this.mode = 'exited';
    if (this.profile.chrome === 'wt') {
      const hex = (code >>> 0).toString(16).padStart(8, '0');
      this.out(`\n[process exited with code ${code >>> 0} (0x${hex})]\nYou can now close this terminal with Ctrl+D, or press Enter to restart.\n`);
    }
    if (this.spec.os === 'macos') {
      this.out('\nSaving session...\n...copying shared history...\n...saving history...truncating history files...\n...completed.\n\n[Process completed]\n');
    }
    this.ev.onExit?.();
  }
}

interface MuxPane extends Pane {
  sh: AnyShell;
}
interface TmuxWin {
  sh: AnyShell;
  name: string;
  lines: string[];
  /** the panes of a split window; undefined for a window with one pane */
  layout?: Layout;
  act?: MuxPane;
  zoom?: boolean;
}
interface TmuxSession {
  kind: 'tmux' | 'screen' | 'zellij';
  /** screen: the session name, pid.tty.host */
  sty?: string;
  id: string;
  created: Date;
  wins: TmuxWin[];
  cur: number;
  last: number;
}

function splitKeys(data: string): string[] {
  const keys: string[] = [];
  let s = data.replace(/\r\n/g, '\r').replace(/\n/g, '\r');
  while (s.length) {
    const m = KEY_RE.exec(s)!;
    keys.push(m[0]);
    s = s.slice(m[0].length);
  }
  return keys;
}

export type { OsId };

interface VcState {
  snap: string;
  cx: number;
  cy: number;
  mode: Mode;
  read: TermSession['readState'];
  line: string[];
  cur: number;
  pending: string;
  sh: AnyShell;
}
