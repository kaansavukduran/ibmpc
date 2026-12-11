import { expect, it } from "vitest";
import { content } from "../../src/museum/q/antikythera.js";
import antikythera from "../../src/museum/devices/antikythera.js";

it("transmits three opposite rotations and 254 sidereal turns per 19 years", () => {
  const model = content("en");
  const rotors = model.parts.slice(1).map(p => p.build());
  model.pose(19);
  const turns = rotors.map(g => g.rotation.y / (2 * Math.PI));
  expect(turns[0]).toBeCloseTo(-19);
  expect(turns[1]).toBeCloseTo(32);
  expect(turns[2]).toBeCloseTo(-64);
  expect(turns[3]).toBeCloseTo(254);
});

it("keeps a removed output still and maps the February 208 BCE eclipse to Saros cell 184", () => {
  let out = true;
  const os = antikythera.createOS({ missing: () => out, toast() {}, redraw() {}, setStatus() {} });
  os.set(-40);
  expect(os.state.position).toBe(0);
  out = false;
  os.set(-40);
  expect(os.state).toMatchObject({ lunar: true, saros: 183 });
  os.set(183);
  expect(os.state).toMatchObject({ lunar: true, saros: 183 });
  os.set(235);
  expect(os.state).toMatchObject({ metonic: 0, saros: 12 });
});
