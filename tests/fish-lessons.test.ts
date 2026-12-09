// Every fish lesson: type steps and task solutions must work in the fish engine.
import { describe, it, expect } from 'vitest';
import { FISH } from '../src/lessons/fish';
import { FishShell } from '../src/fish/shell';
import { abbrAt } from '../src/fish/interactive';
import { createFs, addSampleFiles, homeOf, createShell } from '../src/shell/setup';
import { ExitSignal, type ExecRecord } from '../src/shell/shell';
import type { CheckCtx } from '../src/lessons/types';
import { tx, setLang } from '../src/i18n';
import { testHost } from './helpers';

// steps that show an error on purpose
const EXPECTED_ERR = /^(ls \*\.xyz|sehir=Ankara|echo \$\?|false)$/;

describe('fish lessons', () => {
  for (const m of FISH)
    for (const l of m.lessons)
      it(`${l.id} ${tx(l.title)}`, async () => {
        setLang('en');
        const spec = { os: 'linux' as const, user: 'kaan', unix: 'fish' as const };
        const fs = createFs(spec);
        addSampleFiles(fs, spec);
        const home = homeOf(spec);
        l.setup?.(fs, home, 'linux');
        const sh = createShell(spec, testHost(), fs) as FishShell;
        expect(sh).toBeInstanceOf(FishShell);
        if (l.cwd) sh.cwd = `${home}/${l.cwd}`;
        let out = '';
        sh.write = (s) => (out += s);
        const runs: ExecRecord[] = [];
        sh.onExec.push((r) => runs.push(r));
        const run = async (c: string) => {
          // the line editor expands abbreviations before the line runs
          const a = abbrAt(sh, c);
          if (a) c = c.slice(0, a.start) + a.text;
          try {
            await sh.run(c);
          } catch (e) {
            if (!(e instanceof ExitSignal)) throw e;
            expect(sh.leave(), 'exit left the outer shell').toBe(true);
          }
        };
        const ctx = (): CheckCtx => ({
          sh,
          last: runs[runs.length - 1] ?? null,
          runs,
          keys: [],
          home,
          os: 'linux',
          cwd: sh.cwd,
          exists: (p) => !!sh.fs.lookup(sh.abs(p.startsWith('/') ? p : `${home}/${p}`)),
          isDir: (p) => sh.fs.lookup(sh.abs(p.startsWith('/') ? p : `${home}/${p}`))?.type === 'dir',
          read: (p) => {
            try {
              return sh.fs.readFile(sh.abs(p.startsWith('/') ? p : `${home}/${p}`));
            } catch {
              return null;
            }
          },
        });
        for (const s of l.steps) {
          if (s.kind === 'type' || s.kind === 'demo') {
            runs.length = 0;
            out = '';
            await run(s.cmd);
            if (!EXPECTED_ERR.test(s.cmd) && s.cmd !== 'exit') expect(runs[0]?.code, `${s.cmd}\n${out}`).toBe(0);
            expect(out, s.cmd).not.toMatch(/internal error/);
          } else if (s.kind === 'task') {
            runs.length = 0;
            out = '';
            for (const part of s.solution.split('\n')) await run(part);
            expect(s.check(ctx()), `${s.solution}\n${out}`).toBe(true);
          }
        }
      });
});
