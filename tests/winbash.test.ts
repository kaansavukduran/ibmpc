// bash on Windows: WSL 2 and Git Bash (formats from Git for Windows 2.56 and WSL docs)
import { describe, it, expect } from 'vitest';
import { createFs, addSampleFiles, createShell, type Unix } from '../src/shell/setup';
import { Shell } from '../src/shell/shell';
import { testHost } from './helpers';

function make(unix: Unix) {
  const spec = { os: 'linux' as const, user: 'kaan', unix };
  const fs = createFs(spec);
  addSampleFiles(fs, spec);
  const sh = createShell(spec, testHost(), fs) as Shell;
  const run = async (c: string) => {
    let out = '';
    sh.write = (s) => (out += s);
    const code = await sh.run(c);
    return { out: out.replace(/\x1b\[[0-9;]*m/g, ''), code };
  };
  return { sh, run };
}

describe('Git Bash', () => {
  it('uses /c paths and accepts Windows paths', async () => {
    const { run } = make('gitbash');
    expect((await run('pwd')).out).toBe('/c/Users/kaan\n');
    expect((await run('pwd -W')).out).toBe('C:/Users/kaan\n');
    await run('cd C:/Users');
    expect((await run('pwd')).out).toBe('/c/Users\n');
    await run('cd "C:\\Users\\kaan\\Documents"');
    expect((await run('pwd')).out).toBe('/c/Users/kaan/Documents\n');
  });

  it('shows the Cygwin owner, group and modes', async () => {
    const { run } = make('gitbash');
    await run('echo a > x.txt');
    await run('mkdir d');
    const r = (await run('ls -ld x.txt d')).out;
    expect(r).toMatch(/^drwxr-xr-x 1 kaan 197121 0 .* d\/$/m);
    expect(r).toMatch(/^-rw-r--r-- 1 kaan 197121 2 .* x\.txt$/m);
  });

  it('runs Windows programs without .exe', async () => {
    const { run } = make('gitbash');
    expect((await run('cmd //c ver')).out).toBe('\r\nMicrosoft Windows [Version 10.0.26100.4652]\r\n');
    expect((await run('explorer .')).code).toBe(1);
    expect((await run('uname')).out).toBe('MINGW64_NT-10.0-26100\n');
    expect((await run('sudo ls')).out).toBe('bash: sudo: command not found\n');
  });

  it('git: init, identity, add, commit, log, diff, branches', async () => {
    const { run, sh } = make('gitbash');
    expect((await run('git --version')).out).toBe('git version 2.56.1.windows.2\n');
    await run('mkdir p; cd p');
    expect((await run('git init')).out).toBe('Initialized empty Git repository in C:/Users/kaan/p/.git/\n');
    await run('echo hi > a.txt');
    expect((await run('git status')).out).toContain('Untracked files:\n  (use "git add <file>..." to include in what will be committed)\n\ta.txt\n');
    expect((await run('git add a.txt')).out).toContain("warning: in the working copy of 'a.txt', LF will be replaced by CRLF");
    const who = await run('git commit -m first');
    expect(who.code).toBe(128);
    expect(who.out).toContain('*** Please tell me who you are.');
    await run('git config --global user.name Kaan; git config --global user.email k@example.com');
    const c = await run('git commit -m first');
    expect(c.out).toMatch(/^\[main \(root-commit\) [0-9a-f]{7}\] first\n 1 file changed, 1 insertion\(\+\)\n create mode 100644 a\.txt\n$/);
    expect((await run('git status')).out).toBe('On branch main\nnothing to commit, working tree clean\n');
    await run('echo there >> a.txt');
    expect((await run('git diff')).out).toContain(' hi\n+there\n');
    await run('git commit -am second');
    expect((await run('git log --oneline')).out).toMatch(/^[0-9a-f]{7} \(HEAD -> main\) second\n[0-9a-f]{7} first\n$/);
    await run('git switch -c dal');
    await run('echo new > b.txt; git add b.txt; git commit -m third');
    await run('git switch main');
    expect(sh.fs.lookup('/c/Users/kaan/p/b.txt')).toBeNull();
    expect((await run('git branch')).out).toBe('  dal\n* main\n');
  });
});

describe('WSL', () => {
  it('has the Windows drive at /mnt/c and the WSL kernel', async () => {
    const { run } = make('wsl');
    expect((await run('uname -r')).out).toBe('6.18.54.1-microsoft-standard-WSL2\n');
    expect((await run('ls /mnt/c')).out).toContain('Users');
    expect((await run('ls -ld /mnt/c/Users/kaan')).out).toMatch(/^drwxrwxrwx \d+ kaan kaan/);
    expect((await run('echo $PATH')).out).toContain(':/mnt/c/Windows/System32:');
  });

  it('cmd.exe warns about a Linux working folder', async () => {
    const { run } = make('wsl');
    const r = await run('cmd.exe /c ver');
    expect(r.out).toBe("'\\\\wsl.localhost\\Ubuntu\\home\\kaan'\r\nCMD.EXE was started with the above path as the current directory.\r\nUNC paths are not supported.  Defaulting to Windows directory.\r\n\r\nMicrosoft Windows [Version 10.0.26100.4652]\r\n");
    await run('cd /mnt/c/Users/kaan');
    expect((await run('cmd.exe /c cd')).out).toBe('C:\\Users\\kaan\r\n');
  });

  it('wslpath changes paths both ways', async () => {
    const { run } = make('wsl');
    expect((await run('wslpath -w ~')).out).toBe('\\\\wsl.localhost\\Ubuntu\\home\\kaan\n');
    expect((await run("wslpath -u 'C:\\Users\\kaan'")).out).toBe('/mnt/c/Users/kaan\n');
    expect((await run('wslpath -m /mnt/c/Users')).out).toBe('C:/Users\n');
  });

  it('git on Ubuntu prints the default-branch hint', async () => {
    const { run } = make('wsl');
    expect((await run('git --version')).out).toBe('git version 2.43.0\n');
    const r = await run('git init p');
    expect(r.out).toContain("hint: Using 'master' as the name for the initial branch.");
    expect(r.out).toContain('Initialized empty Git repository in /home/kaan/p/.git/\n');
  });
});

describe('Linux', () => {
  it('/tmp has the sticky bit', async () => {
    const { run } = make(undefined as unknown as Unix);
    expect((await run('ls -ld /tmp')).out).toMatch(/^drwxrwxrwt /);
  });
});
