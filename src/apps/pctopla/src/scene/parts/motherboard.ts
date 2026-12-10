// Motherboard mesh built from the pure layout. Units: layout in mm, scene in cm.
import { THREE, M, box, cyl, group, finStack, mat, silk, tag } from "../kit";
import { boardLayout, DIMM_NOTCH, type BoardLayout, type Rect } from "./board-layout";
import type { FormFactor, MemType } from "../../data/schema";

export const PCB_T = 0.16; // 1.6 mm board thickness

/** Centre of a layout rect in scene cm, board centred on the origin, top face at y = PCB_T. */
export function centre(L: BoardLayout, r: Rect) {
  return { x: (r.u + r.du / 2 - L.D / 2) / 10, z: (r.v + r.dv / 2 - L.W / 2) / 10, w: r.du / 10, d: r.dv / 10, h: r.h / 10 };
}

function feature(L: BoardLayout, r: Rect): THREE.Object3D {
  const c = centre(L, r);
  const y = PCB_T;
  const id = r.id;
  if (id === "socket") {
    const g = group(
      box(c.w, 0.12, c.d, M.steel, 0, 0.06, 0, 0.02),
      box(c.w * 0.82, 0.1, c.d * 0.82, mat(0x2b2b2b, 0.6), 0, 0.15, 0, 0.01),
      box(c.w * 0.62, 0.04, c.d * 0.62, M.gold, 0, 0.21, 0, 0.005),
      box(0.12, 0.12, c.d * 0.9, M.steel, c.w / 2 + 0.2, 0.08, 0, 0.03), // load lever
    );
    // Orientation triangle on the frame corner.
    const tri = new THREE.Mesh(new THREE.CircleGeometry(0.22, 3), mat(0xd8b740, 0.5));
    tri.rotation.x = -Math.PI / 2;
    tri.position.set(-c.w / 2 + 0.35, 0.125, c.d / 2 - 0.35);
    g.add(tri);
    return tag(place(g, c, y), "socket");
  }
  if (id.startsWith("vrm") || id === "chipset") {
    const fins = finStack(c.w, c.h, c.d, Math.max(4, Math.round(c.w * 2.5)), id === "chipset" ? mat(0x30343a, 0.4, 0.6) : M.alu);
    return tag(place(fins, c, y), id);
  }
  if (id.startsWith("dimm")) {
    const notch = DIMM_NOTCH[L.mem];
    const g = group(
      box(c.w, c.h, c.d, M.slot, 0, c.h / 2, 0, 0.03),
      box(c.w * 0.3, 0.02, c.d * 0.96, M.gold, 0, c.h + 0.005, 0, 0.005),
      // Key in the slot at the notch position.
      box(c.w * 0.5, 0.05, 0.12, M.slotLight, 0, c.h, -c.d / 2 + c.d * notch, 0.01),
      box(c.w * 1.15, c.h * 1.1, 0.5, M.slotLight, 0, c.h * 0.55, -c.d / 2 - 0.2, 0.05), // latch top
      box(c.w * 1.15, c.h * 1.1, 0.5, M.slotLight, 0, c.h * 0.55, c.d / 2 + 0.2, 0.05), // latch bottom
    );
    return tag(place(g, c, y), id, { mem: L.mem });
  }
  if (id.startsWith("pcie")) {
    const x16 = id.startsWith("pcie16");
    const g = group(box(c.w, c.h, c.d, x16 ? M.steel : M.slot, 0, c.h / 2, 0, 0.03), box(c.w * 0.96, 0.02, c.d * 0.25, M.black, 0, c.h + 0.005, 0, 0.005));
    if (x16) g.add(box(0.5, c.h * 1.2, c.d * 1.2, M.slotLight, c.w / 2 + 0.2, c.h * 0.6, 0, 0.05)); // retention latch
    return tag(place(g, c, y), id, { lanes: x16 ? 16 : 1 });
  }
  if (id === "m2") {
    const g = group(box(0.6, 0.35, c.d * 0.9, M.slot, -c.w / 2 + 0.3, 0.18, 0, 0.02), cyl(0.18, 0.25, M.steel, 12, c.w / 2 - 0.2, 0.12, 0));
    return tag(place(g, c, y), "m2", { length: 80 });
  }
  if (id === "atx24" || id === "eps" || id === "sata" || id === "fpanel" || id === "cpufan") {
    return tag(place(box(c.w, c.h, c.d, id === "fpanel" ? M.black : M.connector, 0, c.h / 2, 0, 0.03), c, y), id);
  }
  if (id === "cmos") {
    return tag(place(cyl(c.w / 2, 0.32, M.steel, 32, 0, 0.16, 0), c, y), "cmos");
  }
  if (id === "io") {
    return tag(place(box(c.w, c.h, c.d, mat(0x2a2d31, 0.45, 0.4), 0, c.h / 2, 0, 0.1), c, y), "io");
  }
  return place(box(c.w, c.h, c.d, M.chip, 0, c.h / 2, 0), c, y);
}

function place(o: THREE.Object3D, c: ReturnType<typeof centre>, y: number) {
  o.position.set(c.x, y, c.z);
  return o;
}

export function buildMotherboard(form: FormFactor, mem: MemType = "DDR5") {
  const L = boardLayout(form, mem);
  const g = new THREE.Group();
  g.add(tag(box(L.D / 10, PCB_T, L.W / 10, M.pcb, 0, PCB_T / 2, 0, 0.04), "pcb"));
  for (const r of L.rects) g.add(feature(L, r));
  if (form !== "ITX") {
    // Silk-screen label in the free area between the chipset and the front panel header.
    const lbl = silk(`${form} · ${mem}`, 6, 1);
    lbl.position.set(L.D / 20 - 6, PCB_T + 0.01, L.W / 20 - 1.5);
    g.add(lbl);
  }
  g.add(debugLeds(L));
  return tag(g, "motherboard", { form, mem, layout: L });
}

/** Four debug LEDs (CPU, DRAM, VGA, BOOT) beside the 24-pin header, as on many current boards (ASSUMED place). */
export const LED_NAMES = ["CPU", "DRAM", "VGA", "BOOT"] as const;
const LED_COLOR: Record<string, number> = { CPU: 0xff3b30, DRAM: 0xffcc00, VGA: 0xffffff, BOOT: 0x34c759 };

function debugLeds(L: BoardLayout) {
  const atx = L.rects.find((r) => r.id === "atx24")!;
  const g = new THREE.Group();
  LED_NAMES.forEach((n, i) => {
    const m = box(0.35, 0.15, 0.22, mat(0x2a2a2a, 0.4, 0, { emissive: LED_COLOR[n], emissiveIntensity: 0 }).clone(), 0, 0.08, i * 0.45, 0.02);
    m.name = "led:" + n;
    g.add(m);
    const lbl = silk(n, 0.9, 0.3);
    lbl.position.set(-0.75, 0.01, i * 0.45);
    g.add(lbl);
  });
  const u = atx.u - 9, v = atx.v + atx.dv + 6;
  g.position.set((u - L.D / 2) / 10, PCB_T, (v - L.W / 2) / 10);
  return tag(g, "debugled");
}

/** Light one debug LED (or none). */
export function setLed(board: THREE.Object3D, led: string | null) {
  for (const n of LED_NAMES) {
    const m = board.getObjectByName("led:" + n) as THREE.Mesh | undefined;
    if (m) (m.material as THREE.MeshStandardMaterial).emissiveIntensity = n === led ? 2.5 : 0;
  }
}
