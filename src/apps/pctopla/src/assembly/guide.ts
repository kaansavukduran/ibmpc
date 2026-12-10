// Guided assembly (PLAN §6.3): the board is filled on the mat, then goes into the case (steps 1–12, 15–17 and 19).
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
  part: "cpu" | "ram" | "ssd" | "paste" | "cooler" | "fanplug" | "gpu" | "epsplug" | "atxplug" | "fpplug"
    | "panel" | "panelon" | "standoffs" | "ioshield" | "board" | "psu" | "casefan" | "monitor" | "mains" | "poweron";
  /** Board feature or case target the part goes on (layout rect id or CASE_TARGETS id). */
  at: string;
  /** "remove" in disassembly mode. */
  remove?: boolean;
}

export type GuideMode = "build" | "remove" | "free";

export interface StepDef {
  id: string;
  title: L;
  /** Numbered instructions, one action each. */
  how: L[];
  /** Board features to click. With more than one, all of them are needed (in any order). */
  targets: string[];
  /** "confirm" steps have no target: the user presses a button. */
  confirm?: boolean;
  /** Text of that button, when it differs from the default. */
  confirmLabel?: L;
  /** Answer after that button, when it differs from the default. */
  confirmMsg?: L;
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
      id: "case",
      title: l("Kasayı aç", "Open the case"),
      how: [
        l("Kasayı yan yatır. Açık tarafı yukarı baksın.", "Lay the case on its side. The open side faces up."),
        l("Arkadaki iki vidayı sök. Yan kapağı geriye kaydırıp kaldır.", "Remove the two screws at the back. Slide the side panel back and lift it."),
        l("Cam kapağı yumuşak bir yere dik koy. Kasanın yan kapağına tıkla.", "Stand the glass panel on a soft surface. Click the case's side panel."),
      ],
      targets: ["panel"],
      install: (t) => [{ part: "panel", at: t }],
      mistake: l("Cam kapağı sert zemine yatırmak: kenarı çarparsa cam kırılabilir.", "Laying the glass panel on a hard floor: a knock on its edge can break it."),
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
    {
      id: "standoffs",
      title: l("Ayakçıkları kontrol et", "Check the standoffs"),
      how: [
        l("Kasadaki pirinç ayakçıkları say.", "Count the brass standoffs in the case."),
        l("Her ayakçık anakartın bir vida deliğine denk gelmeli.", "Each standoff must line up with a screw hole in the board."),
        l("Fazla ayakçığı sök. Eksik varsa ekle. Ayakçıklara tıkla.", "Remove any extra standoff. Add any missing one. Click the standoffs."),
      ],
      targets: ["standoffs"],
      install: (t) => [{ part: "standoffs", at: t }],
      mistake: l("Deliğe denk gelmeyen bir ayakçık anakartın altına değer ve kısa devre yapar. Bilgisayar açılmaz.", "A standoff with no hole above it touches the back of the board and causes a short circuit. The PC does not start."),
      wrong: (p) => (p === "tray" ? l("Bu anakart tablası. Küçük pirinç ayakçıklar tablanın üstündedir.", "This is the board tray. The small brass standoffs sit on it.") : null),
    },
    {
      id: "ioshield",
      title: l("G/Ç kalkanını tak", "Fit the I/O shield"),
      how: [
        l("Anakartın kutusundaki ince metal plakayı al. Bazı anakartlarda plaka kartın üstünde hazırdır.", "Take the thin metal plate from the board's box. Some boards have it fitted already."),
        l("Plakayı kasanın arkasındaki dikdörtgen deliğe içeriden bastır. Dört köşesi 'klik' etmeli.", "Press the plate into the rectangular hole at the back, from the inside. All four corners must click."),
        l("Kasanın arkasındaki G/Ç açıklığına tıkla.", "Click the I/O opening at the back of the case."),
      ],
      targets: ["ioslot"],
      install: (t) => [{ part: "ioshield", at: t }],
      mistake: l("Kalkanı unutmak: anakart takılınca kalkan artık girmez, kartı yeniden sökmen gerekir.", "Forgetting the shield: once the board is in, the shield cannot go in, so the board must come out again."),
      wrong: () => null,
    },
    {
      id: "board",
      title: l("Anakartı kasaya yerleştir", "Put the board into the case"),
      how: [
        l("Anakartı kenarlarından tut. Soğutucudan tutma.", "Hold the board by its edges. Do not hold it by the cooler."),
        l("Arka bağlantıları G/Ç kalkanına doğru eğik sok, sonra kartı ayakçıklara indir.", "Slide the rear ports into the I/O shield at an angle, then lower the board onto the standoffs."),
        l("Vidaları çapraz sırayla tak. Çok sıkma. Anakart tablasına tıkla.", "Fit the screws in a cross pattern. Do not overtighten. Click the board tray."),
      ],
      targets: ["tray"],
      install: (t) => [{ part: "board", at: t }],
      mistake: l("G/Ç kalkanının küçük yayları USB veya ağ yuvasının içine girebilir. Kartı indirince arkadan bak.", "The shield's small springs can slip into a USB or network port. Look from the back after the board is down."),
      wrong: (p) => (p === "standoffs" ? l("Ayakçıklar kontrol edildi. Şimdi anakartı tablaya indir: tablaya tıkla.", "The standoffs are checked. Now lower the board onto the tray: click the tray.") : null),
    },
    {
      id: "psu",
      title: l("Güç kaynağını tak", "Install the power supply"),
      how: [
        l("Güç kaynağının fanı aşağı, kasanın havalandırma deliğine baksın.", "Point the power supply's fan down, at the case's vent."),
        l("Güç kaynağını alttaki bölmeye kaydır. Arkadan dört vidayla vidala.", "Slide the supply into the bottom bay. Screw it in with four screws at the back."),
        l("Alttaki güç kaynağı bölmesine tıkla.", "Click the power supply bay at the bottom."),
      ],
      targets: ["psubay"],
      install: (t) => [{ part: "psu", at: t }],
      mistake: l("Fanı yukarı çevirip altta toz filtresi olmayan kasada çalıştırmak: sıcak kart havası güç kaynağına girer.", "Turning the fan up in a case: it pulls in the warm air from the graphics card."),
      wrong: (p) => (p === "bay35" ? l("Bu disk kafesi: 3,5\" HDD buraya girer. Güç kaynağı arkadaki bölmeye girer.", "This is the drive cage: a 3.5\" HDD goes here. The power supply goes in the bay at the back.") : null),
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
    {
      id: "fans",
      title: l("Kasa fanlarını tak", "Fit the case fans"),
      how: [
        l("Ön fanlar havayı içeri alır. Arka fan havayı dışarı atar.", "Front fans pull air in. The rear fan pushes air out."),
        l("Fanın çerçevesindeki oka bak. Ok havanın gittiği yönü gösterir.", "Look at the arrow on the fan frame. It shows where the air goes."),
        l("Fanları dört vidayla tak. Kablolarını SYS_FAN başlıklarına tak.", "Fit each fan with four screws. Plug its cable into a SYS_FAN header."),
        l("İki ön fan yerine ve arka fan yerine tıkla.", "Click the two front fan places and the rear fan place."),
      ],
      targets: ["fan-front-0", "fan-front-1", "fan-rear"],
      install: (t) => [{ part: "casefan", at: t }],
      mistake: l("Bütün fanları dışarı üfletmek: kasa içi düşük basınçta kalır ve her aralıktan toz çeker.", "Making every fan blow out: the case stays at low pressure and pulls dust in through every gap."),
      wrong: () => null,
    },
    {
      id: "cables",
      title: l("Kabloları düzenle", "Tidy the cables"),
      confirmLabel: l("Kabloları düzenledim", "The cables are tidy"),
      confirmMsg: l("Tamam. Kablolar düzenli.", "Done. The cables are tidy."),
      how: [
        l("Kabloları anakart tablasının arkasından geçir.", "Route the cables behind the board tray."),
        l("Kablo bağlarıyla demetle. Fan kanatlarına değmesin.", "Bundle them with cable ties. Keep them away from fan blades."),
      ],
      targets: [],
      confirm: true,
      install: () => [],
      mistake: l("Gevşek bir kablo fan kanadına değer: tıkırtı yapar ve fanı durdurabilir.", "A loose cable touches a fan blade: it clicks and can stop the fan."),
      wrong: () => null,
    },
    {
      id: "close",
      title: l("Kasayı kapat", "Close the case"),
      how: [
        l("Yan kapağı yerine kaydır. Arkadaki vidaları tak. Yan kapağa tıkla.", "Slide the side panel back on. Fit the screws at the back. Click the side panel."),
      ],
      targets: ["panel"],
      install: (t) => [{ part: "panelon", at: t }],
      mistake: l("Vidaları çok sıkmak cam kapağı çatlatabilir.", "Overtightening the screws can crack the glass panel."),
      wrong: () => null,
    },
    {
      id: "monitor",
      title: l("Monitörü bağla", "Connect the monitor"),
      how: ctx.hasGpu
        ? [
            l("Monitör kablosunu (DisplayPort veya HDMI) ekran kartının çıkışına tak.", "Plug the monitor cable (DisplayPort or HDMI) into the graphics card's output."),
            l("Anakartın arka çıkışlarına takma. Kasanın arkasında ekran kartının çıkışlarına tıkla.", "Do not use the board's rear outputs. Click the graphics card's outputs at the back of the case."),
          ]
        : [
            l("Bu sistemde ekran kartı yok. Görüntü işlemcinin grafik biriminden gelir.", "This system has no graphics card. The picture comes from the CPU's graphics."),
            l("Monitör kablosunu anakartın arka çıkışına tak. Arka G/Ç paneline tıkla.", "Plug the monitor cable into the board's rear output. Click the rear I/O panel."),
          ],
      targets: [ctx.hasGpu ? "gpuout" : "ioslot"],
      install: (t) => [{ part: "monitor", at: t }],
      mistake: l("Ekran kartı varken kabloyu anakarta takmak: ekran gelmez ve bilgisayar bozuk sanılır.", "With a graphics card, plugging into the board: there is no picture and the PC looks broken."),
      wrong: (p) => (ctx.hasGpu && (p === "ioslot" || p === "io") ? l("Bu anakartın çıkışı. Ekran kartı varken görüntü ekran kartından çıkar: kartın arkadaki çıkışlarına tıkla.", "These are the board's outputs. With a graphics card the picture comes from the card: click the card's outputs at the back.") : null),
    },
    {
      id: "mains",
      title: l("Elektriği bağla", "Connect the power"),
      how: [
        l("Elektrik kablosunu güç kaynağının arkasına ve prize tak.", "Plug the mains cable into the back of the power supply and into the wall."),
        l("Güç kaynağının şalterini I konumuna getir.", "Turn the power supply switch to I."),
      ],
      targets: [],
      confirm: true,
      confirmLabel: l("Şalteri açtım", "The switch is on"),
      confirmMsg: l("Tamam. Anakart bekleme gücü alıyor; bilgisayar henüz kapalı.", "Done. The board gets standby power; the PC is still off."),
      install: () => [{ part: "mains", at: "psubay" }],
      mistake: l("Şalteri açmayı unutmak: düğmeye basınca hiçbir şey olmaz.", "Forgetting the switch: pressing the button does nothing."),
      wrong: () => null,
    },
    {
      id: "poweron",
      title: l("Bilgisayarı aç", "Turn the PC on"),
      how: [
        l("Kasanın önündeki güç düğmesine kısa bas.", "Press the power button on the front of the case briefly."),
        l("Anakarttaki hata ışıklarını izle: CPU, DRAM, VGA, BOOT sırayla yanar ve söner.", "Watch the debug lights on the board: CPU, DRAM, VGA and BOOT light and go out in turn."),
        l("Güç düğmesine tıkla.", "Click the power button."),
      ],
      targets: ["powerbtn"],
      install: (t) => [{ part: "poweron", at: t }],
      mistake: l("Işıklardan biri yanık kalırsa açılış orada durmuştur. Hangi ışık yanıyorsa o parçayı kontrol et.", "If one light stays on, the start stopped there. Check the part that light names."),
      wrong: () => null,
    },
  );
  return out;
}

