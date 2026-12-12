// Eras layer: how "building a PC" changed, from the IBM PC (1981) to today.
// Every dated fact carries a Wikipedia revision. The 1981–1994 eras are taught in the museum (IBM PC, IBM PC/AT, Workshop); the ATX era has 3D models here
// (kaansavukduran/ibmpc): this app links there instead of copying it.
import type { L, Status } from "../data/schema";

const l = (tr: string, en: string): L => ({ tr, en });

export interface Src {
  title: string;
  rev: number;
}
export const srcUrl = (s: Src) => `https://en.wikipedia.org/w/index.php?title=${encodeURIComponent(s.title.replace(/ /g, "_"))}&oldid=${s.rev}`;

const IBMPC: Src = { title: "IBM Personal Computer", rev: 1389407539 };
const AT: Src = { title: "IBM Personal Computer AT", rev: 1374134447 };
const ATX: Src = { title: "ATX", rev: 1389040985 };

export interface Fact {
  text: L;
  status: Status;
  src?: Src;
}

/** Where the era is taught. `ibmpc` paths are museum pages on the same site (ibm-pc.html, lab.html, device.html?d=...). */
export interface EraLink {
  label: L;
  ibmpc?: string;
  inApp?: true;
  /** A 3D model in "parts up close" (src/explore). */
  explore?: string;
}

export interface Era {
  id: string;
  from: number;
  to: number;
  title: L;
  summary: L;
  facts: Fact[];
  /** What the user chooses or does when building a PC in this era. */
  build: L[];
  links: EraLink[];
  where: "ibmpc" | "planned" | "app";
}

/** PC Topla now lives in the museum (PLAN-BIRLESIK B3): IBM PC pages are on the same site. */
export const IBMPC_SITE = "./";

