// v0.30: Intel LGA1151 (100/200/300 series) and LGA1200 (400/500 series), from Wikipedia tables.
import { describe, expect, it } from "vitest";
import { check, type Build, type BoardSpec } from "../src/engine/compat";
import { CHIPSETS, CPUS, cpuGen, sockets } from "../src/data/catalog";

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
