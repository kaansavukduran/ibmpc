// "Parts up close": detailed procedural models for teaching what a part is and how it works.
// Units: cm. Sizes follow the part's standard where one exists (M.2 2280, DIMM); the rest is generic (ASSUMED look).
// Each model lists its components (with an explode offset and a text) and flow paths for the "working" animation.
import { THREE, M, box, cyl, group, mat } from "../scene/kit";
import type { L } from "../data/schema";

const l = (tr: string, en: string): L => ({ tr, en });
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export interface Comp {
  id: string;
  label: L;
  text: L;
  obj: THREE.Object3D;
  /** Where the numbered marker sits, in the model's frame. */
  anchor: THREE.Vector3;
  /** Where the component moves to in the exploded view (added to its position). */
  explode: THREE.Vector3;
}

export interface Flow {
  label: L;
  color: number;
  /** Path through the model, in the model's frame. */
  path: THREE.Vector3[];
}

export interface Built {
  root: THREE.Group;
  comps: Comp[];
  flows: Flow[];
  /** Objects that turn while the part works (fans). */
  spinners: THREE.Object3D[];
  /** Objects that glow while the part works (chips under load). */
  glows: THREE.Mesh[];
  camera: THREE.Vector3;
  target: THREE.Vector3;
}

export interface PartModel {
  id: string;
  title: L;
  intro: L;
  /** Where the part sits in a PC. */
  where: L;
  build(): Built;
}

/** Give each mesh of a component its own material, so one component can light up alone. */
function own(o: THREE.Object3D) {
  o.traverse((m) => {
    if (m instanceof THREE.Mesh) m.material = (m.material as THREE.Material).clone();
  });
  return o;
}

function comp(id: string, label: L, text: L, obj: THREE.Object3D, anchor: THREE.Vector3, explode: THREE.Vector3): Comp {
  obj.name = id;
  obj.userData.part = id;
  return { id, label, text, obj: own(obj), anchor, explode };
}

const glowChip = () => mat(0x1b1b1d, 0.45, 0, { emissive: 0xff5a1f, emissiveIntensity: 0 });
const fanBlade = mat(0x111214, 0.6);

function fan(r: number, t: number) {
  const rotor = group(cyl(r * 0.3, t * 1.05, M.black, 24));
  for (let i = 0; i < 9; i++) {
    const b = box(r * 0.62, t * 0.3, r * 0.24, fanBlade, r * 0.56, 0, 0, 0.01);
    b.rotation.x = 0.35;
    const pivot = new THREE.Group();
    pivot.rotation.y = (i / 9) * Math.PI * 2;
    pivot.add(b);
    rotor.add(pivot);
  }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(r, t * 0.18, 8, 40), mat(0x202226, 0.6));
  ring.rotation.x = Math.PI / 2;
  return { fan: group(ring, rotor), rotor };
}

