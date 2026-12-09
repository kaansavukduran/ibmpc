// Nushell engine: output formats from the Nushell book and the command docs (0.117).
import { describe, it, expect } from 'vitest';
import { createFs, addSampleFiles, createShell } from '../src/shell/setup';
import { NuShell } from '../src/nu/shell';
import { parseNu } from '../src/nu/parse';
import { IncompleteInput } from '../src/shell/parser';
import { highlight, completions, suggest } from '../src/nu/interactive';
import { testHost } from './helpers';

function make() {
  const spec = { os: 'linux' as const, user: 'kaan', unix: 'nu' as const };
  const fs = createFs(spec);
  addSampleFiles(fs, spec);
  fs.writeFile('/home/kaan/k.csv', 'ad,yas\nAli,30\nAyse,25\n');
  fs.writeFile('/home/kaan/d.json', '{"a": 1, "b": [1, 2]}');
  return createShell(spec, testHost(), fs) as NuShell;
}

async function nu(sh: NuShell, src: string) {
  let out = '';
  const code = await sh.runC(src, (s) => (out += s));
  return { out, code };
}

describe('nu engine', () => {
  it('is a NuShell with the nu login shell', async () => {
    const sh = make();
    expect(sh).toBeInstanceOf(NuShell);
    expect((await nu(sh, '$env.SHELL')).out.trim()).toBe('/usr/bin/nu');
  });

  it('draws a table with rounded corners, an index column and a centered header', async () => {
    const { out } = await nu(make(), 'open k.csv');
    expect(out).toBe(
      ['╭───┬──────┬─────╮', '│ # │  ad  │ yas │', '├───┼──────┼─────┤', '│ 0 │ Ali  │  30 │', '│ 1 │ Ayse │  25 │', '╰───┴──────┴─────╯', ''].join('\n'),
    );
  });

  it('draws a record as two columns without a header', async () => {
    const { out } = await nu(make(), '{ad: "Ali", yas: 30}');
    expect(out).toBe(['╭─────┬─────╮', '│ ad  │ Ali │', '│ yas │ 30  │', '╰─────┴─────╯', ''].join('\n'));
  });

  it('shows nested data in a table cell as a summary', async () => {
    const { out } = await nu(make(), '[{a: [1 2 3], b: {x: 1}}]');
    expect(out).toContain('[list 3 items]');
    expect(out).toContain('{record 1 field}');
  });

  it('shows empty values', async () => {
    const sh = make();
    expect((await nu(sh, '[]')).out).toContain('empty list');
    expect((await nu(sh, '{}')).out).toContain('empty record');
  });

  it('formats numbers, file sizes and types', async () => {
    const sh = make();
    expect((await nu(sh, '10 / 4')).out.trim()).toBe('2.5');
    expect((await nu(sh, '1.0')).out.trim()).toBe('1.0');
    expect((await nu(sh, '4096b')).out.trim()).toBe('4.0 kB');
    expect((await nu(sh, '500b')).out.trim()).toBe('500 B');
    expect((await nu(sh, 'ls | describe')).out.trim()).toBe('table<name: string, type: string, size: filesize, modified: date>');
    expect((await nu(sh, '"42" | into int | describe')).out.trim()).toBe('int');
  });

  it('runs a pipeline over tables', async () => {
    const sh = make();
    expect((await nu(sh, 'open k.csv | where yas > 26 | get ad | first')).out.trim()).toBe('Ali');
    expect((await nu(sh, 'open k.csv | get yas | math sum')).out.trim()).toBe('55');
    expect((await nu(sh, 'open k.csv | sort-by yas | get ad | str join ","')).out.trim()).toBe('Ayse,Ali');
    expect((await nu(sh, 'open d.json | get b | length')).out.trim()).toBe('2');
    expect((await nu(sh, '[1 2 3] | each { |n| $n * 2 } | to nuon')).out.trim()).toBe('[2, 4, 6]');
  });

  it('keeps variables, functions and $env', async () => {
    const sh = make();
    await nu(sh, 'let x = 5');
    expect((await nu(sh, '$x + 1')).out.trim()).toBe('6');
    await nu(sh, 'mut y = 1; $y += 2');
    expect(sh.varJs('y')).toBe(3);
    await nu(sh, 'def selam [ad] { $"Merhaba, ($ad)!" }');
    expect((await nu(sh, 'selam Ali')).out.trim()).toBe('Merhaba, Ali!');
    await nu(sh, '$env.RENK = "mavi"');
    expect((await nu(sh, '$env.RENK')).out.trim()).toBe('mavi');
  });

  it('shows errors in the miette format', async () => {
    const sh = make();
    await nu(sh, 'let x = 5');
    const r = await nu(sh, '$x = 6');
    expect(r.code).toBe(1);
    expect(r.out).toContain('Error: nu::parser::assignment_requires_mutable_variable');
    expect(r.out).toContain('× Assignment to an immutable variable.');
    expect(r.out).toMatch(/ ╭─\[repl_entry #\d+:1:1\]\n 1 │ \$x = 6\n   · ─┬\n   ·  ╰── needs to be a mutable variable\n   ╰────/);
    const a = await nu(sh, 'ls && pwd');
    expect(a.out).toContain("The '&&' operator is not supported in Nushell");
    const c = await nu(sh, 'nosuchcmd');
    expect(c.out).toContain('nu::shell::external_command');
    expect(c.out).toContain('Command `nosuchcmd` not found');
    const z = await nu(sh, '1 / 0');
    expect(z.out).toContain('nu::shell::division_by_zero');
  });

  it('save does not overwrite without --force', async () => {
    const sh = make();
    expect((await nu(sh, '"a" | save t.txt')).code).toBe(0);
    expect((await nu(sh, '"b" | save t.txt')).out).toContain('already exists');
    expect((await nu(sh, '"b" | save -f t.txt')).code).toBe(0);
    expect(sh.fs.readFile('/home/kaan/t.txt')).toBe('b');
  });

  it('asks for more input when a block is open', () => {
    expect(() => parseNu('def f [] {')).toThrow(IncompleteInput);
    const sh = make();
    expect(() => sh.check('[1 2')).toThrow(IncompleteInput);
  });

  it('line editor helpers: highlight, completion and hint', async () => {
    const sh = make();
    expect(highlight(sh, 'ls')).toContain('\x1b[1;36m');
    expect(highlight(sh, '"a"')).toContain('\x1b[32m');
    const c = completions(sh, 'cd Doc');
    expect(c.cands.map((x) => x.insert)).toEqual(['Documents']);
    expect(completions(sh, 'str up').cands.map((x) => x.insert)).toContain('upcase');
    sh.history.push('echo merhaba');
    expect(suggest(sh, 'ec')).toBe('ho merhaba');
  });
});
