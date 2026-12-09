// Generic part classes: power supply, CPU cooler, case. These are not product records. The user picks a class and
// can change the numbers. Every class value is ASSUMED (typical figure, no source yet) unless a source is named.
import type { FormFactor, Status } from "./schema";

export interface Sourced<T> {
  value: T;
  status: Status;
  /** Where the value comes from, or why it is assumed. */
  basis: string;
}

/** Power limits for graphics card power. */
export const POWER = {
  /** 16-pin 12VHPWR (ATX 3.0) / 12V-2x6 (ATX 3.1) connector. */
  h12v2x6W: {
    value: 600,
    status: "SOURCED",
    basis: "Wikipedia 'ATX' rev 1389040985: '16-pin 12VHPWR connector that can deliver up to 600 W for H+ and up to 675 W in H++'",
  },
  pcie8W: { value: 150, status: "SOURCED", basis: "Wikipedia 'PCI Express' rev 1390177536: 'Optional connectors add 75 W (6-pin) or 150 W (8-pin) of +12 V power'" },
  pcie6W: { value: 75, status: "SOURCED", basis: "Wikipedia 'PCI Express' rev 1390177536: 'Optional connectors add 75 W (6-pin) or 150 W (8-pin) of +12 V power'" },
  slotW: { value: 75, status: "SOURCED", basis: "Wikipedia 'PCI Express' rev 1390177536: 'x16 graphics cards can draw up to 75 W'" },
  /** Board, memory, drives and fans together. */
  restW: { value: 60, status: "ASSUMED", basis: "rough figure for board, RAM, 1–2 drives and 3–4 fans" },
  /** Recommended headroom over the peak estimate (PLAN §5 rule 11). */
  headroom: { value: 1.3, status: "ASSUMED", basis: "PLAN §5 rule 11: 30 % headroom, to verify" },
} satisfies Record<string, Sourced<number>>;

export type PsuStd = "ATX12V 2.x" | "ATX 3.x";

export interface PsuSpec {
  watts: number;
  std: PsuStd;
  /** CPU EPS 8-pin (4+4) cables. */
  eps: number;
  /** PCIe 8-pin (6+2) cables for the graphics card. */
  pcie8: number;
  /** 16-pin 12VHPWR / 12V-2x6 cables (ATX 3.x). */
  h12v2x6: number;
}

export const PSU_WATTS = [400, 450, 550, 650, 750, 850, 1000, 1200, 1600];

/** Typical cable set for a wattage (ASSUMED). The user can change the counts. */
export function psuPreset(watts: number, std: PsuStd): PsuSpec {
  const pcie8 = watts < 500 ? 1 : watts < 700 ? 2 : watts < 900 ? 3 : 4;
  return { watts, std, eps: watts >= 850 ? 2 : 1, pcie8, h12v2x6: std === "ATX 3.x" && watts >= 750 ? 1 : 0 };
}

export type CoolerKind = "stock" | "low-profile" | "tower" | "dual-tower" | "aio240" | "aio360";

export interface CoolerSpec {
  kind: CoolerKind;
  /** Heat the cooler can move at normal fan speed, in W (ASSUMED class figure). */
  capacityW: number;
  /** Height above the CPU for air coolers, in mm. */
  heightMm?: number;
  /** Radiator length for all-in-one liquid coolers, in mm. */
  radiatorMm?: number;
}

export const COOLERS: Record<CoolerKind, CoolerSpec> = {
  stock: { kind: "stock", capacityW: 95, heightMm: 70 },
  "low-profile": { kind: "low-profile", capacityW: 65, heightMm: 47 },
  tower: { kind: "tower", capacityW: 180, heightMm: 158 },
  "dual-tower": { kind: "dual-tower", capacityW: 250, heightMm: 165 },
  aio240: { kind: "aio240", capacityW: 250, radiatorMm: 240 },
  aio360: { kind: "aio360", capacityW: 300, radiatorMm: 360 },
};

export type CaseKind = "itx" | "matx" | "mid" | "full";

export interface CaseClass {
  kind: CaseKind;
  maxForm: FormFactor;
  maxGpuMm: number;
  maxCoolerMm: number;
  radiatorsMm: number[];
}

export const CASES: Record<CaseKind, CaseClass> = {
  itx: { kind: "itx", maxForm: "ITX", maxGpuMm: 300, maxCoolerMm: 70, radiatorsMm: [120, 240] },
  matx: { kind: "matx", maxForm: "mATX", maxGpuMm: 330, maxCoolerMm: 160, radiatorsMm: [120, 240] },
  mid: { kind: "mid", maxForm: "ATX", maxGpuMm: 360, maxCoolerMm: 165, radiatorsMm: [120, 240, 280, 360] },
  full: { kind: "full", maxForm: "E-ATX", maxGpuMm: 420, maxCoolerMm: 180, radiatorsMm: [120, 240, 280, 360, 420] },
};

export const CLASS_STATUS: Status = "ASSUMED";
