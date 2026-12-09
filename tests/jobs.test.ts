// job control: cmd &, jobs, fg, bg, kill %1, Ctrl+Z (suspend)
import { describe, it, expect } from 'vitest';
import { createFs, addSampleFiles, createShell } from '../src/shell/setup';
import { Shell } from '../src/shell/shell';
import { testHost } from './helpers';

function make(os: 'linux' | 'macos' = 'linux') {
  const spec = { os, user: 'kaan' };
  const fs = createFs(spec);
  addSampleFiles(fs, spec);
  const sh = createShell(spec, testHost(), fs) as Shell;
  let out = '';
  sh.write = (s) => (out += s);
  const run = async (c: string) => {
    out = '';
    const code = await sh.run(c);
    return { out, code };
  };
  return { sh, run };
}

describe('job control (bash)', () => {
  it('a background sleep is listed, then reported once as Done', async () => {
    const { sh, run } = make();
    const r = await run('sleep 0.2 &');
    expect(r.out).toMatch(/^\[1\] \d+\n$/);
    expect((await run('jobs')).out).toBe('[1]+  Running                 sleep 0.2 &\n');
    expect((await run('ps')).out).toContain(' sleep\n');
    await new Promise((res) => setTimeout(res, 300));
    expect(sh.jobNotices()).toBe('[1]+  Done                    sleep 0.2\n');
    expect(sh.jobNotices()).toBe('');
  });

  it('kill %1 ends a job; fg and bg without a job', async () => {
    const { sh, run } = make();
    await run('sleep 50 &');
    await run('sleep 60 &');
    expect((await run('jobs')).out).toBe('[1]-  Running                 sleep 50 &\n[2]+  Running                 sleep 60 &\n');
    expect((await run('kill %1')).code).toBe(0);
    expect(sh.jobNotices()).toBe('[1]-  Terminated              sleep 50\n');
    await run('kill %2');
    sh.jobNotices();
    expect((await run('fg')).out).toBe('bash: fg: current: no such job\n');
    expect((await run('kill %7')).out).toBe('bash: kill: %7: no such job\n');
  });

  it('Ctrl+Z stops the foreground sleep; bg and fg continue it', async () => {
    const { sh, run } = make();
    const p = run('sleep 30');
    setTimeout(() => sh.suspend(), 60);
    const r = await p;
    expect(r.code).toBe(148);
    expect(r.out).toBe('\n[1]+  Stopped                 sleep 30\n');
    expect((await run('jobs')).out).toBe('[1]+  Stopped                 sleep 30\n');
    expect((await run('bg')).out).toBe('[1]+ sleep 30 &\n');
    const f = run('fg %1');
    setTimeout(() => sh.interrupt(), 60);
    expect((await f).out).toBe('sleep 30\n');
    expect(sh.jobs).toEqual([]);
  });
});

describe('job control (zsh)', () => {
  it('zsh words', async () => {
    const { run } = make('macos');
    await run('sleep 40 &');
    expect((await run('jobs')).out).toBe('[1]  + running    sleep 40\n');
    expect((await run('fg %3')).out).toBe('fg: %3: no such job\n');
  });
});
