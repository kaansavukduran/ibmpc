// The level test of the onboarding: six questions per shell family, a valid answer each.
import { describe, it, expect } from 'vitest';
import { testFor, levelOf } from '../src/ui/leveltest';

describe('level test', () => {
  for (const f of ['unix', 'ps', 'cmd'] as const)
    it(`${f}: six questions with a valid answer`, () => {
      const qs = testFor(f);
      expect(qs).toHaveLength(6);
      for (const q of qs) {
        expect(q.options.length).toBeGreaterThanOrEqual(3);
        expect(q.answer).toBeGreaterThanOrEqual(0);
        expect(q.answer).toBeLessThan(q.options.length);
        for (const o of q.options) expect(o.tr && o.en).toBeTruthy();
      }
    });
  it('maps the score to a level', () => {
    expect([0, 1, 2, 3, 4, 5, 6].map(levelOf)).toEqual([0, 0, 0, 1, 1, 2, 2]);
  });
});
