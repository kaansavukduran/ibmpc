// Practice lessons: their tasks build on each other, so the solutions run in order from the
// start of the lesson, and each task must pass after its own solution.
import { it, expect } from 'vitest';
import { modulesFor, loadAllLessons } from '../src/lessons/curriculum';
import { fill } from '../src/lessons/engine';
import { createFs, addSampleFiles, homeOf, createShell, hostName, type SystemSpec } from '../src/shell/setup';
import type { ExecRecord } from '../src/shell/shell';
import type { CheckCtx } from '../src/lessons/types';
import { testHost } from './helpers';

const SPECS: [string, Omit<SystemSpec, 'user'>][] = [
  ['linux', { os: 'linux' }], ['macos', { os: 'macos' }], ['sh', { os: 'linux', unix: 'sh' }], ['fish', { os: 'linux', unix: 'fish' }], ['nu', { os: 'linux', unix: 'nu' }], ['gitbash', { os: 'linux', unix: 'gitbash' }], ['freebsd', { os: 'linux', unix: 'freebsd' }], ['tcsh', { os: 'linux', unix: 'tcsh' }], ['openbsd', { os: 'linux', unix: 'openbsd' }], ['alpine', { os: 'linux', unix: 'alpine' }], ['windows', { os: 'windows', ps: '7' }], ['cmd', { os: 'windows', ps: 'cmd' }],
  ['wsl', { os: 'linux', unix: 'wsl' }], ['arch', { os: 'linux', unix: 'arch' }], ['fedora', { os: 'linux', unix: 'fedora' }],
] as any;

it('every practice lesson works when its tasks are done in order', async () => {
  await loadAllLessons();
  let n = 0;
  for (const [track, sp] of SPECS) {
    const spec = { ...sp, user: 'kaan' } as SystemSpec;
    for (const m of modulesFor(track as any)) for (const lesson of m.lessons) {
      if (!lesson.challenge) continue;
      n++;
      const fs = createFs(spec);
      addSampleFiles(fs, spec);
      const home = homeOf(spec);
      lesson.setup?.(fs, home, spec.os);
      const sh: any = createShell(spec, { ...testHost(), cols: () => 120, readLine: async () => 'y' } as any, fs);
      if (lesson.cwd) sh.cwd = `${home}/${lesson.cwd}`;
      sh.write = () => {};
      const vars = { user: 'kaan', host: hostName(spec.os, spec.unix), home, os: spec.os };
      for (const [i, step] of lesson.steps.entries()) {
        if (step.kind !== 'task') continue;
        const runs: ExecRecord[] = [];
        const hook = (r: ExecRecord) => runs.push(r);
        sh.onExec.push(hook);
        for (const part of fill(step.solution, vars).split('\n')) await sh.run(part);
        sh.onExec = sh.onExec.filter((f: any) => f !== hook);
        const abs = (p: string) => sh.abs(p.startsWith('/') ? p : `${home}/${p}`);
        const ctx: CheckCtx = {
          sh, last: runs[runs.length - 1] ?? null, runs, keys: [], home, os: spec.os, cwd: sh.cwd,
          exists: (p) => !!sh.fs.lookup(abs(p)),
          isDir: (p) => sh.fs.lookup(abs(p))?.type === 'dir',
          read: (p) => { try { return sh.fs.readFile(abs(p)); } catch { return null; } },
        };
        expect(step.check(ctx), `${track} ${lesson.id}:${i} ${JSON.stringify(runs.map((r) => [r.line, r.code, r.err.slice(0, 120)]))}`).toBe(true);
      }
    }
  }
  expect(n).toBeGreaterThanOrEqual(26);
});