// ---------------------------------------------------------------- SSD (M.2 2280)
const ssd: PartModel = {
  id: "ssd",
  title: l("SSD (M.2 NVMe)", "SSD (M.2 NVMe)"),
  intro: l(
    "SSD dosyaları kalıcı tutar: elektrik kesilince veri silinmez. Hareketli parçası yoktur; veriyi flaş bellek yongalarında saklar. \"2280\" adı boyutudur: 22 mm geniş, 80 mm uzun.",
    "An SSD keeps files permanently: data stays when power goes off. It has no moving parts; it stores data in flash memory chips. The name \"2280\" is its size: 22 mm wide, 80 mm long.",
  ),
  where: l("Anakartın üstündeki M.2 yuvasına yatık takılır ve tek vidayla tutulur.", "It lies in the M.2 slot on the motherboard and is held by one screw."),
  build() {
    const root = new THREE.Group();
    const pcb = comp("pcb", l("Devre kartı", "Circuit board"), l("Yongaları birbirine bağlayan ince kart. İçinde bakır yollar vardır.", "The thin board that links the chips. It has copper tracks inside."),
      box(8, 0.08, 2.2, M.pcb, 0, 0.04, 0, 0.01), V(0.3, 0.1, 1.0), V(0, 0, 0));
    const fingers = group();
    for (let i = 0; i < 30; i++) {
      const z = -1.0 + i * 0.07;
      if (z > 0.38 && z < 0.55) continue; // M key notch
      fingers.add(box(0.35, 0.02, 0.04, M.gold, -3.8, 0.09, z, 0));
    }
    const conn = comp("conn", l("M.2 bağlantısı (altın uçlar)", "M.2 connector (gold fingers)"),
      l("SSD'yi anakarta bağlar. Veri bu uçlardan PCI Express hatlarıyla işlemciye gider. Uçlardaki boşluk (anahtar) SSD'nin yuvaya ters takılmasını önler.", "Connects the SSD to the board. Data goes through these fingers over PCI Express lanes to the CPU. The gap (key) stops the SSD going in the wrong way."),
      fingers, V(-3.8, 0.12, -1.0), V(-1.2, 0, 0));
    const ctrl = comp("ctrl", l("Denetleyici", "Controller"), l("SSD'nin beyni. İsteği alır, verinin hangi flaş yongasında olduğunu bulur, okur ve yazar. Yıpranmayı yongalara eşit dağıtır.", "The SSD's brain. It takes a request, finds which flash chip holds the data, reads and writes it. It spreads wear evenly over the chips."),
      box(1.5, 0.14, 1.5, glowChip(), -2.3, 0.15, 0, 0.03), V(-2.3, 0.25, 0), V(0, 1.2, 0));
    const dram = comp("dram", l("DRAM önbellek", "DRAM cache"), l("Denetleyicinin hızlı not defteri: verinin nerede durduğunun haritasını tutar. Bazı SSD'lerde yoktur; onlar daha ucuz ve bazı işlerde daha yavaştır.", "The controller's fast notebook: it holds the map of where data is. Some SSDs have none; they are cheaper and slower in some work."),
      box(1.0, 0.12, 1.2, glowChip(), -0.7, 0.14, 0, 0.02), V(-0.7, 0.22, 0), V(0, 1.6, 0));
    const nand = comp("nand", l("NAND flaş yongaları", "NAND flash chips"), l("Verinin durduğu yer. Elektrik kesilse de bilgiyi tutar. Kapasite (ör. 1 TB) bu yongalardan gelir.", "Where the data lives. They keep it even without power. The capacity (e.g. 1 TB) comes from these chips."),
      group(box(1.7, 0.18, 1.7, glowChip(), 1.0, 0.17, 0, 0.03), box(1.7, 0.18, 1.7, glowChip(), 3.0, 0.17, 0, 0.03)), V(2.0, 0.3, 0), V(0, 2.0, 0));
    const screw = comp("screw", l("Vida yuvası", "Screw notch"), l("SSD'nin ucu buraya bir vidayla tutturulur. Vida yoksa SSD yuvadan kalkar.", "The SSD's end is fixed here with one screw. Without it the SSD lifts out of the slot."),
      group(cyl(0.3, 0.1, M.gold, 20, 4.0, 0.05, 0), cyl(0.18, 0.12, M.black, 16, 4.0, 0.06, 0)), V(4.0, 0.12, 0), V(1.0, 0, 0));
    const label = comp("label", l("Etiket", "Label"), l("Model ve kapasite yazar. Bazı etiketlerin içinde ince bakır vardır; ısıyı yaymaya yardım eder.", "Shows model and capacity. Some labels have thin copper inside; it helps spread heat."),
      box(6.6, 0.02, 2.0, mat(0xd8dde3, 0.5), 0.6, 0.3, 0, 0.01), V(-1.6, 0.32, 0.8), V(0, 3.0, 0));
    const comps = [pcb, conn, ctrl, dram, nand, screw, label];
    for (const c of comps) root.add(c.obj);
    return {
      root, comps, spinners: [],
      glows: [ctrl.obj, dram.obj, ...nand.obj.children].filter((m): m is THREE.Mesh => m instanceof THREE.Mesh),
      flows: [{ label: l("Veri: anakart → denetleyici → flaş", "Data: board → controller → flash"), color: 0x4fa3ff, path: [V(-4.4, 0.3, 0), V(-2.3, 0.45, 0), V(-0.7, 0.45, 0), V(-2.3, 0.45, 0), V(1.0, 0.5, 0), V(3.0, 0.5, 0)] }],
      camera: V(8, 11, 13), target: V(0, 1, 0),
    };
  },
};

