// PowerShell engine tests. Expected texts come from real PowerShell 7.6 and Windows PowerShell 5.1 output.
import { describe, it, expect } from 'vitest';
import { createShell, addSampleFiles, createFs } from '../../src/apps/terminal/src/shell/setup';
import { PwshShell, stripAnsi } from '../../src/apps/terminal/src/pwsh/shell';
import { testHost } from './helpers';

export function ps(flavor: '7' | '5' = '7', answers: string[] = []) {
  const spec = { os: 'windows' as const, user: 'kaan', ps: flavor };
  const fs = createFs(spec);
  addSampleFiles(fs, spec);
  const host = { ...testHost(), cols: () => 120, readLine: async () => answers.shift() ?? null };
  const sh = createShell(spec, host, fs) as PwshShell;
  return sh;
}
export async function out(sh: PwshShell, line: string) {
  let o = '';
  sh.write = (s) => (o += s);
  await sh.run(line);
  return stripAnsi(o);
}

describe('pwsh basics', () => {
  it('Get-Location', async () => {
    const sh = ps();
    expect(await out(sh, 'Get-Location')).toBe('\nPath\n----\nC:\\Users\\kaan\n\n');
  });
  it('cd and pwd alias', async () => {
    const sh = ps();
    await out(sh, 'cd documents');
    expect(sh.cwd).toBe('/Users/kaan/Documents');
    expect(await out(sh, 'pwd')).toContain('C:\\Users\\kaan\\Documents');
    await out(sh, 'cd ..');
    expect(sh.cwd).toBe('/Users/kaan');
    await out(sh, 'cd C:\\Windows\\System32');
    expect(sh.cwd).toBe('/Windows/System32');
    await out(sh, 'cd ~');
    expect(sh.cwd).toBe('/Users/kaan');
  });
  it('cd to missing folder', async () => {
    const sh = ps();
    const o = await out(sh, 'cd nope');
    expect(o).toBe("Set-Location: Cannot find path 'C:\\Users\\kaan\\nope' because it does not exist.\n");
    const sh5 = ps('5');
    const o5 = await out(sh5, 'cd nope');
    expect(o5).toContain("cd : Cannot find path 'C:\\Users\\kaan\\nope' because it does not exist.");
    expect(o5).toContain('At line:1 char:1');
    expect(o5).toContain('+ CategoryInfo          : ObjectNotFound: (C:\\Users\\kaan\\nope:String) [Set-Location], ItemNotFoundException');
  });
  it('not recognized', async () => {
    const sh = ps();
    const o = await out(sh, 'foo');
    expect(o).toContain("foo: The term 'foo' is not recognized as a name of a cmdlet, function, script file, or executable program.");
  });
  it('Get-ChildItem table', async () => {
    const sh = ps();
    const o = await out(sh, 'Get-ChildItem Documents');
    expect(o).toContain('    Directory: C:\\Users\\kaan\\Documents');
    expect(o).toContain('Mode                 LastWriteTime         Length Name');
    expect(o).toMatch(/d----.*projects/);
    expect(o).toMatch(/-a---.*\d+ notes\.txt/);
  });
  it('hidden AppData only with -Force', async () => {
    const sh = ps();
    expect(await out(sh, 'ls')).not.toContain('AppData');
    expect(await out(sh, 'ls -Force')).toContain('AppData');
  });
  it('New-Item, Set-Content, Get-Content, Add-Content', async () => {
    const sh = ps();
    await out(sh, 'New-Item -Name a.txt -ItemType File');
    await out(sh, 'Set-Content a.txt "one"');
    await out(sh, 'Add-Content a.txt "two"');
    expect(await out(sh, 'Get-Content a.txt')).toBe('one\ntwo\n');
    expect(await out(sh, '(Get-Content a.txt).Count')).toBe('2\n');
  });
  it('mkdir, Copy, Move, Rename, Remove', async () => {
    const sh = ps();
    await out(sh, 'mkdir work');
    await out(sh, 'Copy-Item Documents\\notes.txt work');
    await out(sh, 'Rename-Item work\\notes.txt n.txt');
    await out(sh, 'Move-Item work\\n.txt work\\m.txt');
    expect(sh.fs.lookup('/Users/kaan/work/m.txt')).toBeTruthy();
    await out(sh, 'Remove-Item work -Recurse');
    expect(sh.fs.lookup('/Users/kaan/work')).toBeFalsy();
  });
  it('pipeline objects', async () => {
    const sh = ps();
    expect(await out(sh, '1..5 | Where-Object { $_ -gt 2 } | ForEach-Object { $_ * 10 }')).toBe('30\n40\n50\n');
    expect(await out(sh, '(Get-ChildItem Documents -File | Measure-Object).Count')).toBe('2\n');
    expect(await out(sh, '"b","a","c" | Sort-Object')).toBe('a\nb\nc\n');
    expect(await out(sh, 'Get-Process | Where-Object Name -eq explorer | Select-Object -ExpandProperty Id')).toBe('6120\n');
  });
  it('variables and strings', async () => {
    const sh = ps();
    expect(await out(sh, '$name = "Kaan"; "Hello $name"')).toBe('Hello Kaan\n');
    expect(await out(sh, "'Hello $name'")).toBe('Hello $name\n');
    expect(await out(sh, '$env:USERNAME')).toBe('kaan\n');
    expect(await out(sh, '2 + 3 * 4')).toBe('14\n');
    expect(await out(sh, '"abc".ToUpper()')).toBe('ABC\n');
    expect(await out(sh, '$PSVersionTable.PSVersion.Major')).toBe('7\n');
  });
  it('Select-String', async () => {
    const sh = ps();
    const o = await out(sh, 'Select-String -Path Documents\\*.txt -Pattern bread');
    expect(o).toContain('Documents\\notes.txt:2:Buy bread');
  });
  it('execution policy blocks scripts on 5.1', async () => {
    const sh = ps('5', ['Y']);
    await out(sh, 'Set-Content hi.ps1 "Write-Output hi"');
    const o = await out(sh, '.\\hi.ps1');
    expect(o).toContain('because running scripts is disabled on this system');
    await out(sh, 'Set-ExecutionPolicy -Scope CurrentUser RemoteSigned');
    expect(await out(sh, '.\\hi.ps1')).toBe('hi\n');
  });
  it('scripts run on 7', async () => {
    const sh = ps('7');
    await out(sh, 'Set-Content hi.ps1 "Write-Output hi"');
    expect(await out(sh, '.\\hi.ps1')).toBe('hi\n');
    expect(await out(sh, 'hi.ps1')).toContain("hi.ps1: The term 'hi.ps1' is not recognized");
  });
  it('functions and if/foreach', async () => {
    const sh = ps();
    expect(await out(sh, 'function Greet($n) { "Hi $n" }; Greet Ali')).toBe('Hi Ali\n');
    expect(await out(sh, 'foreach ($i in 1..3) { if ($i -eq 2) { "two" } else { $i } }')).toBe('1\ntwo\n3\n');
  });
  it('parameter errors', async () => {
    const sh = ps();
    expect(await out(sh, 'Get-ChildItem -Foo')).toContain("Get-ChildItem: A parameter cannot be found that matches parameter name 'Foo'.");
  });
  it('whoami and redirect', async () => {
    const sh = ps();
    expect(await out(sh, 'whoami')).toBe('desktop-kadikoy\\kaan\n');
    await out(sh, 'Get-Date -Format yyyy > d.txt');
    expect(sh.fs.readFile('/Users/kaan/d.txt')).toMatch(/^\d{4}\r?\n$/);
  });
  it('Get-Help', async () => {
    const sh = ps();
    const o = await out(sh, 'Get-Help Get-ChildItem');
    expect(o).toContain('NAME\n    Get-ChildItem');
    expect(o).toContain('SYNTAX');
  });
  it('complete and highlight do not throw', () => {
    const sh = ps();
    expect(sh.complete('Get-Chi', 7).items).toContain('Get-ChildItem');
    expect(sh.complete('cd Doc', 6).items.some((x) => x.includes('Documents'))).toBe(true);
    expect(stripAnsi(sh.highlight('Get-ChildItem -Force | Where Name'))).toBe('Get-ChildItem -Force | Where Name');
  });
});
