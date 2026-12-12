// Course (PLAN §9), first slice. Each lesson: goal, steps, an "in real life" note, a part shown in 3D
// and an action that opens the part of the app where the lesson is practised. No quiz, no score (Kaan, 2026-12-09).
import type { L } from "../data/schema";
import type { Shot } from "../explore/view";

const l = (tr: string, en: string): L => ({ tr, en });

export type Action = "guide" | "bios" | "bench" | "lab" | "eras" | "none";

export interface Lesson {
  id: string;
  chapter: number;
  title: L;
  goal: L;
  steps: L[];
  real: L;
  reference?: {title:string;url:string};
  action: Action;
  /** Part shown in 3D in "Parts up close" (src/explore/models.ts). */
  show?: string;
  /** Watch: a camera tour of parts up close, shot by shot with captions. */
  tour?: Shot[];
  /** Watch: the guided build plays by itself from one step id to another (src/assembly/guide.ts). */
  build?: [from: string, to: string];
  /** Watch: the PC is built at once, then the take-apart guide plays from one step id to another. */
  unbuild?: [from: string, to: string];
  /** Watch: a fault of the fault lab, built and powered on in the scene (src/lab/faults.ts). */
  fault?: string;
}

const sh = (m: string, cap: L, o: Partial<Shot> = {}): Shot => ({ m, cap, ...o });

export const CHAPTERS: Record<number, L> = {
  1: l("PC neden bu parçalardan oluşur", "Why a PC is made of these parts"),
  2: l("Parça seçimi", "Choosing parts"),
  3: l("Rehberli kurulum", "Guided build"),
  4: l("Kablolar ve bağlantılar", "Cables and connections"),
  5: l("İlk açılış ve BIOS", "First boot and BIOS"),
  6: l("İşletim sistemi ve sürücüler", "Operating system and drivers"),
  7: l("Benchmark, darboğaz ve sıcaklık", "Benchmarks, bottlenecks and temperature"),
  8: l("Arıza bulma", "Troubleshooting"),
  9: l("Yükseltme ve sökme", "Upgrades and taking apart"),
  10: l("Dönemler: 20 yılda ne değişti", "Eras: what changed in 20 years"),
};

