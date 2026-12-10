// UEFI setup model (PLAN §7): settings, menu tabs, what each setting changes, and the power-on self test (POST).
// Pure logic, no DOM. Menu names are generic terms; no maker's layout, logo or colours are copied.
// Out-of-box defaults are teaching defaults (ASSUMED): makers differ.
import type { L } from "../data/schema";
import { cpuMemMax } from "../data/schema";
import { check, type Build, type Finding } from "../engine/compat";

export type BootOrder = "ssd-usb" | "usb-ssd" | "usb-pxe";
export type PowerMode = "default" | "eco" | "max";
export type FanMode = "silent" | "standard" | "full";

export interface BiosSettings {
  /** Memory profile (Intel XMP / AMD EXPO): run the kit at its rated speed instead of the safe JEDEC speed. */
  xmp: boolean;
  power: PowerMode;
  virtualization: boolean;
  rebar: boolean;
  above4g: boolean;
  sata: "AHCI" | "RAID";
  tpm: boolean;
  secureBoot: boolean;
  csm: boolean;
  boot: BootOrder;
  fastBoot: boolean;
  fan: FanMode;
}

export const DEFAULTS: BiosSettings = {
  xmp: false,
  power: "default",
  virtualization: false,
  rebar: false,
  above4g: true,
  sata: "AHCI",
  tpm: true,
  secureBoot: false,
  csm: false,
  boot: "ssd-usb",
  fastBoot: false,
  fan: "standard",
};

const l = (tr: string, en: string): L => ({ tr, en });
const onOff = [
  { v: true, label: l("Açık", "Enabled") },
  { v: false, label: l("Kapalı", "Disabled") },
];

export interface Option {
  v: BiosSettings[keyof BiosSettings];
  label: L;
}

export interface Item {
  key: keyof BiosSettings;
  label: L;
  /** Help text shown on the right: what the setting does and when to change it. */
  help: L;
  options: Option[];
  /** Reason the item cannot be changed on this build, or null. */
  locked?: (b: Build) => L | null;
}

export interface Tab {
  id: string;
  label: L;
  items: Item[];
}

const memName = (b: Build) => (b.cpu?.vendor === "AMD" ? "EXPO" : "XMP");

