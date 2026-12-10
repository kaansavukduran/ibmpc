// Course (PLAN §9), first slice. Each lesson: goal, steps, an "in real life" note, a part shown in 3D
// and an action that opens the part of the app where the lesson is practised. No quiz, no score (Kaan, 2026-12-09).
import type { L } from "../data/schema";
import type { Shot } from "../explore/view";

const l = (tr: string, en: string): L => ({ tr, en });

export type Action = "guide" | "bios" | "bench" | "lab" | "none";

export interface Lesson {
  id: string;
  chapter: number;
  title: L;
  goal: L;
  steps: L[];
  real: L;
  action: Action;
  /** Part shown in 3D in "Parts up close" (src/explore/models.ts). */
  show?: string;
  /** Watch: a camera tour of parts up close, shot by shot with captions. */
  tour?: Shot[];
  /** Watch: the guided build plays by itself from one step id to another (src/assembly/guide.ts). */
  build?: [from: string, to: string];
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
  7: l("Benchmark okuma", "Reading benchmarks"),
  8: l("Arıza bulma", "Troubleshooting"),
};

export const LESSONS: Lesson[] = [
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
];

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
