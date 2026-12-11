// "Parts up close", second set: motherboard, power supply, coolers, case fan, drives, monitor, thermal paste.
// Units: cm. Outer sizes follow the form factor where one exists (ATX board 30.5 × 24.4, ATX PSU 15 × 8.6 × 14,
// 3.5" and 2.5" drives, 120 mm fan); the inside layout is generic (ASSUMED look).
import { THREE, M, box, cyl, group, mat } from "../scene/kit";
import { l, V, comp, glowChip, fan, finStackFlat, type PartModel } from "./base";

const tube = (pts: THREE.Vector3[], r: number, m: THREE.Material) => {
  const o = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, r, 10, false), m);
  o.castShadow = true;
  return o;
};
const curvePts = (pts: THREE.Vector3[], n = 12) => new THREE.CatmullRomCurve3(pts).getPoints(n);
const plastic = mat(0x2a2d33, 0.55);
const sleeve = mat(0x18191c, 0.9);

// ---------------------------------------------------------------- motherboard (ATX, laid flat, rear I/O on the left)
const board: PartModel = {
  id: "board",
  title: l("Anakart", "Motherboard"),
  intro: l(
    "Anakart bütün parçaları birbirine bağlar. İşlemci, bellek, ekran kartı ve SSD ona takılır. Güç kaynağının elektriği ve parçalar arasındaki veri onun yollarından geçer. ATX boyu 30,5 × 24,4 cm'dir.",
    "The motherboard links all parts. The CPU, memory, graphics card and SSD plug into it. Power from the supply and data between parts pass through its tracks. ATX size is 30.5 × 24.4 cm.",
  ),
  where: l("Kasanın yan duvarına ayakçıklar (standoff) üzerine vidalanır; arka bağlantıları kasanın arkasından görünür.", "It is screwed onto standoffs on the case's side wall; its rear ports show at the back of the case."),
  build() {
    const root = new THREE.Group();
    const W = 30.5, D = 24.4;
    const holes = group();
    for (const [x, z] of [[-13.5, -10.5], [-13.5, 0], [-13.5, 10.5], [0, -10.5], [0, 10.5], [13.5, -10.5], [13.5, 0], [13.5, 10.5]] as const) holes.add(cyl(0.35, 0.18, M.steel, 14, x, 0.1, z));
    const pcb = comp("pcb", l("Devre kartı ve vida delikleri", "Circuit board and screw holes"), l("Çok katmanlı karttır; içinde binlerce bakır yol vardır. Gümüş halkalı delikler kasadaki ayakçıklara denk gelir.", "A board with many layers and thousands of copper tracks inside. The holes with silver rings line up with the case's standoffs."),
      group(box(W, 0.16, D, M.pcb, 0, 0.08, 0, 0.02), holes), V(13.5, 0.3, 10.5), V(0, 0, 0));
    const socket = comp("socket", l("İşlemci soketi", "CPU socket"), l("İşlemci buraya oturur. Soket türü işlemciyle aynı olmalıdır (ör. AM5, LGA1700). Kol kalkınca çerçeve açılır.", "The CPU sits here. The socket type must match the CPU (e.g. AM5, LGA1700). Lifting the lever opens the frame."),
      group(box(5, 0.35, 5, M.steel, 0, 0.3, 0, 0.05), box(3.8, 0.1, 3.8, M.black, 0, 0.5, 0, 0.02), box(0.2, 0.2, 5.2, M.steel, 2.8, 0.35, 0, 0.02)), V(-3, 0.7, -5), V(0, 4, 0));
    socket.obj.position.set(-3, 0, -5);
    const dimms = group();
    for (let i = 0; i < 4; i++) dimms.add(box(0.7, 0.9, 14, i % 2 ? M.slotLight : M.slot, 4.2 + i * 1.2, 0.6, -3.5, 0.03));
    const ram = comp("dimm", l("Bellek yuvaları", "Memory slots"), l("Bellek modülleri buraya dik takılır. İki modül varsa çoğu kartta A2 ve B2 yuvaları kullanılır; böylece çift kanal çalışır.", "Memory modules stand in these slots. With two modules most boards use A2 and B2, so dual channel works."),
      dimms, V(6, 1.2, -9), V(0, 3, 0));
    const vrm = comp("vrm", l("İşlemci güç devresi (VRM) ve soğutucusu", "CPU power circuit (VRM) and heatsink"), l("12 V'u işlemcinin istediği yaklaşık 1 V'a çevirir. Güçlü işlemcilerde çok ısınır; bu yüzden üstünde alüminyum soğutucu vardır.", "Turns 12 V into the about 1 V the CPU needs. It gets hot with strong CPUs, so it has an aluminium heatsink on top."),
      group(box(10, 2.2, 2, M.alu, -4, 1.2, -10.5, 0.15), box(2, 2.2, 9, M.alu, -10, 1.2, -4.5, 0.15)), V(-4, 2.6, -10.5), V(0, 3, 0));
    const eps = comp("eps", l("EPS 8 pin işlemci gücü", "EPS 8-pin CPU power"), l("Güç kaynağının işlemci kablosu buraya takılır. Takılmazsa bilgisayar açılmaz veya hemen kapanır.", "The power supply's CPU cable plugs in here. Without it the PC does not start or turns off at once."),
      box(2, 1.2, 1.2, M.black, -11.5, 0.7, -11.3, 0.05), V(-11.5, 1.4, -11.3), V(0, 2, -2));
    const atx = comp("atx24", l("24 pin ana güç", "24-pin main power"), l("Güç kaynağının en kalın kablosu. Anakarta, belleğe ve yuvalara güç verir. Mandalı tık sesiyle oturmalıdır.", "The thickest cable from the power supply. It powers the board, memory and slots. Its latch must click into place."),
      box(1.6, 1.4, 5.4, M.black, 14, 0.8, -3, 0.05), V(14, 1.6, -3), V(3, 0, 0));
    const pcie = comp("pcie", l("PCIe yuvaları", "PCIe slots"), l("Uzun x16 yuva ekran kartı içindir; işlemciye en yakın olan en hızlısıdır. Kısa x1 yuvalar ağ veya ses kartı gibi küçük kartlar içindir.", "The long x16 slot is for the graphics card; the one nearest the CPU is fastest. Short x1 slots are for small cards such as network or sound."),
      group(box(8.9, 1.1, 0.8, M.slot, -8, 0.6, 3.5, 0.03), box(1.4, 0.3, 0.9, M.steel, -3.2, 0.6, 3.5, 0.03), box(2.5, 1.1, 0.8, M.slot, -11, 0.6, 7.5, 0.03), box(8.9, 1.1, 0.8, M.slotLight, -8, 0.6, 10.5, 0.03)),
      V(-8, 1.4, 3.5), V(0, 2.5, 0));
    const m2 = comp("m2", l("M.2 yuvası ve soğutucusu", "M.2 slot and heatsink"), l("NVMe SSD buraya yatık takılır. Üstteki metal plaka SSD'yi soğutur; SSD'yi takmadan önce sökülür.", "An NVMe SSD lies in this slot. The metal plate on top cools the SSD; remove it before fitting the SSD."),
      group(box(8.4, 0.35, 2.6, M.alu, -7.5, 0.45, 5.5, 0.08), box(0.6, 0.5, 2.4, M.black, -12, 0.3, 5.5, 0.03)), V(-7.5, 0.9, 5.5), V(0, 3.5, 0));
    const chipset = comp("chipset", l("Yonga seti", "Chipset"), l("İşlemcinin yardımcısıdır. SATA, ek USB ve ek M.2 yuvalarını yönetir; işlemciye tek bir hızlı bağlantıyla bağlanır.", "The CPU's helper. It runs SATA, extra USB and extra M.2 slots, and links to the CPU over one fast connection."),
      group(box(4, 0.8, 4, M.alu, 5, 0.5, 7.5, 0.2), box(2, 0.12, 2, glowChip(), 5, 0.95, 7.5, 0.02)), V(5, 1.2, 7.5), V(0, 3, 0));
    const sata = group();
    for (let i = 0; i < 4; i++) sata.add(box(1.4, 0.9, 0.7, M.black, 14.2, 0.5 + (i % 2) * 0.9, 5 + Math.floor(i / 2) * 1.4, 0.03));
    const sataC = comp("sata", l("SATA bağlantıları", "SATA ports"), l("2,5\" SSD ve 3,5\" HDD'nin veri kablosu buraya takılır. Gücü ayrı bir kabloyla güç kaynağından alırlar.", "The data cable of a 2.5\" SSD or 3.5\" HDD goes here. They get power from the supply over a separate cable."),
      sata, V(14.2, 1.6, 5.7), V(3, 0, 0));
    const rear = comp("io", l("Arka bağlantılar", "Rear ports"), l("USB, ağ, ses ve işlemcinin grafik çıkışları buradadır. Ekran kartı takılıysa monitörü buraya değil ekran kartına bağlayın.", "USB, network, audio and the CPU's display outputs are here. With a graphics card, connect the monitor to the card, not here."),
      group(box(2.2, 3.6, 15, plastic, -14.2, 1.9, -4, 0.1), box(0.3, 0.8, 1.6, M.black, -15.35, 1.0, -9, 0.02), box(0.3, 0.8, 1.6, M.black, -15.35, 2.2, -9, 0.02), box(0.3, 1.0, 1.4, M.black, -15.35, 1.4, -5.5, 0.02), box(0.3, 0.8, 1.6, M.black, -15.35, 1.6, -2, 0.02), box(0.3, 2.6, 1.4, M.black, -15.35, 1.9, 1.5, 0.02)),
      V(-14.5, 3.9, -4), V(-4, 0, 0));
    const fp = comp("fpanel", l("Ön panel ve fan başlıkları", "Front panel and fan headers"), l("Kasanın güç düğmesi, ışıkları ve fanları bu küçük pinlere takılır. Pinlerin yeri kartın kitapçığında yazar.", "The case's power button, lights and fans plug into these small pins. The manual shows where each pin goes."),
      group(box(2.4, 0.6, 0.8, M.black, 11, 0.4, 11.4, 0.02), box(1.0, 0.6, 0.5, M.white, 7, 0.4, -11.6, 0.02), box(1.0, 0.6, 0.5, M.white, 13, 0.4, 11.4, 0.02)), V(11, 1, 11.4), V(0, 0, 3));
    const cmos = comp("cmos", l("Pil ve BIOS yongası", "Battery and BIOS chip"), l("Düğme pil saat ve BIOS ayarlarını korur. Yanındaki küçük yonga BIOS programını saklar; BIOS güncellemesi bunu yeniler.", "The coin cell keeps the clock and BIOS settings. The small chip next to it stores the BIOS program; a BIOS update rewrites it."),
      group(cyl(1.0, 0.35, M.steel, 28, 1, 0.3, 11), box(0.8, 0.2, 0.6, glowChip(), 3, 0.25, 11, 0.02)), V(1, 0.7, 11), V(0, 2.5, 0));
    const comps = [pcb, socket, ram, vrm, eps, atx, pcie, m2, chipset, sataC, rear, fp, cmos];
    for (const c of comps) root.add(c.obj);
    return {
      root, comps, spinners: [],
      glows: [chipset.obj.children[1] as THREE.Mesh, cmos.obj.children[1] as THREE.Mesh],
      flows: [
        { label: l("Güç: 24 pin ve EPS → VRM → işlemci", "Power: 24-pin and EPS → VRM → CPU"), color: 0xffd23f, path: [V(-11.5, 1.6, -11.3), V(-6, 2.6, -10.5), V(-10, 2.6, -6), V(-3, 1, -5)] },
        { label: l("Veri: işlemci ↔ bellek", "Data: CPU ↔ memory"), color: 0x4fa3ff, path: [V(-3, 1, -5), V(4.2, 1.4, -5), V(7.8, 1.4, -5)] },
        { label: l("Görüntü verisi: işlemci → PCIe x16", "Graphics data: CPU → PCIe x16"), color: 0x3ddc84, path: [V(-3, 1, -5), V(-3, 1, 3.5), V(-12, 1.4, 3.5)] },
        { label: l("Yonga seti: işlemci ↔ yonga seti ↔ SATA", "Chipset: CPU ↔ chipset ↔ SATA"), color: 0xb28cff, path: [V(-3, 1, -5), V(1, 1, 2), V(5, 1.2, 7.5), V(14.2, 1.4, 5.7)] },
      ],
      camera: V(20, 30, 30), target: V(0, 0, 1),
    };
  },
};