// ---------------------------------------------------------------- graphics card (laid flat, fans up)
const gpu: PartModel = {
  id: "gpu",
  title: l("Ekran kartı", "Graphics card"),
  intro: l(
    "Ekran kartı görüntüyü hesaplar: her karede milyonlarca pikselin rengini bulur. Binlerce küçük çekirdeği aynı anda çalışır. Kendi belleği (VRAM) ve soğutucusu vardır.",
    "The graphics card computes the picture: each frame it finds the colour of millions of pixels. Thousands of small cores work at the same time. It has its own memory (VRAM) and cooler.",
  ),
  where: l("Anakartın en üstteki uzun PCIe x16 yuvasına dik takılır; arka plakası kasaya vidalanır.", "It stands in the top long PCIe x16 slot of the board; its bracket is screwed to the case."),
  build() {
    const root = new THREE.Group();
    const Lx = 26, W = 11;
    const pcb = comp("pcb", l("Devre kartı", "Circuit board"), l("Tüm parçaların oturduğu kart. Çok katmanlıdır; güç ve sinyal yolları içindedir.", "The board that carries all parts. It has many layers; power and signal tracks are inside."),
      box(Lx, 0.16, W, M.pcbGreen, 0, 0.08, 0, 0.02), V(10, 0.2, 4.5), V(0, 0, 0));
    const fingers = group();
    for (let i = 0; i < 40; i++) fingers.add(box(0.12, 0.03, 0.7, M.gold, -8 + i * 0.22, 0.17, -W / 2 + 0.35, 0));
    const pcie = comp("pcie", l("PCIe bağlantısı", "PCIe connector"), l("Kartı anakarta bağlar. İşlemciden gelen komutlar ve veriler buradan girer. Yuvadan en çok 75 W güç de alır.", "Connects the card to the board. Commands and data from the CPU come in here. It also takes up to 75 W from the slot."),
      fingers, V(-3.6, 0.2, -W / 2 + 0.3), V(0, 0, -2.5));
    const die = comp("gpu", l("Grafik işlemcisi (GPU)", "Graphics processor (GPU)"), l("Kartın kalbi. İçinde binlerce küçük çekirdek aynı anda piksel, ışık ve gölge hesaplar. En çok ısıyı bu yonga üretir.", "The heart of the card. Thousands of small cores inside compute pixels, light and shadow at the same time. This chip makes the most heat."),
      group(box(4.4, 0.12, 4.4, M.pcbGreen, 0, 0.22, 0, 0.03), box(2.6, 0.18, 2.6, glowChip(), 0, 0.37, 0, 0.02)), V(0, 0.5, 0), V(0, 1.5, 0));
    const vram = group();
    for (const [x, z] of [[-3.6, -1.8], [-3.6, 0], [-3.6, 1.8], [3.6, -1.8], [3.6, 0], [3.6, 1.8], [-1.4, 3.4], [1.4, 3.4]] as const) vram.add(box(1.4, 0.14, 1.2, glowChip(), x, 0.23, z, 0.02));
    const mem = comp("vram", l("Ekran belleği (VRAM)", "Video memory (VRAM)"), l("Dokuları, modelleri ve hazırlanan kareyi tutar. GPU'ya çok yakındır, çünkü veri yolu çok geniştir. VRAM dolarsa oyun takılır.", "Holds textures, models and the frame being made. It sits very near the GPU because the data path is very wide. When VRAM fills, games stutter."),
      vram, V(3.6, 0.35, 1.8), V(0, 1.5, 0));
    const vrm = group();
    for (let i = 0; i < 8; i++) vrm.add(box(0.7, 0.4, 0.7, M.black, 6 + i * 0.9, 0.36, -1.5, 0.05), cyl(0.25, 0.5, M.steel, 12, 6 + i * 0.9, 0.4, -0.4));
    const power = comp("vrm", l("Güç düzenleyici (VRM)", "Power regulator (VRM)"), l("Güç kaynağından gelen 12 V'u GPU'nun istediği yaklaşık 1 V'a çevirir. Bobinler ve küçük yongalardan oluşur.", "Turns the 12 V from the power supply into the about 1 V the GPU needs. It is made of coils and small chips."),
      vrm, V(9, 0.7, -1.0), V(0, 1.5, 0));
    const plug = comp("plug", l("Güç girişi", "Power input"), l("Güç kaynağının PCIe veya 12V-2x6 kablosu buraya takılır. Yuvanın 75 W'ı büyük kartlara yetmez.", "The power supply's PCIe or 12V-2x6 cable goes here. The slot's 75 W is not enough for large cards."),
      group(box(2.2, 1.0, 1.0, M.black, 10, 0.66, W / 2 - 0.6, 0.06)), V(10, 1.2, W / 2 - 0.6), V(0, 0, 2.0));
    const bracket = comp("io", l("Görüntü çıkışları", "Display outputs"), l("Monitör kablosu buraya takılır (HDMI, DisplayPort). Ekran kartı varken monitörü anakarta değil buraya bağlayın.", "The monitor cable goes here (HDMI, DisplayPort). With a graphics card, connect the monitor here, not to the board."),
      group(box(0.12, 2.2, W + 1, M.steel, -Lx / 2 - 0.06, 1.0, 0, 0.02), box(0.3, 0.6, 1.4, M.black, -Lx / 2 - 0.2, 0.8, -2.5, 0.05), box(0.3, 0.6, 1.4, M.black, -Lx / 2 - 0.2, 0.8, -0.5, 0.05), box(0.3, 0.6, 1.4, M.black, -Lx / 2 - 0.2, 0.8, 1.5, 0.05)),
      V(-Lx / 2 - 0.2, 1.4, 0), V(-2.0, 0, 0));
    const sinkG = group(finStackFlat(Lx - 3, 2.6, W - 1.2, 40), cyl(0.3, Lx - 6, M.copper, 12, 0, 0.5, -1.5).rotateZ(Math.PI / 2), cyl(0.3, Lx - 6, M.copper, 12, 0, 0.5, 1.5).rotateZ(Math.PI / 2));
    sinkG.position.y = 0.6;
    const sink = comp("sink", l("Soğutucu (ısı borusu ve kanatlar)", "Heatsink (heat pipes and fins)"), l("GPU'nun ısısını bakır ısı borularıyla alır ve ince alüminyum kanatlara yayar. Kanatlar ısıyı havaya verir.", "Copper heat pipes take the GPU's heat and spread it into thin aluminium fins. The fins give the heat to the air."),
      sinkG, V(-6, 3.4, 4.6), V(0, 4.5, 0));
    const shroud = group(box(Lx - 1, 0.5, W - 0.6, mat(0x26292e, 0.45, 0.3), 0, 4.0, 0, 0.3));
    const spinners: THREE.Object3D[] = [];
    for (const x of [-8, 0, 8]) {
      const f = fan(3.6, 0.5);
      f.fan.position.set(x, 4.5, 0);
      shroud.add(f.fan);
      spinners.push(f.rotor);
    }
    const cover = comp("fans", l("Fanlar ve kapak", "Fans and cover"), l("Fanlar serin havayı kanatların arasından geçirir. Kart serinken birçok kartta fanlar durur; ısınınca döner.", "The fans push cool air through the fins. On many cards the fans stop while the card is cool and turn when it warms up."),
      shroud, V(8, 4.9, 3.6), V(0, 9, 0));
    const back = comp("back", l("Arka plaka", "Backplate"), l("Kartı eğilmeye karşı sertleştirir ve arka yüzü korur.", "Stiffens the card against bending and protects its back."),
      box(Lx - 0.5, 0.2, W - 0.4, mat(0x2b2f36, 0.4, 0.6), 0, -0.15, 0, 0.05), V(-10, -0.3, -4.5), V(0, -3, 0));
    const comps = [pcb, pcie, die, mem, power, plug, bracket, sink, cover, back];
    for (const c of comps) root.add(c.obj);
    return {
      root, comps, spinners,
      glows: [die.obj.children[1] as THREE.Mesh, ...(mem.obj.children as THREE.Mesh[])],
      flows: [
        { label: l("Veri: işlemci → PCIe → GPU", "Data: CPU → PCIe → GPU"), color: 0x4fa3ff, path: [V(-3.6, 0.6, -W / 2 - 1), V(-3.6, 0.6, -2), V(0, 0.7, 0)] },
        { label: l("Güç: kablo → VRM → GPU", "Power: cable → VRM → GPU"), color: 0xffd23f, path: [V(10, 1.4, W / 2 + 1), V(10, 0.9, -1.5), V(6, 0.9, -1.5), V(0, 0.7, 0)] },
        { label: l("Görüntü: GPU → monitör çıkışı", "Picture: GPU → monitor output"), color: 0x3ddc84, path: [V(0, 0.7, 0), V(-Lx / 2 + 1, 0.9, -0.5), V(-Lx / 2 - 2, 0.9, -0.5)] },
        { label: l("Isı: GPU → ısı borusu → kanatlar → hava", "Heat: GPU → heat pipe → fins → air"), color: 0xff5a1f, path: [V(0, 0.7, 0), V(0, 1.2, 1.5), V(-9, 1.2, 1.5), V(-9, 3.5, 1.5), V(-9, 7, 1.5)] },
      ],
      camera: V(22, 26, 26), target: V(0, 1.5, 0),
    };
  },
};

