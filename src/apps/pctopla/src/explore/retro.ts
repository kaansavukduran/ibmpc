// "Parts up close", era set: an ATX board and the power plugs of the 1995–2005 era (Eras screen, ATX card).
// General knowledge of the era, no dated facts (dated facts live in src/eras/eras.ts with Wikipedia revisions).
// Outer size follows ATX (30.5 × 24.4 cm); the layout is a typical board of the era (ASSUMED look).
import { THREE, M, box, cyl, group, mat } from "../scene/kit";
import { l, V, comp, glowChip, type PartModel } from "./base";

const greenPcb = mat(0x1f5a3a, 0.55);
const agpBrown = mat(0x6b4a2e, 0.6);
const pciWhite = mat(0xe8e6dc, 0.6);
const ideBlue = mat(0x2d5aa8, 0.6);
const ps2Purple = mat(0x6a3f9a, 0.6);
const ps2Green = mat(0x3f9a4a, 0.6);
const atxWhite = mat(0xeeeae0, 0.6);
const ribbon = mat(0xc9c7bd, 0.8);
const wire = (c: number) => mat(c, 0.7);

// ---------------------------------------------------------------- ATX board of the era (laid flat, rear I/O on the left)
const boardOld: PartModel = {
  id: "board-old",
  title: l("Eski ATX anakart (1995–2005)", "Old ATX motherboard (1995–2005)"),
  intro: l(
    "Bu dönemin anakartı bugünkü ATX boyundadır, ama yuvaları farklıdır. Ekran kartı AGP yuvasına, diğer kartlar PCI yuvalarına takılır. Diskler geniş şerit kabloyla IDE bağlantısına bağlanır.",
    "A board of this era has today's ATX size, but its slots differ. The graphics card goes in the AGP slot, other cards in PCI slots. Drives connect to the IDE ports with a wide ribbon cable.",
  ),
  where: l("Kasaya bugünkü gibi ayakçıklar üzerine vidalanır. Arka bağlantılar kasanın arkasındaki G/Ç plakasından görünür.", "It is screwed onto standoffs as today. Its rear ports show through the I/O shield at the back of the case."),
  build() {
    const root = new THREE.Group();
    const W = 30.5, D = 24.4;
    const holes = group();
    for (const [x, z] of [[-13.5, -10.5], [-13.5, 10.5], [0, -10.5], [0, 10.5], [13.5, -10.5], [13.5, 10.5]] as const) holes.add(cyl(0.35, 0.18, M.steel, 14, x, 0.1, z));
    const pcb = comp("pcb", l("Yeşil devre kartı", "Green circuit board"), l("Bu dönemin kartları çoğunlukla yeşildir. Boyu bugünkü ATX ile aynıdır; bu yüzden aynı kasaya sığar.", "Boards of this era are mostly green. The size is the same as today's ATX, so it fits the same case."),
      group(box(W, 0.16, D, greenPcb, 0, 0.08, 0, 0.02), holes), V(13.5, 0.3, 10.5), V(0, 0, 0));
    const socket = comp("socket", l("ZIF işlemci soketi", "ZIF CPU socket"), l("ZIF: sıfır takma kuvveti. Kolu kaldırın, işlemciyi bastırmadan yerleştirin, kolu indirin. İşlemcinin pinleri altındadır; bükülürse işlemci çalışmaz.", "ZIF: zero insertion force. Lift the lever, drop the CPU in without pushing, lower the lever. The pins are under the CPU; a bent pin stops it working."),
      group(box(5.2, 0.6, 5.2, atxWhite, 0, 0.46, 0, 0.05), box(0.35, 0.35, 5.6, M.steel, 2.9, 0.5, 0, 0.02), box(0.35, 2.4, 0.35, M.steel, 2.9, 1.6, -2.7, 0.02)), V(-3, 1, -5), V(0, 4, 0));
    socket.obj.position.set(-3, 0, -5);
    const dimms = group();
    for (let i = 0; i < 3; i++) dimms.add(box(0.7, 0.9, 13.5, M.slot, 4.2 + i * 1.3, 0.61, -3.5, 0.03));
    const ram = comp("dimm", l("Bellek yuvaları (SDRAM, sonra DDR)", "Memory slots (SDRAM, later DDR)"), l("Bellek modülü dik takılır. Bu dönemde çift kanal yaygın değildir; modüller çoğu kartta sırayla doldurulur. Eski ve yeni bellek türleri birbirine takılmaz: çentik yeri farklıdır.", "Memory modules stand upright. Dual channel is not common yet; most boards fill the slots in order. Old and new memory types do not fit each other: the notch sits in a different place."),
      dimms, V(5.5, 1.2, -9.5), V(0, 3, 0));
    const nb = comp("northbridge", l("Kuzey köprüsü", "Northbridge"), l("İşlemciyi belleğe ve AGP ekran kartına bağlar. Bu dönemde bellek denetleyicisi çoğunlukla buradadır, işlemcide değil. Bugün bu görevi işlemci yapar.", "Links the CPU to memory and the AGP graphics card. In this era the memory controller is usually here, not in the CPU. Today the CPU does this job."),
      group(box(3.4, 1.2, 3.4, M.alu, -2, 0.76, 2.5, 0.2), box(1.6, 0.12, 1.6, glowChip(), -2, 1.42, 2.5, 0.02)), V(-2, 1.6, 2.5), V(0, 3, 0));
    const sb = comp("southbridge", l("Güney köprüsü", "Southbridge"), l("Yavaş işleri yönetir: IDE diskler, USB, ses, PCI yuvaları. Kuzey köprüsüne bağlıdır. Bugünkü yonga setinin atasıdır.", "Runs the slow work: IDE drives, USB, sound, PCI slots. It links to the northbridge. It is the ancestor of today's chipset."),
      group(box(2.6, 0.3, 2.6, M.chip, 6, 0.31, 7.5, 0.05), box(1.2, 0.08, 1.2, glowChip(), 6, 0.5, 7.5, 0.02)), V(6, 0.9, 7.5), V(0, 3, 0));
    const agp = comp("agp", l("AGP yuvası (kahverengi)", "AGP slot (brown)"), l("Yalnız ekran kartı içindir; kartta tek bir tane vardır. Ekran kartı ile kuzey köprüsü arasında ayrı, hızlı bir yoldur. Bugün yerini PCIe x16 aldı.", "Only for the graphics card; a board has just one. It is a separate fast path between the graphics card and the northbridge. Today PCIe x16 took its place."),
      box(8.2, 1.0, 0.8, agpBrown, -8, 0.66, 3.5, 0.03), V(-8, 1.3, 3.5), V(0, 2.5, 0));
    const pci = group();
    for (let i = 0; i < 4; i++) pci.add(box(8.6, 1.0, 0.8, pciWhite, -8, 0.66, 5.3 + i * 1.55, 0.03));
    const pciC = comp("pci", l("PCI yuvaları (beyaz)", "PCI slots (white)"), l("Ses, ağ, modem ve TV kartları buraya takılır. Bütün PCI yuvaları aynı yolu paylaşır; bu yüzden çok kart takınca yavaşlayabilir.", "Sound, network, modem and TV cards go here. All PCI slots share one path, so many cards can slow each other down."),
      pci, V(-8, 1.3, 9.6), V(0, 2, 0));
    const isa = comp("isa", l("ISA yuvası (siyah, uzun)", "ISA slot (black, long)"), l("IBM PC'den kalan eski yuva. Dönemin başında eski kartlar için bulunur, sonunda kaybolur. 1981 IBM PC'nin kart yuvalarının torunudur.", "An old slot left from the IBM PC. Early boards of the era keep it for old cards; later boards drop it. It descends from the card slots of the 1981 IBM PC."),
      box(13, 1.0, 0.8, M.slot, -6, 0.66, 11.5, 0.03), V(-6, 1.3, 11.5), V(0, 2, 2));
    const ide = group();
    for (let i = 0; i < 2; i++) ide.add(box(1.0, 0.9, 5.2, ideBlue, 12.5 + i * 1.5, 0.61, 1, 0.03));
    const ideC = comp("ide", l("IDE disk bağlantıları", "IDE drive ports"), l("Sabit disk ve CD sürücüsü 40 pinlik geniş şerit kabloyla buraya bağlanır. Bir kabloya iki aygıt takılır; diskin arkasındaki atlama teli (jumper) hangisinin ana (master), hangisinin yardımcı (slave) olduğunu seçer.", "The hard drive and CD drive connect here with a 40-pin wide ribbon cable. One cable takes two devices; a jumper on the back of each drive sets which is master and which is slave."),
      ide, V(13.2, 1.2, 1), V(3, 0, 0));
    const ribbonC = comp("ribbon", l("Şerit kablo", "Ribbon cable"), l("Geniş ve düz olduğu için kasada hava akışını engeller. Kenardaki kırmızı çizgi 1 numaralı pini gösterir. Bugün yerini ince SATA kablosu ve M.2 aldı.", "It is wide and flat, so it blocks airflow in the case. The red stripe on the edge marks pin 1. Today the thin SATA cable and M.2 took its place."),
      group(box(0.06, 0.05, 5.2, ribbon, 14.53, 1.3, 1, 0.01), box(3.2, 0.05, 5.2, ribbon, 16.15, 1.3, 1, 0.01), box(3.2, 0.06, 0.12, mat(0xb52a2a, 0.6), 16.15, 1.35, -1.5, 0.01), box(1.0, 1.0, 5.2, M.black, 14, 1.56, 1, 0.03)),
      V(16.5, 1.4, 1), V(5, 1, 0));
    const fdd = comp("floppy", l("Disket bağlantısı", "Floppy port"), l("Disket sürücüsünün daha dar (34 pinlik) şerit kablosu buraya takılır. Kablonun ortasındaki bükülmüş kısım hangi sürücünün A: olduğunu belirler.", "The floppy drive's narrower (34-pin) ribbon cable plugs in here. The twisted part in the middle of the cable sets which drive is A:."),
      box(1.0, 0.9, 4.4, M.black, 12.5, 0.61, 7.5, 0.03), V(12.5, 1.2, 7.5), V(3, 0, 1));
    const atx20 = comp("atx20", l("20 pin ATX güç", "20-pin ATX power"), l("Güç kaynağının ana kablosu. Tek parçadır ve yanlış yönde girmez. Sonraki kartlarda 24 pine çıktı; bugünkü güç kaynaklarının 24 pin fişi 20+4 diye ayrılabilir.", "The power supply's main cable. It is one piece and fits only one way. Later boards moved to 24 pins; the 24-pin plug of today's supplies can split as 20+4."),
      box(1.6, 1.4, 4.6, atxWhite, 14, 0.86, -6.5, 0.05), V(14, 1.6, -6.5), V(3, 0, 0));
    const rear = group(box(2.2, 3.4, 15, mat(0x2a2d33, 0.55), -14.2, 1.86, -4, 0.1));
    rear.add(box(0.3, 1.0, 1.0, ps2Purple, -15.35, 1.0, -10, 0.02), box(0.3, 1.0, 1.0, ps2Green, -15.35, 2.4, -10, 0.02));
    rear.add(box(0.3, 0.8, 1.6, M.black, -15.35, 1.4, -7.5, 0.02));
    rear.add(box(0.3, 1.0, 3.6, mat(0x8a2f5a, 0.6), -15.35, 2.6, -4.2, 0.02), box(0.3, 0.8, 1.8, mat(0x1f6f8a, 0.6), -15.35, 1.2, -4.2, 0.02), box(0.3, 0.8, 1.8, mat(0x1f6f8a, 0.6), -15.35, 1.2, -1.8, 0.02));
    rear.add(...[0, 1, 2].map((i) => cyl(0.3, 0.3, [mat(0x6fbf4a, 0.6), mat(0x4a8fd0, 0.6), mat(0xd04a8f, 0.6)][i]!, 12, -15.45, 1.4, 1.5 + i * 0.9)));
    for (const c of rear.children.slice(-3)) c.rotation.z = Math.PI / 2;
    const io = comp("io", l("Arka bağlantılar", "Rear ports"), l("Mor PS/2 klavye ve yeşil PS/2 fare içindir. Uzun pembe bağlantı paralel (yazıcı), mavi olanlar seri bağlantıdır. Az sayıda USB vardır. Ses girişleri renklidir. Bugün bunların çoğunun yerini USB aldı.", "Purple PS/2 is for the keyboard, green PS/2 for the mouse. The long pink port is parallel (printer), the blue ones are serial. There are only a few USB ports. The audio jacks are coloured. Today USB replaced most of these."),
      rear, V(-14.5, 3.8, -4), V(-4, 0, 0));
    const jump = group();
    for (let i = 0; i < 3; i++) jump.add(box(0.3, 0.6, 0.3, M.gold, 7.5 + i * 0.5, 0.46, -11.2, 0.01));
    jump.add(box(0.75, 0.5, 0.4, mat(0x1d4fb8, 0.6), 7.75, 0.75, -11.2, 0.03));
    const jmp = comp("jumper", l("Atlama telleri (jumper)", "Jumpers"), l("Bazı kartlarda işlemci hızı ve gerilimi bu küçük köprülerle elle seçilir. Yanlış ayar işlemciyi çalıştırmaz. Bugün bu ayarlar BIOS'tadır ve kart çoğunu kendisi yapar.", "On some boards the CPU speed and voltage are set by hand with these small bridges. A wrong setting stops the CPU working. Today these settings are in the BIOS, and the board does most of them itself."),
      jump, V(8, 1.1, -11.2), V(0, 2, -2));
    const cmos = comp("cmos", l("Pil ve BIOS yongası", "Battery and BIOS chip"), l("Pil saati ve ayarları korur. BIOS yongası bu dönemde çoğu zaman yuvasına takılı, çıkarılabilir bir yongadır.", "The battery keeps the clock and the settings. In this era the BIOS chip is often a socketed chip you can pull out."),
      group(cyl(1.0, 0.35, M.steel, 28, 2, 0.335, 10.5), box(1.4, 0.4, 0.8, M.chip, 4.5, 0.36, 10.5, 0.02)), V(2, 0.7, 10.5), V(0, 2.5, 0));
    const comps = [pcb, socket, ram, nb, sb, agp, pciC, isa, ideC, ribbonC, fdd, atx20, io, jmp, cmos];
    for (const c of comps) root.add(c.obj);
    return {
      root, comps, spinners: [],
      glows: [nb.obj.children[1] as THREE.Mesh, sb.obj.children[1] as THREE.Mesh],
      flows: [
        { label: l("Bellek: işlemci → kuzey köprüsü → bellek (bugün: işlemci → bellek)", "Memory: CPU → northbridge → memory (today: CPU → memory)"), color: 0x4fa3ff, path: [V(-3, 1, -5), V(-2, 1.6, 2.5), V(1.5, 1.6, -3.5), V(5.5, 1.4, -3.5)] },
        { label: l("Görüntü: işlemci → kuzey köprüsü → AGP", "Graphics: CPU → northbridge → AGP"), color: 0x3ddc84, path: [V(-3, 1, -5), V(-2, 1.6, 2.5), V(-8, 1.3, 3.5)] },
        { label: l("Diskler: kuzey köprüsü → güney köprüsü → IDE", "Drives: northbridge → southbridge → IDE"), color: 0xb28cff, path: [V(-2, 1.6, 2.5), V(6, 0.9, 7.5), V(10, 1, 4), V(13.2, 1.2, 1)] },
        { label: l("Kartlar: güney köprüsü → PCI yuvaları (ortak yol)", "Cards: southbridge → PCI slots (shared path)"), color: 0xff9f43, path: [V(6, 0.9, 7.5), V(0, 1.3, 7.6), V(-8, 1.3, 7.6), V(-8, 1.3, 11.6)] },
      ],
      camera: V(20, 30, 30), target: V(0, 0, 1),
    };
  },
};

