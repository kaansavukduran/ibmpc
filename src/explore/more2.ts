// "Parts up close", third set: the case and the power and data cables.
// Units: cm. Case outer size is a generic mid tower (ASSUMED look); connector pin counts are the standard ones.
// Cable power limits come from src/data/classes.ts (SOURCED, Wikipedia revisions).
import { THREE, M, box, cyl, group, mat } from "../scene/kit";
import { POWER } from "../data/classes";
import { l, V, comp, fan, type PartModel } from "./base";

const steel = mat(0x2b2e33, 0.5, 0.4);
const glass = mat(0x9fc6e0, 0.1, 0, { transparent: true, opacity: 0.18 });
const mesh = mat(0x1a1c1f, 0.9);
const frontMesh = mat(0x1a1c1f, 0.9, 0, { transparent: true, opacity: 0.55 });
const rubber = mat(0x101010, 0.95);
const sleeve = mat(0x18191c, 0.9);

// ---------------------------------------------------------------- case (mid tower, seen from the glass side)
const pcCase: PartModel = {
  id: "case",
  title: l("Kasa (orta kule)", "Case (mid tower)"),
  intro: l(
    "Kasa parçaları taşır, havayı yönlendirir ve tozu tutar. Anakart bir tepsiye vidalanır; güç kaynağı altta bir örtünün içinde durur. Kasa seçerken ekran kartı boyu, soğutucu yüksekliği ve radyatör yeri kontrol edilir.",
    "The case holds the parts, guides the air and keeps dust out. The board is screwed to a tray; the power supply sits at the bottom inside a cover. When choosing a case, check graphics card length, cooler height and radiator places.",
  ),
  where: l("Masanın altında veya üstünde durur. Önünde ve üstünde hava girişi için boşluk bırakın.", "It stands under or on the desk. Leave room at the front and top for air."),
  build() {
    const root = new THREE.Group();
    const W = 22, H = 46, D = 45;
    const shell = comp("shell", l("Çelik gövde", "Steel body"), l("Çelik ve alüminyum gövde parçaları taşır ve parazit yaymayı azaltır. Ayaklar kasayı yerden kaldırır; böylece alttan hava girer.", "The steel and aluminium body carries the parts and cuts interference. The feet lift the case so air can come in from below."),
      group(
        box(W, 0.3, D, steel, 0, 1.15, 0, 0.05), box(W, 0.3, D, steel, 0, H, 0, 0.05),
        box(W, H, 0.3, steel, 0, H / 2 + 0.6, -D / 2, 0.05), box(0.3, H, D, steel, W / 2, H / 2 + 0.6, 0, 0.05),
        ...[[-8, -19], [8, -19], [-8, 19], [8, 19]].map(([x, z]) => box(3, 1, 3, rubber, x!, 0.5, z!, 0.2)),
      ), V(W / 2, H - 4, -D / 2 + 4), V(0, 0, 0));
    const glassC = comp("glass", l("Cam yan kapak", "Glass side panel"), l("Temperli cam içeriyi gösterir. Arkadaki vidalar sökülünce çıkar. Dikkatli taşıyın: kenarına vurulursa kırılabilir.", "Tempered glass shows the inside. It comes off when the rear screws are removed. Carry it with care: a knock on the edge can break it."),
      box(0.4, H - 1, D - 1, glass, -W / 2, H / 2 + 0.6, 0, 0.1), V(-W / 2, H - 6, 8), V(-14, 0, 0));
    const standoffs = group(box(0.3, 30.5, 24.4, mat(0x24272b, 0.6), 0, 0, 0, 0.02));
    for (const [y, z] of [[-13.5, -10.5], [-13.5, 0], [-13.5, 10.5], [0, -10.5], [0, 10.5], [13.5, -10.5], [13.5, 0], [13.5, 10.5]] as const) standoffs.add(cyl(0.35, 0.8, M.gold, 12, -0.5, y, z).rotateZ(Math.PI / 2));
    standoffs.add(box(0.35, 10, 9, mat(0x111214, 0.8), -0.05, 6, -3, 0.05));
    for (let i = 0; i < 3; i++) standoffs.add(box(0.5, 4.5, 1.2, rubber, -0.1, 8 - i * 9, 13.5, 0.2));
    standoffs.position.set(W / 2 - 2.5, H - 18, -5);
    const tray = comp("tray", l("Anakart tepsisi ve ayakçıklar", "Board tray and standoffs"), l("Anakart sarı ayakçıklara vidalanır; ayakçıklar kartı metalden uzak tutar. Arkadaki büyük delik, soğutucu arka plakasına ulaşmak içindir. Lastik kenarlı delikler kabloları arkadan geçirir.", "The board screws onto the brass standoffs; they keep it off the metal. The big hole lets you reach the cooler's backplate. The rubber-lined holes pass cables behind the tray."),
      standoffs, V(W / 2 - 3.5, H - 10, -2), V(4, 0, 0));
    // In a tower the I/O opening stands upright next to the rear fan; the slot covers lie below it.
    const rear = group(box(4.5, 15.9, 0.4, mat(0x0c0c0c, 0.7), W / 2 - 5, H - 11, -D / 2 + 0.05, 0.05));
    for (let i = 0; i < 7; i++) rear.add(box(12, 1.3, 0.4, M.steel, W / 2 - 9, H - 21.5 - i * 2.03, -D / 2, 0.02));
    rear.add(cyl(5.8, 0.3, mesh, 32, -3.8, H - 9.5, -D / 2).rotateX(Math.PI / 2));
    const rearC = comp("rear", l("Arka: G/Ç açıklığı, yuva kapakları, arka fan yeri", "Rear: I/O opening, slot covers, rear fan place"), l("Anakartın arka bağlantıları dikdörtgen açıklıktan çıkar. Yedi yuva kapağı genişleme kartları içindir: ekran kartı için bir veya iki kapak sökülür. Arka fan sıcak havayı dışarı atar.", "The board's rear ports come out through the rectangular opening. The seven slot covers are for expansion cards: remove one or two for the graphics card. The rear fan pushes warm air out."),
      rear, V(W / 2 - 5, H - 4, -D / 2 - 0.5), V(0, 0, -5));
    const shroud = comp("shroud", l("Güç kaynağı örtüsü ve yeri", "Power supply cover and bay"), l("Güç kaynağı altta, arkada durur; fanı aşağı bakar ve altındaki toz filtresinden hava alır. Örtü kabloları gizler ve havayı ekran kartına doğru yönlendirir.", "The power supply sits at the bottom rear; its fan faces down and takes air through the dust filter below. The cover hides cables and guides air toward the graphics card."),
      group(box(W - 0.6, 0.3, D - 1, steel, 0, 10, 0, 0.05), box(0.3, 8.8, D - 1, steel, -W / 2 + 0.6, 5.6, 0, 0.05), box(15, 8.6, 14, mat(0x111214, 0.6), 0, 5.6, -D / 2 + 8, 0.2), box(15, 0.2, 14, mesh, 0, 1.4, -D / 2 + 8, 0.02)),
      V(-W / 2 + 1, 10.4, -6), V(-6, 0, 0));
    const cage = comp("cage", l("Disk kafesi", "Drive cage"), l("3,5\" sabit diskler ve 2,5\" SSD'ler buraya kızakla takılır. Bugün çoğu kurulumda M.2 SSD kullanıldığı için kafes küçüktür ve çıkarılabilir.", "3.5\" hard drives and 2.5\" SSDs slide in here on trays. Most builds today use M.2 SSDs, so the cage is small and removable."),
      group(box(12, 8, 10, steel, 0, 5.6, D / 2 - 9, 0.1), box(10.5, 0.3, 9, M.alu, 0, 3.8, D / 2 - 9, 0.02), box(10.5, 0.3, 9, M.alu, 0, 6.8, D / 2 - 9, 0.02)),
      V(0, 9, D / 2 - 9), V(0, 0, 6));
    const fronts = group(box(W - 1, H - 2, 0.5, frontMesh, 0, H / 2 + 0.6, D / 2, 0.1));
    const rotors: THREE.Object3D[] = [];
    for (let i = 0; i < 3; i++) {
      const f = fan(5.6, 2.2);
      f.fan.rotation.x = Math.PI / 2;
      f.fan.position.set(0, 16 + i * 12.5, D / 2 - 2.2);
      fronts.add(f.fan);
      rotors.push(f.rotor);
    }
    const frontC = comp("front", l("Ön fanlar ve filtre", "Front fans and filter"), l("Ön paneldeki ağ ve filtre tozu tutar; arkasındaki fanlar serin havayı içeri alır. Filtreyi ayda bir temizleyin. Ön, 240 veya 360 mm radyatör yeridir.", "The mesh and filter on the front panel catch dust; the fans behind them bring cool air in. Clean the filter once a month. The front is a place for a 240 or 360 mm radiator."),
      fronts, V(-W / 2 + 2, 30, D / 2 + 0.5), V(0, 0, 8));
    const tops = group(box(W - 4, 0.3, D - 8, mesh, 0, H + 0.2, -2, 0.02));
    for (let i = 0; i < 2; i++) tops.add(cyl(5.6, 0.4, mat(0x202226, 0.6), 32, 0, H - 0.5, -12 + i * 12.5));
    const topC = comp("top", l("Üst fan ve radyatör yeri", "Top fan and radiator place"), l("Sıcak hava yükselir; üstteki fanlar onu dışarı atar. Üste 240 veya 360 mm radyatör de takılabilir; anakartın üst kenarıyla arada boşluk olmalıdır.", "Warm air rises; the top fans push it out. A 240 or 360 mm radiator can go on top too; there must be room above the board's top edge."),
      tops, V(0, H + 0.8, -6), V(0, 6, 0));
    const io = comp("frontio", l("Ön panel: düğme ve bağlantılar", "Front panel: button and ports"), l("Güç düğmesi, USB ve ses girişleri kablolarla anakarttaki ön panel başlıklarına bağlanır. Düğme yalnız iki küçük pini kısa devre yapar; anakart bilgisayarı açar.", "The power button, USB and audio jacks connect by cables to the front-panel headers on the board. The button only shorts two small pins; the board turns the PC on."),
      group(box(W - 6, 0.6, 5, M.black, 0, H + 0.45, D / 2 - 4, 0.1), cyl(0.8, 0.3, M.steel, 20, -5, H + 0.85, D / 2 - 4), box(1.4, 0.2, 0.6, mat(0x1d5fb8, 0.5), 0, H + 0.8, D / 2 - 4, 0.02), box(1.4, 0.2, 0.6, mat(0x1d5fb8, 0.5), 2.2, H + 0.8, D / 2 - 4, 0.02), cyl(0.25, 0.2, M.black, 12, 4.5, H + 0.8, D / 2 - 4)),
      V(-5, H + 1.4, D / 2 - 4), V(0, 4, 3));
    const comps = [shell, glassC, tray, rearC, shroud, cage, frontC, topC, io];
    for (const c of comps) root.add(c.obj);
    return {
      root, comps, spinners: rotors, glows: [],
      flows: [
        { label: l("Hava: önden içeri → parçaların üstünden → arkadan ve üstten dışarı", "Air: in at the front → over the parts → out at the rear and top"), color: 0x8fd3ff, path: [V(0, 22, D / 2 + 6), V(0, 24, D / 2 - 4), V(0, 26, 0), V(0, 32, -D / 2 + 4), V(0, 34, -D / 2 - 6)] },
        { label: l("Sıcak hava yükselir → üst fanlar", "Warm air rises → top fans"), color: 0xff8a5c, path: [V(0, 24, 4), V(0, 36, -2), V(0, H - 1, -6), V(0, H + 6, -6)] },
        { label: l("Güç kaynağı: alttan filtre → arkadan dışarı (kendi hava yolu)", "Power supply: in through the bottom filter → out at the rear (its own air path)"), color: 0xb28cff, path: [V(0, -2, -D / 2 + 8), V(0, 4, -D / 2 + 8), V(0, 5, -D / 2 - 5)] },
      ],
      camera: V(-62, 52, 58), target: V(0, 22, 0),
    };
  },
};

