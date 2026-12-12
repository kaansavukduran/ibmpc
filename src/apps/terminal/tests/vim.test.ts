import { describe, it, expect } from 'vitest';
import type { Terminal } from '@xterm/xterm';
import { Vim } from '../src/term/vim';

function make(content = '', name = 'a.txt') {
  let screen = '';
  const term = { rows: 24, cols: 80, write: (s: string) => (screen += s) } as unknown as Terminal;
  const keys: string[] = [];
  const v = new Vim(term, name, content, (k) => keys.push(k));
  const type = (...ks: string[]) => ks.forEach((k) => (k.length > 1 && !k.startsWith('\x1b') ? [...k].forEach((c) => v.key(c)) : v.key(k)));
  return { v, type, keys, last: () => screen.slice(screen.lastIndexOf('\x1b[H')) };
}

describe('vim', () => {
  it('shows the file info and the tildes', () => {
    const { last } = make('bir\niki\n');
    expect(last()).toContain('"a.txt" 2L, 8B');
    expect(last()).toContain('~');
    expect(make('').last()).toContain('"a.txt" [New]');
  });

  it('inserts text and writes with :wq', async () => {
    const { v, type, keys } = make('');
    type('i', 'Merhaba', '\x1b', ':wq', '\r');
    expect(await v.done).toBe('Merhaba\n');
    expect(keys).toContain('vim-insert');
    expect(keys).toContain('vim :wq');
  });

  it('refuses :q with changes and :q! discards', async () => {
    const { v, type, last } = make('x\n');
    type('A', 'y', '\x1b', ':q', '\r');
    expect(last()).toContain('E37: No write since last change (add ! to override)');
    type(':q!', '\r');
    expect(await v.done).toBeNull();
  });

  it('dd, p and u', async () => {
    const { v, type } = make('1\n2\n3\n');
    type('dd', 'p');
    type(':w', '\r');
    type('u', 'u');
    type(':x', '\r');
    // :w saved "2 1 3"; the two undos give back "1 2 3", and :x writes it
    expect(await v.done).toBe('1\n2\n3\n');
  });

  it('o, G, x and search', async () => {
    const { v, type, last } = make('elma\narmut\nkiraz\n');
    type('/kir', '\r', 'x', 'G', 'o', 'erik', '\x1b');
    type('/yok', '\r');
    expect(last()).toContain('E486: Pattern not found: yok');
    type('ZZ');
    expect(await v.done).toBe('elma\narmut\niraz\nerik\n');
  });

  it('unknown command', () => {
    const { type, last } = make('a\n');
    type(':foo', '\r');
    expect(last()).toContain('E492: Not an editor command: foo');
  });
});

describe('vim keys', () => {
  it('a typed chunk acts key by key; Ctrl+C shows the hint', async () => {
    const { v, type, last } = make('1\n2\n');
    v.key('jdd');
    v.key('\x03');
    expect(last()).toContain('Type  :qa!  and press <Enter> to abandon all changes and exit Vim');
    type(':wq', '\r');
    expect(await v.done).toBe('1\n');
  });
});