export function tabs(b: Build): Tab[] {
  const m = memName(b);
  return [
    {
      id: "oc",
      label: l("Hız aşırtma", "Overclocking"),
      items: [
        {
          key: "xmp",
          label: l(`Bellek profili (${m})`, `Memory profile (${m})`),
          help: l(
            `Kapalıyken bellek güvenli JEDEC hızında çalışır. ${m} açılınca modülün etiketindeki hıza çıkar. Yeni bir PC'de genellikle açılır.`,
            `When disabled, the memory runs at the safe JEDEC speed. With ${m} enabled it runs at the speed on its label. On a new PC you usually enable it.`,
          ),
          options: onOff,
          locked: (bb) => (bb.board?.chipset?.memOverclock === false ? l(`${bb.board.chipset.name} yonga seti bellek hız aşırtmasına izin vermez.`, `The ${bb.board.chipset.name} chipset does not allow memory overclocking.`) : null),
        },
        {
          key: "power",
          label: l("İşlemci güç sınırı", "CPU power limit"),
          help: l(
            "Varsayılan: üreticinin sınırı. En yüksek: çok çekirdekli iş hızlanır, ısı ve güç artar. Tasarruf: sessiz ve serin, ama yavaş.",
            "Default: the maker's limit. Maximum: multi-core work gets faster, heat and power go up. Eco: quiet and cool, but slower.",
          ),
          options: [
            { v: "default", label: l("Varsayılan", "Default") },
            { v: "eco", label: l("Tasarruf", "Eco") },
            { v: "max", label: l("En yüksek", "Maximum") },
          ],
          locked: (bb) =>
            bb.board?.chipset?.cpuOverclock === "no" && bb.cpu?.vendor === "Intel"
              ? l(`${bb.board.chipset.name} yonga seti işlemci güç sınırı değişikliğine izin vermez (varsayım: kilitli yonga setinde menü gizlidir).`, `The ${bb.board.chipset.name} chipset does not allow CPU power limit changes (assumed: the menu is hidden on a locked chipset).`)
              : null,
        },
      ],
    },
    {
      id: "adv",
      label: l("Gelişmiş", "Advanced"),
      items: [
        {
          key: "virtualization",
          label: l(b.cpu?.vendor === "AMD" ? "Sanallaştırma (SVM)" : "Sanallaştırma (VT-x)", b.cpu?.vendor === "AMD" ? "Virtualization (SVM)" : "Virtualization (VT-x)"),
          help: l("Sanal makineler, Android öykünücüleri ve WSL2 için gerekir. Oyun performansını değiştirmez.", "Needed for virtual machines, Android emulators and WSL2. It does not change game performance."),
          options: onOff,
        },
        {
          key: "above4g",
          label: l("4G üstü adresleme (Above 4G Decoding)", "Above 4G Decoding"),
          help: l("Kartın belleğine 4 GB üstü adres alanı açar. Resizable BAR bunu ister.", "Opens address space above 4 GB for the card's memory. Resizable BAR needs it."),
          options: onOff,
        },
        {
          key: "rebar",
          label: l("Resizable BAR", "Resizable BAR"),
          help: l("İşlemci ekran kartı belleğinin tamamına tek seferde erişir. Destekleyen kart ve oyunda küçük bir FPS artışı olur. 4G üstü adresleme açık ve CSM kapalı olmalı.", "The CPU reaches all of the card's memory at once. With a card and game that support it, FPS rises a little. Above 4G Decoding must be on and CSM off."),
          options: onOff,
        },
        {
          key: "sata",
          label: l("SATA modu", "SATA mode"),
          help: l("AHCI: normal kullanım. RAID: birden çok diski birleştirir; Windows kurulumunda sürücü yüklemeden disk görünmez.", "AHCI: normal use. RAID: joins several drives; Windows setup does not see the drive until you load a driver."),
          options: [
            { v: "AHCI", label: l("AHCI", "AHCI") },
            { v: "RAID", label: l("RAID", "RAID") },
          ],
        },
      ],
    },
    {
      id: "sec",
      label: l("Güvenlik", "Security"),
      items: [
        {
          key: "tpm",
          label: l(b.cpu?.vendor === "AMD" ? "Yazılım TPM (fTPM)" : "Yazılım TPM (PTT)", b.cpu?.vendor === "AMD" ? "Firmware TPM (fTPM)" : "Firmware TPM (PTT)"),
          help: l("TPM 2.0 şifreleme anahtarlarını saklar. Windows 11 bunu ister.", "TPM 2.0 stores encryption keys. Windows 11 requires it."),
          options: onOff,
        },
        {
          key: "secureBoot",
          label: l("Güvenli önyükleme (Secure Boot)", "Secure Boot"),
          help: l("Yalnız imzalı önyükleyiciler çalışır. Windows 11 bunu ister. CSM açıkken çalışmaz.", "Only signed boot loaders run. Windows 11 requires it. It does not work with CSM enabled."),
          options: onOff,
        },
      ],
    },
    {
      id: "boot",
      label: l("Önyükleme", "Boot"),
      items: [
        {
          key: "boot",
          label: l("Önyükleme sırası", "Boot order"),
          help: l("Bilgisayar işletim sistemini bu sırayla arar. Windows'u kurarken USB'yi öne al; kurulumdan sonra SSD'yi öne al.", "The computer looks for an operating system in this order. Put USB first to install Windows; put the SSD first after that."),
          options: [
            { v: "ssd-usb", label: l("1. M.2 SSD  2. USB", "1. M.2 SSD  2. USB") },
            { v: "usb-ssd", label: l("1. USB  2. M.2 SSD", "1. USB  2. M.2 SSD") },
            { v: "usb-pxe", label: l("1. USB  2. Ağ (PXE)", "1. USB  2. Network (PXE)") },
          ],
        },
        {
          key: "csm",
          label: l("Uyumluluk modu (CSM)", "Compatibility mode (CSM)"),
          help: l("Eski (BIOS/MBR) işletim sistemleri için. Açıkken Secure Boot ve Resizable BAR çalışmaz; Windows 11 kurulmaz.", "For old (BIOS/MBR) operating systems. When enabled, Secure Boot and Resizable BAR do not work; Windows 11 does not install."),
          options: onOff,
        },
        {
          key: "fastBoot",
          label: l("Hızlı açılış", "Fast boot"),
          help: l("Açılışta bazı denetimleri atlar. Açılış kısalır, ama BIOS'a girmek için tuşa basma süresi de kısalır.", "Skips some checks at start-up. Start-up gets shorter, but so does the time to press the setup key."),
          options: onOff,
        },
      ],
    },
    {
      id: "mon",
      label: l("Donanım izleme", "Monitor"),
      items: [
        {
          key: "fan",
          label: l("Fan profili", "Fan profile"),
          help: l("Sessiz: düşük ses, yüksek sıcaklık. Tam hız: düşük sıcaklık, yüksek ses.", "Silent: low noise, higher temperature. Full speed: lower temperature, more noise."),
          options: [
            { v: "silent", label: l("Sessiz", "Silent") },
            { v: "standard", label: l("Standart", "Standard") },
            { v: "full", label: l("Tam hız", "Full speed") },
          ],
        },
      ],
    },
  ];
}

