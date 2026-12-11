// Pascaline (1642), exploded-3d-q content: one source for the parts page (parca.html?d=pascaline) and the device player.
// Size: about 36 × 12.6 × 7.2 cm (the Arts et Métiers machine; the Met's loan record gives 8.5 × 13.5 × 37 cm). Six
// digits here; surviving machines have 5 to 8. Masses are estimates (brass replica), not measured. Units cm, y up.
import * as THREE from "three";

const N = 6, PITCH = 6, X0 = 15; // digit i (0 = units, on the right) sits at x = X0 - i * PITCH
export const cx = (i) => X0 - i * PITCH;
const H_FLOOR = 0.4, H_WALL = 5.6, H_LID = 6.0;
const DRUM_Y = 4.45, DRUM_R = 1.1, DRUM_Z0 = -5.2, DRUM_Z1 = -2.8;
const WHEEL_Y = 2.5, WHEEL_R = 1.8, WHEEL_Z = 2;
const DIAL_Z = 2, DIAL_R = 2.2;

const mats = new Map();
function mat(color, roughness = 0.4, metalness = 0.75) {
  const k = `${color}|${roughness}|${metalness}`;
  if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color, roughness, metalness }));
  return mats.get(k);
}
const BRASS = () => mat(0xc9a14a, 0.38, 0.8), BRASS_D = () => mat(0x9c7a32, 0.45, 0.75), STEEL = () => mat(0x8f969c, 0.35, 0.85);
function box(w, h, d, m, x, y, z) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; }
// cylinder along an axis ("x", "y" or "z"), centred at (x, y, z)
function cyl(r, len, m, x, y, z, axis = "y", seg = 32) {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg), m);
  if (axis === "x") o.rotation.z = Math.PI / 2; else if (axis === "z") o.rotation.x = Math.PI / 2;
  o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o;
}
const group = (...k) => { const g = new THREE.Group(); k.flat().forEach((c) => c && g.add(c)); return g; };

// Drum face: two rings of digits, the sum (back ring) and its nines' complement (front ring).
let drumTex = null;
function drumTexture() {
  if (drumTex || typeof document === "undefined") return drumTex;
  const c = document.createElement("canvas"); c.width = 640; c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = "#efe6cf"; g.fillRect(0, 0, 640, 128);
  g.fillStyle = "#1f1f1d"; g.font = "bold 44px serif"; g.textAlign = "center"; g.textBaseline = "middle";
  for (let d = 0; d < 10; d++) {
    // u runs around the drum; the top of the drum shows the digit drawn at u = 0.25 + d / 10 after the drum turns by d steps
    const u = ((10 - d) % 10) * 64 + 32;
    g.fillText(String(9 - d), u, 32);   // front ring: complement
    g.fillText(String(d), u, 96);       // back ring: sum
  }
  drumTex = new THREE.CanvasTexture(c); drumTex.colorSpace = THREE.SRGBColorSpace;
  return drumTex;
}

// live handles for motions and the player
export const H = { dials: [], wheels: [], drums: [], levers: [], slide: null };

