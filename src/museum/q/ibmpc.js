// The same system unit as the working desk. No CRT, desk or keyboard on the assembly bench.
// cm, Y up. Masses in kg are illustrative estimates. Stages run in removal order.
import * as THREE from "three";
import { buildSystemUnit, buildPeripherals } from "../../pc-model.js";
import { hardware, extraParts } from "../../tour.js";
import { PART_INFO } from "../../lessons.js";

// id, stage, offset, mass, colour, connected groups, market name, TR/EN fitting notes
const rows = [
  ["chassis", 6, [0,0,0], 2.3, 0x989995, ["board","cover"], "IBM 5150 chassis",
    "Tabanı dört ayağına oturt. Arka açıklıklar kart braketlerine, ön raylar iki sürücüye bakar.",
    "Rest the base on its four feet. Brackets face the rear openings and the two drive rails face forward."],
  ["board", 5, [0,5,0], 0.55, 0x469862, ["chassis","leads"], "IBM 5150 16–64 KB system board",
    "Anakartı yükselticilere oturt. Beş kart yuvası arka açıklıklara bakar. Lehimli parçalar burada öğretim için ayrı gösterilir.",
    "Seat the board on the standoffs with its five slots facing the rear openings. Soldered groups are separated here for study."],
  ["slots", 4, [0,10,0], 0.08, 0x727eac, ["board","cga","fdc"], "62-contact 8-bit PC slot",
    "Beş soket anakarta lehimlidir. Kartın altın renkli kenarını alan yarık arkaya doğru uzanır.",
    "Five soldered sockets run front to back. Each slit accepts the gold edge of an adapter."],
  ["cpu", 4, [0,16,0], 0.015, 0xef7852, ["board","support"], "Intel 8088 DIP-40",
    "İşlemcinin 1. bacak işaretini soket çentiğiyle eşleştir. İki bacak sırası birlikte dikey kalkar.",
    "Match the pin-one mark to the socket notch. Both rows of pins lift straight up together."],
  ["fpu", 4, [0,12,0], 0.008, 0xd1b579, ["board","cpu"], "8087 DIP-40 socket",
    "8088 yanındaki soket karta bağlı ve bu örnekte boş. İsteğe bağlı 8087 buraya takılır.",
    "The socket beside the 8088 is fixed to the board. This example leaves it empty for an optional 8087."],
  ["ram", 4, [0,13,0], 0.072, 0x61c5e8, ["board","dipsw"], "4116 DRAM 16 Kbit DIP-16",
    "Bir bankada sekiz veri çipi ve bir parite çipi var. Bu erken kart örneğinde dört banka toplam 64 KB verir.",
    "Each bank uses eight data chips and one for parity. Four banks provide 64 KB on this early board."],
  ["rom", 4, [0,17,0], 0.025, 0xc896df, ["board","cpu"], "IBM 5150 BIOS + Cassette BASIC ROM set",
    "BIOS ve dört BASIC yongasının sırasını ve çentik yönünü kartla eşleştir. Emülatör SeaBIOS kullanır.",
    "Match the position and notch of the BIOS and four BASIC chips to the board. The emulator runs SeaBIOS."],
  ["support", 4, [0,9,0], 0.045, 0xc49b52, ["board","crystal"], "8253 / 8259 / 8237 / 8255 / 8284",
    "8284 saat üretir, 8259 kesmeleri, 8237 bellek aktarımını yönetir. Grup anakartın veri ve saat yollarına bağlıdır.",
    "The 8284 generates the clock, the 8259 handles interrupts and the 8237 handles DMA. They share the board buses."],
  ["crystal", 4, [0,19,0], 0.003, 0xa2d7ce, ["board","support"], "14.31818 MHz quartz crystal",
    "Kuvars 8284'e bağlıdır. Üçe bölünen frekans 8088 için yaklaşık 4,77 MHz verir.",
    "The crystal feeds the 8284. Dividing by three gives the 8088 a clock of about 4.77 MHz."],
  ["dipsw", 4, [0,13,0], 0.006, 0x5280ee, ["board","ram"], "8-position DIP switch",
    "SW1 ve SW2 kart üzerindedir. Örnek yapı dört banka, CGA ve iki sürücü içerir. Kol konumları şematiktir.",
    "SW1 and SW2 sit on the board. This profile has four banks, CGA and two drives. Lever positions are illustrative."],
  ["speaker", 3, [0,12,0], 0.13, 0xd66d9d, ["chassis","board"], "IBM PC internal speaker",
    "Ön soldaki yatağa oturur. İki ses ucu anakarttaki hoparlör bağlantısına gider. İnce teller çizilmedi.",
    "Seat it in the front left mount. Two leads run to the speaker header on the board. Fine leads are omitted."],
  ["psu", 3, [0,17,0], 2.1, 0xe27866, ["chassis","leads"], "IBM 5150 63.5 W PSU",
    "Kapalı ünite sağ arka köşeye oturur. Fan arkaya bakar. Sağdaki şalter temsilen kapakta gösterilir.",
    "The sealed supply sits at the right rear with the fan facing back. The side switch is represented on the shell."],
  ["cga", 3, [0,25,0], 0.31, 0x35b5a6, ["slots","chassis"], "IBM Color/Graphics Monitor Adapter",
    "İlk yuvaya dik oturur. Arka braketi sabitle. RGBI çıkışı, masadaki 1983 tipi 5153 renkli monitöre gider.",
    "Seat vertically in slot one and secure the rear bracket. RGBI drives the 1983-style 5153 colour display on the desk."],
  ["fdc", 3, [0,20,0], 0.18, 0x9bbb55, ["slots","ribbon"], "IBM Diskette Drive Adapter",
    "Üçüncü yuvaya dik oturur. Şeridi ayırıp braketi serbest bıraktıktan sonra yukarı çıkar.",
    "Seat in slot three. Disconnect the ribbon and release the rear bracket before lifting the card."],
  ["driveA", 3, [0,0,25], 1.45, 0xe2ad41, ["chassis","ribbon","leads"], "5.25 inch full-height floppy drive",
    "Sol raylara önden girer. Veri şeridini ve gücü arkadan alır. Dönemin 160 KB disketi yerine v86'da 1,44 MB görüntü kullanılır.",
    "Slide into the left rails from the front. Data and power enter at the back. v86 uses a 1.44 MB image in place of a period 160 KB disk."],
  ["driveB", 3, [0,0,21], 1.45, 0xc07f36, ["chassis","ribbon","leads"], "5.25 inch full-height floppy drive",
    "Sağ raylara önden girer. İkinci disketle dosya kopyalarken A sürücüsü yerinde kalır.",
    "Slide into the right rails from the front. A second disk lets you copy files while leaving the system disk in A."],
  ["leads", 2, [0,35,0], 0.14, 0xc94844, ["psu","board","driveA","driveB"], "IBM PC P8 P9 power harness",
    "P8 ve P9 anakarta, dört uçlu fişler sürücülere gider. Demet kaynağa sabittir. Modelde izlemek için ayrı kaldırılır.",
    "P8 and P9 feed the board. Four-pin plugs feed the drives. The harness is captive at the supply and lifted separately here for study."],
  ["ribbon", 1, [0,33,0], 0.07, 0x97b5d3, ["fdc","driveA","driveB"], "34-way PC floppy ribbon cable",
    "Denetleyiciyi iki sürücüye bağlar. Kırmızı kenar 1. iletkeni gösterir. Kablo kıvrımı ve fişler sadeleştirildi.",
    "Connect the controller to both drives. Red marks conductor one. The twist and plugs are simplified."],
  ["cover", 0, [0,51,0], 1.8, 0xd1b7a0, ["chassis"], "IBM 5150 case cover",
    "Kabloları kontrol et ve kapat. Kesit görünümünde ön çerçeve sabit kalır, kapak yukarı ayrılır.",
    "Check the cables and close the case. In this cutaway the front frame stays in place and the shell lifts up."],
  ["monitor", 0, [-49,5,0], 14, 0x5cabbc, ["cover","cga","psu"], "IBM 5153 Color Display",
    "Kapağın üstüne oturur. RGBI kablosu CGA kartına, güç kablosu anahtarlı prize gider. 1983 modelidir. CRT kutusunu açma.",
    "Rest on the cover. Connect RGBI to the CGA adapter and power to the switched outlet. This display dates to 1983. Keep the CRT sealed."],
  ["keyboard", 0, [0,0,30], 2.5, 0xbb9767, ["board"], "IBM Model F PC 83-key",
    "Sarmal kablonun DIN ucu arkadaki klavye girişine takılır. PC ve AT klavyelerinde protokol farklıdır.",
    "The coiled lead connects to the rear keyboard DIN port. PC and AT keyboards use different protocols."],
];

