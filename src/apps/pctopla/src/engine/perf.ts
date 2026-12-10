// Performance model (PLAN §8). The virtual PC does not run: every number here is a MODEL ESTIMATE.
// Not calibrated against measured results yet: the error is unknown, and the screen says so.
// Scores use the app's own scale ("PCT points"), never a commercial benchmark name (PLAN §8.1 rule 3).
import type { Cpu, Gpu, L, Status } from "../data/schema";
import { gpuBandwidthGBs } from "../data/schema";
import type { Build } from "./compat";

const wp = (title: string, rev: number) => `https://en.wikipedia.org/w/index.php?title=${encodeURIComponent(title)}&oldid=${rev}`;

export interface Coef {
  /** Factor over the previous core in its chain (`over`), or the absolute value for a chain start. */
  step: number;
  over?: string;
  status: Status;
  basis: L;
  url?: string;
}

/**
 * Instructions per clock (IPC) of each core design, as a chain of vendor claims quoted by Wikipedia.
 * Zen (2017) = 1.00 is the base of the scale. The AMD and Intel chains meet only through ASSUMED links:
 * no read source compares the two vendors' cores directly.
 */
export const IPC: Record<string, Coef> = {
  Zen: { step: 1, status: "SOURCED", basis: { tr: "Ölçeğin tabanı (tanım).", en: "Base of the scale (definition)." } },
  "Zen+": { step: 1.03, over: "Zen", status: "SOURCED", url: wp("Zen+", 1359541579), basis: { tr: "Wikipedia \"Zen+\": Zen'e göre IPC'de %3 iyileşme.", en: "Wikipedia \"Zen+\": 3% IPC improvement over Zen." } },
  "Zen 2": { step: 1.15, over: "Zen+", status: "SOURCED", url: wp("Zen 2", 1373859411), basis: { tr: "Wikipedia \"Zen 2\": Zen ve Zen+'ya göre yaklaşık %15 daha çok komut/saat (AMD açıklaması). Taban Zen+ alındı.", en: "Wikipedia \"Zen 2\": about 15% more instructions per clock than Zen and Zen+ (AMD claim). Zen+ is taken as the base." } },
  "Zen 3": { step: 1.19, over: "Zen 2", status: "SOURCED", url: wp("Zen 3", 1389944301), basis: { tr: "Wikipedia \"Zen 3\": AMD'ye göre Zen 2'den ortalama %19 yüksek IPC.", en: "Wikipedia \"Zen 3\": according to AMD, 19% higher IPC on average than Zen 2." } },
  "Zen 4": { step: 1.13, over: "Zen 3", status: "SOURCED", url: wp("Zen 4", 1387717058), basis: { tr: "Wikipedia \"Zen 4\": ortalama yaklaşık %13 IPC artışı.", en: "Wikipedia \"Zen 4\": about 13% IPC increase on average." } },
  "Zen 5": { step: 1, over: "Zen 4", status: "ASSUMED", url: wp("Zen 5", 1388877841), basis: { tr: "Okunan sayfalarda (\"Zen 5\", \"Ryzen\") IPC oranı yok. Zen 4 ile aynı varsayıldı; gerçek artış büyük olasılıkla daha yüksek.", en: "The pages read (\"Zen 5\", \"Ryzen\") give no IPC figure. Assumed equal to Zen 4; the real gain is likely higher." } },
  Skylake: { step: 1, over: "Zen", status: "ASSUMED", basis: { tr: "İki üreticinin zincirini bağlar: Skylake = Zen varsayıldı. Okunan bir kaynak bu iki çekirdeği doğrudan karşılaştırmıyor.", en: "Links the two vendor chains: Skylake = Zen is assumed. No source read compares these two cores directly." } },
  "Cypress Cove": { step: 1.19, over: "Skylake", status: "SOURCED", url: wp("Rocket Lake", 1359904771), basis: { tr: "Wikipedia \"Rocket Lake\": Cypress Cove için önceki nesle (Skylake tabanlı çekirdek) göre IPC'de \"%19'a kadar\" artış iddiası. \"Kadar\" üst sınırdır; ortalama daha düşük olabilir.", en: "Wikipedia \"Rocket Lake\": a claimed IPC increase of \"up to 19%\" for Cypress Cove over the previous (Skylake-based) core. \"Up to\" is a ceiling; the average may be lower." } },
  "Golden Cove": { step: 1.19, over: "Cypress Cove", status: "SOURCED", url: wp("Golden Cove", 1388196460), basis: { tr: "Wikipedia \"Golden Cove\": Intel, Cypress Cove'a göre %19 IPC artışı açıkladı.", en: "Wikipedia \"Golden Cove\": Intel claimed a 19% IPC increase over Cypress Cove." } },
  "Raptor Cove": { step: 1, over: "Golden Cove", status: "ASSUMED", basis: { tr: "Okunan sayfada IPC oranı yok. Golden Cove ile aynı varsayıldı (fark daha çok saat hızı ve önbellek).", en: "No IPC figure on the page read. Assumed equal to Golden Cove (the change is mainly clock and cache)." } },
  "Lion Cove": { step: 1.09, over: "Raptor Cove", status: "SOURCED", url: wp("Arrow Lake (microprocessor)", 1388009853), basis: { tr: "Wikipedia \"Arrow Lake\": Intel, Lion Cove çekirdekleri için %9 IPC iyileşmesi açıkladı.", en: "Wikipedia \"Arrow Lake\": Intel claims a 9% IPC improvement for the Lion Cove cores." } },
  Gracemont: { step: 1, over: "Skylake", status: "SOURCED", url: wp("Alder Lake", 1384313871), basis: { tr: "Wikipedia \"Alder Lake\": Gracemont verimlilik çekirdeği \"Skylake benzeri IPC\".", en: "Wikipedia \"Alder Lake\": Gracemont efficiency cores have \"Skylake-like IPC\"." } },
  Skymont: { step: 1.32, over: "Gracemont", status: "SOURCED", url: wp("Arrow Lake (microprocessor)", 1388009853), basis: { tr: "Wikipedia \"Arrow Lake\": Intel, çok iş parçacıklı tamsayı işlerde Gracemont'a göre %32 artış açıkladı.", en: "Wikipedia \"Arrow Lake\": Intel claims 32% higher multi-threaded integer IPC than Gracemont." } },
};

