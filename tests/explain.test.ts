import { it, expect } from 'vitest';
import { explainLine, tokens, DICT } from '../src/lessons/explain';

const kinds = (l: string) => explainLine(l).map((p) => `${p.text}:${p.kind}`).join(' ');

it('splits words, quotes and operators', () => {
  expect(tokens('grep "disk full" web.log|wc -l>n.txt')).toEqual(['grep', '"disk full"', 'web.log', '|', 'wc', '-l', '>', 'n.txt']);
  expect(tokens('ls yok 2>/dev/null && echo ok')).toEqual(['ls', 'yok', '2>', '/dev/null', '&&', 'echo', 'ok']);
  expect(tokens('cmd 2>&1 | less')).toEqual(['cmd', '2>&1', '|', 'less']);
});

it('names each part', () => {
  expect(kinds('ls -la ~/Documents')).toBe('ls:cmd -la:opt ~/Documents:arg');
  expect(kinds('cp *.log arsiv')).toBe('cp:cmd *.log:glob arsiv:arg');
  expect(kinds('grep -c ERROR web.log > n.txt')).toBe('grep:cmd -c:opt ERROR:arg web.log:arg >:redir n.txt:arg');
  expect(kinds('sudo apt install tree')).toBe('sudo:cmd apt:cmd install:arg tree:arg');
  expect(kinds('NAME=kaan echo $NAME')).toBe('NAME=kaan:var echo:cmd $NAME:var');
  expect(kinds('frob -x')).toBe('frob:unknown -x:opt');
});

it('explains grouped short options one by one', () => {
  const p = explainLine('ls -la')[1];
  expect(p.info.en).toContain('`-l`');
  expect(p.info.en).toContain('`-a`');
});

it('every dictionary text is short and has both languages', () => {
  for (const [n, c] of Object.entries(DICT)) {
    for (const x of [c.d, ...Object.values(c.o ?? {})]) {
      expect(x.tr && x.en, n).toBeTruthy();
      expect(x.en.split(' ').length, `${n}: ${x.en}`).toBeLessThanOrEqual(20);
    }
  }
});
