import { describe, expect, it } from "vitest";
import { BIOS_KEY, DEFAULTS, fanAt, loadSettings, saveSettings, thermal } from "../src/bios/model";
import { CPUS } from "../src/data/catalog";
import { COOLERS } from "../src/data/classes";
import type { Build } from "../src/engine/compat";

const cpu = (id: string) => CPUS.find((c) => c.id === id)!;
const b = (id: string, cooler: keyof typeof COOLERS): Build => ({ cpu: cpu(id), cooler: COOLERS[cooler] });

describe("hardware monitor model", () => {
  it("fan curves rise with temperature; full speed is flat", () => {
    expect(fanAt("silent", 20)).toBeCloseTo(0.2);
    expect(fanAt("standard", 60)).toBeCloseTo(0.55);
    expect(fanAt("standard", 99)).toBe(1);
    expect(fanAt("full", 40)).toBe(1);
    for (const m of ["silent", "standard"] as const) for (let t = 30; t < 95; t += 5) expect(fanAt(m, t + 5)).toBeGreaterThanOrEqual(fanAt(m, t));
  });

  it("more load and a higher power limit make the CPU hotter; idle stays cool", () => {
    const x = b("amd-ryzen-7-9700x", "tower");
    const idle = thermal(x, DEFAULTS, 0)!, full = thermal(x, DEFAULTS, 1)!, max = thermal(x, { ...DEFAULTS, power: "max" }, 1)!;
    expect(idle.tempC).toBeLessThan(full.tempC);
    expect(full.tempC).toBeLessThanOrEqual(max.tempC);
    expect(idle.tempC).toBeLessThan(45);
    expect(full.throttle).toBe(false);
  });

  it("a faster fan profile is cooler and louder", () => {
    const x = b("amd-ryzen-7-9700x", "tower");
    const silent = thermal(x, { ...DEFAULTS, fan: "silent" }, 1)!, full = thermal(x, { ...DEFAULTS, fan: "full" }, 1)!;
    expect(full.tempC).toBeLessThan(silent.tempC);
    expect(full.dbA).toBeGreaterThan(silent.dbA);
  });

  it("a weak cooler on a strong CPU throttles at the limit", () => {
    const strong = CPUS.filter((c) => (c.maxPowerW ?? c.tdpW) >= 200)[0]!;
    const t = thermal({ cpu: strong, cooler: COOLERS["low-profile"] }, DEFAULTS, 1)!;
    expect(t.throttle).toBe(true);
    expect(t.tempC).toBe(95);
    expect(t.cpuW).toBeLessThan(strong.maxPowerW ?? strong.tdpW);
  });

  it("no CPU or no cooler: no reading", () => {
    expect(thermal({ cpu: cpu("amd-ryzen-7-9700x") }, DEFAULTS, 1)).toBeNull();
  });

  it("keeps settings between visits and drops bad values", () => {
    const m = new Map<string, string>();
    const st = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
    saveSettings(st, { ...DEFAULTS, xmp: true, fan: "silent" });
    expect(loadSettings(st)).toEqual({ ...DEFAULTS, xmp: true, fan: "silent" });
    m.set(BIOS_KEY, JSON.stringify({ xmp: "yes", fan: "turbo", boot: "usb-ssd", evil: 1 }));
    expect(loadSettings(st)).toEqual({ ...DEFAULTS, boot: "usb-ssd" });
    m.set(BIOS_KEY, "{broken");
    expect(loadSettings(st)).toEqual(DEFAULTS);
  });
});

describe("memory training", () => {
  it("a profile far above the official speed trains on first start; JEDEC does not", async () => {
    const { effects } = await import("../src/bios/model");
    const cs = (await import("../src/data/catalog")).CHIPSETS.find((c) => c.id === "amd-b850")!;
    const x: Build = { cpu: cpu("amd-ryzen-7-9700x"), board: { socket: "AM5", mem: "DDR5", form: "ATX", dimmSlots: 4, pcieGen: 4, chipset: cs }, ram: { type: "DDR5", modules: 2, mts: 7200, slots: [1, 3] } };
    expect(effects(x, { ...DEFAULTS, xmp: true }).training).not.toBeNull();
    expect(effects(x, DEFAULTS).training).toBeNull();
    expect(effects({ ...x, ram: { ...x.ram!, mts: 5600 } }, { ...DEFAULTS, xmp: true }).training).toBeNull();
  });
});