const rm = (part: Install["part"]) => (t: string): Install[] => [{ part, at: t, remove: true }];

/** Disassembly (PLAN §6.4): power off first, then the build steps in reverse, with the extra rules. */
export function removalSteps(ctx: GuideCtx): StepDef[] {
  const air = ctx.cooler !== "aio240" && ctx.cooler !== "aio360";
  const out: StepDef[] = [
    {
      id: "poweroff",
      title: l("Elektriği kes", "Cut the power"),
      how: [
        l("Bilgisayarı işletim sisteminden kapat.", "Shut the computer down from the operating system."),
        l("Güç kaynağının arkasındaki şalteri 0 konumuna getir.", "Turn the switch on the back of the power supply to 0."),
        l("Güç kablosunu prizden çek.", "Pull the power cable out of the wall socket."),
        l("Güç düğmesine 5 saniye bas. Kondansatörlerde kalan enerji boşalır.", "Hold the power button for 5 seconds. The charge left in the capacitors drains."),
      ],
      targets: [],
      confirm: true,
      install: () => [
        { part: "poweron", at: "powerbtn", remove: true },
        { part: "mains", at: "psubay", remove: true },
      ],
      mistake: l("Fişi takılı bırakmak: anakart bekleme gücü (5 V standby) alır. Parça çıkarırken kısa devre olabilir.", "Leaving the plug in: the board still gets standby power (5 V). Removing a part can cause a short circuit."),
      wrong: () => null,
    },
    {
      id: "monitor",
      title: l("Monitör kablosunu çıkar", "Unplug the monitor"),
      how: [l("Kabloyu kasanın arkasından çıkar. Çıkışa tıkla.", "Unplug the cable at the back of the case. Click the output.")],
      targets: [ctx.hasGpu ? "gpuout" : "ioslot"],
      install: (t) => [{ part: "monitor", at: t, remove: true }],
      mistake: l("DisplayPort fişinin kilidi vardır: düğmesine basmadan çekme.", "A DisplayPort plug has a latch: press its button before you pull."),
      wrong: () => null,
    },
    {
      id: "case",
      title: l("Kasayı aç", "Open the case"),
      how: [l("Kasayı yan yatır. Arkadaki vidaları sök. Yan kapağı kaldır. Yan kapağa tıkla.", "Lay the case on its side. Remove the screws at the back. Lift the side panel. Click the side panel.")],
      targets: ["panel"],
      install: (t) => [{ part: "panelon", at: t, remove: true }],
      mistake: l("Bilgisayar yeni kapandıysa soğutucu ve ekran kartı sıcak olabilir. Birkaç dakika bekle.", "If the PC has just been turned off, the cooler and graphics card can be hot. Wait a few minutes."),
      wrong: () => null,
    },
    {
      id: "fpanel",
      title: l("Ön panel kablolarını çıkar", "Unplug the front panel"),
      how: [l("Fişleri tek tek, düz çekerek çıkar. Pimleri bükme. Ön panel başlığına tıkla.", "Pull the plugs one by one, straight up. Do not bend the pins. Click the front panel header.")],
      targets: ["fpanel"],
      install: rm("fpplug"),
      mistake: l("Fişlerin yerini not etmemek: geri takarken pin haritasına yeniden bakman gerekir.", "Not noting where the plugs go: when you put them back you must read the pin map again."),
      wrong: () => null,
    },
    {
      id: "power",
      title: l("Güç kablolarını çıkar", "Unplug the power cables"),
      how: [
        l("24 pin fişin kilit dilini bastır ve fişi düz çek.", "Press the latch on the 24-pin plug and pull it straight out."),
        l("EPS fişinde de kilidi bastırarak çek. EPS ve 24 pin başlığına tıkla.", "Do the same with the EPS plug. Click the EPS and 24-pin headers."),
      ],
      targets: ["eps", "atx24"],
      install: (t) => [{ part: t === "eps" ? "epsplug" : "atxplug", at: t, remove: true }],
      mistake: l("Kilidi bastırmadan çekmek başlığı anakarttan koparabilir.", "Pulling without pressing the latch can tear the header off the board."),
      wrong: () => null,
    },
  ];
  if (ctx.hasGpu)
    out.push({
      id: "gpu",
      title: l("Ekran kartını çıkar", "Remove the graphics card"),
      how: [
        l("Kartın güç fişlerini çıkar.", "Unplug the card's power cables."),
        l("Kartın kasa vidasını sök.", "Remove the card's screw on the case."),
        l("PCIe yuvasının mandalını bastır. Kartı düz çek. Yuvaya tıkla.", "Press the PCIe slot latch. Pull the card straight out. Click the slot."),
      ],
      targets: ["pcie16-0"],
      install: rm("gpu"),
      mistake: l("Mandal açılmadan kartı çekmek yuvayı veya kartın temas uçlarını kırar.", "Pulling the card before the latch opens breaks the slot or the card's contacts."),
      wrong: () => null,
    });
  out.push(
    {
      id: "board",
      title: l("Anakartı kasadan çıkar", "Take the board out of the case"),
      how: [
        l("Anakartın bütün vidalarını sök. Vidaları bir kaba koy.", "Remove all board screws. Put them in a cup."),
        l("Kartı kenarlarından tut. Önce öne kaydır, sonra kaldır. Anakart tablasına tıkla.", "Hold the board by its edges. Slide it forward, then lift it. Click the board tray."),
      ],
      targets: ["tray"],
      install: (t) => [{ part: "board", at: t, remove: true }],
      mistake: l("Bir vidayı unutmak: kart kalkarken eğilir ve kırılabilir.", "Missing one screw: the board bends as it lifts and can crack."),
      wrong: () => null,
    },
    {
      id: "cpufan",
      title: l("Fan kablosunu çıkar", "Unplug the fan cable"),
      how: [l("Fan fişini CPU_FAN başlığından düz çek. Başlığa tıkla.", "Pull the fan plug straight off the CPU_FAN header. Click the header.")],
      targets: ["cpufan"],
      install: rm("fanplug"),
      mistake: l("Kablodan çekmek kabloyu fişten koparır. Fişten tut.", "Pulling by the wire tears it out of the plug. Hold the plug."),
      wrong: () => null,
    },
    {
      id: "cooler",
      title: l("Soğutucuyu çıkar", "Remove the cooler"),
      how: [
        l("Bilgisayarı 5 dakika çalıştır. Macun ısınınca yumuşar.", "Run the computer for 5 minutes. Warm paste is soft."),
        l(air ? "Vidaları çapraz sırayla, azar azar gevşet." : "Pompa bloğunun vidalarını çapraz sırayla gevşet.", air ? "Loosen the screws a little at a time, in a cross pattern." : "Loosen the pump block screws in a cross pattern."),
        l("Soğutucuyu hafifçe sağa sola çevir, sonra kaldır. İşlemciye tıkla.", "Twist the cooler gently left and right, then lift it. Click the CPU."),
      ],
      targets: ["socket"],
      install: rm("cooler"),
      mistake: l("Soğuk macunla soğutucuyu düz çekmek işlemciyi soketten koparabilir (özellikle AM4). Pimler bükülür.", "Pulling the cooler straight off with cold paste can pull the CPU out of the socket (mostly AM4). The pins bend."),
      wrong: () => null,
    },
    {
      id: "paste",
      title: l("Eski macunu temizle", "Clean off the old paste"),
      how: [l("İzopropil alkol ve tüy bırakmayan bez kullan. Macun kalmayana kadar sil. İşlemciye tıkla.", "Use isopropyl alcohol and a lint-free cloth. Wipe until no paste is left. Click the CPU.")],
      targets: ["socket"],
      install: rm("paste"),
      mistake: l("Eski macunun üstüne yeni macun sürmek ısı iletimini bozar.", "Putting new paste on top of old paste spoils the heat transfer."),
      wrong: () => null,
    },
    {
      id: "m2",
      title: l("M.2 SSD'yi çıkar", "Remove the M.2 SSD"),
      how: [l("Vidayı sök. SSD 30 derece kalkar. SSD'yi açıyla çek. M.2 yuvasına tıkla.", "Remove the screw. The SSD rises to 30 degrees. Pull it out at that angle. Click the M.2 slot.")],
      targets: ["m2"],
      install: rm("ssd"),
      mistake: l("Vida küçüktür ve kaybolur. Bir kaba koy.", "The screw is tiny and gets lost. Put it in a cup."),
      wrong: () => null,
    },
    {
      id: "ram",
      title: l("Belleği çıkar", "Remove the memory"),
      how: [l("Yuvanın mandallarını dışa bastır. Modül yukarı kalkar. Düz çek. Bellek yuvalarına tıkla.", "Push the slot latches outward. The module lifts. Pull it straight up. Click the memory slots.")],
      targets: ramSlots(ctx.dimmSlots),
      install: rm("ram"),
      mistake: l("Modülü altın uçlarından tutmak: parmak yağı temas sorununa yol açar. Kenarlarından tut.", "Holding the module by the gold contacts: skin oil causes contact problems. Hold it by the edges."),
      wrong: () => null,
    },
    {
      id: "cpu",
      title: l("İşlemciyi çıkar", "Remove the CPU"),
      how: [l("Soket kolunu kancasından çıkar ve kaldır. İşlemciyi kenarlarından tutup düz kaldır. Sokete tıkla.", "Unhook the socket lever and lift it. Hold the CPU by its edges and lift it straight up. Click the socket.")],
      targets: ["socket"],
      install: rm("cpu"),
      mistake: l("Intel soketinde işlemciyi çıkardıktan sonra koruma kapağını tak. Açık soketin pimleri çok kolay bükülür.", "On an Intel socket, put the protective cover back after removing the CPU. Open socket pins bend very easily."),
      wrong: () => null,
    },
  );
  return out;
}

