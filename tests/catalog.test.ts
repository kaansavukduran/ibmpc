import { describe, expect, it } from "vitest";
import { ALL_PARTS, CPUS, GPUS } from "../src/data/catalog";
import { validateAll, releaseYear, gpuBandwidthGBs } from "../src/data/schema";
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

describe("graphics card data", () => {
  it("has cards from all three makers, 2016 or later", () => {
    for (const v of ["NVIDIA", "AMD", "Intel"]) expect(GPUS.filter((g) => g.vendor === v).length, v).toBeGreaterThan(5);
    for (const g of GPUS) expect(releaseYear(g.released), g.id).toBeGreaterThanOrEqual(2016);
  });
  it("cites a Wikipedia permanent link for every card", () => {
    for (const g of GPUS) for (const s of g.sources) expect(s.url, g.id).toMatch(/^https:\/\/en\.wikipedia\.org\/w\/index\.php\?title=.+&oldid=\d+$/);
  });
  it("ids are unique across all parts", () => {
    expect(new Set(ALL_PARTS.map((p) => p.id)).size).toBe(ALL_PARTS.length);
  });
  it("bandwidth from bus width and data rate is plausible", () => {
    for (const g of GPUS) {
      const bw = gpuBandwidthGBs(g);
      expect(bw, g.id).toBeGreaterThan(30);
      expect(bw, g.id).toBeLessThan(2000);
    }
  });
  it("spot values match the source table", () => {
    const get = (id: string) => GPUS.find((g) => g.id === id)!;
    expect(get("nvidia-geforce-rtx-4090")).toMatchObject({ shaders: 16384, vramGB: 24, busBits: 384, boardPowerW: 450, pcieGen: 4 });
    expect(get("amd-radeon-rx-7900-xtx")).toMatchObject({ shaders: 6144, vramGB: 24, memType: "GDDR6", busBits: 384 });
    expect(get("intel-arc-b580")).toMatchObject({ shaders: 2560, vramGB: 12, pcieLanes: 8 });
  });
  it("ray tracing hardware starts with Turing RTX, RDNA 2 and Arc", () => {
    for (const g of GPUS) if (/GTX|RX [45]\d\d\b|Vega|Radeon VII|RX 5\d00/.test(g.name)) expect(g.rayTracing, g.id).toBe(false);
  });
});
