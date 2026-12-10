// Pure layout of a motherboard, in mm. No Three.js here, so tests can check it.
// Frame: u = distance from the rear (I/O) edge toward the front, v = distance from the top edge downward.
// Positions are a generic teaching layout (ASSUMED), not a copy of any real board.
import { FORM_FACTORS } from "../../data/formfactors";
import type { FormFactor, MemType } from "../../data/schema";

export interface Rect {
  id: string;
  /** Top-left corner and size, mm. */
  u: number;
  v: number;
  du: number;
  dv: number;
  /** Height above the PCB, mm. */
  h: number;
}

export interface BoardLayout {
  form: FormFactor;
  mem: MemType;
  /** Board size: D along u (front-back), W along v (rear edge length). */
  D: number;
  W: number;
  rects: Rect[];
  dimmCount: number;
  pcieX16: number;
  pcieX1: number;
}

/** Slot pitch of expansion slots, 0.8 inch (ASSUMED until the ATX spec is read). */
export const SLOT_PITCH = 20.32;

export function boardLayout(form: FormFactor, mem: MemType = "DDR5"): BoardLayout {
  const ff = FORM_FACTORS[form];
  const D = ff.depthMm;
  const W = ff.widthMm;
  const itx = form === "ITX";
  const rects: Rect[] = [];
  const add = (id: string, u: number, v: number, du: number, dv: number, h: number) => rects.push({ id, u, v, du, dv, h });

  // Expansion slots sit along the rear edge, at the bottom of the board.
  const slots = ff.maxSlots;
  const firstV = W - slots * SLOT_PITCH - (itx ? 8 : 10);

  // Rear I/O shroud along the rear edge, above the first expansion slot.
  add("io", 0, 6, 22, Math.min(160, firstV - 8), 38);

  // CPU socket and its retention frame.
  const sockU = itx ? 70 : Math.min(98, D * 0.4);
  const sockV = itx ? 50 : 62;
  add("socket", sockU - 22, sockV - 22, 44, 44, 5);

  // VRM heatsinks: one on the rear side of the socket, one above it.
  add("vrm-rear", 26, Math.max(14, sockV - 40), 18, 85, 30);
  if (!itx) add("vrm-top", sockU - 30, 8, 70, 16, 26);

  // CPU_FAN 4-pin header at the top edge, near the socket.
  add("cpufan", sockU + 14, 1, 8, 5, 7);

  // 8-pin EPS power at the top-left corner.
  add("eps", 28, 2, 18, 9, 12);

  // Memory slots in front of the socket, running from the top edge downward.
  const dimmCount = itx ? 2 : 4;
  // All desktop DIMM generations share the 133.35 mm length; the notch position differs (see DIMM_NOTCH).
  const dimmLen = 133;
  const dimm0 = sockU + 40;
  for (let i = 0; i < dimmCount; i++) add(`dimm${i}`, dimm0 + i * 9.5, 14, 6, dimmLen, 8);

  // 24-pin ATX power at the front edge.
  add("atx24", D - 9, itx ? 10 : 80, 9, 52, 14);

  // Expansion slots: x16 / x1, from the top slot downward.
  let pcieX16 = 0;
  let pcieX1 = 0;
  for (let i = 0; i < slots; i++) {
    const v = firstV + i * SLOT_PITCH;
    const x16 = i === 0 || (i === 2 && slots >= 4) || (i === 4 && slots >= 7);
    if (x16) pcieX16++;
    else pcieX1++;
    add(x16 ? `pcie16-${i}` : `pcie1-${i}`, 18, v, x16 ? 89 : 25, 7, 11);
  }

  // M.2 2280 slot between the socket and the first expansion slot (ITX: under the board area left free).
  add("m2", itx ? 26 : 36, firstV - (itx ? 30 : 26), 80, 22, 2);

  // Chipset heatsink in the lower front area.
  if (!itx) add("chipset", D - 72, W - 78, 42, 42, 10);

  // SATA ports at the front edge.
  const sata = itx ? 2 : 4;
  add("sata", D - 10, itx ? 70 : 144, 10, sata * 9, 9);

  // Front panel header at the bottom-front corner.
  add("fpanel", D - 34, W - 9, 22, 6, 7);

  // CMOS battery.
  add("cmos", itx ? 112 : D * 0.55, itx ? 150 : firstV + SLOT_PITCH * 1.2, 20, 20, 4);

  return { form, D, W, mem, rects, dimmCount, pcieX16, pcieX1 };
}

export const insideBoard = (r: Rect, L: BoardLayout) => r.u >= 0 && r.v >= 0 && r.u + r.du <= L.D && r.v + r.dv <= L.W;

export const overlaps = (a: Rect, b: Rect) => a.u < b.u + b.du && b.u < a.u + a.du && a.v < b.v + b.dv && b.v < a.v + a.dv;

/** Notch position along a DIMM as a fraction of its length from the left end (ASSUMED, JEDEC not yet read).
 *  Different positions are why one generation does not fit another's slot. */
export const DIMM_NOTCH: Record<MemType, number> = { DDR2: 0.48, DDR3: 0.41, DDR4: 0.53, DDR5: 0.5 };
