// OpenSSH client: host key, password, keys, a remote shell with its own files, scp
import { describe, it, expect } from 'vitest';
import { createFs, addSampleFiles, createShell, type Unix } from '../src/shell/setup';
import { Shell, ExitSignal } from '../src/shell/shell';
import { testHost } from './helpers';

function make(answers: (string | null)[] = [], unix?: Unix) {
  const spec = { os: 'linux' as const, user: 'kaan', unix };
  const fs = createFs(spec);
  addSampleFiles(fs, spec);
  const asked: string[] = [];
  const sh = createShell(spec, { ...testHost(), readLine: async (p: string) => (asked.push(p), answers.length ? answers.shift()! : null) }, fs) as Shell;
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
  return { sh, run, asked, answers };
}

describe('ssh', () => {
  it('asks about the host key, then the password; exit comes back', async () => {
    const { sh, run, asked } = make(['yes', 'pw']);
    const r = await run('ssh sunucu');
    expect(r.code).toBe(0);
    expect(asked).toEqual(['Are you sure you want to continue connecting (yes/no/[fingerprint])? ', "kaan@sunucu's password: "]);
    expect(r.out).toContain("The authenticity of host 'sunucu (192.168.1.20)' can't be established.\n");
    expect(r.out).toContain("Warning: Permanently added 'sunucu' (ED25519) to the list of known hosts.\n");
    expect(r.out).toContain('Welcome to Ubuntu 24.04.3 LTS');
    expect(sh.opt.host).toBe('sunucu');
    expect((await run('hostname')).out).toBe('sunucu\n');
    expect((await run('cat rapor.txt')).out).toContain('disk: %41');
    expect((await run('ls ~/Documents')).code).not.toBe(0);
    await run('touch uzak.txt');
    const e = await run('exit');
    expect(e.out).toContain('Connection to sunucu closed.\n');
    expect(sh.opt.host).not.toBe('sunucu');
    expect((await run('ls uzak.txt')).code).not.toBe(0);
    expect((await run('cat .ssh/known_hosts')).out).toMatch(/^sunucu ssh-ed25519 /);
  });

  it('no stops at the host key; unknown host', async () => {
    const { run } = make(['no']);
    const r = await run('ssh sunucu');
    expect(r.code).toBe(255);
    expect(r.out).toContain('Host key verification failed.\n');
    expect((await run('ssh yok.example')).out).toBe('ssh: Could not resolve hostname yok.example: Name or service not known\n');
  });

  it('a key from ssh-keygen and ssh-copy-id: no password next time', async () => {
    const { run, asked } = make(['', '', '', 'yes', 'pw']);
    const g = await run('ssh-keygen -t ed25519');
    expect(g.code).toBe(0);
    expect(g.out).toContain('Your public key has been saved in /home/kaan/.ssh/id_ed25519.pub\n');
    expect((await run('ssh-copy-id sunucu')).out).toContain('Number of key(s) added: 1\n');
    asked.length = 0;
    expect((await run('ssh sunucu uname -n')).out).toBe('sunucu\n');
    expect(asked).toEqual([]);
  });

  it('scp copies both ways', async () => {
    const { run } = make(['yes', 'pw', 'pw', 'pw']);
    await run('echo merhaba > not.txt');
    expect((await run('scp not.txt sunucu:yedek/')).code).toBe(0);
    expect((await run('scp sunucu:rapor.txt .')).code).toBe(0);
    expect((await run('cat rapor.txt')).out).toContain('bellek: %63');
    expect((await run('ssh sunucu cat yedek/not.txt')).out).toBe('\nmerhaba\n');
  });
});
