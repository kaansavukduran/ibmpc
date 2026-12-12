import { describe, expect, it } from "vitest";
import { scope } from "../../tools/museum-scope.mjs";
import { Q_LOADERS } from "../../src/museum/q/index.js";

describe("full museum workflow", () => {
  const jobs = scope(undefined);
  for (const lang of ["tr", "en"]) {
    it("runs each parts page exactly once in " + lang, () => {
      const groups = jobs.filter(job => job.suite === "parts-" + lang);
      expect(groups).toHaveLength(3);
      const targets = groups.map(job => job.targets.split(" "));
      const expected = Object.keys(Q_LOADERS);
      for (const ids of targets) {
        expect(ids.length).toBeGreaterThan(0);
        expect(ids.length).toBeLessThanOrEqual(Math.ceil(expected.length / groups.length));
      }
      expect(targets.flat().sort()).toEqual(expected.sort());
    });
  }
});
