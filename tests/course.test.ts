import { describe, expect, it } from "vitest";
import { CHAPTERS, LESSONS, loadProgress, saveProgress } from "../src/course/lessons";
import { MODELS } from "../src/explore/models";
import { POWER } from "../src/data/classes";

describe("course", () => {
  it("has unique lessons in known chapters, with no quiz", () => {
    expect(new Set(LESSONS.map((x) => x.id)).size).toBe(LESSONS.length);
    for (const x of LESSONS) {
      expect(CHAPTERS[x.chapter], x.id).toBeDefined();
      expect(x.steps.length).toBeGreaterThan(1);
      expect("question" in x, x.id).toBe(false);
      for (const t of [x.title, x.goal, x.real, ...x.steps]) expect(t.tr && t.en, x.id).toBeTruthy();
    }
  });

  it("shows only parts that have a 3D model", () => {
    for (const x of LESSONS) if (x.show) expect(MODELS.map((m) => m.id), x.id).toContain(x.show);
    expect(LESSONS.filter((x) => x.show).length).toBeGreaterThan(3);
  });

  it("states the same cable power as the power model", () => {
    const psu = LESSONS.find((x) => x.id === "c2-psu")!;
    expect(psu.real.en).toContain(`${POWER.pcie8W.value} W`);
  });

  it("keeps progress and ignores unknown ids", () => {
    const m = new Map<string, string>();
    const store = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
    saveProgress(store, new Set(["c1-parts", "nope"]));
    expect([...loadProgress(store)]).toEqual(["c1-parts"]);
    expect(loadProgress({ getItem: () => "{bad" }).size).toBe(0);
  });
});
