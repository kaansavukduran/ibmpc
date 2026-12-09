// Parts catalog: JSON files in /data (CC BY-SA 4.0, see data/LICENSE.md), typed by schema.ts.
import amdCpu from "../../data/cpu/amd.json";
import intelCpu from "../../data/cpu/intel.json";
import nvidiaGpu from "../../data/gpu/nvidia.json";
import amdGpu from "../../data/gpu/amd.json";
import intelGpu from "../../data/gpu/intel.json";
import type { Cpu, Gpu, Part } from "./schema";

export const CPUS: Cpu[] = [...(amdCpu as Cpu[]), ...(intelCpu as Cpu[])];
export const GPUS: Gpu[] = [...(nvidiaGpu as Gpu[]), ...(amdGpu as Gpu[]), ...(intelGpu as Gpu[])];

export const ALL_PARTS: Part[] = [...CPUS, ...GPUS];

export function cpusForSocket(socket: string): Cpu[] {
  return CPUS.filter((c) => c.socket === socket);
}

export function sockets(): string[] {
  return [...new Set(CPUS.map((c) => c.socket))];
}

export function gpuVendors(): Gpu["vendor"][] {
  return [...new Set(GPUS.map((g) => g.vendor))];
}
