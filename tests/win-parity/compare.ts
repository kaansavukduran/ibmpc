// Compare the simulator with real Windows output collected by collect.ps1.
// Usage: npx vite-node tests/win-parity/compare.ts tests/win-parity/golden.json [filter]
// tests/win-parity.test.ts runs the same check on every test run.
import { readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createFs, addSampleFiles, createShell } from '../../src/shell/setup';
import { PwshShell, stripAnsi } from '../../src/pwsh/shell';

export function loadRuns(file: string) {
  return JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
}
let info: { computer: string; user: string } = { computer: '', user: '' };

// older runs put a $PSStyle line before every 5.1 command: undo its shift
const PREFIX = "$PSStyle.OutputRendering='PlainText' 2>$null; ";
function unprefix(s: string) {
  if (!s.includes('+ ' + PREFIX)) return s;
  const n = PREFIX.length;
  return s
    .replace(/char:(\d+)/g, (_, c) => `char:${Math.max(1, +c - n)}`)
    .split('+ ' + PREFIX).join('+ ')
    .replace(/^\+ {2,}(?=~)/gm, (m) => '+ ' + ' '.repeat(Math.max(0, m.length - 2 - n)))
    .replace(/^\n/, '');
}

function norm(s: string, dir: string) {
  // older runs set $PSStyle, which 5.1 does not have: drop that error first
  const clean = stripAnsi(s).replace(/\r\n/g, '\n').replace(/The property 'OutputRendering' cannot be found[\s\S]*?PropertyNotFound\n ?\n?/g, '');
  // old runs: the removed 5.1 $PSStyle error left its blank line before the next error
  return unprefix(clean).replace(/^\n(?=\S+ : )/, '')
    .split(dir).join('C:\\Users\\kaan')
    .replace(new RegExp(info.computer, 'gi'), 'DESKTOP-KADIKOY')
    .replace(new RegExp('\\b' + info.user + '\\b', 'gi'), 'kaan')
    .split('\n').map((l) => l.trimEnd()).join('\n')
    // new items get the runner's clock: show every time as the fixed stamp
    .replace(/\b\d{1,2}:\d{2} (AM|PM)\b/g, '7:33 AM')
    .replace(/\n+$/, '');
}

/** real differences the simulator does not copy on purpose */
const KNOWN: [string, RegExp, string][] = [
  // 5.1 reads UTF-8 files without a BOM as ANSI (mojibake); the lessons use 7-style text
  ['5', /^Get-Content Documents\\notes\.txt/, 'utf8-no-bom'],
  // the runner has no local help files
  ['*', /^(Get-Help|help)\b/, 'no-help-files'],
  // PS7 hashtable order is not fixed
  ['7', /^@\{/, 'hashtable-order'],
  // the runner is an admin with policy RemoteSigned; the simulator is a new home PC
  ['*', /ExecutionPolicy|\.\\hi\.ps1/, 'runner-policy'],
  // powershell.exe started from pwsh inherits its PATH and module path (old runs)
  ['5', /^\$env:Path|^Get-Command Get-|^Get-Command -Verb/, 'inherited-env'],
];

async function sim(flavor: '7' | '5', cmd: string) {
  const spec = { os: 'windows' as const, user: 'kaan', ps: flavor };
  const fs = createFs(spec);
  addSampleFiles(fs, spec);
  // the same home folder and times as collect.ps1 makes on the runner
  const home = '/Users/kaan';
  for (const n of ['Contacts', 'Favorites', 'Links', 'OneDrive', 'Saved Games', 'Searches', 'AppData', 'NTUSER.DAT']) fs.remove(`${home}/${n}`, true);
  const stamp = new Date(2026, 11, 9, 7, 33, 0).getTime();
  const walk = (n: any) => {
    n.mtime = stamp;
    if (n.children) for (const c of n.children.values()) walk(c);
  };
  walk(fs.root);
  fs.now = () => stamp;
  const sh = createShell(spec, { readLine: async () => null, pager: async () => {}, clear: () => {}, cols: () => 120, rows: () => 30 }, fs) as PwshShell;
  (sh as any).plainHome = true;
  let out = '';
  sh.write = (s) => (out += s);
  await sh.run(cmd);
  return out;
}

export async function comparePs(data: any, filter?: string) {
  info = data.info;
  let same = 0;
  const diffs: string[] = [];
  const skipped: string[] = [];
  for (const r of data.results) {
    if (r.shell === 'cmd') continue;
    if (filter && !r.cmd.includes(filter)) continue;
    const known = KNOWN.find(([f, re]) => (f === '*' || f === r.shell) && re.test(r.cmd));
    if (known) {
      skipped.push(`${r.shell} ${r.cmd} (${known[2]})`);
      continue;
    }
    const real = norm((r.out ?? '') + (r.err ?? ''), r.dir);
    // -NonInteractive hides suggestions and mandatory-parameter prompts
    const mine = norm(await sim(r.shell, r.cmd), '\u0000')
      .replace(/\n*Suggestion \[3,General\][\s\S]*?\n\.\\\S+/, '')
      .replace(/^\ncmdlet \S+ at command pipeline position 1\nSupply values for the following parameters:\n/, '');
    if (real === mine) same++;
    else diffs.push(`=== [${r.shell}] ${r.cmd}\n--- real\n${real}\n--- sim\n${mine}\n`);
  }
  return { same, diffs, skipped };
}

// run as a script (vite-node), not when a test imports it
if (!process.env.VITEST) {
  const [file, filter] = process.argv.slice(2);
  const data = loadRuns(file);
  comparePs(data, filter).then(({ same, diffs, skipped }) => {
    const out = process.env.DIFF_OUT ?? join(tmpdir(), 'win-diff.txt');
    writeFileSync(out, diffs.join('\n'));
    console.log(`info ${JSON.stringify(data.info)}\nsame ${same} differ ${diffs.length} known ${skipped.length}\ndiffs: ${out}`);
  });
}
