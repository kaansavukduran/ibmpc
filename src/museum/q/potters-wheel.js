import * as THREE from "three";
import { TAU, solid, group, box, cylinder, wood, bronze, iron, brass, workbench } from "./mechanics.js";

// Compare two ideal thin rims under the same opposing torque. SI units.
export function coast(seconds,mass) {
  const inertia=mass*0.04**2, torque=0.0004;
  const acceleration=torque/inertia, stop=4/acceleration;
  const t=Math.min(seconds,stop);
  return {speed:Math.max(0,4-acceleration*t),angle:4*t-acceleration*t*t/2,stop};
}
// Hollow parts leave a running clearance around the fixed pin. Dimensions in cm.
function ring(outer,inner,h,y,color) {
  const outline=new THREE.Shape();
  outline.absarc(0,0,outer,0,TAU,false);
  const hole=new THREE.Path();
  hole.absarc(0,0,inner,0,TAU,true);
  outline.holes.push(hole);
  const geo=new THREE.ExtrudeGeometry(outline,{depth:h,bevelEnabled:false,curveSegments:24});
  geo.rotateX(-Math.PI/2);
  return solid(geo,color,0,y,0);
}

// Enlarged centre section, with clearances exaggerated so the two bearing
// surfaces and the three millimetres of headroom remain legible on a phone.
function section(T) {
  return `<svg viewBox="0 0 340 185" role="img" aria-label="${T("Sabit pimle dönen kovanın kesiti","Section through the stationary pin and rotating sleeve")}" font-size="13" fill="currentColor">
    <path fill="#ad643f" d="M68 146h204v21H68z"/>
    <path fill="#d49348" d="M68 33h204v13H68zM68 118h86v21H68zM186 118h86v21H186z"/>
    <path fill="#b98149" d="M129 46h25v14h-25zM186 46h25v14h-25z"/>
    <path fill="#dab468" d="M139 139h22v7h-22zM179 139h22v7h-22z"/>
    <path fill="#299996" d="M154 46h7v93h-7zM179 46h7v93h-7z"/>
    <path fill="#8597ae" d="M164 56h12v111h-12z"/>
    <g fill="none" stroke="currentColor" stroke-width="1.1">
      <path d="M87 27v11M230 27v25h-32M99 77h58M99 101h71M174 50h9l27 16h10M251 101v27M205 142h68l6 -15M178 158h38v12"/>
    </g>
    <text x="68" y="22">${T("Tabla","Plate")} Ø70</text><text x="214" y="22">${T("Göbek","Hub")} Ø20</text>
    <text x="8" y="81">${T("Kovan","Sleeve")} 30</text><text x="8" y="105">${T("Sabit pim","Fixed pin")}</text>
    <text x="219" y="80">${T("Boşluk","Gap")} 3</text><text x="218" y="98">${T("Volan","Rim")} Ø80</text>
    <text x="278" y="124">${T("Pul","Washer")}</text><text x="188" y="182">${T("Taban","Base")} 8 mm</text>
  </svg>`;
}

// Glue the sleeve into the loose disc, then the hub onto the loose rotor.
// Return the completed subassembly to the pin only after the joint is seated.
function place(id,t,P) {
  if(id!=="shaft" && id!=="plate") return false;
  const lift=Math.min(t*1.7,1)*3.05;
  P.get("rim").obj.position.y+=lift;
  const separation=Math.max(0,(t-1/1.7)/(1-1/1.7));
  P.get("shaft").obj.position.y+=lift+(id==="shaft" ? 1.1*separation : 0);
  if(id==="plate") P.get("plate").obj.position.y+=lift+1.3*separation;
  return true;
}

