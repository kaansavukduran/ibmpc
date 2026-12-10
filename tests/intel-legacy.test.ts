// v0.30: Intel LGA1151 (100/200/300 series) and LGA1200 (400/500 series), from Wikipedia tables.
import { describe, expect, it } from "vitest";
import { check, type Build, type BoardSpec } from "../src/engine/compat";
import { CHIPSETS, CPUS, GPUS, cpuGen, sockets } from "../src/data/catalog";

const cpu = (id: string) => CPUS.find((x) => x.id === id)!;
const chip = (id: string) => CHIPSETS.find((x) => x.id === id)!;
const board = (socket: string, chipset: string): BoardSpec => ({ socket, mem: "DDR4", form: "ATX", dimmSlots: 4, pcieGen: chip(chipset).gpuSlotGen ?? 3, chipset: chip(chipset) });
const ids = (b: Build) => check(b).map((f) => `${f.rule}:${f.level}`);

describe("Intel LGA1151 and LGA1200", () => {
  it("adds both sockets with their CPUs and chipsets", () => {
    expect(sockets()).toEqual(expect.arrayContaining(["LGA1151", "LGA1200"]));
    expect(CPUS.filter((c) => c.socket === "LGA1151").length).toBeGreaterThan(100);
    expect(CPUS.filter((c) => c.socket === "LGA1200").length).toBeGreaterThan(50);
    expect(CHIPSETS.filter((c) => c.sockets.includes("LGA1151"))).toHaveLength(18);
    expect(CHIPSETS.filter((c) => c.sockets.includes("LGA1200"))).toHaveLength(10);
  });

  it("keeps table values for known parts", () => {
    const k = cpu("intel-core-i9-10900k");
    expect([k.cores, k.threads, k.baseGHz, k.boostGHz, k.tdpW, k.memMaxMTs]).toEqual([10, 20, 3.7, 5.3, 125, 2933]);
    expect(cpuGen(k)).toBe("Comet Lake");
    expect(cpuGen(cpu("intel-core-i9-9900k"))).toBe("Coffee Lake Refresh");
    expect(cpu("intel-core-i9-11900k").pcieGen).toBe(4);
  });

  it("the same LGA1151 socket: a Coffee Lake CPU does not start on a 200-series board", () => {
    expect(ids({ cpu: cpu("intel-core-i7-8700k"), board: board("LGA1151", "intel-z270") })).toContain("cpuSupport:error");
    expect(ids({ cpu: cpu("intel-core-i7-7700k"), board: board("LGA1151", "intel-z370") })).toContain("cpuSupport:error");
    expect(ids({ cpu: cpu("intel-core-i7-8700k"), board: board("LGA1151", "intel-z370") })).not.toContain("cpuSupport:error");
  });

  it("BIOS updates: Kaby Lake on 100 series, 9th gen on Z370, Rocket Lake on Z490", () => {
    expect(ids({ cpu: cpu("intel-core-i7-7700k"), board: board("LGA1151", "intel-z170") })).toContain("cpuSupport:warning");
    expect(ids({ cpu: cpu("intel-core-i9-9900k"), board: board("LGA1151", "intel-z370") })).toContain("cpuSupport:warning");
    expect(ids({ cpu: cpu("intel-core-i9-9900k"), board: board("LGA1151", "intel-z390") })).not.toContain("cpuSupport:warning");
    expect(ids({ cpu: cpu("intel-core-i9-11900k"), board: board("LGA1200", "intel-z490") })).toContain("cpuSupport:warning");
    expect(ids({ cpu: cpu("intel-core-i9-11900k"), board: board("LGA1200", "intel-b460") })).toContain("cpuSupport:error");
  });

  it("Windows 11: 6th and 7th generation are not on the list, 8th generation is", () => {
    expect(ids({ cpu: cpu("intel-core-i7-7700k"), os: "win11" })).toContain("os:warning");
    expect(ids({ cpu: cpu("intel-core-i7-6700k"), os: "win11" })).toContain("os:warning");
    expect(ids({ cpu: cpu("intel-core-i7-8700k"), os: "win11" })).not.toContain("os:warning");
  });
});

