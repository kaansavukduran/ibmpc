// OpenBSD 8.0 (ksh, doas, pkg_add) and Alpine 3.25 in a container (BusyBox ash, apk)
import { describe, it, expect } from 'vitest';
import { createFs, addSampleFiles, createShell, type Unix } from '../src/shell/setup';
import { Shell } from '../src/shell/shell';
import { testHost } from './helpers';

function make(unix: Unix, answers: (string | null)[] = []) {
  const spec = { os: 'linux' as const, user: 'kaan', unix };
  const fs = createFs(spec);
  addSampleFiles(fs, spec);
  const asked: string[] = [];
  const sh = createShell(spec, { ...testHost(), readLine: async (p: string) => (asked.push(p), answers.length ? answers.shift()! : null) }, fs) as Shell;
  const run = async (c: string) => {
    let out = '';
    sh.write = (s) => (out += s);
    const code = await sh.run(c);
    return { out: out.replace(/\x1b\[[0-9;]*[mK]/g, ''), code };
  };
  return { sh, run, asked };
}

describe('OpenBSD ksh', () => {
  it('names, errors and paths', async () => {
    const { run } = make('openbsd');
    expect((await run('uname -a')).out).toBe('OpenBSD openbsd.my.domain 8.0 GENERIC.MP#41 amd64\n');
    expect((await run('hostname')).out).toBe('openbsd.my.domain\n');
    expect((await run('lss')).out).toBe('ksh: lss: not found\n');
    expect((await run('cd /yok')).out).toBe('ksh: cd: /yok - No such file or directory\n');
    expect((await run('echo $SHELL')).out).toBe('/bin/ksh\n');
    expect((await run('sudo ls')).out).toBe('ksh: sudo: not found\n');
    expect((await run('uname -sr')).out).toBe('OpenBSD 8.0\n');
    expect((await run('groups')).out).toBe('kaan wheel\n');
  });

  it('pkg_add needs root; doas asks once', async () => {
    const { run, asked } = make('openbsd', ['pw']);
    expect((await run('pkg_add tree')).out).toBe('pkg_add: pkg_add must be run as root\n');
    const r = await run('doas pkg_add tree');
    expect(r.code).toBe(0);
    expect(r.out).toContain('tree-2.2.1: ok\n');
    expect(asked).toEqual(['doas (kaan@openbsd.my.domain) password: ']);
    expect((await run('which tree')).out).toBe('/usr/local/bin/tree\n');
    expect((await run('doas pkg_info tree')).code).toBe(0);
    expect(asked.length).toBe(1);
  });
});

describe('Alpine (container)', () => {
  it('runs as root in /, BusyBox links, host kernel', async () => {
    const { run, sh } = make('alpine');
    expect(sh.root).toBe(true);
    expect((await run('pwd')).out).toBe('/\n');
    expect((await run('whoami')).out).toBe('root\n');
    expect((await run('cat /etc/alpine-release')).out).toBe('3.25.0\n');
    expect((await run('readlink /bin/sh')).out).toBe('/bin/busybox\n');
    expect((await run('readlink -f /usr/bin/id')).out).toBe('/bin/busybox\n');
    expect((await run('ls -l /bin/ls')).out).toMatch(/\/bin\/ls -> \/bin\/busybox\n$/);
    expect((await run('lss')).out).toBe('sh: lss: not found\n');
    expect((await run('cd /yok')).out).toBe("sh: cd: can't cd to /yok: No such file or directory\n");
    expect((await run('uname -r')).out).toBe('6.8.0-88-generic\n');
    expect((await run('bash')).out).toBe('sh: bash: not found\n');
    expect((await run('echo $HOME')).out).toBe('/root\n');
  });

  it('apk add fetches the index once', async () => {
    const { run } = make('alpine');
    const r = await run('apk add tree');
    expect(r.out).toBe('fetch https://dl-cdn.alpinelinux.org/alpine/v3.25/main/x86_64/APKINDEX.tar.gz\nfetch https://dl-cdn.alpinelinux.org/alpine/v3.25/community/x86_64/APKINDEX.tar.gz\n(1/1) Installing tree (2.2.1-r0)\nExecuting busybox-1.37.0-r30.trigger\nOK: 9 MiB in 17 packages\n');
    expect((await run('tree -L 1 /etc')).code).toBe(0);
    const x = await run('apk add yok');
    expect(x.out).toBe('ERROR: unable to select packages:\n  yok (no such package):\n    required by: world[yok]\n');
  });
});
