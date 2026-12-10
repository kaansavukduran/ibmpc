import { describe, expect, it } from "vitest";
import { THREE } from "../src/scene/kit";
import { MODELS } from "../src/explore/models";
import { along } from "../src/explore/view";

describe("parts up close", () => {
  it("builds every model with labelled, pickable components", () => {
    for (const m of MODELS) {
      const b = m.build();
      expect(b.comps.length, m.id).toBeGreaterThan(3);
      expect(new Set(b.comps.map((c) => c.id)).size).toBe(b.comps.length);
      for (const c of b.comps) {
        expect(c.obj.parent, c.id).toBe(b.root);
        expect(c.obj.userData.part).toBe(c.id);
        for (const t of [c.label, c.text]) expect(t.tr && t.en, `${m.id}/${c.id}`).toBeTruthy();
      }
      expect(b.flows.length, m.id).toBeGreaterThan(0);
      for (const f of b.flows) expect(f.path.length).toBeGreaterThan(1);
      expect(b.comps.some((c) => c.explode.length() > 0), m.id).toBe(true);
    }
  });

  it("gives each component its own materials, so one can light up alone", () => {
    const b = MODELS.find((m) => m.id === "ssd")!.build();
    const mats = new Set<THREE.Material>();
    let n = 0;
    for (const c of b.comps)
      c.obj.traverse((o) => {
        if (o instanceof THREE.Mesh) (mats.add(o.material as THREE.Material), n++);
      });
    expect(mats.size).toBe(n);
  });

  it("moves flow dots along the path by length", () => {
    const p = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(10, 0, 0), new THREE.Vector3(10, 10, 0)];
    expect(along(p, 0).x).toBeCloseTo(0);
    expect(along(p, 0.25).x).toBeCloseTo(5);
    expect(along(p, 0.75).y).toBeCloseTo(5);
    expect(along(p, 1).y).toBeCloseTo(10);
  });
});

describe("parts up close, second set", () => {
  it("covers the parts a PC is built from", () => {
    const ids = MODELS.map((m) => m.id);
    for (const id of ["ssd", "gpu", "cpu", "ram", "board", "psu", "air", "aio", "casefan", "hdd", "satassd", "monitor", "paste", "fpanel"]) expect(ids).toContain(id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("runs each model's extra motion without errors, stopped and working", () => {
    for (const m of MODELS) {
      const b = m.build();
      for (const k of [0, 0.5, 1]) expect(() => b.tick?.(1.3, k)).not.toThrow();
    }
  });

  it("spreads the paste and lowers the cooler as it works", () => {
    const b = MODELS.find((m) => m.id === "paste")!.build();
    const blob = b.comps.find((c) => c.id === "paste")!.obj.children[0]!;
    b.tick!(0, 0);
    const before = blob.scale.x;
    b.tick!(0, 1);
    expect(blob.scale.x).toBeGreaterThan(before * 3);
    expect(blob.scale.y).toBeLessThan(0.2);
  });
});