describe("integrated graphics and Athlon (v0.31)", async () => {
  const { bench, igpuScore } = await import("../src/engine/perf");
  it("adds desktop Athlon APUs from the Zen and Zen+ tables", () => {
    const a = cpu("amd-athlon-3000g");
    expect([a.cores, a.threads, a.baseGHz, a.tdpW, a.memMaxMTs, a.igpu]).toEqual([2, 4, 3.5, 35, 2667, "Radeon Vega 3"]);
    expect(cpu("amd-athlon-silver-pro-3125ge").memMaxMTs).toBe(2666);
    expect(CPUS.filter((c) => c.name.includes("Athlon")).length).toBe(13);
  });

  it("computes iGPU FP32 from table figures", () => {
    expect(igpuScore(cpu("amd-ryzen-5-5600g"))).toMatchObject({ tflops: 1.7, status: "SOURCED" });
    expect(igpuScore(cpu("amd-athlon-3000g"))?.tflops).toBe(0.42);
    expect(igpuScore(cpu("intel-core-i7-8700k"))).toMatchObject({ tflops: 0.46, status: "SOURCED" });
    expect(igpuScore(cpu("amd-ryzen-5-7600"))).toMatchObject({ tflops: 0.56, status: "ASSUMED" }); // 2 CU × 64 shaders assumed
    expect(igpuScore(cpu("intel-core-i5-12400f"))).toBeUndefined();
  });

  it("the benchmark uses the iGPU only when there is no card", () => {
    const b: Build = { cpu: cpu("amd-ryzen-7-8700g") };
    expect(bench(b, 5200).igpu?.tflops).toBeGreaterThan(4);
    expect(bench({ ...b, gpu: GPUS[0] }, 5200).igpu).toBeUndefined();
  });
});

describe("graphics card memory sizes and power plugs (v0.32)", async () => {
  const { gpuPlug, psuPreset } = await import("../src/data/classes");
  const gpu = (id: string) => GPUS.find((g) => g.id === id)!;
  it("splits one table row into one card per memory size", () => {
    expect([gpu("amd-radeon-rx-9060-xt-8gb").boardPowerW, gpu("amd-radeon-rx-9060-xt-16gb").boardPowerW]).toEqual([150, 160]);
    expect([gpu("amd-radeon-rx-9060-xt-8gb").launchUsd, gpu("amd-radeon-rx-9060-xt-16gb").launchUsd]).toEqual([299, 349]);
    expect([gpu("amd-radeon-rx-480-4gb").memGbps, gpu("amd-radeon-rx-480-8gb").memGbps]).toEqual([7, 8]);
    expect(GPUS.some((g) => g.id === "amd-radeon-rx-9060-xt")).toBe(false);
  });
  it("names the power plug", () => {
    expect(gpuPlug(gpu("nvidia-geforce-rtx-5090")).kind).toBe("12V-2x6");
    expect(gpuPlug(gpu("amd-radeon-rx-9060-xt-16gb"))).toMatchObject({ kind: "pcie", count: 1 });
    expect(gpuPlug(gpu("amd-radeon-rx-550-2gb")).kind).toBe("none");
  });
  it("a 16-pin card on a PSU without the 16-pin cable gets the adapter note", () => {
    const old = { ...psuPreset(1000, "ATX12V 2.x"), std: "ATX12V 2.x" as const };
    expect(ids({ gpu: gpu("nvidia-geforce-rtx-5080"), psu: old } as Build)).toContain("psuPlugs:info");
    expect(ids({ gpu: gpu("nvidia-geforce-rtx-5080"), psu: psuPreset(1000, "ATX 3.x") } as Build)).not.toContain("psuPlugs:info");
  });
});

describe("board classes use chipset limits (v0.33)", async () => {
  const { boardClass } = await import("../src/data/boards");
  it("caps SATA at the chipset's ports and drops M.2 without PCIe 3.0 lanes", () => {
    expect(boardClass(chip("intel-h110"), "ATX")).toMatchObject({ sata: 4, m2: 0 });
    expect(boardClass(chip("intel-z790"), "ATX").m2).toBeGreaterThan(0);
    expect(ids({ board: board("LGA1151", "intel-h110"), storage: { m2: 1, sata: 0 } })).toContain("m2Sata:warning");
    expect(ids({ board: board("LGA1151", "intel-b250"), storage: { m2: 1, sata: 0 } })).not.toContain("m2Sata:warning");
  });
});

describe("rule cpuMem", () => {
  it("a DDR4-only CPU on a DDR5 board is an error; DDR4 is fine", () => {
    const b = (mem: "DDR4" | "DDR5"): BoardSpec => ({ ...board("LGA1200", "intel-z590"), mem });
    expect(ids({ cpu: cpu("intel-core-i9-11900k"), board: b("DDR5") })).toContain("cpuMem:error");
    expect(ids({ cpu: cpu("intel-core-i9-11900k"), board: b("DDR4") })).not.toContain("cpuMem:error");
  });
});
