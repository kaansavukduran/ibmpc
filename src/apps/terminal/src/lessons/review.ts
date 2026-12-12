// Spaced review (PLAN 3.2, step 6): the quiz questions and the tasks of finished lessons come back after some days.
// A task comes back only if it works from the start state of its lesson (see review-tasks.ts).
// Leitner boxes: a right answer moves the question to the next box (a longer wait);
// a wrong answer moves it back to the first box (tomorrow).
import type { Lesson, Module, Step } from './types';
import { REVIEW_TASKS } from './review-tasks';

export const DAY = 24 * 60 * 60 * 1000;
/** the wait in days after a right answer, by box */
export const INTERVALS = [1, 3, 7, 16, 35];
/** questions in one review */
export const PER_SESSION = 10;

/** box (0-4) and due time (ms) of one question */
export interface Card {
  b: number;
  d: number;
}
export type ReviewState = Record<string, Card>;

/** a question or a task: key = `${track}:${lessonId}:${stepIndex}` */
export type ReviewItem =
  | { key: string; lesson: Lesson; kind: 'quiz'; step: Extract<Step, { kind: 'quiz' }> }
  | { key: string; lesson: Lesson; kind: 'task'; step: Extract<Step, { kind: 'task' }> };

/** can this step come back in the review? */
export function reviewable(lesson: Lesson, i: number): boolean {
  const s = lesson.steps[i];
  return s?.kind === 'quiz' || (s?.kind === 'task' && REVIEW_TASKS.has(`${lesson.id}:${i}`));
}

export const cardKey = (track: string, lessonId: string, step: number) => `${track}:${lessonId}:${step}`;

/** a finished lesson: its questions and tasks start in the first box; `due` is the first time they come back.
 *  The steps in `hard` (the learner needed help) come back sooner, at `hardDue`, also when they were enrolled before. */
export function enroll(state: ReviewState, track: string, lesson: Lesson, due: number, hard: Set<number> = new Set(), hardDue = due): number {
  let n = 0;
  lesson.steps.forEach((_s, i) => {
    const k = cardKey(track, lesson.id, i);
    if (!reviewable(lesson, i)) return;
    if (hard.has(i)) {
      state[k] = { b: 0, d: Math.min(state[k]?.d ?? hardDue, hardDue) };
      n++;
    } else if (!state[k]) {
      state[k] = { b: 0, d: due };
      n++;
    }
  });
  return n;
}

/** how many steps of a lesson come back sooner (they are reviewable and in `hard`) */
export function hardCount(lesson: Lesson, hard: Set<number>): number {
  return [...hard].filter((i) => reviewable(lesson, i)).length;
}

/** the wait for a step where the learner needed help */
export const HARD_WAIT = 60 * 60 * 1000;

/** a right answer goes to the next box, a wrong answer to the first box; both wait at least one day */
export function grade(state: ReviewState, key: string, right: boolean, now: number) {
  const c = state[key] ?? { b: 0, d: now };
  const b = right ? Math.min(c.b + 1, INTERVALS.length - 1) : 0;
  state[key] = { b, d: now + (right ? INTERVALS[b] : INTERVALS[0]) * DAY };
}

/** the questions and tasks of this path that are due now, the oldest first, at most `max` */
export function dueItems(state: ReviewState, track: string, modules: Module[], now: number, max = PER_SESSION): ReviewItem[] {
  const byId = new Map<string, Lesson>();
  for (const m of modules) for (const l of m.lessons) byId.set(l.id, l);
  const out: { item: ReviewItem; d: number }[] = [];
  const pre = track + ':';
  for (const [key, c] of Object.entries(state)) {
    if (!key.startsWith(pre) || c.d > now) continue;
    const rest = key.slice(pre.length);
    const cut = rest.lastIndexOf(':');
    const lesson = byId.get(rest.slice(0, cut));
    const i = Number(rest.slice(cut + 1));
    const step = lesson?.steps[i];
    // a question that a later version removed or changed is left out
    if (!lesson || !step || !reviewable(lesson, i)) continue;
    const item = step.kind === 'quiz' ? { key, lesson, kind: 'quiz' as const, step } : { key, lesson, kind: 'task' as const, step: step as Extract<Step, { kind: 'task' }> };
    out.push({ item, d: c.d });
  }
  out.sort((a, b) => a.d - b.d || (a.item.key < b.item.key ? -1 : 1));
  return out.slice(0, max).map((o) => o.item);
}

/** the options in a fixed shuffled order for this question, so that the answer is not always in the same place */
export function order(key: string, n: number): number[] {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619) >>> 0;
  const idx = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    const j = h % (i + 1);
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return idx;
}
