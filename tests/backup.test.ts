import { describe, it, expect } from 'vitest';
import { exportBackup, importBackup } from '../src/ui/store';

class Mem {
  m = new Map<string, string>();
  get length() { return this.m.size; }
  key(i: number) { return [...this.m.keys()][i] ?? null; }
  getItem(k: string) { return this.m.get(k) ?? null; }
  setItem(k: string, v: string) { this.m.set(k, v); }
  removeItem(k: string) { this.m.delete(k); }
}

const settings = JSON.stringify({ lang: 'tr', os: 'linux', level: 0, user: 'kaan', profile: 'gnome', mode: 'lessons', done: { 'linux:m1.l1': true }, current: {}, review: { 'linux:m1.l1:5': { b: 2, d: 1 } } });

describe('progress file', () => {
  it('saves only this app\'s keys and loads them in another browser', () => {
    const a = new Mem();
    a.setItem('terminal-kadikoy.v1', settings);
    a.setItem('terminal-kadikoy.fs.linux.kaan', '{"x":1}');
    a.setItem('other-site', 'secret');
    const b = exportBackup(a as any, new Date('2026-12-10T00:00:00Z'));
    expect(Object.keys(b.data).sort()).toEqual(['terminal-kadikoy.fs.linux.kaan', 'terminal-kadikoy.v1']);
    expect(b.exported).toBe('2026-12-10T00:00:00.000Z');
    const c = new Mem();
    c.setItem('terminal-kadikoy.fs.macos.ali', 'old');
    c.setItem('other-site', 'keep');
    expect(importBackup(JSON.stringify(b), c as any)).toBe(true);
    expect(c.getItem('terminal-kadikoy.v1')).toBe(settings);
    expect(c.getItem('terminal-kadikoy.fs.linux.kaan')).toBe('{"x":1}');
    expect(c.getItem('terminal-kadikoy.fs.macos.ali')).toBeNull();
    expect(c.getItem('other-site')).toBe('keep');
  });

  it('a file that is not valid changes nothing', () => {
    const c = new Mem();
    c.setItem('terminal-kadikoy.v1', settings);
    for (const bad of ['not json', '{}', JSON.stringify({ app: 'x', version: 1, data: {} }), JSON.stringify({ app: 'terminal-kadikoy', version: 1, data: { evil: 'x', 'terminal-kadikoy.v1': settings } }), JSON.stringify({ app: 'terminal-kadikoy', version: 1, data: { 'terminal-kadikoy.v1': '{"os":"linux"}' } })])
      expect(importBackup(bad, c as any), bad).toBe(false);
    expect(c.getItem('terminal-kadikoy.v1')).toBe(settings);
  });
});