const GENERAL_WRONG = l("Bu adımda burası değil. Yanıp sönen yeşil alana bak.", "Not here for this step. Look at the blinking green area.");

/** Free mode: steps that must be done before a step (step ids). Steps of a PC without a card are ignored. */
export const NEEDS: Record<string, string[]> = {
  case: ["prep"], cpu: ["prep"], ram: ["prep"], m2: ["prep"],
  paste: ["cpu"], cooler: ["paste"], cpufan: ["cooler"],
  standoffs: ["case"], ioshield: ["case"], board: ["standoffs", "ioshield"], psu: ["case"],
  gpu: ["board"], power: ["board", "psu"], fpanel: ["board"], fans: ["case"], cables: ["power", "fpanel", "fans"],
  close: ["cpu", "ram", "m2", "cpufan", "board", "psu", "gpu", "power", "fpanel", "fans", "cables"],
  monitor: ["board", "gpu"], mains: ["psu", "power"], poweron: ["close", "monitor", "mains"],
};

/** Why a step waits for another (free mode), for the common cases. */
const WHY: Record<string, L> = {
  cooler: l("Soğutucu macunun üstüne oturur.", "The cooler sits on the paste."),
  paste: l("Macun işlemcinin kapağına sürülür.", "The paste goes on the CPU lid."),
  cpufan: l("Fan kablosu soğutucudan gelir.", "The fan cable comes from the cooler."),
  board: l("Anakart ayaklara ve arka panele oturur; ayak yoksa kartın arkası kasaya değer.", "The board sits on the standoffs and the I/O shield; without standoffs its back touches the case."),
  gpu: l("Ekran kartı kasadaki anakartın yuvasına takılır ve kasaya vidalanır.", "The card goes in the slot of the board in the case and is screwed to the case."),
  power: l("Kablolar güç kaynağından anakarta gider.", "The cables run from the power supply to the board."),
  close: l("Kapak kapanınca içeride iş yapılamaz.", "With the panel shut, no work can be done inside."),
  poweron: l("Açmadan önce kasa kapalı, monitör bağlı ve şalter açık olmalı.", "Before starting, the case is shut, the monitor connected and the switch on."),
};

