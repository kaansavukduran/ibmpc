// Representative motherboard classes (PLAN §15, v0.20). These are not product records: real boards differ.
// A class gives the counts the rules need (M.2, SATA, fan and lighting headers, video outputs) and the
// lane sharing that is common on boards of that tier. Every value is ASSUMED (typical figure, no source)
// unless a basis says otherwise. The rules say "on many boards" and send the user to the manual.
import type { Chipset, FormFactor } from "./schema";

export type BoardTier = "entry" | "mid" | "high";
export type VideoPort = "HDMI" | "DP" | "VGA";

export interface BoardClass {
  tier: BoardTier;
  /** M.2 slots for SSDs. */
  m2: number;
  sata: number;
  /** On many boards an M.2 slot shares lanes with SATA ports: using that slot turns those ports off. */
  m2SharesSata?: { m2: number; sata: number[] };
  /** On some high-end boards an M.2 slot takes lanes from the top x16 slot, which then runs at x8. */
  m2SharesX16?: number;
  /** 4-pin fan headers, CPU_FAN and pump headers included. */
  fanHeaders: number;
  /** 3-pin 5 V addressable RGB headers. */
  argb: number;
  /** 4-pin 12 V RGB headers. */
  rgb12: number;
  /** Rear video outputs (they work only with a CPU that has graphics). */
  video: VideoPort[];
}

/** Tier from the chipset code in the name ("AMD B650" → B): A/H = entry, B/Q/W = mid, X/Z = high (desktop naming). */
export function boardTier(chipsetName: string | undefined): BoardTier {
  const c = /\b([A-Z])\d{3}/.exec((chipsetName ?? "").toUpperCase())?.[1];
  return c === "X" || c === "Z" ? "high" : c === "B" || c === "Q" || c === "W" ? "mid" : "entry";
}

const BASE: Record<BoardTier, BoardClass> = {
  entry: { tier: "entry", m2: 1, sata: 4, fanHeaders: 3, argb: 0, rgb12: 1, video: ["HDMI", "VGA"] },
  mid: { tier: "mid", m2: 2, sata: 4, m2SharesSata: { m2: 2, sata: [3, 4] }, fanHeaders: 5, argb: 1, rgb12: 1, video: ["HDMI", "DP"] },
  high: { tier: "high", m2: 4, sata: 6, m2SharesSata: { m2: 3, sata: [5, 6] }, m2SharesX16: 4, fanHeaders: 7, argb: 2, rgb12: 1, video: ["HDMI"] },
};

/**
 * Limits from the chipset record (SOURCED): no more SATA ports than the chipset has; no M.2 slot when the
 * chipset gives no PCIe 3.0 or newer lane and the CPU has none for M.2 (older entry boards, ASSUMED rule).
 */
function limit(b: BoardClass, cs: Pick<Chipset, "sataMax" | "chipsetLanes" | "m2CpuGen"> | undefined): BoardClass {
  if (!cs) return b;
  const out = { ...b };
  if (cs.sataMax !== undefined && out.sata > cs.sataMax) out.sata = cs.sataMax;
  if (out.m2SharesSata) out.m2SharesSata = { ...out.m2SharesSata, sata: out.m2SharesSata.sata.filter((p) => p <= out.sata) };
  if (out.m2SharesSata && !out.m2SharesSata.sata.length) out.m2SharesSata = undefined;
  if (!cs.m2CpuGen && !cs.chipsetLanes.some((l) => l.gen >= 3)) out.m2 = 0;
  return out;
}

/** Class for a chipset and a form factor: small boards have fewer slots and headers. */
export function boardClass(chipset: string | Pick<Chipset, "name" | "sataMax" | "chipsetLanes" | "m2CpuGen"> | undefined, form: FormFactor): BoardClass {
  const cs = typeof chipset === "string" ? undefined : chipset;
  const b = { ...limit(BASE[boardTier(typeof chipset === "string" ? chipset : chipset?.name)], cs) };
  if (form === "ITX") return { ...b, m2: Math.min(b.m2, 2), sata: 2, m2SharesSata: undefined, m2SharesX16: undefined, fanHeaders: 2, argb: Math.min(1, b.argb), rgb12: 0 };
  if (form === "mATX") return { ...b, m2: Math.min(b.m2, 2), m2SharesX16: undefined, fanHeaders: Math.min(b.fanHeaders, 4) };
  return b;
}

export const BOARD_CLASS_STATUS = "ASSUMED" as const;
