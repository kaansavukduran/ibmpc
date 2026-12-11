import { TAU, group, box, cylinder, wood, iron, brass, bronze, workbench } from "./mechanics.js";

// An original eight-step example. An empty slot allows the previous note to decay.
export const score = [0,2,1,4,null,3,2,0];
export const pitches = [261.63,293.66,329.63,392,440];
const column = i => (i-2)*1.35;
const horizontal = (r,w,c,x=0) => {
  const m = cylinder(r,w,c,x);
  m.rotation.z = Math.PI/2;
  return m;
};
export function content(lang) {
  const T = (tr,en) => lang==="en" ? en : tr;
  const title = T("Silindirli müzik kutusu","Cylinder music box");
  const {parts,joints,add} = workbench(lang,title,T("Karton, kâğıt tüp, ahşap çubuklar ve tutkal","Card, paper tube, dowels and glue"));
  add("base",T("Ses tablası","Soundboard"),T("Tarağı ve iki yatağı aynı tabanda tutar.","Supports the comb and both bearings."),
    0.45,wood,[0,0,0],4,["bearings","comb"],
    [T("14 × 11 cm taban kes.","Cut a 14 × 11 cm base."),T("Ön kenara tarak çizgisi çek.","Mark a comb line along the front."),T("Altına ikinci katı yapıştır.","Glue a second layer underneath.")],
    T("Tabla düz durmalı.","The board should lie flat."),()=>group(box(14,0.7,11,wood,0,0.35)));
  add("bearings",T("Mil yatakları","Shaft bearings"),T("İki uçta aynı yüksekliği koruyarak silindirin sürtmesini önler.","Match the height at both ends so the drum clears the base."),
    0.12,iron,[0,2,0],3,["base","drum"],
    [T("2,72 cm yüksekliğinde iki ayak kes.","Cut two posts 2.72 cm high."),T("Mil hattını arkadan 4 cm içeride çiz.","Draw the shaft line 4 cm from the back."),T("Ayakları araları 9 cm olacak şekilde sabitle.","Fix the posts 9 cm apart centre to centre.")],
    T("Mil masaya paralel durmalı.","The shaft should be level."),
    ()=>group(...[-4.5,4.5].flatMap(x=>[box(0.8,2.42,1.7,iron,x,1.91,-1.5),cylinder(0.51,0.3,brass,x,3.27,-1.5)])));
  add("drum",T("Pimli silindir","Pinned cylinder"),T("Pimin sıradaki yeri zamanı, sağa veya sola konumu notayı belirler.","The position around the drum sets the beat. The position along its length sets the pitch."),
    0.26,bronze,[0,7,0],1,["bearings","handle","comb"],
    [T("4 cm çaplı tüpü 8 cm uzunlukta kes.","Cut an 8 cm length of 4 cm tube."),T("Çevreyi sekize böl. Beşinci sırayı boş bırakıp diğerlerine kâğıt çıkıntılar yapıştır.","Divide the circumference into eighths. Glue paper tabs to all but the fifth row."),T("Ortadan çubuk geçirip yataklara oturt.","Fit a dowel through the centre and rest it on the bearings.")],
    T("Her 45° dönüşte bir sıra okunur.","One row passes every 45°."),
    ()=>{
      const g=group(horizontal(2,8,bronze),horizontal(0.28,10.4,iron),horizontal(2.02,0.15,brass,-3.87),horizontal(2.02,0.15,brass,3.87));
      score.forEach((note,i)=>{
        if(note===null) return;
        const angle=(i+1)*TAU/score.length;
        const pin=cylinder(0.12,0.4,brass,column(note),2.16*Math.sin(angle),2.16*Math.cos(angle));
        pin.rotation.x=Math.PI/2-angle;
        g.add(pin);
      });
      return g;
    });
  add("handle",T("Çalma kolu","Playing handle"),T("Kolu bir tam tur çevirdiğinde sekiz zaman okunur.","One complete revolution reads eight beats."),
    0.06,brass,[4,0,0],0,["drum"],
    [T("2 cm uzunluğunda kol kes.","Cut a 2 cm arm."),T("Ucuna tutamak ekle.","Add a grip."),T("Diğer ucunu milin sağına bağla.","Attach the other end to the right of the shaft.")],
    T("Kol yan ayağa değmeden döner.","The arm should clear the post."),
    ()=>group(box(0.32,2.1,0.55,brass,5.36,0.8),horizontal(0.32,1.1,wood,6.07).translateX(1.6)));
  add("comb",T("Beş dişli tarak","Five-tine comb"),T("Her dişin kendine özgü bir sesi vardır. Bir pim bir dişi çekip bırakır.","Each tine has its own pitch. A pin plucks and releases a tine."),
    0.18,0x699c95,[0,1,5],1,["base","drum"],
    [T("Beş karton şerit kes.","Cut five strips of card."),T("Şeritleri pim sütunlarıyla hizala.","Align the strips with the pin columns."),T("Arka uçlarını ön desteğe yapıştır.","Glue their fixed ends to the front support.")],
    T("Karton örnek ses üretmez. Pim sırasını elle takip et.","The card replica is silent. Trace the pin sequence by hand."),
    ()=>group(box(8,2.8,1,iron,0,2.1,4.2),...pitches.map((_,i)=>box(0.72,0.16,3.6,0x699c95,column(i),3.58,2.8))));
  parts.at(-1).without = T("Ses üretmek için tarağı tak.","Refit the comb to play a note.");
  function pose(n) {
    for (const id of ["drum","handle"]) {
      joints[id].position.set(0,3.7,-1.5);
      joints[id].rotation.x=n*TAU/score.length;
    }
    const slot = Math.round(n);
    const note = score[(slot+7)%8];
    const lift = Math.max(0,1-Math.abs(n-slot)*6);
    pitches.forEach((_,i)=>{
      const tine = joints.comb.children[i+1];
      const angle = note===i ? 0.065*lift : 0;
      tine.rotation.x=angle;
      tine.position.y=3.58+1.8*Math.sin(angle);
      tine.position.z=4.6-1.8*Math.cos(angle);
    });
  }
  return { title,parts,pose,outFirst:{bearings:["drum","handle"]},
    note:T("Elle çevrilen öğretim maketi. Pimle diş arasında küçük bir açıklık var. Notalar cihazın Mekanizma panelinde sentezlenir. Yay ve hız regülatörü gösterilmez.",
      "Hand-driven teaching model with clearance between pins and tines. Notes are synthesised on the device’s Mechanism panel. The spring and speed governor are omitted."),
    motions:[{name:T("Döndür","Rotate"),duration:8,apply(t){pose(t*8);} }] };
}