/** Upgrade scenarios (PLAN §15 v0.22): start from a built PC, take some parts out, put the new ones in. No score. */
export interface Scenario {
  id: string;
  title: L;
  intro: L;
  /** Step ids in order: "-id" = a take-apart step, "id" = a build step. */
  steps: string[];
  /** Installs of the built PC to leave out at the start (e.g. no M.2 SSD yet). */
  without?: Install["part"][];
  needsGpu?: boolean;
}

export const SCENARIOS: Scenario[] = [
  {
    id: "gpu-swap", needsGpu: true, title: l("Ekran kartını değiştir", "Change the graphics card"),
    intro: l("Bu PC çalışıyor. Eski ekran kartını çıkar, yenisini tak, PC'yi yeniden aç.", "This PC works. Take the old graphics card out, fit the new one, start the PC again."),
    steps: ["-poweroff", "-monitor", "-case", "-gpu", "gpu", "close", "monitor", "mains", "poweron"],
  },
  {
    id: "m2-add", without: ["ssd"], title: l("M.2 SSD ekle (HDD'den SSD'ye)", "Add an M.2 SSD (HDD to SSD)"),
    intro: l("Bu PC'de M.2 SSD yok. Yuvaya bir SSD tak; sonra sistemi ona kur veya kopyala.", "This PC has no M.2 SSD. Fit one in the slot; then install or copy the system to it."),
    steps: ["-poweroff", "-monitor", "-case", "m2", "close", "monitor", "mains", "poweron"],
  },
  {
    id: "repaste", title: l("Termal macunu yenile", "Renew the thermal paste"),
    intro: l("İşlemci yükte çok ısınıyor. Soğutucuyu sök, eski macunu sil, yenisini sür.", "The CPU runs very hot under load. Remove the cooler, wipe the old paste, apply new paste."),
    steps: ["-poweroff", "-monitor", "-case", "-cpufan", "-cooler", "-paste", "paste", "cooler", "cpufan", "close", "monitor", "mains", "poweron"],
  },
];