// ---------------------------------------------------------------- power supply (ATX, cover lifts off)
const psu: PartModel = {
  id: "psu",
  title: l("Güç kaynağı (PSU)", "Power supply (PSU)"),
  intro: l(
    "Güç kaynağı prizdeki 230 V alternatif akımı parçaların kullandığı 12 V, 5 V ve 3,3 V doğru akıma çevirir. Gücü watt (W) ile yazılır. Verimi yüksek olan daha az ısı üretir.",
    "The power supply turns 230 V alternating current from the wall into the 12 V, 5 V and 3.3 V direct current the parts use. Its power is given in watts (W). A more efficient one makes less heat.",
  ),
  where: l("Çoğu kasada altta, arka tarafta durur; kablolar kasanın içinden parçalara gider.", "In most cases it sits at the bottom rear; cables go inside the case to the parts."),
  build() {
    const root = new THREE.Group();
    const W = 15, H = 8.6, D = 14;
    const shell = comp("shell", l("Metal gövde", "Metal body"), l("Yüksek gerilimi içeride tutar ve parazit yaymayı azaltır. Güç kaynağını asla açmayın: kapalıyken bile kondansatörlerde tehlikeli gerilim kalabilir.", "Keeps the high voltage inside and cuts interference. Never open a power supply: dangerous voltage can stay in the capacitors even when it is off."),
      group(box(W, 0.15, D, M.steel, 0, 0.08, 0, 0.02), box(W, H * 0.55, 0.12, M.steel, 0, H * 0.27, -D / 2, 0.02), box(W, H * 0.55, 0.12, M.steel, 0, H * 0.27, D / 2, 0.02)), V(-6, 0.4, 6.5), V(0, 0, 0));
    const fanObj = fan(6, 1.2);
    fanObj.fan.position.set(0, H - 1.0, 0);
    const cover = comp("cover", l("Kapak ve fan", "Cover and fan"), l("Fan havayı alttan çeker ve arkadaki ızgaradan dışarı atar. Kasada fanı aşağı bakacak şekilde takın; altta toz filtresi olsun.", "The fan pulls air from below and pushes it out through the rear grille. Fit it with the fan facing down in the case, over a dust filter."),
      group(box(W, 0.15, D, M.steel, 0, H, 0, 0.02), box(W, H * 0.45, 0.12, M.steel, 0, H - H * 0.22, -D / 2, 0.02), box(W, H * 0.45, 0.12, M.steel, 0, H - H * 0.22, D / 2, 0.02), fanObj.fan),
      V(5, H + 0.3, 5), V(0, 10, 0));
    const ac = comp("ac", l("Priz girişi ve şalter", "Mains input and switch"), l("Elektrik kablosu buraya takılır. Şalter kapalıyken (O) bilgisayar hiç açılmaz; parça takarken şalteri kapatın.", "The mains cable plugs in here. With the switch off (O) the PC cannot start; switch it off while fitting parts."),
      group(box(0.4, 2.0, 2.8, M.black, -W / 2 - 0.1, 2.2, -3, 0.05), box(0.5, 1.2, 0.8, mat(0x8a1c1c, 0.5), -W / 2 - 0.1, 2.2, 0, 0.05), box(0.1, H * 0.9, D, M.steel, -W / 2, H / 2, 0, 0.02)),
      V(-W / 2 - 0.3, 3.4, -3), V(-3, 0, 0));
    const cap = comp("cap", l("Büyük kondansatör", "Large capacitor"), l("Doğrultulmuş yüksek gerilimi depolar ve düzgünleştirir. Kapalıyken bile yüklü kalabilir: tehlikelidir.", "Stores and smooths the rectified high voltage. It can stay charged even when off: it is dangerous."),
      group(cyl(1.4, 4, mat(0x1f3e8a, 0.5), 24, -3.5, 2.2, 3.5), cyl(1.45, 0.1, M.steel, 24, -3.5, 4.25, 3.5)), V(-3.5, 4.6, 3.5), V(0, 4, 0));
    const tr = comp("trafo", l("Transformatör", "Transformer"), l("Yüksek gerilimi güvenli düşük gerilime indirir ve prizi parçalardan yalıtır. Yüksek frekansta çalıştığı için küçüktür.", "Steps the high voltage down to a safe low voltage and isolates the parts from the mains. It is small because it works at high frequency."),
      group(box(3, 2.6, 3, mat(0xd8b23a, 0.6), 0.5, 1.7, 0, 0.1), box(3.4, 0.6, 2.2, mat(0x2c2c2c, 0.7), 0.5, 3.1, 0, 0.05)), V(0.5, 3.6, 0), V(0, 5, 0));
    const sinks = comp("sinks", l("Soğutucular ve yarı iletkenler", "Heatsinks and switches"), l("Elektriği çok hızlı açıp kapatan transistörler bu alüminyum kanatlara bağlıdır. Isıyı fanın havasına verirler.", "Transistors that switch the current on and off very fast are fixed to these aluminium fins. They give their heat to the fan's air."),
      group(box(0.5, 4, 9, M.alu, -1.5, 2.2, -1, 0.05), box(0.5, 4, 9, M.alu, 3.5, 2.2, -1, 0.05), box(0.6, 0.8, 0.5, glowChip(), -1.1, 1.2, -3, 0.02), box(0.6, 0.8, 0.5, glowChip(), 3.1, 1.2, -3, 0.02)),
      V(3.5, 4.4, -4), V(0, 6, 0));
    const pcb = comp("pcb", l("Devre kartı ve çıkış kondansatörleri", "Circuit board and output capacitors"), l("Çıkıştaki küçük kondansatörler 12 V'u düzgün tutar. Kaliteli güç kaynağında bunlar ısıya dayanıklıdır.", "The small output capacitors keep the 12 V smooth. A good power supply uses heat-resistant ones."),
      group(box(W - 1, 0.12, D - 1, M.pcbGreen, 0, 0.3, 0, 0.02), ...[0, 1, 2, 3].map((i) => cyl(0.45, 1.6, M.black, 16, 4.5 + (i % 2) * 1.1, 1.1, 3 + Math.floor(i / 2) * 1.1))),
      V(5, 2, 3.5), V(0, 0, 0));
    const mod = group(box(0.1, H * 0.9, D, M.steel, W / 2, H / 2, 0, 0.02));
    for (const [y, z, w, c] of [[2, -4, 2.6, M.black], [2, -0.5, 2.6, M.black], [4.2, -4, 1.4, M.black], [4.2, -0.5, 1.4, M.black], [4.2, 2.5, 3.6, M.black], [6.2, -2, 1.4, M.black], [6.2, 1.5, 1.4, M.black]] as const) mod.add(box(0.4, 1.0, w, c, W / 2 + 0.15, y, z, 0.03));
    const out = comp("modular", l("Modüler kablo girişleri", "Modular cable sockets"), l("Kablolar buraya takılır: 24 pin anakart, 8 pin işlemci (CPU), PCIe veya 12V-2x6 ekran kartı, SATA. Yalnız kendi güç kaynağının kablolarını kullanın.", "Cables plug in here: 24-pin board, 8-pin CPU, PCIe or 12V-2x6 graphics, SATA. Use only the cables of that same power supply."),
      mod, V(W / 2 + 0.4, 6.9, 0), V(3, 0, 0));
    const comps = [shell, cover, ac, cap, tr, sinks, pcb, out];
    for (const c of comps) root.add(c.obj);
    return {
      root, comps, spinners: [fanObj.rotor],
      glows: sinks.obj.children.filter((m, i) => i >= 2) as THREE.Mesh[],
      flows: [
        { label: l("Elektrik: priz 230 V → kondansatör → transformatör → 12 V çıkış", "Power: wall 230 V → capacitor → transformer → 12 V out"), color: 0xffd23f, path: [V(-W / 2 - 2, 2.2, -3), V(-3.5, 2.2, -3), V(-3.5, 2.5, 3.5), V(0.5, 2.5, 0), V(5, 1.6, 3.5), V(W / 2 + 2, 2, -0.5)] },
        { label: l("Hava: fan → kanatlar → arka ızgara", "Air: fan → fins → rear grille"), color: 0x8fd3ff, path: [V(0, H + 3, 0), V(0, H - 1, 0), V(0, 3, -1), V(-W / 2 - 3, 4, -1)] },
      ],
      camera: V(18, 22, 24), target: V(0, 3, 0),
    };
  },
};

