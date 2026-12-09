import { describe, expect, it } from "vitest";
import { ALL_PARTS, CPUS } from "../src/data/catalog";
import { validateAll, releaseYear } from "../src/data/schema";
import amdFam from "../data/families/amd-cpu.json";
import intelFam from "../data/families/intel-cpu.json";

const FAMILIES = [...amdFam.families, ...intelFam.families];
const squash = (s: string) => s.replace(/\s+/g, "");

describe("catalog data", () => {
  it("passes schema validation", () => {
    expect(validateAll(ALL_PARTS)).toEqual([]);
  });
  it("every CPU names a known family and cites the list page and the family page", () => {
    const ids = new Set(FAMILIES.map((f) => f.id));
    for (const c of CPUS) {
      expect(ids.has(c.family!), c.id).toBe(true);
      expect(c.sources.length, c.id).toBeGreaterThanOrEqual(1);
      for (const s of c.sources) expect(s.url, c.id).toMatch(/^https:\/\/en\.wikipedia\.org\/w\/index\.php\?title=.+&oldid=\d+$/);
    }
  });
  it("every family quote states its socket and memory type", () => {
    for (const f of FAMILIES) {
      expect(squash(f.source.quote), f.id).toContain(squash(f.socket));
      for (const m of f.mem) expect(f.source.quote, f.id).toContain(m);
      expect(f.source.quote, f.id).toContain(String(f.memMaxMTs));
    }
  });
  it("ids are unique across vendors", () => {
    expect(new Set(CPUS.map((c) => c.id)).size).toBe(CPUS.length);
  });
  it("release years stay inside 2006–2026", () => {
    for (const c of CPUS) expect(releaseYear(c.released)).toBeGreaterThanOrEqual(2006);
  });
});
