// FreeBSD 15.1 (sh, pkg, su) and tcsh: formats from the FreeBSD Handbook, sh(1), tcsh(1), pkg(8)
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

describe('FreeBSD sh', () => {
  it('versions, paths and errors', async () => {
    const { run, sh } = make('freebsd');
    expect(sh.opt.flavor).toBe('bsd');
    expect((await run('freebsd-version')).out).toBe('15.1-RELEASE\n');
    expect((await run('uname')).out).toBe('FreeBSD\n');
    expect((await run('uname -r')).out).toBe('15.1-RELEASE\n');
    expect((await run('hostname')).out).toBe('freebsd\n');
    expect((await run('pwd')).out).toBe('/home/kaan\n');
    expect((await run('which ls')).out).toBe('/bin/ls\n');
    expect((await run('lss')).out).toBe('lss: not found\n');
    const c = await run('cd /yok');
    expect(c.out).toBe('cd: /yok: No such file or directory\n');
    expect(c.code).toBe(2);
    expect((await run('sudo ls')).out).toBe('sudo: not found\n');
    expect((await run('id')).out).toBe('uid=1001(kaan) gid=1001(kaan) groups=1001(kaan),0(wheel)\n');
    expect((await run('cat ~/.shrc')).out).toContain('PS1="\\u@\\h:\\w \\\\$ "');
  });

  it('pkg needs root; su gives a root shell; exit returns', async () => {
    const { run, sh, asked } = make('freebsd', ['pw', 'y']);
    const r = await run('pkg install tree');
    expect(r.out).toBe('pkg: Insufficient privileges to install packages\n');
    expect(r.code).toBe(77);
    await run('su');
    expect(sh.root).toBe(true);
    expect((await run('whoami')).out).toBe('root\n');
    const p = await run('pkg install tree');
    expect(p.code).toBe(0);
    expect(p.out).toContain('New packages to be INSTALLED:\n\ttree: 2.2.1 [FreeBSD]\n');
    expect(asked).toEqual(['Password:', 'Proceed with this action? [y/N]: ']);
    expect(sh.leave()).toBe(true);
    expect(sh.root).toBe(false);
    expect((await run('which tree')).out).toBe('/usr/local/bin/tree\n');
    expect((await run('pkg info tree')).out).toContain('Origin         : sysutils/tree');
  });
});

describe('tcsh', () => {
  it('set, setenv, alias and csh errors', async () => {
    const { run } = make('tcsh');
    expect((await run('set x = 5')).code).toBe(0);
    expect((await run('echo $x')).out).toBe('5\n');
    expect((await run('echo $yok')).out).toBe('yok: Undefined variable.\n');
    expect((await run('x=5')).out).toBe('x=5: Command not found.\n');
    expect((await run('export A=1')).out).toBe('export: Command not found.\n');
    await run('setenv RENK mavi');
    expect((await run('printenv RENK')).out).toBe('mavi\n');
    expect((await run('lss')).out).toBe('lss: Command not found.\n');
    expect((await run('cd /yok')).out).toBe('/yok: No such file or directory.\n');
    await run("alias selam 'echo Merhaba'");
    expect((await run('selam')).out).toBe('Merhaba\n');
    expect((await run('alias ll')).out).toBe('ls -lAF\n');
    expect((await run('echo $(date)')).out).toBe('Illegal variable name.\n');
    await run('false');
    expect((await run('echo $status')).out).toBe('1\n');
    expect((await run('echo $shell')).out).toBe('/bin/tcsh\n');
  });

  it('foreach and if', async () => {
    const { run, sh } = make('tcsh');
    expect(() => sh.check('foreach i (a b)')).toThrow();
    expect(() => sh.check('foreach i (a b)\necho $i\nend')).not.toThrow();
    expect((await run('foreach i (a b c)\necho $i\nend')).out).toBe('a\nb\nc\n');
    expect((await run('if (-d Documents) echo var')).out).toBe('var\n');
    await run('set n = 3');
    expect((await run('if ($n == 3) then\necho uc\nelse\necho degil\nendif')).out).toBe('uc\n');
    expect((await run('ls >& liste.txt')).code).toBe(0);
    expect((await run('cat liste.txt')).out).toContain('Documents');
  });
});
