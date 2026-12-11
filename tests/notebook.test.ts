import { describe, it, expect } from 'vitest';
import { note, entries, asText, NOTE_MAX, type Notebook } from '../src/lessons/notebook';
import { explainLine, explainPwsh } from '../src/lessons/explain';

describe('command notebook', () => {
  it('records each command of a pipeline once', () => {
    const nb: Notebook = {};
    expect(note(nb, 'linux', 'ls -la | grep D | grep D', explainLine('ls -la | grep D | grep D'), 1)).toEqual(['ls', 'grep']);
    note(nb, 'linux', 'ls', explainLine('ls'), 2);
    expect(nb.linux.ls).toEqual({ ex: 'ls', n: 2, t: 2 });
    expect(entries(nb, 'linux').map(([k]) => k)).toEqual(['grep', 'ls']);
  });
  it('skips paths, folders and unknown words', () => {
    const nb: Notebook = {};
    expect(note(nb, 'fish', 'kayitlar/', explainLine('kayitlar/'))).toEqual([]);
    expect(note(nb, 'linux', './betik.sh', explainLine('./betik.sh'))).toEqual([]);
    expect(note(nb, 'linux', 'lss', explainLine('lss'))).toEqual([]);
    expect(nb).toEqual({});
  });
  it('keeps tracks apart and works for PowerShell', () => {
    const nb: Notebook = {};
    note(nb, 'windows', 'Get-ChildItem', explainPwsh('Get-ChildItem'));
    expect(Object.keys(nb)).toEqual(['windows']);
    expect(asText(nb, 'windows', () => 'x')).toBe('Get-ChildItem\tx\n\tGet-ChildItem');
  });
  it('drops the oldest entries above the limit', () => {
    const nb: Notebook = { linux: {} };
    for (let i = 0; i < NOTE_MAX; i++) nb.linux['c' + i] = { ex: 'c' + i, n: 1, t: i + 10 };
    note(nb, 'linux', 'ls', explainLine('ls'), 1000);
    expect(Object.keys(nb.linux).length).toBe(NOTE_MAX);
    expect(nb.linux.c0).toBeUndefined();
    expect(nb.linux.ls).toBeDefined();
  });
});

import { deck, mask, isRight } from '../src/lessons/notebook';
describe('notebook self-test', () => {
  it('hides the name, not parts of other words', () => {
    expect(mask('`ls` lists; also lsblk and ls-x', 'ls')).toBe('`___` lists; also lsblk and ls-x');
    expect(mask('Get-ChildItem lists', 'get-childitem')).toBe('___ lists');
  });
  it('puts the least used commands first and skips empty meanings', () => {
    const nb: Notebook = { linux: { ls: { ex: 'ls', n: 9, t: 1 }, grep: { ex: 'grep a', n: 1, t: 1 }, zz: { ex: 'zz', n: 1, t: 1 } } };
    const d = deck(nb, 'linux', (n) => (n === 'zz' ? '' : n + ' does it'), 5, () => 0.5);
    expect(d.map((c) => c.name)).toEqual(['grep', 'ls']);
    expect(d[0].clue).toBe('___ does it');
  });
  it('checks letter case only for Unix shells', () => {
    expect(isRight(' ls ', 'ls', false)).toBe(true);
    expect(isRight('LS', 'ls', false)).toBe(false);
    expect(isRight('get-childitem', 'Get-ChildItem', true)).toBe(true);
  });
});
