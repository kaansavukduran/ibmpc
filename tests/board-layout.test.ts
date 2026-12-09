import { describe, expect, it } from "vitest";
import { boardLayout, insideBoard, overlaps } from "../src/scene/parts/board-layout";
import { FF_ORDER, boardFitsCase } from "../src/data/formfactors";

describe("board layout", () => {
  for (const ff of FF_ORDER) {
    const L = boardLayout(ff);
    it(`${ff}: every feature lies on the board`, () => {
      for (const r of L.rects) expect(insideBoard(r, L), `${r.id} ${JSON.stringify(r)}`).toBe(true);
    });
    it(`${ff}: features do not overlap`, () => {
      for (let i = 0; i < L.rects.length; i++)
        for (let j = i + 1; j < L.rects.length; j++) {
          const a = L.rects[i]!, b = L.rects[j]!;
          expect(overlaps(a, b), `${a.id} × ${b.id}`).toBe(false);
        }
    });
    it(`${ff}: has a socket, memory, an x16 slot and power connectors`, () => {
      const ids = L.rects.map((r) => r.id);
      for (const need of ["socket", "dimm0", "atx24", "eps", "m2", "fpanel"]) expect(ids).toContain(need);
      expect(L.pcieX16).toBeGreaterThanOrEqual(1);
    });
  }
  it("ITX has two memory slots, ATX four", () => {
    expect(boardLayout("ITX").dimmCount).toBe(2);
    expect(boardLayout("ATX").dimmCount).toBe(4);
  });
});

describe("form factor fit", () => {
  it("a smaller board fits a bigger case, not the other way", () => {
    expect(boardFitsCase("mATX", "ATX")).toBe(true);
    expect(boardFitsCase("ATX", "ATX")).toBe(true);
    expect(boardFitsCase("ATX", "ITX")).toBe(false);
    expect(boardFitsCase("E-ATX", "ATX")).toBe(false);
  });
});
