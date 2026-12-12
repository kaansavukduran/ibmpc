import type { Terminal } from '@xterm/xterm';

/** A small nano (Linux) / pico (macOS) style text editor on the alternate screen. */
export class Editor {
  private lines: string[];
  private cy = 0;
  private cx = 0;
  private top = 0;
  private modified = false;
  private cut: string[] = [];
  private lastWasCut = false;
  private status = '';
  private prompt: { kind: 'write' | 'save' | 'search' | 'saveExit'; value: string } | null = null;
  private saved: string | null = null;
  private lastSearch = '';
  done: Promise<string | null>;
  private resolve!: (v: string | null) => void;

  constructor(
    private term: Terminal,
    private name: string,
    content: string,
    private pico: boolean,
    private emit: (k: string) => void,
  ) {
    this.done = new Promise((r) => (this.resolve = r));
    this.lines = content.replace(/\n$/, '').split('\n');
    if (!content) {
      this.lines = [''];
      this.status = pico ? '[ New file ]' : '[ New File ]';
    } else {
      const n = this.lines.length;
      this.status = `[ Read ${n} line${n === 1 ? '' : 's'} ]`;
    }
    term.write('\x1b[?1049h');
    this.render();
  }

  private get textRows() {
    return this.term.rows - 4;
  }

  private text() {
    return this.lines.join('\n') + '\n';
  }

  private render() {
    const t = this.term;
    const C = t.cols;
    const R = t.rows;
    let out = '\x1b[?25l\x1b[H\x1b[2J';
    // title bar
    const left = this.pico ? '  UW PICO 5.09' : '  GNU nano 7.2';
    const mid = this.pico ? `File: ${this.name || ''}` : this.name || 'New Buffer';
    const right = this.modified ? 'Modified  ' : '';
    const midStart = Math.max(left.length + 1, Math.floor((C - mid.length) / 2));
    let title = left.padEnd(midStart) + mid;
    title = title.padEnd(C - right.length) + right;
    out += `\x1b[7m${title.slice(0, C)}\x1b[27m`;
    // text
    if (this.cy < this.top) this.top = this.cy;
    if (this.cy >= this.top + this.textRows) this.top = this.cy - this.textRows + 1;
    for (let i = 0; i < this.textRows; i++) {
      const l = this.lines[this.top + i];
      if (l === undefined) continue;
      out += `\x1b[${i + 2};1H` + (l.length > C ? l.slice(0, C - 1) + '>' : l);
    }
    // status / prompt
    out += `\x1b[${R - 2};1H\x1b[K`;
    if (this.prompt) {
      const label = this.prompt.kind === 'write' || this.prompt.kind === 'saveExit' ? 'File Name to Write: ' : this.prompt.kind === 'search' ? `Search${this.lastSearch ? ` [${this.lastSearch}]` : ''}: ` : this.pico ? 'Save modified buffer (ANSWERING "No" WILL DESTROY CHANGES) ? ' : 'Save modified buffer? ';
      out += `\x1b[7m${(label + this.prompt.value).padEnd(C)}\x1b[27m`;
    } else if (this.status) {
      const s = this.status;
      out += ' '.repeat(Math.max(0, Math.floor((C - s.length) / 2))) + `\x1b[7m${s}\x1b[27m`;
    }
    // shortcut bars
    const bars = this.prompt?.kind === 'save'
      ? [[['Y', 'Yes']], [['N', 'No'], ['^C', 'Cancel']]]
      : this.prompt
        ? [[['^G', 'Help']], [['^C', 'Cancel']]]
        : this.pico
          ? [[['^G', 'Get Help'], ['^O', 'WriteOut'], ['^R', 'Read File'], ['^Y', 'Prev Pg'], ['^K', 'Cut Text'], ['^C', 'Cur Pos']], [['^X', 'Exit'], ['^J', 'Justify'], ['^W', 'Where is'], ['^V', 'Next Pg'], ['^U', 'UnCut Text'], ['^T', 'To Spell']]]
          : [[['^G', 'Help'], ['^O', 'Write Out'], ['^W', 'Where Is'], ['^K', 'Cut'], ['^T', 'Execute'], ['^C', 'Location']], [['^X', 'Exit'], ['^R', 'Read File'], ['^\\', 'Replace'], ['^U', 'Paste'], ['^J', 'Justify'], ['^/', 'Go To Line']]];
    bars.forEach((row, ri) => {
      out += `\x1b[${R - 1 + ri};1H\x1b[K`;
      const w = Math.floor(C / 6);
      for (const [k, label] of row) out += `\x1b[7m${k}\x1b[27m ${label.padEnd(w - k.length - 1).slice(0, w - k.length - 1)}`;
    });
    // cursor
    if (this.prompt) {
      const label = this.prompt.kind === 'write' || this.prompt.kind === 'saveExit' ? 'File Name to Write: ' : this.prompt.kind === 'search' ? 'Search: ' : 'Save modified buffer? ';
      out += `\x1b[${R - 2};${Math.min(C, label.length + this.prompt.value.length + 1)}H`;
    } else out += `\x1b[${this.cy - this.top + 2};${Math.min(C, this.cx + 1)}H`;
    out += '\x1b[?25h';
    t.write(out);
  }

