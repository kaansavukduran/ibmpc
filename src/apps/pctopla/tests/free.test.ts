// v0.22: free mode (any order, needs explained) and upgrade scenarios.
import { describe, expect, it } from "vitest";
import { Guide, NEEDS, SCENARIOS, removalSteps, steps } from "../src/assembly/guide";

const ctx = { dimmSlots: 4 as const, cooler: "tower" as const, hasGpu: true };

describe("free mode", () => {
  it("knows every build step and names only real steps as needs", () => {
    const ids = new Set(steps(ctx).map((s) => s.id));
    for (const [k, v] of Object.entries(NEEDS)) {
      expect(ids.has(k), k).toBe(true);
      for (const n of v) expect(ids.has(n), `${k} ← ${n}`).toBe(true);
    }
  });

  it("explains a step that has to wait", () => {
    const g = new Guide(ctx, "free");
    expect(g.confirm("prep").kind).toBe("ok");
    const r = g.click("tray"); // the board before the standoffs and the I/O shield
    expect(r.kind).toBe("wrong");
    if (r.kind === "wrong") expect(r.msg.en).toMatch(/standoff/i);
    // RAM before the CPU is fine in free mode.
    expect(g.click("dimm1").kind).toBe("ok");
    expect(g.click("socket")).toMatchObject({ kind: "ok", install: [{ part: "cpu" }] });
    expect(g.click("socket")).toMatchObject({ kind: "ok", install: [{ part: "paste" }] });
  });

  it("can build the whole PC in another order than the guide", () => {
    const g = new Guide(ctx, "free");
    let n = 0;
    // Each round: confirm what can be confirmed, else click the LAST open place (reverse of the guide's habit).
    while (!g.finished && n++ < 200) {
      const c = g.open.find((s) => s.confirm);
      if (c) expect(g.confirm(c.id).kind).toBe("ok");
      else expect(g.click(g.pending[g.pending.length - 1]!).kind).toBe("ok");
    }
    expect(g.finished).toBe(true);
  });

  it("the shut panel blocks work inside", () => {
    const g = new Guide({ ...ctx, hasGpu: false }, "free");
    let n = 0;
    while (!g.done.has("close") && n++ < 200) {
      const c = g.open.find((s) => s.confirm);
      if (c) g.confirm(c.id);
      else g.click(g.open.find((s) => s.id !== "close" && !s.confirm && s.targets.length)?.targets.find((t) => g.pending.includes(t)) ?? g.pending[0]!);
    }
    expect(g.open.map((s) => s.id)).not.toContain("ram");
  });
});

describe("upgrade scenarios", () => {
  it("every scenario step exists and the scenario plays to the end", () => {
    const rem = new Set(removalSteps(ctx).map((s) => s.id));
    const bld = new Set(steps(ctx).map((s) => s.id));
    for (const sc of SCENARIOS) {
      for (const id of sc.steps) expect(id.startsWith("-") ? rem.has(id.slice(1)) : bld.has(id), `${sc.id} ${id}`).toBe(true);
      const g = new Guide(ctx, "build", sc);
      expect(g.list).toHaveLength(sc.steps.length);
      let n = 0;
      while (!g.finished && n++ < 100) expect(g.step!.confirm ? g.confirm() : g.click(g.pending[0]!), `${sc.id} ${g.step?.id}`).toMatchObject({ kind: "ok" });
      expect(g.finished).toBe(true);
    }
  });
});
