import { describe, expect, it } from "vitest";
import { validate, validateAll, tierOf, gpuBandwidthGBs, type Cpu, type Gpu } from "../src/data/schema";

// Test fixtures only. These values are not catalog data and are not shown in the app.
const src = { title: "fixture", org: "test", year: 2024, url: "https://example.org/a", type: "other" as const };
const cpu: Cpu = {
  id: "test-cpu", kind: "cpu", name: "Test CPU", released: "2024-01", status: "SOURCED", sources: [src],
  vendor: "AMD", socket: "AM5", arch: "test", cores: 8, threads: 16, baseGHz: 4, boostGHz: 5, l3MB: 32, tdpW: 65,
  igpu: null, mem: ["DDR5"], memMaxMTs: 5200, pcieGen: 5, pcieLanes: 24, boxCooler: false,
};
const gpu: Gpu = {
  id: "test-gpu", kind: "gpu", name: "Test GPU", released: "2023", status: "ASSUMED", sources: [],
  vendor: "NVIDIA", chip: "T1", arch: "test", shaders: 1000, boostMHz: 2000, vramGB: 8, memType: "GDDR6",
  busBits: 128, memGbps: 18, pcieGen: 4, pcieLanes: 8, boardPowerW: 120, lengthMm: 240, slots: 2,
  power: ["8pin"], outputs: ["HDMI", "DP"], rayTracing: true,
};

describe("schema validation", () => {
  it("accepts valid fixtures", () => {
    expect(validate(cpu)).toEqual([]);
    expect(validate(gpu)).toEqual([]);
  });
  it("rejects a sourced record without sources", () => {
    expect(validate({ ...cpu, sources: [] }).map((i) => i.field)).toContain("sources");
  });
  it("rejects years outside 2006–2026", () => {
    expect(validate({ ...cpu, released: "2005-12" }).map((i) => i.field)).toContain("released");
    expect(validate({ ...cpu, released: "2027" }).map((i) => i.field)).toContain("released");
  });
  it("requires the CC BY-SA license on Wikipedia values", () => {
    const wp = { ...src, type: "wikipedia" as const, url: "https://en.wikipedia.org/wiki/X" };
    expect(validate({ ...cpu, sources: [wp] }).length).toBe(1);
    expect(validate({ ...cpu, sources: [{ ...wp, license: "CC BY-SA 4.0" }] })).toEqual([]);
  });
  it("requires two different sources for CROSSCHECKED", () => {
    expect(validate({ ...cpu, status: "CROSSCHECKED" }).length).toBe(1);
    expect(validate({ ...cpu, status: "CROSSCHECKED", sources: [src, { ...src, url: "https://example.org/b" }] })).toEqual([]);
  });
  it("checks hybrid core counts and clocks", () => {
    expect(validate({ ...cpu, pCores: 6, eCores: 4 }).map((i) => i.field)).toContain("cores");
    expect(validate({ ...cpu, boostGHz: 3 }).map((i) => i.field)).toContain("boostGHz");
    expect(validate({ ...cpu, threads: 4 }).map((i) => i.field)).toContain("threads");
  });
  it("finds duplicate ids", () => {
    expect(validateAll([cpu, cpu]).map((i) => i.msg)).toContain("duplicate id");
  });
});

describe("derived values", () => {
  it("tier boundary is 2016", () => {
    expect(tierOf(2015)).toBe("B");
    expect(tierOf(2016)).toBe("A");
  });
  it("GPU bandwidth = bus width / 8 × data rate", () => {
    expect(gpuBandwidthGBs({ busBits: 128, memGbps: 18 })).toBe(288);
  });
});

describe("form factors and class values", () => {
  it("form factor sizes cite a Wikipedia permanent link and note the disputed banner", async () => {
    const { FORM_FACTORS, FORM_FACTOR_SOURCE } = await import("../src/data/formfactors");
    expect(FORM_FACTOR_SOURCE.url).toMatch(/oldid=\d+$/);
    expect(FORM_FACTOR_SOURCE.note).toContain("disputed");
    expect(FORM_FACTORS.ATX).toMatchObject({ widthMm: 305, depthMm: 244, maxSlots: 7, status: "SOURCED" });
  });
  it("every power figure states its status and basis", async () => {
    const { POWER } = await import("../src/data/classes");
    for (const [k, v] of Object.entries(POWER)) {
      expect(["SOURCED", "ASSUMED"], k).toContain(v.status);
      expect(v.basis.length, k).toBeGreaterThan(10);
    }
  });
});