export class Guide {
  readonly list: StepDef[];
  index = 0;
  private hit = new Set<string>();
  /** Free mode: steps done, and targets clicked per step. */
  readonly done = new Set<string>();
  private hits = new Map<string, Set<string>>();
  scenario: Scenario | null = null;

  constructor(ctx: GuideCtx, readonly mode: GuideMode = "build", scenario?: Scenario) {
    if (scenario) {
      // Take-apart steps keep their own confirm text inside a build-mode list.
      const rem = removalSteps(ctx), bld = steps(ctx);
      this.list = scenario.steps
        .map((id) => (id.startsWith("-") ? rem.find((s) => s.id === id.slice(1)) : bld.find((s) => s.id === id)))
        .filter((s): s is StepDef => !!s)
        .map((s) => (rem.includes(s) && s.confirm ? { ...s, confirmLabel: s.confirmLabel ?? l("Kapattım", "Done: switched off"), confirmMsg: s.confirmMsg ?? l("Tamam. Sistemde elektrik yok.", "Done. The system has no power.") } : s));
      this.scenario = scenario;
    } else this.list = mode === "remove" ? removalSteps(ctx) : steps(ctx);
  }

  get step(): StepDef | null {
    return this.mode === "free" ? null : (this.list[this.index] ?? null);
  }
  get finished() {
    return this.mode === "free" ? this.done.size === this.list.length : this.index >= this.list.length;
  }
  /** Free mode: steps whose needs are done and that are not done yet. */
  get open(): StepDef[] {
    const ids = new Set(this.list.map((s) => s.id));
    return this.list.filter((s) => !this.done.has(s.id) && (NEEDS[s.id] ?? []).every((n) => !ids.has(n) || this.done.has(n)) && (s.id === "close" || s.id === "poweron" || s.id === "monitor" || s.id === "mains" || !this.done.has("close") || !(NEEDS.close ?? []).includes(s.id)));
  }
  /** Targets of the current step (free mode: of all open steps) not yet clicked. */
  get pending(): string[] {
    if (this.mode === "free") return [...new Set(this.open.filter((s) => !s.confirm).flatMap((s) => s.targets.filter((t) => !this.hits.get(s.id)?.has(t))))];
    return this.step ? this.step.targets.filter((t) => !this.hit.has(t)) : [];
  }