// ---------------------------------------------------------------- effects of the settings

export interface Effects {
  /** Memory speed the system runs at, MT/s. */
  memMts: number;
  memNote: L;
  win11: { ok: boolean; missing: L[] };
  rebarActive: boolean;
  /** Result of the boot attempt after POST. */
  boot: { ok: boolean; msg: L };
  /** The memory profile runs well above the CPU's official speed: the first start trains the memory for a long time. */
  training: L | null;
  notes: L[];
}

/** Profile speed over official speed from which the first start shows a long memory training (ASSUMED). */
export const TRAINING_OVER = 1.15;

export function effects(b: Build, s: BiosSettings): Effects {
  const kit = b.ram?.mts ?? 0;
  const t = b.ram?.type;
  const official = b.cpu && t ? cpuMemMax(b.cpu, t) : kit;
  const memLocked = b.board?.chipset?.memOverclock === false;
  const xmp = s.xmp && !memLocked;
  // JEDEC speed: the kit falls back to a standard speed; here the CPU's official speed (ASSUMED simplification).
  const memMts = Math.min(kit, xmp ? kit : official);
  const memNote = xmp
    ? kit > official
      ? l(`Bellek ${kit} MT/s profilinde. İşlemcinin resmî desteği ${official} MT/s: kararsızlıkta profili kapat.`, `Memory runs its ${kit} MT/s profile. The CPU's official support is ${official} MT/s: if the system is unstable, disable the profile.`)
      : l(`Bellek ${kit} MT/s hızında.`, `Memory runs at ${kit} MT/s.`)
    : kit > official
      ? l(`Bellek ${memMts} MT/s hızında (JEDEC). Modül ${kit} MT/s için: profili açınca bu hıza çıkar.`, `Memory runs at ${memMts} MT/s (JEDEC). The kit is rated ${kit} MT/s: enable the profile to reach it.`)
      : l(`Bellek ${memMts} MT/s hızında.`, `Memory runs at ${memMts} MT/s.`);

  const missing: L[] = [];
  if (!s.tpm) missing.push(l("TPM 2.0 kapalı", "TPM 2.0 is disabled"));
  if (!s.secureBoot) missing.push(l("Secure Boot kapalı", "Secure Boot is disabled"));
  if (s.csm) missing.push(l("CSM açık (UEFI modu gerekir)", "CSM is enabled (UEFI mode is needed)"));

  const rebarActive = s.rebar && s.above4g && !s.csm && !!b.gpu;
  const notes: L[] = [];
  if (s.rebar && !rebarActive)
    notes.push(l("Resizable BAR açık, ama çalışmıyor: 4G üstü adresleme açık, CSM kapalı ve bir ekran kartı takılı olmalı.", "Resizable BAR is on but not active: Above 4G Decoding must be on, CSM off and a graphics card installed."));
  if (s.secureBoot && s.csm) notes.push(l("Secure Boot, CSM açıkken çalışmaz.", "Secure Boot does not work while CSM is enabled."));
  if (s.sata === "RAID") notes.push(l("RAID modunda Windows kurulumu diski görmez. Kurulumda RAID sürücüsünü yükle veya AHCI'ye dön.", "In RAID mode Windows setup does not see the drive. Load the RAID driver during setup or go back to AHCI."));
  if (s.power === "max") notes.push(l("Güç sınırı en yüksekte: sıcaklık ve güç tüketimi artar. Soğutucu yetmezse işlemci saatini düşürür.", "Power limit at maximum: temperature and power draw go up. If the cooler is not enough, the CPU lowers its clock."));

  const boot =
    s.boot === "usb-pxe"
      ? { ok: false, msg: l("Önyüklenebilir aygıt bulunamadı. USB takılı değil, ağda önyükleme sunucusu yok. Önyükleme sırasına M.2 SSD'yi ekle.", "No bootable device found. No USB is plugged in and there is no network boot server. Add the M.2 SSD to the boot order.") }
      : s.csm
        ? { ok: false, msg: l("İşletim sistemi UEFI (GPT) diskte, ama CSM eski modda arıyor. CSM'yi kapat.", "The operating system is on a UEFI (GPT) disk, but CSM looks in legacy mode. Disable CSM.") }
        : { ok: true, msg: l(s.boot === "usb-ssd" ? "USB takılı değil; bilgisayar sıradaki M.2 SSD'den açıldı." : "İşletim sistemi M.2 SSD'den açıldı.", s.boot === "usb-ssd" ? "No USB is plugged in; the computer started from the next device, the M.2 SSD." : "The operating system started from the M.2 SSD.") };

  const training =
    xmp && kit >= official * TRAINING_OVER
      ? l("Bellek eğitimi: kart yeni hızı dener. İlk açılış bir dakikadan uzun sürebilir; ekran siyah kalır, DRAM ışığı yanık durur. Bekleyin, gücü kesmeyin. Eğitim tutmazsa çoğu kart güvenli hıza döner.", "Memory training: the board tries the new speed. The first start can take more than a minute; the screen stays black and the DRAM light stays on. Wait; do not cut the power. If training fails, most boards go back to a safe speed.")
      : null;
  return { memMts, memNote, win11: { ok: missing.length === 0, missing }, rebarActive, boot, notes, training };
}

