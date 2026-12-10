// The error explainer: each shell's error text maps to the right help, and an unknown
// command gets the nearest known name.
import { it, expect, describe } from 'vitest';
import { explainError, distance, nearest } from '../src/lessons/errhelp';
import { createFs, addSampleFiles, createShell, type SystemSpec } from '../src/shell/setup';
import type { ExecRecord } from '../src/shell/shell';
import { testHost } from './helpers';

const SPECS: Record<string, SystemSpec> = {
  bash: { os: 'linux', user: 'kaan' }, zsh: { os: 'macos', user: 'kaan' }, dash: { os: 'linux', unix: 'sh', user: 'kaan' },
  fish: { os: 'linux', unix: 'fish', user: 'kaan' }, nu: { os: 'linux', unix: 'nu', user: 'kaan' },
  pwsh: { os: 'windows', ps: '7', user: 'kaan' }, cmd: { os: 'windows', ps: 'cmd', user: 'kaan' },
  tcsh: { os: 'linux', unix: 'tcsh', user: 'kaan' }, ksh: { os: 'linux', unix: 'openbsd', user: 'kaan' }, ash: { os: 'linux', unix: 'alpine', user: 'kaan' },
} as any;

async function run(name: string, line: string) {
  const spec = SPECS[name];
  const fs = createFs(spec);
  addSampleFiles(fs, spec);
  const sh: any = createShell(spec, { ...testHost(), cols: () => 120 } as any, fs);
  sh.write = () => {};
  let rec: ExecRecord | null = null;
  sh.onExec.push((r: ExecRecord) => (rec = r));
  await sh.run(line);
  return explainError(rec!, sh);
}

it('distance counts edits and a swap as one', () => {
  expect(distance('lss', 'ls')).toBe(1);
  expect(distance('sl', 'ls')).toBe(1);
  expect(distance('gerp', 'grep')).toBe(1);
  expect(distance('abc', 'xyz')).toBe(3);
  expect(nearest('LS', ['ls', 'cd'])).toBe('ls');
  expect(nearest('qqqq', ['ls', 'cd'])).toBeUndefined();
  expect(nearest('sl', ['ll', 'ls', 'su'])).toBe('ls');
  expect(nearest('Get-ChildItm', ['Get-ChildItem', 'Get-Item'])).toBe('Get-ChildItem');
});

describe.each(Object.keys(SPECS))('%s', (name) => {
  const win = name === 'pwsh' || name === 'cmd';
  it('unknown command: says so and suggests the nearest name', async () => {
    const h = await run(name, win ? 'dirr' : 'lss');
    expect(h?.id).toBe('notfound');
    expect(h?.suggest).toBe(win ? 'dir' : 'ls');
  });
  it('a missing file or folder', async () => {
    const h = await run(name, name === 'cmd' ? 'cd yok' : name === 'pwsh' ? 'Set-Location yok' : 'cd yok');
    expect(h?.id).toBe('nofile');
  });
  // Nushell's mkdir makes missing folders and is quiet when the folder is there
  it.skipIf(name === 'nu')('a folder that already exists', async () => {
    const h = await run(name, name === 'cmd' ? 'mkdir tk & mkdir tk' : name === 'pwsh' ? 'New-Item -ItemType Directory tk; New-Item -ItemType Directory tk' : 'mkdir tk; mkdir tk');
    expect(h?.id).toBe('exists');
  });
  it('a file given where a folder is needed', async () => {
    const h = await run(name, name === 'cmd' ? 'echo x> f.txt & cd f.txt' : name === 'pwsh' ? "Set-Content f.txt x; Set-Location f.txt" : name === 'nu' ? "'x' | save f.txt; cd f.txt" : 'echo x > f.txt; cd f.txt');
    expect(h).not.toBeNull();
  });
  it('success: no help', async () => {
    expect(await run(name, name === 'cmd' ? 'cd' : 'pwd')).toBeNull();
  });
});