export function ipc(core: string): number {
  const c = IPC[core];
  if (!c) throw new Error(`no IPC coefficient for ${core}`);
  return c.step * (c.over ? ipc(c.over) : 1);
}

/** Every coefficient a score depends on is ASSUMED unless the whole chain is SOURCED. */
export function ipcStatus(core: string): Status {
  const c = IPC[core]!;
  if (c.status === "ASSUMED") return "ASSUMED";
  return c.over ? ipcStatus(c.over) : c.status;
}

export const MODEL: Record<"smt" | "allCore" | "eClock" | "eco" | "max", { value: number; status: Status; basis: L }> = {
  smt: { value: 1.25, status: "ASSUMED", basis: { tr: "İkinci iş parçacığı (SMT/HT) bir çekirdeğe yaklaşık %25 iş ekler.", en: "A second thread (SMT/HT) adds about 25% to a core." } },
  allCore: { value: 0.9, status: "ASSUMED", basis: { tr: "Tüm çekirdekler yükteyken saat, en yüksek tek çekirdek saatinin %90'ı.", en: "With all cores loaded the clock is 90% of the top single-core clock." } },
  eClock: { value: 0.8, status: "ASSUMED", basis: { tr: "Verimlilik çekirdeğinin saati, performans çekirdeğinin %80'i (veride ayrı E saati yok).", en: "An efficiency core clocks at 80% of a performance core (the data has no separate E-core clock)." } },
  eco: { value: 0.85, status: "ASSUMED", basis: { tr: "BIOS'ta tasarruf modu çok çekirdek işini %15 düşürür.", en: "Eco mode in the BIOS lowers multi-core work by 15%." } },
  max: { value: 1.05, status: "ASSUMED", basis: { tr: "BIOS'ta güç limiti kaldırılınca çok çekirdek işi %5 artar; güç ve ısı da artar.", en: "With the power limit lifted in the BIOS, multi-core work rises 5%; power and heat rise too." } },
};

/** PCIe throughput per lane in GB/s, from Wikipedia "PCI Express" (rev 1390177536), throughput table. */
export const PCIE_LANE_GBS: Record<number, number> = { 1: 0.25, 2: 0.5, 3: 0.985, 4: 1.969, 5: 3.938 };

/** "Zen 4" → ["Zen 4"]; "Raptor Cove + Gracemont" → ["Raptor Cove", "Gracemont"]. */
export const coreTypes = (c: Cpu) => c.arch.split(" + ").map((s) => s.trim());

export interface CpuScore {
  single: number;
  multi: number;
  status: Status;
}

