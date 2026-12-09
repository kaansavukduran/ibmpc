import type { Terminal } from '@xterm/xterm';

/**
 * A small Vim 9.1 on the alternate screen: normal, insert and command-line modes.
 * Normal: h j k l, arrows, 0 $ ^ w b gg G, x dd yy p P u, i a I A o O, / n, ZZ.
 * Command line: :w :q :wq :x :q! :w! and :NUMBER.
 */
export class Vim {
  private lines: string[];
  private cy = 0;
  private cx = 0;
  private top = 0;
  private mode: 'normal' | 'insert' | 'cmd' | 'search' = 'normal';
  private cmdline = '';
  private msg = '';
  private msgErr = false;
  private pending = '';
  private reg: string[] | null = null;
  private undoStack: { lines: string[]; cy: number; cx: number }[] = [];
  private modified = false;
  private written: string | null = null;
  private lastSearch = '';
  done: Promise<string | null>;
  private resolve!: (v: string | null) => void;

  constructor(
    private term: Terminal,
    private name: string,
    content: string,
    private emit: (k: string) => void,
  ) {
    this.done = new Promise((r) => (this.resolve = r));
    this.lines = content ? content.replace(/\n$/, '').split('\n') : [''];
    this.msg = !name ? '' : content ? `"${name}" ${this.lines.length}L, ${content.length}B` : `"${name}" [New]`;
    term.write('\x1b[?1049h');
    this.render();
  }

  private get rows() {
    return this.term.rows - 1;
  }

  private text() {
    return this.lines.join('\n') + '\n';
  }

  private save() {
    this.undoStack.push({ lines: [...this.lines], cy: this.cy, cx: this.cx });
    if (this.undoStack.length > 100) this.undoStack.shift();
    this.modified = true;
  }

  private clamp() {
    this.cy = Math.max(0, Math.min(this.cy, this.lines.length - 1));
    const len = this.lines[this.cy].length;
    this.cx = Math.max(0, Math.min(this.cx, this.mode === 'insert' ? len : Math.max(0, len - 1)));
  }

  private render() {
    const t = this.term;
    const C = t.cols;
    if (this.cy < this.top) this.top = this.cy;
    if (this.cy >= this.top + this.rows) this.top = this.cy - this.rows + 1;
    let out = '\x1b[?25l\x1b[H\x1b[2J';
    for (let i = 0; i < this.rows; i++) {
      const l = this.lines[this.top + i];
      out += `\x1b[${i + 1};1H` + (l === undefined ? '\x1b[94m~\x1b[0m' : l.slice(0, C));
    }
    // the last row: mode, message or command line; the cursor position on the right
    out += `\x1b[${t.rows};1H\x1b[K`;
    if (this.mode === 'cmd') out += ':' + this.cmdline;
    else if (this.mode === 'search') out += '/' + this.cmdline;
    else {
      const left = this.mode === 'insert' ? '\x1b[1m-- INSERT --\x1b[0m' : this.msgErr ? `\x1b[97;41m${this.msg}\x1b[0m` : this.msg;
      const shown = this.mode === 'insert' ? 12 : this.msg.length;
      const pos = `${this.cy + 1},${this.lines[this.cy].length ? this.cx + 1 : '0-1'}`;
      const all = this.lines.length <= this.rows ? 'All' : this.top === 0 ? 'Top' : this.top + this.rows >= this.lines.length ? 'Bot' : `${Math.round((this.top / (this.lines.length - this.rows)) * 100)}%`;
      const right = pos.padEnd(14) + all;
      out += left + ' '.repeat(Math.max(1, C - 18 - shown)) + right;
    }
    if (this.mode === 'cmd' || this.mode === 'search') out += `\x1b[${t.rows};${this.cmdline.length + 2}H`;
    else out += `\x1b[${this.cy - this.top + 1};${this.cx + 1}H`;
    out += this.mode === 'insert' ? '\x1b[6 q' : '\x1b[2 q';
    t.write(out + '\x1b[?25h');
  }

  private closed = false;

  private close(v: string | null) {
    this.closed = true;
    this.term.write('\x1b[0 q\x1b[?1049l');
    this.resolve(v);
  }

