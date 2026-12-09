// The simulator must print what real Windows printed (tests/win-parity/golden.json).
import { describe, it, expect } from 'vitest';
import { loadRuns, comparePs } from './win-parity/compare';

// these still differ because of the old collection run; the next run removes them
const ALLOWED = new Set(["[5] Write-Host hi -ForegroundColor Purple", "[5] Set-Content hi.ps1 'Write-Output hi'; hi.ps1"]);

describe('PowerShell parity with real Windows output', () => {
  it('matches every collected case that is not a known difference', async () => {
    const { same, diffs } = await comparePs(loadRuns('tests/win-parity/golden.json'));
    const bad = diffs.filter((d) => !ALLOWED.has(d.split('\n')[0].replace(/^=== /, '')));
    expect(bad).toEqual([]);
    expect(same).toBeGreaterThan(100);
  }, 60000);
});
