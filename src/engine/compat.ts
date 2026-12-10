// Compatibility engine (PLAN §5). Each rule returns findings with a level, a bilingual reason and the parts to highlight.
import { cpuMemMax, type Chipset, type Cpu, type FormFactor, type Gpu, type L, type MemType, type PcieGen } from "../data/schema";
import { cpuGen } from "../data/catalog";
import { boardFitsCase } from "../data/formfactors";
import { COOLER_FANS, GPU_PORTS, gpuPlug, LINK_GBPS, OLD_KIT_SOCKETS, RAM_CLEARANCE_MM, WIN11, modeGbps, portOf, type Cable, type Lighting, type MonitorClass, type Os, POWER, type CoolerSpec, type PsuSpec } from "../data/classes";
import { boardClass } from "../data/boards";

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
  /** Module height in mm (heat spreader included). */
  heightMm?: number;
}

export interface CaseSpec {
  maxForm: FormFactor;
  maxGpuMm: number;
  maxCoolerMm?: number;
  radiatorsMm?: number[];
}

export interface Build {
  cpu?: Cpu;
  board?: BoardSpec;
  ram?: RamKit;
  gpu?: Gpu | null;
  /** Length of the user's card in mm (partner cards differ from the reference). Falls back to gpu.lengthMm. */
  gpuLengthMm?: number;
  case?: CaseSpec;
  psu?: PsuSpec;
  cooler?: CoolerSpec;
  /** "old": a cooler mounting kit sold before LGA1700. */
  coolerKit?: "current" | "old";
  /** Drives the user fits. */
  storage?: { m2: number; sata: number };
  /** Monitor and the cable between it and the PC. */
  display?: { monitor: MonitorClass; cable: Cable };
  os?: Os;
  /** BIOS settings the operating system rule needs. */
  firmware?: { tpm: boolean; secureBoot: boolean; csm: boolean };
  /** Case fans (the cooler's own fans are counted from its class). */
  caseFans?: number;
  /** Lighting of the case fans. */
  lighting?: Lighting;
}

/** CPU power the cooler and power supply must handle: the short-term limit when the source gives it, else TDP. */
export const cpuPowerW = (c: Cpu) => c.maxPowerW ?? c.tdpW;

/** Peak power estimate in W (model estimate): CPU limit + card board power + the rest of the system (ASSUMED). */
export function peakPowerW(b: Build): number {
  return (b.cpu ? cpuPowerW(b.cpu) : 0) + (b.gpu?.boardPowerW ?? 0) + POWER.restW.value;
}

/** Card power that must come through cables: board power minus what the slot gives. */
export const gpuCableW = (g: Gpu) => Math.max(0, g.boardPowerW - POWER.slotW.value);

type Rule = (b: Build) => Finding[];