  private setStatus(s: string) {
    this.status = s;
  }

  private write(name: string): boolean {
    if (!name) {
      this.setStatus('[ Cancelled ]');
      return false;
    }
    this.name = name;
    this.saved = this.text();
    this.modified = false;
    const n = this.lines.length;
    this.setStatus(this.pico ? `[ Wrote ${n} line${n === 1 ? '' : 's'} ]` : `[ Wrote ${n} line${n === 1 ? '' : 's'} ]`);
    this.emit('editor-save');
    return true;
  }

  private exit() {
    this.term.write('\x1b[?1049l');
    this.emit('editor-exit');
    this.resolve(this.saved);
  }

  key(d: string) {
    if (this.prompt) return this.promptKey(d);
    const line = this.lines[this.cy];
    this.status = '';
    if (d !== '\x0b') this.lastWasCut = false;
    switch (d) {
      case '\x18': // ^X
        if (this.modified) this.prompt = { kind: 'save', value: '' };
        else return this.exit();
        break;
      case '\x0f': // ^O
        this.prompt = { kind: 'write', value: this.name };
        break;
      case '\x0b': {
        // ^K cut line
        if (!this.lastWasCut) this.cut = [];
        this.cut.push(line);
        this.lastWasCut = true;
        this.lines.splice(this.cy, 1);
        if (!this.lines.length) this.lines = [''];
        if (this.cy >= this.lines.length) this.cy = this.lines.length - 1;
        this.cx = 0;
        this.modified = true;
        this.emit('editor-cut');
        break;
      }
      case '\x15': // ^U paste
        if (this.cut.length) {
          this.lines.splice(this.cy, 0, ...this.cut);
          this.cy += this.cut.length;
          this.cx = 0;
          this.modified = true;
        }
        break;
      case '\x17': // ^W search
        this.prompt = { kind: 'search', value: '' };
        break;
      case '\x03': {
        // ^C cursor position
        const total = this.text().length;
        const before = this.lines.slice(0, this.cy).join('\n').length + (this.cy ? 1 : 0) + this.cx;
        const pct = (a: number, b: number) => Math.round((a / Math.max(1, b)) * 100);
        this.setStatus(`[ line ${this.cy + 1}/${this.lines.length} (${pct(this.cy + 1, this.lines.length)}%), col ${this.cx + 1}/${line.length + 1} (${pct(this.cx + 1, line.length + 1)}%), char ${before}/${total} (${pct(before, total)}%) ]`);
        break;
      }
      case '\x07': // ^G help
        this.setStatus(this.pico ? '[ ^O = save, ^X = exit, ^K = cut line, ^U = paste ]' : '[ ^O = Write Out (save), ^X = Exit, ^K = Cut, ^U = Paste, ^W = Search ]');
        break;
      case '\r':
        this.lines.splice(this.cy + 1, 0, line.slice(this.cx));
        this.lines[this.cy] = line.slice(0, this.cx);
        this.cy++;
        this.cx = 0;
        this.modified = true;
        break;
      case '\x7f':
      case '\b':
        if (this.cx > 0) {
          this.lines[this.cy] = line.slice(0, this.cx - 1) + line.slice(this.cx);
          this.cx--;
          this.modified = true;
        } else if (this.cy > 0) {
          this.cx = this.lines[this.cy - 1].length;
          this.lines[this.cy - 1] += line;
          this.lines.splice(this.cy, 1);
          this.cy--;
          this.modified = true;
        }
        break;
      case '\x1b[3~':
        if (this.cx < line.length) this.lines[this.cy] = line.slice(0, this.cx) + line.slice(this.cx + 1);
        else if (this.cy < this.lines.length - 1) {
          this.lines[this.cy] += this.lines[this.cy + 1];
          this.lines.splice(this.cy + 1, 1);
        }
        this.modified = true;
        break;
      case '\x1b[A':
        if (this.cy > 0) this.cy--;
        this.cx = Math.min(this.cx, this.lines[this.cy].length);
        break;
      case '\x1b[B':
        if (this.cy < this.lines.length - 1) this.cy++;
        this.cx = Math.min(this.cx, this.lines[this.cy].length);
        break;
      case '\x1b[D':
        if (this.cx > 0) this.cx--;
        else if (this.cy > 0) {
          this.cy--;
          this.cx = this.lines[this.cy].length;
        }
        break;
      case '\x1b[C':
        if (this.cx < line.length) this.cx++;
        else if (this.cy < this.lines.length - 1) {
          this.cy++;
          this.cx = 0;
        }
        break;
      case '\x1b[H':
      case '\x01':
        this.cx = 0;
        break;
      case '\x1b[F':
      case '\x05':
        this.cx = line.length;
        break;
      case '\x1b[5~':
        this.cy = Math.max(0, this.cy - this.textRows);
        this.cx = 0;
        break;
      case '\x1b[6~':
        this.cy = Math.min(this.lines.length - 1, this.cy + this.textRows);
        this.cx = 0;
        break;
      default:
        if (d.startsWith('\x1b')) break;
        if (d.length >= 1 && !/[\x00-\x08\x0a-\x1f]/.test(d)) {
          // typed or pasted text
          const parts = d.replace(/\r\n?/g, '\n').split('\n');
          const rest = line.slice(this.cx);
          this.lines[this.cy] = line.slice(0, this.cx) + parts[0];
          for (let i = 1; i < parts.length; i++) this.lines.splice(this.cy + i, 0, parts[i]);
          this.cy += parts.length - 1;
          this.cx = this.lines[this.cy].length;
          this.lines[this.cy] += rest;
          this.modified = true;
        }
    }
    this.render();
  }

