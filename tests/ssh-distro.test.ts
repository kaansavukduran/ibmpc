// ssh to computers with other Linux distributions: fedora-lab (dnf) and arch-lab (pacman)
import { describe, it, expect } from 'vitest';
import { createFs, addSampleFiles, createShell, type Unix } from '../src/shell/setup';
import { Shell, ExitSignal } from '../src/shell/shell';
import { testHost } from './helpers';

function make(answers: (string | null)[] = [], unix?: Unix) {
  const spec = { os: 'linux' as const, user: 'kaan', unix };
  const fs = createFs(spec);
  addSampleFiles(fs, spec);
  const asked: string[] = [];
  const sh = createShell(spec, { ...testHost(), readLine: async (p: string) => (asked.push(p), answers.length ? answers.shift()! : 'y') }, fs) as Shell;
  let out = '';
  sh.write = (s) => (out += s);
  const run = async (c: string) => {
    out = '';
    let code: number;
    try {
      code = await sh.run(c);
    } catch (e) {
      if (!(e instanceof ExitSignal)) throw e;
      sh.leave();
      code = e.code;
    }
    return { out: out.replace(/\x1b\[[0-9;]*[mK]/g, ''), code };
  };
  return { sh, run, asked };
}

describe('ssh to other distributions', () => {
  it('fedora-lab: Fedora files, dnf, no apt; exit comes back to Ubuntu', async () => {
    const { sh, run } = make(['yes', 'pw']);
    const r = await run('ssh fedora-lab');
    expect(r.code).toBe(0);
    expect(r.out).toContain("The authenticity of host 'fedora-lab (192.168.1.21)' can't be established.\n");
    expect(r.out).not.toContain('Welcome to Ubuntu');
    expect(r.out).toContain('Last login: ');
    expect(sh.opt.host).toBe('fedora-lab');
    expect((await run('hostname')).out).toBe('fedora-lab\n');
    expect((await run('grep ^ID= /etc/os-release')).out).toBe('ID=fedora\n');
    expect((await run('command -v dnf')).out).toBe('/usr/bin/dnf\n');
    const apt = await run('apt install tree');
    expect(apt.code).toBe(127);
    expect(apt.out).toContain('bash: apt: command not found...');
    expect((await run('alias ll')).out).toBe("alias ll='ls -l --color=auto'\n");
    await run('exit');
    expect(sh.opt.host).toBe('kadikoy');
    expect((await run('grep ^ID= /etc/os-release')).out).toBe('ID=ubuntu\n');
    expect((await run('command -v apt')).out).toBe('/usr/bin/apt\n');
  });

  it('fedora-lab: sudo dnf install tree, then tree runs there only', async () => {
    const { run } = make(['yes', 'pw', 'pw']);
    await run('ssh fedora-lab');
    const r = await run('sudo dnf install tree');
    expect(r.code).toBe(0);
    expect((await run('command -v tree')).out).toBe('/usr/bin/tree\n');
    await run('exit');
  });

  it('arch-lab: Arch files and pacman, its own prompt data', async () => {
    const { sh, run } = make(['yes', 'pw', 'pw']);
    await run('ssh arch-lab');
    expect(sh.opt.host).toBe('arch-lab');
    expect(sh.opt.env).toBe('arch');
    expect((await run('grep ^ID= /etc/os-release')).out).toBe('ID=arch\n');
    expect((await run('command -v pacman')).out).toBe('/usr/bin/pacman\n');
    expect((await run('command -v dnf')).code).not.toBe(0);
    const r = await run('sudo pacman -S tree');
    expect(r.code).toBe(0);
    expect((await run('command -v tree')).out).toBe('/usr/bin/tree\n');
    expect((await run('alias ll')).code).not.toBe(0);
    await run('exit');
    expect(sh.opt.env).toBeUndefined();
    expect((await run('alias ll')).out).toBe("alias ll='ls -alF'\n");
    const cnf = await run('yokkomut');
    expect(cnf.out).not.toContain('...');
  });

  it('each server keeps its own files and its own host key', async () => {
    const { run } = make(['yes', 'pw', 'yes', 'pw', 'pw']);
    await run('ssh fedora-lab');
    await run('touch fedora.txt');
    await run('exit');
    await run('ssh arch-lab');
    expect((await run('ls fedora.txt')).code).not.toBe(0);
    await run('exit');
    const kh = (await run('cat .ssh/known_hosts')).out.split('\n').filter(Boolean).map((l) => l.split(' ')[0]);
    expect(kh).toEqual(['fedora-lab', 'arch-lab']);
    // known now: no host key question
    await run('ssh fedora-lab');
    expect((await run('ls fedora.txt')).code).toBe(0);
    await run('exit');
  });

  it('ssh host command runs on that distribution', async () => {
    const { run } = make(['yes', 'pw']);
    const r = await run('ssh fedora-lab cat /etc/os-release');
    expect(r.out).toContain('NAME="Fedora Linux"');
  });

  it('the package that owns a file: dpkg -S, rpm -qf, pacman -Qo', async () => {
    const { run } = make(Array(20).fill('yes'));
    expect((await run('dpkg -S /usr/bin/apt')).out).toBe('apt: /usr/bin/apt\n');
    const no = await run('dpkg -S /usr/bin/yok');
    expect(no.code).toBe(1);
    expect(no.out).toBe('dpkg-query: no path found matching pattern /usr/bin/yok\n');
    await run('sudo apt install tree');
    expect((await run('dpkg -S /usr/bin/tree')).out).toBe('tree: /usr/bin/tree\n');
    await run('ssh fedora-lab');
    expect((await run('command -v dpkg')).code).not.toBe(0);
    expect((await run('rpm -qf /usr/bin/bash')).out).toBe('bash-5.3.0-2.fc45.x86_64\n');
    expect((await run('rpm -qf /usr/bin/tree')).out).toBe('error: file /usr/bin/tree: No such file or directory\n');
    await run('sudo dnf install tree');
    expect((await run('rpm -qf /usr/bin/tree')).out).toBe('tree-2.2.1-2.fc45.x86_64\n');
    await run('exit');
    await run('ssh arch-lab');
    expect((await run('pacman -Qo /usr/bin/ls')).out).toBe('/usr/bin/ls is owned by coreutils 9.9-1\n');
    await run('sudo pacman -S tree');
    expect((await run('pacman -Qo /usr/bin/tree')).out).toBe('/usr/bin/tree is owned by tree 2.2.1-1\n');
    const e = await run('pacman -Qo /etc/hostname');
    expect(e.out).toBe('error: No package owns /etc/hostname\n');
    await run('exit');
  }, 30000);
});