// ---------------------------------------------------------------- tower air cooler
const air: PartModel = {
  id: "air",
  title: l("Hava soğutucu (kule)", "Air cooler (tower)"),
  intro: l(
    "Kule soğutucu işlemcinin ısısını alır ve havaya verir. Bakır taban ısıyı toplar, ısı boruları yukarı taşır, ince kanatlar yayar, fan havayı kanatlardan geçirir. Elektrik pompası yoktur; bozulacak tek parçası fandır.",
    "A tower cooler takes the CPU's heat and gives it to the air. The copper base collects heat, heat pipes carry it up, thin fins spread it and the fan pushes air through them. It has no pump; the fan is its only wearing part.",
  ),
  where: l("İşlemcinin üstüne, termal macunun üzerine oturur. Fan kablosu anakartın CPU_FAN başlığına takılır.", "It sits on the CPU, over the thermal paste. The fan cable goes to the board's CPU_FAN header."),
  build() {
    const root = new THREE.Group();
    const cpuB = comp("cpu", l("İşlemci (altta)", "CPU (below)"), l("Isının kaynağı. Taban ile işlemci arasında ince bir termal macun katmanı olmalıdır.", "The source of the heat. A thin layer of thermal paste must sit between the base and the CPU."),
      group(box(5, 0.3, 5, M.pcbGreen, 0, 0.15, 0, 0.03), box(3.6, 0.25, 3.6, glowChip(), 0, 0.42, 0, 0.05)), V(2.5, 0.4, 2.5), V(0, 0, 0));
    const base = comp("base", l("Bakır taban", "Copper base"), l("İşlemciye değen düz yüzey. Bakır ısıyı çok iyi iletir. İlk takışta üstündeki koruyucu bandı çıkarın.", "The flat surface that touches the CPU. Copper conducts heat very well. Peel off its protective film before first use."),
      box(4, 0.6, 4, M.copper, 0, 0.85, 0, 0.05), V(-2, 0.9, 2), V(0, 1.2, 0));
    const pipes = group();
    for (const x of [-1.5, -0.5, 0.5, 1.5]) pipes.add(tube([V(x, 0.9, -0.3), V(x, 3, -0.6), V(x * 2.6, 6, -1.6), V(x * 2.6, 15, -1.6)], 0.3, M.copper), tube([V(x, 0.9, 0.3), V(x, 3, 0.6), V(x * 2.6, 6, 1.6), V(x * 2.6, 15, 1.6)], 0.3, M.copper));
    const pipeC = comp("pipes", l("Isı boruları", "Heat pipes"), l("İçlerinde az miktarda sıvı vardır. Sıvı altta buharlaşır, ısıyı yukarı taşır, kanatlarda yoğuşur ve geri iner. Bu döngü bakırdan çok daha hızlı ısı taşır.", "They hold a little liquid. It boils at the bottom, carries heat up, condenses in the fins and runs back down. This loop moves heat much faster than solid copper."),
      pipes, V(3.9, 15.3, 1.6), V(0, 0, 0));
    const fins = group(finStackFlat(13, 10, 5, 46));
    fins.rotation.z = Math.PI / 2;
    fins.position.set(0, 10.4, 0);
    const finC = comp("fins", l("Alüminyum kanatlar", "Aluminium fins"), l("Yüzlerce ince levha. Yüzey büyüdükçe hava daha çok ısı alır. Kanatlar tozlanırsa soğutma düşer.", "Hundreds of thin sheets. The larger the surface, the more heat the air takes. Dusty fins cool worse."),
      fins, V(-6, 14, 2.5), V(0, 6, 0));
    const f = fan(5.8, 2.4);
    f.fan.rotation.x = Math.PI / 2;
    f.fan.position.set(0, 10, 4);
    const fanC = comp("fan", l("Fan (120 mm)", "Fan (120 mm)"), l("Havayı kanatların arasından iter. Hızını anakart işlemci sıcaklığına göre ayarlar (PWM). Kasada hava önden arkaya akacak şekilde takılır.", "Pushes air through the fins. The board sets its speed from the CPU temperature (PWM). In the case, fit it so air flows front to back."),
      group(f.fan), V(5.6, 15.6, 5.4), V(0, 0, 7));
    const mount = comp("mount", l("Montaj kiti", "Mounting kit"), l("Soğutucuyu sokete bastırır. Her soket için ayrı parça gerekebilir. Vidaları çapraz sırayla, azar azar sıkın.", "Presses the cooler onto the socket. Each socket can need its own parts. Tighten the screws in a cross pattern, a little at a time."),
      group(box(9, 0.3, 1, M.steel, 0, 1.25, 0, 0.05), cyl(0.35, 1.2, M.steel, 12, -4.2, 0.9, 0), cyl(0.35, 1.2, M.steel, 12, 4.2, 0.9, 0)), V(4.2, 1.6, 0), V(0, 2.5, 0));
    const comps = [cpuB, base, pipeC, finC, fanC, mount];
    for (const c of comps) root.add(c.obj);
    return {
      root, comps, spinners: [f.rotor],
      glows: [cpuB.obj.children[1] as THREE.Mesh],
      flows: [
        { label: l("Isı: işlemci → taban → ısı boruları → kanatlar", "Heat: CPU → base → heat pipes → fins"), color: 0xff5a1f, path: [V(0, 0.5, 0), V(1.5, 1, 0.3), V(1.5, 3, 0.6), V(3.9, 6, 1.6), V(3.9, 14, 1.6)] },
        { label: l("Hava: önden fana → kanatlardan → arkaya", "Air: from the front into the fan → through the fins → out the back"), color: 0x8fd3ff, path: [V(0, 10, 11), V(0, 10, 4), V(0, 10, -2.5), V(0, 10, -9)] },
      ],
      camera: V(22, 20, 24), target: V(0, 7, 0),
    };
  },
};

