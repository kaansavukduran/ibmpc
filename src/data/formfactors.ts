// Motherboard form factors. Sizes in mm (width × depth when the board lies flat, I/O edge at the back).
// Status ASSUMED: the ATX / microATX / Mini-ITX / SSI EEB specification documents are not yet read in this project.
import type { FormFactor, Status } from "./schema";

export interface FormFactorSpec {
  id: FormFactor;
  widthMm: number;
  depthMm: number;
  /** Expansion slot positions the form factor allows. */
  maxSlots: number;
  status: Status;
}

export const FORM_FACTORS: Record<FormFactor, FormFactorSpec> = {
  "E-ATX": { id: "E-ATX", widthMm: 305, depthMm: 330, maxSlots: 7, status: "ASSUMED" },
  ATX: { id: "ATX", widthMm: 305, depthMm: 244, maxSlots: 7, status: "ASSUMED" },
  mATX: { id: "mATX", widthMm: 244, depthMm: 244, maxSlots: 4, status: "ASSUMED" },
  ITX: { id: "ITX", widthMm: 170, depthMm: 170, maxSlots: 1, status: "ASSUMED" },
};

/** Order from largest to smallest. A case that takes one form factor also takes every smaller one. */
export const FF_ORDER: FormFactor[] = ["E-ATX", "ATX", "mATX", "ITX"];

export function boardFitsCase(board: FormFactor, caseMax: FormFactor): boolean {
  return FF_ORDER.indexOf(board) >= FF_ORDER.indexOf(caseMax);
}