function buildCase() {
  const m = BRASS_D(), t = 0.3, h = H_WALL - H_FLOOR;
  return group(
    box(36, H_FLOOR, 12.6, m, 0, H_FLOOR / 2, 0),
    box(36, h, t, m, 0, H_FLOOR + h / 2, 6.3 - t / 2), box(36, h, t, m, 0, H_FLOOR + h / 2, -6.3 + t / 2),
    box(t, h, 12.6 - 2 * t, m, 18 - t / 2, H_FLOOR + h / 2, 0), box(t, h, 12.6 - 2 * t, m, -18 + t / 2, H_FLOOR + h / 2, 0),
  );
}
function buildLid() {
  // top plate with one window (2 × 2.4 cm) above each drum
  const m = BRASS(), y = (H_WALL + H_LID) / 2, th = H_LID - H_WALL, k = [];
  k.push(box(36, th, 6.3 - DRUM_Z1, m, 0, y, (6.3 + DRUM_Z1) / 2));            // front strip (dials)
  k.push(box(36, th, DRUM_Z0 + 6.3, m, 0, y, (DRUM_Z0 - 6.3) / 2));            // back strip
  const edges = [18]; for (let i = 0; i < N; i++) edges.push(cx(i) + 1, cx(i) - 1); edges.push(-18);
  for (let j = 0; j < edges.length; j += 2) { const a = edges[j], b = edges[j + 1]; if (a - b > 0.01) k.push(box(a - b, th, DRUM_Z1 - DRUM_Z0, m, (a + b) / 2, y, (DRUM_Z0 + DRUM_Z1) / 2)); }
  return group(k);
}
function buildDials() {
  const k = [];
  for (let i = 0; i < N; i++) {
    const d = new THREE.Group(); d.position.set(cx(i), H_LID, DIAL_Z);
    d.add(cyl(DIAL_R, 0.25, BRASS(), 0, 0.125, 0));
    d.add(cyl(0.45, 0.35, BRASS_D(), 0, 0.425, 0));
    for (let s = 0; s < 10; s++) { const a = (s / 10) * Math.PI * 2, sp = box(0.18, 0.12, 1.6, BRASS_D(), Math.sin(a) * 1.25, 0.31, Math.cos(a) * 1.25); sp.rotation.y = a; d.add(sp); }
    H.dials[i] = d; k.push(d);
  }
  return group(k);
}
function buildStops() {
  // a fixed finger next to each dial: the stylus stops here
  const k = []; for (let i = 0; i < N; i++) k.push(box(0.3, 0.6, 0.4, STEEL(), cx(i) + 1.6, H_LID + 0.3, DIAL_Z + 2.45));
  return group(k);
}
function buildSlide() {
  // covers the front (complement) ring: the machine shows sums
  const s = box(35, 0.15, 1.2, STEEL(), 0, H_LID + 0.075, DRUM_Z1 - 0.6);
  H.slide = s; return group(s);
}
function buildDrums() {
  const k = [], tex = drumTexture(), len = DRUM_Z1 - DRUM_Z0, zc = (DRUM_Z0 + DRUM_Z1) / 2;
  const face = tex ? new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, metalness: 0 }) : mat(0xefe6cf, 0.7, 0);
  for (let i = 0; i < N; i++) {
    const d = new THREE.Group(); d.position.set(cx(i), DRUM_Y, zc);
    const drum = cyl(DRUM_R, len - 0.1, face, 0, 0, 0, "z", 40);
    d.add(drum, cyl(0.15, len + 0.6, STEEL(), 0, 0, 0, "z", 12));
    H.drums[i] = d;
    const postH = DRUM_Y - H_FLOOR;
    k.push(d, box(0.3, postH, 0.2, BRASS_D(), cx(i), H_FLOOR + postH / 2, DRUM_Z0 - 0.15), box(0.3, postH, 0.2, BRASS_D(), cx(i), H_FLOOR + postH / 2, DRUM_Z1 + 0.15));
  }
  return group(k);
}
function buildWheels() {
  const k = [];
  for (let i = 0; i < N; i++) {
    const w = new THREE.Group(); w.position.set(cx(i), WHEEL_Y, WHEEL_Z);
    w.add(cyl(WHEEL_R, 0.4, BRASS(), 0, 0, 0, "x"));
    for (let p = 0; p < 10; p++) { const a = (p / 10) * Math.PI * 2; w.add(cyl(0.1, 0.3, STEEL(), 0.35, Math.cos(a) * 1.4, Math.sin(a) * 1.4, "x", 10)); }
    H.wheels[i] = w;
    const ph = WHEEL_Y - H_FLOOR;
    k.push(w, cyl(0.12, 1.65, STEEL(), cx(i) + 0.22, WHEEL_Y, WHEEL_Z, "x", 12),
      box(0.3, ph, 0.3, BRASS_D(), cx(i) - 0.45, H_FLOOR + ph / 2, WHEEL_Z), box(0.3, ph, 0.3, BRASS_D(), cx(i) + 0.9, H_FLOOR + ph / 2, WHEEL_Z));
  }
  return group(k);
}
function buildLevers() {
  // the sautoir between digit i and i + 1: a post and a weighted arm that the pins lift and that falls on 9 -> 0
  const k = [];
  for (let i = 0; i < N - 1; i++) {
    const x = cx(i) - 3, ph = 2.2 - H_FLOOR;
    const arm = new THREE.Group(); arm.position.set(x, 2.35, 0);
    arm.add(box(3.6, 0.3, 0.3, STEEL(), 0, 0, 0), box(0.6, 0.5, 0.3, BRASS_D(), -1.5, 0.4, 0));
    H.levers[i] = arm;
    k.push(box(0.4, ph, 0.4, BRASS_D(), x, H_FLOOR + ph / 2, 0), arm);
  }
  return group(k);
}
function buildStylus() { return group(cyl(0.35, 12, STEEL(), 0, 0.35, 9.2, "x", 20), cyl(0.12, 1.2, STEEL(), 6.6, 0.35, 9.2, "x", 12)); }

