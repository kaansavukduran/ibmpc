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