  confirm(id?: string): ClickResult {
    if (this.mode === "free") {
      const s = this.open.find((x) => x.id === id && x.confirm);
      if (!s) return { kind: "ignored" };
      this.done.add(s.id);
      return { kind: "ok", msg: s.confirmMsg ?? l("Tamam.", "Done."), install: s.install(""), stepDone: true };
    }
    const s = this.step;
    if (!s?.confirm) return { kind: "ignored" };
    this.next();
    const msg = s.confirmMsg ?? (this.mode === "build" ? l("Tamam. Statik boşaldı.", "Done. The static charge is gone.") : l("Tamam. Sistemde elektrik yok.", "Done. The system has no power."));
    return { kind: "ok", msg, install: s.install(""), stepDone: true };
  }

  click(part: string): ClickResult {
    if (this.mode === "free") return this.freeClick(part);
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

  /** Free mode: the first open step that uses this place gets the click; a waiting step says what comes first. */
  private freeClick(part: string): ClickResult {
    const s = this.open.find((x) => !x.confirm && x.targets.includes(part) && !this.hits.get(x.id)?.has(part));
    if (s) {
      const h = this.hits.get(s.id) ?? new Set<string>();
      h.add(part);
      this.hits.set(s.id, h);
      const done = s.targets.every((t) => h.has(t));
      if (done) this.done.add(s.id);
      return { kind: "ok", msg: done ? l(`${s.title.tr}: tamam.`, `${s.title.en}: done.`) : l(`${s.title.tr}: bir yer daha var.`, `${s.title.en}: one more place.`), install: s.install(part), stepDone: done };
    }
    const waiting = this.list.find((x) => !this.done.has(x.id) && x.targets.includes(part));
    if (!waiting) return { kind: "wrong", msg: l(`${partName(part).tr}. Burada şimdi yapılacak iş yok.`, `${partName(part).en}. There is no work to do here now.`) };
    const ids = new Set(this.list.map((x) => x.id));
    const need = (NEEDS[waiting.id] ?? []).filter((n) => ids.has(n) && !this.done.has(n)).map((n) => this.list.find((x) => x.id === n)!.title);
    if (!need.length && this.done.has("close")) return { kind: "wrong", msg: l("Kapak kapalı. İçeride iş yapmak için önce yan kapağı aç.", "The panel is shut. Open the side panel first to work inside.") };
    const why = WHY[waiting.id];
    return {
      kind: "wrong",
      msg: l(`"${waiting.title.tr}" adımından önce: ${need.map((x) => x.tr).join(", ")}.${why ? " " + why.tr : ""}`, `Before "${waiting.title.en}": ${need.map((x) => x.en).join(", ")}.${why ? " " + why.en : ""}`),
    };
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
    panel: l("Kasanın cam yan kapağı", "Case glass side panel"),
    standoffs: l("Ayakçıklar (anakartı kasadan ayırır)", "Standoffs (keep the board off the case)"),
    ioslot: l("Arka G/Ç açıklığı (G/Ç kalkanı buraya girer)", "Rear I/O opening (the I/O shield goes here)"),
    tray: l("Anakart tablası", "Motherboard tray"),
    psubay: l("Güç kaynağı bölmesi", "Power supply bay"),
    "fan-front": l("Ön fan yeri (hava içeri)", "Front fan place (air in)"),
    "fan-rear": l("Arka fan yeri (hava dışarı)", "Rear fan place (air out)"),
    bay35: l("3,5\" disk kafesi", "3.5\" drive cage"),
    slots: l("Genişleme yuvası kapakları", "Expansion slot covers"),
    rear: l("Kasanın arka yüzü", "Back of the case"),
    front: l("Kasanın ön yüzü", "Front of the case"),
    case: l("Kasa", "Case"),
    gpuout: l("Ekran kartının görüntü çıkışları", "Graphics card display outputs"),
    powerbtn: l("Güç düğmesi", "Power button"),
    monitor: l("Monitör", "Monitor"),
    debugled: l("Hata ışıkları (CPU, DRAM, VGA, BOOT)", "Debug lights (CPU, DRAM, VGA, BOOT)"),
    motherboard: l("Anakart", "Motherboard"),
  };
  return names[base] ?? names[id] ?? l(id, id);
}
