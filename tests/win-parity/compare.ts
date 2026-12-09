// Compare the simulator with real Windows output collected by collect.ps1.
// Usage: npx tsx tests/win-parity/compare.ts path/to/win-parity.json [filter]
import { readFileSync, writeFileSync } from 'node:fs';
import { createFs, addSampleFiles, createShell } from '../../src/shell/setup';
import { PwshShell, stripAnsi } from '../../src/pwsh/shell';

const [file, filter] = process.argv.slice(2);
const data = JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
const { info } = data;

function norm(s: string, dir: string) {
  return stripAnsi(s)
    .replace(/\r\n/g, '\n')
    .split(dir).join('C:\\Users\\kaan')
    .replace(new RegExp(info.computer, 'gi'), 'DESKTOP-KADIKOY')
    .replace(new RegExp('\\b' + info.user + '\\b', 'gi'), 'kaan')
    .split('\n').map((l) => l.trimEnd()).join('\n')
    .replace(/\n+$/, '');
}

async function sim(flavor: '7' | '5', cmd: string) {
  const spec = { os: 'windows' as const, user: 'kaan', ps: flavor };
  const fs = createFs(spec);
  addSampleFiles(fs, spec);
  fs.now = () => new Date(2026, 11, 9, 7, 33, 0).getTime();
  const sh = createShell(spec, { readLine: async () => null, pager: async () => {}, clear: () => {}, cols: () => 120, rows: () => 30 }, fs) as PwshShell;
  let out = '';
  sh.write = (s) => (out += s);
  await sh.run(cmd);
  return out;
}

(async () => {
  let same = 0;
  const diffs: string[] = [];
  for (const r of data.results) {
    if (r.shell === 'cmd') continue;
    if (filter && !r.cmd.includes(filter)) continue;
    const real = norm((r.out ?? '') + (r.err ?? ''), r.dir);
    const mine = norm(await sim(r.shell, r.cmd), '\u0000');
    if (real === mine) same++;
    else diffs.push(`=== [${r.shell}] ${r.cmd}\n--- real\n${real}\n--- sim\n${mine}\n`);
  }
  writeFileSync('/tmp/claude-0/s/571400889753/scratchpad/win-diff.txt', diffs.join('\n'));
  console.log(`info ${JSON.stringify(info)}\nsame ${same} differ ${diffs.length}`);
})();
