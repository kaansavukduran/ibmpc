// FreeBSD and tcsh paths: type steps and task solutions must work in their shells.
import { describe, it, expect } from 'vitest';
import { FREEBSD, TCSH } from '../src/lessons/bsd';
import { IncompleteInput } from '../src/shell/parser';
import { fill } from '../src/lessons/engine';
import { createFs, addSampleFiles, homeOf, createShell, hostName, type Unix } from '../src/shell/setup';
import { Shell, ExitSignal, type ExecRecord } from '../src/shell/shell';
import type { CheckCtx } from '../src/lessons/types';
import { tx, setLang } from '../src/i18n';
import { testHost } from './helpers';

// steps that show an error on purpose, or that need a terminal (pagers, editors)
const EXPECTED_ERR = /^(pkg install tree|x=5|echo \$yok)$/;

for (const unix of ['freebsd', 'tcsh'] as Unix[])
  describe(`${unix} lessons`, () => {
    for (const m of unix === 'freebsd' ? FREEBSD : TCSH)
      for (const l of m.lessons)
        it(`${l.id} ${tx(l.title)}`, async () => {
          setLang('en');
          const spec = { os: 'linux' as const, user: 'kaan', unix };
          const vars = { user: 'kaan', host: hostName('linux', unix), home: homeOf(spec), os: 'linux' as const };
          const fs = createFs(spec);
          addSampleFiles(fs, spec);
          const home = homeOf(spec);
          l.setup?.(fs, home, 'linux');
          const sh = createShell(spec, { ...testHost(), readLine: async (p: string) => (/password/.test(p) ? 'pw' : 'y') }, fs) as Shell;
          expect(sh.opt.env).toBe('freebsd');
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
              sh.leave();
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
              const cmd = fill(s.cmd, vars);
              runs.length = 0;
              out = '';
              await run(cmd);
              if (!EXPECTED_ERR.test(cmd)) expect(runs[0]?.code, `${cmd}\n${out}`).toBe(0);
            } else if (s.kind === 'task') {
              runs.length = 0;
              out = '';
              // lines are joined the way the terminal does: until the block is complete
              let buf = '';
              for (const part of fill(s.solution, vars).split('\n')) {
                buf = buf ? buf + '\n' + part : part;
                try {
                  sh.check(buf);
                } catch (e) {
                  if (e instanceof IncompleteInput) continue;
                }
                await run(buf);
                buf = '';
              }
              expect(s.check(ctx()), `${s.solution}\n${out}`).toBe(true);
            }
          }
        });
  });
