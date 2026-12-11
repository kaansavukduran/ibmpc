import { expect, it } from "vitest";
import { CHAPTERS, DICTIONARY, COACH } from "../../src/lessons.js";
import { courseEN } from "../../src/lessons-en.js";
import { hardware } from "../../src/tour.js";

it("keeps the original 5150 checks, commands and saved positions for both languages", () => {
  const missions = CHAPTERS.flatMap(c => c.missions);
  const english = courseEN.CHAPTERS.flatMap(c => c.missions);
  expect(english.map(m => m.id)).toEqual(missions.map(m => m.id));
  expect(english).toHaveLength(32);
  for (const [i, m] of english.entries()) {
    const source = missions[i]!;
    expect(m.title).not.toBe(source.title);
    expect(m.steps).toHaveLength(source.steps.length);
    for (const [j, step] of m.steps.entries()) {
      expect(step.t).toBeTruthy();
      expect(step.check).toBe(source.steps[j]!.check);
      expect(step.cmd).toBe(source.steps[j]!.cmd);
      expect(!!step.ack).toBe(!!source.steps[j]!.ack);
    }
  }
  for (const [i, c] of courseEN.CHAPTERS.entries()) {
    expect(c.quiz.map(q => [q.opts.length, q.a])).toEqual(CHAPTERS[i]!.quiz.map(q => [q.opts.length, q.a]));
  }
  expect(courseEN.COACH).toHaveLength(COACH.length);
  expect(courseEN.DICTIONARY).toHaveLength(DICTIONARY.length);
  expect(JSON.stringify(courseEN)).not.toMatch(/[ğışçüöİĞÜŞÇÖ]/i);
});

it("keeps all desk fault ids and all thirteen tour stops stable", () => {
  const tr = hardware("tr"), en = hardware("en");
  expect(en.TOUR.map(t => t.part)).toEqual(tr.TOUR.map(t => t.part));
  expect(en.TOUR).toHaveLength(13);
  expect(Object.keys(en.REMOVABLE)).toEqual(Object.keys(tr.REMOVABLE));
  for (const [id, part] of Object.entries(en.REMOVABLE)) {
    expect(part.out).toBeTruthy();
    expect(en.TOUR.some(s => s.part === id)).toBe(true);
  }
});
