// Bench model with the wheels free to turn. The differential is a closed unit.
// Rotation about Y carries the chassis. The vertical output counters that rotation.
import { chariotStep } from "../pre/engine/masterpieces.ts";
import { TAU, group, box, cylinder, wood, bronze, brass, iron, replica } from "./mechanics.js";

const track = 16, radius = 5;
export function headingAt(degrees, gain = 1) {
  const theta = degrees * TAU / 360;
  // One wheel held still. Turning left reverses the roles of the two wheels.
  return chariotStep({ x:0, y:0, heading:0, pointer:0 }, Math.abs(theta) * track / 2, Math.sign(theta), track, gain);
}

export function content(lang) {
  const T = (tr,en) => lang === "en" ? en : tr;
  const rotors = {}, wheels = [];
  const groupName = T("Yön düzeneği","Direction mechanism");
  const card = T("Kalın karton, ahşap çubuk, tutkal","Thick card, dowel and glue");
  const parts = [];
  function add(id, name, plain, joins, connects, steps, check, mass, color, explode, stage, builder) {
    parts.push({ id, name, plain, group: groupName, order: parts.length, mass, color, explode, stage,
      make: replica(lang, joins, connects, card, steps, check),
      build() {
        const g = builder();
        if (id !== "base") rotors[id] = g;
        return group(g);
      } });
  }
  add("base", T("Döner sehpa","Test stand"), T("Tekerlekleri masadan kaldırır.", "Raises the wheels off the table."),
    T("Ortadaki yatak gövdeyi taşır.", "The centre bearing supports the body."), ["cart"],
    [T("20 cm çaplı tabanı kes.","Cut a 20 cm base."), T("Merkezini işaretle.","Mark its centre."), T("4,6 cm yüksekliğinde bir dayanak ekle.","Add a 4.6 cm support.")],
    T("İki teker serbest dönmeli.","Both wheels should turn freely."),0.8,iron,[0,0,0],4,
    () => group(cylinder(10,0.7,wood,0,0.35),cylinder(2.8,4.6,bronze,0,3)));
  add("cart",T("Araba gövdesi","Chassis"),T("Bir teker daha uzun yol alınca gövde döner.","The body turns when one wheel travels farther."),
    T("Gövdenin merkezini sehpayla hizala.","Align the body centre with the stand."),["base","left","right"],
    [T("13 × 14 cm bir tabla kes.","Cut a 13 × 14 cm deck."),T("İki yanda mil yerlerini işaretle.","Mark axle positions on each side."),T("Ön uca bir yön çizgisi ekle.","Add a heading mark to the front.")],
    T("Gövde dönerken sehpa yerinde kalır.","The stand stays still as the body turns."),0.4,wood,[0,4,0],3,
    () => {
      const deck = group(box(13,2,14,wood,0,6.3),box(0.5,0.15,4,brass,0,7.375,-4.9),
        cylinder(2.4,0.2,bronze,0,7.4));
      for (const side of [-1,1]) {
        const bearing = cylinder(0.85,0.3,brass,side*6.65,6.3);
        bearing.rotation.z = Math.PI/2;
        deck.add(bearing);
      }
      return deck;
    });
  for (const side of [-1,1]) {
    const left = side < 0;
    add(left ? "left" : "right",left ? T("Sol teker","Left wheel") : T("Sağ teker","Right wheel"),
      left ? T("Sağa dönüşte dışta kalır ve daha fazla döner.","In a right turn the left wheel travels farther.") : T("Sola dönüşte dışta kalır ve daha fazla döner.","In a left turn the right wheel travels farther."),
      T("Yarım mili gövdenin yan yatağına tak.","Fit the half-shaft to the side bearing."),["cart","diff"],
      [T("10 cm çapında bir disk kes.","Cut a 10 cm disk."),T("Merkezi del.","Pierce the centre."),T("Bir çubuk ve dönüş işareti ekle.","Add a dowel and a turn marker.")],
      T("İki tekerin merkezleri arası 16 cm.","Wheel centres are 16 cm apart."),0.18,left ? bronze : brass,[side*7,0,0],1,
      () => {
        const g = group(), rim = group(cylinder(5,0.95,wood),cylinder(4.45,1,bronze),cylinder(3.94,1.05,wood),cylinder(0.88,1.2,brass));
        for (let i=0;i<8;i++) {
          const spoke = box(0.42,1.11,7.9,i===0 ? brass : bronze);
          spoke.rotation.y = i*TAU/16; rim.add(spoke);
        }
        rim.rotation.z = Math.PI/2;
        rim.position.set(side*8,6.3,0);
        const axle = cylinder(0.48,0.6,iron,side*7.1,6.3,0);
        axle.rotation.z = Math.PI/2;
        g.add(axle,rim);
        wheels.push(rim);
        return g;
      });
  }
  add("diff",T("Diferansiyel kutusu","Differential housing"),T("Sol ve sağ tekerin aldığı yol farkını iz genişliğine böler.","Divides the difference in wheel travel by the track width."),
    T("Kutuyu aks çizgisi üzerine ortala.","Centre the housing over the axle line."),["cart","pointer"],
    [T("5 cm çaplı üç disk kes.","Cut three 5 cm disks."),T("Üst üste yapıştır.","Glue them together."),T("Üst yüzü mil için del.","Pierce the top for the shaft.")],
    T("Maketin kutusu boştur. İşaretçiyi elle ters çevir.","This replica housing is empty. Counter-rotate the pointer by hand."),0.19,0x579385,[0,9,0],2,
    () => group(cylinder(2.5,2,iron,0,8.5),cylinder(2.65,0.3,bronze,0,9.65)));
  add("pointer",T("Güney oku","South pointer"),T("Başlangıçta güneye ayarlanır. Manyetik alanı ölçmez.","Align it south before starting. It cannot sense a magnetic field."),
    T("Dik milin tepesine sabitle.","Attach to the vertical spindle."),["diff"],
    [T("12 cm uzunluğunda bir ok kes.","Cut a 12 cm arrow."),T("Ortasını işaretle.","Mark its midpoint."),T("Mile bağla ve güneye doğrult.","Attach to the spindle and aim south.")],
    T("Gövde 90° dönerken oku 90° ters çevir.","Turn the arrow back 90° when the body turns 90°."),0.08,0xca5345,[0,15,0],0,
    () => {
      const g=group(cylinder(0.36,3.2,brass,0,11.4),box(0.7,0.45,12,brass,0,13.225,0));
      for(const s of [-1,1]) {
        const wing=box(0.65,0.5,3.5,0xc4412e,s*1.04,13.225,4.53);
        wing.rotation.y=-s*0.68; g.add(wing);
      }
      return g;
    });
  parts.at(-1).without = T("Ok çıkarılınca yön okunamaz. Önce yerine tak.","Refit the pointer before taking a bearing.");
  function pose(degrees) {
    const p = headingAt(degrees);
    for (const obj of Object.values(rotors)) obj.rotation.y = -p.heading;
    rotors.pointer.rotation.y -= p.pointer;
    // The local cylinder axis points left after the quarter turn around Z.
    wheels[0].rotation.x = -Math.max(p.heading,0) * track / radius;
    wheels[1].rotation.x = Math.min(p.heading,0) * track / radius;
  }
  return { outFirst: { cart: ["diff","pointer","left","right"], diff: ["pointer"] }, title:T("Güneyi gösteren araba","South-pointing chariot"), parts, pose,
    note:T("Ma Jun'a atfedilen düzenin modern diferansiyel yorumu. Sehpa üzerinde bir teker sabittir. Kayma yok, kutu içi dişliler gösterilmiyor.",
      "Modern differential interpretation of a design attributed to Ma Jun. One wheel stays still on the test stand. Slip and internal gearing are omitted."),
    motions:[{name:T("Dön","Turn"),duration:10,apply(t){pose(90*Math.sin(t*TAU));}}] };
}
