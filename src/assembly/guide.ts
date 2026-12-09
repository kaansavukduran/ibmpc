// Guided assembly (PLAN §6.3), board-on-the-mat part: steps 1 and 3–7, 11, 12 and 15.
// Pure logic, no Three.js: the scene sends the part the user clicked, the guide answers and says what to install.
import type { L } from "../data/schema";
import type { CoolerKind } from "../data/classes";

export interface GuideCtx {
  dimmSlots: 2 | 4;
  cooler: CoolerKind;
  hasGpu: boolean;
}

/** A 3D part the scene must add after a correct click. */
export interface Install {
  part: "cpu" | "ram" | "ssd" | "paste" | "cooler" | "fanplug" | "gpu" | "epsplug" | "atxplug" | "fpplug";
  /** Board feature the part goes on (layout rect id). */
  at: string;
}

export interface StepDef {
  id: string;
  title: L;
  /** Numbered instructions, one action each. */
  how: L[];
  /** Board features to click. With more than one, all of them are needed (in any order). */
  targets: string[];
  /** "confirm" steps have no target: the user presses a button. */
  confirm?: boolean;
  install: (target: string) => Install[];
  /** Common mistake the coach explains (PLAN §6.3 last column). */
  mistake: L;
  /** Specific answer for a wrong click; null = the general answer. */
  wrong: (part: string) => L | null;
}

export type ClickResult =
  | { kind: "ok"; msg: L; install: Install[]; stepDone: boolean }
  | { kind: "wrong"; msg: L }
  | { kind: "ignored" };

const l = (tr: string, en: string): L => ({ tr, en });

/** Recommended dual-channel slots (same as the compatibility engine): A2 + B2 on 4 slots, both on 2 slots. */
const ramSlots = (n: 2 | 4) => (n === 4 ? ["dimm1", "dimm3"] : ["dimm0", "dimm1"]);

