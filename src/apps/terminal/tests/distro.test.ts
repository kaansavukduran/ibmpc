// Arch Linux (pacman 7) and Fedora 45 (dnf5): formats from the Arch Wiki, pacman(8) and dnf5 docs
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

describe('Arch Linux', () => {
  it('has pacman, no apt, and the Arch prompt files', async () => {
    const { run, sh } = make('arch');
    expect(sh.opt.host).toBe('archlinux');
    expect((await run('command -v pacman')).out).toBe('/usr/bin/pacman\n');
    const apt = await run('apt install tree');
    expect(apt.code).toBe(127);
    expect(apt.out).toBe('bash: apt: command not found\n');
    expect((await run('grep ^ID= /etc/os-release')).out).toBe('ID=arch\n');
    expect((await run('cat ~/.bashrc')).out).toContain("PS1='[\\u@\\h \\W]\\$ '");
    expect((await run('ls /usr/sbin')).out).toBe('');
    expect((await run('echo $PATH')).out).toBe('/usr/local/sbin:/usr/local/bin:/usr/bin\n');
  });

  it('pacman needs root, then installs with Y as the default answer', async () => {
    const { run, asked } = make('arch', ['pw', '']);
    const r = await run('pacman -S tree');
    expect(r.code).toBe(1);
    expect(r.out).toBe('error: you cannot perform this operation unless you are root.\n');
    const s = await run('sudo pacman -S tree');
    expect(s.code).toBe(0);
    expect(s.out).toContain('We trust you have received the usual lecture');
    expect(s.out).toContain('Packages (1) tree-2.2.1-1');
    expect(s.out).toMatch(/\(1\/1\) installing tree +\[#+\] 100%/);
    expect(asked).toEqual(['[sudo] password for kaan: ', ':: Proceed with installation? [Y/n] ']);
    expect((await run('pacman -Q tree')).out).toBe('tree 2.2.1-1\n');
    expect((await run('tree -L 1')).code).toBe(0);
  });

  it('pacman -Ss, -Syu, unknown target and the second sudo without lecture', async () => {
    const { run } = make('arch', ['pw']);
    expect((await run('pacman -Ss tree')).out).toBe('extra/tree 2.2.1-1\n    A directory listing program displaying a depth indented list of files\n');
    const u = await run('sudo pacman -Syu');
    expect(u.out).toContain(':: Synchronizing package databases...\n core is up to date\n extra is up to date\n:: Starting full system upgrade...\n there is nothing to do\n');
    const x = await run('sudo pacman -S yok');
    expect(x.out).toBe('error: target not found: yok\n');
    expect(x.out).not.toContain('lecture');
    expect((await run('pacman -Q yok')).out).toBe("error: package 'yok' was not found\n");
    expect((await run('pacman')).out).toBe('error: no operation specified (use -h for help)\n');
  });

  it('prompt-relevant: unknown commands have the plain bash message', async () => {
    const { run } = make('arch');
    expect((await run('lss')).out).toBe('bash: lss: command not found\n');
    expect((await run('uname -r')).out).toBe('7.1.3-arch2-2\n');
  });
});

describe('Fedora 45', () => {
  it('has dnf and rpm, the Fedora aliases and PATH', async () => {
    const { run, sh } = make('fedora');
    expect(sh.opt.host).toBe('fedora');
    expect((await run('command -v dnf')).out).toBe('/usr/bin/dnf\n');
    expect((await run('command -v apt')).code).toBe(1);
    expect(sh.aliases.get('ll')).toBe('ls -l --color=auto');
    expect((await run('echo $PATH')).out).toBe('/home/kaan/.local/bin:/home/kaan/bin:/usr/local/bin:/usr/bin\n');
    expect((await run('uname -r')).out).toBe('7.2.15-300.fc45.x86_64\n');
    expect((await run('cat /etc/fedora-release')).out).toBe('Fedora release 45 (Forty Five)\n');
  });

  it('dnf needs root, asks with N as the default', async () => {
    const { run } = make('fedora', ['pw', '', 'y']);
    const r = await run('dnf install tree');
    expect(r.out).toBe('This command has to be run with superuser privileges (under the root user on most systems).\n');
    const a = await run('sudo dnf install tree');
    expect(a.code).toBe(1);
    expect(a.out).toContain('Operation aborted by the user.');
    const b = await run('sudo dnf install tree');
    expect(b.code).toBe(0);
    expect(b.out).toContain(' tree                   x86_64 2.2.1-2.fc45');
    expect(b.out).toContain('Complete!\n');
    expect((await run('rpm -q tree')).out).toBe('tree-2.2.1-2.fc45.x86_64\n');
    expect((await run('rpm -q cowsay')).out).toBe('package cowsay is not installed\n');
  });

  it('command-not-found offers to install the package (PackageKit)', async () => {
    const { run, asked } = make('fedora', ['y', 'y']);
    const r = await run('tree -L 1');
    expect(r.out).toMatch(/^bash: tree: command not found\.\.\.\n/);
    expect(asked).toEqual(["Install package 'tree' to provide command 'tree'? [N/y] ", 'Proceed with changes? [N/y] ']);
    expect(r.code).toBe(0);
    const n = make('fedora', ['']);
    const s = await n.run('tree');
    expect(s.code).toBe(127);
    expect((await n.run('lss')).out).toBe('bash: lss: command not found...\n');
  });
});