function finStackFlat(w: number, h: number, d: number, n: number) {
  const g = new THREE.Group();
  const pitch = w / n;
  for (let i = 0; i < n; i++) g.add(box(pitch * 0.35, h, d, M.alu, -w / 2 + pitch * (i + 0.5), h / 2 + 0.6, 0, 0.01));
  return g;
}

// ---------------------------------------------------------------- CPU (LGA package)
const cpu: PartModel = {
  id: "cpu",
  title: l("İşlemci (CPU)", "Processor (CPU)"),
  intro: l(
    "İşlemci programların komutlarını çalıştırır. İçinde birkaç güçlü çekirdek vardır; her çekirdek saniyede milyarlarca komut işler. Ekran kartının aksine az sayıda ama karmaşık işi hızlı yapar.",
    "The CPU runs the programs' instructions. It has a few strong cores; each core handles billions of instructions per second. Unlike a graphics card, it does few but complex jobs fast.",
  ),
  where: l("Anakartın soketine oturur; üstüne termal macun ve soğutucu gelir.", "It sits in the board's socket; thermal paste and a cooler go on top."),
  build() {
    const root = new THREE.Group();
    const sub = comp("sub", l("Alt taban", "Substrate"), l("Yongaları alttaki temas noktalarına bağlayan küçük devre kartı.", "The small circuit board that links the chips to the contacts below."),
      group(box(4, 0.12, 4, M.pcbGreen, 0, 0.06, 0, 0.02), ...[-1.7, 1.7].flatMap((x) => [box(0.12, 0.08, 0.3, M.steel, x, 0.16, -1.7, 0), box(0.12, 0.08, 0.3, M.steel, x, 0.16, 1.7, 0)])),
      V(1.8, 0.14, 1.8), V(0, 0, 0));
    const pads = group();
    for (let i = 0; i < 18; i++) for (let j = 0; j < 18; j++) pads.add(box(0.1, 0.02, 0.1, M.gold, -1.7 + i * 0.2, -0.01, -1.7 + j * 0.2, 0));
    const contacts = comp("pads", l("Temas noktaları", "Contacts"), l("Alttaki altın noktalar soketteki yaylı pinlere değer. Güç ve veri bu noktalardan geçer. Pinler soketteyse (LGA) çok kolay eğilir: işlemciyi düz indirin, kaydırmayın.", "The gold pads below touch the socket's spring pins. Power and data pass through them. With the pins in the socket (LGA) they bend very easily: lower the CPU straight, do not slide it."),
      pads, V(-1.8, 0.02, -1.8), V(-5.5, 0, 0));
    const cores = comp("cores", l("Çekirdek yongaları", "Core chips"), l("Hesabı yapan silikon yongalar. Çekirdekler ve önbellek buradadır. Yük altında en çok ısı burada oluşur.", "The silicon chips that compute. The cores and cache are here. Under load most heat is made here."),
      group(box(0.9, 0.08, 1.1, glowChip(), -0.7, 0.16, -0.6, 0.01), box(0.9, 0.08, 1.1, glowChip(), 0.7, 0.16, -0.6, 0.01)), V(-0.7, 0.25, -0.6), V(0, 1.4, 0));
    const io = comp("io", l("Giriş-çıkış yongası", "I/O chip"), l("Belleği, PCIe hatlarını ve USB'yi yöneten yonga. Bazı işlemcilerde çekirdeklerle aynı yongadadır.", "The chip that runs memory, PCIe lanes and USB. In some CPUs it is part of the core chip."),
      box(1.6, 0.08, 1.0, glowChip(), 0, 0.16, 0.9, 0.01), V(0, 0.25, 0.9), V(0, 1.9, 0));
    const ihs = comp("ihs", l("Isı dağıtıcı kapak (IHS)", "Heat spreader (IHS)"), l("Yongaları korur ve ısıyı geniş yüzeye yayar. Termal macun bu kapağın üstüne sürülür; soğutucu buraya basar.", "Protects the chips and spreads heat over a wide surface. Thermal paste goes on this lid; the cooler presses here."),
      group(box(3.3, 0.12, 3.3, M.steel, 0, 0.42, 0, 0.1), box(3.3, 0.22, 0.12, M.steel, 0, 0.27, 1.6, 0.02), box(3.3, 0.22, 0.12, M.steel, 0, 0.27, -1.6, 0.02)), V(1.2, 0.5, -1.2), V(0, 3.0, 0));
    const comps = [sub, contacts, cores, io, ihs];
    for (const c of comps) root.add(c.obj);
    return {
      root, comps, spinners: [],
      glows: [...(cores.obj.children as THREE.Mesh[]), io.obj as THREE.Mesh],
      flows: [
        { label: l("Veri: bellek → G/Ç yongası → çekirdekler", "Data: memory → I/O chip → cores"), color: 0x4fa3ff, path: [V(2.6, 0.3, 0.9), V(0, 0.3, 0.9), V(-0.7, 0.3, -0.6), V(0.7, 0.3, -0.6)] },
        { label: l("Isı: çekirdekler → kapak → soğutucu", "Heat: cores → lid → cooler"), color: 0xff5a1f, path: [V(-0.7, 0.2, -0.6), V(-0.7, 0.5, -0.6), V(-0.7, 2.2, -0.6)] },
      ],
      camera: V(6.5, 8, 8.5), target: V(-1, 1.2, 0),
    };
  },
};

