// Horizontal slider-crank experiment. Pin centres and rod length are in cm.
import { TAU, group, box, cylinder, wood, bronze, brass, iron, workbench } from "./mechanics.js";

const pivot = -5, radius = 2, length = 8;
export function linkage(degrees) {
  const angle = degrees * TAU / 360;
  const z = radius * Math.sin(angle), x = pivot + radius * Math.cos(angle);
  const run = Math.sqrt(length ** 2 - z ** 2);
  const slider = x + run;
  return { angle, x, z, slider, travel:slider - (pivot + length - radius), tilt:Math.atan2(z, run) };
}

export function content(lang) {
  const T = (tr,en) => lang === "en" ? en : tr;
  const title = T("El-Cezeri ve krank","Al-Jazari and the crank");
  const { parts, joints, add } = workbench(lang, title,
    T("Mukavva, iki kâğıt perçini, tutkal","Card, two split pins and glue"));
  add("base",T("Pompa tablası","Pump bed"),T("Mil merkezi ile kızak eksenini aynı doğru üzerinde tutar.","Keeps the pivot on the slider centreline."),
    0.75,wood,[0,0,0],4,["crank","guide"],
    [T("18 × 9 cm tabla kes.","Cut an 18 × 9 cm bed."),T("Uzun ekseni çiz.","Draw the long axis."),T("Soldan 4 cm içerideki mil yatağını tablaya sabitle.","Fix a pivot to the bed 4 cm from the left.")],
    T("Merkez, eksen çizgisinde kalmalı.","The pivot should lie on the line."),
    () => group(box(18,0.8,9,wood,0,0.4),cylinder(1.1,0.3,iron,pivot,0.95)));
  add("guide",T("Kızak yolu","Guide rails"),T("İki ray pistonun yana kaçmasını önler.","Two rails prevent sideways movement."),
    0.14,iron,[0,2,0],3,["base","slider"],
    [T("İki adet 7 cm şerit kes.","Cut two 7 cm strips."),T("Orta çizgiden iki yana 9 mm ölç.","Measure 9 mm either side of the line."),T("Rayları eksene paralel yapıştır.","Glue the rails parallel to the axis.")],
    T("Boşluk her yerde 18 mm olmalı.","The gap should be 18 mm throughout."),
    () => group(...[-1,1].map(s=>box(7,0.55,0.36,iron,3,1.075,s*1.08))));
  add("crank",T("Krank diski","Crank disc"),T("Milin 2 cm dışındaki pim her turda bir daire çizer.","A pin 2 cm from the shaft traces a circle each turn."),
    0.32,bronze,[0,5,0],2,["base","rod"],
    [T("6 cm çaplı disk kes.","Cut a 6 cm disc."),T("Merkez ve 2 cm dışındaki deliği aç.","Pierce the centre and a hole 2 cm away."),T("Diski tabladaki mile geçir.","Seat the disc on the bed pivot.")],
    T("Dış delik bir turda 4 cm genişliğinde bir daire çizer.","The outer hole traces a circle 4 cm across."),
    () => group(cylinder(3,0.4,bronze,0,0.2),cylinder(0.52,0.4,iron,0,0.6),cylinder(0.44,0.4,brass,2,0.6)));
  add("slider",T("Piston","Piston"),T("Yalnız düz bir çizgide gider. Bir turda ileri ve geri birer strok yapar.","It slides in a straight line, making one forward and one return stroke per turn."),
    0.15,0x509789,[0,5,0],2,["guide","rod","base"],
    [T("2 × 1,7 cm dikdörtgen kes.","Cut a 2 × 1.7 cm rectangle."),T("Ortasını del.","Pierce the centre."),T("Pistonu rayların arasına koy.","Place it between the rails.")],
    T("Uçlarda sıkışmadan gidip gelmeli.","It should slide freely at both ends."),
    () => group(box(2,0.7,1.7,0x509789,0,0.35),cylinder(0.44,0.4,brass,0,0.9)));
  add("rod",T("Biyel","Connecting rod"),T("Bir ucu krank pimiyle döner. Öteki ucu pistonu iter ve çeker.","One end circles with the crank pin. The other pushes and pulls the piston."),
    0.1,brass,[0,9,0],0,["crank","slider"],
    [T("9 × 1 cm şerit kes.","Cut a 9 × 1 cm strip."),T("Uçlardan 5 mm içeride delik aç.","Punch holes 5 mm from each end."),T("Krank ve pistona perçinlerle gevşekçe bağla.","Loosely pin it to the crank and piston.")],
    T("Pimler arası 8 cm kalır.","The pins stay 8 cm apart."),
    () => group(box(8,0.38,0.74,brass,4,0.19),...[0,8].flatMap(x=>[cylinder(0.57,0.4,brass,x,0.2),cylinder(0.27,0.15,iron,x,0.475)])));
  parts.at(-1).without = T("Biyel olmadan piston hareketi aktarılamaz.","Refit the rod to drive the piston.");
  function pose(degrees) {
    const p = linkage(degrees);
    joints.crank.position.set(pivot,1.1,0);
    joints.crank.rotation.y = -p.angle;
    joints.rod.position.set(p.x,1.9,p.z);
    joints.rod.rotation.y = p.tilt;
    joints.slider.position.set(p.slider,0.8,0);
  }
  return { title, parts, pose, outFirst:{ crank:["rod"], slider:["rod"] },
    note:T("1206 tarihli su kaldırma makinelerinden esinlenen tek pistonlu deney. Ölçüler makete ait. Suyun ve valflerin davranışı modellenmedi. İlk krankın kime ait olduğu tartışmalı.",
      "A single-piston experiment inspired by the water-raising machines of 1206. Dimensions refer to the replica. Water and valves are omitted. Priority for the crank is disputed."),
    motions:[{ name:T("Çevir","Turn"),duration:6,apply(t){ pose(360*t); } }] };
}
