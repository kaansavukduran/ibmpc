import { describe, expect, it } from "vitest";
import { DEFAULTS } from "../src/bios/model";
import { CPUS, GPUS } from "../src/data/catalog";
import { COOLERS } from "../src/data/classes";
import { balance, driveOf, percentile, readSeconds, systemLoad } from "../src/engine/system";

const cpu = CPUS.find((c) => c.id === "amd-ryzen-7-9700x")!;
const gpu = GPUS.find((g) => g.id === "nvidia-geforce-rtx-4060")!;

describe("system view", () => {
  it("adds CPU, card and rest power; a weak cooler lowers CPU power", () => {
    const ld = systemLoad({ cpu, gpu, cooler: COOLERS.tower, psu: { watts: 650 } as never }, DEFAULTS);
    expect(ld.totalW).toBe(ld.cpuW + ld.gpuW + ld.restW);
    expect(ld.gpuW).toBe(gpu.boardPowerW);
    expect(ld.psuW).toBe(650);
    const strong = CPUS.filter((c) => (c.maxPowerW ?? c.tdpW) >= 200)[0]!;
    const weak = systemLoad({ cpu: strong, cooler: COOLERS["low-profile"] }, DEFAULTS);
    expect(weak.throttle).toBe(true);
    expect(weak.cpuW).toBeLessThan(strong.maxPowerW ?? strong.tdpW);
  });

  it("picks the fastest drive and orders read times", () => {
    expect(driveOf({ storage: { m2: 1, sata: 0 }, board: { pcieGen: 4 } as never })).toBe("nvme4");
    expect(driveOf({ storage: { m2: 0, sata: 1 } })).toBe("sata");
    expect(driveOf({ storage: { m2: 0, sata: 0 } })).toBeNull();
    expect(readSeconds("nvme4")).toBeLessThan(readSeconds("sata"));
    expect(readSeconds("sata")).toBeLessThan(readSeconds("hdd"));
  });

  it("percentiles and balance", () => {
    expect(percentile(5, [1, 5, 9, 10])).toBe(50);
    const weakCpu = [...CPUS].sort((a, b) => (a.boostGHz ?? 0) - (b.boostGHz ?? 0))[0]!;
    const topGpu = [...GPUS].sort((a, b) => b.shaders * b.boostMHz - a.shaders * a.boostMHz)[0]!;
    expect(balance({ cpu: weakCpu, gpu: topGpu })!.side).toBe("cpu");
    expect(balance({ cpu })).toBeNull();
  });
});