export function cpuScore(c: Cpu, power: "default" | "eco" | "max" = "default"): CpuScore {
  const [p, e] = coreTypes(c);
  const eCores = c.eCores ?? 0;
  const pCores = c.pCores ?? c.cores - eCores;
  // Intel E-cores are a second design with one thread each. AMD compact cores (Zen 4c) are the same design
  // with identical IPC (Wikipedia "Zen 4") and keep two threads, but clock lower.
  const eType = e ?? p!;
  const eThreads = e ? 1 : 2;
  const pThreads = c.threads - eCores * eThreads;
  const smt = pThreads > pCores ? MODEL.smt.value : 1;
  const single = ipc(p!) * c.boostGHz * 100;
  let multi = pCores * ipc(p!) * c.boostGHz * MODEL.allCore.value * smt * 100;
  if (eCores) multi += eCores * ipc(eType) * c.boostGHz * MODEL.eClock.value * MODEL.allCore.value * (eThreads > 1 ? MODEL.smt.value : 1) * 100;
  if (power !== "default") multi *= MODEL[power].value;
  const status: Status = [p!, eType].some((x) => ipcStatus(x) === "ASSUMED") || smt > 1 || eCores > 0 ? "ASSUMED" : "SOURCED";
  return { single: Math.round(single), multi: Math.round(multi), status };
}

export interface GpuScore {
  /** Theoretical FP32 throughput in TFLOPS: shaders × 2 operations (fused multiply-add) × boost clock. */
  tflops: number;
  bandwidthGBs: number;
  vramGB: number;
  /** PCIe link bandwidth in GB/s: card lanes at the lower generation of card and slot. */
  linkGBs: number;
  linkGen: number;
}

export function gpuScore(g: Gpu, slotGen: number): GpuScore {
  const gen = Math.min(g.pcieGen, slotGen);
  return {
    tflops: Math.round(((g.shaders * 2 * g.boostMHz) / 1e6) * 10) / 10,
    bandwidthGBs: Math.round(gpuBandwidthGBs(g)),
    vramGB: g.vramGB,
    linkGBs: Math.round((PCIE_LANE_GBS[gen] ?? 0) * g.pcieLanes * 10) / 10,
    linkGen: gen,
  };
}

export interface IgpuScore {
  name: string;
  tflops: number;
  /** SOURCED when the table gives shaders or GFLOPS; ASSUMED when shaders come from compute units × 64. */
  status: Status;
}

/** The CPU's own graphics unit: FP32 = shaders × 2 × clock (or the table's GFLOPS). It shares system memory. */
export function igpuScore(c: Cpu): IgpuScore | undefined {
  const s = c.igpuSpec;
  if (!c.igpu || !s) return undefined;
  const shaders = s.shaders ?? (s.cu ? s.cu * 64 : undefined);
  const gflops = s.gflops ?? (shaders && s.mhz ? (shaders * 2 * s.mhz) / 1000 : undefined);
  if (!gflops) return undefined;
  return { name: c.igpu, tflops: gflops < 1000 ? Math.round(gflops / 10) / 100 : Math.round(gflops / 100) / 10, status: s.shaders || s.gflops ? "SOURCED" : "ASSUMED" };
}

/** Theoretical memory bandwidth in GB/s: transfers/s × 8 bytes (one 64-bit channel per module position) × channels. */
export const memBandwidthGBs = (mts: number, channels: number) => Math.round((mts * 8 * channels) / 100) / 10;

export interface Bench {
  cpu?: CpuScore;
  gpu?: GpuScore;
  /** Only when there is no graphics card: the picture comes from the CPU. */
  igpu?: IgpuScore;
  memMts: number;
  channels: number;
  memGBs: number;
  memSingleGBs: number;
}

/** One benchmark run of the build with its BIOS state (memory speed after XMP/EXPO, power mode). */
export function bench(b: Build, memMts: number, power: "default" | "eco" | "max" = "default"): Bench {
  const channels = b.ram && b.ram.modules >= 2 ? 2 : 1;
  return {
    cpu: b.cpu ? cpuScore(b.cpu, power) : undefined,
    gpu: b.gpu ? gpuScore(b.gpu, b.board?.pcieGen ?? b.gpu.pcieGen) : undefined,
    igpu: !b.gpu && b.cpu ? igpuScore(b.cpu) : undefined,
    memMts,
    channels,
    memGBs: memBandwidthGBs(memMts, channels),
    memSingleGBs: memBandwidthGBs(memMts, 1),
  };
}

/**
 * Game profiles (PLAN §8.2): real game names only with sourced measurement points.
 * Empty on purpose: no measurement source with a usable licence has been read yet, so no game is listed.
 */
export interface GameProfile {
  name: string;
  points: { cpu: string; gpu: string; res: string; preset: string; fps: number; source: string }[];
}
export const GAMES: GameProfile[] = [];
