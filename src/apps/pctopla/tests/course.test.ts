import { describe, expect, it } from "vitest";
import { CHAPTERS, LESSONS, loadProgress, saveProgress } from "../src/course/lessons";
import { MODELS } from "../src/explore/models";
import { POWER } from "../src/data/classes";
import { Guide, removalSteps, steps } from "../src/assembly/guide";
import { FAULTS } from "../src/lab/faults";
import { shotSeconds } from "../src/explore/view";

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

  it("has 51 or more lessons in the 10 chapters of PLAN §9", () => {
    expect(LESSONS.length).toBeGreaterThanOrEqual(51);
    expect(new Set(LESSONS.map((x) => x.chapter))).toEqual(new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]));
    // Chapter order, so "next lesson" walks the course in order.
    expect(LESSONS.map((x) => x.chapter)).toEqual([...LESSONS.map((x) => x.chapter)].sort((a, b) => a - b));
  });

  it("has a 3D watch in every lesson, and the watches point at real things", () => {
    const comps = new Map(MODELS.map((m) => [m.id, new Set(m.build().comps.map((c) => c.id))]));
    const ids = new Set([...steps({ dimmSlots: 4, cooler: "tower", hasGpu: true }), ...steps({ dimmSlots: 2, cooler: "aio240", hasGpu: false })].map((s) => s.id));
    for (const x of LESSONS) {
      expect(!!(x.tour || x.build || x.unbuild || x.fault), x.id).toBe(true);
      for (const s of x.tour ?? []) {
        expect(comps.get(s.m), `${x.id} ${s.m}`).toBeDefined();
        if (s.sel) expect(comps.get(s.m)!.has(s.sel), `${x.id} ${s.m}.${s.sel}`).toBe(true);
        expect(s.cap.tr && s.cap.en, x.id).toBeTruthy();
        expect(shotSeconds(s)).toBeGreaterThanOrEqual(4.5);
      }
      if (x.build) for (const id of x.build) expect(ids.has(id), `${x.id} ${id}`).toBe(true);
      if (x.unbuild) for (const id of x.unbuild) expect(removalSteps({ dimmSlots: 4, cooler: "tower", hasGpu: true }).map((s) => s.id), `${x.id} ${id}`).toContain(id);
      if (x.fault) expect(FAULTS.map((f) => f.id), x.id).toContain(x.fault);
    }
  });

  it("plays a build watch from its first step to its last", () => {
    // Same walk as the scene: jump to `from`, then click the first pending target until `to` is done.
    for (const x of LESSONS.filter((y) => y.build || y.unbuild)) {
      const g = new Guide({ dimmSlots: 4, cooler: "tower", hasGpu: true }, x.build ? "build" : "remove");
      const list = g.list.map((s) => s.id);
      const range = (x.build ?? x.unbuild)!;
      const [a, b] = [list.indexOf(range[0]), list.indexOf(range[1])];
      expect(a, x.id).toBeGreaterThanOrEqual(0);
      expect(b, x.id).toBeGreaterThanOrEqual(a);
      let n = 0;
      while (g.step && g.index <= b && n++ < 100) expect(g.step.confirm ? g.confirm() : g.click(g.pending[0]!), x.id).toMatchObject({ kind: "ok" });
      expect(g.index, x.id).toBe(b + 1);
    }
  });

  it("keeps progress and ignores unknown ids", () => {
    const m = new Map<string, string>();
    const store = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
    saveProgress(store, new Set(["c1-parts", "nope"]));
    expect([...loadProgress(store)]).toEqual(["c1-parts"]);
    expect(loadProgress({ getItem: () => "{bad" }).size).toBe(0);
  });
});
