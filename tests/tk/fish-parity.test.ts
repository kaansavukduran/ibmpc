// Parity tests for the fish engine: the same command runs in the real fish 3.7 and in the simulator.
// Only cases where `fish -c` prints the same as the interactive shell are here.
import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, mkdirSync, existsSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createShell } from '../../src/apps/terminal/src/shell/setup';
import { testHost } from './helpers';

const FILES: Record<string, string> = {
  'a.txt': 'apple\nbanana\n',
  'b.md': '# title\n',
  'dir1/inner.txt': 'hello world\n',
  'dir1/sub/deep.txt': 'deep\n',
};

export const FISH_CASES: string[] = [
  'echo hello world',
  'function selam; echo "Merhaba $argv"; if true; echo a; end; end; functions selam',
  'cd dir1/sub; ..; pwd | string replace -r ".*/" ""',
  'dir1/; pwd | string replace -r ".*/" ""',
  'echo $status',
  'false; echo $status',
  'set x 1 2 3; echo $x[2]; count $x',
  'set x a b c; echo $x[-1] $x[2..3] $x[1..-1]',
  'set x a b; echo pre$x',
  'set e; echo pre$e"q" end',
  'set x a b; echo "$x"',
  'export A=1; echo $A',
  'echo $(echo hi) (echo yo)',
  'echo (printf "a\\nb\\n")x',
  'set -l v (printf "1\\n2\\n"); count $v',
  'echo {a,b}{1,2}',
  'echo a{x,y}b',
  'echo "~" ~x; test ~ = $HOME; echo $status',
  'echo "a\\$b" \'x\\ny\' a\\ b',
  'echo -e "x\\ty"',
  'echo "x\\ty"',
  'echo -n hi; echo',
  'echo -s a b c',
  'math 2 + 3 \\* 4',
  'math 10 / 4',
  'math 10 / 3',
  'math -s0 10 / 3',
  'math 2 ^ 10',
  'math "5 * 2"',
  'math 7 % 3',
  'math "round(2.5)"',
  'math 3 + 4.5',
  'math "sqrt(16)"',
  'string upper abc',
  'string lower ABC',
  'string length hello',
  'string length a bb ccc',
  'string replace a b banana',
  'string replace -a a b banana',
  'string replace -r "(\\w+)@(\\w+)" "$2 at $1" user@host',
  'string split , a,b,c',
  'string split -m1 / a/b/c',
  'string join - a b c',
  'echo hello | string sub -l 3',
  'string sub -s 2 -l 2 hello',
  'string trim "  x  "',
  'string repeat -n 3 ab',
  'string match "*.txt" a.txt b.md',
  'string match -r "[0-9]+" abc123',
  'string match -q x abc; echo $status',
  'echo "a b" | string split " "',
  'for i in 1 2 3; echo $i; end',
  'for f in *.txt; echo file $f; end',
  'for f in *.none; echo $f; end; echo done',
  'set files *.none; count $files',
  'count *',
  'echo **.txt',
  'function f; echo arg $argv[1] n=(count $argv); end; f z y',
  'function g; return 3; end; g; echo $status',
  'switch a.txt; case "*.txt"; echo t; case "*"; echo o; end',
  'switch x; case a b; echo ab; case x y; echo xy; end',
  'if test -f a.txt; echo var; else; echo yok; end',
  'if false; echo a; else if true; echo b; else; echo c; end',
  'test 1 -eq 1; and echo ok; or echo no',
  'not true; echo $status',
  'not false; and echo yes',
  'true && echo and; false || echo or',
  'begin; echo a; echo b; end | sort -r',
  'while false; end; echo $status',
  'set n 0; while test $n -lt 3; set n (math $n + 1); echo $n; end',
  'for i in 1 2 3 4; if test $i = 3; break; end; echo $i; end',
  'for i in 1 2 3; if test $i = 2; continue; end; echo $i; end',
  'set -q nope; echo $status',
  'set -q HOME; echo $status',
  'echo $nope',
  'echo "$nope"x',
  'set -e x; echo $x',
  'contains b a b c; echo $status',
  'contains -i b a b c',
  'echo a b | read -l p q; echo $q',
  'abbr -a gs git status; abbr',
  'type -t ls cd echo',
  'type echo',
  'type -p cat',
  'type foo',
  'status',
  'status is-login; echo $status',
  'command -v ls',
  'echo $$',
  'echo $?',
  'echo $#',
  'echo $@',
  'echo ${HOME}',
  'end',
  'else',
  'case a',
  'echo a | end',
  'for i in 1 2; do echo $i; done',
  'echo *.xyz',
  'ls *.xyz',
  'math 5 / 0',
  'math abc',
  'echo a > dir1',
  'cat < nope',
  'echo x >? a.txt',
  'printf "%s-%s\\n" a b c',
  'echo a >&2',
  'echo b 2>/dev/null >&2; echo c',
  'ls dir1',
  'cat a.txt | string upper',
  'set -x E 1; env | grep -c "^E=1"',
  'set y 1; set -a y 2; set -p y 0; echo $y',
  'set z a b c; set z[2] B; echo $z',
  'echo (count a b) (math 1 + 1)',
  'random 1 1',
  'string upper (echo a; echo b)',
  'echo $PWD | string replace $HOME "~"',
  'cd dir1; and pwd | string match -q "*dir1"; echo $status',
  'exit 4',
];

const realFish = existsSync('/usr/bin/fish') && process.platform === 'linux';

function runReal(cmd: string): string {
  const dir = mkdtempSync(join(tmpdir(), 'tk-fish-'));
  for (const [p, c] of Object.entries(FILES)) {
    const full = join(dir, p);
    mkdirSync(join(full, '..'), { recursive: true });
    writeFileSync(full, c);
  }
  try {
    return execFileSync('/bin/sh', ['-c', 'fish --no-config -c "$1" 2>&1', 'x', `${cmd}\necho "[$status]"`], {
      cwd: realpathSync(dir),
      env: { PATH: '/usr/bin:/bin', HOME: realpathSync(dir), LANG: 'C.UTF-8', LC_ALL: 'C.UTF-8', TERM: 'dumb' },
      encoding: 'utf8',
    });
  } catch (e: any) {
    return String(e.stdout ?? '') + `{${e.status}}`;
  }
}

async function runSim(cmd: string): Promise<string> {
  const sh = createShell({ os: 'linux', user: 'kaan', unix: 'fish' }, testHost()) as any;
  const home = sh.opt.home;
  for (const d of ['Desktop', 'Documents', 'Downloads', 'Music', 'Pictures', 'Public', 'Templates', 'Videos']) sh.fs.remove(`${home}/${d}`, true);
  for (const d of ['.bashrc', '.profile', '.bash_logout']) sh.fs.remove(`${home}/${d}`);
  for (const [p, c] of Object.entries(FILES)) {
    const full = `${home}/${p}`;
    sh.fs.mkdir(full.slice(0, full.lastIndexOf('/')), true);
    sh.fs.writeFile(full, c);
  }
  let out = '';
  const r = await sh.runC(`${cmd}\necho "[$status]"`, (s: string) => (out += s));
  if (r !== null) out += `{${r}}`;
  return out;
}

describe.skipIf(!realFish)('parity with fish 3.7', () => {
  for (const c of FISH_CASES) {
    it(c, async () => {
      const real = runReal(c);
      const sim = await runSim(c);
      expect(sim, `\nREAL ${JSON.stringify(real)}\nSIM  ${JSON.stringify(sim)}\n`).toBe(real);
    });
  }
});