// ---------------------------------------------------------------- cables and connectors
/** A plug body with rows × cols pins and a wire out of the back of each pin (wires go to +z). */
function plug(rows: number, cols: number, color: THREE.Material, wire: THREE.Material, opts: { pin?: number; gap?: number[]; split?: number } = {}) {
  const p = opts.pin ?? 0.42;
  const w = cols * p + 0.3 + (opts.split ? 0.25 : 0), h = rows * p + 0.3;
  const g = group();
  const body = (bw: number, x: number) => g.add(box(bw, h, 1.6, color, x, h / 2, 0, 0.06));
  if (opts.split) {
    const a = opts.split * p + 0.15, b = (cols - opts.split) * p + 0.15;
    body(a, -w / 2 + a / 2);
    body(b, w / 2 - b / 2);
  } else body(w, 0);
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      if (opts.gap?.includes(r * cols + c)) continue;
      const x = -w / 2 + 0.3 + c * p + (opts.split && c >= opts.split ? 0.25 : 0);
      g.add(cyl(0.1, 3.2, wire, 8, x, 0.36 + r * p, 2.4).rotateX(Math.PI / 2));
    }
  g.add(box(0.5, 0.3, 0.5, color, opts.split ? -w / 2 + 0.5 : 0, h + 0.1, -0.2, 0.05)); // latch
  return g;
}

