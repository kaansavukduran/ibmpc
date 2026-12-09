// tar, gzip, zip: create, list, extract
import { describe, it, expect } from 'vitest';
import { createFs, addSampleFiles, createShell } from '../src/shell/setup';
import { Shell } from '../src/shell/shell';
import { testHost } from './helpers';

function make(os: 'linux' | 'macos' = 'linux') {
  const spec = { os, user: 'kaan' };
  const fs = createFs(spec);
  addSampleFiles(fs, spec);
  const sh = createShell(spec, testHost(), fs) as Shell;
  let out = '';
  sh.write = (s) => (out += s);
  const run = async (c: string) => {
    out = '';
    const code = await sh.run(c);
    return { out: out.replace(/\x1b\[[0-9;]*m/g, ''), code };
  };
  return { sh, run };
}

describe('archives', () => {
  it('tar czf, tzf, xzf -C', async () => {
    const { run } = make();
    await run('mkdir -p proje/src && echo a > proje/a.txt && echo b > proje/src/b.txt');
    const c = await run('tar -czvf yedek.tar.gz proje');
    expect(c.out).toBe('proje/\nproje/a.txt\nproje/src/\nproje/src/b.txt\n');
    expect((await run('tar -tzf yedek.tar.gz')).out).toBe('proje/\nproje/a.txt\nproje/src/\nproje/src/b.txt\n');
    await run('mkdir geri');
    expect((await run('tar xzf yedek.tar.gz -C geri')).code).toBe(0);
    expect((await run('cat geri/proje/src/b.txt')).out).toBe('b\n');
    expect((await run('tar -cf x.tar yok')).out).toBe('tar: yok: Cannot stat: No such file or directory\ntar: Exiting with failure status due to previous errors\n');
    expect((await run('tar -xf')).code).toBe(2);
  });

  it('gzip replaces the file; gunzip brings it back; zcat prints', async () => {
    const { run } = make();
    await run('echo merhaba > not.txt');
    await run('gzip not.txt');
    expect((await run('ls not.txt*')).out).toBe('not.txt.gz\n');
    expect((await run('zcat not.txt.gz')).out).toBe('merhaba\n');
    await run('gunzip not.txt.gz');
    expect((await run('cat not.txt')).out).toBe('merhaba\n');
    expect((await run('gzip yok.txt')).out).toBe('gzip: yok.txt: No such file or directory\n');
  });

  it('zip -r and unzip', async () => {
    const { run } = make();
    await run('mkdir notlar && echo x > notlar/a.txt');
    expect((await run('zip -r arsiv.zip notlar')).out).toBe('  adding: notlar/ (stored 0%)\n  adding: notlar/a.txt (stored 0%)\n');
    await run('rm -r notlar');
    expect((await run('unzip arsiv.zip')).out).toBe('Archive:  arsiv.zip\n   creating: notlar/\n  inflating: notlar/a.txt\n');
    expect((await run('cat notlar/a.txt')).out).toBe('x\n');
  });
});