const RAW: Lesson[] = [
  // ---------------------------------------------------------------- 1. Why a PC is made of these parts
  {
    id: "c1-parts", show: "board", chapter: 1, title: l("Beş ana parça", "The five main parts"),
    goal: l("İşlemci, bellek, depolama, ekran kartı ve güç kaynağının görevini söyleyebilmek.", "Say what the CPU, memory, storage, graphics card and power supply do."),
    steps: [
      l("İşlemci (CPU) komutları çalıştırır.", "The CPU runs the instructions."),
      l("Bellek (RAM) çalışan işin verisini tutar; elektrik kesilince silinir.", "Memory (RAM) holds the data of the running work; it is erased when power goes off."),
      l("Depolama (SSD) dosyaları kalıcı tutar.", "Storage (SSD) keeps files permanently."),
      l("Ekran kartı (GPU) görüntüyü hesaplar.", "The graphics card (GPU) computes the picture."),
      l("Güç kaynağı (PSU) prizdeki elektriği parçaların gerilimlerine çevirir.", "The power supply (PSU) turns mains power into the voltages the parts use."),
    ],
    real: l("Anakart hepsini birbirine bağlar; kendisi hesap yapmaz.", "The motherboard connects them all; it does not compute itself."),
    action: "none",
    tour: [
      sh("board", l("Bu anakart. Bütün parçalar buna takılır ve onun üstündeki yollarla konuşur.", "This is the motherboard. Every part fits on it and talks through its traces."), { work: true }),
      sh("board", l("İşlemci sokete oturur. Komutları işlemci çalıştırır.", "The CPU sits in the socket. The CPU runs the instructions."), { sel: "socket" }),
      sh("board", l("Bellek modülleri bu yuvalara girer. Çalışan işin verisi burada durur.", "Memory modules go in these slots. The data of the running work stays here."), { sel: "dimm" }),
      sh("board", l("M.2 SSD bu yuvaya yatar. Dosyalar elektrik kesilince de burada kalır.", "The M.2 SSD lies in this slot. Files stay here when power goes off."), { sel: "m2" }),
      sh("board", l("Ekran kartı uzun PCIe yuvasına takılır. Görüntüyü o hesaplar.", "The graphics card goes in the long PCIe slot. It computes the picture."), { sel: "pcie" }),
      sh("board", l("Güç kaynağının kabloları 24 pin ve EPS girişlerine bağlanır.", "The power supply's cables connect to the 24-pin and EPS inputs."), { sel: "atx24" }),
      sh("psu", l("Güç kaynağı prizdeki alternatif akımı 12 V, 5 V ve 3,3 V doğru akıma çevirir.", "The power supply turns mains AC into 12 V, 5 V and 3.3 V DC."), { work: true }),
    ],
  },
  {
    id: "c1-cpu", show: "cpu", chapter: 1, title: l("İşlemcinin içi", "Inside the CPU"),
    goal: l("İşlemcinin katmanlarını ve her birinin görevini görebilmek.", "See the CPU's layers and what each one does."),
    steps: [
      l("Üstteki metal kapak ısıyı yayar.", "The metal lid on top spreads the heat."),
      l("Kapağın altında çekirdek yongaları komutları çalıştırır.", "Under the lid, the core chips run the instructions."),
      l("Giriş-çıkış bölümü belleğe ve PCIe'ye bağlantıyı yönetir.", "The I/O part manages the links to memory and PCIe."),
      l("Alttaki temas noktaları sokete oturur.", "The contacts underneath sit on the socket."),
    ],
    real: l("Bazı işlemcilerde çekirdekler ve giriş-çıkış bölümü ayrı yongalardır (ör. birçok Ryzen); bazılarında tek yongadadır.", "In some CPUs the cores and the I/O part are separate chips (e.g. many Ryzen models); in others they are one chip."),
    action: "none",
    tour: [
      sh("cpu", l("Dışarıdan yalnız metal kapak görünür. Kapak ısıyı yongalardan soğutucuya yayar.", "From outside you see only the metal lid. The lid spreads heat from the chips to the cooler."), { sel: "ihs" }),
      sh("cpu", l("Kapağı kaldıralım. Altında çekirdek yongaları var; komutlar burada çalışır.", "Let us lift the lid. Under it are the core chips; the instructions run here."), { ex: true, sel: "cores" }),
      sh("cpu", l("Giriş-çıkış yongası çekirdekleri belleğe, PCIe'ye ve USB'ye bağlar.", "The I/O chip connects the cores to memory, PCIe and USB."), { ex: true, sel: "io" }),
      sh("cpu", l("Alt taban yongaları temas noktalarına bağlayan ince bir devre kartıdır.", "The substrate is a thin circuit board that connects the chips to the contacts."), { ex: true, sel: "sub" }),
      sh("cpu", l("Altta yüzlerce temas noktası var. AM5 ve LGA1700'de pinler işlemcide değil, sokettedir.", "Underneath there are hundreds of contacts. On AM5 and LGA1700 the pins are in the socket, not on the CPU."), { sel: "pads", turn: 160 }),
      sh("cpu", l("Çalışırken: veri bellekten gelir, çekirdekte işlenir, sonuç geri yazılır.", "Working: data comes from memory, the cores process it, the result is written back."), { work: true }),
    ],
  },
  {
    id: "c1-ram", show: "ram", chapter: 1, title: l("Bellek modülü", "The memory module"),
    goal: l("Bellek modülünün yongalarını ve çentiğin görevini görebilmek.", "See the chips of a memory module and what the notch does."),
    steps: [
      l("Bellek yongaları veriyi tutar; elektrik gidince veri silinir.", "Memory chips hold the data; it is erased when power goes."),
      l("SPD yongası modülün hız profillerini saklar.", "The SPD chip stores the module's speed profiles."),
      l("Çentik yanlış türde veya ters takmayı engeller.", "The notch stops a wrong type or a reversed fit."),
    ],
    real: l("DDR4 ve DDR5 çentikleri farklı yerdedir: DDR5 modül DDR4 yuvasına girmez.", "DDR4 and DDR5 notches are in different places: a DDR5 module does not fit a DDR4 slot."),
    action: "none",
    tour: [
      sh("ram", l("Bir DDR5 bellek modülü. Isı dağıtıcı yongaların üstünü örter.", "A DDR5 memory module. The heat spreader covers the chips."), { sel: "spreader" }),
      sh("ram", l("Isı dağıtıcıyı ayıralım. Altında bellek yongaları var; veri burada durur.", "Let us take the spreader off. Under it are the memory chips; the data stays here."), { ex: true, sel: "chips" }),
      sh("ram", l("SPD yongası hız ve gecikme profillerini (JEDEC, XMP veya EXPO) saklar. BIOS bunu açılışta okur.", "The SPD chip stores the speed and timing profiles (JEDEC, XMP or EXPO). The BIOS reads it at start-up."), { ex: true, sel: "spd" }),
      sh("ram", l("DDR5'te güç yongası (PMIC) modülün üstündedir. DDR4'te bu iş anakartta yapılır.", "On DDR5 the power chip (PMIC) is on the module. On DDR4 the board does this job."), { ex: true, sel: "pmic" }),
      sh("ram", l("Altın uçlar yuvaya girer. Çentik modülün yalnız doğru yönde girmesini sağlar.", "The gold fingers go in the slot. The notch lets the module go in only the right way."), { sel: "edge" }),
      sh("ram", l("Çalışırken veri yongalar ile işlemci arasında sürekli gidip gelir.", "Working, data moves all the time between the chips and the CPU."), { work: true }),
    ],
  },
  {
    id: "c1-storage", show: "ssd", chapter: 1, title: l("Depolama: SSD ve HDD", "Storage: SSD and HDD"),
    goal: l("SSD ile HDD'nin veriyi nasıl sakladığını ve neden hız farkı olduğunu görebilmek.", "See how an SSD and an HDD store data and why their speeds differ."),
    steps: [
      l("SSD veriyi NAND flaş yongalarında saklar; hareketli parçası yoktur.", "An SSD stores data in NAND flash chips; it has no moving parts."),
      l("HDD veriyi dönen manyetik plaklarda saklar.", "An HDD stores data on spinning magnetic platters."),
      l("HDD'de kafa doğru yere gidene kadar beklenir; SSD'de bu bekleme yoktur.", "On an HDD you wait for the head to reach the right place; an SSD has no such wait."),
    ],
    real: l("İşletim sistemi ve oyunlar SSD'de hızlı açılır. Büyük arşiv için HDD hâlâ ucuzdur.", "The operating system and games open fast from an SSD. For a large archive, an HDD is still cheap."),
    action: "none",
    tour: [
      sh("ssd", l("Bir M.2 NVMe SSD. Hareketli parçası yoktur.", "An M.2 NVMe SSD. It has no moving parts."), {}),
      sh("ssd", l("NAND flaş yongaları veriyi kalıcı tutar.", "The NAND flash chips keep the data permanently."), { sel: "nand" }),
      sh("ssd", l("Denetleyici veriyi yongalara dağıtır ve yıpranmayı eşitler.", "The controller spreads the data over the chips and evens out wear."), { sel: "ctrl" }),
      sh("ssd", l("DRAM önbellek verinin nerede olduğunu gösteren tabloyu tutar. DRAM'siz bazı modeller bunun için sistem belleğini (HMB) kullanır.", "The DRAM cache holds the table of where the data is. Some DRAM-less models use system memory (HMB) for it."), { sel: "dram" }),
      sh("hdd", l("Bir 3,5 inç HDD. Plaklar dakikada binlerce kez döner.", "A 3.5-inch HDD. The platters turn thousands of times a minute."), { work: true }),
      sh("hdd", l("Kol, kafayı doğru izin üstüne getirir. Bu mekanik hareket her okumada zaman alır.", "The arm brings the head over the right track. This movement takes time on every read."), { work: true, sel: "arm" }),
      sh("satassd", l("2,5 inç SATA SSD de NAND kullanır, ama SATA bağlantısı yaklaşık 600 MB/s ile sınırlıdır.", "A 2.5-inch SATA SSD also uses NAND, but the SATA link is limited to about 600 MB/s."), { sel: "conn" }),
    ],
  },
  {
    id: "c1-gpu", show: "gpu", chapter: 1, title: l("Ekran kartı", "The graphics card"),
    goal: l("Ekran kartının bölümlerini ve görüntünün nasıl oluştuğunu görebilmek.", "See the parts of a graphics card and how the picture is made."),
    steps: [
      l("Grafik işlemcisi binlerce küçük hesabı aynı anda yapar.", "The graphics processor does thousands of small sums at once."),
      l("Ekran belleği (VRAM) dokuları ve kareleri tutar.", "Video memory (VRAM) holds textures and frames."),
      l("Bitmiş kare görüntü çıkışından monitöre gider.", "The finished frame goes from a display output to the monitor."),
    ],
    real: l("Monitör kablosu ekran kartına takılır. Anakarttaki çıkış yalnız işlemcinin grafik birimi varsa çalışır.", "The monitor cable goes into the graphics card. The board's output works only if the CPU has graphics."),
    action: "none",
    tour: [
      sh("gpu", l("Bir ekran kartı. Soğutucu ve fanlar kartın çoğunu örter.", "A graphics card. The cooler and fans cover most of the card."), {}),
      sh("gpu", l("Soğutucuyu ayıralım. Ortada grafik işlemcisi (GPU) var.", "Let us take the cooler off. In the middle is the graphics processor (GPU)."), { ex: true, sel: "gpu" }),
      sh("gpu", l("Çevresindeki yongalar ekran belleği (VRAM). Dokular ve kareler burada.", "The chips around it are video memory (VRAM). Textures and frames are here."), { ex: true, sel: "vram" }),
      sh("gpu", l("Güç düzenleyici (VRM) 12 V'u grafik işlemcisinin düşük gerilimine çevirir.", "The power stage (VRM) turns 12 V into the graphics processor's low voltage."), { ex: true, sel: "vrm" }),
      sh("gpu", l("Ek güç girişi: güçlü kartlar PCIe yuvasının verdiği 75 W'tan fazlasını ister.", "Extra power input: strong cards need more than the 75 W the PCIe slot gives."), { sel: "plug" }),
      sh("gpu", l("Görüntü çıkışları: HDMI ve DisplayPort. Monitör kablosu buraya takılır.", "Display outputs: HDMI and DisplayPort. The monitor cable goes here."), { sel: "io", turn: -50 }),
      sh("gpu", l("Çalışırken: veri PCIe'den gelir, GPU kareyi hesaplar, kare çıkıştan monitöre gider.", "Working: data comes over PCIe, the GPU computes the frame, the frame leaves through an output."), { work: true }),
    ],
  },
  {
    id: "c1-psu", show: "psu", chapter: 1, title: l("Güç kaynağının içi", "Inside the power supply"),
    goal: l("Güç kaynağının elektriği nasıl çevirdiğini görebilmek.", "See how the power supply converts electricity."),
    steps: [
      l("Prizden alternatif akım girer (Türkiye'de 230 V).", "AC comes in from the wall (230 V in Türkiye)."),
      l("Doğrultulur, yüksek frekansta anahtarlanır ve transformatörle düşürülür.", "It is rectified, switched at high frequency and stepped down by a transformer."),
      l("Çıkışta 12 V, 5 V ve 3,3 V doğru akım olur.", "At the output there is 12 V, 5 V and 3.3 V DC."),
    ],
    real: l("Güç kaynağını açmayın. Büyük kondansatör fiş çekildikten sonra da tehlikeli yük taşıyabilir.", "Do not open a power supply. The large capacitor can hold a dangerous charge after the plug is out."),
    action: "none",
    tour: [
      sh("psu", l("Bir ATX güç kaynağı. Arkada priz girişi ve şalter var.", "An ATX power supply. At the back are the mains input and the switch."), { sel: "ac" }),
      sh("psu", l("Kapağı ayıralım. Büyük kondansatör doğrultulmuş yüksek gerilimi depolar.", "Let us take the cover off. The large capacitor stores the rectified high voltage."), { ex: true, sel: "cap" }),
      sh("psu", l("Transformatör gerilimi düşürür ve çıkışı prizden yalıtır.", "The transformer steps the voltage down and isolates the output from the mains."), { ex: true, sel: "trafo" }),
      sh("psu", l("Yarı iletken anahtarlar ısınır. Soğutucular bu ısıyı alır.", "The semiconductor switches get hot. The heatsinks take this heat."), { ex: true, sel: "sinks" }),
      sh("psu", l("Modüler girişler: yalnız gereken kabloları takarsınız.", "Modular sockets: you plug in only the cables you need."), { sel: "modular", turn: 180 }),
      sh("psu", l("Çalışırken: enerji prizden girer, çevrilir ve kablolarla parçalara gider.", "Working: energy comes from the wall, is converted and goes to the parts through cables."), { work: true }),
    ],
  },
  // ---------------------------------------------------------------- 2. Choosing parts
  {
    id: "c2-socket", show: "cpu", chapter: 2, title: l("Soket ve yonga seti", "Socket and chipset"),
    goal: l("İşlemci ile anakartın uyumunu iki adımda kontrol edebilmek.", "Check CPU and motherboard compatibility in two steps."),
    steps: [
      l("İşlemcinin soketini bulun (ör. AM5, LGA1700).", "Find the CPU's socket (e.g. AM5, LGA1700)."),
      l("Anakartın soketi aynı olmalı.", "The board's socket must be the same."),
      l("Yonga setinin o işlemci neslini desteklediğini kontrol edin.", "Check that the chipset supports that CPU generation."),
      l("Destek \"BIOS güncellemesi gerekir\" ise kartın BIOS Flashback özelliği olup olmadığına bakın.", "If support says \"BIOS update needed\", check that the board has BIOS Flashback."),
    ],
    real: l("Aynı soket her işlemciyi garanti etmez. Uyumluluk panelindeki sarı uyarılar bu durumu gösterir.", "The same socket does not guarantee every CPU. The yellow warnings in the compatibility panel show this case."),
    action: "bios",
    tour: [
      sh("cpu", l("İşlemcinin altındaki temas düzeni sokete özeldir.", "The contact layout under the CPU is specific to the socket."), { sel: "pads", turn: 160 }),
      sh("board", l("Anakartın soketi aynı düzende olmalı. Başka soketin işlemcisi oturmaz.", "The board's socket must have the same layout. A CPU for another socket does not fit."), { sel: "socket" }),
      sh("board", l("Yonga seti hangi işlemci nesillerinin ve özelliklerin destekleneceğini belirler.", "The chipset sets which CPU generations and features are supported."), { sel: "chipset" }),
      sh("board", l("Yeni bir işlemci için BIOS güncellemesi gerekebilir. BIOS bu yongada saklanır.", "A new CPU can need a BIOS update. The BIOS is stored in this chip."), { sel: "cmos" }),
    ],
  },
  {
    id: "c2-psu", show: "psu", chapter: 2, title: l("Güç kaynağını boyutlamak", "Sizing the power supply"),
    goal: l("Tepe gücü bulup uygun güç kaynağını seçebilmek.", "Find peak power and pick a suitable power supply."),
    steps: [
      l("İşlemcinin kısa süreli güç sınırını alın (yoksa TDP).", "Take the CPU's short-term power limit (TDP if missing)."),
      l("Ekran kartının kart gücünü ekleyin.", "Add the graphics card's board power."),
      l("Geri kalan sistem için pay ekleyin.", "Add a margin for the rest of the system."),
      l("Toplamın üstünde pay bırakın; kablo sayısını da kontrol edin.", "Leave headroom above the total; check the cable count too."),
    ],
    real: l("Güç yetse bile kablo eksikse kart çalışmaz. 8 pin PCIe kablosu 150 W taşır.", "Even with enough watts, a missing cable stops the card. An 8-pin PCIe cable carries 150 W."),
    action: "none",
    tour: [
      sh("psu", l("Güç kaynağının etiketindeki değer, sürekli verebileceği en yüksek güçtür.", "The value on the label is the highest power the unit can give all the time."), {}),
      sh("gpu", l("Ekran kartı çoğu zaman en çok güç çeken parçadır. Güç girişlerinin sayısına bakın.", "The graphics card is often the part that draws the most. Look at how many power inputs it has."), { sel: "plug" }),
      sh("board", l("İşlemci gücü EPS girişinden gelir. Güçlü işlemciler kısa sürede TDP'nin üstüne çıkar.", "CPU power comes through the EPS input. Strong CPUs go above their TDP for short times."), { sel: "eps" }),
      sh("psu", l("Modüler girişlerin sayısı, kaç PCIe kablosu takabileceğinizi gösterir.", "The number of modular sockets shows how many PCIe cables you can plug in."), { sel: "modular", turn: 180 }),
    ],
  },
  // ---------------------------------------------------------------- 3. Guided build
  {
    id: "c3-prep", chapter: 3, title: l("Hazırlık ve kasayı açmak", "Getting ready and opening the case"),
    goal: l("Statik elektriğe karşı önlem alıp kasayı açabilmek.", "Guard against static and open the case."),
    steps: [
      l("Sert, düz bir masada çalışın.", "Work on a hard, flat table."),
      l("Kasanın metal bir yerine dokunun.", "Touch a bare metal part of the case."),
      l("Yan kapağın vidalarını sökün ve kapağı kaldırın.", "Remove the side panel screws and lift the panel."),
    ],
    real: l("Cam kapağı yumuşak bir yere dik koyun. Cam düşerse kırılabilir.", "Stand the glass panel on a soft surface. Glass can break if it falls."),
    action: "guide",
    build: ["prep", "case"],
    tour: [
      sh("case", l("Bir orta kule kasa. Cam kapak arkadaki vidalarla tutulur.", "A mid-tower case. The glass panel is held by screws at the back."), { sel: "glass" }),
      sh("case", l("Kapağı kaldıralım: anakart sarı ayakçıklı tepsiye vidalanacak.", "Let us lift the panel: the board will screw onto the tray with the brass standoffs."), { ex: true, sel: "tray" }),
      sh("case", l("Güç kaynağı altta, örtünün içinde durur.", "The power supply sits at the bottom, inside the cover."), { ex: true, sel: "shroud" }),
      sh("case", l("Arkada G/Ç açıklığı ve yuva kapakları var; ekran kartı için kapak sökülür.", "At the back are the I/O opening and the slot covers; a cover comes off for the graphics card."), { sel: "rear", turn: 150 }),
    ],
  },
  {
    id: "c3-cpu", show: "cpu", chapter: 3, title: l("İşlemciyi soketlemek", "Seating the CPU"),
    goal: l("İşlemciyi soketin üçgen işaretine göre baskı uygulamadan yerleştirebilmek.", "Place the CPU by the socket's triangle mark without force."),
    steps: [
      l("Soketin kolunu kaldırın.", "Lift the socket lever."),
      l("İşlemcinin köşesindeki üçgeni soketin üçgeniyle hizalayın.", "Line up the triangle on the CPU's corner with the socket's triangle."),
      l("İşlemciyi düz bırakın; bastırmayın.", "Drop the CPU straight in; do not press."),
      l("Kolu indirin.", "Lower the lever."),
    ],
    real: l("Soketteki pinler çok incedir. Eğik düşen işlemci pinleri bükebilir.", "The socket pins are very thin. A CPU that drops at an angle can bend them."),
    action: "guide",
    build: ["cpu", "cpu"],
    tour: [
      sh("cpu", l("Köşedeki üçgen işareti yönü gösterir.", "The triangle in the corner shows the direction."), { sel: "ihs" }),
      sh("board", l("Soketin bir köşesinde de aynı işaret var. İki işaret aynı köşeye gelir.", "One corner of the socket has the same mark. Both marks go to the same corner."), { sel: "socket" }),
    ],
  },
  {
    id: "c3-ram", show: "ram", chapter: 3, title: l("Bellek doğru yuvaya", "Memory in the right slots"),
    goal: l("İki modülü çift kanal yuvalarına takabilmek.", "Fit two modules in the dual-channel slots."),
    steps: [
      l("Kılavuzda çift kanal için önerilen yuvaları bulun (çoğu kartta A2 ve B2).", "Find the slots the manual gives for dual channel (A2 and B2 on most boards)."),
      l("Mandalları açın.", "Open the latches."),
      l("Çentiği hizalayın ve iki ucuna eşit bastırın.", "Line up the notch and press both ends evenly."),
      l("Tık sesini duyun; mandal kendiliğinden kapanır.", "Hear the click; the latch closes by itself."),
    ],
    real: l("Yan yana iki yuva çoğu kartta aynı kanaldır: bant genişliği yarıya iner.", "On most boards two neighbouring slots share a channel: bandwidth halves."),
    action: "guide",
    build: ["ram", "ram"],
    tour: [
      sh("ram", l("Çentik modülün ortasında değil: modül yalnız bir yönde girer.", "The notch is not in the middle: the module goes in only one way."), { sel: "edge" }),
      sh("board", l("Dört yuvalı kartta çift kanal için ikinci ve dördüncü yuva kullanılır (A2, B2).", "On a four-slot board, dual channel uses the second and fourth slots (A2, B2)."), { sel: "dimm" }),
    ],
  },
  {
    id: "c3-m2", show: "ssd", chapter: 3, title: l("M.2 SSD takmak", "Fitting an M.2 SSD"),
    goal: l("M.2 SSD'yi açılı sokup vidayla sabitleyebilmek.", "Insert an M.2 SSD at an angle and fix it with the screw."),
    steps: [
      l("Yuvanın soğutucusu varsa sökün; alttaki koruma bandını çıkarın.", "If the slot has a heatsink, remove it; peel the film under it."),
      l("SSD'yi yaklaşık 30° açıyla yuvaya sokun.", "Insert the SSD into the slot at about 30°."),
      l("Ucunu bastırıp vidayla veya mandalla sabitleyin.", "Press the end down and fix it with the screw or latch."),
    ],
    real: l("Birinci M.2 yuvası genellikle doğrudan işlemciye bağlıdır ve en hızlısıdır.", "The first M.2 slot is usually wired straight to the CPU and is the fastest."),
    action: "guide",
    build: ["m2", "m2"],
    tour: [
      sh("ssd", l("Bağlantı ucundaki çentik yuvadaki çıkıntıya oturur.", "The notch at the connector end fits the key in the slot."), { sel: "conn" }),
      sh("ssd", l("Öbür uçtaki yarım daire vida yuvasıdır. SSD buradan sabitlenir.", "The half circle at the other end is the screw notch. The SSD is fixed here."), { sel: "screw" }),
    ],
  },
  {
    id: "c3-cooler", show: "paste", chapter: 3, title: l("Termal macun ve soğutucu", "Thermal paste and the cooler"),
    goal: l("Doğru miktarda macun sürüp soğutucuyu eşit sıkabilmek.", "Apply the right amount of paste and tighten the cooler evenly."),
    steps: [
      l("İşlemcinin ortasına bezelye büyüklüğünde macun koyun.", "Put a pea-sized dot of paste in the middle of the CPU."),
      l("Soğutucunun tabanındaki koruyucu bandı çıkarın.", "Peel the protective film off the cooler base."),
      l("Soğutucuyu düz indirin; vidaları çapraz sırayla sıkın.", "Lower the cooler straight; tighten the screws in a cross pattern."),
      l("Fan kablosunu CPU_FAN girişine takın.", "Plug the fan cable into the CPU_FAN header."),
    ],
    real: l("Bant çıkarılmadan takılan soğutucu ısıyı iletmez. İşlemci birkaç saniyede ısınır ve yavaşlar.", "A cooler fitted with its film on does not pass heat. The CPU heats up in seconds and slows down."),
    action: "guide",
    build: ["paste", "cpufan"],
    tour: [
      sh("paste", l("Macun işlemci kapağının ortasına konur.", "The paste goes in the middle of the CPU lid."), { sel: "paste" }),
      sh("paste", l("Soğutucu inince basınç macunu kenarlara doğru yayar.", "When the cooler comes down, the pressure spreads the paste to the edges."), { work: true }),
      sh("paste", l("Büyütülmüş kesit: iki metal yüzey arasında küçük boşluklar var. Macun bu boşlukları doldurur.", "Magnified cut: there are tiny gaps between the two metal faces. The paste fills them."), { work: true, sel: "gaps" }),
      sh("air", l("Isı boruları ısıyı tabandan kanatlara taşır. Fan bu ısıyı havaya verir.", "Heat pipes carry the heat from the base to the fins. The fan sends it into the air."), { work: true, sel: "pipes" }),
    ],
  },
  {
    id: "c3-board", show: "board", chapter: 3, title: l("Anakartı kasaya almak", "Putting the board in the case"),
    goal: l("Ayakları, arka paneli ve anakartı doğru sırayla takabilmek.", "Fit the standoffs, the I/O shield and the board in the right order."),
    steps: [
      l("Ayakların anakart deliklerinin altında olduğunu kontrol edin.", "Check that the standoffs are under the board's holes."),
      l("Arka panel plakasını içeriden yerine bastırın.", "Press the I/O shield into place from the inside."),
      l("Anakartı açılı indirip bağlantıları plakaya hizalayın.", "Lower the board at an angle and line the ports up with the shield."),
      l("Vidaları çapraz sırayla takın.", "Fit the screws in a cross pattern."),
    ],
    real: l("Deliğin altında olmayan bir ayak anakartın arkasına değer ve kısa devre yapabilir.", "A standoff that is not under a hole touches the back of the board and can short it."),
    action: "guide",
    build: ["standoffs", "board"],
  },
  {
    id: "c3-psu-gpu", show: "gpu", chapter: 3, title: l("Güç kaynağı ve ekran kartı", "Power supply and graphics card"),
    goal: l("Güç kaynağını yerleştirip ekran kartını üst PCIe yuvasına takabilmek.", "Place the power supply and fit the graphics card in the top PCIe slot."),
    steps: [
      l("Güç kaynağını fanı havalandırma deliğine bakacak biçimde yerleştirin.", "Place the power supply with its fan facing the vent."),
      l("Arkadan dört vidayla sabitleyin.", "Fix it with four screws at the back."),
      l("Ekran kartının yuvasının önündeki iki arka kapağı sökün.", "Remove the two slot covers in front of the card's slot."),
      l("Kartı üst PCIe x16 yuvasına tık sesi gelene kadar bastırın ve vidalayın.", "Press the card into the top PCIe x16 slot until it clicks, then screw it in."),
    ],
    real: l("Üst x16 yuvası genellikle doğrudan işlemciye bağlıdır. Alttaki uzun yuvalar daha az hat taşıyabilir.", "The top x16 slot is usually wired to the CPU. Lower long slots can carry fewer lanes."),
    action: "guide",
    build: ["psu", "gpu"],
  },
  {
    id: "c3-close", chapter: 3, title: l("Kapak, monitör ve ilk açılış", "Panel, monitor and first start"),
    goal: l("Kasayı kapatıp monitörü doğru çıkışa bağlayabilmek ve ilk açılışı izleyebilmek.", "Close the case, connect the monitor to the right output and watch the first start."),
    steps: [
      l("Yan kapağı takın.", "Fit the side panel."),
      l("Monitör kablosunu ekran kartının çıkışına takın.", "Plug the monitor cable into the graphics card's output."),
      l("Güç kaynağının şalterini açın.", "Switch on the power supply."),
      l("Güç düğmesine basın ve hata ayıklama ışıklarını izleyin.", "Press the power button and watch the debug lights."),
    ],
    real: l("İlk açılış bellek eğitimi yüzünden uzun sürebilir. Ekran birkaç dakika gelmezse bekleyin.", "The first start can take long because of memory training. If the screen stays blank for a few minutes, wait."),
    action: "guide",
    build: ["close", "poweron"],
  },
  // ---------------------------------------------------------------- 4. Cables and connections
  {
    id: "c4-power", show: "board", chapter: 4, title: l("Güç kabloları", "Power cables"),
    goal: l("24 pin, EPS ve PCIe güç kablolarını ayırt edip takabilmek.", "Tell the 24-pin, EPS and PCIe power cables apart and plug them in."),
    steps: [
      l("24 pin kabloyu anakartın sağ kenarındaki girişe takın.", "Plug the 24-pin cable into the input on the board's right edge."),
      l("EPS 8 pin kabloyu sol üst köşedeki girişe takın.", "Plug the EPS 8-pin cable into the input at the top left corner."),
      l("PCIe kablolarını ekran kartının güç girişine takın.", "Plug the PCIe cables into the graphics card's power input."),
      l("Her fişte tık sesini duyun.", "Hear the click on each plug."),
    ],
    real: l("EPS ve PCIe 8 pin fişler benzer görünür ama farklı kodludur. Zorlamayın: fişin üstündeki yazıyı okuyun.", "EPS and PCIe 8-pin plugs look alike but are keyed differently. Do not force them: read the label on the plug."),
    action: "guide",
    build: ["power", "power"],
    tour: [
      sh("cables", l("Önce fişleri tanıyalım. En büyüğü 24 pin ana güç fişi.", "First, meet the plugs. The biggest is the 24-pin main power plug."), { sel: "atx24" }),
      sh("cables", l("EPS 8 pin işlemci içindir; kablosunda \"CPU\" yazar ve 4+4 ayrılır.", "The EPS 8-pin is for the CPU; its cable says \"CPU\" and it splits as 4+4."), { sel: "eps" }),
      sh("cables", l("PCIe 6+2 pin ekran kartı içindir. Benzer görünür, ama EPS'nin yerine girmez.", "The PCIe 6+2-pin is for the graphics card. It looks similar, but it does not fit in place of the EPS."), { sel: "pcie8" }),
      sh("cables", l("12V-2x6: güçlü kartlar için tek fiş; dört küçük algılama pini vardır.", "12V-2x6: one plug for strong cards; it has four small sense pins."), { sel: "h12v2x6" }),
      sh("board", l("24 pin ana güç girişi: anakartın kendisi ve yuvalar buradan beslenir.", "The 24-pin main power input: the board itself and its slots are fed here."), { sel: "atx24" }),
      sh("board", l("EPS 8 pin: işlemcinin güç devresi buradan beslenir.", "EPS 8-pin: the CPU's power stage is fed here."), { sel: "eps" }),
      sh("board", l("Güç devresi (VRM) 12 V'u işlemcinin istediği yaklaşık 1–1,4 V'a çevirir.", "The power stage (VRM) turns 12 V into the roughly 1–1.4 V the CPU wants."), { sel: "vrm", work: true }),
      sh("gpu", l("Ekran kartının güç girişi. Kartın istediği sayıda kablo takılır.", "The graphics card's power input. Plug in as many cables as the card asks for."), { sel: "plug" }),
    ],
  },
  {
    id: "c4-fpanel", show: "fpanel", chapter: 4, title: l("Ön panel pinleri", "Front panel pins"),
    goal: l("Güç düğmesi, reset ve LED kablolarını doğru pinlere takabilmek.", "Plug the power button, reset and LED wires into the right pins."),
    steps: [
      l("Anakart kılavuzunda ön panel şemasını bulun.", "Find the front panel diagram in the board manual."),
      l("LED kablolarında artı (+) ucu şemadaki artı pine takın.", "On LED wires, put the plus (+) end on the plus pin of the diagram."),
      l("Düğme kablolarında yön önemli değildir.", "On button wires the direction does not matter."),
    ],
    real: l("LED ters takılırsa yalnız ışık yanmaz; bir şey bozulmaz. Güç düğmesi kablosu takılmazsa PC hiç açılmaz.", "A reversed LED only stays dark; nothing breaks. Without the power switch wire the PC does not start at all."),
    action: "guide",
    build: ["fpanel", "fpanel"],
    tour: [
      sh("fpanel", l("Ön panel başlığı: iki sıra pin. Bir yer boştur; bu boşluk yönü gösterir.", "The front panel header: two rows of pins. One place is empty; this gap shows the direction."), { sel: "pins" }),
      sh("fpanel", l("Güç düğmesi iki pini kısa süre birleştirir. Anakart bunu açma komutu olarak okur.", "The power button joins two pins for a moment. The board reads this as the start command."), { sel: "pwr", work: true }),
      sh("fpanel", l("Güç LED'i ve disk LED'i: artı uçları şemadaki artı pine.", "Power LED and disk LED: their plus ends go on the plus pins."), { sel: "pled", work: true }),
      sh("fpanel", l("Kablolar kasanın önündeki düğmelere ve ışıklara gider.", "The wires go to the buttons and lights on the front of the case."), { sel: "case", work: true }),
    ],
  },
  {
    id: "c4-fans", show: "casefan", chapter: 4, title: l("Fanlar ve hava akışı", "Fans and airflow"),
    goal: l("Fanları doğru yöne takıp kasada hava yolu kurabilmek.", "Fit fans the right way round and make an air path through the case."),
    steps: [
      l("Önden emen, arkadan atan fanlar takın.", "Fit fans that pull in at the front and push out at the back."),
      l("Fanın kenarındaki oklara bakın: biri hava yönünü, biri dönüş yönünü gösterir.", "Look at the arrows on the fan's side: one shows airflow, one shows rotation."),
      l("Kabloları SYS_FAN girişlerine takın.", "Plug the cables into the SYS_FAN headers."),
    ],
    real: l("Çoğu fanda çerçevenin kollu tarafı hava çıkışıdır. Etiket genellikle bu taraftadır.", "On most fans the side with the frame struts is the air outlet. The label is usually on this side."),
    action: "guide",
    build: ["fans", "fans"],
    tour: [
      sh("casefan", l("Bir kasa fanı. Kollar motoru çerçeveye bağlar; bu taraf hava çıkışıdır.", "A case fan. The struts hold the motor in the frame; this side is the air outlet."), { sel: "motor" }),
      sh("casefan", l("Kanatlar döndükçe havayı bir yüzden alır, öbür yüzden verir.", "As the blades turn, they take air in on one face and push it out of the other."), { sel: "blades", work: true }),
      sh("casefan", l("4 pin PWM kablo: anakart fan hızını sıcaklığa göre ayarlar.", "4-pin PWM cable: the board sets fan speed by temperature."), { sel: "cable" }),
      sh("case", l("Kasada: ön fanlar serin havayı içeri alır.", "In the case: the front fans bring cool air in."), { sel: "front", work: true }),
      sh("case", l("Sıcak hava yükselir; üst ve arka fanlar onu dışarı atar.", "Warm air rises; the top and rear fans push it out."), { sel: "top", work: true }),
    ],
  },
  {
    id: "c4-plugs", show: "cables", chapter: 4, title: l("Disk, fan ve ışık fişleri", "Drive, fan and lighting plugs"),
    goal: l("SATA güç, SATA veri, fan ve ışık fişlerini ayırt edebilmek.", "Tell the SATA power, SATA data, fan and lighting plugs apart."),
    steps: [
      l("SATA disk iki kablo ister: geniş güç fişi ve dar veri fişi.", "A SATA drive needs two cables: the wide power plug and the narrow data plug."),
      l("Fan fişindeki kılavuz, başlıktaki çıkıntıya denk gelir.", "The guide on the fan plug lines up with the ridge on the header."),
      l("ARGB (5 V, 3 pin) ve RGB (12 V, 4 pin) başlıklarını karıştırmayın.", "Do not mix up the ARGB (5 V, 3-pin) and RGB (12 V, 4-pin) headers."),
    ],
    real: l("ARGB fişini 12 V başlığa takmak LED'leri yakabilir. Başlığın yanındaki yazıyı okuyun.", "Plugging an ARGB plug into a 12 V header can burn the LEDs. Read the label next to the header."),
    action: "guide",
    tour: [
      sh("cables", l("SATA güç: yassı, L biçimli, 15 pin. Ters girmez.", "SATA power: flat, L-shaped, 15 pins. It fits one way only."), { sel: "satapower" }),
      sh("cables", l("SATA veri: dar, kırmızı, 7 pin. Güç taşımaz.", "SATA data: narrow, red, 7 pins. It carries no power."), { sel: "satadata" }),
      sh("cables", l("Fan 4 pin: yandaki kılavuz yönü belirler.", "Fan 4-pin: the guide on the side sets the direction."), { sel: "fan4" }),
      sh("cables", l("Solda ARGB (3 pin, bir boşluk), sağda RGB 12 V (4 pin).", "Left: ARGB (3 pins, one gap). Right: RGB 12 V (4 pins)."), { sel: "rgb" }),
    ],
  },
  {
    id: "c4-tidy", chapter: 4, title: l("Kablo düzeni", "Cable management"),
    goal: l("Kabloları hava yolunu kapatmadan arkadan geçirebilmek.", "Route cables behind the tray without blocking the air path."),
    steps: [
      l("Kabloları anakart tepsisinin arkasından geçirin.", "Route the cables behind the motherboard tray."),
      l("Kablo bağıyla sabitleyin; çok sıkmayın.", "Fix them with cable ties; do not pull them too tight."),
      l("Fan kanatlarına değen kablo bırakmayın.", "Leave no cable touching a fan blade."),
    ],
    real: l("Düzen ısıyı az değiştirir, ama sonraki bakımı kolaylaştırır. Fana takılan kablo ise fanı durdurur.", "Tidy cables change heat little, but they make later work easier. A cable caught in a fan stops it."),
    action: "guide",
    build: ["cables", "cables"],
  },
  {
    id: "c4-monitor", show: "monitor", chapter: 4, title: l("Monitör ve çevre birimleri", "Monitor and peripherals"),
    goal: l("Monitörü doğru çıkışa, klavye ve fareyi USB'ye bağlayabilmek.", "Connect the monitor to the right output and the keyboard and mouse to USB."),
    steps: [
      l("Ekran kartı varsa monitör kablosunu kartın çıkışına takın.", "With a graphics card, plug the monitor cable into the card."),
      l("Klavye ve fareyi arka USB girişlerine takın.", "Plug the keyboard and mouse into the rear USB ports."),
      l("Güç kablosunu takıp şalteri açın.", "Plug in the power cable and switch on."),
    ],
    real: l("Yüksek tazeleme hızı için DisplayPort veya yeni bir HDMI sürümü gerekebilir. Kablonun ve monitörün desteğine bakın.", "High refresh rates can need DisplayPort or a newer HDMI version. Check the cable and monitor support."),
    action: "guide",
    build: ["monitor", "mains"],
    tour: [
      sh("monitor", l("Monitörün arkasındaki kart gelen görüntü sinyalini çözer.", "The board at the back of the monitor decodes the incoming picture signal."), { sel: "scaler", work: true }),
      sh("monitor", l("Arka aydınlatma beyaz ışık verir. Sıvı kristal her noktada ışığı geçirir veya keser.", "The backlight gives white light. The liquid crystal lets it through or blocks it at each point."), { ex: true, sel: "back", work: true }),
      sh("monitor", l("Renk filtresi her noktayı kırmızı, yeşil ve mavi alt noktalara böler.", "The colour filter splits each point into red, green and blue sub-points."), { ex: true, sel: "lcd", work: true }),
    ],
  },
  // ---------------------------------------------------------------- 5–8
  {
    id: "c5-post", chapter: 5, title: l("POST ve hata ayıklama LED'leri", "POST and debug LEDs"),
    goal: l("POST'un hangi aşamada durduğunu LED'den okuyabilmek.", "Read from the LED where POST stopped."),
    steps: [
      l("Bilgisayarı açın ve LED'leri izleyin: CPU → DRAM → VGA → BOOT.", "Power on and watch the LEDs: CPU → DRAM → VGA → BOOT."),
      l("Bir LED yanık kalırsa o aşamada sorun var.", "If one LED stays lit, that stage has a problem."),
      l("Önce o aşamanın kablolarını ve parçasını kontrol edin.", "First check the cables and part of that stage."),
    ],
    real: l("İlk açılışta bellek eğitimi bir dakikadan uzun sürebilir; DRAM LED'i bu sürede yanar. Hemen müdahale etmeyin.", "On first boot, memory training can take over a minute; the DRAM LED is lit meanwhile. Do not act at once."),
    action: "bios",
    build: ["poweron", "poweron"],
  },
  {
    id: "c5-xmp", show: "ram", chapter: 5, title: l("XMP/EXPO ve Windows 11 ayarları", "XMP/EXPO and Windows 11 settings"),
    goal: l("Yeni bir PC'de BIOS'ta ilk üç ayarı yapabilmek.", "Make the first three BIOS settings on a new PC."),
    steps: [
      l("Del veya F2 ile kuruluma girin.", "Enter setup with Del or F2."),
      l("Bellek profilini (XMP veya EXPO) açın.", "Enable the memory profile (XMP or EXPO)."),
      l("Güvenlik sekmesinde TPM ve Secure Boot'u açın; CSM'yi kapatın.", "In the security tab enable TPM and Secure Boot; disable CSM."),
      l("F10 ile kaydedin ve değişiklik listesini okuyun.", "Save with F10 and read the change list."),
    ],
    real: l("Profil kapalıyken bellek JEDEC hızında çalışır; kutudaki hıza ulaşmaz.", "With the profile off, memory runs at JEDEC speed; it does not reach the speed on the box."),
    action: "bios",
    tour: [
      sh("ram", l("Hız profilleri modülün SPD yongasında saklanır.", "The speed profiles are stored in the module's SPD chip."), { ex: true, sel: "spd" }),
      sh("board", l("BIOS anakarttaki bu yongadadır. Ayarlar pil sayesinde korunur.", "The BIOS is in this chip on the board. The battery keeps the settings."), { sel: "cmos" }),
    ],
  },
  {
    id: "c7-read", show: "gpu", chapter: 7, title: l("Benchmark'ı doğru okumak", "Reading a benchmark correctly"),
    goal: l("Tek çekirdek, çok çekirdek ve bellek sonucunun neye bağlı olduğunu söyleyebilmek.", "Say what single-core, multi-core and memory results depend on."),
    steps: [
      l("Bir kurulumu A olarak saklayın.", "Keep one build as A."),
      l("Yalnız bir parçayı veya bir BIOS ayarını değiştirin.", "Change only one part or one BIOS setting."),
      l("Yüzde farka bakın: hangi ölçüt değişti, hangisi değişmedi?", "Look at the percentage: which metric changed, which did not?"),
    ],
    real: l("Bu uygulamanın sayıları model tahminidir. Gerçek testlerde de tek değişken değiştirmek temel kuraldır.", "This app's numbers are model estimates. In real testing, changing one variable at a time is also the basic rule."),
    action: "bench",
    tour: [
      sh("cpu", l("Tek çekirdek sonucu çoğunlukla bir çekirdeğin saat hızına ve tasarımına bağlıdır.", "The single-core result depends mostly on one core's clock and design."), { ex: true, sel: "cores", work: true }),
      sh("ram", l("Bellek sonucu modülün hızına ve kanal sayısına bağlıdır.", "The memory result depends on module speed and the number of channels."), { work: true }),
      sh("gpu", l("Oyunlarda çoğu zaman ekran kartı belirleyicidir; çözünürlük arttıkça daha da çok.", "In games the graphics card often decides; more so as resolution rises."), { work: true }),
    ],
  },
  {
    id: "c8-method", chapter: 8, title: l("Arıza bulma yöntemi", "A method for troubleshooting"),
    goal: l("Belirtiden nedene giden sırayı uygulayabilmek.", "Follow the order from symptom to cause."),
    steps: [
      l("Belirtiyi yazın: ışık var mı, fan dönüyor mu, hangi LED yanık?", "Write down the symptom: is there light, do fans spin, which LED is on?"),
      l("Kolay ve geri alınabilir kontrolle başlayın (kablo, anahtar).", "Start with easy, reversible checks (cable, switch)."),
      l("Her seferde tek şeyi değiştirin.", "Change one thing at a time."),
      l("Tanıyı ancak bir kontrol onu gösterince verin.", "Give the diagnosis only when a check shows it."),
    ],
    real: l("Aynı belirti birden çok nedenden gelebilir: CPU LED'i hem eksik EPS'te hem eski BIOS'ta yanar.", "One symptom can have several causes: the CPU LED lights both with a missing EPS and with an old BIOS."),
    action: "lab",
    fault: "no-eps",
  },
  {
    id: "c2-form", show: "board", chapter: 2, title: l("Form faktör: ATX, mATX, ITX", "Form factor: ATX, mATX, ITX"),
    goal: l("Anakart boyutu ile kasa arasındaki uyumu kontrol edebilmek.", "Check the fit between board size and case."),
    steps: [
      l("Anakartın form faktörünü bulun: ATX 305 × 244 mm, microATX 244 × 244 mm, Mini-ITX 170 × 170 mm.", "Find the board's form factor: ATX 305 × 244 mm, microATX 244 × 244 mm, Mini-ITX 170 × 170 mm."),
      l("Kasanın desteklediği form faktörlerine bakın.", "Look at the form factors the case supports."),
      l("Kasanın ekran kartı uzunluğu ve soğutucu yüksekliği sınırını kontrol edin.", "Check the case's limits for graphics card length and cooler height."),
    ],
    real: l("Küçük kart daha az bellek yuvası ve PCIe yuvası demektir. Mini-ITX'te genellikle iki bellek yuvası ve bir PCIe yuvası olur.", "A smaller board means fewer memory and PCIe slots. Mini-ITX usually has two memory slots and one PCIe slot."),
    action: "none",
    tour: [
      sh("board", l("Bu bir ATX anakart. Kenarlardaki delikler kasadaki ayaklara gelir.", "This is an ATX board. The holes near the edges line up with the standoffs."), { sel: "pcb" }),
      sh("board", l("Kart küçüldükçe önce PCIe yuvaları azalır.", "As the board gets smaller, the PCIe slots go first."), { sel: "pcie" }),
      sh("board", l("Mini-ITX kartlarda çoğu zaman yalnız iki bellek yuvası kalır.", "On Mini-ITX boards often only two memory slots remain."), { sel: "dimm" }),
    ],
  },
  {
    id: "c2-mem", show: "ram", chapter: 2, title: l("Bellek türü, miktarı ve hızı", "Memory type, size and speed"),
    goal: l("Platforma uygun bellek türünü ve bir kit seçebilmek.", "Pick the memory type the platform takes, and a kit."),
    steps: [
      l("Anakartın bellek türünü okuyun: DDR4 veya DDR5. İkisi aynı yuvaya girmez.", "Read the board's memory type: DDR4 or DDR5. They do not fit the same slot."),
      l("İki modüllü bir kit alın: çift kanal için.", "Buy a two-module kit: for dual channel."),
      l("Kitin hızını işlemcinin ve anakartın desteğiyle karşılaştırın.", "Compare the kit's speed with what the CPU and board support."),
    ],
    real: l("AM5 yalnız DDR5 alır. LGA1700'de kart DDR4 veya DDR5 olabilir: aynı işlemci iki türle çalışır, kart tek türle.", "AM5 takes only DDR5. On LGA1700 a board is DDR4 or DDR5: the same CPU works with both, a board with one."),
    action: "none",
    tour: [
      sh("ram", l("Çentiğin yeri bellek türünü belirler. Yanlış tür yuvaya girmez.", "Where the notch is sets the memory type. The wrong type does not go in."), { sel: "edge" }),
      sh("ram", l("Kutudaki hız, SPD'deki XMP veya EXPO profilindedir. BIOS'ta açılır.", "The speed on the box is in the XMP or EXPO profile in the SPD. You turn it on in the BIOS."), { ex: true, sel: "spd" }),
      sh("board", l("Dört yuva varsa iki modül A2 ve B2'ye gider: biri her kanala.", "With four slots, two modules go in A2 and B2: one per channel."), { sel: "dimm" }),
    ],
  },
  {
    id: "c2-cooler", show: "air", chapter: 2, title: l("Soğutucu seçimi", "Choosing a cooler"),
    goal: l("İşlemcinin ısısına ve kasaya uygun soğutucuyu seçebilmek.", "Pick a cooler that suits the CPU's heat and the case."),
    steps: [
      l("İşlemcinin güç sınırına bakın: ısı aşağı yukarı bu güç kadardır.", "Look at the CPU's power limit: the heat is about this power."),
      l("Hava soğutucunun yüksekliğini kasanın sınırıyla karşılaştırın.", "Compare the air cooler's height with the case limit."),
      l("Sıvı soğutucuda radyatörün kasada yeri olduğunu kontrol edin (240 mm, 360 mm).", "For a liquid cooler, check the case has room for the radiator (240 mm, 360 mm)."),
      l("Montaj kitinin sokete uyduğunu kontrol edin.", "Check that the mounting kit fits the socket."),
    ],
    real: l("İyi bir kule soğutucu çoğu işlemciye yeter. Sıvı soğutma daha çok ısıyı taşır ama pompası ve hortumu olan ek bir parçadır.", "A good tower cooler is enough for most CPUs. Liquid cooling carries more heat but adds a pump and tubes."),
    action: "none",
    tour: [
      sh("air", l("Kule soğutucu: ısı boruları ısıyı kanatlara taşır, fan havaya verir.", "Tower cooler: heat pipes carry heat to the fins, the fan moves it into the air."), { work: true }),
      sh("air", l("Kanat yığınının yüksekliği kasaya sığmalı.", "The height of the fin stack must fit the case."), { sel: "fins" }),
      sh("aio", l("Sıvı soğutucu: pompa sıvıyı radyatöre gönderir; fanlar radyatörü soğutur.", "Liquid cooler: the pump sends liquid to the radiator; fans cool the radiator."), { work: true }),
      sh("aio", l("Radyatör kasanın önüne veya üstüne takılır. Kasada yer olmalı.", "The radiator goes at the front or top of the case. The case must have room."), { sel: "rad" }),
    ],
  },
  {
    id: "c2-balance", show: "gpu", chapter: 2, title: l("Bütçe dengesi", "Balancing the budget"),
    goal: l("Oyun için bütçenin parçalara nasıl bölüneceğini görebilmek.", "See how a gaming budget is split over the parts."),
    steps: [
      l("Önce hedefi yazın: çözünürlük ve istenen kare hızı.", "First write the goal: resolution and wanted frame rate."),
      l("Oyunda bütçenin en büyük payını ekran kartına verin.", "For games, give the largest share of the budget to the graphics card."),
      l("İşlemci, kartı bekletmeyecek kadar güçlü olsun.", "Make the CPU strong enough not to hold the card back."),
      l("Güç kaynağından ve SSD'den tasarruf etmeyin.", "Do not save on the power supply and the SSD."),
    ],
    real: l("Yüksek çözünürlükte iş ekran kartına kayar. Düşük çözünürlükte ve yüksek kare hızında işlemci daha önemlidir.", "At high resolution the work moves to the graphics card. At low resolution and high frame rates the CPU matters more."),
    action: "bench",
    tour: [
      sh("gpu", l("Oyunda kareyi ekran kartı hesaplar. Çoğu oyunda hızı o belirler.", "In games the graphics card computes the frame. In most games it sets the speed."), { work: true }),
      sh("cpu", l("İşlemci oyun mantığını ve çizim komutlarını hazırlar. Yavaşsa kart bekler.", "The CPU prepares game logic and draw commands. If it is slow, the card waits."), { work: true }),
    ],
  },
  {
    id: "c2-igpu", show: "cpu", chapter: 2, title: l("Ekran kartı olmadan görüntü", "A picture without a graphics card"),
    goal: l("İşlemcinin grafik birimini, ne zaman yettiğini ve monitörün nereye takılacağını görebilmek.", "See the CPU's graphics unit, when it is enough, and where the monitor goes."),
    steps: [
      l("İşlemcinin grafik birimi olup olmadığına bakın (Intel'de F yok, AMD'de G harfi).", "Check whether the CPU has a graphics unit (Intel: no F, AMD: the letter G)."),
      l("Ekran kartı yoksa monitörü anakartın arka çıkışına takın.", "Without a graphics card, connect the monitor to the board's rear output."),
      l("İki bellek modülü takın: grafik birimi sistem belleğini kullanır.", "Fit two memory modules: the graphics unit uses system memory."),
    ],
    real: l("Ofis, okul ve video için grafik birimi yeter. Yeni oyunlar için çoğu zaman yetmez. Ekran kartı arızalanınca da geçici çözümdür.", "For office, school and video the graphics unit is enough. For new games it is often not. It is also a stopgap when a graphics card fails."),
    action: "bench",
    tour: [
      sh("cpu", l("Işıklı yonga grafik birimidir. Görüntüyü o çizer.", "The lit chip is the graphics unit. It draws the picture."), { sel: "igpu", work: true }),
      sh("ram", l("Ayrı belleği yoktur: kareyi sistem belleğinde hazırlar. Tek modül bu yüzden grafiği de yavaşlatır.", "It has no memory of its own: it prepares the frame in system memory. So one module also slows the graphics."), { work: true }),
      sh("board", l("Görüntü anakartın arka çıkışından (HDMI, DisplayPort) çıkar.", "The picture leaves through the board's rear output (HDMI, DisplayPort)."), { sel: "io" }),
      sh("gpu", l("Bir ekran kartı ondan çok daha güçlüdür ve kendi belleği (VRAM) vardır. Kart takılınca monitör karta bağlanır.", "A graphics card is much stronger and has its own memory (VRAM). With a card, the monitor goes to the card."), { sel: "io" }),
    ],
  },
  // ---------------------------------------------------------------- 5. First boot and BIOS (more)
  {
    id: "c5-boot", show: "ssd", chapter: 5, title: l("Önyükleme sırası", "Boot order"),
    goal: l("Bilgisayarın hangi diskten başlayacağını seçebilmek.", "Choose which drive the PC starts from."),
    steps: [
      l("Kurulum USB belleğini takın.", "Plug in the install USB stick."),
      l("Açılışta önyükleme menüsünü açın (karta göre F8, F11 veya F12).", "At start-up, open the boot menu (F8, F11 or F12, by board)."),
      l("USB belleği seçin.", "Select the USB stick."),
      l("Kurulumdan sonra ilk sırada SSD olsun.", "After the install, put the SSD first."),
    ],
    real: l("Önyükleme menüsü tek seferlik seçimdir. BIOS'taki sıra kalıcıdır.", "The boot menu is a one-time choice. The order in the BIOS is permanent."),
    action: "bios",
    tour: [
      sh("ssd", l("İşletim sistemi bu SSD'ye kurulur. BIOS önyüklemeyi buradan başlatır.", "The operating system goes on this SSD. The BIOS starts the boot from here."), { work: true }),
      sh("board", l("Önyükleme sırası BIOS ayarlarında saklanır.", "The boot order is stored with the BIOS settings."), { sel: "cmos" }),
    ],
  },
  {
    id: "c5-flash", show: "board", chapter: 5, title: l("BIOS güncellemesi ve Flashback", "BIOS update and Flashback"),
    goal: l("BIOS'u güvenle güncelleyebilmek; gerekirse işlemcisiz güncelleyebilmek.", "Update the BIOS safely; without a CPU if needed."),
    steps: [
      l("Kart modelinize ait BIOS dosyasını üreticinin sitesinden indirin.", "Download the BIOS file for your board model from the maker's site."),
      l("Dosyayı FAT32 biçimli bir USB belleğe kopyalayın.", "Copy the file to a FAT32 USB stick."),
      l("BIOS içindeki güncelleme aracını veya Flashback düğmesini kullanın.", "Use the update tool in the BIOS or the Flashback button."),
      l("Güncelleme bitene kadar gücü kesmeyin.", "Do not cut the power until the update ends."),
    ],
    real: l("Flashback'in adı üreticiye göre değişir (ör. BIOS Flashback, Q-Flash Plus, Flash BIOS Button). Dosya adı kurallarını kılavuzdan okuyun.", "Flashback has different names by maker (e.g. BIOS Flashback, Q-Flash Plus, Flash BIOS Button). Read the file name rules in the manual."),
    action: "bios",
    tour: [
      sh("board", l("BIOS bu yongada saklanır. Güncelleme yongadaki programı değiştirir.", "The BIOS is stored in this chip. An update changes the program in the chip."), { sel: "cmos" }),
      sh("board", l("Flashback girişi ve düğmesi arka bağlantılardadır. İşlemci olmadan çalışır.", "The Flashback port and button are among the rear ports. It works without a CPU."), { sel: "io" }),
    ],
  },
  {
    id: "c5-cmos", show: "board", chapter: 5, title: l("CMOS sıfırlama", "Clearing the CMOS"),
    goal: l("Bozuk bir ayardan sonra BIOS'u varsayılana döndürebilmek.", "Return the BIOS to defaults after a bad setting."),
    steps: [
      l("Bilgisayarı kapatın ve güç kablosunu çekin.", "Shut the PC down and pull the power cable."),
      l("Kılavuzdaki CLR_CMOS pinlerini birkaç saniye birleştirin veya arkadaki düğmeye basın.", "Join the CLR_CMOS pins from the manual for a few seconds, or press the rear button."),
      l("Düğme yoksa pili birkaç dakika çıkarın.", "With no button, take the battery out for a few minutes."),
      l("Açın ve ayarları yeniden yapın.", "Start up and make the settings again."),
    ],
    real: l("Sıfırlama BIOS sürümünü değiştirmez; yalnız ayarları siler. Bellek eğitimi bundan sonra yeniden yapılır.", "Clearing does not change the BIOS version; it only erases the settings. Memory training runs again after it."),
    action: "bios",
    tour: [
      sh("board", l("Pil, elektrik yokken ayarları ve saati korur. Pil çıkınca ayarlar silinir.", "The battery keeps the settings and the clock with no power. Without it, the settings are erased."), { sel: "cmos" }),
    ],
  },
  {
    id: "c5-fan", show: "casefan", chapter: 5, title: l("Fan eğrileri", "Fan curves"),
    goal: l("Fan hızını sıcaklığa göre ayarlayabilmek.", "Set fan speed by temperature."),
    steps: [
      l("BIOS'ta fan ayarları sayfasını açın.", "Open the fan settings page in the BIOS."),
      l("CPU_FAN için işlemci sıcaklığına bağlı bir eğri seçin.", "For CPU_FAN, pick a curve tied to CPU temperature."),
      l("Düşük sıcaklıkta sessiz, yüksek sıcaklıkta tam hız ayarlayın.", "Set quiet at low temperature and full speed at high temperature."),
    ],
    real: l("4 pin fanlar PWM ile, 3 pin fanlar gerilimle (DC) yavaşlatılır. Girişin modu fanınkine uymalı.", "4-pin fans slow down by PWM, 3-pin fans by voltage (DC). The header mode must match the fan."),
    action: "bios",
    tour: [
      sh("casefan", l("4 pin kablonun dördüncü teli hız komutunu (PWM) taşır.", "The fourth wire of the 4-pin cable carries the speed command (PWM)."), { sel: "cable" }),
      sh("casefan", l("Kanatlar komuta göre hızlanır veya yavaşlar.", "The blades speed up or slow down by the command."), { sel: "blades", work: true }),
      sh("board", l("Fan girişleri anakartın kenarında, ön panel başlığının yakınındadır.", "The fan headers are on the board's edge, near the front panel header."), { sel: "fpanel" }),
    ],
  },
  // ---------------------------------------------------------------- 6. Operating system and drivers
  {
    id: "c6-install", show: "ssd", chapter: 6, title: l("Windows kurulumu", "Installing Windows"),
    goal: l("Kurulum belleği hazırlayıp Windows'u SSD'ye kurabilmek.", "Make an install stick and install Windows on the SSD."),
    steps: [
      l("Başka bir bilgisayarda Microsoft'un Medya Oluşturma Aracı ile en az 8 GB'lık USB bellek hazırlayın.", "On another PC, make a USB stick of at least 8 GB with Microsoft's Media Creation Tool."),
      l("BIOS'ta TPM ve Secure Boot'un açık olduğunu kontrol edin.", "In the BIOS, check that TPM and Secure Boot are on."),
      l("USB bellekten başlatın ve hedef olarak SSD'yi seçin.", "Start from the USB stick and select the SSD as the target."),
      l("Kurulum bitince USB belleği çıkarın.", "Remove the USB stick when the install ends."),
    ],
    real: l("Windows 11, TPM 2.0 ve UEFI ile Secure Boot desteği ister. Kurulum ekranında birden çok disk varsa doğru diski boyutundan tanıyın.", "Windows 11 needs TPM 2.0 and UEFI with Secure Boot support. With several drives on the install screen, tell the right one by its size."),
    action: "bios",
    tour: [
      sh("ssd", l("Kurulum dosyaları SSD'ye yazılır. Denetleyici veriyi yongalara dağıtır.", "The install files are written to the SSD. The controller spreads the data over the chips."), { sel: "ctrl", work: true }),
    ],
  },
  {
    id: "c6-drivers", show: "gpu", chapter: 6, title: l("Sürücüler", "Drivers"),
    goal: l("Hangi sürücünün nereden kurulacağını bilmek.", "Know which drivers to install and where from."),
    steps: [
      l("Önce ağ sürücüsünü kurun; internet yoksa kart üreticisinin sitesinden başka bir bilgisayarla indirin.", "First install the network driver; with no internet, download it from the board maker's site on another PC."),
      l("Yonga seti sürücüsünü kurun (anakart veya işlemci üreticisinden).", "Install the chipset driver (from the board or CPU maker)."),
      l("Ekran kartı sürücüsünü kartın grafik işlemcisi üreticisinden (AMD, Intel, NVIDIA) indirin.", "Download the graphics driver from the GPU maker (AMD, Intel, NVIDIA)."),
      l("Yeniden başlatın.", "Restart."),
    ],
    real: l("Windows Update birçok sürücüyü kendisi kurar. Ekran kartı için üreticinin güncel sürücüsü genellikle daha yenidir.", "Windows Update installs many drivers by itself. For the graphics card, the maker's driver is usually newer."),
    action: "none",
    tour: [
      sh("gpu", l("Sürücü, işletim sisteminin bu grafik işlemcisiyle konuşmasını sağlayan programdır.", "The driver is the program that lets the operating system talk to this graphics processor."), { sel: "gpu", ex: true }),
      sh("board", l("Yonga seti sürücüsü USB, SATA ve güç yönetimi gibi kart işlevlerini tanıtır.", "The chipset driver makes board functions such as USB, SATA and power management known."), { sel: "chipset" }),
    ],
  },
  {
    id: "c6-check", show: "ram", chapter: 6, title: l("Kurulum sonrası kontrol", "Checks after the install"),
    goal: l("Parçaların doğru hızda ve tam kapasitede çalıştığını görebilmek.", "See that the parts run at the right speed and full size."),
    steps: [
      l("Görev Yöneticisi'nde Performans sekmesini açın.", "Open the Performance tab in Task Manager."),
      l("Bellek hızını ve miktarını okuyun: profil açık mı?", "Read memory speed and size: is the profile on?"),
      l("Diskin tam boyutta göründüğünü kontrol edin.", "Check that the drive shows its full size."),
      l("Ekran ayarlarında monitörün tazeleme hızını en yükseğe alın.", "In display settings, set the monitor's refresh rate to the highest."),
    ],
    real: l("Monitör 144 Hz olsa bile Windows 60 Hz ile başlayabilir. Bu ayar elle değiştirilir.", "Even with a 144 Hz monitor, Windows can start at 60 Hz. You change this setting by hand."),
    action: "none",
    tour: [
      sh("ram", l("Görev Yöneticisi bellek hızını gösterir. JEDEC hızı görüyorsanız profil kapalıdır.", "Task Manager shows memory speed. If you see the JEDEC speed, the profile is off."), { work: true }),
      sh("monitor", l("Tazeleme hızı ekranın saniyede kaç kez yenilendiğidir.", "Refresh rate is how many times a second the screen is renewed."), { work: true }),
    ],
  },
  // ---------------------------------------------------------------- 7. Benchmarks, bottlenecks, temperature (more)
  {
    id: "c7-bottleneck", show: "gpu", chapter: 7, title: l("Darboğazı bulmak", "Finding the bottleneck"),
    goal: l("Hızı işlemcinin mi ekran kartının mı sınırladığını bulabilmek.", "Find whether the CPU or the graphics card limits the speed."),
    steps: [
      l("Oyunda ekran kartı kullanımına bakın.", "Look at graphics card use in a game."),
      l("Kullanım sürekli yüzde 95'in üstündeyse ekran kartı sınırdadır.", "If it stays above 95 percent, the graphics card is the limit."),
      l("Belirgin biçimde düşükse işlemci veya oyun sınırlıyor olabilir.", "If it is clearly lower, the CPU or the game may be the limit."),
      l("Çözünürlüğü düşürün: kare hızı artmıyorsa sınır işlemcidedir.", "Lower the resolution: if the frame rate does not rise, the CPU is the limit."),
    ],
    real: l("Her sistemde bir darboğaz vardır. Önemli olan hedef kare hızına ulaşmaktır.", "Every system has a bottleneck. What matters is reaching the target frame rate."),
    action: "bench",
    tour: [
      sh("cpu", l("İşlemci her kare için hazırlık yapar.", "The CPU does the preparation for each frame."), { work: true }),
      sh("gpu", l("Ekran kartı kareyi çizer. İki taraftan yavaş olan hızı belirler.", "The graphics card draws the frame. The slower side sets the speed."), { work: true }),
    ],
  },
  {
    id: "c7-temp", show: "paste", chapter: 7, title: l("Sıcaklık ve kısma", "Temperature and throttling"),
    goal: l("Yüksek sıcaklığın performansı nasıl düşürdüğünü görebilmek.", "See how high temperature lowers performance."),
    steps: [
      l("Yük altında işlemci sıcaklığını izleyin.", "Watch the CPU temperature under load."),
      l("Sıcaklık üretici sınırına ulaşınca saat hızı düşer (kısma).", "When the temperature reaches the maker's limit, the clock drops (throttling)."),
      l("Önce soğutucu montajına, macuna ve hava akışına bakın.", "First check the cooler mounting, the paste and the airflow."),
    ],
    real: l("Birçok güncel işlemcinin sınırı 95–100 °C civarındadır. Bazı işlemciler yükte bu sınıra kadar çıkmak için tasarlanmıştır; kısma o zaman normaldir.", "Many current CPUs have a limit around 95–100 °C. Some are designed to run up to it under load; then throttling is normal."),
    action: "lab",
    tour: [
      sh("paste", l("Macun ısının işlemciden soğutucuya geçtiği yoldur.", "The paste is the path where heat passes from the CPU to the cooler."), { work: true }),
      sh("air", l("Isı borular ve kanatlarla havaya gider. Hava akmazsa ısı kasada kalır.", "Heat goes into the air through pipes and fins. If air does not move, the heat stays in the case."), { work: true }),
      sh("casefan", l("Kasa fanları sıcak havayı dışarı atar, serin hava alır.", "Case fans push hot air out and pull cool air in."), { work: true }),
    ],
  },
  {
    id: "c7-mem", show: "ram", chapter: 7, title: l("Bellek hızının etkisi", "The effect of memory speed"),
    goal: l("Bellek profilinin ve kanal sayısının sonucu nasıl değiştirdiğini ölçebilmek.", "Measure how the memory profile and the channel count change the result."),
    steps: [
      l("Benchmark'ı çalıştırıp sonucu A olarak saklayın.", "Run the benchmark and keep the result as A."),
      l("BIOS'ta XMP veya EXPO'yu açın.", "Turn on XMP or EXPO in the BIOS."),
      l("Benchmark'ı tekrar çalıştırın ve bellek sonucunu karşılaştırın.", "Run the benchmark again and compare the memory result."),
    ],
    real: l("Bellek hızı bant genişliğini artırır. Oyunlarda etkisi işlemciye ve oyuna göre değişir.", "Memory speed raises bandwidth. In games the effect depends on the CPU and the game."),
    action: "bench",
    fault: "single-channel",
    tour: [
      sh("ram", l("Daha hızlı profil, yongalar ile işlemci arasında saniyede daha çok veri demektir.", "A faster profile means more data per second between the chips and the CPU."), { work: true }),
    ],
  },
  // ---------------------------------------------------------------- 8. Troubleshooting (more)
  {
    id: "c8-dead", chapter: 8, title: l("Hiç tepki yok", "No response at all"),
    goal: l("Düğmeye basınca hiçbir şey olmadığında ilk kontrolleri yapabilmek.", "Make the first checks when nothing happens at the button."),
    steps: [
      l("Fişi ve güç kaynağının arkasındaki anahtarı kontrol edin.", "Check the plug and the switch at the back of the PSU."),
      l("Anakartta bekleme ışığı yanıyor mu bakın.", "See if a standby light is on on the board."),
      l("Işık varsa ön panel güç düğmesi kablosunun yerini kontrol edin.", "If there is light, check where the front-panel power lead is."),
    ],
    real: l("Bekleme ışığı varsa güç kaynağı çalışıyordur. Işık yoksa elektrik karta hiç gelmiyordur.", "A standby light means the PSU works. With no light, no power reaches the board."),
    action: "lab",
    fault: "psu-off",
  },
  {
    id: "c8-nodisplay", chapter: 8, title: l("Fanlar dönüyor, görüntü yok", "Fans spin, no picture"),
    goal: l("POST tamam ama görüntü yoksa görüntü yolunu kontrol edebilmek.", "Check the picture path when POST completes but there is no picture."),
    steps: [
      l("Hata ayıklama ışıklarına bakın: hepsi söndüyse POST tamamdır.", "Look at the debug lights: if they all went out, POST is done."),
      l("Monitör kablosunun ekran kartının çıkışında olduğunu kontrol edin.", "Check that the monitor cable is on the graphics card's output."),
      l("Monitörün giriş seçimini kontrol edin.", "Check the monitor's input setting."),
    ],
    real: l("Ekran kartı takılıyken anakartın görüntü çıkışı çoğu zaman kapalıdır.", "With a graphics card in, the board's display output is usually off."),
    action: "lab",
    fault: "monitor-igpu",
  },
  {
    id: "c8-led", chapter: 8, title: l("DRAM ışığında durma", "Stuck at the DRAM light"),
    goal: l("DRAM ışığı yanık kalınca bellek kontrollerini sırayla yapabilmek.", "Make the memory checks in order when the DRAM light stays on."),
    steps: [
      l("İlk açılışsa birkaç dakika bekleyin: bellek eğitimi sürüyor olabilir.", "On a first start, wait a few minutes: memory training may be running."),
      l("Modüllerin iki ucunun da oturduğunu ve mandalların kapandığını kontrol edin.", "Check that both ends of each module are seated and the latches are shut."),
      l("Tek modülle, A2 yuvasında deneyin.", "Try one module in slot A2."),
    ],
    real: l("Tam oturmamış modül çok sık görülür. Yeni yuvalar sert olabilir; iki uca eşit ve sağlam bastırın.", "A module that is not fully seated is very common. New slots can be stiff; press both ends evenly and firmly."),
    action: "lab",
    fault: "loose-ram",
  },
  {
    id: "c8-vga", chapter: 8, title: l("VGA ışığında durma", "Stuck at the VGA light"),
    goal: l("VGA ışığı yanık kalınca ekran kartının gücünü ve yerini kontrol edebilmek.", "Check the graphics card's power and seating when the VGA light stays on."),
    steps: [
      l("Kartın bütün güç girişlerinin dolu olduğunu kontrol edin.", "Check that all the card's power inputs are filled."),
      l("Her giriş için ayrı PCIe kablosu kullanın.", "Use a separate PCIe cable for each input."),
      l("Kartın yuvaya tam oturduğunu ve mandalın kapandığını kontrol edin.", "Check that the card is fully in the slot and the latch is shut."),
    ],
    real: l("Bazı kartlarda güç girişinin yanında uyarı ışığı vardır. Kablo eksikse yanar.", "Some cards have a warning light next to the power input. It lights when a cable is missing."),
    action: "lab",
    fault: "gpu-power",
  },
  {
    id: "c8-crash", chapter: 8, title: l("Oyunda çökme", "Crashes in games"),
    goal: l("Yük altında görülen çökmelerde bellek ayarını kontrol edebilmek.", "Check the memory setting when crashes come under load."),
    steps: [
      l("Çökmenin ne zaman olduğunu yazın: boşta mı, yükte mi?", "Write down when the crash happens: at idle or under load?"),
      l("Bellek profilini kapatıp aynı oyunu deneyin.", "Turn the memory profile off and try the same game."),
      l("Çökme kalkarsa profili bir alt hıza alın ve bellek testi yapın.", "If the crash goes away, set the profile one step lower and run a memory test."),
    ],
    real: l("Çökmenin başka nedenleri de olabilir: sürücü, sıcaklık, güç kaynağı. Her seferinde tek şeyi değiştirin.", "Crashes can have other causes too: driver, temperature, power supply. Change one thing at a time."),
    action: "lab",
    fault: "xmp-unstable",
  },
  // ---------------------------------------------------------------- 9. Upgrades and taking apart
  {
    id: "c9-remove", chapter: 9, title: l("Sökmeye güvenli başlamak", "Starting a safe take-apart"),
    goal: l("Sökmeden önce gücü kesip kabloları doğru sırayla çıkarabilmek.", "Cut the power and take the cables off in the right order before taking parts out."),
    steps: [
      l("Bilgisayarı kapatın, anahtarı O konumuna alın ve fişi çekin.", "Shut down, set the switch to O and pull the plug."),
      l("Güç düğmesine bir kez basın: kalan enerji boşalır.", "Press the power button once: the remaining energy drains."),
      l("Monitör ve çevre birimi kablolarını çıkarın.", "Unplug the monitor and peripheral cables."),
      l("Kapağı açın, güç kablolarını mandallarına basarak çıkarın.", "Open the panel; take the power cables out by pressing their latches."),
    ],
    real: l("Fişi çektikten sonra bile anakarttaki bekleme ışığı bir süre yanabilir. Işık sönene kadar bekleyin.", "Even after unplugging, the board's standby light can stay on for a while. Wait until it goes out."),
    action: "guide",
    unbuild: ["poweroff", "power"],
  },
  {
    id: "c9-gpu", show: "gpu", chapter: 9, title: l("Ekran kartını değiştirmek", "Changing the graphics card"),
    goal: l("Eski kartı çıkarıp yenisini takabilmek.", "Take the old card out and fit the new one."),
    steps: [
      l("Güç kablolarını karttan çıkarın.", "Unplug the power cables from the card."),
      l("Arka braketin vidalarını sökün.", "Remove the bracket screws at the back."),
      l("Yuvanın mandalına basın ve kartı düz çekin.", "Press the slot latch and pull the card straight out."),
      l("Yeni kartın güç ihtiyacını ve uzunluğunu kontrol edip takın.", "Check the new card's power need and length, then fit it."),
    ],
    real: l("Eski sürücüyü kaldırmak sorun çıkmasını önleyebilir, özellikle marka değiştiğinde.", "Removing the old driver can prevent problems, mainly when the brand changes."),
    action: "guide",
    unbuild: ["gpu", "gpu"],
    tour: [
      sh("gpu", l("Önce güç girişlerindeki kablolar çıkar.", "First the cables at the power inputs come out."), { sel: "plug" }),
      sh("gpu", l("Kart yuvadan PCIe bağlantısıyla çıkar. Mandala basmadan çekmeyin.", "The card leaves the slot by its PCIe connector. Do not pull without pressing the latch."), { sel: "pcie" }),
    ],
  },
  {
    id: "c9-ssd", show: "hdd", chapter: 9, title: l("HDD'den SSD'ye geçiş", "Moving from HDD to SSD"),
    goal: l("Sistemi HDD'den SSD'ye taşımanın iki yolunu bilmek.", "Know the two ways to move the system from an HDD to an SSD."),
    steps: [
      l("Yeni SSD'yi takın.", "Fit the new SSD."),
      l("Ya sistemi temiz kurun ya da bir klonlama aracıyla diski kopyalayın.", "Either do a clean install or copy the drive with a cloning tool."),
      l("BIOS'ta önyükleme sırasında SSD'yi ilk sıraya alın.", "Put the SSD first in the BIOS boot order."),
      l("HDD'yi veri diski olarak bırakın veya çıkarın.", "Keep the HDD as a data drive or take it out."),
    ],
    real: l("Önce önemli dosyaların yedeğini alın. Klonlama sırasında yanlış disk seçmek veriyi siler.", "Back up important files first. Choosing the wrong drive while cloning erases data."),
    action: "none",
    tour: [
      sh("hdd", l("HDD'de kafa her okumada doğru yere gitmek zorundadır.", "On an HDD the head must move to the right place for every read."), { work: true, sel: "arm" }),
      sh("satassd", l("2,5 inç SATA SSD, HDD'nin kablolarıyla takılabilir.", "A 2.5-inch SATA SSD fits with the HDD's cables."), { sel: "conn" }),
      sh("ssd", l("M.2 NVMe SSD kablo istemez ve SATA sınırına takılmaz.", "An M.2 NVMe SSD needs no cable and is not held by the SATA limit."), { work: true }),
    ],
  },
  {
    id: "c9-ram", show: "ram", chapter: 9, title: l("Bellek eklemek", "Adding memory"),
    goal: l("Bellek eklerken kanal düzenini korumak.", "Keep the channel layout when adding memory."),
    steps: [
      l("Var olan modüllerin türünü, hızını ve boyutunu okuyun.", "Read the type, speed and size of the modules you have."),
      l("Aynı özellikte modüller ekleyin; mümkünse dörtlü kit alın.", "Add modules of the same kind; if you can, buy a four-module kit."),
      l("Dört modülde hız düşebilir: kartın destek listesine bakın.", "With four modules the speed can drop: check the board's support list."),
    ],
    real: l("Farklı kitler aynı hızda çalışmayabilir. Sorun çıkarsa profili bir alt hıza alın.", "Different kits may not run at the same speed. If there are problems, set the profile one step lower."),
    action: "guide",
    fault: "single-channel",
    tour: [
      sh("board", l("İki modül varsa A2 ve B2'de durur. Yeni ikisi A1 ve B1'e gider.", "Two modules sit in A2 and B2. The new two go in A1 and B1."), { sel: "dimm" }),
      sh("ram", l("Etiketteki tür, hız ve gecikme değerleri aynı olmalı.", "The type, speed and timings on the label should match."), { sel: "spreader" }),
    ],
  },
  // ---------------------------------------------------------------- 10. Eras: what changed in 20 years
  {
    reference: {title:"ATX",url:"https://en.wikipedia.org/w/index.php?title=ATX&oldid=1389040985"},
    id: "c10-atx", show: "board-old", chapter: 10, title: l("Eski ATX anakart: AGP, PCI, IDE", "Old ATX board: AGP, PCI, IDE"),
    goal: l("1995–2005 dönemi anakartını bugünküyle karşılaştırabilmek.", "Compare a 1995–2005 era board with today's."),
    steps: [
      l("Boy aynı kaldı: eski ATX kart bugünkü kasaya sığar.", "The size stayed the same: an old ATX board fits today's case."),
      l("Ekran kartı AGP'ye, diğer kartlar PCI'ya takılırdı; bugün ikisinin yerini PCIe aldı.", "The graphics card went in AGP, other cards in PCI; today PCIe replaced both."),
      l("Diskler geniş IDE şerit kablosuyla bağlanırdı; bugün SATA ve M.2 var.", "Drives connected with a wide IDE ribbon cable; today there is SATA and M.2."),
      l("Bellek denetleyicisi kuzey köprüsündeydi; bugün işlemcinin içinde.", "The memory controller was in the northbridge; today it is inside the CPU."),
    ],
    real: l("Bu kartlar bugün yalnız eski oyunlar ve koleksiyon için toplanır. Eski güç kaynağı ve kondansatörler yaşlanmıştır; önce kontrol edin.", "Today these boards are built only for old games and collecting. Old power supplies and capacitors have aged; check them first."),
    action: "eras",
    tour: [
      sh("board-old", l("Bu dönemin kartı: boy bugünkü ATX ile aynı, yuvalar farklı.", "A board of this era: the same size as today's ATX, different slots."), { work: true }),
      sh("board-old", l("Kahverengi AGP yuvası yalnız ekran kartı içindir.", "The brown AGP slot is only for the graphics card."), { sel: "agp" }),
      sh("board-old", l("Beyaz PCI yuvaları ses, ağ ve modem kartları içindir; aynı yolu paylaşırlar.", "The white PCI slots are for sound, network and modem cards; they share one path."), { sel: "pci" }),
      sh("board-old", l("Diskler mavi IDE bağlantısına geniş şerit kabloyla bağlanır.", "Drives connect to the blue IDE port with a wide ribbon cable."), { sel: "ide" }),
      sh("board-old", l("Kırmızı çizgi 1 numaralı pini gösterir; kabloyu ona göre takın.", "The red stripe marks pin 1; fit the cable by it."), { ex: true, sel: "ribbon" }),
      sh("board-old", l("Kuzey köprüsü işlemciyi belleğe ve AGP'ye bağlar. Bugün bu iş işlemcinin içinde.", "The northbridge links the CPU to memory and AGP. Today this job is inside the CPU."), { sel: "northbridge", work: true }),
      sh("board-old", l("Arkada PS/2, seri ve paralel bağlantılar var; bugün çoğunun yerini USB aldı.", "At the back are PS/2, serial and parallel ports; today USB replaced most of them."), { sel: "io", turn: -60 }),
    ],
  },
  {
    id:"c10-sockets",chapter:10,action:"eras",show:"board-old",
    title:l("Soket ve kartuş","Socket and cartridge"),
    goal:l("Socket 7 ve Slot 1 için doğru işlemciyi seç.","Match processors to Socket 7 and Slot 1."),
    steps:[
      l("1997 örneğinde pinli Pentium MMX işlemciyi seç. PCI ekran kartını kullan.","Choose a pin-grid Pentium MMX in the 1997 profile and add a PCI display card."),
      l("1998 kartında Pentium II kartuşuna geç. AGP kartının gerilimini de kontrol et.","Change to a Pentium II cartridge on the 1998 board. Check the AGP voltage too.")],
    real:l("Genel kesitte ZIF soket gösterilir. Slot 1 dikey bir kartuş taşır.","The generic cutaway shows a ZIF socket. Slot 1 holds a vertical cartridge."),
    reference:{title:"Intel 440BX",url:"https://en.wikipedia.org/wiki/Intel_440BX"},
    tour:[
      sh("board-old",l("Kare soketin kilit kolunu bul.","Locate the locking lever on the square socket."),{sel:"socket"}),
      sh("board-old",l("PCI yuvalarını say.","Count the PCI slots."),{sel:"pci"}),
      sh("board-old",l("Bu AGP yuvası 440BX örneğindeki görüntü yolunu temsil eder.","This AGP slot illustrates the video path in the 440BX profile."),{sel:"agp"})]
  },
  {
    id:"c10-ide",chapter:10,action:"eras",show:"board-old",
    title:l("IDE kanalında iki sürücü","Two drives on one IDE channel"),
    goal:l("Disk ve CD sürücüsündeki rol çakışmasını çöz.","Resolve a role conflict between a disk and a CD drive."),
    steps:[
      l("İki sürücüyü aynı IDE kanalına bağla. İkisini de Master seçip uyarıyı oku.","Connect both drives to one IDE channel. Set both to Master and read the warning."),
      l("Diski Master, CD sürücüsünü Slave seç. Açılış satırını kontrol et.","Choose Master for the hard disk and Slave for the CD drive. Check the boot report.")],
    real:l("Jumper konumu sürücü etiketinde belirtilir. Cable Select ayrı bir seçenektir.","The drive label specifies jumper positions. Cable Select is another option."),
    reference:{title:"Parallel ATA",url:"https://en.wikipedia.org/wiki/Parallel_ATA"},
    tour:[
      sh("board-old",l("Her mavi başlık bir kanaldır.","Each blue header serves one channel."),{sel:"ide"}),
      sh("board-old",l("Şeridin renkli kenarı pin 1’i işaretler.","The coloured edge of the ribbon indicates pin 1."),{sel:"ribbon"}),
      sh("board-old",l("Bu köprü anakart üzerindedir. Sürücü rolü diskin arkasında ayarlanır.","This jumper is on the board. Set the drive role on the drive itself."),{sel:"jumper"})]
  },
  {
    id:"c10-sata",chapter:10,action:"eras",show:"hdd",
    title:l("Socket A ve ilk SATA","Socket A and early SATA"),
    goal:l("IDE ile SATA veri yollarını karşılaştır.","Compare IDE and SATA storage paths."),
    steps:[
      l("2003 örneğinde Athlon XP ile DDR bellek kullan.","Use Athlon XP with DDR memory in the 2003 profile."),
      l("SATA diski seç. Bu hatta tek disk bağlı olduğu için ikinci aygıt rolü gerekmez.","Choose a SATA disk. This link serves one drive, so no second device role is needed.")],
    real:l("Bu örnek VT8237 kullanır. SATA desteği anakart denetleyicisine bağlıdır.","This example uses VT8237. SATA support depends on the board controller."),
    reference:{title:"Serial ATA",url:"https://en.wikipedia.org/wiki/SATA"},
    tour:[
      sh("board-old",l("Önce eski şerit kablonun genişliğine bak.","First check the width of the older ribbon."),{sel:"ribbon"}),
      sh("hdd",l("SATA diskte dar veri fişini geniş güç fişinden ayır.","Distinguish the narrow SATA data plug from the wide power plug."),{sel:"conn"}),
      sh("hdd",l("Diskin altındaki kart sinyalleri işler.","The board underneath processes drive signals."),{sel:"pcb"})]
  },
  {
    id: "c10-mem", show: "ram", chapter: 10, title: l("DDR2'den DDR5'e", "From DDR2 to DDR5"),
    goal: l("Bellek nesillerinin neden birbirine takılmadığını görebilmek.", "See why memory generations do not fit each other."),
    steps: [
      l("Her nesil daha yüksek hız ve daha düşük gerilim getirdi.", "Each generation brought higher speed and lower voltage."),
      l("Her neslin çentiği farklı yerdedir.", "Each generation has its notch in a different place."),
      l("DDR5 güç düzenleyicisini modülün üstüne taşıdı.", "DDR5 moved the power regulator onto the module."),
    ],
    real: l("Bir anakart tek bir bellek nesli alır. Nesillerin tarihleri ve kaynakları Dönemler ekranındadır.", "A board takes one memory generation. The dates and sources of the generations are in the Eras screen."),
    action: "eras",
    tour: [
      sh("ram", l("Çentik her nesilde başka yerdedir: eski modül yeni yuvaya girmez.", "The notch is in another place in each generation: an old module does not fit a new slot."), { sel: "edge" }),
      sh("ram", l("DDR5'te güç yongası (PMIC) modülün üstündedir.", "On DDR5 the power chip (PMIC) is on the module."), { ex: true, sel: "pmic" }),
    ],
  },
  {
    id: "c10-storage", show: "hdd", chapter: 10, title: l("HDD'den NVMe'ye", "From HDD to NVMe"),
    goal: l("Depolamanın mekanik diskten flaş belleğe geçişini görebilmek.", "See how storage moved from mechanical disks to flash."),
    steps: [
      l("Uzun süre ana disk dönen plaklı HDD idi.", "For a long time the main drive was an HDD with spinning platters."),
      l("SATA SSD aynı kabloyla çok daha hızlı erişim getirdi.", "The SATA SSD brought much faster access on the same cable."),
      l("NVMe SSD, PCIe hatlarını doğrudan kullanır ve kablo istemez.", "The NVMe SSD uses PCIe lanes directly and needs no cable."),
    ],
    real: l("Eski kartlarda M.2 yuvası olmayabilir. O kartlarda SATA SSD en kolay yükseltmedir.", "Older boards may have no M.2 slot. On those boards a SATA SSD is the easiest upgrade."),
    action: "eras",
    tour: [
      sh("hdd", l("HDD: manyetik plaklar ve hareketli kol.", "HDD: magnetic platters and a moving arm."), { work: true }),
      sh("satassd", l("SATA SSD: aynı bağlantı, hareketli parça yok.", "SATA SSD: the same connector, no moving parts."), { ex: true, sel: "nand" }),
      sh("ssd", l("NVMe SSD: kart biçiminde, doğrudan anakartta.", "NVMe SSD: card-shaped, straight on the board."), { work: true }),
    ],
  },
  {
    reference: {title:"ATX",url:"https://en.wikipedia.org/w/index.php?title=ATX&oldid=1389040985"},
    id: "c10-power", show: "board", chapter: 10, title: l("Güç bağlantıları nasıl değişti", "How power connectors changed"),
    goal: l("Güç fişlerinin gelişimini parçaların artan gücüyle ilişkilendirebilmek.", "Link the growth of power plugs to the rising power of parts."),
    steps: [
      l("Ana güç fişi 20 pinden 24 pine çıktı.", "The main power plug grew from 20 to 24 pins."),
      l("İşlemci için ayrı 4 pin, sonra 8 pin EPS fişi geldi.", "A separate 4-pin, then an 8-pin EPS plug came for the CPU."),
      l("Ekran kartları 6 pin, 8 pin ve son olarak 12V-2x6 fişleri kullandı.", "Graphics cards used 6-pin, 8-pin and lastly 12V-2x6 plugs."),
    ],
    real: l("12V-2x6 fişi tam oturmazsa ısınabilir. Fişi sonuna kadar itin ve kabloyu fişin hemen yanında bükmeyin.", "A 12V-2x6 plug that is not fully in can heat up. Push it all the way and do not bend the cable right next to the plug."),
    action: "eras",
    tour: [
      sh("power-old", l("AT dönemi: iki ayrı altı pinli fiş. Siyah kablolar ortada buluşmalıdır.", "The AT era: two separate six-pin plugs. The black wires must meet in the middle."), { sel: "at" }),
      sh("power-old", l("ATX: tek parça 20 pin fiş, ters girmez. Yeşil kablo kartın güç kaynağını açmasını sağlar.", "ATX: a one-piece 20-pin plug that cannot go in backwards. The green wire lets the board switch the supply on."), { sel: "atx20" }),
      sh("power-old", l("Sonra 24 pine çıktı ve işlemci için ayrı 12 V fişi geldi.", "Then it grew to 24 pins, and a separate 12 V plug came for the CPU."), { sel: "p4" }),
      sh("board", l("24 pin ana güç: bugünkü ATX standardı.", "24-pin main power: today's ATX standard."), { sel: "atx24" }),
      sh("board", l("EPS 8 pin: işlemcinin kendi güç hattı.", "EPS 8-pin: the CPU's own power line."), { sel: "eps" }),
      sh("gpu", l("Ekran kartı ek gücü: güçlü kartlarda tek fişte 600 W'a kadar (12V-2x6).", "Extra graphics power: up to 600 W through one plug on strong cards (12V-2x6)."), { sel: "plug" }),
    ],
  },
  {
    id: "c10-cpu", show: "cpu", chapter: 10, title: l("Tek çekirdekten yonga parçacıklarına", "From one core to chiplets"),
    goal: l("İşlemcilerin nasıl çok çekirdekli ve çok yongalı olduğunu görebilmek.", "See how CPUs became multi-core and multi-chip."),
    steps: [
      l("Saat hızı artışı ısı yüzünden yavaşladı.", "Clock speed growth slowed because of heat."),
      l("Üreticiler bir yongaya birden çok çekirdek koydu.", "Makers put several cores on one chip."),
      l("Bazı işlemciler çekirdekleri ve giriş-çıkışı ayrı yongalara böldü.", "Some CPUs split the cores and the I/O into separate chips."),
    ],
    real: l("Soket her yeni nesilde değişmeyebilir, ama yonga seti ve BIOS desteği yine kontrol edilmelidir.", "The socket may not change with every generation, but chipset and BIOS support must still be checked."),
    action: "eras",
    tour: [
      sh("cpu", l("Kapağın altında birden çok yonga var.", "Under the lid there are several chips."), { ex: true, sel: "cores" }),
      sh("cpu", l("Giriş-çıkış yongası ayrı üretilir; çekirdek yongaları ona bağlanır.", "The I/O chip is made separately; the core chips connect to it."), { ex: true, sel: "io", work: true }),
    ],
  },
];

/** Lessons in chapter order (the sort is stable: order inside a chapter stays as written). */
export const LESSONS: Lesson[] = [...RAW].sort((a, b) => a.chapter - b.chapter);

/** Course progress: lessons the user opened ("seen"), kept in localStorage. */
export const PROGRESS_KEY = "pctopla.course.v1";

export function loadProgress(store: Pick<Storage, "getItem"> | undefined): Set<string> {
  try {
    const v = JSON.parse(store?.getItem(PROGRESS_KEY) ?? "[]");
    return new Set(Array.isArray(v) ? v.filter((x) => LESSONS.some((ls) => ls.id === x)) : []);
  } catch {
    return new Set();
  }
}

export function saveProgress(store: Pick<Storage, "setItem"> | undefined, done: Set<string>) {
  try {
    store?.setItem(PROGRESS_KEY, JSON.stringify([...done]));
  } catch {
    /* private mode: progress lives for this visit only */
  }
}
