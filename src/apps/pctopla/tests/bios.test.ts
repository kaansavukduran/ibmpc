import { describe, expect, it } from "vitest";
import { DEFAULTS, effects, post, tabs, type BiosSettings } from "../src/bios/model";
import { CHIPSETS, CPUS, GPUS } from "../src/data/catalog";
import type { Build } from "../src/engine/compat";

const cpu = (id: string) => CPUS.find((c) => c.id === id)!;
const cs = (id: string) => CHIPSETS.find((c) => c.id === id)!;
const gpu = GPUS.find((g) => g.id === "nvidia-geforce-rtx-4060")!;

const am5: Build = {
  cpu: cpu("amd-ryzen-7-9700x"),
  board: { socket: "AM5", mem: "DDR5", form: "ATX", dimmSlots: 4, pcieGen: 4, chipset: cs("amd-b850") },
  ram: { type: "DDR5", modules: 2, mts: 6000, slots: [1, 3] },
  gpu,
};
const set = (p: Partial<BiosSettings>) => ({ ...DEFAULTS, ...p });

describe("BIOS model", () => {
  it("memory runs at the official speed until the EXPO/XMP profile is enabled", () => {
    expect(effects(am5, DEFAULTS).memMts).toBe(5600);
    expect(effects(am5, set({ xmp: true })).memMts).toBe(6000);
    expect(tabs(am5)[0]!.items[0]!.label.en).toContain("EXPO");
  });
  it("a chipset without memory overclocking locks the profile", () => {
    const h610: Build = { cpu: cpu("intel-core-i5-13400"), board: { socket: "LGA1700", mem: "DDR5", form: "mATX", dimmSlots: 2, pcieGen: 4, chipset: cs("intel-h610") }, ram: { type: "DDR5", modules: 2, mts: 6000, slots: [0, 1] } };
    const item = tabs(h610)[0]!.items[0]!;
    expect(item.label.en).toContain("XMP");
    expect(item.locked!(h610)).not.toBeNull();
    expect(effects(h610, set({ xmp: true })).memMts).toBe(4800);
  });
  it("Windows 11 needs TPM, Secure Boot and no CSM", () => {
    expect(effects(am5, DEFAULTS).win11.ok).toBe(false);
    expect(effects(am5, set({ secureBoot: true })).win11.ok).toBe(true);
    expect(effects(am5, set({ secureBoot: true, csm: true })).win11.missing.length).toBe(1);
  });
  it("Resizable BAR works only with Above 4G Decoding, no CSM and a card", () => {
    expect(effects(am5, set({ rebar: true })).rebarActive).toBe(true);
    expect(effects(am5, set({ rebar: true, above4g: false })).rebarActive).toBe(false);
    expect(effects({ ...am5, gpu: null }, set({ rebar: true })).rebarActive).toBe(false);
  });
  it("boot order without the SSD finds no operating system", () => {
    expect(effects(am5, DEFAULTS).boot.ok).toBe(true);
    expect(effects(am5, set({ boot: "usb-ssd" })).boot.ok).toBe(true);
    expect(effects(am5, set({ boot: "usb-pxe" })).boot.ok).toBe(false);
    expect(effects(am5, set({ csm: true })).boot.ok).toBe(false);
  });
  it("POST: debug LEDs for CPU, DRAM and VGA faults; BIOS Flashback fixes an old BIOS", () => {
    expect(post(am5, false).ok).toBe(true);
    expect(post({ ...am5, ram: { ...am5.ram!, type: "DDR4" } }, false).led).toBe("DRAM");
    expect(post({ ...am5, cpu: cpu("amd-ryzen-7-9700f"), gpu: null }, false).led).toBe("VGA");
    expect(post({ ...am5, board: { ...am5.board!, socket: "AM4" } }, false).led).toBe("CPU");
    const old: Build = { ...am5, cpu: cpu("amd-ryzen-7-3700x"), board: { socket: "AM4", mem: "DDR4", form: "ATX", dimmSlots: 4, pcieGen: 3, chipset: cs("amd-b350") }, ram: { type: "DDR4", modules: 2, mts: 3200, slots: [1, 3] } };
    const r = post(old, false);
    expect(r).toMatchObject({ ok: false, led: "CPU", needsFlashback: true });
    expect(post(old, true).ok).toBe(true);
  });
  it("every menu item has help text in both languages and at least two options", () => {
    for (const tab of tabs(am5))
      for (const it of tab.items) {
        expect(it.help.tr.length, it.key).toBeGreaterThan(20);
        expect(it.help.en.length, it.key).toBeGreaterThan(20);
        expect(it.options.length, it.key).toBeGreaterThanOrEqual(2);
        expect(it.options.some((o) => o.v === DEFAULTS[it.key]), it.key).toBe(true);
      }
  });
});

import { canCertify } from "../src/data/reference";
import { CASES,COOLERS,MONITORS,psuPreset } from "../src/data/classes";
it("requires compatibility and a fitted drive as well as a clean POST for assembly credit",()=>{
  const complete:Build={...am5,storage:{m2:1,sata:0},case:CASES.mid,cooler:COOLERS.tower,
    psu:psuPreset(750,"ATX 3.x"),display:{monitor:MONITORS.find(x=>x.id==="1440p144")!,cable:"DP 1.4"}};
  expect(canCertify(complete,true)).toBe(true);
  expect(canCertify({...complete,storage:{m2:0,sata:0}},true)).toBe(false);
  expect(canCertify({...complete,case:CASES.itx},true)).toBe(false);
  expect(canCertify({...complete,ram:undefined},true)).toBe(false);
});