export function steps(ctx: GuideCtx): StepDef[] {
  const air = ctx.cooler !== "aio240" && ctx.cooler !== "aio360";
  const out: StepDef[] = [
    {
      id: "prep",
      title: l("Hazırlık", "Preparation"),
      how: [
        l("Sert, düz bir masada çalış. Halı üstünde çalışma.", "Work on a hard, flat table. Do not work on a carpet."),
        l("Kasanın metal bir yerine veya topraklı bir yüzeye dokun. Vücudundaki statik elektrik boşalır.", "Touch a bare metal part of the case or a grounded surface. The static charge on your body goes away."),
        l("Yıldız tornavida, kablo bağı ve parça kutularını hazırla.", "Get a Phillips screwdriver, cable ties and the part boxes ready."),
      ],
      targets: [],
      confirm: true,
      install: () => [],
      mistake: l("Halı ve yün giysi statik elektrik toplar. Bir kıvılcım bir çipi görünmez biçimde bozabilir.", "Carpets and wool clothes collect static charge. One spark can damage a chip without visible marks."),
      wrong: () => null,
    },
    {
      id: "cpu",
      title: l("İşlemciyi tak", "Install the CPU"),
      how: [
        l("Soketin metal kolunu yana itip yukarı kaldır.", "Push the socket's metal lever sideways and lift it."),
        l("İşlemcinin köşesindeki altın üçgeni soketteki üçgenle aynı köşeye getir.", "Line up the gold triangle on the CPU corner with the triangle on the socket."),
        l("İşlemciyi düz bırak. Bastırma.", "Lay the CPU down flat. Do not press it."),
        l("Kolu indir ve kancasına tak. Sokete tıkla.", "Lower the lever and hook it. Click the socket."),
      ],
      targets: ["socket"],
      install: (t) => [{ part: "cpu", at: t }],
      mistake: l("Yanlış yönde bastırmak soket pimlerini büker. Kolu kilitlemeden bırakmak temas sorununa yol açar.", "Pressing in the wrong direction bends the socket pins. Leaving the lever open causes bad contact."),
      wrong: (p) => (p.startsWith("vrm") ? l("Bu VRM soğutucusu: işlemcinin güç devresini soğutur. İşlemci ortadaki sokete girer.", "This is the VRM heatsink: it cools the CPU's power circuit. The CPU goes in the socket in the middle.") : null),
    },
    {
      id: "ram",
      title: l("Belleği tak", "Install the memory"),
      how: [
        l("Yuvanın iki ucundaki mandalları dışa aç.", "Open the latches at both ends of the slot."),
        l("Modülün altındaki çentiği yuvadaki çıkıntıya denk getir.", "Line up the notch on the module with the key in the slot."),
        l("İki ucundan eşit bastır. Mandallar 'klik' sesiyle kapanır.", "Press both ends evenly. The latches close with a click."),
        l(
          ctx.dimmSlots === 4 ? "İki modül için işlemciden sayınca 2. ve 4. yuvaya (A2, B2) tıkla." : "İki modül için iki yuvaya da tıkla.",
          ctx.dimmSlots === 4 ? "For two modules click the 2nd and 4th slot from the CPU (A2, B2)." : "For two modules click both slots.",
        ),
      ],
      targets: ramSlots(ctx.dimmSlots),
      install: (t) => [{ part: "ram", at: t }],
      mistake: l("Yanlış yuva tek kanal çalışır. Yarım oturan modülle sistem açılmaz.", "The wrong slots run in single channel. A half-seated module stops the system from starting."),
      wrong: (p) =>
        p.startsWith("dimm")
          ? l("Bu yuva da çalışır, ama iki modülde çift kanal için üretici A2 ve B2'yi önerir. Anakart kılavuzundaki tabloya bak.", "This slot works too, but for dual channel with two modules makers recommend A2 and B2. See the table in the board manual.")
          : null,
    },
    {
      id: "m2",
      title: l("M.2 SSD'yi tak", "Install the M.2 SSD"),
      how: [
        l("M.2 soğutucusu varsa vidasını sök. Isı pedinin plastik filmini çıkar.", "If there is an M.2 heatsink, remove its screw. Peel the plastic film off the thermal pad."),
        l("SSD'yi yuvaya 30 derece açıyla sok.", "Push the SSD into the slot at a 30 degree angle."),
        l("Ucunu bastır ve vidayla (veya mandalla) sabitle. M.2 yuvasına tıkla.", "Press the end down and fix it with the screw (or latch). Click the M.2 slot."),
      ],
      targets: ["m2"],
      install: (t) => [{ part: "ssd", at: t }],
      mistake: l("Isı pedinin plastiğini bırakmak SSD'yi ısıtır ve yavaşlatır.", "Leaving the plastic on the thermal pad makes the SSD hot and slow."),
      wrong: (p) => (p.startsWith("pcie") ? l("Bu bir PCIe genişleme yuvası. M.2 SSD işlemci ile ilk yuva arasındaki küçük yatay yuvaya girer.", "This is a PCIe expansion slot. The M.2 SSD goes in the small flat slot between the CPU and the first slot.") : null),
    },
    {
      id: "paste",
      title: l("Termal macun sür", "Apply thermal paste"),
      how: [
        l("Soğutucunun altında hazır macun varsa bu adımı geç: işlemciye yine tıkla.", "If the cooler has paste on it already, skip this: just click the CPU."),
        l("İşlemcinin ortasına bezelye tanesi kadar macun koy.", "Put a pea-sized drop of paste in the middle of the CPU."),
        l("Yayma. Soğutucunun baskısı macunu yayar. İşlemciye tıkla.", "Do not spread it. The cooler's pressure spreads it. Click the CPU."),
      ],
      targets: ["socket"],
      install: (t) => [{ part: "paste", at: t }],
      mistake: l("Çok macun kenardan taşar; az macun boşluk bırakır. İkisi de sıcaklığı yükseltir.", "Too much paste runs over the edges; too little leaves gaps. Both raise the temperature."),
      wrong: () => null,
    },
    {
      id: "cooler",
      title: l("Soğutucuyu tak", "Install the cooler"),
      how: [
        l("Soğutucunun altındaki koruma filmini çıkar.", "Peel the protective film off the bottom of the cooler."),
        l("Soketine uygun montaj parçalarını tak (AM4/AM5 ve LGA1700/1851 farklıdır).", "Fit the mounting parts for your socket (AM4/AM5 and LGA1700/1851 differ)."),
        l(air ? "Soğutucuyu işlemcinin üstüne koy. Vidaları çapraz sırayla, azar azar sık." : "Pompa bloğunu işlemcinin üstüne koy. Vidaları çapraz sırayla sık. Radyatörü kasaya sonra takarsın.", air ? "Put the cooler on the CPU. Tighten the screws a little at a time, in a cross pattern." : "Put the pump block on the CPU. Tighten the screws in a cross pattern. The radiator goes in the case later."),
        l("İşlemciye tıkla.", "Click the CPU."),
      ],
      targets: ["socket"],
      install: (t) => [{ part: "cooler", at: t }],
      mistake: l("Koruma filmini bırakmak en sık hatadır: işlemci dakikalar içinde ısınır ve kapanır.", "Leaving the protective film on is the most common mistake: the CPU overheats in minutes and shuts down."),
      wrong: () => null,
    },
    {
      id: "cpufan",
      title: l("Fan kablosunu CPU_FAN'a tak", "Plug the fan into CPU_FAN"),
      how: [
        l("Soğutucu fanının 4 pinli kablosunu bul.", "Find the cooler fan's 4-pin cable."),
        l("Anakartın üst kenarındaki CPU_FAN başlığına tak. Fişin çıkıntısı başlıktaki kılavuza denk gelir.", "Plug it into the CPU_FAN header at the top edge of the board. The ridge on the plug matches the guide on the header."),
        l("CPU_FAN başlığına tıkla.", "Click the CPU_FAN header."),
      ],
      targets: ["cpufan"],
      install: (t) => [{ part: "fanplug", at: t }],
      mistake: l("Fanı SYS_FAN'a takınca BIOS 'CPU fan error' der ve açılışta durur.", "With the fan on SYS_FAN the BIOS reports 'CPU fan error' and stops at start-up."),
      wrong: (p) => (p === "sata" ? l("Bu SATA veri bağlantısı. Fan başlığı 4 pinli küçük bir başlıktır, soketin yakınındadır.", "This is a SATA data port. The fan header is a small 4-pin header near the socket.") : null),
    },
  ];
  if (ctx.hasGpu)
    out.push({
      id: "gpu",
      title: l("Ekran kartını tak", "Install the graphics card"),
      how: [
        l("Kasada kartın kaplayacağı yuva kapaklarını sök.", "In the case, remove the slot covers the card will use."),
        l("PCIe x16 yuvasının ucundaki mandalı aç.", "Open the latch at the end of the PCIe x16 slot."),
        l("Kartı düz bastır. Mandal 'klik' ile kapanır. Kartı kasaya vidala.", "Press the card straight down. The latch closes with a click. Screw the card to the case."),
        l("İşlemciye en yakın x16 yuvasına tıkla.", "Click the x16 slot nearest the CPU."),
      ],
      targets: ["pcie16-0"],
      install: (t) => [{ part: "gpu", at: t }],
      mistake: l("Güç kablolarını tek kablonun iki ucuyla (papatya zinciri) bağlamak yüksek güçlü kartta kabloyu zorlar. Her fiş için ayrı kablo kullan.", "Feeding the card from two ends of one cable (daisy chain) strains the cable on a high-power card. Use one cable per plug."),
      wrong: (p) =>
        p.startsWith("pcie16")
          ? l("Bu da x16 boyutunda, ama çoğu anakartta yalnız x4 veya x8 hatla bağlıdır. Kartı işlemciye en yakın x16 yuvasına tak.", "This slot is x16 in size, but on most boards it has only x4 or x8 lanes. Use the x16 slot nearest the CPU.")
          : p.startsWith("pcie1")
            ? l("Bu kısa bir x1 yuvası. Ekran kartı girmez.", "This is a short x1 slot. A graphics card does not fit.")
            : null,
    });
  out.push(
    {
      id: "power",
      title: l("Güç kablolarını tak", "Connect the power cables"),
      how: [
        l("8 pinli EPS (4+4) kablosunu anakartın sol üst köşesine tak.", "Plug the 8-pin EPS (4+4) cable into the top-left corner of the board."),
        l("24 pinli ana kabloyu anakartın ön kenarına tak. Kilit dili 'klik' eder.", "Plug the 24-pin main cable into the front edge of the board. The latch clicks."),
        l("EPS başlığına ve 24 pin başlığına tıkla.", "Click the EPS header and the 24-pin header."),
      ],
      targets: ["eps", "atx24"],
      install: (t) => [{ part: t === "eps" ? "epsplug" : "atxplug", at: t }],
      mistake: l("EPS kablosunu unutmak: fanlar döner, ama işlemci güç almaz ve ekran gelmez.", "Forgetting the EPS cable: fans spin, but the CPU gets no power and there is no picture."),
      wrong: (p) => (p === "cpufan" ? l("Bu fan başlığı. EPS güç başlığı 8 pinlidir ve sol üst köşededir.", "This is a fan header. The EPS power header has 8 pins and sits in the top-left corner.") : null),
    },
    {
      id: "fpanel",
      title: l("Ön panel kablolarını tak", "Connect the front panel"),
      how: [
        l("Kasanın ön panel kablolarını bul: POWER SW, RESET SW, POWER LED +/−, HDD LED +/−.", "Find the case's front panel wires: POWER SW, RESET SW, POWER LED +/−, HDD LED +/−."),
        l("Anakart kılavuzundaki pin haritasına bak. LED kablolarında + ve − yönü önemlidir.", "Check the pin map in the board manual. For LED wires the + and − direction matters."),
        l("Ön panel başlığına (sağ alt köşe) tıkla.", "Click the front panel header (bottom-right corner)."),
      ],
      targets: ["fpanel"],
      install: (t) => [{ part: "fpplug", at: t }],
      mistake: l("En sık hata: POWER SW yanlış pinde. Düğmeye basınca hiçbir şey olmaz.", "The most common mistake: POWER SW on the wrong pins. Pressing the button does nothing."),
      wrong: () => null,
    },
  );
  return out;
}

