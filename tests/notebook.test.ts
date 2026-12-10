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
