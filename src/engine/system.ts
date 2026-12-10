// Whole-system view for the benchmark screen: power and heat under load, drive speed, CPU–GPU balance.
// No FPS: there is no licensed measurement source (PLAN §8.2). Every value here is a model estimate.
import type { L } from "../data/schema";
import { CPUS, GPUS } from "../data/catalog";
import { POWER } from "../data/classes";
import { thermal, type BiosSettings } from "../bios/model";
import type { Build } from "./compat";
import { cpuScore, gpuScore } from "./perf";

const l = (tr: string, en: string): L => ({ tr, en });

// ---------------------------------------------------------------- power and heat at full load

export interface Load {
  cpuW: number;
  gpuW: number;
  restW: number;
  totalW: number;
  psuW?: number;
  tempC?: number;
  throttle?: boolean;
  dbA?: number;
}

/** Everything busy (a game plus a render): CPU from the thermal model (it can throttle), card at board power. */
export function systemLoad(b: Build, s: Pick<BiosSettings, "power" | "fan">): Load {
  const th = thermal(b, s, 1);
  const cpuW = th?.cpuW ?? (b.cpu ? b.cpu.maxPowerW ?? b.cpu.tdpW : 0);
  const gpuW = b.gpu?.boardPowerW ?? 0;
  const restW = POWER.restW.value;
  return { cpuW, gpuW, restW, totalW: cpuW + gpuW + restW, psuW: b.psu?.watts, tempC: th?.tempC, throttle: th?.throttle, dbA: th?.dbA };
}

// ---------------------------------------------------------------- drives: reading a 50 GB game

export type DriveKind = "nvme5" | "nvme4" | "nvme3" | "sata" | "hdd";
/** Typical sequential read of a good drive of each kind, GB/s (ASSUMED class values, not one product). */
export const DRIVES: Record<DriveKind, { gbs: number; label: L }> = {
  nvme5: { gbs: 12, label: l("NVMe SSD (PCIe 5.0)", "NVMe SSD (PCIe 5.0)") },
  nvme4: { gbs: 7, label: l("NVMe SSD (PCIe 4.0)", "NVMe SSD (PCIe 4.0)") },
  nvme3: { gbs: 3.5, label: l("NVMe SSD (PCIe 3.0)", "NVMe SSD (PCIe 3.0)") },
  sata: { gbs: 0.55, label: l("SATA SSD", "SATA SSD") },
  hdd: { gbs: 0.2, label: l("Sabit disk (HDD)", "Hard disk (HDD)") },
};
export const GAME_GB = 50;

/** The build's fastest drive: M.2 at the board's PCIe generation (ASSUMED: the M.2 slot matches the x16 slot), else SATA. */
export function driveOf(b: Build): DriveKind | null {
  if ((b.storage?.m2 ?? 0) > 0) {
    const g = Math.max(3, Math.min(5, b.board?.pcieGen ?? 4));
    return `nvme${g}` as DriveKind;
  }
  return (b.storage?.sata ?? 0) > 0 ? "sata" : null;
}

export const readSeconds = (k: DriveKind) => GAME_GB / DRIVES[k].gbs;

// ---------------------------------------------------------------- CPU–GPU balance (no FPS)

/** Share (0–100) of the list at or below v. */
export function percentile(v: number, all: number[]): number {
  if (!all.length) return 0;
  return Math.round((all.filter((x) => x <= v).length / all.length) * 100);
}

let cpuSingles: number[] | null = null;
let gpuTflops: number[] | null = null;

export interface Balance {
  cpuPct: number;
  gpuPct: number;
  side: "cpu" | "gpu" | "even";
  text: L;
}

/** Where the CPU (single core) and the card (FP32) sit in this app's catalogue; a large gap says which one holds the other back. */
export function balance(b: Build): Balance | null {
  if (!b.cpu || !b.gpu) return null;
  cpuSingles ??= CPUS.map((c) => cpuScore(c).single);
  gpuTflops ??= GPUS.map((g) => gpuScore(g, g.pcieGen).tflops);
  const cpuPct = percentile(cpuScore(b.cpu).single, cpuSingles);
  const gpuPct = percentile(gpuScore(b.gpu, b.gpu.pcieGen).tflops, gpuTflops);
  const gap = gpuPct - cpuPct;
  if (gap > 35)
    return { cpuPct, gpuPct, side: "cpu", text: l("Ekran kartı işlemciden çok daha güçlü. Düşük çözünürlükte ve yüksek FPS isteyen oyunlarda işlemci sınırlar; kart tam çalışamaz. 1440p veya 4K'da fark azalır.", "The card is much stronger than the CPU. At low resolution and in high-FPS games the CPU sets the limit; the card cannot work fully. At 1440p or 4K the gap matters less.") };
  if (gap < -35)
    return { cpuPct, gpuPct, side: "gpu", text: l("İşlemci ekran kartından çok daha güçlü. Oyunlarda ekran kartı sınırlar; işlemcinin bir kısmı boş kalır. Oyun için önce ekran kartını yükseltin.", "The CPU is much stronger than the card. In games the card sets the limit; part of the CPU stays idle. For games, upgrade the card first.") };
  return { cpuPct, gpuPct, side: "even", text: l("İşlemci ve ekran kartı benzer düzeyde. Oyunda hangisinin sınırladığı çözünürlüğe ve oyuna göre değişir.", "The CPU and the card are at a similar level. Which one limits a game depends on the resolution and the game.") };
}