const GENERAL_WRONG = l("Bu adımda burası değil. Yanıp sönen yeşil alana bak.", "Not here for this step. Look at the blinking green area.");

export class Guide {
  readonly list: StepDef[];
  index = 0;
  private hit = new Set<string>();

  constructor(ctx: GuideCtx) {
    this.list = steps(ctx);
  }

  get step(): StepDef | null {
    return this.list[this.index] ?? null;
  }
  get finished() {
    return this.index >= this.list.length;
  }
  /** Targets of the current step not yet clicked. */
  get pending(): string[] {
    return this.step ? this.step.targets.filter((t) => !this.hit.has(t)) : [];
  }

  confirm(): ClickResult {
    const s = this.step;
    if (!s?.confirm) return { kind: "ignored" };
    this.next();
    return { kind: "ok", msg: l("Tamam. Statik boşaldı.", "Done. The static charge is gone."), install: [], stepDone: true };
  }

  click(part: string): ClickResult {
    const s = this.step;
    if (!s || s.confirm) return { kind: "ignored" };
    if (s.targets.includes(part)) {
      if (this.hit.has(part)) return { kind: "ignored" };
      this.hit.add(part);
      const done = this.pending.length === 0;
      const install = s.install(part);
      if (done) this.next();
      return {
        kind: "ok",
        msg: done ? l("Doğru. Adım tamam.", "Correct. Step done.") : l("Doğru. Bir yer daha var.", "Correct. One more place."),
        install,
        stepDone: done,
      };
    }
    return { kind: "wrong", msg: s.wrong(part) ?? GENERAL_WRONG };
  }