  private error(m: string) {
    this.msg = m;
    this.msgErr = true;
  }

  key(k: string) {
    // a pasted or fast-typed chunk: one key at a time
    if (k.length > 1 && !k.startsWith('\x1b')) {
      for (const c of k) if (!this.closed) this.key(c);
      return;
    }
    if (this.mode === 'insert') this.insertKey(k);
    else if (this.mode === 'cmd' || this.mode === 'search') this.cmdKey(k);
    else this.normalKey(k);
    if (!this.closed) this.render();
  }

  private insertKey(k: string) {
    const l = this.lines[this.cy];
    if (k === '\x1b' || k === '\x03') {
      this.emit('vim-esc');
      this.mode = 'normal';
      this.cx = Math.max(0, this.cx - 1);
      this.msg = '';
      return;
    }
    if (k === '\r') {
      this.lines.splice(this.cy, 1, l.slice(0, this.cx), l.slice(this.cx));
      this.cy++;
      this.cx = 0;
    } else if (k === '\x7f' || k === '\b') {
      if (this.cx > 0) {
        this.lines[this.cy] = l.slice(0, this.cx - 1) + l.slice(this.cx);
        this.cx--;
      } else if (this.cy > 0) {
        const prev = this.lines[this.cy - 1];
        this.lines.splice(this.cy - 1, 2, prev + l);
        this.cy--;
        this.cx = prev.length;
      }
    } else if (k === '\x1b[A' || k === '\x1b[B' || k === '\x1b[C' || k === '\x1b[D') this.move(k);
    else if (k.length >= 1 && !k.startsWith('\x1b') && k >= ' ') {
      this.lines[this.cy] = l.slice(0, this.cx) + k + l.slice(this.cx);
      this.cx += k.length;
    }
    this.modified = true;
  }

  private move(k: string) {
    if (k === 'h' || k === '\x1b[D') this.cx--;
    else if (k === 'l' || k === '\x1b[C') this.cx++;
    else if (k === 'k' || k === '\x1b[A') this.cy--;
    else if (k === 'j' || k === '\x1b[B') this.cy++;
    this.clamp();
  }

  private startInsert() {
    this.save();
    this.mode = 'insert';
    this.msg = '';
    this.msgErr = false;
    this.emit('vim-insert');
  }

  private normalKey(k: string) {
    const p = this.pending + k;
    this.pending = '';
    this.msgErr = false;
    const l = this.lines[this.cy];
    switch (p) {
      case 'h':
      case 'j':
      case 'k':
      case 'l':
      case '\x1b[A':
      case '\x1b[B':
      case '\x1b[C':
      case '\x1b[D':
        return this.move(p);
      case '0':
        this.cx = 0;
        return;
      case '^':
        this.cx = l.length - l.trimStart().length;
        return;
      case '$':
        this.cx = Math.max(0, l.length - 1);
        return;
      case 'w': {
        const m = /^\S*\s+/.exec(l.slice(this.cx));
        if (m && this.cx + m[0].length < l.length) this.cx += m[0].length;
        else if (this.cy < this.lines.length - 1) {
          this.cy++;
          this.cx = 0;
        }
        return;
      }
      case 'b': {
        const before = l.slice(0, this.cx);
        const m = /\S+\s*$/.exec(before);
        this.cx = m ? m.index : 0;
        return;
      }
      case 'gg':
        this.cy = 0;
        this.cx = 0;
        return;
      case 'G':
        this.cy = this.lines.length - 1;
        this.cx = 0;
        return;
      case 'i':
        return this.startInsert();
      case 'a':
        this.startInsert();
        this.cx = Math.min(l.length, this.cx + 1);
        return;
      case 'I':
        this.startInsert();
        this.cx = l.length - l.trimStart().length;
        return;
      case 'A':
        this.startInsert();
        this.cx = l.length;
        return;
      case 'o':
      case 'O':
        this.startInsert();
        this.lines.splice(this.cy + (p === 'o' ? 1 : 0), 0, '');
        if (p === 'o') this.cy++;
        this.cx = 0;
        return;
      case 'x':
        if (!l.length) return;
        this.save();
        this.lines[this.cy] = l.slice(0, this.cx) + l.slice(this.cx + 1);
        this.clamp();
        return;
      case 'dd':
        this.save();
        this.reg = [l];
        this.emit('vim-dd');
        if (this.lines.length === 1) this.lines = [''];
        else this.lines.splice(this.cy, 1);
        this.cx = 0;
        this.clamp();
        return;
      case 'yy':
        this.reg = [l];
        return;
      case 'p':
      case 'P':
        if (!this.reg) return;
        this.save();
        this.lines.splice(this.cy + (p === 'p' ? 1 : 0), 0, ...this.reg);
        if (p === 'p') this.cy++;
        this.cx = 0;
        return;
      case 'u': {
        const u = this.undoStack.pop();
        if (!u) {
          this.msg = 'Already at oldest change';
          return;
        }
        this.lines = u.lines;
        this.modified = true;
        this.cy = u.cy;
        this.cx = u.cx;
        this.clamp();
        this.msg = '1 change; before #1  0 seconds ago';
        this.emit('vim-undo');
        return;
      }
      case 'n':
        return this.find(this.lastSearch);
      case ':':
        this.mode = 'cmd';
        this.cmdline = '';
        return;
      case '/':
        this.mode = 'search';
        this.cmdline = '';
        return;
      case 'ZZ':
        return this.ex('x');
      case 'g':
      case 'd':
      case 'y':
      case 'Z':
        this.pending = p;
        return;
      case '\x1b':
        return;
      case '\x03':
        this.msg = 'Type  :qa!  and press <Enter> to abandon all changes and exit Vim';
        return;
      default:
        return;
    }
  }

