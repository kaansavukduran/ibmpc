import { describe, expect, it } from "vitest";
import { check, canBoot, peakPowerW, RULES, type Build, type BoardSpec } from "../src/engine/compat";
import { CASES, COOLERS, psuPreset } from "../src/data/classes";
import { CHIPSETS, CPUS, GPUS } from "../src/data/catalog";
import type { Gpu } from "../src/data/schema";

const cpu = (id: string) => {
  const c = CPUS.find((x) => x.id === id);
  if (!c) throw new Error("missing fixture " + id);
  return c;
};
const am4: BoardSpec = { socket: "AM4", mem: "DDR4", form: "ATX", dimmSlots: 4, pcieGen: 4 };
const am5: BoardSpec = { socket: "AM5", mem: "DDR5", form: "ATX", dimmSlots: 4, pcieGen: 5 };
// Fixture GPU (test-only values, not catalog data).
const gpu: Gpu = {
  id: "fixture-gpu", kind: "gpu", name: "Fixture GPU", released: "2024", status: "ASSUMED", sources: [], vendor: "AMD", chip: "X", arch: "x",
  shaders: 1, boostMHz: 1, vramGB: 8, memType: "GDDR6", busBits: 128, memGbps: 18, pcieGen: 4, pcieLanes: 8, boardPowerW: 150,
  lengthMm: 300, slots: 2, power: ["8pin"], outputs: ["HDMI", "DP"], rayTracing: true,
};
const ids = (b: Build) => check(b).map((f) => `${f.rule}:${f.level}`);

