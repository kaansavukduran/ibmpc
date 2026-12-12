import { describe, it, expect } from 'vitest';
import { enroll, grade, dueItems, order, DAY, INTERVALS, cardKey, type ReviewState } from '../src/lessons/review';
import { modulesFor } from '../src/lessons/curriculum';
import { REVIEW_TASKS } from '../src/lessons/review-tasks';

const ALL = ['linux', 'macos', 'windows', 'cmd', 'sh', 'fish', 'nu', 'wsl', 'gitbash', 'arch', 'fedora', 'freebsd', 'tcsh', 'openbsd', 'alpine'] as const;

describe('spaced review', () => {
  const mods = modulesFor('linux');
  const withQuiz = mods.flatMap((m) => m.lessons).filter((l) => l.steps.some((s) => s.kind === 'quiz'));

  it('every path has questions for the review', () => {
    for (const tr of ['linux', 'macos', 'windows', 'cmd', 'sh', 'fish', 'nu', 'wsl', 'gitbash', 'arch', 'fedora', 'freebsd', 'tcsh', 'openbsd', 'alpine'] as const) {
      const n = modulesFor(tr).flatMap((m) => m.lessons).reduce((a, l) => a + l.steps.filter((s) => s.kind === 'quiz').length, 0);
      expect(n, tr).toBeGreaterThan(1);
    }
  });

  it('every lesson of every path has a question; answers point to an option', () => {
    for (const tr of ALL)
      for (const l of modulesFor(tr).flatMap((m) => m.lessons)) expect(l.steps.some((s) => s.kind === 'quiz'), `${tr} ${l.id}`).toBe(true);
    for (const tr of ALL)
      for (const l of modulesFor(tr).flatMap((m) => m.lessons))
        for (const s of l.steps) if (s.kind === 'quiz') expect(s.answer, l.id).toBeLessThan(s.options.length);
  });

  it('a finished lesson puts its quiz questions in box 0, due at the given time', () => {
    const st: ReviewState = {};
    const l = withQuiz[0];
    const n = enroll(st, 'linux', l, 1000);
    expect(n).toBe(l.steps.filter((s, i) => s.kind === 'quiz' || (s.kind === 'task' && REVIEW_TASKS.has(`${l.id}:${i}`))).length);
    for (const c of Object.values(st)) expect(c).toEqual({ b: 0, d: 1000 });
    // again: nothing changes
    expect(enroll(st, 'linux', l, 5000)).toBe(0);
  });

  it('right answers climb the boxes, a wrong answer goes back to box 0', () => {
    const st: ReviewState = {};
    const k = 'linux:x:1';
    let now = 0;
    for (let i = 1; i <= 6; i++) {
      grade(st, k, true, now);
      const b = Math.min(i, INTERVALS.length - 1);
      expect(st[k]).toEqual({ b, d: now + INTERVALS[b] * DAY });
      now = st[k].d;
    }
    grade(st, k, false, now);
    expect(st[k]).toEqual({ b: 0, d: now + DAY });
  });

  it('due questions: only this path, only due, oldest first, at most 10, unknown keys left out', () => {
    const st: ReviewState = {};
    withQuiz.forEach((l, i) => enroll(st, 'linux', l, i));
    enroll(st, 'macos', withQuiz[0], 0);
    st['linux:no-such-lesson:0'] = { b: 0, d: 0 };
    st[cardKey('linux', withQuiz[0].id, 0)] = { b: 0, d: 0 }; // step 0 is not a quiz
    const due = dueItems(st, 'linux', mods, 3);
    expect(due.length).toBeGreaterThan(0);
    expect(due.length).toBeLessThanOrEqual(10);
    for (const it of due) {
      expect(it.key.startsWith('linux:')).toBe(true);
      expect(st[it.key].d).toBeLessThanOrEqual(3);
      expect(it.step.kind).toBe(it.kind);
      if (it.kind === 'task') expect(REVIEW_TASKS.has(it.key.slice('linux:'.length))).toBe(true);
    }
    expect(dueItems(st, 'linux', mods, -1)).toEqual([]);
    const ds = dueItems(st, 'linux', mods, 1e9).map((i) => st[i.key].d);
    expect([...ds].sort((a, b) => a - b)).toEqual(ds);
  });

  it('tasks that work from the start of their lesson come back too', () => {
    const st: ReviewState = {};
    for (const l of mods.flatMap((m) => m.lessons)) enroll(st, 'linux', l, 0);
    const kinds = new Set(dueItems(st, 'linux', mods, 1, 1000).map((i) => i.kind));
    expect([...kinds].sort()).toEqual(['quiz', 'task']);
    // m2.l1: `mkdir proje` works from the start
    expect(REVIEW_TASKS.has('m2.l1:2')).toBe(true);
  });

  it('the option order is a fixed permutation and not always the same', () => {
    const a = order('linux:l1:3', 3);
    expect(order('linux:l1:3', 3)).toEqual(a);
    expect([...a].sort()).toEqual([0, 1, 2]);
    const firsts = new Set(Array.from({ length: 40 }, (_, i) => order(`linux:l${i}:2`, 3)[0]));
    expect(firsts.size).toBe(3);
  });
});

import { hardCount, HARD_WAIT } from '../src/lessons/review';
it('steps where the learner needed help come back sooner, also after an earlier enroll', () => {
  const lesson = { id: 'x', title: { tr: '', en: '' }, steps: [
    { kind: 'quiz', text: { tr: '', en: '' }, options: [], answer: 0, explain: { tr: '', en: '' } },
    { kind: 'quiz', text: { tr: '', en: '' }, options: [], answer: 0, explain: { tr: '', en: '' } },
    { kind: 'explain', text: { tr: '', en: '' } },
  ] } as any;
  const st: any = {};
  const now = 1_000_000;
  enroll(st, 'linux', lesson, now + DAY, new Set([1, 2]), now + HARD_WAIT);
  expect(st['linux:x:0'].d).toBe(now + DAY);
  expect(st['linux:x:1'].d).toBe(now + HARD_WAIT);
  expect(st['linux:x:2']).toBeUndefined();
  expect(hardCount(lesson, new Set([1, 2]))).toBe(1);
  // the lesson again: a card in a later box goes back to the first box when it was hard again
  st['linux:x:0'] = { b: 3, d: now + 30 * DAY };
  enroll(st, 'linux', lesson, now + DAY, new Set([0]), now + HARD_WAIT);
  expect(st['linux:x:0']).toEqual({ b: 0, d: now + HARD_WAIT });
});
