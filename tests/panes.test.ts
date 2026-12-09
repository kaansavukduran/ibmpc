import { describe, it, expect } from 'vitest';
import { newVt, layoutRects, panesOf, splitIn, removeFrom, neighbour, paintPane, type Pane, type Layout } from '../src/term/panes';

const pane = (): Pane => ({ vt: newVt(10, 5) });

describe('pane layout', () => {
  it('splits right and below with one cell of border', () => {
    const a = pane();
    const b = pane();
    const c = pane();
    let l: Layout = { pane: a };
    l = splitIn(l, a, 'h', b);
    l = splitIn(l, b, 'v', c);
    const { rects, borders } = layoutRects(l, { x: 0, y: 0, w: 81, h: 23 });
    expect(rects.get(a)).toEqual({ x: 0, y: 0, w: 40, h: 23 });
    expect(rects.get(b)).toEqual({ x: 41, y: 0, w: 40, h: 11 });
    expect(rects.get(c)).toEqual({ x: 41, y: 12, w: 40, h: 11 });
    expect(borders).toHaveLength(2);
    expect(panesOf(l)).toEqual([a, b, c]);
    expect(neighbour(rects, c, 'up')).toBe(b);
    expect(neighbour(rects, c, 'left')).toBe(a);
    expect(neighbour(rects, a, 'left')).toBeNull();
    const r = removeFrom(l, b)!;
    expect(panesOf(r)).toEqual([a, c]);
    expect(removeFrom({ pane: a }, a)).toBeNull();
  });

  it('paints a pane with its colours', async () => {
    const vt = newVt(12, 2);
    await new Promise<void>((res) => vt.write('\x1b[1;32mok\x1b[0m x', res));
    const s = paintPane(vt, { x: 3, y: 4, w: 12, h: 2 });
    expect(s).toContain('\x1b[5;4H');
    expect(s).toContain('\x1b[0;1;32mok');
  });
});
