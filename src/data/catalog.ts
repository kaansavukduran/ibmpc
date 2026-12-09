// Parts catalog: JSON files in /data (CC BY-SA 4.0, see data/LICENSE.md), typed by schema.ts.
import amdCpu from "../../data/cpu/amd.json";
import intelCpu from "../../data/cpu/intel.json";
import type { Cpu, Part } from "./schema";

export const CPUS: Cpu[] = [...(amdCpu as Cpu[]), ...(intelCpu as Cpu[])];

export const ALL_PARTS: Part[] = [...CPUS];

export function cpusForSocket(socket: string): Cpu[] {
  return CPUS.filter((c) => c.socket === socket);
}

export function sockets(): string[] {
  return [...new Set(CPUS.map((c) => c.socket))];
}
