// PLAN §5 rules 8 (memory height), 14, 15, 16, 18–22 (v0.20).
import { describe, expect, it } from "vitest";
import { check, RULES, type Build, type BoardSpec } from "../src/engine/compat";
import { COOLERS, LINK_GBPS, MONITORS, modeGbps } from "../src/data/classes";
import { boardClass, boardTier } from "../src/data/boards";
import { CHIPSETS, CPUS } from "../src/data/catalog";

const cpu = (id: string) => CPUS.find((x) => x.id === id)!;
const chip = (id: string) => CHIPSETS.find((x) => x.id === id)!;
const board = (chipset: string, form: BoardSpec["form"] = "ATX"): BoardSpec => ({ socket: "AM5", mem: "DDR5", form, dimmSlots: 4, pcieGen: 5, chipset: chip(chipset) });
const mon = (id: string) => MONITORS.find((m) => m.id === id)!;
const ids = (b: Build) => check(b).map((f) => `${f.rule}:${f.level}`);

describe("v0.20 rules", () => {
  it("has 26 rule functions covering PLAN §5 rules 1–22", () => {
    expect(Object.keys(RULES)).toHaveLength(26);
  });

  it("board tiers come from the chipset name", () => {
    expect(["amd-a620", "amd-b650", "amd-x670e", "intel-h610", "intel-z790"].map((x) => boardTier(chip(x).name))).toEqual(["entry", "mid", "high", "entry", "high"]);
    expect(boardClass("B650", "ITX").sata).toBeLessThan(boardClass("B650", "ATX").sata);
  });

  it("rule 8: tall memory under a dual-tower cooler", () => {
    const b: Build = { ram: { type: "DDR5", modules: 2, mts: 6000, slots: [1, 3], heightMm: 44 }, cooler: COOLERS["dual-tower"] };
    expect(ids(b)).toContain("ramHeight:warning");
    expect(ids({ ...b, ram: { ...b.ram!, heightMm: 32 } })).not.toContain("ramHeight:warning");
    expect(ids({ ...b, cooler: COOLERS.aio240 })).not.toContain("ramHeight:warning");
  });

  it("rule 14: an older cooler kit does not fit LGA1700, but fits AM5", () => {
    expect(ids({ cpu: cpu("intel-core-i5-14600k"), cooler: COOLERS.tower, coolerKit: "old" })).toContain("coolerMount:warning");
    expect(ids({ cpu: cpu("amd-ryzen-7-9700x"), cooler: COOLERS.tower, coolerKit: "old" })).not.toContain("coolerMount:warning");
    expect(ids({ cpu: cpu("intel-core-i5-14600k"), cooler: COOLERS.stock, coolerKit: "old" })).not.toContain("coolerMount:warning");
  });

  it("rule 15: an M.2 slot that shares lanes takes SATA ports away", () => {
    expect(ids({ board: board("amd-b650"), storage: { m2: 2, sata: 4 } })).toContain("m2Sata:warning");
    expect(ids({ board: board("amd-b650"), storage: { m2: 1, sata: 4 } })).not.toContain("m2Sata:warning");
    expect(ids({ board: board("amd-a620"), storage: { m2: 2, sata: 0 } })).toContain("m2Sata:error");
  });

  it("rule 16: the fourth M.2 on a high-end board halves the x16 slot", () => {
    const gpuB = { cpu: cpu("amd-ryzen-7-9700x"), gpu: { pcieGen: 4, pcieLanes: 16, boardPowerW: 200 } as never };
    expect(ids({ ...gpuB, board: board("amd-x670e"), storage: { m2: 4, sata: 0 } })).toContain("pcieShare:info");
    expect(ids({ ...gpuB, board: board("amd-x670e"), storage: { m2: 3, sata: 0 } })).not.toContain("pcieShare:info");
  });

  it("rule 18: the cable must exist on the output and on the monitor", () => {
    const c = cpu("amd-ryzen-7-9700x"); // has integrated graphics
    expect(ids({ cpu: c, gpu: { outputs: ["HDMI", "DP"] } as never, display: { monitor: mon("1080p60"), cable: "VGA" } })).toContain("displayLink:error");
    expect(ids({ cpu: c, gpu: { outputs: ["HDMI", "DP"] } as never, display: { monitor: mon("1080p60"), cable: "DP 1.2" } })).toContain("displayLink:error");
    expect(ids({ cpu: c, gpu: { outputs: ["HDMI", "DP"] } as never, display: { monitor: mon("1440p144"), cable: "DP 1.4" } })).not.toContain("displayLink:error");
    // Without a card the board's outputs count (entry class has VGA).
    expect(ids({ cpu: c, gpu: null, board: board("amd-a620"), display: { monitor: mon("1080p60"), cable: "VGA" } })).not.toContain("displayLink:error");
  });

  it("rule 19: link bandwidth (PLAN example: HDMI 1.4 with 1440p 144 Hz warns)", () => {
    expect(modeGbps(2560, 1440, 144)).toBeGreaterThan(LINK_GBPS["HDMI 1.4"].value);
    const m = { ...mon("1440p144"), inputs: ["HDMI 2.0", "DP 1.4"] as const };
    expect(ids({ display: { monitor: m as never, cable: "HDMI 1.4" } })).toContain("displayRate:warning");
    expect(ids({ display: { monitor: m as never, cable: "HDMI 2.0" } })).not.toContain("displayRate:warning");
    expect(ids({ display: { monitor: mon("2160p144"), cable: "DP 1.4" } })).toContain("displayRate:warning");
    expect(ids({ display: { monitor: mon("2160p144"), cable: "HDMI 2.1" } })).not.toContain("displayRate:warning");
    // The monitor's input caps the link: a DP 2.1 cable on a DP 1.4 input is still DP 1.4.
    expect(ids({ display: { monitor: mon("2160p144"), cable: "DP 2.1" } })).toContain("displayRate:warning");
  });

  it("rule 20: Windows 11 needs TPM 2.0 and Zen+ or newer; Secure Boot is recommended", () => {
    const fw = { tpm: true, secureBoot: true, csm: false };
    expect(ids({ os: "win11", cpu: cpu("amd-ryzen-7-1700"), firmware: fw })).toContain("os:warning");
    expect(ids({ os: "win11", cpu: cpu("amd-ryzen-7-9700x"), firmware: fw })).not.toContain("os:warning");
    expect(ids({ os: "win11", cpu: cpu("amd-ryzen-7-9700x"), firmware: { ...fw, tpm: false } })).toContain("os:warning");
    expect(ids({ os: "win11", cpu: cpu("amd-ryzen-7-9700x"), firmware: { ...fw, csm: true } })).toContain("os:info");
    expect(ids({ os: "win11", cpu: cpu("amd-ryzen-7-9700x"), firmware: { ...fw, secureBoot: false } })).not.toContain("os:warning");
    expect(ids({ os: "linux", cpu: cpu("amd-ryzen-7-1700"), firmware: { ...fw, tpm: false } })).not.toContain("os:warning");
  });

  it("rule 21: more fans than headers suggests a hub", () => {
    expect(ids({ board: board("amd-a620"), cooler: COOLERS.aio360, caseFans: 3 })).toContain("fanHeaders:info");
    expect(ids({ board: board("amd-x670e"), cooler: COOLERS.tower, caseFans: 3 })).not.toContain("fanHeaders:info");
  });

  it("rule 22: a 5 V ARGB fan on a board with only 12 V RGB", () => {
    expect(ids({ board: board("amd-a620"), lighting: "argb" })).toContain("lighting:warning");
    expect(ids({ board: board("amd-b650"), lighting: "argb" })).not.toContain("lighting:warning");
  });
});
