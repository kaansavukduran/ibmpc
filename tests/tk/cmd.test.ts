// cmd.exe behavior that the parity cases (cmd /c, no console) cannot show.
import { describe, it, expect } from 'vitest';
import { createShell, createFs, addSampleFiles } from '../../src/apps/terminal/src/shell/setup';
import { CmdShell } from '../../src/apps/terminal/src/cmd/shell';
import { PsExit } from '../../src/apps/terminal/src/pwsh/shell';
import { IncompleteInput } from '../../src/apps/terminal/src/shell/parser';
import { testHost } from './helpers';

function make(answers: string[] = []) {
  const spec = { os: 'windows' as const, user: 'kaan', ps: 'cmd' as const };
  const fs = createFs(spec);
  addSampleFiles(fs, spec);
  const asked: string[] = [];
  const sh = createShell(spec, { ...testHost(), readLine: async (p) => (asked.push(p), answers.shift() ?? null), cols: () => 120 }, fs) as CmdShell;
  let out = '';
  sh.write = (s) => (out += s);
  const run = async (line: string) => {
    out = '';
    const code = await sh.run(line);
    return { out, code };
  };
  return { sh, run, asked };
}

describe('cmd.exe', () => {
  it('expands %VAR% when the line is read, not when each command runs', async () => {
    const { run } = make();
    expect((await run('set X=1 & echo %X%')).out).toBe('%X%\n');
    // the space before & is part of the value: a well-known cmd trap
    expect((await run('echo %X%')).out).toBe('1 \n');
    expect((await run('echo %CD:~0,2% %USERPROFILE:Users=U%')).out).toBe('C: C:\\U\\kaan\n');
  });

  it('keeps the space before > in the file, like the real echo', async () => {
    const { sh, run } = make();
    await run('echo hi > a.txt');
    expect(sh.fs.readFile('/Users/kaan/a.txt')).toBe('hi \r\n');
    await run('echo yo>> a.txt');
    expect(sh.fs.readFile('/Users/kaan/a.txt')).toBe('hi \r\nyo\r\n');
  });

  it('runs &&, ||, ^ escapes, blocks with else', async () => {
    const { run } = make();
    expect((await run('cd nope && echo yes || echo no')).out).toContain('no\n');
    expect((await run('echo a^&b')).out).toBe('a&b\n');
    expect((await run('if exist Documents (echo yes) else (echo no)')).out).toBe('yes\n');
    expect((await run('if not exist Documents (echo yes) else (echo no)')).out).toBe('no\n');
    expect((await run('if 5 GTR 10 (echo big) else (echo small)')).out).toBe('small\n');
  });

  it('shows each command of a for loop in the console unless it starts with @', async () => {
    const { run } = make();
    expect((await run('for %i in (a b) do echo %i')).out).toBe('\nC:\\Users\\kaan>echo a\na\n\nC:\\Users\\kaan>echo b\nb\n');
    expect((await run('for %i in (a b) do @echo %i')).out).toBe('a\nb\n');
  });

  it('runs batch files with arguments, goto, echo off and exit /b', async () => {
    const { sh, run } = make();
    sh.fs.writeFile('/Users/kaan/t.bat', 'echo one\r\n@echo off\r\necho hi %1\r\ngoto end\r\necho skipped\r\n:end\r\nexit /b 3\r\n');
    const r = await run('t Kaan');
    expect(r.out).toBe('\nC:\\Users\\kaan>echo one\none\nhi Kaan\n');
    expect(r.code).toBe(3);
    expect((await run('echo %ERRORLEVEL%')).out).toBe('3\n');
    // the console echo state comes back after the batch file
    expect(sh.echoOn).toBe(true);
  });

  it('shows set /a results without a newline in the console', async () => {
    const { run } = make();
    expect((await run('set /a 2+3*4')).out).toBe('14');
    expect((await run('set /a x=7, x*=2')).out).toBe('14');
    expect((await run('set /a 1/0')).out).toBe('Divide by zero error.\n');
  });

  it('asks before it overwrites or deletes many files', async () => {
    const { sh, run, asked } = make(['n', 'y']);
    await run('copy Documents\\notes.txt Documents\\todo.txt');
    expect(asked[0]).toBe('Overwrite C:\\Users\\kaan\\Documents\\todo.txt? (Yes/No/All): ');
    expect(sh.fs.readFile('/Users/kaan/Documents/todo.txt')).toContain('Get-ChildItem');
    await run('del Documents\\*.*');
    expect(asked[1]).toBe('C:\\Users\\kaan\\Documents\\*, Are you sure (Y/N)? ');
    expect(sh.fs.lookup('/Users/kaan/Documents/notes.txt')).toBeNull();
    expect(sh.fs.lookup('/Users/kaan/Documents/projects')).not.toBeNull();
  });

  it('completes file names with Tab, quoting names with spaces', () => {
    const { sh } = make();
    expect(sh.complete('cd Doc', 6).items).toEqual(['Documents']);
    expect(sh.complete('dir D', 5).items).toEqual(['Desktop', 'Documents', 'Downloads']);
    expect(sh.complete('cd Sav', 6).items).toEqual(['"Saved Games"']);
    expect(sh.complete('type Documents\\n', 16).items).toEqual(['Documents\\notes.txt']);
  });

  it('uses the case on disk for cd and keeps a prompt in $P$G form', async () => {
    const { sh, run } = make();
    await run('cd documents');
    expect(sh.cwd).toBe('/Users/kaan/Documents');
    expect(sh.promptText()).toBe('C:\\Users\\kaan\\Documents>');
    await run('prompt $G$G');
    expect(sh.promptText()).toBe('>>');
    await run('echo off');
    expect(sh.promptText()).toBe('');
  });

  it('asks for more lines when a block is open, and exits with exit', async () => {
    const { sh } = make();
    expect(() => sh.check('if exist Documents (')).toThrow(IncompleteInput);
    expect(() => sh.check('echo (')).not.toThrow();
    await expect(sh.run('exit 7')).rejects.toBeInstanceOf(PsExit);
  });

  it('pipes text between programs', async () => {
    const { run } = make();
    expect((await run('dir /b | find "Do"')).out).toBe('Documents\nDownloads\n');
    expect((await run('type Documents\\notes.txt | sort /r | findstr /n a')).out.split('\n')[0]).toBe('1:Terminal Kadıköy');
    expect((await run('echo hi | findstr nope')).code).toBe(1);
  });

  it('starts and stops programs', async () => {
    const { sh, run } = make();
    await run('start notepad');
    expect((await run('tasklist /fi "imagename eq notepad.exe"')).out).toContain('Notepad.exe');
    expect((await run('taskkill /im notepad.exe')).out).toMatch(/^SUCCESS: The process "Notepad.exe" with PID \d+ has been terminated\.\n$/);
    expect(sh.processes.some((p) => p.name === 'Notepad.exe')).toBe(false);
  });

  it('is a separate shell from PowerShell', () => {
    const { sh } = make();
    expect(sh).toBeInstanceOf(CmdShell);
    expect(sh.name).toBe('cmd');
  });
});