// ---------------------------------------------------------------- AIO liquid cooler (240 mm)
const aio: PartModel = {
  id: "aio",
  title: l("Sıvı soğutucu (AIO)", "Liquid cooler (AIO)"),
  intro: l(
    "Hepsi bir arada (AIO) sıvı soğutucuda pompa sıvıyı işlemcinin üstünden radyatöre gönderir. Radyatördeki fanlar sıvıyı soğutur, soğuyan sıvı geri döner. Sıvı fabrikada doldurulmuştur; kullanıcı doldurmaz.",
    "In an all-in-one (AIO) liquid cooler a pump sends liquid from the CPU to a radiator. Fans on the radiator cool the liquid and the cool liquid comes back. It is filled at the factory; the user does not fill it.",
  ),
  where: l("Pompa bloğu işlemcinin üstüne, radyatör kasanın üstüne veya önüne vidalanır. Pompa kablosu AIO_PUMP veya CPU_FAN başlığına takılır.", "The pump block goes on the CPU; the radiator is screwed to the top or front of the case. The pump cable goes to the AIO_PUMP or CPU_FAN header."),
  build() {
    const root = new THREE.Group();
    const plate = comp("plate", l("Bakır soğuk plaka", "Copper cold plate"), l("İşlemciye değen yüzey. İçinde sıvının geçtiği çok ince kanallar vardır; ısı bu kanallardaki sıvıya geçer.", "The surface on the CPU. It has very fine channels inside; heat passes into the liquid flowing through them."),
      group(box(5, 0.3, 5, M.pcbGreen, 0, 0.15, 0, 0.03), box(4.2, 0.5, 4.2, M.copper, 0, 0.55, 0, 0.05)), V(-2, 0.9, 2), V(0, 0, 0));
    const rotor = group(cyl(1.6, 0.25, mat(0x5a5f66, 0.3, 0.6), 6, 0, 0, 0));
    rotor.position.set(0, 3.2, 0);
    const pump = comp("pump", l("Pompa", "Pump"), l("Sıvıyı sürekli döndürür. Pompa çalışmazsa işlemci birkaç saniyede ısınır; bu yüzden pompa her zaman tam hızda çalışmalıdır.", "Keeps the liquid moving. If the pump stops, the CPU heats up within seconds, so the pump should always run at full speed."),
      group(cyl(2.6, 2.4, plastic, 32, 0, 2.0, 0), cyl(2.0, 0.1, mat(0x101418, 0.2, 0.3, { emissive: 0x2f7bff, emissiveIntensity: 0.4 }), 32, 0, 3.25, 0), rotor), V(2.6, 3.6, 0), V(0, 3, 0));
    const rx = 18;
    const hot = [V(0.8, 2.6, -1.8), V(1.5, 3, -6), V(rx - 5, 11, -10), V(rx - 1.5, 12, -11)];
    const cold = [V(rx - 1.5, 12, -7), V(rx - 6, 9, -5), V(2.5, 3, -2), V(-0.8, 2.6, -1.8)];
    const tubes = comp("tubes", l("Hortumlar", "Tubes"), l("Biri sıcak sıvıyı radyatöre götürür, öteki soğuyan sıvıyı geri getirir. Hortumları sert bükmeyin; sıvı akışı azalır.", "One takes hot liquid to the radiator, the other brings the cooled liquid back. Do not bend the tubes sharply; flow drops."),
      group(tube(hot, 0.45, sleeve), tube(cold, 0.45, sleeve)), V(rx - 6, 10.5, -8), V(0, 0, 0));
    const radG = group(box(2.8, 12.4, 27.5, M.black, rx, 8, 0, 0.1));
    for (let i = 0; i < 60; i++) radG.add(box(2.6, 11, 0.06, M.alu, rx, 8, -12.4 + i * 0.42, 0));
    radG.add(box(2.8, 13, 1.4, M.black, rx, 8, -13.6, 0.1), box(2.8, 13, 1.4, M.black, rx, 8, 13.6, 0.1));
    const rad = comp("rad", l("Radyatör", "Radiator"), l("Sıvı ince borulardan geçer; boruların arasındaki kanatlar ısıyı havaya verir. Adı uzunluğundan gelir: 240 mm iki 120 mm fan taşır.", "The liquid flows through thin tubes; the fins between them give heat to the air. The name is its length: a 240 mm radiator carries two 120 mm fans."),
      radG, V(rx, 14.6, 8), V(2, 0, 0));
    const spinners: THREE.Object3D[] = [];
    const fansG = group();
    for (const z of [-6.2, 6.2]) {
      const f = fan(5.8, 2.4);
      f.fan.rotation.z = Math.PI / 2;
      f.fan.position.set(rx + 2.7, 8, z);
      fansG.add(f.fan);
      spinners.push(f.rotor);
    }
    const fans = comp("fans", l("Radyatör fanları", "Radiator fans"), l("Havayı radyatörden geçirir. Üstte takılan radyatörde sıcak havayı dışarı atacak şekilde döner.", "Push air through the radiator. On a top-mounted radiator they blow the warm air out of the case."),
      fansG, V(rx + 4, 14, -6), V(6, 0, 0));
    const comps = [plate, pump, tubes, rad, fans];
    spinners.push(rotor);
    for (const c of comps) root.add(c.obj);
    return {
      root, comps, spinners,
      glows: [],
      flows: [
        { label: l("Sıcak sıvı: pompa → radyatör", "Hot liquid: pump → radiator"), color: 0xff5a1f, path: [V(0, 1, 0), ...curvePts(hot)] },
        { label: l("Soğumuş sıvı: radyatör → pompa", "Cooled liquid: radiator → pump"), color: 0x4fa3ff, path: [...curvePts(cold), V(0, 1, 0)] },
        { label: l("Hava: fanlar → radyatör → dışarı", "Air: fans → radiator → out"), color: 0x8fd3ff, path: [V(rx + 8, 8, 6.2), V(rx + 2.7, 8, 6.2), V(rx - 4, 8, 6.2)] },
      ],
      camera: V(4, 26, 40), target: V(9, 5, 0),
    };
  },
};

