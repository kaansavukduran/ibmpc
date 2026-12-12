// The simulator must print what real Windows printed (tests/win-parity/golden.json).
import { describe, it, expect } from 'vitest';
import { loadRuns, comparePs } from './win-parity/compare';


describe('PowerShell and cmd parity with real Windows output', () => {
  it('matches every collected case that is not a known difference', async () => {
    const { same, diffs } = await comparePs(loadRuns('src/apps/terminal/tests/win-parity/golden.json'));
    expect(diffs).toEqual([]);
    expect(same).toBeGreaterThan(100);
  }, 60000);
});

describe('Windows listing clocks', () => {
  it('accepts a later day and a two-digit hour only for the new items and parent folder', async () => {
    const { info, results } = loadRuns('src/apps/terminal/tests/win-parity/golden.json');
    const runs = results.filter((r: { cmd: string }) => /^New-Item |^dir$/.test(r.cmd));
    for (const row of runs) {
      row.out = row.cmd === 'dir'
        ? row.out.replace(/^\d{2}\/\d{2}\/\d{4}  \d\d:\d\d [AP]M(?= +<DIR> +\.\.\r?$)/m, '01/22/2027  11:39 PM')
        : row.out.replace(/ +\d{1,2}\/\d{1,2}\/\d{4} +\d{1,2}:\d{2} [AP]M/,
          (stamp: string) => '12/22/2027  11:39 PM'.padStart(stamp.length));
      expect(row.out).toContain('11:39 PM');
    }
    expect(await comparePs({ info, results: runs })).toMatchObject({ same: 5, diffs: [], skipped: [] });
    for (const row of runs) {
      row.out = row.cmd === 'dir'
        ? row.out.replace('12/09/2026', '01/22/2027')
        : row.out.replace('11:39 PM', ' 11:39 PM');
    }
    expect((await comparePs({ info, results: runs })).diffs).toHaveLength(5);
  });
});