export function content(lang) {
  const T=(tr,en)=>lang==="en"?en:tr;
  const title=T("Çömlekçi çarkı","Potter’s wheel");
  const {parts,joints,add}=workbench(lang,title,"");
  const glue=T("Beyaz tutkal","PVA glue");
  const tools=T("Cetvel, kurşun kalem, kesim altlığı ve maket bıçağı","Ruler, pencil, cutting mat and craft knife");
  const shop=T("Kırtasiye veya maket malzemecisi","Stationery or model shop");
  const safety=T("Kesme ve delme işini bir yetişkin altlık üzerinde yapsın.","An adult should cut and punch parts on a mat.");
  function sheet(materials,tools,where,spec,remedy) {
    Object.assign(parts.at(-1).make,{materials,tools,source:{names:materials,where:[where],spec},safety,remedy});
  }
  add("base",T("Taban ve sabit pim","Base and fixed pin"),T("Pim dönme eksenini belirler. İnce pul, volanın tabana sürtünmesini önler.","The pin defines the axis. A thin washer keeps the flywheel off the base."),
    0.7,wood,[0,0,0],4,["rim","shaft"],
    [T("120 × 120 mm mukavvayı kat kat yapıştırarak 8 mm kalınlığa getir. Düz bir ağırlık altında kurut.","Glue layers of 120 × 120 mm board to a thickness of 8 mm. Dry under a flat weight."),
     T("Köşegenlerin kesiştiği yere 4 mm delik aç. 36 mm uzunluğundaki pimin iki ucunu düzelt.","Punch a 4 mm hole where the diagonals meet. Smooth both ends of the 36 mm pin."),
     T("Pimin alt 8 mm’sini tutkalla tabana sabitle. Alt uç tabanla aynı hizada, üstte 28 mm kalsın. Kuruyunca pulu geçir. Pul serbest kalsın.","Glue the lower 8 mm of the pin into the base, flush underneath and projecting 28 mm. Once dry, slip on the washer and leave it loose.")],
    T("Gönye ile iki yönden bak. Pim tabana dik durmalı.","Check with a square in two directions. The pin should stand upright."),
    ()=>group(box(12,0.8,12,wood,0,0.4),cylinder(0.2,2.8,iron,0,2.2),ring(0.7,0.25,0.1,0.8,brass)));
  sheet([T("8 mm mukavva taban","8 mm board base"),T("Ø4 × 36 mm ahşap çubuk","Ø4 × 36 mm wood dowel"),T("1 mm kalınlığında, iç çapı 5 mm düz pul","1 mm flat washer, 5 mm bore"),glue],
    [tools,T("Gönye ve 4 mm delgeç","Square and 4 mm punch")],T("Mukavva ve çubuk için maketçi, pul için hırdavatçı","Model shop for card and dowel, hardware shop for the washer"),
    T("Düz, kıymıksız çubuk seç. Pulun dış çapı yaklaşık 14 mm olsun.","Pick a straight, smooth dowel and a washer about 14 mm across."),
    T("Pim eğikse tutkal kurumadan gönye ile düzelt.","Straighten a leaning pin with the square before the glue sets."));

  add("rim",T("Volan","Flywheel"),T("Geniş disk dönüşü sürdürür. Aynı hızda ve aynı fren torkunda ağır çember daha geç durur.","The wide disc stores rotational energy. At equal speed and braking torque the heavier rim stops later."),
    0.5,bronze,[0,3,0],3,["base","shaft"],
    [T("Önce pipeti pimin üzerinde dene. Rahatça dönmeli. 80 mm çaplı bir disk kesip merkezini işaretle.","Try the straw on the pin first. It should turn freely. Cut an 80 mm disc and mark its centre."),
     T("Deliği pipetin dış çapına göre aç. Pipet sıkışmadan tam otursun. Kenara bir çizgi çiz.","Punch the centre to match the outside of the straw. Aim for a snug fit without crushing it. Mark the rim."),
     T("Diski pime geçirip pulun üzerine bırak. Bu ilk prova için tutkal kullanma. Sonraki adımda diski tekrar kaldıracaksın.","Slip the disc over the pin onto the washer without glue. You will lift it off again in the next step.")],
    T("Diski elle bir tur çevir. Tabanla kenar arasında boşluk kalmalı.","Turn the disc by hand once. Its edge should clear the base."),
    ()=>group(ring(4,0.305,0.5,0.9,bronze),box(0.22,0.02,0.5,iron,0,1.41,3.65)));
  sheet([T("Ø80 × 5 mm mukavva disk","Ø80 × 5 mm card disc")],[tools,T("Pergel ve delgeç","Compass and punch")],shop,
    T("Düz mukavva seç. İnce kartonları toplam 5 mm olacak şekilde katlayabilirsin.","Choose flat board or laminate thin card to 5 mm."),
    T("Kenar bir noktada sürtüyorsa diski düzleştir ve pulun yerini kontrol et.","If one edge rubs, flatten the disc and check the washer."));

  add("shaft",T("Dönen kovan","Rotating sleeve"),T("Sabit pimin çevresinde dönen pipet volanı üst tablaya bağlar.","A straw rotates around the fixed pin and links the flywheel to the top plate."),
    0.08,iron,[0,6,0],2,["base","rim","plate"],
    [T("Pipetten 30 mm kes. Uçları düz olsun. Volanı pimden çıkar ve masaya yatır.","Cut a 30 mm straw with square ends. Lift the flywheel off the pin and lay it flat."),
     T("Pipeti diske geçir. Alt ucu diskin alt yüzüyle aynı hizada olsun. Sadece üst yüzde pipetin dışıyla disk arasına az tutkal sür.","Insert the straw flush with the bottom face of the disc. Apply a small bead of glue around the outside of the straw on the upper face only."),
     T("Dik tutup kurut. Volanla birlikte pime indir. Pimle pipetin arasına tutkal girmesin.","Hold upright until dry. Lower the sleeve and flywheel onto the pin together. Keep glue away from the pin and the bore.")],
    T("Kovanı çevirince volan da döner. Pimin ucu kovanın ağzından 3 mm aşağıda kalır.","The flywheel turns with the sleeve. The pin ends 3 mm below the top of the sleeve."),
    ()=>group(ring(0.3,0.245,3,0.9,iron)));
  sheet([T("30 mm kâğıt pipet","30 mm paper straw"),glue],[tools,T("Gönye","Square")],shop,
    T("İç çap 4,5–5 mm, dış çap yaklaşık 6 mm. Kâğıda beyaz tutkal iyi tutunur.","Inside diameter 4.5–5 mm, outside about 6 mm. PVA bonds well to paper."),
    T("Takılıyorsa kovanı çıkar. İçinde tutkal veya ezik varsa pipeti yenile.","If it binds, lift off the sleeve. Replace a dented or clogged straw."));

  add("plate",T("Üst tabla","Top plate"),T("Küçük göbek tablayı düz tutar. Kenar çizgisi her turu görünür kılar.","A small hub supports the plate. A rim mark makes each turn visible."),
    0.11,brass,[0,9,0],1,["shaft","clay"],
    [T("70 mm çaplı tabla ve 20 mm çaplı göbek kes. Yalnız göbeği del. Pipetin çevresine ince bir tutkal payı bırak.","Cut a 70 mm plate and a 20 mm hub. Punch the hub only. Leave a thin gap for glue around the straw."),
     T("Göbeği tablanın altına ortalayıp yapıştır. Üst yüzde merkezden kenara bir çizgi çek.","Centre and glue the hub underneath the plate. Draw a line from the centre to the rim on top."),
     T("Volanı kovanla birlikte kaldır. Göbeği kovanın üst ucuna takıp dıştan yapıştır. Tabla volana paralel kuruyunca bütünü pime geçir.","Lift off the flywheel and sleeve. Fit the hub over the top of the sleeve and glue around the outside. Dry parallel to the flywheel, then slide the unit back over the pin.")],
    T("Tablayı çevir. İki diskin çizgileri aralarındaki açıyı korumalı.","Turn the plate. The angle between the two rim marks should stay constant."),
    ()=>group(ring(1,0.32,0.4,3.5,wood),cylinder(3.5,0.4,brass,0,4.1),box(0.16,0.02,3.4,iron,0,4.31,1.7)));
  sheet([T("4 mm mukavva, Ø70 ve Ø20 mm diskler","4 mm board, Ø70 and Ø20 mm discs"),glue],[tools,T("Pergel ve delgeç","Compass and punch")],shop,
    T("Düz, hafif ve sert karton kullan.","Use light, stiff, flat card."),
    T("Yalpalıyorsa tablanın karşılıklı iki kenarıyla volan arasını ölç. Aralık iki tarafta da 21 mm olmalı.","If it wobbles, measure the gap to the flywheel at opposite edges. Both gaps should be 21 mm."));

  add("clay",T("Minik kap","Miniature pot"),T("Kap ortadaysa kenarı her turda elinin önünden aynı uzaklıkta geçer.","A centred pot passes your stationary hand at the same distance on each turn."),
    0.12,0xb45838,[0,13,0],0,["plate"],
    [T("Bezelye kadar hafif oyun hamurunu masada yuvarla. Altını düzleştir.","Roll a pea-sized ball of lightweight modelling dough on the table. Flatten its base."),
     T("Ortayı parmağınla hafifçe çukurlaştır. Kabı tabladan ayrı şekillendir.","Make a small hollow with your fingertip. Shape the pot off the wheel."),
     T("Kabı duran tablanın merkezine koy. Kenara parmağınla hafifçe dokunup bırak.","Set the pot on the centre of the stationary plate. Gently nudge the rim and let go.")],
    T("Pim sabit kalırken iki disk ve kap birlikte dönmeli.","Both discs and the pot should rotate together while the pin stays still."),
    ()=>group(solid(new THREE.LatheGeometry([[0,0],[1.2,0],[1.38,0.26],[1.86,1.2],[1.82,1.8],[1.42,2.3],[1.29,2.8],[1.5,3],[1.28,3],[1.08,2.8],[1.2,2.2],[1.63,1.65],[1.64,1.2],[1.1,0.28],[0,0.28]].map(([x,y])=>new THREE.Vector2(x,y)),48),0xb45838,0,4.32,0)));
  sheet([T("Hafif oyun hamuru","Lightweight modelling dough")],[T("Ellerin","Your hands")],T("Kırtasiye veya oyuncakçı","Stationery or toy shop"),
    T("Kuru, yumuşak ve hafif bir hamur seç. Islak kil kartonu büker.","Choose soft, dry, light dough. Wet clay warps the card."),
    T("Kap daire çiziyorsa durdurup yeniden ortala. Tabla eğiliyorsa hamuru küçült.","If the pot orbits the centre, stop and recenter it. Use less dough if the plate bends."));
  parts.at(-1).make.safety=T("Elle yavaşça döndür. Motor, ağırlık ve su ekleme.","Turn gently by hand. Keep motors, weights and water away.");
  parts.at(-1).without=T("Deneyi başlatmak için kabı ortala.","Centre the pot to begin.");
  function pose(seconds) {
    const {angle}=coast(seconds,0.5);
    for(const id of ["rim","shaft","plate","clay"]) joints[id].rotation.y=angle;
  }
  const workshop={
    intro:T("Elle dönen karton maket. Dersteki 250 ve 500 g değerleri hesap içindir. Makete ağırlık ekleme.","Hand-spun card model. The 250 and 500 g values are for the simulation only. Do not add weights."),
    template:T("./comlekci-carki-montaj.pdf","./potters-wheel.svg"), section:section(T), place,
    finish:T("Volana hafifçe dokun. Kovan iki diski birlikte döndürürken pim tabanda sabit kalır. Maket durunca kabı çıkarıp aynı hareketi tekrarla.","Nudge the flywheel. The sleeve turns both discs while the pin stays fixed. Once it stops, remove the pot and repeat.")
  };
  return {title,parts,pose,workshop,outFirst:{rim:["shaft","plate","clay"],shaft:["plate","clay"],plate:["clay"]},
    note:T("Hızlı çarkı temsil eden maket. İdeal ince çemberler, sabit fren torku. Mil, kil ve tablanın ataleti hız hesabına katılmadı.",
      "Model of a fast wheel. Ideal thin rims under constant braking torque. The speed estimate omits spindle, plate and clay inertia."),
    motions:[{name:T("Döndür","Spin"),duration:9,apply(t){pose(t*9);}}]};
}
