// Three decimal columns for x². The right-hand column stays constant.
// Each turn adds the *previous* values in parallel, using the pre-museum engine.
import * as THREE from "three";
import { diffColumns, diffStep, POLYS } from "../pre/engine/masterpieces.ts";
import { TAU, group, box, cylinder, gear, wood, iron, bronze, brass, workbench } from "./mechanics.js";

export const rows = [diffColumns(POLYS.square.f,2)];
while(rows.length<=21) rows.push(diffStep(rows.at(-1)));

const textures=new Map();
export function digits(reverse=false) {
  if (textures.has(reverse) || typeof document==="undefined") return textures.get(reverse);
  const canvas=document.createElement("canvas");
  canvas.width=1280; canvas.height=128;
  const g=canvas.getContext("2d");
  g.fillStyle="#f7ebc7"; g.fillRect(0,0,1280,128);
  g.font="bold 88px serif"; g.textAlign="center"; g.textBaseline="middle";
  g.fillStyle="#171916";
  for(let i=0;i<10;i++) g.fillText(String(reverse?9-i:i),128*i+64,64);
  const texture=new THREE.CanvasTexture(canvas);
  textures.set(reverse,texture);
  texture.colorSpace=THREE.SRGBColorSpace;
  return texture;
}
export function column(x,color) {
  const g=group(cylinder(0.38,5.35,iron,0,3.575),gear(20,0.17,1.05,0,color),cylinder(0.72,0.32,color,0,6.25));
  for(let i=0;i<3;i++) {
    const wheel = cylinder(1.62,1.36,0xffffff,0,2.15+1.52*i);
    wheel.material.map=digits() ?? null;
    wheel.material.metalness=0;
    g.add(wheel);
  }
  g.position.x=x;
  return g;
}
export function content(lang) {
  const T=(tr,en)=>lang==="en"?en:tr;
  const title=T("Babbage Fark Makinesi","Babbage’s Difference Engine");
  const {parts,joints,add} = workbench(lang,title,T("Karton, kâğıt tüp, tutkal, çubuk","Card, paper tubes, glue and dowels"));
  const ids = ["value","first","second"];
  add("base",T("Sütun tablası","Column bed"),T("Sayı millerini soldan sağa sonuç ve farklar olarak sıralar.","Holds the result and differences in order from left to right."),
    0.8,wood,[0,0,0],3,[...ids,"crank"],
    [T("18 × 7 cm tabla kes.","Cut an 18 × 7 cm bed."),T("Aralarında 4,2 cm olan üç mil yeri çiz.","Mark three shafts 4.2 cm apart."),T("Sağ kenara kol yatağı ekle.","Add a crank bearing at the right.")],
    T("Miller birbirine paralel olmalı.","Check that the shafts run parallel."),
    ()=>group(box(18,0.7,7,wood,0,0.35),...[-5.6,-1.4,2.8,7].map(x=>cylinder(0.84,0.2,bronze,x,0.8))));
  const names=[T("Sonuç","Result"),T("Birinci fark","First difference"),T("İkinci fark","Second difference")];
  const descriptions=[
    T("Bir turda sağ komşusunun eski değerini ekler. Alttan yukarı birler, onlar ve yüzler okunur.","Adds the previous value of its right neighbour. Read units, tens and hundreds from bottom to top."),
    T("Ardışık kareler arasındaki fark tek sayılarla büyür.","Differences between successive squares follow the odd numbers."),
    T("İkinci fark her turda 2 kalır.","The second difference stays at 2 on every turn."),
  ];
  ids.forEach((id,i)=>{
    const color=[0x458076,bronze,brass][i];
    add(id,names[i],descriptions[i],0.31,color,[0,5+i,0],1,["base","crank"],
      [T("Üç kısa kâğıt tüp sar.","Roll three short paper tubes."),T("Her tüpün çevresine 0–9 yaz.","Write 0–9 around each tube."),
        T("Alttan birlerle başlayarak mile geçir. Başlangıç ","Stack on the shaft with units at the bottom. Initial value ")+String(rows[0][i]).padStart(3,"0")+"."],
      T("10 elde bir üst basamak ilerler.","Ten units advance the next place by one."),
      ()=>column(-5.6+4.2*i,color));
  });
  add("crank",T("Tablo kolu","Tabulation crank"),T("Bir tur, tablonun bir sonraki satırını hesaplar.","One turn computes the next row of the table."),
    0.16,iron,[3,4,0],0,["base",...ids],
    [T("3 cm uzunluğunda bir kol kes.","Cut a 3 cm crank arm."),T("Uca bir tutamak bağla.","Fix a handle to the end."),T("Sağdaki mile sabitle.","Mount on the rightmost shaft.")],
    T("Her turda satır numarası bir artar.","Each turn increases the row number by one."),
    ()=>{ const g=group(cylinder(0.37,4,iron,0,2.9),box(2,0.34,0.5,brass,0.75,5.07),cylinder(0.29,1.1,wood,1.5,5.79)); g.position.x=7; return g; });
  parts.at(-1).without=T("Yeni satırı hesaplamak için kolu tak.","Refit the crank to compute the next row.");
  function pose(n) {
    const a = Math.floor(n), t=n-a;
    joints.crank.rotation.y=-n*TAU;
    ids.forEach((id,i)=>{
      const old=rows[a][i], next=rows[a+1][i], g=joints[id];
      g.children[1].rotation.y=-(old+(next-old)*t)*TAU/20;
      for(let p=0;p<3;p++){
        const from=Math.floor(old/10**p), to=Math.floor(next/10**p);
        g.children[p+3].rotation.y=-(from+(to-from)*t+0.5)*TAU/10;
      }
    });
  }
  return { title,parts,pose,
    note:T("x² için üç sütunlu, üç basamaklı deney. Önden oku. Aktarım ve elde sayısal olarak modellenir. Özgün baskı ve taşıma mekanizması gösterilmez.",
      "Three columns of three digits for x². Read from the front. Transfer and carry are calculated. The original printing and carry mechanisms are omitted."),
    motions:[{name:T("Satır üret","Tabulate"),duration:12,apply(t){pose(10*t);} }] };
}