// show a number: digit i turns the drum, the wheel and the dial by d steps (36° each)
export function showNumber(digits) {
  for (let i = 0; i < N; i++) {
    const d = digits[i] || 0, a = (d / 10) * Math.PI * 2;
    if (H.drums[i]) H.drums[i].rotation.z = a;
    if (H.wheels[i]) H.wheels[i].rotation.x = -a;
    if (H.dials[i]) H.dials[i].rotation.y = -a;
  }
}
export function liftLever(i, p) { if (H.levers[i]) H.levers[i].rotation.z = -0.25 * p; }

const T = (lang) => (tr, en) => (lang === "en" ? en : tr);

export function content(lang = "tr") {
  const l = T(lang);
  const SHOP_METAL = l("Metal levha ve profil satan hırdavatçılar", "Hardware shops that sell sheet metal and profiles");
  const SHOP_LASER = l("Lazer kesim atölyeleri", "Laser cutting workshops");
  const SHOP_3D = l("3B baskı hizmeti veren atölyeler", "3D printing services");
  const SHOP_HOBBY = l("Hobi ve maket malzemesi mağazaları", "Hobby and model making shops");
  const parts = [
    { id: "case", name: l("Kasa", "Case"), group: l("Gövde", "Body"), color: "#8d99ae", explode: [0, 0, 0], stage: 0, mass: 0.9,
      plain: l("Pirinç kutu: bütün mekanizmayı taşır ve korur.", "A brass box: it holds and protects the whole mechanism."),
      like: l("Bir müzik kutusunun gövdesi.", "The body of a music box."),
      without: l("Miller yerinde durmaz; çarklar birbirini tutmaz.", "The shafts do not stay in place; the wheels do not mesh."),
      detail: l("Arts et Métiers'deki makine yaklaşık 36 × 12,6 × 7,2 cm'dir (Met Müzesi'nin ödünç kaydı 8,5 × 13,5 × 37 cm verir). Bu model 6 basamaklıdır; kalan makinelerde 5 ile 8 arası basamak vardır.",
        "The machine in the Arts et Métiers is about 36 × 12.6 × 7.2 cm (the Met's loan record gives 8.5 × 13.5 × 37 cm). This model has 6 digits; surviving machines have 5 to 8."),
      make: { mode: "diy", difficulty: 3, time: l("3–4 saat", "3–4 hours"),
        why: l("Düz levhalardan kesilen bir kutudur; replika için pirinç yerine kontrplak da olur.", "It is a box cut from flat sheets; for a replica plywood works instead of brass."),
        materials: [l("1,5 mm pirinç levha ya da 4 mm kontrplak (36 × 12,6 cm taban, 4 duvar)", "1.5 mm brass sheet or 4 mm plywood (36 × 12.6 cm base, 4 walls)"), l("10 × 10 mm köşe çıtası", "10 × 10 mm corner strip"), l("M3 × 8 vida ve somun", "M3 × 8 screws and nuts")],
        tools: [l("Lazer kesim hizmeti ya da kıl testere", "Laser cutting service or a fret saw"), l("Matkap ve 3 mm uç", "Drill with a 3 mm bit"), l("Eğe", "File"), l("Gönye", "Try square")],
        steps: [l("Tabanı 36 × 12,6 cm, ön ve arka duvarı 36 × 5,2 cm, yan duvarları 12 × 5,2 cm kes.", "Cut the base 36 × 12.6 cm, the front and back walls 36 × 5.2 cm and the side walls 12 × 5.2 cm."),
          l("Kenarlardaki çapağı eğeyle al.", "File off the burrs on the edges."),
          l("Duvarları köşe çıtasıyla tabana dik olarak vidala.", "Screw the walls upright to the base with the corner strip."),
          l("Üst kenarın düz olduğunu cetvelle kontrol et: kapak buraya oturur.", "Check with a ruler that the top edge is flat: the lid sits on it.")],
        check: l("Kutu düz masada sallanmaz; gönye her köşede boşluksuz oturur.", "The box does not rock on a flat table; the square sits flush in every corner."),
        joins: l("Taşıyıcıdır, önce kurulur. Duvarlar tabana köşe çıtası ve M3 vidayla bağlanır.", "It is the carrier and goes first. The walls join the base with corner strips and M3 screws."),
        connects: ["lid", "drums", "wheels", "levers"],
        source: { names: [l("Pirinç levha", "Brass sheet"), l("Kontrplak", "Plywood")], spec: l("Kalınlık 1–1,5 mm pirinç ya da 3–4 mm kontrplak; lazerde kesilecekse atölyeye malzemeyi sor.", "Thickness 1–1.5 mm brass or 3–4 mm plywood; ask the workshop which materials its laser cuts."),
          search: [l("pirinç levha 1.5 mm", "brass sheet 1.5 mm"), l("kontrplak 4 mm lazer kesim", "4 mm plywood laser cut")], where: [SHOP_METAL, SHOP_LASER, SHOP_HOBBY],
          links: [{ t: l("Met Müzesi kaydı (ölçü)", "The Met record (size)"), url: "https://www.metmuseum.org/art/collection/search/777787" }] },
        safety: l("Metal keserken gözlük ve eldiven tak; kenarlar keskin olur. Lazer atölyesinde PVC kesilmez (zehirli gaz).", "Wear goggles and gloves when cutting metal; the edges are sharp. A laser workshop never cuts PVC (toxic gas).") } },
    { id: "lid", name: l("Üst plaka", "Top plate"), group: l("Gövde", "Body"), color: "#5c677d", explode: [0, 10, 0], stage: 1, mass: 0.35,
      plain: l("Kasanın üstünü kapatır; kadranları taşır, sonucu pencerelerden gösterir.", "It closes the top of the case; it carries the dials and shows the result through windows."),
      like: l("Saatin kadranı.", "The face of a clock."),
      without: l("Kadranların oturacağı yer kalmaz; mekanizma tozlanır.", "The dials have nowhere to sit; dust gets into the mechanism."),
      detail: l("Her basamağın üstünde bir pencere vardır. Pencerenin bir yarısı toplamı, öbür yarısı 9'a tümleyeni gösterir.", "There is one window above each digit. One half of the window shows the sum, the other half the nines' complement."),
      make: { mode: "diy", difficulty: 3, time: l("2 saat", "2 hours"),
        why: l("Pencereleri açılmış düz bir levhadır.", "It is a flat sheet with windows cut in it."),
        materials: [l("1,5 mm pirinç levha ya da 3 mm akrilik (36 × 12,6 cm)", "1.5 mm brass sheet or 3 mm acrylic (36 × 12.6 cm)")],
        tools: [l("Lazer kesim hizmeti ya da kıl testere", "Laser cutting service or a fret saw"), l("Eğe", "File"), l("Cetvel ve çizecek", "Ruler and scriber")],
        steps: [l("Her basamak için 2 × 2,4 cm pencere çiz; pencere merkezleri 6 cm arayla olsun.", "Draw a 2 × 2.4 cm window for each digit, with the centres 6 cm apart."),
          l("Pencereleri kes ve kenarlarını eğele.", "Cut the windows and file their edges."),
          l("Plakayı kasanın üstüne koy ve pencerelerin silindirlerin tam üstüne geldiğini işaretle.", "Lay the plate on the case and mark that the windows sit right above the drums.")],
        check: l("Her pencereden bir silindirin iki rakam halkası da görünür.", "Through each window both digit rings of one drum are visible."),
        joins: l("Kasa duvarlarının üstüne oturur; köşelerden 4 vidayla tutturulur.", "It sits on top of the case walls and is held by 4 screws at the corners."),
        connects: ["case", "dials", "stops", "slide"],
        source: { names: [l("Pirinç levha", "Brass sheet"), l("Akrilik (pleksi) levha", "Acrylic sheet")], where: [SHOP_METAL, SHOP_LASER], search: [l("akrilik levha 3 mm", "acrylic sheet 3 mm")] },
        safety: l("Kesilen pencere kenarları keskindir; eğelemeden elleme.", "The cut window edges are sharp; file them before handling.") } },
    { id: "dials", name: l("Giriş kadranları", "Input dials"), group: l("Giriş", "Input"), color: "#e76f51", explode: [0, 14, 0], stage: 0, mass: 0.12,
      plain: l("Sayıyı buradan girersin: kalemi deliğe sokup durdurucuya kadar çevirirsin.", "You enter a number here: put the stylus in a hole and turn it to the stop."),
      like: l("Eski telefonların çevirmeli kadranı.", "The rotary dial of an old telephone."),
      without: l("Makineye sayı girilemez.", "You cannot put a number into the machine."),
      detail: l("Her kadranın 10 bölmesi vardır; bir bölme bir birimdir. Kadran yalnız bir yöne döner, bu yüzden makine toplar.", "Each dial has 10 sectors; one sector is one unit. A dial only turns one way, so the machine adds."),
      make: { mode: "diy", difficulty: 2, time: l("2 saat (6 kadran)", "2 hours (6 dials)"), qty: "6",
        why: l("Düz bir disk ve on kol: 3B yazıcıda ya da lazerde kolayca çıkar.", "A flat disc with ten spokes: easy on a 3D printer or a laser."),
        materials: [l("3 mm akrilik ya da PLA filament", "3 mm acrylic or PLA filament"), l("6 mm çaplı pirinç mil göbeği", "6 mm brass shaft hub")],
        tools: [l("3B yazıcı ya da lazer kesim hizmeti", "3D printer or laser cutting service"), l("Zımpara", "Sandpaper")],
        steps: [l("4,4 cm çaplı disk ve üstüne 10 eşit kol çiz (36° arayla).", "Draw a 4.4 cm disc with 10 equal spokes on top (36° apart)."),
          l("6 adet bas ya da kes.", "Print or cut 6 of them."),
          l("Göbeği ortaya yapıştır ve mile tak.", "Glue the hub in the centre and fit it on the shaft.")],
        check: l("Kadran bir bölme döndüğünde silindir tam bir rakam ilerler.", "When the dial turns one sector, the drum moves exactly one digit."),
        joins: l("Üst plakanın üstüne oturur; mili plakadaki delikten geçip sayma çarkını döndürür.", "It sits on the top plate; its shaft goes through the plate and turns the counting wheel."),
        connects: ["lid", "wheels", "stops"],
        source: { names: [l("PLA filament", "PLA filament"), l("Akrilik levha", "Acrylic sheet")], where: [SHOP_3D, SHOP_LASER, SHOP_HOBBY], search: [l("PLA filament 1.75 mm", "PLA filament 1.75 mm")] } } },
    { id: "stops", name: l("Durdurucular", "Stops"), group: l("Giriş", "Input"), color: "#f4a261", explode: [0, 15, 0], stage: 0, mass: 0.02,
      plain: l("Her kadranın yanındaki sabit tırnak: kalem burada durur.", "The fixed finger next to each dial: the stylus stops here."),
      like: l("Telefon kadranındaki metal tırnak.", "The metal finger on a telephone dial."),
      without: l("Kaç bölme çevirdiğin belli olmaz; yanlış sayı girersin.", "You cannot tell how many sectors you turned; you enter wrong numbers."),
      make: { mode: "diy", difficulty: 1, time: l("30 dk", "30 min"), qty: "6",
        materials: [l("2 mm pirinç tel", "2 mm brass wire"), l("Epoksi yapıştırıcı", "Epoxy glue")],
        tools: [l("Pense", "Pliers"), l("Yan keski", "Side cutters"), l("Eğe", "File")],
        steps: [l("Teli 1 cm boyunda 6 parça kes.", "Cut the wire into 6 pieces 1 cm long."),
          l("Uçlarını eğeyle yuvarla.", "Round the ends with a file."),
          l("Her kadranın sağ önüne, kadranın kenarına 0,5 cm uzaklıkta yapıştır.", "Glue one to the front right of each dial, 0.5 cm from the dial's edge.")],
        check: l("Kalem 9 bölme döndükten sonra tırnağa dayanır, 10. bölmeye geçemez.", "After 9 sectors the stylus rests on the finger and cannot go a tenth."),
        joins: l("Üst plakaya yapıştırılır ya da vidalanır.", "Glued or screwed to the top plate."), connects: ["lid", "dials"],
        source: { names: [l("Pirinç tel", "Brass wire")], where: [SHOP_HOBBY, SHOP_METAL], search: [l("pirinç tel 2 mm", "brass wire 2 mm")] } } },
    { id: "stylus", name: l("Kalem", "Stylus"), group: l("Giriş", "Input"), color: "#e9c46a", explode: [0, 0, 5], stage: 0, mass: 0.03,
      plain: l("Kadranları çevirmek için kullanılan metal çubuk.", "The metal rod used to turn the dials."),
      like: l("Çevirmeli telefonda parmak.", "Your finger on a rotary phone."),
      without: l("Kadranlar parmakla da döner ama kalem bölmeyi tam tutturur.", "The dials also turn with a finger, but the stylus hits the sector exactly."),
      make: { mode: "diy", difficulty: 1, time: l("15 dk", "15 min"),
        materials: [l("7 mm pirinç çubuk, 12 cm", "7 mm brass rod, 12 cm"), l("2 mm çelik uç", "2 mm steel tip")],
        tools: [l("Demir testeresi", "Hacksaw"), l("Eğe", "File"), l("Matkap", "Drill")],
        steps: [l("Çubuğu 12 cm kes.", "Cut the rod to 12 cm."), l("Bir ucuna 2 mm delik aç ve ucu yapıştır.", "Drill 2 mm in one end and glue in the tip."), l("Ucu eğeyle yuvarla.", "Round the tip with a file.")],
        check: l("Uç kadranın deliklerine boşluksuz girer.", "The tip fits the dial's holes without play."),
        joins: l("Bağlanmaz; kullanılırken kadran deliklerine girer.", "It is not fixed; in use it goes into the dial's holes."), connects: ["dials"],
        source: { names: [l("Pirinç çubuk", "Brass rod")], where: [SHOP_METAL, SHOP_HOBBY], search: [l("pirinç çubuk 7 mm", "brass rod 7 mm")] } } },
    { id: "slide", name: l("Sürgü", "Slide"), group: l("Gösterge", "Display"), color: "#95d5b2", explode: [0, 12, 0], stage: 0, mass: 0.04,
      plain: l("Pencerelerin bir yarısını örter: toplarken toplamı, çıkarırken 9'a tümleyeni gösterir.", "It covers one half of the windows: the sum when adding, the nines' complement when subtracting."),
      like: l("İki kanallı bir ekranda kanal düğmesi.", "The channel switch of a two-channel display."),
      without: l("İki rakam halkası birden görünür; hangi sayının sonuç olduğu karışır.", "Both digit rings show at once; it is unclear which number is the result."),
      make: { mode: "diy", difficulty: 1, time: l("30 dk", "30 min"),
        materials: [l("0,5 mm pirinç şerit, 35 × 1,2 cm", "0.5 mm brass strip, 35 × 1.2 cm")],
        tools: [l("Metal makası", "Tin snips"), l("Eğe", "File")],
        steps: [l("Şeridi 35 × 1,2 cm kes.", "Cut the strip 35 × 1.2 cm."), l("Kenarlarını eğele.", "File the edges."), l("Pencerelerin üstüne koy; ileri geri kaydığını dene.", "Lay it over the windows and try that it slides back and forth.")],
        check: l("Sürgü bir konumda yalnız toplam halkasını, öbür konumda yalnız tümleyen halkasını açık bırakır.", "In one position the slide leaves only the sum ring open, in the other only the complement ring."),
        joins: l("Üst plakanın üstünde iki kılavuz arasında kayar.", "It slides on the top plate between two guides."), connects: ["lid", "drums"],
        source: { names: [l("Pirinç şerit", "Brass strip")], where: [SHOP_HOBBY, SHOP_METAL], search: [l("pirinç şerit 0.5 mm", "brass strip 0.5 mm")] },
        safety: l("İnce metal şeridin kenarı keser; eldiven tak.", "The edge of a thin metal strip cuts; wear gloves.") } },
    { id: "drums", name: l("Rakam silindirleri", "Digit drums"), group: l("Gösterge", "Display"), color: "#2a9d8f", explode: [0, 9, 0], stage: 2, mass: 0.15,
      plain: l("Üstünde rakamlar yazılı silindir; döndükçe penceredeki rakam değişir.", "A drum with digits on it; as it turns, the digit in the window changes."),
      like: l("Eski kilometre sayacındaki makaralar.", "The rollers of an old odometer."),
      without: l("Makine hesaplar ama sonucu göremezsin.", "The machine computes but you cannot see the result."),
      detail: l("Her silindirde iki halka vardır: biri 0–9, öbürü 9–0 (9'a tümleyen). Çıkarma bu ikinci halkayla yapılır.", "Each drum has two rings: one 0–9, the other 9–0 (the nines' complement). Subtraction uses this second ring."),
      make: { mode: "diy", difficulty: 2, time: l("2 saat (6 silindir)", "2 hours (6 drums)"), qty: "6",
        materials: [l("PLA filament ya da 22 mm ahşap çubuk", "PLA filament or a 22 mm wooden dowel"), l("Kâğıda basılı rakam şeridi", "A printed paper digit strip"), l("3 mm çelik mil", "3 mm steel shaft"), l("Pirinç dikme (2 adet her silindir)", "Brass posts (2 per drum)")],
        tools: [l("3B yazıcı ya da testere", "3D printer or a saw"), l("Yazıcı", "Printer"), l("Makas", "Scissors"), l("Yapıştırıcı", "Glue")],
        steps: [l("22 mm çaplı, 2,3 cm boyunda silindir bas ya da kes.", "Print or cut a drum 22 mm across and 2.3 cm long."),
          l("Çevresini 10'a böl ve iki halka rakam bas: biri 0–9, yanındaki 9–0.", "Divide the round into 10 and print two rings of digits: one 0–9, next to it 9–0."),
          l("Şeridi silindire yapıştır, ortasından mili geçir.", "Glue the strip around the drum and pass the shaft through its centre."),
          l("Mili iki dikmenin deliğine oturt, dikmeleri tabana vidala.", "Seat the shaft in the holes of two posts and screw the posts to the base.")],
        check: l("Silindir elle çevrilince her rakam pencerenin ortasında durur.", "Turned by hand, each digit stops in the middle of the window."),
        joins: l("Dikmeler kasa tabanına vidalanır; silindir sayma çarkından dişliyle döner.", "The posts screw to the case base; the drum is turned by the counting wheel through gears."),
        connects: ["case", "wheels", "slide"],
        source: { names: [l("PLA filament", "PLA filament"), l("Ahşap çubuk (kavela)", "Wooden dowel"), l("Gümüş çelik mil", "Silver steel rod")], where: [SHOP_3D, SHOP_HOBBY, SHOP_METAL], search: [l("çelik mil 3 mm", "steel rod 3 mm")] } } },
    { id: "levers", name: l("Elde kolları (sautoir)", "Carry levers (sautoir)"), group: l("Elde", "Carry"), color: "#d62828", explode: [0, 8, 0], stage: 3, mass: 0.1,
      plain: l("Bir basamak 9'dan 0'a geçince kol düşer ve sonraki basamağı bir adım iter: elde budur.", "When a digit passes from 9 to 0 the lever falls and pushes the next digit one step: that is the carry."),
      like: l("Domino taşları: biri düşünce sonrakini iter.", "Dominoes: one falls and pushes the next."),
      without: l("Toplama tek basamakta kalır: 9 + 1 sonucu 0 olur, 10 olmaz.", "Adding stays in one digit: 9 + 1 gives 0, not 10."),
      detail: l("Kolu çarkın pimleri yavaşça kaldırır ve kol kendi ağırlığıyla düşer. Bu yüzden 999 + 1'de elde zinciri sırayla ama küçük kuvvetle yürür (Pascal'ın buluşu).", "The wheel's pins lift the lever slowly and it falls by its own weight. So in 999 + 1 the carry chain runs one by one with little force (Pascal's invention)."),
      make: { mode: "diy", difficulty: 4, time: l("4–6 saat", "4–6 hours"), qty: "5",
        why: l("Kol, ağırlık ve pim birlikte ayarlanmalıdır; replikanın en zor parçasıdır.", "Lever, weight and pin must be tuned together; it is the hardest part of the replica."),
        materials: [l("1 mm pirinç levha", "1 mm brass sheet"), l("Ağırlık için 5 g pirinç blok", "A 5 g brass block as the weight"), l("2 mm pim ve pul", "2 mm pin and washer"), l("Pirinç dikme", "Brass post")],
        tools: [l("Kıl testere", "Fret saw"), l("Matkap ve 2 mm uç", "Drill with a 2 mm bit"), l("Eğe", "File"), l("Havya (ağırlığı lehimlemek için)", "Soldering iron (to solder the weight)")],
        steps: [l("3,6 cm boyunda kol kes ve bir ucuna 2 mm pivot deliği del.", "Cut a 3.6 cm arm and drill a 2 mm pivot hole at one end."),
          l("Kolun öbür ucuna ağırlığı lehimle.", "Solder the weight to the other end of the arm."),
          l("Kolu iki basamağın arasındaki dikmeye pimle tak.", "Pin the arm to the post between two digits."),
          l("Çarkı yavaşça çevir: pimler kolu kaldırmalı, 9'dan 0'a geçerken kol düşmeli.", "Turn the wheel slowly: the pins must lift the arm and the arm must fall on 9 to 0.")],
        check: l("999'a 1 eklenince üç kol sırayla düşer ve sayaç 1000 gösterir.", "Adding 1 to 999 makes three levers fall in turn and the counter shows 1000."),
        joins: l("Dikmesi tabana vidalanır; kol dikmeye pimle takılır ve iki çarkın arasında durur.", "Its post screws to the base; the arm is pinned to the post and sits between two wheels."),
        connects: ["case", "wheels"],
        source: { names: [l("Pirinç levha", "Brass sheet"), l("Pirinç dikme (spacer)", "Brass standoff")], where: [SHOP_METAL, SHOP_HOBBY], search: [l("pirinç spacer M3", "brass standoff M3")] },
        safety: l("Havya 350 °C'ye ısınır; standında tut, lehim dumanını solumamak için havalandır.", "A soldering iron reaches 350 °C; keep it in its stand and ventilate so you do not breathe the fumes.") } },
    { id: "wheels", name: l("Sayma çarkları", "Counting wheels"), group: l("Hesap", "Computing"), color: "#4895ef", explode: [0, 9, 0], stage: 4, mass: 0.2,
      plain: l("Kadranın döndürdüğü pimli çark: hangi rakamda olduğunu tutar ve silindiri çevirir.", "The pinned wheel the dial turns: it holds which digit it is on and turns the drum."),
      like: l("Saat dişlisi: bir diş bir dakika gibi, burada bir pim bir birim.", "A clock gear: as one tooth is a minute, here one pin is one unit."),
      without: l("Kadran döner ama hiçbir şey sayılmaz.", "The dial turns but nothing is counted."),
      detail: l("Gerçek makinede kilit tırnağı çarkın geriye dönmesini engeller. Bu öğretim modelinde tırnak çizilmedi ve kadran ile rakam silindiri arasındaki aktarım sadeleştirildi.", "A pawl keeps the wheel from turning backwards on the original machine. This teaching model omits the pawl and simplifies the drive between the dial and digit drum."),
      make: { mode: "diy", difficulty: 3, time: l("3 saat (6 çark)", "3 hours (6 wheels)"), qty: "6",
        materials: [l("3 mm akrilik ya da PLA", "3 mm acrylic or PLA"), l("2 mm çelik pim (60 adet)", "2 mm steel pins (60)"), l("3 mm çelik mil", "3 mm steel shaft"), l("Pirinç dikme (2 adet her çark)", "Brass posts (2 per wheel)")],
        tools: [l("3B yazıcı ya da lazer kesim hizmeti", "3D printer or laser cutting service"), l("Matkap ve 2 mm uç", "Drill with a 2 mm bit"), l("Çekiç", "Hammer")],
        steps: [l("3,6 cm çaplı disk kes; ortasına 3 mm mil deliği aç.", "Cut a 3.6 cm disc with a 3 mm shaft hole in the centre."),
          l("Merkezden 1,4 cm uzaklıkta, 36° arayla 10 adet 2 mm delik del.", "Drill 10 holes of 2 mm, 36° apart, 1.4 cm from the centre."),
          l("Pimleri deliklere çak; hepsi aynı boyda çıksın.", "Press the pins into the holes; they must all stick out the same."),
          l("Çarkı mile tak, mili iki dikmeye oturt ve dikmeleri tabana vidala.", "Fit the wheel on the shaft, seat the shaft in two posts and screw the posts to the base.")],
        check: l("Çark bir tur döndüğünde 10 pim elde koluna sırayla değer.", "In one turn of the wheel the 10 pins touch the carry lever in turn."),
        joins: l("Dikmeleri tabana vidalanır; mili kadranın miliyle bağlıdır.", "Its posts screw to the base; its shaft is coupled to the dial's shaft."),
        connects: ["case", "dials", "drums", "levers"],
        source: { names: [l("Akrilik levha", "Acrylic sheet"), l("Çelik pim (dowel pin)", "Steel dowel pin")], where: [SHOP_LASER, SHOP_3D, SHOP_METAL], search: [l("çelik pim 2 mm", "dowel pin 2 mm")] } } },
  ];
  const builders = { case: buildCase, lid: buildLid, dials: buildDials, stops: buildStops, slide: buildSlide, drums: buildDrums, levers: buildLevers, wheels: buildWheels, stylus: buildStylus };
  for (const p of parts) p.build = builders[p.id];
  // the carry chain: 999 + 1 = 1000 (one step on the units dial; three levers fall in turn)
  const motions = [{ name: l("Elde zinciri: 999 + 1", "Carry chain: 999 + 1"), duration: 6, apply(t) {
    const step = (a, b) => Math.min(Math.max((t - a) / (b - a), 0), 1);
    const u = step(0.05, 0.35);
    const digits = [9 + u, 9, 9, 0, 0, 0];
    const fall = [step(0.35, 0.5), step(0.5, 0.65), step(0.65, 0.8)];
    for (let k = 0; k < 3; k++) { digits[k + 1] += fall[k]; liftLever(k, k === 0 ? u * (1 - fall[0]) : (1 - fall[k]) * (t > 0.05 ? 1 : 0)); }
    for (let k = 3; k < N - 1; k++) liftLever(k, 0);
    showNumber(digits.map((d) => d % 10));
  } }];
  return { title: l("Pascaline (1642): parça parça", "Pascaline (1642): part by part"), short: "Pascaline", parts, motions };
}
