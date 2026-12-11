// The card chain has been laid flat to expose all eight picks at once.
import * as THREE from "three";
import { CARD_PRESETS, weave } from "../pre/engine/masterpieces.ts";
import { group, solid, box, cylinder, wood, bronze, brass, iron, workbench } from "./mechanics.js";

const slots = Array.from({length:8},(_,i)=>i-3.5);
export const cards = CARD_PRESETS.twill;
export const cloth = weave(cards,2);
const warp = 0x438780, weft = 0xd49858;

function punchedStrip() {
  const strip = group();
  cards.forEach((row,i)=>{
    const shape = new THREE.Shape();
    shape.moveTo(-4.15,-0.47);
    shape.lineTo(4.15,-0.47);
    shape.lineTo(4.15,0.47);
    shape.lineTo(-4.15,0.47);
    shape.closePath();
    row.forEach((hole,j)=>{
      if (!hole) return;
      const cut = new THREE.Path();
      cut.absarc(slots[j],0,0.25,0,Math.PI*2,true);
      shape.holes.push(cut);
    });
    const card = new THREE.ExtrudeGeometry(shape,{depth:0.16,bevelEnabled:false,curveSegments:8});
    card.rotateX(-Math.PI/2);
    strip.add(solid(card,0xe6c38b,-4,0.8,slots[i]));
  });
  return strip;
}
export function content(lang) {
  const T = (tr,en)=>lang==="en"?en:tr;
  const title = T("Jacquard tezgâhı","Jacquard loom");
  const {parts,joints,add} = workbench(lang,title,T("İki renkli kâğıt, karton, çubuk ve tutkal","Two colours of paper, card, dowels and glue"));
  add("base",T("Okuma tablası","Reading bed"),T("Kartlar solda, dokuma örneği sağda durur.","Cards sit on the left, the woven sample on the right."),
    0.7,wood,[0,0,0],4,["cards","track","cloth"],
    [T("20 × 10 cm tabla kes.","Cut a 20 × 10 cm base."),T("Sol tarafa sekiz sıra çiz.","Mark eight rows on the left."),T("Sağ tarafa dokuma zemini yapıştır.","Glue a weaving mat to the right.")],
    T("Kart ve dokuma sıraları hizalı olmalı.","Check the card and fabric rows line up."),()=>group(box(20,0.8,10,wood,0,0.4)));
  add("cards",T("Sekiz delikli kart sırası","Eight punched cards"),T("Her kart bir atkı geçişini kodlar. Bir delik, karşısındaki çözgüyü kaldırır.","Each card encodes one pick. A hole selects a warp thread to rise."),
    0.08,0xe6c38b,[0,5,0],2,["base","reader"],
    [T("Sekiz eşit kart kes.","Cut eight equal cards."),T("İki delik, iki boşluk dizisini her sırada bir sağa kaydır.","Punch two, skip two, shifting right one place per row."),T("Kartları okuma sırasıyla sol alana diz.","Lay the cards in order on the left.")],
    T("Kart başına dört delik düşer.","There should be four holes per card."),punchedStrip);
  add("track",T("Kılavuz raylar","Guide rails"),T("Okuyucuyu her sırada deliklerle aynı eksende tutar.","Keep the reader lined up with each row of holes."),
    0.19,iron,[0,4,0],2,["reader","base"],
    [T("İki rayı 9 cm boyunda kes.","Cut two 9 cm rails."),T("Rayları kartların iki yanına koy.","Place a rail on each side of the cards."),T("Rayları paralel yapıştır.","Glue the rails parallel to each other.")],
    T("Merkezler arası 9,2 cm.","The centres should be 9.2 cm apart."),
    ()=>group(...[-8.6,0.6].map(x=>box(0.44,1.5,9,iron,x,1.55))));
  add("reader",T("İğne sırası","Needle bar"),T("Bir delik varsa iğne aşağı iner. Bağlı kancanın seçimi çözgüye iletilir.","A needle drops at a hole. The associated hook selection passes to the warp."),
    0.21,brass,[0,9,0],0,["track","cards"],
    [T("10 cm karton köprü kes.","Cut a 10 cm card bridge."),T("1 cm aralıklı sekiz çubuk tak.","Fit eight rods spaced 1 cm apart."),T("Köprüyü raylara oturt.","Rest the bridge on the rails.")],
    T("İğneler kart aralarında yukarıda olmalı.","Needles should clear the cards between rows."),
    ()=>group(box(9.8,0.36,0.5,bronze,-4,2.48),...slots.map(x=>group(cylinder(0.11,1.95,iron,x-4,1.84),cylinder(0.22,0.22,brass,x-4,2.925)))));
  add("cloth",T("Dimi dokuma","Twill sample"),T("Yeşil alanlarda çözgü üstte. Turuncu alanlarda atkı üstte.","Green shows warp on top. Orange shows weft on top."),
    0.09,warp,[0,4,0],1,["base"],
    [T("Sekizer yeşil ve turuncu şerit kes.","Cut eight green and eight orange strips."),T("Yeşilleri yan yana diz.","Place the green strips side by side."),T("Turuncu şeritleri kart sırasına göre geçir.","Interlace the orange strips following the cards.")],
    T("Çapraz çizgiler dört sırada bir tekrarlanır.","The diagonals repeat every four rows."),
    ()=>group(...slots.flatMap((z,i)=>slots.map((x,j)=>box(0.96,0.18,0.96,cards[i][j]?warp:weft,x+5,0.89,z)))));
  parts.at(-1).without = T("Deseni okumak için dokuma örneğini tak.","Refit the fabric to read the pattern.");
  function pose(n) {
    const i = Math.round(n);
    joints.reader.position.z = n-3.5;
    const drop = Math.max(0,1-10*Math.abs(n-i));
    cards[i].forEach((hole,j)=>{
      joints.reader.children[j+1].position.y = 0.55*(1-(hole?drop:0));
    });
  }
  return { title,parts,pose,outFirst:{cards:["reader"],track:["reader"]},
    note:T("Kart zinciri düz açıldı. Okuyucuyu sırayla kartlara götür. Sağda bitmiş örnek var. Kanca bağlantıları ve mekik hareketi hesapla temsil edilir.",
      "The chain is laid flat. Move the reader along the cards. The finished sample is on the right. Hooks and shuttle action are represented by the pattern calculation."),
    motions:[{name:T("Kartları oku","Read cards"),duration:14,apply(t){pose(7*(1-Math.cos(t*2*Math.PI))/2);} }] };
}