// ---------------------------------------------------------------- case fan (120 mm, standing, air along -z)
const casefan: PartModel = {
  id: "casefan",
  title: l("Kasa fanı (120 mm)", "Case fan (120 mm)"),
  intro: l(
    "Kasa fanları serin havayı içeri alır, sıcak havayı dışarı atar. Yaygın düzen: önden içeri, arkadan ve üstten dışarı. Fanın yönü çerçevesindeki ok işaretlerinde yazar.",
    "Case fans bring cool air in and push warm air out. A common layout: in at the front, out at the back and top. The direction is shown by arrows on the frame.",
  ),
  where: l("Kasanın önüne, arkasına veya üstüne dört vidayla takılır; kablosu anakartın SYS_FAN başlığına gider.", "It is screwed with four screws to the front, back or top of the case; its cable goes to the board's SYS_FAN header."),
  build() {
    const root = new THREE.Group();
    const S = 12, cy = 6.4, T = 2.5;
    const frameG = group();
    for (const [x, y, w, h] of [[0, cy + S / 2 - 0.4, S, 0.8], [0, cy - S / 2 + 0.4, S, 0.8], [-S / 2 + 0.4, cy, 0.8, S], [S / 2 - 0.4, cy, 0.8, S]] as const) frameG.add(box(w, h, T, plastic, x, y, 0, 0.1));
    for (const [x, y] of [[-5.25, 5.25], [5.25, 5.25], [-5.25, -5.25], [5.25, -5.25]] as const) frameG.add(cyl(0.5, T + 0.05, M.black, 16, x, cy + y, 0).rotateX(Math.PI / 2));
    const frame = comp("frame", l("Çerçeve", "Frame"), l("Kenardaki dört delik standart vida yeridir (120 mm fanda 105 mm arayla). Çerçevedeki oklar dönüş ve hava yönünü gösterir.", "The four corner holes are the standard screw points (105 mm apart on a 120 mm fan). Arrows on the frame show spin and air direction."),
      frameG, V(5.25, cy + 5.25, 1.4), V(0, 0, 0));
    const f = fan(5.4, 2.0);
    f.fan.rotation.x = Math.PI / 2;
    f.fan.position.set(0, cy, 0);
    (f.fan.children[0] as THREE.Mesh).visible = false;
    const blades = comp("blades", l("Kanatlar", "Blades"), l("Eğik kanatlar dönerken havayı bir yüzden öbür yüze iter. Kanat biçimi ya çok hava taşımaya (kasa) ya da sık yüzeye basınç vermeye (radyatör) göre seçilir.", "Angled blades push air from one face to the other as they turn. The shape is made either for much airflow (case) or for pressure through dense fins (radiator)."),
      f.fan, V(3.5, cy + 2, 1.3), V(0, 0, 5));
    const struts = group(cyl(2.0, 0.6, plastic, 24, 0, cy, -1.0).rotateX(Math.PI / 2));
    for (let i = 0; i < 4; i++) {
      const s = box(4.4, 0.35, 0.3, plastic, 0, 0, 0, 0.02);
      const p = new THREE.Group();
      p.position.set(0, cy, -1.1);
      p.rotation.z = Math.PI / 4 + (i * Math.PI) / 2;
      s.position.x = 3.6;
      p.add(s);
      struts.add(p);
    }
    const motor = comp("motor", l("Motor ve kollar", "Motor and struts"), l("Ortadaki küçük motor kanatları döndürür; yatak (bilye veya sıvı) sessiz ve uzun ömürlü olmasını sağlar. Kolların olduğu yüz havanın çıktığı yüzdür.", "The small motor in the middle turns the blades; its bearing (ball or fluid) keeps it quiet and long-lived. The side with the struts is where the air comes out."),
      struts, V(0, cy, -1.5), V(0, 0, -5));
    const cable = comp("cable", l("4 pin PWM kablo", "4-pin PWM cable"), l("Pinler: toprak, 12 V, hız bilgisi (devir) ve PWM. Anakart PWM pini ile fan hızını değiştirir. 3 pinli fanda hız gerilimle ayarlanır.", "Pins: ground, 12 V, speed signal (RPM) and PWM. The board changes fan speed over the PWM pin. A 3-pin fan is controlled by voltage."),
      group(tube([V(S / 2 - 0.5, cy - S / 2 + 1, -1), V(S / 2 + 2, 1, -1), V(S / 2 + 5, 0.6, 2)], 0.15, sleeve), box(1.0, 0.6, 1.2, M.black, S / 2 + 5, 0.6, 2.6, 0.05)), V(S / 2 + 5, 1.4, 2.6), V(3, 0, 0));
    const comps = [frame, blades, motor, cable];
    for (const c of comps) root.add(c.obj);
    return {
      root, comps, spinners: [f.rotor],
      glows: [],
      flows: [
        { label: l("Hava: ön yüz → kanatlar → kolların olduğu arka yüz", "Air: open face → blades → strut side"), color: 0x8fd3ff, path: [V(-2, cy + 2, 10), V(-2, cy + 2, 0), V(-2, cy + 2, -10)] },
        { label: l("Hava (ikinci akış)", "Air (second stream)"), color: 0x8fd3ff, path: [V(2.5, cy - 2.5, 10), V(2.5, cy - 2.5, 0), V(2.5, cy - 2.5, -10)] },
      ],
      camera: V(18, 14, 18), target: V(0, cy, 0),
    };
  },
};

// ---------------------------------------------------------------- HDD (3.5", cover lifts off)
const hdd: PartModel = {
  id: "hdd",
  title: l("Sabit disk (HDD)", "Hard disk (HDD)"),
  intro: l(
    "HDD veriyi dönen manyetik plaklarda saklar. Bir kol, okuma kafasını plağın üstünde gezdirir. Ucuza büyük kapasite verir ama SSD'den çok daha yavaştır, çünkü kafa ve plak hareket etmek zorundadır.",
    "An HDD stores data on spinning magnetic platters. An arm moves the read head over the platter. It gives large capacity cheaply but is much slower than an SSD, because the head and platter must move.",
  ),
  where: l("Kasanın 3,5\" yuvasına vidalanır veya kızakla takılır. Bir SATA veri, bir SATA güç kablosu alır.", "It is screwed or slid into the case's 3.5\" bay. It takes one SATA data and one SATA power cable."),
  build() {
    const root = new THREE.Group();
    const Lx = 14.7, H = 2.6, D = 10.2;
    const px = -1.8;
    const baseC = comp("base", l("Alüminyum gövde", "Aluminium body"), l("Parçaları tam hizada tutan dökme gövde. İçi tozsuzdur; açılırsa disk bozulur.", "A cast body that holds the parts in exact line. The inside is dust-free; opening it ruins the disk."),
      group(box(Lx, 0.4, D, M.alu, 0, 0.2, 0, 0.1), box(Lx, H - 0.4, 0.3, M.alu, 0, H / 2 + 0.2, -D / 2 + 0.15, 0.05), box(Lx, H - 0.4, 0.3, M.alu, 0, H / 2 + 0.2, D / 2 - 0.15, 0.05), box(0.3, H - 0.4, D, M.alu, -Lx / 2 + 0.15, H / 2 + 0.2, 0, 0.05), box(0.3, H - 0.4, D, M.alu, Lx / 2 - 0.15, H / 2 + 0.2, 0, 0.05)),
      V(-Lx / 2 + 0.6, H, -D / 2 + 0.6), V(0, 0, 0));
    const spin = group(cyl(4.75, 0.12, mat(0xcfd6de, 0.12, 1), 64, 0, 0, 0), cyl(4.75, 0.12, mat(0xcfd6de, 0.12, 1), 64, 0, 0.6, 0), cyl(1.4, 1.35, M.steel, 24, 0, 0.075, 0), box(3.0, 0.02, 0.15, mat(0x8a94a0, 0.3, 0.8), 2.6, 0.67, 0, 0));
    spin.position.set(px, 1.0, 0);
    const platter = comp("platter", l("Manyetik plaklar", "Magnetic platters"), l("Veri plak yüzeyinde küçük manyetik alanlar olarak durur. Plaklar dakikada 5400 veya 7200 kez döner. Kapasite plak sayısına ve sıklığına bağlıdır.", "Data sits on the platter surface as tiny magnetic areas. Platters spin 5400 or 7200 times a minute. Capacity depends on platter count and density."),
      group(spin), V(px + 3, 1.8, 2.5), V(0, 4, 0));
    const arm = new THREE.Group();
    arm.position.set(4.2, 1.3, 3.2);
    const blade = box(6.2, 0.1, 0.7, M.steel, -3.0, 0, 0, 0.02);
    arm.add(blade, box(6.2, 0.1, 0.7, M.steel, -3.0, 0.6, 0, 0.02), box(0.5, 0.15, 0.35, mat(0x333333, 0.4), -6.0, 0.08, 0, 0.02), cyl(0.7, 1.8, M.steel, 20, 0, 0, 0));
    arm.rotation.y = -0.35;
    const armC = comp("arm", l("Kol ve okuma-yazma kafası", "Arm and read/write head"), l("Kafa plağa değmez: plağın döndürdüğü hava yastığı üstünde, saç telinden çok daha ince bir aralıkla uçar. Darbe alırsa kafa plağa çarpabilir.", "The head never touches the platter: it flies on the air cushion the spinning platter makes, much closer than a hair's width. A knock can make the head hit the platter."),
      group(arm), V(1.0, 2.2, 3.2), V(0, 6, 0));
    const coil = comp("coil", l("Ses bobini motoru", "Voice coil motor"), l("Mıknatıs ve bobin kolu çok hızlı ve hassas döndürür. Kafa istenen izi milisaniyeler içinde bulur.", "A magnet and coil turn the arm very fast and very precisely. The head finds the wanted track in milliseconds."),
      group(box(1.9, 0.5, 3, mat(0x7a7e86, 0.3, 0.8), 6.0, 0.65, 3.2, 0.08)), V(5.6, 1.2, 3.2), V(0, 3, 0));
    const cover = comp("cover", l("Kapak", "Cover"), l("Diskin içini tozdan korur (burada saydam çizildi). Büyük disklerde içi helyumla doldurulur; helyum havadan hafif olduğu için daha çok plak sığar.", "Keeps dust out (drawn see-through here). Large drives are filled with helium; helium is lighter than air, so more platters fit."),
      box(Lx - 0.1, 0.15, D - 0.1, mat(0xbfc4ca, 0.35, 0.8, { transparent: true, opacity: 0.3, depthWrite: false }), 0, H + 0.075, 0, 0.05), V(-4, H + 0.3, -2), V(0, 9, 0));
    const pcbG = group(box(10, 0.15, 8.5, M.pcbGreen, 1, -0.075, 0, 0.02), box(1.2, 0.12, 1.2, glowChip(), 1, -0.22, 0, 0.02), box(0.8, 0.1, 1.0, glowChip(), 3, -0.22, 1.6, 0.02));
    const pcb = comp("pcb", l("Denetleyici kart (altta)", "Controller board (below)"), l("Kafadan gelen zayıf sinyali veriye çevirir ve motoru yönetir. Küçük bir önbellek de buradadır.", "Turns the weak signal from the head into data and drives the motor. A small cache is here too."),
      pcbG, V(1, -0.2, 3.5), V(0, -4, 0));
    const conn = comp("conn", l("SATA veri ve güç girişi", "SATA data and power"), l("Kısa yuva veri (7 pin), uzun yuva güç (15 pin) içindir. İkisi de L biçimlidir; ters takılmaz.", "The short socket is data (7-pin), the long one power (15-pin). Both are L-shaped, so they only fit one way."),
      group(box(0.8, 0.7, 1.6, M.black, Lx / 2 + 0.4, 0.6, -2.8, 0.03), box(0.8, 0.7, 3.0, M.black, Lx / 2 + 0.4, 0.6, -0.2, 0.03)), V(Lx / 2 + 0.4, 1.2, -1.5), V(3, 0, 0));
    const comps = [baseC, platter, armC, coil, cover, pcb, conn];
    for (const c of comps) root.add(c.obj);
    return {
      root, comps, spinners: [spin],
      glows: pcbG.children.slice(1) as THREE.Mesh[],
      flows: [{ label: l("Veri: plak → kafa → kol → denetleyici → SATA", "Data: platter → head → arm → controller → SATA"), color: 0x4fa3ff, path: [V(px + 1.5, 1.6, 1.0), V(4.2, 1.6, 3.2), V(5.6, 0.2, 2.5), V(3, -0.4, 0), V(Lx / 2 + 2, 0.6, -2.8)] }],
      tick(t, k) {
        arm.rotation.y = -0.35 + k * 0.28 * Math.sin(t * 2.7) * Math.sin(t * 1.1 + 0.6);
      },
      camera: V(14, 17, 18), target: V(0, 1, 0),
    };
  },
};

