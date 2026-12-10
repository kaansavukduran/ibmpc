// Motherboard form factors. Sizes in mm (width × depth when the board lies flat, I/O edge at the back).
// Source: Wikipedia "ATX", section "Variants", table "Max. size" and "Slots" (CC BY-SA 4.0).
// Wikipedia marks that section "factual accuracy is disputed" (banner since April 2020): the values agree with
// the common figures, but the ATX / microATX / Mini-ITX specification documents are not yet read in this project.
import type { FormFactor, Source, Status } from "./schema";

export interface FormFactorSpec {
  id: FormFactor;
  /** Name in the source table. */
  sourceName: string;
  widthMm: number;
  depthMm: number;
  /** Expansion slot positions the form factor allows. */
  maxSlots: number;
  status: Status;
}

export const FORM_FACTOR_SOURCE: Source & { note: string } = {
  title: "ATX",
  org: "Wikipedia",
  year: 2026,
  url: "https://en.wikipedia.org/w/index.php?title=ATX&oldid=1389040985",
  type: "wikipedia",
  license: "CC BY-SA 4.0",
  revision: 1389040985,
  note: "Section 'Variants' carries a 'factual accuracy is disputed' banner.",
};

export const FORM_FACTORS: Record<FormFactor, FormFactorSpec> = {
  "E-ATX": { id: "E-ATX", sourceName: "Extended ATX (standard)", widthMm: 305, depthMm: 330, maxSlots: 7, status: "SOURCED" },
  ATX: { id: "ATX", sourceName: "ATX", widthMm: 305, depthMm: 244, maxSlots: 7, status: "SOURCED" },
  mATX: { id: "mATX", sourceName: "microATX", widthMm: 244, depthMm: 244, maxSlots: 4, status: "SOURCED" },
  ITX: { id: "ITX", sourceName: "Mini-ITX", widthMm: 170, depthMm: 170, maxSlots: 1, status: "SOURCED" },
};

/** Order from largest to smallest. A case that takes one form factor also takes every smaller one. */
export const FF_ORDER: FormFactor[] = ["E-ATX", "ATX", "mATX", "ITX"];

export function boardFitsCase(board: FormFactor, caseMax: FormFactor): boolean {
  return FF_ORDER.indexOf(board) >= FF_ORDER.indexOf(caseMax);
}
