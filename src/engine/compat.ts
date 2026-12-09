// Compatibility engine (PLAN §5). Each rule returns findings with a level, a bilingual reason and the parts to highlight.
import { cpuMemMax, type Chipset, type Cpu, type FormFactor, type Gpu, type L, type MemType, type PcieGen } from "../data/schema";
import { cpuGen } from "../data/catalog";
import { boardFitsCase } from "../data/formfactors";

export type Level = "error" | "warning" | "info";

export interface Finding {
  rule: string;
  level: Level;
  msg: L;
  /** Scene part names to highlight (see scene/kit.ts tag()). */
  parts: string[];
}

/** Board facts the rules need. Full motherboard records come later (PLAN §4.2). */
export interface BoardSpec {
  socket: string;
  mem: MemType;
  form: FormFactor;
  dimmSlots: 2 | 4;
  pcieGen: PcieGen;
  chipset?: Chipset;
}

export interface RamKit {
  type: MemType;
  modules: number;
  mts: number;
  /** Slot indices used, 0-based in board order (A1, A2, B1, B2 on a 4-slot board). */
  slots: number[];
}

export interface CaseSpec {
  maxForm: FormFactor;
  maxGpuMm: number;
}

export interface Build {
  cpu?: Cpu;
  board?: BoardSpec;
  ram?: RamKit;
  gpu?: Gpu | null;
  /** Length of the user's card in mm (partner cards differ from the reference). Falls back to gpu.lengthMm. */
  gpuLengthMm?: number;
  case?: CaseSpec;
}

type Rule = (b: Build) => Finding[];

const f = (rule: string, level: Level, tr: string, en: string, parts: string[]): Finding => ({ rule, level, msg: { tr, en }, parts });

/** Recommended dual-channel slots: A2 + B2 on 4-slot boards (indices 1 and 3), both slots on 2-slot boards. */
export const dualChannelSlots = (dimmSlots: 2 | 4): number[] => (dimmSlots === 4 ? [1, 3] : [0, 1]);