/** Turkish decimal comma. */
const trNum = (n: number) => String(n).replace(".", ",");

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

  psuPower: (b) => {
    const { psu, cpu } = b;
    if (!psu || !cpu) return [];
    const load = peakPowerW(b);
    const want = Math.ceil((load * POWER.headroom.value) / 50) * 50;
    if (psu.watts < load)
      return [f("psuPower", "error", `Tepe yük tahmini ${load} W, güç kaynağı ${psu.watts} W. Yük altında sistem kapanır. En az ${want} W seç.`, `Peak load estimate is ${load} W; the power supply is ${psu.watts} W. Under load the system shuts down. Choose at least ${want} W.`, ["psu"])];
    if (psu.watts < load * POWER.headroom.value)
      return [f("psuPower", "warning", `Tepe yük tahmini ${load} W. ${psu.watts} W güç kaynağında %30 pay kalmıyor. ${want} W daha güvenli.`, `Peak load estimate is ${load} W. A ${psu.watts} W power supply leaves less than 30 % headroom. ${want} W is safer.`, ["psu"])];
    return [];
  },

  psuPlugs: ({ psu, cpu, gpu }) => {
    if (!psu) return [];
    const out: Finding[] = [];
    if (cpu && psu.eps < 1)
      out.push(f("psuPlugs", "error", "Güç kaynağında işlemci (EPS 8 pin) kablosu yok. Anakart işlemciye güç veremez.", "The power supply has no CPU (EPS 8-pin) cable. The board cannot power the CPU.", ["eps", "psu"]));
    if (gpu) {
      const need = gpuCableW(gpu);
      const have = psu.pcie8 * POWER.pcie8W.value + psu.h12v2x6 * POWER.h12v2x6W.value;
      const n8 = Math.ceil(need / POWER.pcie8W.value);
      if (need > 0 && have < need)
        out.push(f("psuPlugs", "error", `Kart ${gpu.boardPowerW} W çeker. Yuva ${POWER.slotW.value} W verir; kalan ${need} W kablodan gelir. Bunun için en az ${n8} × PCIe 8 pin veya 1 × 12V-2x6 gerekir.`, `The card draws ${gpu.boardPowerW} W. The slot gives ${POWER.slotW.value} W; the other ${need} W comes through cables. That needs at least ${n8} × PCIe 8-pin or 1 × 12V-2x6.`, ["pcie16-0", "psu"]));
      const plug = gpuPlug(gpu);
      if ((plug.kind === "12VHPWR" || plug.kind === "12V-2x6") && psu.h12v2x6 === 0 && have >= need)
        out.push(f("psuPlugs", "info", `Kartta 16 pinli ${plug.kind} fişi var; güç kaynağında bu kablo yok. Kartla gelen çevirici, birkaç 8 pinli kabloyu tek 16 pinli fişe bağlar. Çeviriciyi sonuna kadar itin: yarım takılan 16 pinli fiş ısınıp eriyebilir.`, `The card has a 16-pin ${plug.kind} plug; the power supply has no such cable. The adapter in the card's box joins several 8-pin cables into one 16-pin plug. Push the adapter fully in: a half-seated 16-pin plug can heat up and melt.`, ["pcie16-0", "psu"]));
    }
    return out;
  },

  coolerCapacity: ({ cooler, cpu }) => {
    if (!cooler || !cpu) return [];
    const p = cpuPowerW(cpu);
    if (cooler.kind === "stock") {
      if (cpu.boxCooler === false)
        return [f("coolerCapacity", "error", `${cpu.name} kutusunda soğutucu yok. Ayrı bir soğutucu al.`, `${cpu.name} comes without a cooler in the box. Buy a separate cooler.`, ["socket"])];
      if (cpu.boxCooler === null)
        return [f("coolerCapacity", "warning", `Kaynak, ${cpu.name} kutusunda soğutucu olup olmadığını belirtmiyor. Kutuyu veya satıcıyı kontrol et.`, `The source does not state whether ${cpu.name} has a cooler in the box. Check the box or the seller.`, ["socket"])];
      return [];
    }
    return cooler.capacityW < p
      ? [f("coolerCapacity", "warning", `İşlemci tepe gücü ${p} W, soğutucu sınıfı yaklaşık ${cooler.capacityW} W taşır. Uzun yükte işlemci saatini düşürür (thermal throttling).`, `CPU peak power is ${p} W; this cooler class moves about ${cooler.capacityW} W. Under long load the CPU lowers its clock (thermal throttling).`, ["socket"])]
      : [];
  },

  coolerHeight: ({ cooler, case: c }) =>
    cooler?.heightMm && c?.maxCoolerMm && cooler.heightMm > c.maxCoolerMm
      ? [f("coolerHeight", "error", `Soğutucu ${cooler.heightMm} mm yüksek. Kasa en çok ${c.maxCoolerMm} mm alır; yan kapak kapanmaz.`, `The cooler is ${cooler.heightMm} mm tall. The case takes at most ${c.maxCoolerMm} mm; the side panel does not close.`, ["socket"])]
      : [],

  radiator: ({ cooler, case: c }) =>
    cooler?.radiatorMm && c?.radiatorsMm && !c.radiatorsMm.includes(cooler.radiatorMm)
      ? [f("radiator", "error", `${cooler.radiatorMm} mm radyatör bu kasaya sığmaz. Kasa radyatör yerleri: ${c.radiatorsMm.join(", ")} mm.`, `A ${cooler.radiatorMm} mm radiator does not fit this case. Radiator places in the case: ${c.radiatorsMm.join(", ")} mm.`, ["socket"])]
      : [],

  pcieGen: ({ gpu, board, cpu }) => {
    if (!gpu || !board) return [];
    const link = Math.min(gpu.pcieGen, board.pcieGen, cpu?.pcieGen ?? 5);
    return link < gpu.pcieGen
      ? [f("pcieGen", "info", `Kart PCIe ${gpu.pcieGen}.0, bağlantı PCIe ${link}.0 hızında çalışır. Kart çalışır; ${gpu.pcieLanes < 16 ? "x" + gpu.pcieLanes + " kartlarda kayıp daha belirgindir." : "kayıp genelde küçüktür."}`, `The card is PCIe ${gpu.pcieGen}.0; the link runs at PCIe ${link}.0. The card works; ${gpu.pcieLanes < 16 ? "the loss is larger on x" + gpu.pcieLanes + " cards." : "the loss is usually small."}`, ["pcie16-0"])]
      : [];
  },
  // ---------------------------------------------------------------- v0.20: PLAN §5 rules 8 (memory), 14, 15, 16, 18–22
  ramHeight: ({ ram, cooler }) => {
    const room = cooler ? RAM_CLEARANCE_MM[cooler.kind] : undefined;
    return ram?.heightMm && room && ram.heightMm > room
      ? [f("ramHeight", "warning", `Bellek ${ram.heightMm} mm yüksek. Çift kuleli soğutucunun altında yaklaşık ${room} mm yer var. Ön fan yukarı kaydırılır veya alçak bellek seçilir.`, `The memory is ${ram.heightMm} mm tall. There is about ${room} mm under a dual-tower cooler. Move the front fan up, or choose low-profile memory.`, ["dimm0", "dimm1", "socket"])]
      : [];
  },

  coolerMount: ({ cpu, cooler, coolerKit }) =>
    cpu && cooler && cooler.kind !== "stock" && coolerKit === "old" && !OLD_KIT_SOCKETS.includes(cpu.socket)
      ? [f("coolerMount", "warning", `Eski montaj kiti ${cpu.socket} soketine uymaz: delik aralığı farklı. Üreticiden ${cpu.socket} kitini isteyin; çoğu üretici bu kiti ayrıca verir.`, `The older mounting kit does not fit ${cpu.socket}: the hole spacing is different. Ask the maker for the ${cpu.socket} kit; most makers supply it separately.`, ["socket"])]
      : [],

  m2Sata: ({ board, storage }) => {
    if (!board || !storage) return [];
    const bc = boardClass(board.chipset, board.form);
    const out: Finding[] = [];
    if (storage.m2 > 0 && bc.m2 === 0)
      out.push(f("m2Sata", "warning", `${board.chipset?.name ?? "Bu"} yonga setinde M.2 için PCIe 3.0 veya daha yeni hat yok; bu sınıftaki kartların çoğunda M.2 yuvası yoktur. Disk için SATA SSD kullanın.`, `The ${board.chipset?.name ?? "this"} chipset has no PCIe 3.0 or newer lane for M.2; most boards of this class have no M.2 slot. Use a SATA SSD for the drive.`, ["m2", "sata"]));
    else if (storage.m2 > bc.m2)
      out.push(f("m2Sata", "error", `Bu sınıftaki kartta ${bc.m2} M.2 yuvası var; ${storage.m2} M.2 SSD sığmaz.`, `A board of this class has ${bc.m2} M.2 slot(s); ${storage.m2} M.2 SSDs do not fit.`, ["m2"]));
    const lost = bc.m2SharesSata && storage.m2 >= bc.m2SharesSata.m2 ? bc.m2SharesSata.sata.length : 0;
    if (storage.sata > bc.sata - lost)
      out.push(f("m2Sata", lost ? "warning" : "error", lost
        ? `Birçok kartta M2_${bc.m2SharesSata!.m2} yuvası SATA ${bc.m2SharesSata!.sata.join(" ve ")} ile hat paylaşır. Bu yuva kullanılınca o girişler kapanır: ${storage.sata} SATA disk için ${bc.sata - lost} giriş kalır. Kılavuzdaki tabloya bakın.`
        : `Bu sınıftaki kartta ${bc.sata} SATA girişi var; ${storage.sata} disk takılamaz.`, lost
        ? `On many boards slot M2_${bc.m2SharesSata!.m2} shares lanes with SATA ${bc.m2SharesSata!.sata.join(" and ")}. Using that slot turns those ports off: ${bc.sata - lost} ports remain for ${storage.sata} SATA drives. See the table in the manual.`
        : `A board of this class has ${bc.sata} SATA ports; ${storage.sata} drives cannot be connected.`, ["sata", "m2"]));
    return out;
  },

  pcieShare: ({ board, storage, gpu }) => {
    if (!board || !storage || !gpu) return [];
    const at = boardClass(board.chipset, board.form).m2SharesX16;
    return at && storage.m2 >= at
      ? [f("pcieShare", "info", `Bazı üst sınıf kartlarda M2_${at} yuvası hatlarını üst x16 yuvasından alır. Bu yuva kullanılınca ekran kartı x8 çalışır. Kayıp genelde küçüktür; kılavuza bakın.`, `On some high-end boards slot M2_${at} takes its lanes from the top x16 slot. With that slot in use, the graphics card runs at x8. The loss is usually small; see the manual.`, ["pcie16-0", "m2"])]
      : [];
  },

  displayLink: ({ cpu, gpu, board, display }) => {
    if (!display || !cpu) return [];
    const port = portOf(display.cable);
    const out: Finding[] = [];
    const ports = gpu ? ((gpu.outputs?.filter((x) => x === "HDMI" || x === "DP" || x === "VGA") as ("HDMI" | "DP" | "VGA")[] | undefined) ?? GPU_PORTS) : board ? boardClass(board.chipset, board.form).video : [];
    const where = gpu ? { tr: "Ekran kartında", en: "The graphics card has" } : { tr: "Anakartta", en: "The board has" };
    if (!gpu && cpu.igpu === null) return []; // rule "display" already says there is no picture
    if (!ports.includes(port))
      out.push(f("displayLink", "error", `${where.tr} ${port} çıkışı yok. ${port === "VGA" ? "VGA monitör için etkin (aktif) HDMI/DP → VGA dönüştürücü gerekir." : "Başka bir kablo veya dönüştürücü gerekir."}`, `${where.en} no ${port} output. ${port === "VGA" ? "A VGA monitor needs an active HDMI/DP to VGA converter." : "Use another cable or a converter."}`, [gpu ? "pcie16-0" : "io", "monitor"]));
    if (!display.monitor.inputs.some((c) => portOf(c) === port))
      out.push(f("displayLink", "error", `Monitörde ${port} girişi yok. Girişleri: ${display.monitor.inputs.map(portOf).join(", ")}.`, `The monitor has no ${port} input. Its inputs: ${display.monitor.inputs.map(portOf).join(", ")}.`, ["monitor"]));
    return out;
  },

  displayRate: ({ display }) => {
    if (!display || display.cable === "VGA") return [];
    const m = display.monitor;
    const input = m.inputs.find((c) => portOf(c) === portOf(display.cable));
    if (!input || input === "VGA") return [];
    // The link runs at the older of the cable and the monitor input.
    const link = (LINK_GBPS[input].value < LINK_GBPS[display.cable].value ? input : display.cable) as Exclude<Cable, "VGA">;
    const need = modeGbps(m.w, m.h, m.hz);
    const have = LINK_GBPS[link].value;
    if (need <= have) return [];
    const hzMax = Math.floor((have * 1e9) / (m.w * m.h * 24 * 1.08));
    return [f("displayRate", "warning", `${m.w}×${m.h} ${m.hz} Hz yaklaşık ${trNum(need)} Gbit/s ister; ${link} bağlantısı ${trNum(have)} Gbit/s taşır. Görüntü gelir ama en çok yaklaşık ${hzMax} Hz olur. ${link.startsWith("DP 1.4") ? "Monitör ve kart DSC sıkıştırmasını destekliyorsa tam hız mümkündür." : "Daha yeni bir kablo veya DisplayPort kullanın."}`, `${m.w}×${m.h} at ${m.hz} Hz needs about ${need} Gbit/s; a ${link} link carries ${have} Gbit/s. You get a picture, but at most about ${hzMax} Hz. ${link.startsWith("DP 1.4") ? "If the monitor and card support DSC compression, full speed is possible." : "Use a newer cable or DisplayPort."}`, ["monitor"])];
  },

  os: ({ os, cpu, firmware }) => {
    if (os !== "win11") return [];
    const out: Finding[] = [];
    if (cpu && (WIN11.unsupportedArch.includes(cpu.arch) || WIN11.unsupportedFamily.includes(cpu.family ?? "")))
      out.push(f("os", "warning", `${cpu.name} Windows 11'in resmî işlemci listesinde değil. Liste AMD'de ikinci nesil Ryzen'den (Zen+), Intel'de 8. nesil Core'dan başlar.`, `${cpu.name} is not on Windows 11's official CPU list. The list starts at second-generation Ryzen (Zen+) for AMD and 8th-generation Core for Intel.`, ["socket"]));
    if (firmware && !firmware.tpm)
      out.push(f("os", "warning", "Windows 11 TPM 2.0 ister. BIOS'ta TPM'i açın (AMD'de fTPM, Intel'de PTT).", "Windows 11 needs TPM 2.0. Turn TPM on in the BIOS (fTPM on AMD, PTT on Intel).", ["cmos"]));
    if (firmware && (!firmware.secureBoot || firmware.csm))
      out.push(f("os", "info", "Windows 11 UEFI ve Secure Boot desteği ister; Secure Boot'un açık olması önerilir. Secure Boot yalnız CSM kapalıyken açılır.", "Windows 11 needs UEFI and Secure Boot support; Secure Boot on is recommended. Secure Boot turns on only with CSM off.", ["cmos"]));
    return out;
  },

  fanHeaders: ({ board, cooler, caseFans }) => {
    if (!board || caseFans === undefined) return [];
    const need = caseFans + (cooler ? COOLER_FANS[cooler.kind] : 0);
    const have = boardClass(board.chipset, board.form).fanHeaders;
    return need > have
      ? [f("fanHeaders", "info", `${need} fan ve pompa bağlantısı gerekiyor; bu sınıftaki kartta yaklaşık ${have} fan başlığı var. Bir fan çoklayıcısı (hub) veya Y kablo kullanın; başlığın akım sınırına dikkat edin.`, `${need} fan and pump connections are needed; a board of this class has about ${have} fan headers. Use a fan hub or a Y cable; mind the header's current limit.`, ["fpanel"])]
      : [];
  },

  lighting: ({ board, lighting }) => {
    if (!board || !lighting || lighting === "none") return [];
    const bc = boardClass(board.chipset, board.form);
    if (lighting === "argb" && bc.argb === 0)
      return [f("lighting", "warning", "Bu sınıftaki kartta 5 V ARGB başlığı yok; yalnız 12 V RGB başlığı var. 3 pin 5 V ARGB fişini 4 pin 12 V başlığa takmak LED'leri yakar. Bir ARGB denetleyicisi kullanın.", "A board of this class has no 5 V ARGB header, only a 12 V RGB header. Plugging a 3-pin 5 V ARGB lead into a 4-pin 12 V header burns the LEDs. Use an ARGB controller.", ["fpanel"])];
    if (lighting === "rgb12" && bc.rgb12 === 0)
      return [f("lighting", "info", "Bu sınıftaki kartta 12 V RGB başlığı yok. Fanların kendi denetleyicisini kullanın.", "A board of this class has no 12 V RGB header. Use the fans' own controller.", ["fpanel"])];
    return [];
  },
};

const ORDER: Level[] = ["error", "warning", "info"];

export function check(b: Build): Finding[] {
  return Object.values(RULES)
    .flatMap((r) => r(b))
    .sort((a, z) => ORDER.indexOf(a.level) - ORDER.indexOf(z.level));
}

export const canBoot = (b: Build) => !check(b).some((x) => x.level === "error");