  private next() {
    this.index++;
    this.hit.clear();
  }
}

/** Name of a board feature, for the "what is this?" answer when the user clicks outside a guided step. */
export function partName(id: string): L {
  const n = id.match(/\d+$/)?.[0];
  const base = id.replace(/-?\d+$/, "");
  const names: Record<string, L> = {
    socket: l("İşlemci soketi", "CPU socket"),
    "vrm-rear": l("VRM soğutucusu (işlemci güç devresi)", "VRM heatsink (CPU power circuit)"),
    "vrm-top": l("VRM soğutucusu (işlemci güç devresi)", "VRM heatsink (CPU power circuit)"),
    eps: l("EPS 8 pin işlemci güç başlığı", "EPS 8-pin CPU power header"),
    cpufan: l("CPU_FAN 4 pin fan başlığı", "CPU_FAN 4-pin fan header"),
    dimm: l(`Bellek yuvası ${["A1", "A2", "B1", "B2"][Number(n)] ?? ""}`, `Memory slot ${["A1", "A2", "B1", "B2"][Number(n)] ?? ""}`),
    atx24: l("24 pin ATX ana güç başlığı", "24-pin ATX main power header"),
    pcie16: l("PCIe x16 genişleme yuvası", "PCIe x16 expansion slot"),
    pcie1: l("PCIe x1 genişleme yuvası", "PCIe x1 expansion slot"),
    m2: l("M.2 SSD yuvası", "M.2 SSD slot"),
    chipset: l("Yonga seti soğutucusu", "Chipset heatsink"),
    sata: l("SATA veri bağlantıları", "SATA data ports"),
    fpanel: l("Ön panel başlığı (güç düğmesi, reset, LED)", "Front panel header (power button, reset, LEDs)"),
    cmos: l("CMOS pili (BIOS ayarlarını ve saati tutar)", "CMOS battery (keeps BIOS settings and the clock)"),
    io: l("Arka G/Ç paneli (USB, ses, ağ, görüntü)", "Rear I/O panel (USB, audio, network, video)"),
    pcb: l("Anakart devre kartı", "Motherboard circuit board"),
  };
  return names[base] ?? names[id] ?? l(id, id);
}
