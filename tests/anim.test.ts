import { describe, expect, it } from "vitest";
import { THREE } from "../src/scene/kit";
import { busy, finishAll, from, step, tween } from "../src/scene/anim";
import { animateIn } from "../src/scene/parts/installed";
import { buildPart } from "../src/scene/parts/installed";
import { boardLayout } from "../src/scene/parts/board-layout";

describe("install animations", () => {
  it("a tween ends exactly at its target and calls done", () => {
    const o = new THREE.Object3D();
    let done = false;
    tween(o, { p: new THREE.Vector3(10, 0, 0) }, 0.5, 0, () => (done = true));
    const t0 = performance.now() / 1000;
    step(t0 + 0.25);
    expect(o.position.x).toBeGreaterThan(0);
    expect(o.position.x).toBeLessThan(10);
    step(t0 + 1);
    expect(o.position.x).toBe(10);
    expect(done).toBe(true);
    expect(busy()).toBe(false);
  });

  it("from() starts away and comes back to where the part belongs", () => {
    const o = new THREE.Object3D();
    o.position.set(1, 2, 3);
    from(o, { p: new THREE.Vector3(1, 9, 3) }, 0.4);
    expect(o.position.y).toBe(9);
    finishAll();
    expect(o.position.toArray()).toEqual([1, 2, 3]);
  });

  it("every board part lands in the place it was built for", () => {
    const L = boardLayout("ATX");
    const at: Record<string, string> = { cpu: "socket", ram: "dimm1", ssd: "m2", paste: "socket", cooler: "socket", fanplug: "cpufan", gpu: "pcie16-0", epsplug: "eps", atxplug: "atx24", fpplug: "fpanel" };
    for (const [part, a] of Object.entries(at)) {
      const o = buildPart({ part: part as never, at: a }, L, { cooler: "tower", gpuLenMm: 285 });
      const p = o.position.clone();
      const r = o.rotation.clone();
      animateIn(o, part as never);
      for (let i = 0; i < 4; i++) finishAll(); // chained tweens start when the first ends
      expect(o.position.distanceTo(p), part).toBeLessThan(1e-6);
      expect(Math.abs(o.rotation.z - r.z), part).toBeLessThan(1e-6);
      const lever = o.getObjectByName("lever");
      if (lever) expect(Math.abs(lever.rotation.x)).toBeLessThan(1e-6);
    }
  });
});
