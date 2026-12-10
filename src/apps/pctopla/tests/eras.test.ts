import { describe, expect, it } from "vitest";
import { ERAS, IBMPC_SITE, eraSources, srcUrl } from "../src/eras/eras";

describe("eras", () => {
  it("runs from 1981 to 2026 without gaps or overlaps", () => {
    expect(ERAS[0]!.from).toBe(1981);
    expect(ERAS.at(-1)!.to).toBe(2026);
    for (let i = 1; i < ERAS.length; i++) expect(ERAS[i]!.from).toBe(ERAS[i - 1]!.to + 1);
  });

  it("gives every sourced fact a Wikipedia revision", () => {
    for (const e of ERAS) for (const f of e.facts) {
      if (f.status === "SOURCED") expect(f.src, f.text.en).toBeDefined();
      if (f.src) expect(srcUrl(f.src)).toMatch(/^https:\/\/en\.wikipedia\.org\/w\/index\.php\?title=.+&oldid=\d+$/);
    }
    expect(eraSources().length).toBeGreaterThanOrEqual(3);
  });

  it("links 1981 to the IBM PC 5150 page of the IBM PC project", () => {
    const e = ERAS.find((x) => x.id === "1981")!;
    expect(e.where).toBe("ibmpc");
    expect(e.links.map((k) => k.ibmpc)).toContain("ibm-pc.html");
    expect(IBMPC_SITE).toBe("https://kaansavukduran.github.io/ibmpc/");
    expect(e.facts[0]!.text.en).toContain("12 August 1981");
  });

  it("links the ATX era to real 3D models", async () => {
    const { MODELS } = await import("../src/explore/models");
    const e = ERAS.find((x) => x.id === "1995")!;
    const ids = e.links.flatMap((k) => (k.explore ? [k.explore] : []));
    expect(ids.length).toBeGreaterThan(1);
    for (const id of ids) expect(MODELS.some((m) => m.id === id), id).toBe(true);
  });
});