// ---------------------------------------------------------------- SATA SSD (2.5")
const sataSsd: PartModel = {
  id: "satassd",
  title: l("SSD (2,5\" SATA)", "SSD (2.5\" SATA)"),
  intro: l(
    "2,5\" SATA SSD, M.2 SSD ile aynı türden flaş yongalar kullanır ama eski SATA bağlantısıyla çalışır. SATA en çok yaklaşık 600 MB/s taşır; NVMe SSD bunun birkaç katını taşır. Yine de HDD'den çok daha hızlıdır.",
    "A 2.5\" SATA SSD uses the same kind of flash chips as an M.2 SSD but works over the older SATA link. SATA carries at most about 600 MB/s; an NVMe SSD carries several times more. It is still much faster than an HDD.",
  ),
  where: l("Kasanın 2,5\" yuvasına vidalanır. Bir SATA veri kablosu anakarta, bir SATA güç kablosu güç kaynağına gider.", "It is screwed into the case's 2.5\" bay. A SATA data cable goes to the board and a SATA power cable to the power supply."),
  build() {
    const root = new THREE.Group();
    const Lx = 10, D = 7;
    const bottom = comp("bottom", l("Alt gövde", "Bottom shell"), l("Yan ve alttaki vida delikleri kasadaki yuvaya uyar.", "The screw holes on the side and bottom fit the case bay."),
      box(Lx, 0.3, D, M.alu, 0, 0.15, 0, 0.1), V(4, 0.3, 3), V(0, -1.5, 0));
    const pcb = comp("pcb", l("Devre kartı", "Circuit board"), l("Gövdeden küçüktür; gövdenin çoğu boştur.", "It is smaller than the shell; most of the shell is empty."),
      box(6, 0.1, 6, M.pcbGreen, -1.6, 0.4, 0, 0.02), V(-1.6, 0.5, 2.8), V(0, 0, 0));
    const ctrl = comp("ctrl", l("Denetleyici", "Controller"), l("SATA isteğini alır ve flaş yongalarına dağıtır.", "Takes the SATA request and spreads it over the flash chips."),
      box(1.3, 0.12, 1.3, glowChip(), -3, 0.5, -1.2, 0.03), V(-3, 0.6, -1.2), V(0, 1.6, 0));
    const nand = comp("nand", l("NAND flaş yongaları", "NAND flash chips"), l("Veriyi elektrik olmadan da tutar.", "Keep data without power."),
      group(box(1.6, 0.15, 1.6, glowChip(), -0.2, 0.52, -1.2, 0.03), box(1.6, 0.15, 1.6, glowChip(), -0.2, 0.52, 1.4, 0.03)), V(-0.2, 0.65, 1.4), V(0, 2.2, 0));
    const conn = comp("conn", l("SATA veri ve güç girişi", "SATA data and power"), l("HDD ile aynı bağlantılardır: kısa yuva veri, uzun yuva güç.", "The same sockets as on an HDD: short one data, long one power."),
      group(box(0.6, 0.5, 1.2, M.black, -Lx / 2 + 0.3, 0.45, -2.2, 0.03), box(0.6, 0.5, 2.2, M.black, -Lx / 2 + 0.3, 0.45, 0.3, 0.03)), V(-Lx / 2, 0.8, -1), V(-2.5, 0, 0));
    const top = comp("top", l("Üst kapak", "Top cover"), l("Etiketin olduğu kapak. İçi tozdan ve darbeden korunur.", "The cover with the label. It protects the inside from dust and knocks."),
      group(box(Lx, 0.25, D, mat(0x2b2f36, 0.4, 0.5), 0, 0.85, 0, 0.1), box(6, 0.02, 4, mat(0xd8dde3, 0.5), 1, 0.98, 0, 0.01)), V(3, 1.1, -2.5), V(0, 4, 0));
    const comps = [bottom, pcb, ctrl, nand, conn, top];
    for (const c of comps) root.add(c.obj);
    return {
      root, comps, spinners: [],
      glows: [ctrl.obj as THREE.Mesh, ...(nand.obj.children as THREE.Mesh[])],
      flows: [{ label: l("Veri: SATA kablosu → denetleyici → flaş", "Data: SATA cable → controller → flash"), color: 0x4fa3ff, path: [V(-Lx / 2 - 2.5, 0.5, -2.2), V(-3, 0.7, -1.2), V(-0.2, 0.75, -1.2), V(-0.2, 0.75, 1.4)] }],
      camera: V(9, 10, 12), target: V(0, 0.6, 0),
    };
  },
};