export const RULES: Record<string, Rule> = {
  socket: ({ cpu, board }) =>
    cpu && board && cpu.socket !== board.socket
      ? [f("socket", "error", `${cpu.name} ${cpu.socket} soketi ister. Bu anakart ${board.socket}.`, `${cpu.name} needs socket ${cpu.socket}. This board is ${board.socket}.`, ["socket"])]
      : [],

  ramType: ({ ram, board }) =>
    ram && board && ram.type !== board.mem
      ? [f("ramType", "error", `${ram.type} modülün çentiği ${board.mem} yuvasının çıkıntısına denk gelmez. Modül yuvaya girmez.`, `A ${ram.type} module's notch does not match the key of a ${board.mem} slot. The module does not go in.`, ["dimm0", "dimm1", "dimm2", "dimm3"])]
      : [],

  cpuMem: ({ cpu, board }) =>
    cpu && board && cpu.socket === board.socket && !cpu.mem.includes(board.mem)
      ? [f("cpuMem", "error", `${cpu.name} yalnız ${cpu.mem.join("/")} destekler. Anakart ${board.mem} kullanıyor.`, `${cpu.name} supports only ${cpu.mem.join("/")}. The board uses ${board.mem}.`, ["socket", "dimm0"])]
      : [],

  ramSpeed: ({ cpu, ram, board }) =>
    cpu && ram && cpu.mem.includes(ram.type) && ram.mts > cpuMemMax(cpu, ram.type) && board?.chipset?.memOverclock === false
      ? [f("ramSpeed", "warning", `${board.chipset.name} yonga seti bellek hız aşırtmasına izin vermez. ${ram.type}-${ram.mts} modül ${cpuMemMax(cpu, ram.type)} MT/s hızda çalışır.`, `The ${board.chipset.name} chipset does not allow memory overclocking. The ${ram.type}-${ram.mts} module runs at ${cpuMemMax(cpu, ram.type)} MT/s.`, ["dimm0", "chipset"])]
      : cpu && ram && cpu.mem.includes(ram.type) && ram.mts > cpuMemMax(cpu, ram.type)
      ? [f("ramSpeed", "info", `Bellek ${ram.type}-${ram.mts}, işlemcinin resmî ${ram.type} desteği ${cpuMemMax(cpu, ram.type)} MT/s. Bu hıza BIOS'ta XMP/EXPO açınca çıkar; kararlılık garanti değildir.`, `The memory is ${ram.type}-${ram.mts}; the CPU's official ${ram.type} support is ${cpuMemMax(cpu, ram.type)} MT/s. It reaches that speed only with XMP/EXPO in the BIOS, and stability is not guaranteed.`, ["dimm0"])]
      : [],

  chipsetSocket: ({ board }) =>
    board?.chipset && !board.chipset.sockets.includes(board.socket)
      ? [f("chipsetSocket", "error", `${board.chipset.name} yonga seti ${board.socket} soketli anakartta yok.`, `The ${board.chipset.name} chipset is not used on ${board.socket} boards.`, ["chipset"])]
      : [],

  cpuSupport: ({ cpu, board }) => {
    const cs = board?.chipset;
    if (!cpu || !cs || !cs.sockets.includes(cpu.socket)) return [];
    const gen = cpuGen(cpu);
    const s = cs.cpuSupport[gen];
    if (s === "no")
      return [f("cpuSupport", "error", `${cs.name} yonga seti ${gen} işlemcileri desteklemez. İşlemci sokete girer ama sistem açılmaz.`, `The ${cs.name} chipset does not support ${gen} CPUs. The CPU fits the socket, but the system does not start.`, ["socket", "chipset"])];
    if (s === "bios")
      return [f("cpuSupport", "warning", `${cs.name} anakart ${gen} işlemciyi ancak BIOS güncellemesinden sonra tanır. Kutudan çıkan BIOS eskiyse ekran gelmez. Çözüm: BIOS Flashback düğmesi veya eski bir işlemciyle güncelleme.`, `A board with the ${cs.name} chipset recognises a ${gen} CPU only after a BIOS update. With an old BIOS from the box there is no picture. Fix: the BIOS Flashback button, or update with an older CPU.`, ["socket", "cmos"])];
    if (s === "varies" || s === "partial")
      return [f("cpuSupport", "warning", `${cs.name} anakartlarda ${gen} desteği modele göre değişir. Anakartın işlemci destek listesine bak.`, `${gen} support on ${cs.name} boards depends on the model. Check the board's CPU support list.`, ["socket"])];
    if (s === undefined)
      return [f("cpuSupport", "info", `Kaynak tablo ${cs.name} için ${gen} desteğini belirtmiyor.`, `The source table does not state ${gen} support for ${cs.name}.`, ["socket"])];
    return [];
  },

  cpuOverclock: ({ cpu, board }) => {
    const cs = board?.chipset;
    // Intel names unlocked CPUs with a K suffix (K, KF, KS).
    if (!cpu || !cs || cpu.vendor !== "Intel" || !/\d+K[FS]?\b/.test(cpu.name) || cs.cpuOverclock === "yes") return [];
    return [f("cpuOverclock", "info", `${cpu.name} çarpanı açık bir işlemcidir, ama ${cs.name} yonga seti işlemci hız aşırtmasına izin vermez.`, `${cpu.name} is an unlocked CPU, but the ${cs.name} chipset does not allow CPU overclocking.`, ["chipset"])];
  },

  dualChannel: ({ ram, board }) => {
    if (!ram || !board) return [];
    if (ram.modules === 1)
      return [f("dualChannel", "warning", "Tek modül tek kanal çalışır. Bellek bant genişliği yarıya düşer.", "One module runs in single channel. Memory bandwidth is halved.", ["dimm0"])];
    const want = dualChannelSlots(board.dimmSlots);
    if (ram.modules === 2 && [...ram.slots].sort().join() !== want.join())
      return [f("dualChannel", "warning", `İki modül için doğru yuvalar: ${board.dimmSlots === 4 ? "A2 ve B2 (işlemciden 2. ve 4.)" : "iki yuva"}. Yanlış yuvada tek kanal çalışabilir.`, `For two modules use ${board.dimmSlots === 4 ? "A2 and B2 (2nd and 4th from the CPU)" : "both slots"}. In the wrong slots they may run in single channel.`, want.map((i) => `dimm${i}`))];
    return [];
  },

  formFactor: ({ board, case: c }) =>
    board && c && !boardFitsCase(board.form, c.maxForm)
      ? [f("formFactor", "error", `${board.form} anakart en çok ${c.maxForm} alan kasaya sığmaz.`, `An ${board.form} board does not fit a case that takes at most ${c.maxForm}.`, ["pcb"])]
      : [],

  display: ({ cpu, gpu }) =>
    cpu && !gpu && cpu.igpu === null
      ? [f("display", "error", `${cpu.name} işlemcide grafik birimi yok. Ekran kartı olmadan görüntü çıkmaz.`, `${cpu.name} has no integrated graphics. Without a graphics card there is no picture.`, ["pcie16-0"])]
      : [],

  gpuLength: ({ gpu, gpuLengthMm, case: c }) => {
    if (!gpu || !c) return [];
    const len = gpuLengthMm ?? gpu.lengthMm;
    if (len === undefined)
      return [f("gpuLength", "info", "Kart uzunluğu bilinmiyor. Kartının uzunluğunu üreticinin sayfasından oku ve gir.", "The card length is unknown. Read your card's length on the maker's page and enter it.", ["pcie16-0"])];
    if (len > c.maxGpuMm)
      return [f("gpuLength", "error", `Kart ${len} mm. Kasa en çok ${c.maxGpuMm} mm kart alır.`, `The card is ${len} mm. The case takes cards up to ${c.maxGpuMm} mm.`, ["pcie16-0"])];
    if (len > c.maxGpuMm - 10)
      return [f("gpuLength", "warning", `Kart ${len} mm, kasa sınırı ${c.maxGpuMm} mm. Ön fanlar veya radyatör bu boşluğu azaltır.`, `The card is ${len} mm; the case limit is ${c.maxGpuMm} mm. Front fans or a radiator reduce this space.`, ["pcie16-0"])];
    return [];
  },

  pcieGen: ({ gpu, board, cpu }) => {
    if (!gpu || !board) return [];
    const link = Math.min(gpu.pcieGen, board.pcieGen, cpu?.pcieGen ?? 5);
    return link < gpu.pcieGen
      ? [f("pcieGen", "info", `Kart PCIe ${gpu.pcieGen}.0, bağlantı PCIe ${link}.0 hızında çalışır. Kart çalışır; ${gpu.pcieLanes < 16 ? "x" + gpu.pcieLanes + " kartlarda kayıp daha belirgindir." : "kayıp genelde küçüktür."}`, `The card is PCIe ${gpu.pcieGen}.0; the link runs at PCIe ${link}.0. The card works; ${gpu.pcieLanes < 16 ? "the loss is larger on x" + gpu.pcieLanes + " cards." : "the loss is usually small."}`, ["pcie16-0"])]
      : [];
  },
};

const ORDER: Level[] = ["error", "warning", "info"];

export function check(b: Build): Finding[] {
  return Object.values(RULES)
    .flatMap((r) => r(b))
    .sort((a, z) => ORDER.indexOf(a.level) - ORDER.indexOf(z.level));
}

export const canBoot = (b: Build) => !check(b).some((x) => x.level === "error");