const cables: PartModel = {
  id: "cables",
  title: l("Kablolar ve fişler", "Cables and plugs"),
  intro: l(
    "Her fişin biçimi farklıdır; doğru yere yalnız bir yönde girer. Zorlamayın: girmiyorsa yanlış fiş veya ters yöndür. Güç kaynağının kablolarını başka bir güç kaynağında kullanmayın; modüler uçların pin sırası markaya göre değişir.",
    "Each plug has its own shape; it fits the right place in one way only. Do not force it: if it does not go in, it is the wrong plug or the wrong way round. Do not use one power supply's cables on another; the pin order of the modular ends differs between makers.",
  ),
  where: l("Güç kablolarının bir ucu güç kaynağına, diğer ucu parçaya takılır. Veri kabloları anakart ile disk arasındadır.", "One end of a power cable goes to the power supply, the other to the part. Data cables run between the board and the drive."),
  build() {
    const root = new THREE.Group();
    const black = M.black;
    const w = sleeve;
    const at = (o: THREE.Object3D, x: number, z = 0) => (o.position.set(x, 0, z), o);
    const a24 = comp("atx24", l("24 pin ATX ana güç", "24-pin ATX main power"), l("Anakarta 3,3 V, 5 V ve 12 V verir. Bekleme gücü (5 V) ve açma kablosu (PS_ON) da buradadır. 20+4 diye ayrılabilir. Mandal tık sesiyle oturmalıdır.", "Gives the board 3.3 V, 5 V and 12 V. Standby power (5 V) and the turn-on wire (PS_ON) are here too. It can split as 20+4. The latch must click."),
      at(plug(2, 12, black, w), -7), V(-7, 1.8, 0), V(0, 0, -3));
    const eps = comp("eps", l("EPS 8 pin (CPU)", "EPS 8-pin (CPU)"), l("İşlemcinin 12 V gücü. Dört 12 V ve dört toprak kablosu vardır; 4+4 diye ayrılır. Kablosunda \"CPU\" yazar. PCIe fişine benzer, ama kilit biçimi farklıdır: ekran kartına takmaya zorlamayın.", "The CPU's 12 V power. It has four 12 V and four ground wires and splits as 4+4. The cable says \"CPU\". It looks like a PCIe plug but its keying differs: never force it into a graphics card."),
      at(plug(2, 4, black, mat(0xf2c21b, 0.7), { split: 2 }), -0.5), V(-0.5, 1.8, 0), V(0, 0, -3));
    const pcie = comp("pcie8", l("PCIe 8 pin (6+2)", "PCIe 8-pin (6+2)"), l(`Ekran kartının ek gücü. 6 pin ${POWER.pcie6W.value} W, 8 pin ${POWER.pcie8W.value} W taşır; yuva da ${POWER.slotW.value} W verir. 6+2 tasarım hem 6 pinli hem 8 pinli karta uyar. Kablosunda "PCIe" veya "VGA" yazar.`, `Extra power for the graphics card. 6-pin carries ${POWER.pcie6W.value} W, 8-pin ${POWER.pcie8W.value} W; the slot gives ${POWER.slotW.value} W too. The 6+2 design fits both 6-pin and 8-pin cards. The cable says "PCIe" or "VGA".`),
      at(plug(2, 4, black, mat(0xf2c21b, 0.7), { split: 3 }), 3.5), V(3.5, 1.8, 0), V(0, 0, -3));
    const h16 = group(plug(2, 6, black, mat(0xf2c21b, 0.7), { pin: 0.3 }));
    for (let i = 0; i < 4; i++) h16.add(box(0.14, 0.14, 0.6, M.gold, -0.6 + i * 0.4, 1.1, 0.3, 0.01));
    const hpwr = comp("h12v2x6", l("12V-2x6 (16 pin)", "12V-2x6 (16-pin)"), l(`Güçlü ekran kartları için tek fiş: ${POWER.h12v2x6W.value} W'a kadar. On iki güç pini ve dört küçük algılama pini vardır; algılama pinleri karta ne kadar güç alabileceğini söyler. Fişi sonuna kadar itin; yanında keskin bükmeyin.`, `One plug for strong graphics cards: up to ${POWER.h12v2x6W.value} W. It has twelve power pins and four small sense pins; the sense pins tell the card how much power it may draw. Push it fully in; do not bend the cable sharply next to it.`),
      at(h16, 7.5), V(7.5, 1.6, 0), V(0, 0, -3));
    const sp = group(box(2.4, 0.5, 1.3, black, 0, 0.25, 0, 0.04), box(0.5, 0.5, 0.5, black, -1.45, 0.25, -0.4, 0.04));
    for (let i = 0; i < 5; i++) sp.add(cyl(0.08, 3.2, [M.black, M.black, mat(0xf2c21b, 0.7), mat(0xd23a2a, 0.7), mat(0xf08a24, 0.7)][i]!, 8, -0.9 + i * 0.45, 0.25, 2.2).rotateX(Math.PI / 2));
    const sataP = comp("satapower", l("SATA güç (15 pin)", "SATA power (15-pin)"), l("2,5\" SSD ve 3,5\" HDD'nin güç fişi. Yassı ve L biçimlidir; ters girmez. Tek kabloda birkaç fiş vardır. Ucuz Molex–SATA dönüştürücülerinden kaçının: ısınıp eriyebilir.", "The power plug of a 2.5\" SSD or 3.5\" HDD. It is flat and L-shaped, so it fits one way. One cable has several plugs. Avoid cheap Molex-to-SATA adapters: they can heat up and melt."),
      at(sp, -6, 7), V(-6, 1, 7), V(0, 0, -3));
    const sd = group(box(1.2, 0.45, 1.2, mat(0xb52a2a, 0.6), 0, 0.22, 0, 0.04), box(0.35, 0.45, 0.4, mat(0xb52a2a, 0.6), -0.75, 0.22, -0.35, 0.03), box(0.9, 0.12, 3.2, mat(0xb52a2a, 0.6), 0, 0.22, 2.2, 0.02));
    const sataD = comp("satadata", l("SATA veri (7 pin)", "SATA data (7-pin)"), l("Diski anakarttaki SATA bağlantısına bağlar; 6 Gbit/s'ye kadar taşır. Güç taşımaz: disk ayrıca SATA güç fişi ister. Çoğunda metal bir kilit dili vardır.", "Links the drive to a SATA port on the board; it carries up to 6 Gbit/s. It carries no power: the drive also needs a SATA power plug. Most have a metal latch."),
      at(sd, -1.5, 7), V(-1.5, 1, 7), V(0, 0, -3));
    const f4 = group(plug(1, 4, black, sleeve, { pin: 0.26 }), box(0.15, 0.6, 1.4, black, -0.75, 0.3, 0, 0.02));
    const fan4 = comp("fan4", l("Fan 4 pin (PWM)", "Fan 4-pin (PWM)"), l("Toprak, 12 V, devir bilgisi ve PWM. Yandaki küçük kılavuz yönü belirler. 3 pinli fan da 4 pinli başlığa takılır; hızı gerilimle ayarlanır.", "Ground, 12 V, speed signal and PWM. The small guide on the side sets the direction. A 3-pin fan also fits a 4-pin header; its speed is set by voltage."),
      at(f4, 2, 7), V(2, 1, 7), V(0, 0, -3));
    const rgb = group(at(plug(1, 4, mat(0xeeeeee, 0.6), mat(0x3a8ee0, 0.6), { pin: 0.26, gap: [2] }), 0), at(plug(1, 4, M.black, mat(0x3aa04a, 0.6), { pin: 0.26 }), 2));
    const rgbC = comp("rgb", l("ARGB 5 V (3 pin) ve RGB 12 V (4 pin)", "ARGB 5 V (3-pin) and RGB 12 V (4-pin)"), l("Adreslenebilir ARGB: 5 V, veri, boşluk, toprak; her LED ayrı renk alır. Eski RGB: 12 V, kırmızı, yeşil, mavi. ARGB'yi 12 V başlığa takmak LED'leri yakabilir: başlığın yanındaki yazıyı okuyun.", "Addressable ARGB: 5 V, data, gap, ground; each LED gets its own colour. Older RGB: 12 V, red, green, blue. Plugging ARGB into a 12 V header can burn the LEDs: read the label next to the header."),
      at(rgb, 5.5, 7), V(6.5, 1, 7), V(0, 0, -3));
    const comps = [a24, eps, pcie, hpwr, sataP, sataD, fan4, rgbC];
    for (const c of comps) root.add(c.obj);
    return {
      root, comps, spinners: [], glows: [],
      flows: [
        { label: l("Güç: güç kaynağından kablolar boyunca fişlere", "Power: from the power supply along the cables to the plugs"), color: 0xffd23f, path: [V(-7, 0.6, 4.5), V(-7, 0.6, 1), V(-0.5, 1.2, 1), V(7.5, 1.2, 1), V(7.5, 0.6, 5), V(-6, 0.6, 8)] },
        { label: l("Veri: anakart ↔ SATA veri kablosu ↔ disk", "Data: board ↔ SATA data cable ↔ drive"), color: 0x4fa3ff, path: [V(-1.5, 0.4, 11), V(-1.5, 0.4, 7), V(-1.5, 0.4, 5)] },
      ],
      camera: V(0, 15, 19), target: V(0, 0.8, 3.5),
    };
  },
};

export const MORE2: PartModel[] = [pcCase, cables];