// ---------------------------------------------------------------- power-on self test

/** Debug LEDs on many boards: the first stage that fails stays lit. */
export type DebugLed = "CPU" | "DRAM" | "VGA" | "BOOT";

export interface PostResult {
  ok: boolean;
  led: DebugLed | null;
  /** Beep pattern, e.g. "1 uzun 2 kısa"; patterns differ between BIOS makers (ASSUMED generic codes). */
  beep: L | null;
  why: L | null;
  /** The failure a BIOS update (Flashback) fixes. */
  needsFlashback: boolean;
}

const LED_OF: Record<string, DebugLed> = {
  socket: "CPU",
  cpuSupport: "CPU",
  chipsetSocket: "CPU",
  psuPlugs: "CPU",
  psuPower: "CPU",
  ramType: "DRAM",
  cpuMem: "DRAM",
  display: "VGA",
};

/**
 * POST for a build. `biosUpdated`: the user ran BIOS Flashback, so a CPU that needs a newer BIOS is recognised.
 * Errors that stop the start (rule → LED above) fail POST; a CPU that needs a BIOS update fails until updated.
 */
export function post(b: Build, biosUpdated: boolean): PostResult {
  const found: Finding[] = check(b);
  const hit = (pred: (f: Finding) => boolean) => found.find(pred);
  const err = hit((f) => f.level === "error" && f.rule in LED_OF && !(f.rule === "psuPower"));
  if (err) {
    const led = LED_OF[err.rule]!;
    return { ok: false, led, beep: beepFor(led), why: err.msg, needsFlashback: false };
  }
  const bios = hit((f) => f.rule === "cpuSupport" && f.level === "warning" && /BIOS/.test(f.msg.en));
  if (bios && !biosUpdated)
    return {
      ok: false,
      led: "CPU",
      beep: null,
      why: l("Anakartın BIOS'u bu işlemciyi tanımıyor: CPU ışığı yanık kalır, ekran gelmez. BIOS Flashback ile güncelle (işlemci gerekmez).", "The board's BIOS does not know this CPU: the CPU light stays on, no picture. Update with BIOS Flashback (no CPU needed)."),
      needsFlashback: true,
    };
  if (!b.ram || b.ram.modules < 1) return { ok: false, led: "DRAM", beep: beepFor("DRAM"), why: l("Bellek takılı değil.", "No memory is installed."), needsFlashback: false };
  return { ok: true, led: null, beep: null, why: null, needsFlashback: false };
}

function beepFor(led: DebugLed): L {
  if (led === "DRAM") return l("Sürekli uzun bip (bellek)", "Continuous long beeps (memory)");
  if (led === "VGA") return l("1 uzun 2 kısa bip (görüntü)", "1 long 2 short beeps (video)");
  return l("Bip yok veya üreticiye özel kod", "No beep or a maker-specific code");
}

/** Short summary lines of the POST screen. */
export function postLines(b: Build, s: BiosSettings): string[] {
  const e = effects(b, s);
  const gb = (b.ram?.modules ?? 0) * 16;
  return [
    `CPU: ${b.cpu?.name ?? "?"}`,
    `Memory: ${gb} GB ${b.ram?.type ?? ""} @ ${e.memMts} MT/s`,
    `Graphics: ${b.gpu?.name ?? b.cpu?.igpu ?? "-"}`,
    `Storage: M.2 NVMe SSD (${s.sata})`,
  ];
}

// ---------------------------------------------------------------- hardware monitor: a teaching thermal model
// All numbers here are ASSUMED teaching values, not measurements: they show the direction of each change
// (more power → hotter, faster fan → cooler and louder), not a real CPU's temperature.