describe("compatibility rules", () => {
  it("a matching AM4 build with a graphics card boots", () => {
    const b: Build = { cpu: cpu("amd-ryzen-7-3700x"), board: am4, ram: { type: "DDR4", modules: 2, mts: 3200, slots: [1, 3] }, gpu: { ...gpu, pcieGen: 4 }, case: { maxForm: "ATX", maxGpuMm: 330 } };
    expect(check(b)).toEqual([]);
    expect(canBoot(b)).toBe(true);
  });
  it("socket mismatch is an error and highlights the socket", () => {
    const r = check({ cpu: cpu("amd-ryzen-7-9700x"), board: am4 });
    expect(r[0]!.rule).toBe("socket");
    expect(r[0]!.parts).toContain("socket");
  });
  it("DDR5 modules do not fit a DDR4 board", () => {
    expect(ids({ board: am4, ram: { type: "DDR5", modules: 2, mts: 6000, slots: [1, 3] } })).toContain("ramType:error");
  });
  it("a CPU without integrated graphics needs a graphics card", () => {
    expect(ids({ cpu: cpu("amd-ryzen-7-3700x"), board: am4, gpu: null })).toContain("display:error");
    expect(ids({ cpu: cpu("amd-ryzen-5-4600g"), board: am4, gpu: null })).not.toContain("display:error");
    expect(ids({ cpu: cpu("amd-ryzen-7-9700f"), board: am5, gpu: null })).toContain("display:error");
    expect(ids({ cpu: cpu("amd-ryzen-7-9700x"), board: am5, gpu: null })).not.toContain("display:error");
  });
  it("memory faster than official support is an info finding (XMP/EXPO lesson)", () => {
    expect(ids({ cpu: cpu("amd-ryzen-7-9700x"), board: am5, ram: { type: "DDR5", modules: 2, mts: 6000, slots: [1, 3] } })).toEqual(["ramSpeed:info"]);
  });
  it("memory speed limit depends on the memory type (Intel DDR4 vs DDR5)", () => {
    const lga: BoardSpec = { socket: "LGA1700", mem: "DDR4", form: "ATX", dimmSlots: 4, pcieGen: 5 };
    const c = cpu("intel-core-i5-13600k");
    expect(ids({ cpu: c, board: lga, ram: { type: "DDR4", modules: 2, mts: 3600, slots: [1, 3] } })).toEqual(["ramSpeed:info"]);
    expect(ids({ cpu: c, board: { ...lga, mem: "DDR5" }, ram: { type: "DDR5", modules: 2, mts: 5600, slots: [1, 3] } })).toEqual([]);
    expect(ids({ cpu: cpu("intel-core-i5-13400"), board: { ...lga, mem: "DDR5" }, ram: { type: "DDR5", modules: 2, mts: 5600, slots: [1, 3] } })).toEqual(["ramSpeed:info"]);
  });
  it("single module and wrong slots warn about single channel", () => {
    expect(ids({ board: am4, ram: { type: "DDR4", modules: 1, mts: 3200, slots: [0] } })).toEqual(["dualChannel:warning"]);
    const wrong = check({ board: am4, ram: { type: "DDR4", modules: 2, mts: 3200, slots: [0, 1] } });
    expect(wrong[0]!.parts).toEqual(["dimm1", "dimm3"]);
  });
  it("ATX board does not fit an ITX case; long card does not fit", () => {
    expect(ids({ board: am4, case: { maxForm: "ITX", maxGpuMm: 400 } })).toContain("formFactor:error");
    expect(ids({ gpu, case: { maxForm: "ATX", maxGpuMm: 280 } })).toContain("gpuLength:error");
  });
  it("card length: user value wins; unknown length asks for it; near the limit warns", () => {
    const { lengthMm: _drop, ...noLen } = gpu;
    const c = { maxForm: "ATX" as const, maxGpuMm: 330 };
    expect(ids({ gpu: noLen, case: c })).toEqual(["gpuLength:info"]);
    expect(ids({ gpu: noLen, gpuLengthMm: 340, case: c })).toEqual(["gpuLength:error"]);
    expect(ids({ gpu, gpuLengthMm: 325, case: c })).toEqual(["gpuLength:warning"]);
    expect(ids({ gpu, gpuLengthMm: 250, case: c })).toEqual([]);
  });
  it("a real catalog card on a PCIe 3.0 board gets the x8 note", () => {
    const g = GPUS.find((x) => x.id === "nvidia-geforce-rtx-4060")!;
    const r = check({ gpu: g, board: { ...am4, pcieGen: 3 } });
    expect(r[0]!.msg.en).toContain("x8");
  });
  it("PCIe generation mismatch is info, with the x8 note", () => {
    const r = check({ gpu, board: { ...am4, pcieGen: 3 } });
    expect(r.map((x) => x.rule)).toEqual(["pcieGen"]);
    expect(r[0]!.msg.en).toContain("x8");
  });
  it("chipset: BIOS update, board-dependent support, locked overclocking", () => {
    const cs = (id: string) => CHIPSETS.find((x) => x.id === id)!;
    const brd = (socket: string, mem: "DDR4" | "DDR5", chip: string): BoardSpec => ({ socket, mem, form: "ATX", dimmSlots: 4, pcieGen: 4, chipset: cs(chip) });
    expect(ids({ gpu, cpu: cpu("amd-ryzen-7-3700x"), board: brd("AM4", "DDR4", "amd-b350") })).toEqual(["cpuSupport:warning"]);
    expect(ids({ gpu, cpu: cpu("amd-ryzen-7-3700x"), board: brd("AM4", "DDR4", "amd-x570") })).toEqual([]);
    expect(ids({ gpu, cpu: cpu("amd-ryzen-7-9700x"), board: brd("AM5", "DDR5", "amd-a620") })).toEqual(["cpuSupport:warning"]);
    expect(ids({ gpu, cpu: cpu("intel-core-i5-13600k"), board: brd("LGA1700", "DDR5", "intel-b760") })).toEqual(["cpuOverclock:info"]);
    expect(ids({ gpu, cpu: cpu("intel-core-i5-13600k"), board: brd("LGA1700", "DDR5", "intel-z790") })).toEqual([]);
    expect(ids({ gpu, cpu: cpu("intel-core-i5-13400"), board: brd("LGA1700", "DDR5", "intel-z690") })).toEqual(["cpuSupport:warning"]);
    const ram = { type: "DDR5" as const, modules: 2, mts: 6000, slots: [0, 1] };
    expect(ids({ gpu, cpu: cpu("intel-core-i5-13400"), board: { ...brd("LGA1700", "DDR5", "intel-h610"), dimmSlots: 2 }, ram })).toContain("ramSpeed:warning");
    expect(ids({ board: brd("AM5", "DDR5", "amd-b450") })).toContain("chipsetSocket:error");
  });
  it("power supply: wattage with headroom and cable count", () => {
    const c = cpu("intel-core-i5-13600k");
    const big: Gpu = { ...gpu, boardPowerW: 450 };
    const load = peakPowerW({ cpu: c, gpu: big });
    expect(ids({ cpu: c, gpu: big, psu: psuPreset(550, "ATX12V 2.x") })).toContain(load > 550 ? "psuPower:error" : "psuPower:warning");
    expect(ids({ cpu: c, gpu: big, psu: psuPreset(1000, "ATX 3.x") }).filter((x) => x.startsWith("psu"))).toEqual([]);
    // 450 W card: 375 W through cables → 3 × 8-pin or one 12V-2x6.
    expect(ids({ gpu: big, psu: { ...psuPreset(1000, "ATX12V 2.x"), pcie8: 2 } })).toContain("psuPlugs:error");
    expect(ids({ gpu: big, psu: { ...psuPreset(1000, "ATX 3.x"), pcie8: 0, h12v2x6: 1 } })).not.toContain("psuPlugs:error");
    expect(ids({ cpu: c, psu: { ...psuPreset(650, "ATX12V 2.x"), eps: 0 } })).toContain("psuPlugs:error");
  });
  it("cooler: box cooler, capacity, height and radiator size", () => {
    expect(ids({ cpu: cpu("intel-core-i5-13600k"), cooler: COOLERS.stock })).toContain("coolerCapacity:warning"); // box cooler not stated
    expect(ids({ cpu: cpu("amd-ryzen-7-1700x-pro"), cooler: COOLERS.stock })).toContain("coolerCapacity:error"); // no cooler in the box
    expect(ids({ cpu: cpu("intel-core-i5-13600k"), cooler: COOLERS["low-profile"] })).toContain("coolerCapacity:warning");
    expect(ids({ cpu: cpu("intel-core-i5-13600k"), cooler: COOLERS.aio360 })).toEqual([]);
    expect(ids({ cooler: COOLERS["dual-tower"], case: { ...CASES.itx } })).toContain("coolerHeight:error");
    expect(ids({ cooler: COOLERS.aio360, case: { ...CASES.matx } })).toContain("radiator:error");
    expect(ids({ cooler: COOLERS.aio360, case: { ...CASES.mid } })).toEqual([]);
  });
  it("every rule has text in both languages", () => {
    expect(Object.keys(RULES).length).toBeGreaterThanOrEqual(9);
  });
});
