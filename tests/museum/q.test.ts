// exploded-3d-q: the Pascaline content passes the skill's content rules, and the rules catch a broken part.
import { describe, it, expect } from "vitest";
// @ts-ignore plain JS modules
import { contentCheck } from "../../tools/q-rules.mjs";
// @ts-ignore plain JS modules
import { content } from "../../src/museum/q/pascaline.js";

describe("exploded-3d-q content", () => {
  for (const lang of ["tr", "en"]) it(`Pascaline (${lang}) has no content errors`, () => {
    const c = content(lang);
    const r = contentCheck(c.parts);
    expect(r.errors).toEqual([]);
    expect(c.parts.length).toBeGreaterThanOrEqual(5);
    expect(c.parts.length).toBeLessThanOrEqual(15);
  });
  it("catches a part without make data, a short step list and an unknown neighbour", () => {
    const parts = content("tr").parts.map((p: any) => ({ ...p, make: { ...p.make } }));
    delete parts[0].make;
    parts[1].make.steps = ["tek adım"];
    parts[2].make.connects = ["yok-boyle-parca"];
    const r = contentCheck(parts);
    expect(r.errors.length).toBe(3);
  });
  it("Pascaline: TR and EN have the same parts in the same order", () => {
    expect(content("tr").parts.map((p: any) => p.id)).toEqual(content("en").parts.map((p: any) => p.id));
  });
});
