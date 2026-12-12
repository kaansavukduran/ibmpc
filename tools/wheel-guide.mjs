// Run node tools/wheel-guide.mjs from the repository root after changing the wheel.
// The same bilingual SVG supplies the 1:1 page and the English cutting pattern.
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import { content } from "../src/museum/q/potters-wheel.js";

const {parts,workshop}=content("tr");
const browser=await chromium.launch();
try{
const page=await browser.newPage();
const header=(title,n)=>`<header>PC  &nbsp; Bilgisayar Müzesi &nbsp; / &nbsp; Çömlekçi çarkı <b>0${n} &nbsp; / &nbsp; 03</b></header><h1>${title}</h1>`;
const footer='<footer><a href="https://kaansavukduran.github.io/ibmpc/parca.html?d=potters-wheel&amp;montaj=1&amp;lang=tr">3B montajı aç ↗</a><b>~ MÖ 4500–3500 &nbsp; · &nbsp; Mekanik</b></footer>';
const step=n=>{
const {name,make:m}=parts[n];
return `<section><h2><span>${n+1}</span>${name}</h2>
<p><strong>${m.materials.join(" · ")}</strong></p>
<p>${m.source.where.join(", ")}. ${m.source.spec}</p>
<ol>${m.steps.map(s=>'<li>'+s+'</li>').join("")}</ol>
<aside>${m.check} ${m.remedy}</aside></section>`;};
await page.setContent(`<!DOCTYPE html><html lang="tr"><meta charset="utf-8"><title>Çömlekçi çarkı · 5 adımda masaüstü maketi</title>
<style>
@page{size:210mm 297mm;margin:0}
*{box-sizing:border-box}body{margin:0;color:#26231f;font:10.4pt/1.39 "DejaVu Sans",sans-serif;print-color-adjust:exact}
main{width:210mm;height:296.8mm;padding:13mm 16mm;position:relative;break-after:page}
main.template{padding:0;break-after:auto}
header,footer{color:#18646a;font-size:9pt;font-weight:bold;padding-bottom:3mm;border-bottom:0.35mm solid #18646a}
footer{position:absolute;left:16mm;right:16mm;bottom:11mm;border-bottom:0;border-top:.25mm solid #acb3ac;padding:3mm 0 0}
b{float:right}a{color:inherit}h1{font-size:21pt;margin:4mm 0 2mm;line-height:1.15}
h2{font-size:14pt;margin:4mm 0 2mm}
h2 span{display:inline-block;text-align:center;background:#18646a;color:white;border-radius:2mm;width:8mm;line-height:8mm;font-size:11pt;margin-right:3mm;vertical-align:middle}
section{border-top:0.25mm solid #cacaca;margin-top:3mm}
p{margin:1mm 0}ol{padding-left:6mm;margin:2mm 0}
li{margin:1mm 0}aside{background:#eaf3f1;padding:2.2mm 3mm;border-left:.7mm solid #18646a}
figure{display:flex;align-items:center;gap:6mm;margin:2mm 0}figure svg{width:94mm;flex-shrink:0}figcaption{font-size:9.5pt}
.template svg{display:block;width:210mm;height:297mm}
</style>
<main>${header("Tabanı ve volanı hazırla",1)}
<figure>${workshop.section}<figcaption><strong>Merkez kesiti · mm</strong>
<p>${workshop.intro}</p><p>Ölçüleri 3. sayfadaki kalıptan aktar. Kesitte dönme boşluğu büyütüldü.</p></figcaption></figure>
<p><strong>Araçlar</strong> &nbsp; Cetvel, kalem, gönye, pergel, delgeç, kesim altlığı ve maket bıçağı. ${parts[0].make.safety}</p>
${step(0)}${step(1)}${footer}</main>
<main>${header("Kovanı ve tablayı birleştir",2)}
${step(2)}${step(3)}${step(4)}<p><strong>${parts[4].make.safety}</strong></p>${footer}</main>
<main class="template">${readFileSync("public/potters-wheel.svg","utf8")}</main></html>`);
const fits=await page.evaluate(()=>[...document.querySelectorAll("footer")].every(el=>
  el.getBoundingClientRect().top>el.previousElementSibling.getBoundingClientRect().bottom));
if(!fits) throw Error("The instructions overlap the footer. Reflow before printing.");
await page.pdf({path:"public/comlekci-carki-montaj.pdf",printBackground:true,preferCSSPageSize:true});
}finally{ await browser.close(); }