// ---------------------------------------------------------------- monitor (27", standing)
const monitor: PartModel = {
  id: "monitor",
  title: l("Monitör", "Monitor"),
  intro: l(
    "Monitör ekran kartının hazırladığı kareleri gösterir. Arkadaki ışık (arka aydınlatma) her zaman yanar; önündeki sıvı kristal katman her pikselde ne kadar ışık geçeceğini seçer. Renk filtresi pikseli kırmızı, yeşil ve mavi alt piksellere böler.",
    "The monitor shows the frames the graphics card makes. The light at the back (backlight) is always on; the liquid crystal layer in front chooses how much light passes at each pixel. A colour filter splits each pixel into red, green and blue sub-pixels.",
  ),
  where: l("Masada durur. Kablosu ekran kartının çıkışına takılır; ekran kartı yoksa anakartın arka çıkışına.", "It stands on the desk. Its cable goes to the graphics card's output, or to the board's rear output if there is no graphics card."),
  build() {
    const root = new THREE.Group();
    const W = 61, H = 35, cy = 30;
    const screenMat = mat(0x050608, 0.25, 0, { emissive: 0x000000, emissiveIntensity: 1 }).clone();
    const lcd = comp("lcd", l("Sıvı kristal katman ve renk filtresi", "Liquid crystal layer and colour filter"), l("Her piksel üç alt pikselden oluşur. Sıvı kristaller ışığı açar veya kısar; böylece renk ve parlaklık oluşur. 2560 × 1440 ekranda yaklaşık 3,7 milyon piksel vardır.", "Each pixel has three sub-pixels. Liquid crystals open or dim the light, which makes colour and brightness. A 2560 × 1440 screen has about 3.7 million pixels."),
      group(box(W, H, 0.6, screenMat, 0, cy, 0.6, 0.2), box(W + 1, H + 1, 0.4, M.black, 0, cy, 0.3, 0.4)), V(-W / 2 + 4, cy + H / 2 - 3, 1.2), V(0, 0, 10));
    const backlight = comp("back", l("Arka aydınlatma", "Backlight"), l("LED'ler ve ışığı yayan levhalar ekranın tamamını eşit aydınlatır. Parlaklık ayarı bu ışığı değiştirir.", "LEDs and light-spreading sheets light the whole screen evenly. The brightness setting changes this light."),
      box(W - 1, H - 1, 0.5, mat(0xe8eef8, 0.4, 0, { emissive: 0x9fb4d9, emissiveIntensity: 0.25 }), 0, cy, -0.3, 0.1), V(W / 2 - 6, cy - H / 2 + 4, -0.5), V(0, 0, -6));
    const boardG = group(box(14, 9, 0.3, M.pcbGreen, 8, cy - 6, -1.2, 0.03), box(2, 0.3, 2, glowChip(), 8, cy - 6, -1.45, 0.02).rotateX(Math.PI / 2));
    const scaler = comp("scaler", l("Görüntü işlemcisi kartı", "Display controller board"), l("Kablodan gelen görüntüyü alır, panelin çözünürlüğüne uydurur ve her satırı panele gönderir. Menü ayarlarını da bu kart yönetir.", "Takes the picture from the cable, fits it to the panel's resolution and sends each row to the panel. It also runs the on-screen menu."),
      boardG, V(8, cy - 6, -1.6), V(0, 0, -14));
    const shell = comp("shell", l("Arka kasa ve bağlantılar", "Back shell and ports"), l("HDMI ve DisplayPort girişleri buradadır. Yüksek yenileme hızı (ör. 144 Hz) için çoğu zaman DisplayPort gerekir.", "HDMI and DisplayPort inputs are here. High refresh rates (e.g. 144 Hz) often need DisplayPort."),
      group(box(W - 6, H - 6, 3, plastic, 0, cy, -3, 1.0), box(1.8, 0.8, 0.5, M.black, -4, cy - 12, -4.6, 0.05), box(1.8, 0.8, 0.5, M.black, -1, cy - 12, -4.6, 0.05), box(1.8, 0.8, 0.5, M.black, 2, cy - 12, -4.6, 0.05)),
      V(-4, cy - 12, -5), V(0, 0, -24));
    const stand = comp("stand", l("Ayak", "Stand"), l("Yükseklik ve eğim ayarı verir. Ekranın üst kenarı göz hizasında veya biraz altında olmalıdır. Arkadaki dört delik (VESA) duvar kolu içindir.", "Gives height and tilt. The top edge of the screen should be at or a little below eye level. The four holes at the back (VESA) are for a wall arm."),
      group(box(5, 22, 2, M.alu, 0, 12, -6, 0.6), box(24, 1, 18, M.alu, 0, 0.5, -3, 0.5)), V(0, 14, -7.2), V(0, 0, 0));
    const comps = [lcd, backlight, scaler, shell, stand];
    for (const c of comps) root.add(c.obj);
    const screen = lcd.obj.children[0] as THREE.Mesh;
    const sm = screen.material as THREE.MeshStandardMaterial;
    const col = new THREE.Color();
    return {
      root, comps, spinners: [],
      glows: [boardG.children[1] as THREE.Mesh],
      flows: [{ label: l("Görüntü: kablo → görüntü işlemcisi → panel", "Picture: cable → controller → panel"), color: 0x3ddc84, path: [V(-1, cy - 12, -12), V(-1, cy - 12, -4.6), V(8, cy - 6, -1.6), V(8, cy, 0.2), V(-20, cy + 10, 1.2)] }],
      tick(t, k) {
        if (screen.userData.selected) return;
        col.setHSL((t * 0.08) % 1, 0.55, 0.45);
        sm.emissive.copy(col).multiplyScalar(k);
      },
      camera: V(40, 44, 70), target: V(0, cy - 4, 0),
    };
  },
};

// ---------------------------------------------------------------- thermal paste (cooler base presses down, paste spreads)
const paste: PartModel = {
  id: "paste",
  title: l("Termal macun", "Thermal paste"),
  intro: l(
    "İşlemci kapağı ve soğutucu tabanı düz görünür, ama aralarında çok küçük boşluklar kalır. Bu boşluklardaki hava ısıyı kötü iletir. Termal macun boşlukları doldurur ve ısının soğutucuya geçmesini kolaylaştırır.",
    "The CPU lid and the cooler base look flat, but tiny gaps stay between them. Air in these gaps conducts heat badly. Thermal paste fills the gaps and helps heat pass to the cooler.",
  ),
  where: l("İşlemcinin kapağının ortasına bezelye büyüklüğünde konur; soğutucu bastırınca yayılır. Soğutucuyu her söküşte eski macunu silin ve yenisini koyun.", "A pea-sized dot goes in the middle of the CPU lid; it spreads when the cooler presses down. Each time the cooler comes off, wipe the old paste and apply new."),
  build() {
    const root = new THREE.Group();
    const cpuC = comp("cpu", l("İşlemci kapağı", "CPU lid"), l("Isının çıktığı yüzey. Macunu bunun ortasına koyun.", "The surface the heat comes out of. Put the paste in its middle."),
      group(box(5, 0.3, 5, M.pcbGreen, 0, 0.15, 0, 0.03), box(3.6, 0.3, 3.6, glowChip(), 0, 0.45, 0, 0.05)), V(1.8, 0.7, 1.8), V(0, 0, 0));
    const blob = new THREE.Mesh(new THREE.SphereGeometry(0.45, 24, 16), mat(0x9aa3ad, 0.7));
    blob.position.set(0, 1.05, 0);
    blob.castShadow = true;
    const pasteC = comp("paste", l("Macun (bezelye büyüklüğünde)", "Paste (pea-sized)"), l("Az macun yeterlidir: basınç onu ince bir katmana yayar. Çok macun yanlardan taşar ve fayda getirmez; az macun bazı yerleri kuru bırakır.", "A little is enough: pressure spreads it into a thin layer. Too much squeezes out the sides and does not help; too little leaves dry spots."),
      group(blob), V(0, 1.2, 0), V(0, 0, 0));
    const coolerG = group(box(4.2, 0.6, 4.2, M.copper, 0, 0, 0, 0.05), box(4.2, 2.4, 4.2, M.alu, 0, 1.5, 0, 0.1));
    coolerG.position.y = 3.6;
    const coolerC = comp("cooler", l("Soğutucu tabanı", "Cooler base"), l("Bakır taban macunun üstüne basar. Taban düz iner; döndürerek veya kaydırarak oturtmayın.", "The copper base presses onto the paste. Lower it straight; do not twist or slide it into place."),
      group(coolerG), V(-2.1, 4.6, 2.1), V(0, 4, 0));
    // Magnified cut: two rough surfaces with paste filling the gaps.
    const zoom = new THREE.Group();
    zoom.position.set(9, 0.2, 0);
    const fills: THREE.Mesh[] = [];
    for (let i = 0; i < 16; i++) {
      const x = -3.75 + i * 0.5;
      const lo = 0.6 + 0.35 * Math.abs(Math.sin(i * 1.7));
      const hi = 0.6 + 0.35 * Math.abs(Math.cos(i * 2.3));
      zoom.add(box(0.5, lo, 2.4, M.steel, x, lo / 2, 0, 0));
      zoom.add(box(0.5, hi, 2.4, M.copper, x, 2.4 - hi / 2, 0, 0));
      const gap = 2.4 - lo - hi;
      const f = new THREE.Mesh(new THREE.BoxGeometry(0.5, gap, 2.3), mat(0x9aa3ad, 0.7));
      f.position.set(x, lo + gap / 2, 0);
      f.scale.y = 0.001;
      f.userData.full = 1;
      fills.push(f);
      zoom.add(f);
    }
    const zoomC = comp("gaps", l("Büyütülmüş kesit: küçük boşluklar", "Magnified cut: tiny gaps"), l("Gerçekte bu tümsekler gözle görülmez. Çalıştırınca gri macun boşlukları doldurur; hava kalmaz ve ısı daha kolay geçer.", "In reality these bumps are too small to see. Press play and the grey paste fills the gaps; no air stays and heat passes more easily."),
      zoom, V(9, 2.8, 1.2), V(0, 0, 0));
    const comps = [cpuC, pasteC, coolerC, zoomC];
    for (const c of comps) root.add(c.obj);
    return {
      root, comps, spinners: [],
      glows: [cpuC.obj.children[1] as THREE.Mesh],
      flows: [{ label: l("Isı: işlemci → macun → soğutucu", "Heat: CPU → paste → cooler"), color: 0xff5a1f, path: [V(0, 0.4, 0), V(0, 0.7, 0), V(0, 1.4, 0), V(0, 4, 0)] }],
      tick(_t, k) {
        coolerG.position.y = 3.6 - 2.65 * k;
        const s = 1 + 3.2 * k;
        blob.scale.set(s, Math.max(0.12, 1 - 0.88 * k), s);
        blob.position.y = 0.6 + 0.45 * blob.scale.y;
        for (const f of fills) f.scale.y = Math.max(0.001, k);
      },
      camera: V(8, 10, 16), target: V(4, 1.5, 0),
    };
  },
};


