// Parity tests for sh mode: the same command runs in the real dash (/bin/sh on Ubuntu) and in the simulator.
import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, mkdirSync, existsSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createShell } from '../../src/apps/terminal/src/shell/setup';
import { parse } from '../../src/apps/terminal/src/shell/parser';
import { testHost } from './helpers';

const FILES: Record<string, string> = {
  'a.txt': 'apple\nbanana\n',
  'dir1/inner.txt': 'hello world\n',
  'run.sh': 'echo start\nfoo\necho "arg=$1"\n',
};

export const SH_CASES: string[] = [
  'foo',
  './nope',
  'cat nope',
  'echo x > dir1',
  'echo x > q/w',
  'cat < nope',
  'cd nope',
  'cd a.txt',
  'cd a b',
  'cd dir1 && pwd | grep -c dir1',
  'echo {a,b}',
  'echo -e "a\\tb"',
  'echo "a\\nb"',
  'echo -n hi',
  'echo "x\\c"; echo y',
  'source x',
  '[[ 1 ]]',
  '[ a == a ]',
  '[ a = a ] && echo y',
  'test 1 -eq 1; echo $?',
  'x=abc; echo ${x//a/b}',
  'x=abc; echo ${#x}',
  'echo $RANDOM.$SECONDS.$UID.',
  'echo $0',
  'type cd ls nope',
  'type echo',
  'history',
  'a=(1 2)',
  'if true; then',
  'fi',
  'echo a; foo; echo b',
  'echo a\nfoo\necho b\nbar',
  'printf "%s\\n" a b',
  'f() { echo in $1; }; f z',
  'exit 3',
  'echo $((2+3))',
  'let x=1',
  'declare x=1',
  'echo $BASH_VERSION.',
  'for i in 1 2; do echo $i; done',
  'while',
  'echo `echo hi`',
  'help',
  'unset nope; echo ok',
  'shift 3',
  'chmod -x a.txt; ./a.txt',
  'sh run.sh one',
  'chmod +x run.sh; ./run.sh two',
  'ls nope',
  'echo *.txt',
  'echo nomatch*',
  'v="a b"; for w in $v; do echo [$w]; done',
  'unset Q; echo ${Q:-default}',
  'x=1; [ $x -gt 0 ] && echo pos || echo neg',
  'if [ -f a.txt ]; then echo file; else echo none; fi',
  'if [ -d a.txt ]; then echo dir; fi; echo $?',
  'x=b; case $x in a) echo A;; b|c) echo BC;; *) echo other;; esac',
  'case z in\na) echo a\n;;\n*) echo star\nesac',
  'case a.txt in *.txt) echo text;; esac',
  'case x in esac; echo ok',
  'case x in a) echo',
  'esac',
  'f() { case $1 in -h) echo help;; *) echo "arg $1";; esac; }; f -h; f q',
  'echo ${x:=set}; echo $x',
  'x=file.tar.gz; echo ${x%.*} ${x%%.*} ${x#*.} ${x##*.}',
  'unset y; echo ${y:+alt}.; y=1; echo ${y:+alt}',
  'set -- a b c; echo $# $1; shift; echo $@',
  'printf "%5s|%-4s|%03d\n" ab cd 7',
  'echo $(( 7 / 2 )) $(( 7 % 3 ))',
  'x=5; [ "$x" -lt 10 ] && echo small',
  '[ abc -eq 1 ]',
  'cd; pwd | grep -c /',
  'set -- "a b" c; for f in "$@"; do echo [$f]; done',
  'f() { for x in "$@"; do echo "<$x>"; done; }; f 1 "2 3"',
];

const realSh = existsSync('/usr/bin/dash') && process.platform === 'linux';

function runReal(cmd: string): string {
  const dir = mkdtempSync(join(tmpdir(), 'tk-sh-'));
  for (const [p, c] of Object.entries(FILES)) {
    const full = join(dir, p);
    mkdirSync(join(full, '..'), { recursive: true });
    writeFileSync(full, c);
  }
  try {
    return execFileSync('/bin/sh', ['-c', cmd + '\necho "[$?]"'], {
      cwd: realpathSync(dir),
      env: { PATH: '/usr/bin:/bin', HOME: dir, LANG: 'C.UTF-8', LC_ALL: 'C.UTF-8' },
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).toString();
  } catch (e: any) {
    // exit or a fatal error ended the shell: no [$?] line
    return String(e.stdout ?? '') + `{${e.status}}`;
  }
}

/** real stderr goes to a separate pipe, so join out + err the same way for both */
function runRealJoined(cmd: string): string {
  const dir = mkdtempSync(join(tmpdir(), 'tk-sh-'));
  for (const [p, c] of Object.entries(FILES)) {
    const full = join(dir, p);
    mkdirSync(join(full, '..'), { recursive: true });
    writeFileSync(full, c);
  }
  try {
    // the inner shell is started as "sh" so that $0 and the error prefix are "sh"
    return execFileSync('/bin/sh', ['-c', 'sh -c "$1" 2>&1', 'x', `${cmd}\necho "[$?]"`], {
      cwd: realpathSync(dir),
      env: { PATH: '/usr/bin:/bin', HOME: dir, LANG: 'C.UTF-8', LC_ALL: 'C.UTF-8' },
      encoding: 'utf8',
    });
  } catch (e: any) {
    return String(e.stdout ?? '') + `{${e.status}}`;
  }
}
void runReal;

async function runSim(cmd: string): Promise<string> {
  const sh = createShell({ os: 'linux', user: 'kaan', unix: 'sh' }, testHost()) as any;
  sh.aliases.clear();
  const home = sh.opt.home;
  for (const d of ['Desktop', 'Documents', 'Downloads', 'Music', 'Pictures', 'Public', 'Templates', 'Videos']) sh.fs.remove(`${home}/${d}`, true);
  for (const [p, c] of Object.entries(FILES)) {
    const full = `${home}/${p}`;
    sh.fs.mkdir(full.slice(0, full.lastIndexOf('/')), true);
    sh.fs.writeFile(full, c);
  }
  let out = '';
  const r = await sh.runC(cmd + '\necho "[$?]"', (s: string) => (out += s));
  if (r !== null) out += `{${r}}`;
  return out;
}

describe.skipIf(!realSh)('parity with dash (/bin/sh)', () => {
  for (const c of SH_CASES) {
    it(c, async () => {
      const real = runRealJoined(c);
      const sim = await runSim(c);
      expect(sim, `\nREAL ${JSON.stringify(real)}\nSIM  ${JSON.stringify(sim)}\n`).toBe(real);
    });
  }
});
void parse;
