import { describe, expect, it } from "vitest";
import { decodeChoices, deleteSaved, encodeChoices, loadSaved, saveBuild, MAX_SAVED } from "../src/share";

const like = { socket: "AM5", mts: 6000, gpuLen: null as number | null, ramTall: false, os: "win11" };
const mem = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};

describe("share links and saved builds", () => {
  it("round-trips choices, Turkish letters included", () => {
    const c = { socket: "LGA1700", mts: 5600, gpuLen: 310, ramTall: true, os: "linux" };
    expect(decodeChoices("#pc=" + encodeChoices(c), like)).toEqual(c);
    expect(decodeChoices("#pc=" + encodeChoices({ ...c, os: "çğış" }), like)?.os).toBe("çğış");
  });
  it("drops unknown keys, wrong types and broken links", () => {
    expect(decodeChoices("#pc=" + encodeChoices({ socket: 5, evil: "x", gpuLen: null, mts: "9" }), like)).toEqual({ gpuLen: null });
    expect(decodeChoices("#pc=%%%", like)).toBeNull();
    expect(decodeChoices("#other", like)).toBeNull();
    expect(decodeChoices("#pc=" + encodeChoices({ os: "x".repeat(200) }), like)).toEqual({});
  });
  it("keeps saved builds newest first, replaces same names, caps the list", () => {
    const s = mem();
    saveBuild(s, { name: "A", at: "2026-12-10", c: like });
    saveBuild(s, { name: "B", at: "2026-12-10", c: like });
    expect(saveBuild(s, { name: "A", at: "2026-12-11", c: like }).map((x) => x.name)).toEqual(["A", "B"]);
    expect(deleteSaved(s, "A").map((x) => x.name)).toEqual(["B"]);
    for (let i = 0; i < 30; i++) saveBuild(s, { name: "n" + i, at: "", c: like });
    expect(loadSaved(s)).toHaveLength(MAX_SAVED);
    expect(loadSaved({ getItem: () => "{bad" })).toEqual([]);
  });
});