  private promptKey(d: string) {
    const p = this.prompt!;
    if (p.kind === 'save') {
      if (/^[yY]$/.test(d)) this.prompt = { kind: 'saveExit', value: this.name };
      else if (/^[nN]$/.test(d)) {
        this.prompt = null;
        return this.exit();
      } else if (d === '\x03') {
        this.prompt = null;
        this.setStatus('[ Cancelled ]');
      }
      return this.render();
    }
    if (d === '\x03' || d === '\x1b') {
      this.prompt = null;
      this.setStatus('[ Cancelled ]');
    } else if (d === '\r') {
      this.prompt = null;
      if (p.kind === 'search') {
        const q = p.value || this.lastSearch;
        this.lastSearch = q;
        let found = false;
        for (let k = 1; k <= this.lines.length && q; k++) {
          const i = (this.cy + k) % this.lines.length;
          const c = this.lines[i].indexOf(q);
          if (c >= 0) {
            this.cy = i;
            this.cx = c;
            found = true;
            break;
          }
        }
        if (!found) this.setStatus(`[ "${q}" not found ]`);
      } else if (this.write(p.value) && p.kind === 'saveExit') return this.exit();
    } else if (d === '\x7f') p.value = p.value.slice(0, -1);
    else if (!d.startsWith('\x1b') && d >= ' ') p.value += d;
    this.render();
  }
}