// ---------------------------------------------------------------- memory module (DDR5 DIMM, laid flat)
const ram: PartModel = {
  id: "ram",
  title: l("Bellek (RAM)", "Memory (RAM)"),
  intro: l(
    "Bellek, çalışan programların verisini tutar. SSD'den çok daha hızlıdır ama elektrik kesilince silinir. Bellek yetmezse bilgisayar veriyi yavaş SSD'ye taşır ve yavaşlar.",
    "Memory holds the data of running programs. It is much faster than an SSD but is erased when power goes off. When memory runs out, the PC moves data to the slow SSD and slows down.",
  ),
  where: l("Anakarttaki uzun bellek yuvalarına dik takılır; iki ucundaki mandallar kapanır.", "It stands in the long memory slots of the board; the latches at both ends close."),
  build() {
    const root = new THREE.Group();
    const Lx = 13.3, H = 3.1;
    const pcb = comp("pcb", l("Devre kartı", "Circuit board"), l("Bellek yongalarını taşıyan kart.", "The board that carries the memory chips."), box(Lx, 0.12, H, M.pcbGreen, 0, 0.06, 0, 0.02), V(-6, 0.15, 1.3), V(0, 0, 0));
    const fingers = group();
    for (let i = 0; i < 70; i++) {
      const x = -Lx / 2 + 0.3 + i * 0.18;
      if (x > -0.9 && x < -0.6) continue; // key notch, off-centre
      fingers.add(box(0.1, 0.02, 0.35, M.gold, x, 0.13, -H / 2 + 0.2, 0));
    }
    const edge = comp("edge", l("Altın uçlar ve çentik", "Gold fingers and notch"), l("Yuvaya giren uçlar. Çentik ortada değildir ve her bellek türünde (DDR4, DDR5) başka yerdedir: yanlış tür yuvaya girmez.", "The fingers that go into the slot. The notch is off-centre and in a different place for each memory type (DDR4, DDR5): the wrong type does not fit."),
      fingers, V(-0.75, 0.15, -H / 2 + 0.1), V(0, 0, -1.5));
    const chips = group();
    for (let i = 0; i < 8; i++) chips.add(box(1.0, 0.12, 1.1, glowChip(), -5.3 + i * 1.5 + (i >= 4 ? 0.6 : 0), 0.18, 0.4, 0.02));
    const dram = comp("chips", l("Bellek yongaları (DRAM)", "Memory chips (DRAM)"), l("Veriyi küçük kondansatörlerde tutar. Yükleri sürekli tazelenmesi gerekir; elektrik kesilince veri gider.", "Store data in tiny capacitors. The charge must be refreshed all the time; data is lost when power goes off."),
      chips, V(-3.8, 0.3, 0.4), V(0, 1.5, 0));
    const pmic = comp("pmic", l("Güç yongası (PMIC)", "Power chip (PMIC)"), l("DDR5'te gerilimi modülün kendisi düzenler. DDR4'te bu iş anakarttaydı.", "On DDR5 the module controls its own voltage. On DDR4 the board did this."),
      box(0.5, 0.1, 0.5, glowChip(), -0.2, 0.17, 0.4, 0.02), V(-0.2, 0.3, 0.4), V(0, 2.2, 0));
    const spd = comp("spd", l("Bilgi yongası (SPD)", "Info chip (SPD)"), l("Modülün hızını ve zamanlamalarını saklar. BIOS açılışta bunu okur. XMP/EXPO profili de buradadır.", "Stores the module's speed and timings. The BIOS reads it at boot. The XMP/EXPO profile is here too."),
      box(0.4, 0.08, 0.3, glowChip(), 5.6, 0.16, -0.6, 0.02), V(5.6, 0.25, -0.6), V(0, 2.2, 0));
    const spreader = comp("spreader", l("Isı dağıtıcı", "Heat spreader"), l("Yongaların ısısını yayan metal kılıf. Hızlı modüllerde olur.", "A metal cover that spreads the chips' heat. Fast modules have it."),
      box(Lx - 0.2, 0.15, H - 0.7, mat(0x2b2f36, 0.4, 0.6), 0, 0.38, 0.35, 0.05), V(5, 0.5, 1.2), V(0, 3.4, 0));
    const comps = [pcb, edge, dram, pmic, spd, spreader];
    for (const c of comps) root.add(c.obj);
    return {
      root, comps, spinners: [],
      glows: [...(chips.children as THREE.Mesh[]), pmic.obj as THREE.Mesh],
      flows: [{ label: l("Veri: işlemci ↔ yuva ↔ yongalar", "Data: CPU ↔ slot ↔ chips"), color: 0x4fa3ff, path: [V(-2, 0.4, -H / 2 - 1), V(-2, 0.4, -H / 2 + 0.2), V(-4.5, 0.4, 0.4), V(4.5, 0.4, 0.4)] }],
      camera: V(10, 12, 14), target: V(0, 1.2, 0),
    };
  },
};

export const MODELS: PartModel[] = [ssd, gpu, cpu, ram];