export const AMBIENT_C = 25;
/** Temperature where the CPU starts to lower its clock (ASSUMED; makers use about 95–100 °C). */
export const THROTTLE_C = 95;
/** Share of peak power the CPU draws at idle (ASSUMED). */
const IDLE_SHARE = 0.12;
/** Power limit factors of the BIOS power modes on CPU power draw (ASSUMED). */
export const POWER_SHARE: Record<PowerMode, number> = { eco: 0.65, default: 1, max: 1.25 };

/** Fan curves: [CPU °C, fan %] points. "full" is 100 % everywhere (ASSUMED shapes of common defaults). */
export const FAN_CURVES: Record<FanMode, [number, number][]> = {
  silent: [[30, 20], [60, 30], [75, 60], [90, 100]],
  standard: [[30, 30], [50, 40], [70, 70], [85, 100]],
  full: [[30, 100], [90, 100]],
};

/** Fan duty (0–1) for a temperature on a curve: straight lines between the points. */
export function fanAt(mode: FanMode, tempC: number): number {
  const c = FAN_CURVES[mode];
  if (tempC <= c[0]![0]) return c[0]![1] / 100;
  for (let i = 1; i < c.length; i++) {
    const [t0, f0] = c[i - 1]!, [t1, f1] = c[i]!;
    if (tempC <= t1) return (f0 + ((f1 - f0) * (tempC - t0)) / (t1 - t0)) / 100;
  }
  return c.at(-1)![1] / 100;
}

export interface Thermal {
  cpuW: number;
  tempC: number;
  /** Fan duty 0–1. */
  fan: number;
  rpm: number;
  /** Rough noise level, dB(A) at 1 m (ASSUMED). */
  dbA: number;
  throttle: boolean;
}

/**
 * Steady state of CPU power, temperature and fan at a load (0 idle → 1 all-core load).
 * Cooler: at full fan it holds its class capacity at 90 °C; a slower fan raises its thermal resistance (ASSUMED).
 */
export function thermal(b: Build, s: Pick<BiosSettings, "power" | "fan">, load: number): Thermal | null {
  if (!b.cpu || !b.cooler) return null;
  const peak = (b.cpu.maxPowerW ?? b.cpu.tdpW) * POWER_SHARE[s.power];
  let w = peak * (IDLE_SHARE + (1 - IDLE_SHARE) * Math.max(0, Math.min(1, load)));
  const r100 = (90 - AMBIENT_C) / b.cooler.capacityW;
  const tempOf = (fan: number, watts: number) => AMBIENT_C + watts * r100 * (1 + 0.8 * (1 - fan));
  let t = AMBIENT_C, fan = fanAt(s.fan, t);
  for (let i = 0; i < 40; i++) {
    t = tempOf(fan, w);
    fan = fanAt(s.fan, t);
  }
  let throttle = false;
  if (t > THROTTLE_C) {
    // The CPU lowers its clock until the temperature holds at the limit: power falls to what the cooler moves.
    throttle = true;
    fan = fanAt(s.fan, THROTTLE_C);
    w = (THROTTLE_C - AMBIENT_C) / (r100 * (1 + 0.8 * (1 - fan)));
    t = THROTTLE_C;
  }
  return { cpuW: Math.round(w), tempC: Math.round(t), fan, rpm: Math.round(400 + 1400 * fan), dbA: Math.round(18 + 24 * fan), throttle };
}

// ---------------------------------------------------------------- saved settings (the board keeps them, like CMOS)

export const BIOS_KEY = "pctopla.bios.v1";

/** Read saved settings; unknown keys and wrong value types are dropped, missing keys take the default. */
export function loadSettings(store: Pick<Storage, "getItem"> | undefined): BiosSettings {
  const out = { ...DEFAULTS };
  try {
    const raw = JSON.parse(store?.getItem(BIOS_KEY) ?? "null") as Record<string, unknown> | null;
    if (raw && typeof raw === "object")
      for (const k of Object.keys(DEFAULTS) as (keyof BiosSettings)[]) {
        const v = raw[k];
        const ok = tabs({}).flatMap((t) => t.items).find((it) => it.key === k)?.options.some((o) => o.v === v);
        if (ok) (out as Record<string, unknown>)[k] = v;
      }
  } catch {
    /* broken JSON: defaults */
  }
  return out;
}

export function saveSettings(store: Pick<Storage, "setItem"> | undefined, s: BiosSettings) {
  try {
    store?.setItem(BIOS_KEY, JSON.stringify(s));
  } catch {
    /* private mode or full storage: settings stay for this visit only */
  }
}
