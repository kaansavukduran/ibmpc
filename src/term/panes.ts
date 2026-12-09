// Panes of a terminal multiplexer (tmux splits, Zellij panes): each pane is a headless terminal,
// and the visible terminal shows all panes side by side with borders between them.
import { Terminal as Headless } from '@xterm/headless';
import type { IBufferCell } from '@xterm/headless';

export interface Pane {
  vt: Headless;
  /** the line editor state of the pane's shell while another pane is active */
  ed?: { line: string[]; cur: number; drawnRows: number; drawnCursorRow: number };
}
export type Layout = { pane: Pane } | { dir: 'h' | 'v'; a: Layout; b: Layout };
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function newVt(cols: number, rows: number): Headless {
  return new Headless({ cols: Math.max(2, cols), rows: Math.max(1, rows), scrollback: 1000, allowProposedApi: true });
}

/** the rectangle of each pane; 'h' puts the panes side by side, 'v' one above the other (one cell of border between) */
export function layoutRects(l: Layout, r: Rect, out = new Map<Pane, Rect>(), borders: { x: number; y: number; w: number; h: number }[] = []) {
  if ('pane' in l) {
    out.set(l.pane, r);
    return { rects: out, borders };
  }
  if (l.dir === 'h') {
    const wa = Math.ceil((r.w - 1) / 2);
    layoutRects(l.a, { x: r.x, y: r.y, w: wa, h: r.h }, out, borders);
    borders.push({ x: r.x + wa, y: r.y, w: 1, h: r.h });
    layoutRects(l.b, { x: r.x + wa + 1, y: r.y, w: r.w - wa - 1, h: r.h }, out, borders);
  } else {
    const ha = Math.ceil((r.h - 1) / 2);
    layoutRects(l.a, { x: r.x, y: r.y, w: r.w, h: ha }, out, borders);
    borders.push({ x: r.x, y: r.y + ha, w: r.w, h: 1 });
    layoutRects(l.b, { x: r.x, y: r.y + ha + 1, w: r.w, h: r.h - ha - 1 }, out, borders);
  }
  return { rects: out, borders };
}

/** the panes in order: left before right, top before bottom (tmux numbers them this way) */
export function panesOf(l: Layout): Pane[] {
  return 'pane' in l ? [l.pane] : [...panesOf(l.a), ...panesOf(l.b)];
}

/** split the pane p: the new pane goes right ('h') or below ('v') */
export function splitIn(l: Layout, p: Pane, dir: 'h' | 'v', n: Pane): Layout {
  if ('pane' in l) return l.pane === p ? { dir, a: l, b: { pane: n } } : l;
  return { dir: l.dir, a: splitIn(l.a, p, dir, n), b: splitIn(l.b, p, dir, n) };
}

/** remove the pane p: its sibling takes the space */
export function removeFrom(l: Layout, p: Pane): Layout | null {
  if ('pane' in l) return l.pane === p ? null : l;
  const a = removeFrom(l.a, p);
  const b = removeFrom(l.b, p);
  if (!a) return b;
  if (!b) return a;
  return { dir: l.dir, a, b };
}

/** the pane next to `from` in a direction (arrow keys), or null */
export function neighbour(rects: Map<Pane, Rect>, from: Pane, dir: 'up' | 'down' | 'left' | 'right'): Pane | null {
  const f = rects.get(from)!;
  const cx = f.x + f.w / 2;
  const cy = f.y + f.h / 2;
  let best: Pane | null = null;
  let bd = Infinity;
  for (const [p, r] of rects) {
    if (p === from) continue;
    const ok =
      dir === 'left' ? r.x + r.w < f.x + 1 && r.y < f.y + f.h && r.y + r.h > f.y : dir === 'right' ? r.x > f.x + f.w - 1 && r.y < f.y + f.h && r.y + r.h > f.y : dir === 'up' ? r.y + r.h < f.y + 1 && r.x < f.x + f.w && r.x + r.w > f.x : r.y > f.y + f.h - 1 && r.x < f.x + f.w && r.x + r.w > f.x;
    if (!ok) continue;
    const d = Math.abs(r.x + r.w / 2 - cx) + Math.abs(r.y + r.h / 2 - cy);
    if (d < bd) {
      bd = d;
      best = p;
    }
  }
  return best;
}

function sgr(c: IBufferCell): string {
  const a: number[] = [0];
  if (c.isBold()) a.push(1);
  if (c.isDim()) a.push(2);
  if (c.isItalic()) a.push(3);
  if (c.isUnderline()) a.push(4);
  if (c.isInverse()) a.push(7);
  const col = (base: number, rgb: boolean, pal: boolean, v: number) => {
    if (rgb) a.push(base + 8, 2, (v >> 16) & 255, (v >> 8) & 255, v & 255);
    else if (pal) {
      if (v < 8) a.push(base + v);
      else if (v < 16) a.push(base + 60 + v - 8);
      else a.push(base + 8, 5, v);
    }
  };
  col(30, c.isFgRGB(), c.isFgPalette(), c.getFgColor());
  col(40, c.isBgRGB(), c.isBgPalette(), c.getBgColor());
  return `\x1b[${a.join(';')}m`;
}

/** the escape sequences that draw a pane's visible rows inside its rectangle */
export function paintPane(vt: Headless, r: Rect): string {
  const b = vt.buffer.active;
  let out = '';
  const cell = b.getNullCell();
  for (let row = 0; row < r.h; row++) {
    out += `\x1b[${r.y + row + 1};${r.x + 1}H\x1b[0m`;
    const line = b.getLine(b.baseY + row);
    let last = '\x1b[0m';
    let n = 0;
    for (let x = 0; x < r.w && line; x++) {
      const c = line.getCell(x, cell);
      if (!c) break;
      if (c.getWidth() === 0) continue;
      const s = sgr(c);
      if (s !== last) {
        out += s;
        last = s;
      }
      out += c.getChars() || ' ';
      n += c.getWidth() || 1;
    }
    out += '\x1b[0m' + ' '.repeat(Math.max(0, r.w - n));
  }
  return out;
}

/** the border lines; the parts next to the active pane are green, as in tmux */
export function paintBorders(borders: Rect[], active: Rect | undefined): string {
  let out = '';
  for (const bd of borders) {
    for (let y = bd.y; y < bd.y + bd.h; y++)
      for (let x = bd.x; x < bd.x + bd.w; x++) {
        const near = active && ((bd.w === 1 && (x === active.x - 1 || x === active.x + active.w) && y >= active.y && y < active.y + active.h) || (bd.h === 1 && (y === active.y - 1 || y === active.y + active.h) && x >= active.x && x < active.x + active.w));
        out += `\x1b[${y + 1};${x + 1}H${near ? '\x1b[32m' : '\x1b[0m'}${bd.w === 1 ? '│' : '─'}`;
      }
  }
  return out + '\x1b[0m';
}
