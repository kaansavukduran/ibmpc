// Parts catalog: JSON files in /data (CC BY-SA 4.0, see data/LICENSE.md), typed by schema.ts.
import amdCpu from "../../data/cpu/amd.json";
import intelCpu from "../../data/cpu/intel.json";
import nvidiaGpu from "../../data/gpu/nvidia.json";
import amdGpu from "../../data/gpu/amd.json";
import intelGpu from "../../data/gpu/intel.json";
import chipsets from "../../data/chipset/chipsets.json";
import intelFam from "../../data/families/intel-cpu.json";
import type { Chipset, Cpu, Gpu, Part } from "./schema";

export const CPUS: Cpu[] = [...(amdCpu as Cpu[]), ...(intelCpu as Cpu[])];
export const GPUS: Gpu[] = [...(nvidiaGpu as Gpu[]), ...(amdGpu as Gpu[]), ...(intelGpu as Gpu[])];
export const CHIPSETS: Chipset[] = chipsets as unknown as Chipset[];

export const ALL_PARTS: Part[] = [...CPUS, ...GPUS, ...CHIPSETS];

export function cpusForSocket(socket: string): Cpu[] {
  return CPUS.filter((c) => c.socket === socket);
}

export function chipsetsForSocket(socket: string): Chipset[] {
  return CHIPSETS.filter((c) => c.sockets.includes(socket));
}

export function sockets(): string[] {
  return [...new Set(CPUS.map((c) => c.socket))];
}

export function gpuVendors(): Gpu["vendor"][] {
  return [...new Set(GPUS.map((g) => g.vendor))];
}

const INTEL_KEY: Record<string, string> = Object.fromEntries(intelFam.families.map((f) => [f.id, f.chipsetKey]));

/** The CPU generation name the chipset tables use: AMD = architecture ("Zen 3"), Intel = code name ("Raptor Lake"). */
export function cpuGen(c: Cpu): string {
  return c.vendor === "Intel" ? (INTEL_KEY[c.family ?? ""] ?? c.arch) : c.arch;
}
