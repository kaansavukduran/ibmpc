import type { Terminal } from '@xterm/xterm';
import { stripAnsi } from '../shell/util';

/** A small `less`-like pager drawn on the alternate screen. */
export class Pager {
  private lines: string[] = [];
  private top = 0;
  private searching: string | null = null;
  private lastSearch = '';
  private message = '';
  private helpMode = false;
  done!: Promise<void>;
  private resolve!: () => void;

  constructor(
    private term: Terminal,
    text: string,
    private title: string | undefined,
    private emit: (k: string) => void,
  ) {
    this.done = new Promise((r) => (this.resolve = r));
    this.lines = wrap(text.replace(/\n$/, ''), term.cols);
    term.write('\x1b[?1049h\x1b[?25l');
    this.render(true);
  }

  private get h() {
    return this.term.rows - 1;
  }

  private render(first = false) {
    const t = this.term;
    const view = (this.helpMode ? HELP : this.lines).slice(this.top, this.top + this.h);
    let out = '\x1b[H\x1b[2J';
    out += view.map((l) => l).join('\r\n');
    for (let i = view.length; i < this.h; i++) out += '\r\n~';
    out += `\x1b[${t.rows};1H\x1b[K`;
    const atEnd = this.top + this.h >= (this.helpMode ? HELP : this.lines).length;
    if (this.searching !== null) out += '/' + this.searching;
    else if (this.message) out += `\x1b[7m${this.message}\x1b[27m`;
    else if (first && this.title?.startsWith('Manual page')) out += `\x1b[7m ${this.title} line ${this.top + 1}${atEnd ? '/' + this.lines.length + ' (END)' : ''} (press h for help or q to quit)\x1b[27m`;
    else if (atEnd) out += '\x1b[7m(END)\x1b[27m';
    else if (first && this.title) out += `\x1b[7m${this.title}\x1b[27m`;
    else if (this.title?.startsWith('Manual page')) out += `\x1b[7m ${this.title} line ${this.top + 1} (press h for help or q to quit)\x1b[27m`;
    else out += ':';
    t.write(out);
    this.message = '';
  }

  private scroll(n: number) {
    const len = (this.helpMode ? HELP : this.lines).length;
    this.top = Math.max(0, Math.min(this.top + n, Math.max(0, len - this.h)));
    this.render();
  }

  key(d: string) {
    if (this.searching !== null) {
      if (d === '\r') {
        this.lastSearch = this.searching;
        this.searching = null;
        this.find(1);
      } else if (d === '\x7f') {
        if (!this.searching.length) this.searching = null;
        else this.searching = this.searching.slice(0, -1);
        this.render();
      } else if (d === '\x1b' || d === '\x03') {
        this.searching = null;
        this.render();
      } else if (d >= ' ') {
        this.searching += d;
        this.render();
      }
      return;
    }
    switch (d) {
      case 'q':
      case 'Q':
      case 'ZZ':
        if (this.helpMode) {
          this.helpMode = false;
          this.top = 0;
          this.render();
          return;
        }
        this.term.write('\x1b[?1049l\x1b[?25h');
        this.emit('pager-quit');
        this.resolve();
        return;
      case ' ':
      case 'f':
      case '\x1b[6~':
      case '\x16':
        this.emit('pager-next');
        return this.scroll(this.h);
      case 'b':
      case '\x1b[5~':
        return this.scroll(-this.h);
      case '\r':
      case 'j':
      case 'e':
      case '\x1b[B':
      case '\x0e':
        return this.scroll(1);
      case 'k':
      case 'y':
      case '\x1b[A':
      case '\x10':
        return this.scroll(-1);
      case 'd':
        return this.scroll(Math.floor(this.h / 2));
      case 'u':
        return this.scroll(-Math.floor(this.h / 2));
      case 'g':
      case '<':
      case '\x1b[H':
        this.top = 0;
        return this.render();
      case 'G':
      case '>':
      case '\x1b[F':
        return this.scroll(1e9);
      case '/':
        this.searching = '';
        this.emit('pager-search');
        return this.render();
      case 'n':
        return this.find(1);
      case 'N':
        return this.find(-1);
      case 'h':
      case 'H':
        this.helpMode = true;
        this.top = 0;
        return this.render();
      case '\x03':
        return;
      default:
        if (d.length === 1) {
          this.message = '';
          this.render();
        }
    }
  }

  private find(dir: 1 | -1) {
    if (!this.lastSearch) return this.render();
    const re = new RegExp(this.lastSearch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    for (let i = this.top + dir; i >= 0 && i < this.lines.length; i += dir) {
      if (re.test(stripAnsi(this.lines[i]))) {
        this.top = Math.min(i, Math.max(0, this.lines.length - this.h));
        // highlight matches on screen
        this.render();
        return;
      }
    }
    this.message = 'Pattern not found  (press RETURN)';
    this.render();
  }
}

function wrap(text: string, cols: number): string[] {
  const out: string[] = [];
  for (const line of text.split('\n')) {
    const visible = stripAnsi(line);
    if (visible.length <= cols || line.includes('\x1b')) {
      out.push(line);
      continue;
    }
    for (let i = 0; i < line.length; i += cols) out.push(line.slice(i, i + cols));
  }
  return out;
}

const HELP = `
                   SUMMARY OF LESS COMMANDS

      Commands marked with * may be preceded by a number, N.
      Notes in parentheses indicate the behavior if N is given.

  h  H                 Display this help.
  q  :q  Q  :Q  ZZ     Exit.
 ---------------------------------------------------------------------------

                           MOVING

  e  ^E  j  ^N  CR  *  Forward  one line   (or N lines).
  y  ^Y  k  ^K  ^P  *  Backward one line   (or N lines).
  f  ^F  ^V  SPACE  *  Forward  one window (or N lines).
  b  ^B  ESC-v      *  Backward one window (or N lines).
  d  ^D             *  Forward  one half-window (and set half-window to N).
  u  ^U             *  Backward one half-window (and set half-window to N).
  g  <  ESC-<       *  Go to first line in file (or line N).
  G  >  ESC->       *  Go to last line in file (or line N).

                          SEARCHING

  /pattern          *  Search forward for (N-th) matching line.
  n                 *  Repeat previous search (for N-th occurrence).
  N                 *  Repeat previous search in reverse direction.

  Press q to leave this help.`.split('\n');
