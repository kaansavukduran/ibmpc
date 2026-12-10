// Parts database schema. Every record carries its sources and a status label (PLAN §4.2, docs/research/data-sources.md).

export type Lang = "tr" | "en";
export type L = Record<Lang, string>;

/** SOURCED: found in a source · CROSSCHECKED: two sources agree · DISPUTED: sources differ · ASSUMED: no source yet. */
export type Status = "SOURCED" | "CROSSCHECKED" | "DISPUTED" | "ASSUMED";
export const STATUSES: readonly Status[] = ["SOURCED", "CROSSCHECKED", "DISPUTED", "ASSUMED"];

export type SourceType = "wikidata" | "wikipedia" | "manufacturer" | "standard" | "review" | "other";
export const SOURCE_TYPES: readonly SourceType[] = ["wikidata", "wikipedia", "manufacturer", "standard", "review", "other"];

export interface Source {
  title: string;
  org: string;
  year: number | null;
  url: string;
  type: SourceType;
  /** License of the copied values. Wikipedia values are CC BY-SA 4.0. */
  license?: "CC0" | "CC BY-SA 4.0" | "link-only";
  /** Wikipedia revision id: the url is a permanent link to this revision. */
  revision?: number;
}

/** Tier A: 2016–2026, full depth. Tier B: 2006–2015. */
export type Tier = "A" | "B";
export const tierOf = (year: number): Tier => (year >= 2016 ? "A" : "B");
export const FIRST_YEAR = 2006;
export const LAST_YEAR = 2026;

export type PartKind =
  | "cpu" | "gpu" | "chipset" | "motherboard" | "ram" | "storage" | "psu" | "case" | "cooler" | "fan"
  | "monitor" | "keyboard" | "mouse" | "cable" | "expansion" | "os";

export type Vendor = "Intel" | "AMD" | "NVIDIA" | "generic";
export type MemType = "DDR2" | "DDR3" | "DDR4" | "DDR5";
export type FormFactor = "E-ATX" | "ATX" | "mATX" | "ITX";
export type PcieGen = 1 | 2 | 3 | 4 | 5;

interface Base {
  id: string;
  kind: PartKind;
  name: string;
  /** Release date, YYYY-MM or YYYY. */
  released: string;
  status: Status;
  sources: Source[];
  /** Launch price in USD at the release date. Never a current price. */
  launchUsd?: number;
  /** Product family (e.g. "vermeer"). Family-level facts live in data/families/. */
  family?: string;
  /** Per-field status when a field is weaker than the record status (e.g. a date that was missing). */
  fieldStatus?: Partial<Record<string, Status>>;
}

export interface Cpu extends Base {
  kind: "cpu";
  vendor: "Intel" | "AMD";
  socket: string;
  arch: string;
  cores: number;
  threads: number;
  /** Performance + efficiency cores (hybrid designs). */
  pCores?: number;
  eCores?: number;
  baseGHz: number;
  boostGHz: number;
  l3MB: number;
  tdpW: number;
  /** Highest short-term power limit (Intel PL2 / AMD PPT). */
  maxPowerW?: number;
  igpu: string | null;
  /** iGPU figures from the source table: shaders (ALUs), AMD compute units, Intel execution units, top clock, FP32 GFLOPS as printed. */
  igpuSpec?: { shaders?: number; cu?: number; eu?: number; mhz?: number; gflops?: number };
  mem: MemType[];
  /** Highest official memory speed (over all supported types). */
  memMaxMTs: number;
  /** Official speed per memory type, for CPUs that support more than one type. */
  memMaxByType?: Partial<Record<MemType, number>>;
  pcieGen: PcieGen;
  /** CPU PCIe lanes for devices (graphics, M.2), without the chipset link. */
  pcieLanes: number;
  /** Cooler in the retail box. null = not stated in the source. */
  boxCooler: boolean | null;
}

export interface Gpu extends Base {
  kind: "gpu";
  vendor: "NVIDIA" | "AMD" | "Intel";
  chip: string;
  arch: string;
  shaders: number;
  boostMHz: number;
  vramGB: number;
  memType: string;
  busBits: number;
  memGbps: number;
  pcieGen: PcieGen;
  pcieLanes: 16 | 8 | 4;
  boardPowerW: number;
  /** Board length in mm. Not in the source tables and partner cards differ: absent = the user sets it. */
  lengthMm?: number;
  slots?: number;
  power?: ("6pin" | "8pin" | "12VHPWR" | "12V-2x6")[];
  outputs?: ("HDMI" | "DP" | "DVI" | "VGA" | "USB-C")[];
  rayTracing: boolean;
}

export interface Chipset extends Base {
  kind: "chipset";
  vendor: "Intel" | "AMD";
  sockets: string[];
  mem: MemType[];
  /** CPU multiplier overclocking: "limited" = only some CPUs or some boards (see the source note). */
  cpuOverclock: "yes" | "limited" | "no";
  /** Memory overclocking (XMP/EXPO above the official speed). Absent = not stated in the source. */
  memOverclock?: boolean;
  /** CPU generation (as the source table names it: "Zen 3", "Raptor Lake") → support on boards with this chipset. */
  cpuSupport: Record<string, Support>;
  /** Footnote text from the source table, per CPU generation. */
  supportNotes?: Record<string, string>;
  /** CPU generations that need a newer BIOS on boards with this chipset. */
  biosUpdateFor?: string[];
  /** PCIe generation of the main graphics slot (CPU lanes). */
  gpuSlotGen?: PcieGen;
  /** "optional": the board maker may wire the faster generation (here: PCIe 5.0). */
  gpuSlotGen5?: "optional";
  m2CpuGen?: PcieGen;
  m2CpuGen5?: "optional";
  /** The CPU's x16 lanes can split into 2 × x8 (two graphics slots). */
  x16Split?: boolean;
  /** PCIe lanes from the chipset itself, per generation. */
  chipsetLanes: { gen: PcieGen; lanes: number }[];
  sataMax?: number;
  dimmsMax?: number;
  /** Chipset-to-CPU link, e.g. "DMI 4.0 ×4". */
  link?: string;
}