  private find(s: string) {
    if (!s) return;
    const n = this.lines.length;
    for (let i = 0; i <= n; i++) {
      const y = (this.cy + i) % n;
      const from = i === 0 ? this.cx + 1 : 0;
      const at = this.lines[y].indexOf(s, from);
      if (at >= 0) {
        if (i > 0 && y < this.cy) this.msg = 'search hit BOTTOM, continuing at TOP';
        this.cy = y;
        this.cx = at;
        return;
      }
    }
    this.error(`E486: Pattern not found: ${s}`);
  }

  private cmdKey(k: string) {
    if (k === '\x1b' || k === '\x03') {
      this.mode = 'normal';
      return;
    }
    if (k === '\x7f' || k === '\b') {
      if (!this.cmdline) this.mode = 'normal';
      else this.cmdline = this.cmdline.slice(0, -1);
      return;
    }
    if (k === '\r') {
      const c = this.cmdline;
      const search = this.mode === 'search';
      this.mode = 'normal';
      this.msg = '';
      if (search) {
        this.lastSearch = c || this.lastSearch;
        this.find(this.lastSearch);
      } else this.ex(c.trim());
      return;
    }
    if (!k.startsWith('\x1b') && k >= ' ') this.cmdline += k;
  }

  private write(): boolean {
    if (!this.name) {
      this.error('E32: No file name');
      return false;
    }
    this.written = this.text();
    this.modified = false;
    this.msg = `"${this.name}" ${this.lines.length}L, ${this.written.length}B written`;
    this.emit('vim-write');
    return true;
  }

  private ex(c: string) {
    this.emit(`vim :${c}`);
    if (/^\d+$/.test(c)) {
      this.cy = Number(c) - 1;
      this.cx = 0;
      this.clamp();
      return;
    }
    switch (c) {
      case 'w':
      case 'w!':
        this.write();
        return;
      case 'q':
      case 'qa':
        if (this.modified) return this.error('E37: No write since last change (add ! to override)');
        return this.close(this.written);
      case 'q!':
      case 'qa!':
        return this.close(this.written);
      case 'wq':
      case 'wq!':
      case 'x':
        if (c === 'x' && !this.modified) return this.close(this.written);
        if (this.write()) this.close(this.written);
        return;
      case '':
        return;
      default:
        this.error(`E492: Not an editor command: ${c}`);
    }
  }
}