// ---------------------------------------------------------------- power plugs: AT → ATX 20 → ATX 24 (+ 4-pin 12 V)
/** A plug body with a row of coloured wires coming out of its back (+z). */
function plug(cols: number[], rows: number, x: number) {
  const n = cols.length / rows;
  const w = n * 0.42 + 0.3, h = rows * 0.42 + 0.3;
  const g = group(box(w, h, 1.6, atxWhite, x, h / 2, 0, 0.06));
  cols.forEach((c, i) => {
    const cx = x - w / 2 + 0.36 + (i % n) * 0.42, cy = 0.36 + Math.floor(i / n) * 0.42;
    g.add(cyl(0.12, 3, wire(c), 8, cx, cy, 2.3).rotateX(Math.PI / 2));
  });
  return g;
}
const Y = 0xf2c21b, R = 0xd23a2a, K = 0x151515, O = 0xf08a24, P = 0x8a4fc8, G = 0x3aa04a, Bl = 0x2a5fd0, Wh = 0xeeeeee, Gy = 0x8a8a8a;

const powerOld: PartModel = {
  id: "power-old",
  title: l("Güç fişleri: AT'den ATX'e", "Power plugs: from AT to ATX"),
  intro: l(
    "Eski AT güç kaynağı anakarta iki ayrı altı pinli fişle bağlanır. ATX ile tek parça, ters takılamayan fiş geldi. Güç düğmesi de kasadan anakarta taşındı: bilgisayarı artık kart açar ve kapatır.",
    "An old AT power supply connects to the board with two separate six-pin plugs. ATX brought a one-piece plug that cannot go in the wrong way. The power button also moved from the supply to the board: the board now turns the PC on and off.",
  ),
  where: l("Fişler güç kaynağından çıkar ve anakartın kenarındaki güç bağlantısına takılır.", "The plugs come from the power supply and go into the power socket at the board's edge."),
  build() {
    const root = new THREE.Group();
    const p8 = plug([O, R, Y, Bl, K, K], 1, -9.24);
    const p9 = plug([K, K, Wh, R, R, R], 1, -6.36);
    const at = comp("at", l("AT güç fişleri (P8 ve P9)", "AT power plugs (P8 and P9)"), l("İki fiş yan yana takılır. Kural: siyah (toprak) kablolar ortada buluşur. Fişler yer değiştirirse anakart yanabilir. ATX'in tek parça fişi bu hatayı ortadan kaldırdı.", "The two plugs fit side by side. Rule: the black (ground) wires meet in the middle. If the plugs swap places the board can burn. ATX's one-piece plug removed this mistake."),
      group(p8, p9), V(-7.8, 1.6, 0), V(0, 0, 3));
    const atx20 = comp("atx20", l("ATX 20 pin", "ATX 20-pin"), l("Tek parça, iki sıra pinli fiş. Mandalı ve köşeli pinleri yüzünden yalnız bir yönde girer. Yeşil kablo (PS_ON) anakarta güç kaynağını açtırır.", "A one-piece plug with two rows of pins. Its latch and shaped pins let it go in only one way. The green wire (PS_ON) lets the board switch the supply on."),
      plug([O, O, K, R, K, R, K, Gy, P, Y, O, Bl, K, G, K, K, K, Wh, R, R], 2, -1.5), V(-1.5, 1.6, 0), V(0, 0, -3));
    const atx24 = comp("atx24", l("ATX 24 pin (bugün)", "ATX 24-pin (today)"), l("20 pine dört pin eklenmiş halidir; yeni kartlar daha çok güç ister. Çoğu güç kaynağında 20+4 diye ayrılır; böylece eski 20 pinli karta da takılabilir.", "The 20-pin plug with four more pins; newer boards need more power. On most supplies it splits as 20+4, so it also fits an old 20-pin board."),
      plug([O, O, K, R, K, R, K, Gy, P, Y, Y, O, O, Bl, K, G, K, K, K, Wh, R, R, R, K], 2, 5.2), V(5.2, 1.6, 0), V(0, 0, -3));
    const p4 = comp("p4", l("4 pin 12 V işlemci fişi", "4-pin 12 V CPU plug"), l("İşlemciler daha çok güç isteyince 12 V için ayrı bir fiş eklendi. Bugünkü 8 pin EPS fişinin atasıdır; EPS fişi de 4+4 diye ayrılabilir.", "When CPUs needed more power, a separate 12 V plug was added. It is the ancestor of today's 8-pin EPS plug; the EPS plug can also split as 4+4."),
      plug([K, K, Y, Y], 2, 10.4), V(10.4, 1.6, 0), V(0, 0, -3));
    const sw = comp("switch", l("Güç düğmesi: AT ve ATX", "Power button: AT and ATX"), l("AT kasada düğme güç kaynağının elektriğini doğrudan keser; kalın kablolar ön panele kadar gelir. ATX'te düğme anakarttaki iki küçük pine bağlanır; güç kaynağı bekleme gücünde (5 V) bekler ve kart onu açar.", "In an AT case the button cuts the supply's mains power directly; thick cables run to the front panel. With ATX the button connects to two small pins on the board; the supply waits on standby power (5 V) and the board turns it on."),
      group(box(2.4, 2.4, 0.6, M.black, -7.8, 1.2, -2, 0.1), cyl(0.7, 0.4, mat(0xb52a2a, 0.5), 20, -7.8, 1.2, -2.4).rotateX(Math.PI / 2), box(1.4, 0.5, 0.5, M.black, -1.5, 0.25, -2, 0.04), box(0.25, 0.8, 0.25, M.gold, -1.8, 0.65, -2, 0.01), box(0.25, 0.8, 0.25, M.gold, -1.2, 0.65, -2, 0.01)),
      V(-7.8, 2.5, -2), V(0, 3, 0));
    const comps = [at, atx20, atx24, p4, sw];
    for (const c of comps) root.add(c.obj);
    return {
      root, comps, spinners: [], glows: [],
      flows: [
        { label: l("AT: düğme → güç kaynağı (elektrik doğrudan kesilir)", "AT: button → power supply (mains cut directly)"), color: 0xff5a5a, path: [V(-7.8, 1.2, -2), V(-7.8, 3, 2), V(-7.8, 1.6, 4)] },
        { label: l("ATX: düğme → anakart → yeşil PS_ON kablosu → güç kaynağı", "ATX: button → board → green PS_ON wire → power supply"), color: 0x3ddc84, path: [V(-1.5, .65, -2), V(-1.5, 3, 0), V(-1.5, 1.2, 2), V(-1.5, 1.2, 4)] },
      ],
      camera: V(2, 11, 14), target: V(0.5, 1.5, 0.5),
    };
  },
};

export const RETRO: PartModel[] = [boardOld, powerOld];
