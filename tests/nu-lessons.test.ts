// Every Nushell lesson: type steps and task solutions must work in the Nushell engine.
import { describe, it, expect } from 'vitest';
import { NU } from '../src/lessons/nu';
import { NuShell } from '../src/nu/shell';
import { createFs, addSampleFiles, homeOf, createShell } from '../src/shell/setup';
import { ExitSignal, type ExecRecord } from '../src/shell/shell';
import type { CheckCtx } from '../src/lessons/types';
import { tx, setLang } from '../src/i18n';
import { testHost } from './helpers';

// steps that show an error on purpose
const EXPECTED_ERR = /^(cd yok|"armut" \| save notlar\/meyve\.txt|\$x = 6|mkdir a && cd a)$/;

describe('nu lessons', () => {
  for (const m of NU)
    for (const l of m.lessons)
      it(`${l.id} ${tx(l.title)}`, async () => {
        setLang('en');
        const spec = { os: 'linux' as const, user: 'kaan', unix: 'nu' as const };
        const fs = createFs(spec);
        addSampleFiles(fs, spec);
        const home = homeOf(spec);
        l.setup?.(fs, home, 'linux');
        const sh = createShell(spec, testHost(), fs) as NuShell;
        expect(sh).toBeInstanceOf(NuShell);
        if (l.cwd) sh.cwd = `${home}/${l.cwd}`;
        let out = '';
        sh.write = (s) => (out += s);
        const runs: ExecRecord[] = [];
        sh.onExec.push((r) => runs.push(r));
        const run = async (c: string) => {
          try {
            await sh.run(c);
          } catch (e) {
            if (!(e instanceof ExitSignal)) throw e;
            throw e;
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
            expect(out, s.cmd).not.toMatch(/internal/);
          } else if (s.kind === 'task') {
            runs.length = 0;
            out = '';
            for (const part of s.solution.split('\n')) await run(part);
            expect(s.check(ctx()), `${s.solution}\n${out}`).toBe(true);
          }
        }
      });
});