function groups() {
  const desk = buildSystemUnit();
  const { unit } = desk;
  unit.position.z = 0;
  const result = new Map([["chassis", unit]]);
  // Split the hierarchy once, preserving world transforms. Parent groups are extracted after their children.
  unit.traverse(o => {
    const id = o.userData.part;
    if (id && id !== "power" && !result.has(id)) result.set(id, o);
  });
  const bench = new THREE.Group();
  for (const obj of [...result.values()].reverse()) bench.attach(obj);
  buildPeripherals(bench, desk);
  desk.monitor.position.z += 4;
  desk.keyboard.position.z += 4;
  desk.crt.material = new THREE.MeshStandardMaterial({ color: 0x202b2c, roughness: 0.22 });
  result.set("monitor", desk.monitor);
  result.set("keyboard", desk.keyboard);
  return result;
}

export function content(lang) {
  const en = lang === "en";
  const objects = groups();
  const { TOUR, REMOVABLE } = hardware(lang);
  const parts = rows.map(([id, stage, explode, mass, color, connects, market, tr, english], order) => {
    const tour = TOUR.find(p => p.part === id);
    const joins = en ? english : tr;
    return {
      id, order, stage: !["monitor", "keyboard"].includes(id) ? stage + 2 : stage, explode, color, mass, build: () => objects.get(id),
      name: tour?.name || extraParts[id][en ? 1 : 0], plain: tour?.t || extraParts[id][en ? 3 : 2], like: tour?.like,
      detail: en ? undefined : PART_INFO[id]?.[1], without: REMOVABLE[id]?.out,
      group: order < 2 ? (en ? "Frame" : "Gövde") : order < 10 ? (en ? "System board" : "Anakart") : (en ? "Hardware" : "Donanım"),
      make: { mode: "buy", joins, connects, qty: ({ slots: 5, ram: 36, dipsw: 2 })[id] || 1,
        why: en ? "Use a tested part matched to the board revision." : "Kart revizyonuna uygun, denenmiş bir parça seç.",
        safety: en ? "Unplug before handling. Keep the power supply sealed." : "Önce fişi çek. Güç kaynağının kutusunu açma.",
        source: { names: [market], search: [market], where: [en ? "Vintage computer parts dealers" : "Eski bilgisayar parçası satıcıları"] },
      },
    };
  });
  return { title: en ? "IBM PC 5150 · Parts" : "IBM PC 5150 · Parçalar", short: "IBM PC 5150", parts,
    note: en ? "Early 64 KB configuration with two drives. The desk runs FreeDOS on v86. Dimensions, cable paths and masses are estimates."
      : "İki sürücülü erken 64 KB örneği. Masada v86 üzerinde FreeDOS çalışır. Ölçüler, kablo yolları ve kütleler tahminîdir." };
}
