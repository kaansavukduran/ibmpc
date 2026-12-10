import { describe, expect, it } from "vitest";
import { THREE } from "../src/scene/kit";
import { caseGeo } from "../src/scene/parts/case";
import { boardLayout } from "../src/scene/parts/board-layout";
import { cableMesh, grow, planCables } from "../src/scene/parts/cables";

describe("cables", () => {
  const G = caseGeo("mid", boardLayout("ATX"));
  const plugs = { atx: new THREE.Vector3(9, 2, -2), eps: new THREE.Vector3(-12, 2, -18), gpu: new THREE.Vector3(5, 14, 4), fp: new THREE.Vector3(8, 1.5, 9) };

  it("plans one cable per plug in, plus one per case fan", () => {
    const c = planCables(G, plugs, ["fan-front-0", "fan-rear"]);
    expect(c.map((x) => x.id)).toEqual(["atx24", "eps", "pcie", "fpanel", "fan:fan-front-0", "fan:fan-rear"]);
    expect(planCables(G, { atx: plugs.atx }, []).map((x) => x.id)).toEqual(["atx24"]);
  });

  it("each power cable starts at the PSU and ends just above its plug", () => {
    for (const s of planCables(G, plugs, []).filter((x) => x.id !== "fpanel")) {
      expect(s.from.distanceTo(G.psu), s.id).toBeLessThan(10);
      const plug = { atx24: plugs.atx, eps: plugs.eps, pcie: plugs.gpu }[s.id]!;
      expect(s.to.distanceTo(plug), s.id).toBeLessThan(1.5);
      expect(s.to.y, s.id).toBeGreaterThan(plug.y);
    }
  });

  it("a cable grows from nothing to whole", () => {
    const m = cableMesh(planCables(G, plugs, [])[0]!);
    grow(m, 0);
    expect(m.geometry.drawRange.count).toBe(0);
    grow(m, 1);
    expect(m.geometry.drawRange.count).toBe(m.userData.drawMax);
  });
});
