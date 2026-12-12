// chvt and tty: the virtual console commands of Ubuntu.
import { describe, it, expect } from 'vitest';
import { createShell } from '../src/shell/setup';
import type { Shell } from '../src/shell/shell';
import { testHost } from './helpers';

const make = (host: object = {}, unix?: string) => {
  const sh = createShell({ os: 'linux', user: 'kaan', unix: unix as never }, { ...testHost(), readLine: async () => 'pw', ...host }) as Shell;
  let out = '';
  sh.write = (s) => (out += s);
  return { sh, get: () => out };
};

describe('chvt', () => {
  it('needs root', async () => {
    const { sh, get } = make({ chvt: () => 0 });
    await sh.run('chvt 3');
    expect(get()).toContain("Couldn't get a file descriptor referring to the console.");
    expect(sh.lastCode).toBe(1);
  });
  it('asks the host as root', async () => {
    const seen: number[] = [];
    const { sh } = make({ chvt: (n: number) => (seen.push(n), 0) });
    await sh.run('sudo chvt 3');
    expect(seen).toEqual([3]);
    expect(sh.lastCode).toBe(0);
  });
  it('shows the usage without a number', async () => {
    const { sh, get } = make({ chvt: () => 0 });
    await sh.run('sudo chvt');
    expect(get()).toContain('Usage: chvt [option...] N');
  });
  it('fails without a console (no host method)', async () => {
    const { sh, get } = make();
    await sh.run('sudo chvt 3');
    expect(get()).toContain("Couldn't get a file descriptor");
  });
});

describe('tty', () => {
  it('is a pseudo-terminal in a window', async () => {
    const { sh, get } = make();
    await sh.run('tty');
    expect(get()).toBe('/dev/pts/0\n');
  });
  it('is the console device on a text console', async () => {
    const { sh, get } = make({ ttyName: () => '/dev/tty3' });
    await sh.run('tty');
    expect(get()).toBe('/dev/tty3\n');
  });
});

describe('text console lesson', () => {
  it('is only on the Ubuntu path', async () => {
    const { modulesFor } = await import('../src/lessons/curriculum');
    const has = (tr: Parameters<typeof modulesFor>[0]) => modulesFor(tr).some((m) => m.lessons.some((l) => l.id === 'm25.l1'));
    expect(has('linux')).toBe(true);
    for (const tr of ['wsl', 'arch', 'fedora', 'macos'] as const) expect(has(tr), tr).toBe(false);
    // the package manager lesson stays on the other Linux paths
    for (const tr of ['wsl', 'arch', 'fedora'] as const) expect(modulesFor(tr).some((m) => m.lessons.some((l) => l.id === 'm25.l2')), tr).toBe(true);
  });
});