export type Support = "yes" | "bios" | "varies" | "partial" | "no";

export type Part = Cpu | Gpu | Chipset;

// ---------------------------------------------------------------- validation

export interface Issue { id: string; field: string; msg: string }

const YEAR_RE = /^(\d{4})(-(0[1-9]|1[0-2]))?$/;
export const releaseYear = (r: string) => Number(r.slice(0, 4));

function base(p: Base, out: Issue[]) {
  const bad = (field: string, msg: string) => out.push({ id: p.id || "?", field, msg });
  if (!/^[a-z0-9][a-z0-9-]*$/.test(p.id ?? "")) bad("id", "lowercase letters, digits and '-' only");
  if (!p.name?.trim()) bad("name", "empty");
  const m = YEAR_RE.exec(p.released ?? "");
  if (!m) bad("released", "must be YYYY or YYYY-MM");
  else if (+m[1]! < FIRST_YEAR || +m[1]! > LAST_YEAR) bad("released", `outside ${FIRST_YEAR}–${LAST_YEAR}`);
  if (!STATUSES.includes(p.status)) bad("status", "unknown status");
  if (p.status !== "ASSUMED" && !(p.sources?.length > 0)) bad("sources", "a sourced record needs at least one source");
  if (p.status === "CROSSCHECKED" && new Set(p.sources.map((s) => s.url)).size < 2) bad("sources", "CROSSCHECKED needs two different sources");
  for (const s of p.sources ?? []) {
    if (!/^https:\/\//.test(s.url)) bad("sources", `url must be https: ${s.url}`);
    if (!SOURCE_TYPES.includes(s.type)) bad("sources", `unknown type ${s.type}`);
    if (s.type === "wikipedia" && s.license !== "CC BY-SA 4.0") bad("sources", "Wikipedia values are CC BY-SA 4.0: set license");
  }
  if (p.launchUsd !== undefined && !(p.launchUsd > 0)) bad("launchUsd", "must be > 0");
  for (const [f, st] of Object.entries(p.fieldStatus ?? {})) if (!STATUSES.includes(st!)) bad(`fieldStatus.${f}`, "unknown status");
}

const pos = (v: unknown) => typeof v === "number" && Number.isFinite(v) && v > 0;

export function validate(p: Part): Issue[] {
  const out: Issue[] = [];
  base(p, out);
  const bad = (field: string, msg: string) => out.push({ id: p.id || "?", field, msg });
  if (p.kind === "cpu") {
    for (const f of ["cores", "threads", "baseGHz", "boostGHz", "tdpW", "memMaxMTs", "pcieLanes"] as const) if (!pos(p[f])) bad(f, "must be > 0");
    if (p.threads < p.cores) bad("threads", "fewer threads than cores");
    if (p.boostGHz < p.baseGHz) bad("boostGHz", "below base clock");
    if ((p.pCores ?? 0) + (p.eCores ?? 0) > 0 && (p.pCores ?? 0) + (p.eCores ?? 0) !== p.cores) bad("cores", "pCores + eCores ≠ cores");
    if (!p.mem.length) bad("mem", "no memory type");
    if (!p.socket) bad("socket", "empty");
  } else if (p.kind === "gpu") {
    for (const f of ["shaders", "boostMHz", "vramGB", "busBits", "memGbps", "boardPowerW"] as const) if (!pos(p[f])) bad(f, "must be > 0");
    for (const f of ["lengthMm", "slots"] as const) if (p[f] !== undefined && !pos(p[f])) bad(f, "must be > 0");
    if (p.outputs && !p.outputs.length) bad("outputs", "no display output");
    if (![4, 8, 16].includes(p.pcieLanes)) bad("pcieLanes", "must be 4, 8 or 16");
  } else if (p.kind === "chipset") {
    if (!["yes", "limited", "no"].includes(p.cpuOverclock)) bad("cpuOverclock", "must be yes, limited or no");
    if (!Object.keys(p.cpuSupport).length) bad("cpuSupport", "no CPU generation");
    for (const [k, v] of Object.entries(p.cpuSupport)) if (!["yes", "bios", "varies", "partial", "no"].includes(v)) bad("cpuSupport", `${k}: ${v}`);
    for (const k of p.biosUpdateFor ?? []) if (p.cpuSupport[k] !== "bios") bad("biosUpdateFor", `${k} is not "bios" in cpuSupport`);
    if (!p.sockets.length) bad("sockets", "no socket");
    if (!p.mem.length) bad("mem", "no memory type");
  }
  return out;
}

/** Validate a whole catalog: per-record issues plus duplicate ids. */
export function validateAll(parts: Part[]): Issue[] {
  const out = parts.flatMap(validate);
  const seen = new Set<string>();
  for (const p of parts) {
    if (seen.has(p.id)) out.push({ id: p.id, field: "id", msg: "duplicate id" });
    seen.add(p.id);
  }
  return out;
}

/** Derived value used by the performance model: memory bandwidth in GB/s. */
/** Official memory speed of a CPU for one memory type. */
export const cpuMemMax = (c: Pick<Cpu, "memMaxMTs" | "memMaxByType">, t: MemType) => c.memMaxByType?.[t] ?? c.memMaxMTs;

export const gpuBandwidthGBs = (g: Pick<Gpu, "busBits" | "memGbps">) => (g.busBits / 8) * g.memGbps;
