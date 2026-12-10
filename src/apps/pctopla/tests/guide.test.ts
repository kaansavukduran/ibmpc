import { describe, expect, it } from "vitest";
import { Guide, removalSteps, steps } from "../src/assembly/guide";
import { boardLayout } from "../src/scene/parts/board-layout";
import { CASE_TARGETS } from "../src/scene/parts/case";

const ctx = { dimmSlots: 4 as const, cooler: "tower" as const, hasGpu: true };

describe("guided assembly", () => {
  it("a correct path finishes every step and installs every part", () => {
    const g = new Guide(ctx);
    const installed: string[] = [];
    while (!g.finished) {
      const s = g.step!;
      const r = s.confirm ? g.confirm() : g.click(g.pending[0]!);
      expect(r.kind, s.id).toBe("ok");
      if (r.kind === "ok") installed.push(...r.install.map((i) => i.part));
    }
    expect(installed).toEqual(["panel", "cpu", "ram", "ram", "ssd", "paste", "cooler", "fanplug", "standoffs", "ioshield", "board", "psu", "gpu", "epsplug", "atxplug", "fpplug", "casefan", "casefan", "casefan", "panelon", "monitor", "mains", "poweron"]);
  });
  it("memory needs both dual-channel slots; A1 gets the dual-channel answer", () => {
    const g = new Guide(ctx);
    g.confirm();
    g.click("panel");
    g.click("socket");
    expect(g.step!.id).toBe("ram");
    const wrong = g.click("dimm0");
    expect(wrong.kind).toBe("wrong");
    if (wrong.kind === "wrong") expect(wrong.msg.en).toContain("A2 and B2");
    const first = g.click("dimm1");
    expect(first.kind === "ok" && !first.stepDone).toBe(true);
    expect(g.click("dimm1").kind).toBe("ignored");
    const second = g.click("dimm3");
    expect(second.kind === "ok" && second.stepDone).toBe(true);
  });
  it("a 2-slot board uses both slots; no graphics card skips the card step", () => {
    const s = steps({ dimmSlots: 2, cooler: "aio240", hasGpu: false });
    expect(s.find((x) => x.id === "ram")!.targets).toEqual(["dimm0", "dimm1"]);
    expect(s.some((x) => x.id === "gpu")).toBe(false);
  });
  it("the graphics card in the second x16 slot gets the lane answer", () => {
    const g = new Guide(ctx);
    while (g.step!.id !== "gpu") (g.step!.confirm ? g.confirm() : g.click(g.pending[0]!));
    const r = g.click("pcie16-2");
    expect(r.kind === "wrong" && r.msg.en.includes("x4 or x8")).toBe(true);
  });
  it("every target exists on every board layout", () => {
    for (const form of ["E-ATX", "ATX", "mATX", "ITX"] as const) {
      const L = boardLayout(form);
      const ids = new Set<string>([...L.rects.map((r) => r.id), ...CASE_TARGETS]);
      for (const s of steps({ dimmSlots: L.dimmCount as 2 | 4, cooler: "tower", hasGpu: true })) for (const t of s.targets) expect(ids.has(t), `${form} ${s.id} ${t}`).toBe(true);
    }
  });
  it("every instruction sentence is short (STE: at most 20 words)", () => {
    for (const s of steps(ctx)) for (const h of s.how) for (const sent of h.en.split(/(?<=\.)\s/)) expect(sent.split(/\s+/).length, sent).toBeLessThanOrEqual(20);
  });
  it("disassembly starts with cutting the power and removes every installed part", () => {
    const g = new Guide(ctx, "remove");
    expect(g.step!.id).toBe("poweroff");
    expect(g.click("socket").kind).toBe("ignored"); // nothing before the power is cut
    const removed: string[] = [];
    while (!g.finished) {
      const r = g.step!.confirm ? g.confirm() : g.click(g.pending[0]!);
      if (r.kind === "ok") for (const i of r.install) (expect(i.remove).toBe(true), removed.push(i.part));
    }
    expect(removed.sort()).toEqual(["atxplug", "board", "cooler", "cpu", "epsplug", "fanplug", "fpplug", "gpu", "mains", "monitor", "panelon", "paste", "poweron", "ram", "ram", "ssd"]);
  });
  it("disassembly removes the cooler before the CPU", () => {
    const ids = removalSteps(ctx).map((s) => s.id);
    expect(ids.indexOf("cooler")).toBeLessThan(ids.indexOf("cpu"));
    expect(ids.indexOf("gpu")).toBeLessThan(ids.indexOf("m2"));
    expect(ids.indexOf("board")).toBeLessThan(ids.indexOf("cooler"));
  });
  it("the board goes into the case after the standoffs and the I/O shield", () => {
    const ids = steps(ctx).map((s) => s.id);
    expect(ids.slice(0, 2)).toEqual(["prep", "case"]);
    expect(ids.indexOf("standoffs")).toBeLessThan(ids.indexOf("board"));
    expect(ids.indexOf("ioshield")).toBeLessThan(ids.indexOf("board"));
    expect(ids.indexOf("board")).toBeLessThan(ids.indexOf("gpu"));
    expect(ids.slice(-4)).toEqual(["close", "monitor", "mains", "poweron"]);
  });
});
