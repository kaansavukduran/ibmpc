import { describe, expect, it } from "vitest";
import { CHECKS, FAULTS, Lab } from "../src/lab/faults";

describe("fault lab", () => {
  it("has unique faults, each shown by an existing check", () => {
    expect(new Set(FAULTS.map((f) => f.id)).size).toBe(FAULTS.length);
    for (const f of FAULTS) {
      expect(CHECKS[f.reveal], f.id).toBeDefined();
      for (const t of [f.title, f.finding, f.fix, f.why, f.symptoms.screen]) expect(t.tr && t.en).toBeTruthy();
    }
  });

  it("returns the finding only from the revealing check", () => {
    const lab = new Lab("no-eps");
    expect(lab.check("ram")).toEqual(CHECKS.ram.normal);
    expect(lab.check("eps")).toEqual(lab.fault.finding);
    lab.check("eps");
    expect(lab.done).toEqual(["ram", "eps"]);
  });

  it("scores the diagnosis", () => {
    const lab = new Lab("bios-old");
    expect(lab.diagnose("no-eps")).toBe(false);
    expect(lab.solved).toBe(false);
    expect(lab.diagnose("bios-old")).toBe(true);
    expect(lab.solved).toBe(true);
  });

  it("gives faults with the same symptoms different checks (the user must check, not guess)", () => {
    const cpuLed = FAULTS.filter((f) => f.symptoms.led === "CPU");
    expect(cpuLed.length).toBeGreaterThan(1);
    expect(new Set(cpuLed.map((f) => f.reveal)).size).toBe(cpuLed.length);
  });

  it("picks a fault from a seed", () => {
    expect(new Lab(3).fault).toBe(FAULTS[3]);
    expect(new Lab(FAULTS.length + 1).fault).toBe(FAULTS[1]);
  });
});