export const ERAS: Era[] = [
  {
    id: "1981", from: 1981, to: 1983, title: l("IBM PC: kart takılan bilgisayar", "IBM PC: a computer you add cards to"),
    summary: l("PC hazır alınır. Kullanıcı yalnız genişletme kartı ve sürücü ekler. İşlemci ve anakart seçilmez.", "The PC is bought complete. The user only adds expansion cards and drives. No CPU or board choice."),
    facts: [
      { text: l("IBM PC (model 5150) 12 Ağustos 1981'de çıktı.", "The IBM PC (model 5150) was released on 12 August 1981."), status: "SOURCED", src: IBMPC },
      { text: l("İşlemci Intel 8088. Makine açık mimariyle tasarlandı: başkaları uyumlu yazılım ve kart üretebilsin diye teknik bilgi yayımlandı.", "CPU: Intel 8088. The machine was designed with an open architecture: technical information was published so others could make compatible software and cards."), status: "SOURCED", src: IBMPC },
      { text: l("Anakartta 8 bitlik veri yoluna bağlı beş genişletme yuvası var. İlk modelde sabit disk seçeneği yoktu.", "The board has five expansion slots on the 8-bit I/O bus. The first model had no hard drive option."), status: "SOURCED", src: IBMPC },
      { text: l("İlk yasal PC uyumlu klon (Columbia Data Products MPC 1600) Haziran 1982'de çıktı.", "The first legal PC-compatible clone (Columbia Data Products MPC 1600) came out in June 1982."), status: "SOURCED", src: IBMPC },
    ],
    build: [
      l("Görüntü kartı seç: tek renk metin (MDA) veya renkli grafik (CGA).", "Choose a display card: monochrome text (MDA) or colour graphics (CGA)."),
      l("Belleği genişleme kartıyla artır.", "Add memory with an expansion card."),
      l("Disket sürücüsü ekle; DOS'u disketten başlat.", "Add a floppy drive; start DOS from a floppy."),
    ],
    links: [
      { label: l("IBM PC 5150'yi kullan (DOS, BASIC, kasa içi)", "Use the IBM PC 5150 (DOS, BASIC, inside the case)"), ibmpc: "ibm-pc.html" },
      { label: l("XT ve sabit disk","XT and hard disk"), ibmpc: "device.html?d=ibmpcxt" },
      { label: l("Atölye: 1981 PC'sini topla", "Workshop: build a 1981 PC"), ibmpc: "lab.html?era=1981#builder" },
    ],
    where: "ibmpc",
  },
  {
    id: "1984", from: 1984, to: 1994, title: l("AT dönemi: 16 bit yuva ve klonlar", "The AT era: 16-bit slots and clones"),
    summary: l("PC uyumlu klonlar çoğalır. Anakart, kasa ve güç kaynağı ayrı parçalar olarak satılmaya başlar.", "PC-compatible clones spread. Board, case and power supply start to be sold as separate parts."),
    facts: [
      { text: l("IBM PC AT (model 5170) 14 Ağustos 1984'te çıktı; 16 bitlik Intel 80286 işlemci kullanır.", "The IBM PC AT (model 5170) was released on 14 August 1984; it uses the 16-bit Intel 80286 CPU."), status: "SOURCED", src: AT },
      { text: l("AT, sonradan ISA adını alan 16 bitlik veri yolunu getirdi. Bu yuva eski 8 bitlik kartları da kabul eder.", "The AT introduced the 16-bit bus later called ISA. The slot also accepts the older 8-bit cards."), status: "SOURCED", src: AT },
      { text: l("AT ve \"Baby AT\" kasalarında güç düğmesi doğrudan güç kaynağına bağlıdır.", "In AT and \"Baby AT\" cases the power button is wired directly to the power supply."), status: "SOURCED", src: ATX },
    ],
    build: [
      l("İşlemci anakarta göre seçilir; birçok anakartta ayar jumper ile yapılır.", "The CPU is chosen to match the board; many boards are set with jumpers."),
      l("Güç kaynağının iki fişi (P8 ve P9) anakarta doğru sırayla takılır.", "The power supply's two plugs (P8 and P9) go on the board in the right order."),
      l("Kartlar ISA yuvalarına takılır.", "Cards go in ISA slots."),
    ],
    links: [
      { label: l("Atölye: 1993 Pentium PC'sini topla (AT kasa)", "Workshop: build a 1993 Pentium PC (AT case)"), ibmpc: "lab.html?era=1993#builder" },
      { label: l("Müzede: IBM PC/AT'yi aç (1984)", "In the museum: open the IBM PC/AT (1984)"), ibmpc: "device.html?d=ibmpcat" },
      { label: l("Deskpro ve 8086", "Deskpro and 8086"), ibmpc: "device.html?d=deskpro" },
      { label: l("386DX ve Windows 3", "386DX and Windows 3"), ibmpc: "device.html?d=win3" },
      { label: l("Müzede: Pentium PC'yi aç (1993)", "In the museum: open the Pentium PC (1993)"), ibmpc: "device.html?d=pentium" },
    ],
    where: "ibmpc",
  },
  {
    id: "1995", from: 1995, to: 2005, title: l("ATX: bugünkü düzenin başlangıcı", "ATX: the start of today's layout"),
    summary: l("Kasa, anakart ve güç kaynağı tek standartta buluşur. Parçalar markalar arasında değişebilir hale gelir.", "Case, board and power supply meet in one standard. Parts become interchangeable between makers."),
    facts: [
      { text: l("ATX belirtimini Intel Temmuz 1995'te açıkladı. Kasa, anakart ve güç kaynağı tasarımında yıllardır ilk büyük değişiklikti.", "Intel unveiled the ATX specification in July 1995. It was the first major change in case, board and power supply design in many years."), status: "SOURCED", src: ATX },
      { text: l("Amaç: standartlaşma ve parçaların birbirinin yerine kullanılabilmesi.", "Aim: standardisation and interchangeable parts."), status: "SOURCED", src: ATX },
    ],
    build: [
      l("Güç düğmesi artık anakarta bağlanır (ön panel pinleri).", "The power button now connects to the board (front-panel pins)."),
      l("Arka paneldeki bağlantılar anakartın üstündedir; kasaya G/Ç plakası takılır.", "The rear connectors sit on the board; an I/O shield goes in the case."),
    ],
    links: [
      { label: l("3B'de bak: eski ATX anakart", "See in 3D: old ATX board"), explore: "board-old" },
      { label: l("3B'de bak: AT ve ATX güç fişleri", "See in 3D: AT and ATX power plugs"), explore: "power-old" },
      { label: l("Müzede: Windows 95 PC'sini aç (1995)", "In the museum: open the Windows 95 PC (1995)"), ibmpc: "device.html?d=win95" },
      { label: l("Müzede: Athlon 64'ü aç (2003)", "In the museum: open the Athlon 64 (2003)"), ibmpc: "device.html?d=athlon64" },
    ],
    where: "app",
  },
  {
    id: "2006", from: 2006, to: 2015, title: l("DDR2–DDR3, PCIe, SATA (Katman B)", "DDR2–DDR3, PCIe, SATA (Tier B)"),
    summary: l("Toplama adımları bugünküyle aynıdır: ATX, 24 pin, PCIe ekran kartı, SATA disk. Yalnız parçalar değişir.", "The build steps are the same as today: ATX, 24-pin, PCIe graphics, SATA drive. Only the parts change."),
    facts: [],
    build: [l("Yıl ve kullanım amacını seç. CPU desteğini, bellek çentiğini, fanı ve güç kablolarını denetle.",
      "Choose a year and workload. Check processor support, memory keys, fan and power leads.")],
    links: [
      { label: l("Atölye: 2006 Core 2 Duo PC'sini topla", "Workshop: build a 2006 Core 2 Duo PC"), ibmpc: "lab.html?era=2006#builder" },
      { label: l("Dizüstü karşılaştırması · Core 2 Duo T7200", "Laptop comparison · Core 2 Duo T7200"), ibmpc: "device.html?d=core" },
    ],
    where: "app",
  },
  {
    id: "2016", from: 2016, to: 2026, title: l("Bugün (Katman A)", "Today (Tier A)"),
    summary: l("Tüm parça seçimi, 3B toplama, BIOS ve benchmark bu uygulamada.", "Full part choice, 3D build, BIOS and benchmark in this app."),
    facts: [],
    build: [l("Soket, yonga seti, DDR4/DDR5, PCIe 4.0/5.0, M.2, 12V-2x6.", "Socket, chipset, DDR4/DDR5, PCIe 4.0/5.0, M.2, 12V-2x6.")],
    links: [
      { label: l("Mini-ITX · DDR4 · dahili grafik", "Mini-ITX · DDR4 · integrated graphics"), ibmpc: "pc-topla.html?build=compact" },
      { label: l("ATX · DDR5 · harici grafik", "ATX · DDR5 · discrete graphics"), ibmpc: "pc-topla.html?build=desktop" },
      { label: l("Bu uygulamada topla", "Build in this app"), inApp: true },
      { label: l("Müzede: Windows 11 PC'sini aç (2021)", "In the museum: open the Windows 11 PC (2021)"), ibmpc: "device.html?d=win11" },
      { label: l("Müzede: Panther Lake'i aç (2026)", "In the museum: open Panther Lake (2026)"), ibmpc: "device.html?d=pantherlake" },
    ],
    where: "app",
  },
];

export const eraSources = (): Src[] => {
  const m = new Map<string, Src>();
  for (const e of ERAS) for (const f of e.facts) if (f.src) m.set(`${f.src.title}|${f.src.rev}`, f.src);
  return [...m.values()];
};
