import { describe, expect, it } from "vitest";
import { CPUS, GPUS } from "../src/data/catalog";
import { GAMES, IPC, bench, coreTypes, cpuScore, gpuScore, ipc, ipcStatus, memBandwidthGBs } from "../src/engine/perf";

const cpu = (name: string) => CPUS.find((c) => c.name === name)!;
const gpuN = (name: string) => GPUS.find((g) => g.name === name)!;

describe("performance model", () => {
  it("has an IPC coefficient for every core in the catalog", () => {
    for (const c of CPUS) for (const k of coreTypes(c)) expect(IPC[k], `${c.name}: ${k}`).toBeDefined();
  });

  it("chains vendor claims: Zen 3 = 1.03 × 1.15 × 1.19 over Zen", () => {
    expect(ipc("Zen 3")).toBeCloseTo(1.03 * 1.15 * 1.19, 6);
    expect(ipcStatus("Zen 3")).toBe("SOURCED");
    // Intel meets the AMD scale only through an ASSUMED link.
    expect(ipcStatus("Golden Cove")).toBe("ASSUMED");
    for (const c of Object.values(IPC)) if (c.status === "SOURCED" && c.over) expect(c.url).toMatch(/oldid=\d+/);
  });

  it("scores newer cores higher per clock and more cores higher in multi-core", () => {
    const a = cpuScore(cpu("AMD Ryzen 7 1800X"));
    const b = cpuScore(cpu("AMD Ryzen 7 5800X"));
    expect(b.single / cpu("AMD Ryzen 7 5800X").boostGHz).toBeGreaterThan(a.single / cpu("AMD Ryzen 7 1800X").boostGHz);
    expect(cpuScore(cpu("AMD Ryzen 9 5950X")).multi).toBeGreaterThan(b.multi);
    expect(a.status).toBe("ASSUMED"); // SMT factor is ASSUMED
  });

  it("adds E-cores to multi-core and follows the BIOS power mode", () => {
    const c = CPUS.find((x) => x.eCores && x.eCores > 0)!;
    const s = cpuScore(c);
    const pOnly = { ...c, cores: c.pCores!, threads: c.threads - c.eCores!, eCores: 0, arch: coreTypes(c)[0]! };
    expect(s.multi).toBeGreaterThan(cpuScore(pOnly).multi);
    expect(s.single).toBe(cpuScore(pOnly).single);
    expect(cpuScore(c, "eco").multi).toBeLessThan(s.multi);
    expect(cpuScore(c, "max").multi).toBeGreaterThan(s.multi);
    expect(cpuScore(c, "eco").single).toBe(s.single);
  });

  it("computes GPU theoretical FP32 and the PCIe link at the lower generation", () => {
    const g = GPUS.find((x) => x.pcieGen >= 4 && x.pcieLanes === 8)!;
    expect(gpuScore(g, 4).tflops).toBeCloseTo((g.shaders * 2 * g.boostMHz) / 1e6, 0);
    expect(gpuScore(g, 3).linkGBs).toBeCloseTo(0.985 * 8, 0);
    expect(gpuScore(g, 4).linkGBs).toBeGreaterThan(gpuScore(g, 3).linkGBs);
    expect(gpuN(g.name)).toBeDefined();
  });

  it("halves memory bandwidth with one channel and rises with the XMP/EXPO speed", () => {
    expect(memBandwidthGBs(6000, 2)).toBeCloseTo(96, 1);
    expect(memBandwidthGBs(6000, 1)).toBeCloseTo(48, 1);
    const c = cpu("AMD Ryzen 7 1800X");
    const b = { cpu: c, ram: { type: "DDR4" as const, modules: 1, mts: 3200, slots: [1] } };
    expect(bench(b, 2666).channels).toBe(1);
    expect(bench({ ...b, ram: { ...b.ram, modules: 2 } }, 3200).memGBs).toBeGreaterThan(bench({ ...b, ram: { ...b.ram, modules: 2 } }, 2666).memGBs);
  });

  it("lists no game without a sourced measurement point", () => {
    for (const g of GAMES) expect(g.points.length).toBeGreaterThan(0);
  });
});