// ---------------------------------------------------------------- front panel header (2 × 5 pins, common Intel layout)
const fpanel: PartModel = {
  id: "fpanel",
  title: l("Ön panel başlığı", "Front panel header"),
  intro: l(
    "Kasanın güç düğmesi, reset düğmesi ve ışıkları anakarta bu küçük pinlerle bağlanır. Yaygın düzen 2 × 5 pindir; bir pin yeri boştur (anahtar). Düzen kartlar arasında değişebilir: kendi kartının kitapçığına bak.",
    "The case's power button, reset button and lights connect to the board through these small pins. A common layout is 2 × 5 pins with one place empty (the key). Layouts can differ between boards: check your board's manual.",
  ),
  where: l("Anakartın sağ alt köşesinde, genellikle \"F_PANEL\" veya \"JFP1\" yazar.", "At the board's bottom-right corner, usually marked \"F_PANEL\" or \"JFP1\"."),
  build() {
    const root = new THREE.Group();
    const P = 0.6; // pin pitch, drawn 2.4 × real size so the pins can be seen
    const x = (i: number) => (i - 2) * P;
    const zTop = -P / 2, zBot = P / 2;
    const pinsG = group(box(5 * P + 0.4, 0.25, 2 * P + 0.4, M.black, 0, 0.12, 0, 0.03));
    for (let i = 0; i < 5; i++) for (const z of [zTop, zBot]) if (!(i === 4 && z === zBot)) pinsG.add(box(0.15, 1.4, 0.15, M.gold, x(i), 0.9, z, 0));
    const pins = comp("pins", l("Pinler (2 × 5, bir yer boş)", "Pins (2 × 5, one place empty)"), l("Üst sıra tek numaralı (1, 3, 5, 7, 9), alt sıra çift numaralıdır (2, 4, 6, 8). 10 numaranın yeri boştur; fişler ters takılmasın diye.", "The top row is odd-numbered (1, 3, 5, 7, 9), the bottom row even (2, 4, 6, 8). Place 10 is empty, so plugs do not go on the wrong way."),
      pinsG, V(x(4), 1.8, zBot), V(0, 0, 0));
    const plugs: THREE.Object3D[] = [];
    const wire = (pts: THREE.Vector3[], c: number) => tube(pts, 0.07, mat(c, 0.7));
    // Each wire ends at its light or button on the case side; points are in the plug's frame when it is seated (y = 0.95).
    const plug = (i0: number, n: number, z: number, wires: number[], label: string, end: THREE.Vector3) => {
      const g = group(box(n * P - 0.05, 0.9, 0.5, mat(0x1c1c1c, 0.7), x(i0) + ((n - 1) * P) / 2, 0, z, 0.05));
      const e = end.clone().sub(V(0, 0.95, 0));
      wires.forEach((c, k) => {
        const w0 = V(x(i0 + k), 0.45, z);
        const mid = w0.clone().lerp(e, 0.5);
        mid.y = 1.6;
        g.add(wire([w0, V(w0.x, 1.0, z + Math.sign(e.z) * 0.4), mid, e.clone().add(V((k - 0.5) * 0.25, 0, -Math.sign(e.z) * 0.35))], c));
      });
      g.position.y = 1.9;
      g.userData.label = label;
      plugs.push(g);
      return g;
    };
    const hdd = comp("hdd", l("HDD LED + (1) ve − (3)", "HDD LED + (1) and − (3)"), l("Disk çalışınca kasanın disk ışığı yanıp söner. LED tek yönde çalışır: + ucu 1 numaraya. Ters takılırsa yanmaz ama bir şey bozulmaz.", "The case's drive light blinks while the drive works. An LED works one way only: + goes to pin 1. On the wrong way it stays dark, but nothing breaks."),
      plug(0, 2, zTop, [0xd23b3b, 0x111111], "HDD LED", V(-1.2, 1.5, -4.2)), V(x(0.5), 3, zTop - 0.3), V(0, 0, -1.5));
    const rst = comp("reset", l("Reset düğmesi (5, 7)", "Reset switch (5, 7)"), l("Basınca bilgisayar yeniden başlar. Düğmenin yönü yoktur. Yeni kasaların bazılarında reset düğmesi yoktur.", "Pressing it restarts the PC. The switch has no direction. Some new cases have no reset button."),
      plug(2, 2, zTop, [0x2f7bff, 0xe0e0e0], "RESET", V(1.2, 1.5, -4.4)), V(x(2.5), 3, zTop - 0.3), V(0, 0, -1.5));
    const pled = comp("pled", l("Güç LED + (2) ve − (4)", "Power LED + (2) and − (4)"), l("Bilgisayar açıkken yanar. + ucu 2 numaraya. Bazı kasalarda 3 pinli tek fiştir; ortası boştur.", "Lights while the PC is on. + goes to pin 2. On some cases it is one 3-pin plug with the middle empty."),
      plug(0, 2, zBot, [0x3ddc84, 0x111111], "POWER LED", V(-1.2, 1.5, 4.2)), V(x(0.5), 3, zBot + 0.3), V(0, 0, 1.5));
    const psw = comp("pwr", l("Güç düğmesi (6, 8)", "Power switch (6, 8)"), l("Kısa basış bilgisayarı açar. Düğme iki pini bir an birbirine bağlar; anakart bunu görür. Yönü yoktur. Yanlış pinde olursa düğme hiçbir şey yapmaz.", "A short press turns the PC on. The switch joins the two pins for a moment; the board sees it. It has no direction. On the wrong pins the button does nothing."),
      plug(2, 2, zBot, [0xffd23f, 0xe0e0e0], "POWER SW", V(1.2, 1.5, 4.4)), V(x(2.5), 3, zBot + 0.3), V(0, 0, 1.5));
    const ledP = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), mat(0x0f3d22, 0.4, 0, { emissive: 0x3ddc84, emissiveIntensity: 0 }));
    ledP.position.set(-1.2, 1.5, 4.2);
    const ledH = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), mat(0x3d0f0f, 0.4, 0, { emissive: 0xff4040, emissiveIntensity: 0 }));
    ledH.position.set(-1.2, 1.5, -4.2);
    const btn = cyl(0.5, 0.3, M.steel, 24, 1.2, 1.5, 4.4);
    const rbtn = cyl(0.3, 0.3, M.steel, 20, 1.2, 1.5, -4.4);
    const caseSide = comp("case", l("Kasanın ön paneli (temsil)", "Case front panel (stand-in)"), l("Işıklar ve düğme kasanın önündedir; kablolar buradan anakarta gelir.", "The lights and buttons are on the front of the case; the wires come from here to the board."),
      group(ledP, ledH, btn, rbtn), V(1.2, 2, 4.4), V(0, 0, 0));
    const comps = [pins, hdd, rst, pled, psw, caseSide];
    for (const c of comps) root.add(c.obj);
    const lp = (caseSide.obj.children[0] as THREE.Mesh).material as THREE.MeshStandardMaterial;
    const lh = (caseSide.obj.children[1] as THREE.Mesh).material as THREE.MeshStandardMaterial;
    const b = caseSide.obj.children[2]!;
    const pl = [hdd.obj, rst.obj, pled.obj, psw.obj];
    return {
      root, comps, spinners: [], glows: [],
      flows: [
        { label: l("Güç düğmesi: düğme → pin 6–8 → anakart", "Power switch: button → pins 6–8 → board"), color: 0xffd23f, path: [V(1.2, 1.7, 4.4), V(0.9, 2.5, 2.2), V(x(2.5), 1.5, zBot)] },
        { label: l("Güç LED: anakart → pin 2–4 → ışık", "Power LED: board → pins 2–4 → light"), color: 0x3ddc84, path: [V(x(0.5), 1.5, zBot), V(-0.9, 2.5, 2.2), V(-1.2, 1.7, 4.2)] },
        { label: l("Disk LED: anakart → pin 1–3 → ışık", "Drive LED: board → pins 1–3 → light"), color: 0xff4040, path: [V(x(0.5), 1.5, zTop), V(-0.9, 2.5, -2.2), V(-1.2, 1.7, -4.2)] },
      ],
      tick(t, k) {
        // Plugs come down onto the pins; then the button is pressed and the lights come on.
        for (const o of pl) o.position.y = 0.95 + (1 - k) * 2.2;
        b.position.y = 1.5 - (k > 0.95 ? 0.15 * Math.max(0, Math.sin(t * 2.5)) : 0);
        lp.emissiveIntensity = k > 0.95 ? 3 : 0;
        lh.emissiveIntensity = k > 0.95 && Math.sin(t * 9) * Math.sin(t * 2.3) > 0.2 ? 3 : 0;
      },
      camera: V(9, 9, 4), target: V(0, 1, 0),
    };
  },
};

export const MORE: PartModel[] = [board, psu, air, aio, casefan, hdd, sataSsd, monitor, paste, fpanel];
