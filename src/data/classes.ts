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

/** Power plug on a graphics card. Partner cards may differ from the reference design. */
export interface GpuPlug {
  kind: "none" | "pcie" | "12VHPWR" | "12V-2x6";
  /** Number of PCIe 8-pin plugs (kind "pcie"). */
  count: number;
  status: Status;
  basis: string;
}

const PLUG_SRC = "Wikipedia '12VHPWR' rev 1390586741";

/** Plug of the reference design, by family; PCIe plug count from board power (ASSUMED: count is not in the source tables). */
export function gpuPlug(g: { family?: string; boardPowerW: number; vendor: string }): GpuPlug {
  if (g.family === "geforce-rtx-50")
    return { kind: "12V-2x6", count: 0, status: "SOURCED", basis: `${PLUG_SRC}: 'The GeForce RTX 50 series use the new 12V-2x6 socket instead of the 12VHPWR.'` };
  if (g.family === "geforce-rtx-40")
    return { kind: "12VHPWR", count: 0, status: "ASSUMED", basis: `${PLUG_SRC}: 'The connector first appeared in the Nvidia RTX 40 GPUs.' Not every RTX 40 card has it; small partner cards often use 8-pin.` };
  const cable = Math.max(0, g.boardPowerW - POWER.slotW.value);
  if (cable === 0) return { kind: "none", count: 0, status: "ASSUMED", basis: "Board power within the slot's 75 W: no plug needed (some cards still have a 6-pin)." };
  return { kind: "pcie", count: Math.ceil(cable / POWER.pcie8W.value), status: "ASSUMED", basis: "8-pin count = (board power − 75 W slot) / 150 W, rounded up. Real cards often add one more plug for headroom." };
}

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

// ---------------------------------------------------------------- display links (PLAN §5 rules 18 and 19)
export type Cable = "HDMI 1.4" | "HDMI 2.0" | "HDMI 2.1" | "DP 1.2" | "DP 1.4" | "DP 2.1" | "VGA";
export type Port = "HDMI" | "DP" | "VGA";
export const portOf = (c: Cable): Port => (c.startsWith("HDMI") ? "HDMI" : c.startsWith("DP") ? "DP" : "VGA");

/** Effective data rate of a link after encoding overhead, in Gbit/s. VGA is analogue: no digital rate. */
export const LINK_GBPS: Record<Exclude<Cable, "VGA">, Sourced<number>> = {
  "HDMI 1.4": { value: 8.16, status: "ASSUMED", basis: "Wikipedia 'HDMI' rev 1390383248, version table 'Max. data rate' 8.16 (read through a summary, not word for word)" },
  "HDMI 2.0": { value: 14.4, status: "ASSUMED", basis: "Wikipedia 'HDMI' rev 1390383248, version table 'Max. data rate' 14.4 (read through a summary, not word for word)" },
  "HDMI 2.1": { value: 42, status: "ASSUMED", basis: "Wikipedia 'HDMI' rev 1390383248, version table 'Max. data rate' 42.0 (read through a summary, not word for word)" },
  "DP 1.2": { value: 17.28, status: "SOURCED", basis: "Wikipedia 'DisplayPort' rev 1388133916: 'the doubling of the data rate to 17.28 Gbit/s in High Bit Rate 2 (HBR2) mode'" },
  "DP 1.4": { value: 25.92, status: "SOURCED", basis: "Wikipedia 'DisplayPort' rev 1388133916: 'for a total data throughput of 25.92 Gbit/s after factoring in 8b/10b encoding overhead'" },
  "DP 2.1": { value: 77.37, status: "SOURCED", basis: "Wikipedia 'DisplayPort' rev 1388133916: main table 'Maximum total data rate 77.37 Gbit/s' (2.0–2.1a)" },
};

/** Blanking overhead on top of the visible pixels (reduced-blanking timings, about 8 %). ASSUMED. */
export const BLANKING = 1.08;

/** Data rate a mode needs at 8 bits per colour (24 bit/pixel), in Gbit/s, without compression (DSC). */
export const modeGbps = (w: number, h: number, hz: number) => Math.round(((w * h * hz * 24 * BLANKING) / 1e9) * 100) / 100;

export interface MonitorClass {
  id: string;
  w: number;
  h: number;
  hz: number;
  /** Inputs and the newest link each one takes. */
  inputs: Cable[];
}

/** Typical monitors (ASSUMED class figures). */
export const MONITORS: MonitorClass[] = [
  { id: "1080p60", w: 1920, h: 1080, hz: 60, inputs: ["HDMI 1.4", "VGA"] },
  { id: "1080p144", w: 1920, h: 1080, hz: 144, inputs: ["HDMI 2.0", "DP 1.2"] },
  { id: "1440p144", w: 2560, h: 1440, hz: 144, inputs: ["HDMI 2.0", "DP 1.4"] },
  { id: "1440p240", w: 2560, h: 1440, hz: 240, inputs: ["HDMI 2.1", "DP 1.4"] },
  { id: "2160p60", w: 3840, h: 2160, hz: 60, inputs: ["HDMI 2.0", "DP 1.2"] },
  { id: "2160p144", w: 3840, h: 2160, hz: 144, inputs: ["HDMI 2.1", "DP 1.4"] },
];
export const CABLES: Cable[] = ["HDMI 1.4", "HDMI 2.0", "HDMI 2.1", "DP 1.2", "DP 1.4", "DP 2.1", "VGA"];

/** Outputs of a current graphics card: HDMI and DisplayPort, no VGA (ASSUMED: the GPU records have no output list yet). */
export const GPU_PORTS: Port[] = ["HDMI", "DP"];

// ---------------------------------------------------------------- operating system (rule 20)
export type Os = "win11" | "win10" | "linux";
export const WIN11 = {
  status: "SOURCED" as Status,
  basis: "Wikipedia 'Windows 11' rev 1390463662: 'The operating system requires features such as UEFI, Secure Boot, and Trusted Platform Module (TPM) version 2.0.' and 'Official support is limited to devices with an eighth-generation Intel Core or newer processor, a second-generation AMD Ryzen or newer processor'",
  /** CPU architectures in the catalogue that are older than the official list (first-generation Ryzen = Zen). */
  unsupportedArch: ["Zen"],
  /** Intel families older than 8th-generation Core. Skylake (6th) and Kaby Lake (7th) share the core design with Coffee Lake, so the family decides. */
  unsupportedFamily: ["skylake-s", "kaby-lake-s"],
};

// ---------------------------------------------------------------- memory height, cooler mounting, fans, lighting (rules 8, 14, 21, 22)
/** Module heights (ASSUMED): low-profile kits and kits with tall heat spreaders. */
export const RAM_HEIGHT_MM = { low: 32, tall: 44 };
/** Room under an air cooler's fin stack over the first memory slots, in mm (ASSUMED). undefined = no overhang. */
export const RAM_CLEARANCE_MM: Partial<Record<CoolerKind, number>> = { "dual-tower": 40 };
/** Fans a cooler brings, pump included (ASSUMED). */
export const COOLER_FANS: Record<CoolerKind, number> = { stock: 1, "low-profile": 1, tower: 1, "dual-tower": 2, aio240: 3, aio360: 4 };
/** Sockets an older cooler kit (sold before LGA1700) mounts on. AM5 keeps the AM4 cooler holes (ASSUMED common knowledge). */
export const OLD_KIT_SOCKETS = ["AM4", "AM5", "LGA1151", "LGA1200"];
export type Lighting = "none" | "argb" | "rgb12";
