// Run from the project root after node tools/patterns.mjs.
import {chromium} from "playwright";
import {readFileSync} from "node:fs";
const ids=["lever","wedge","bow-drill","potters-wheel","wheel","shaduf","pulley","windlass","first-gears","carry"];
const sheets=ids.map(id=>readFileSync("public/"+(id==="potters-wheel"?"":"patterns/")+id+".svg","utf8"));
const browser=await chromium.launch();
try {
 const page=await browser.newPage();
 await page.setContent(`<!doctype html><html lang="tr"><title>Bilgisayar Müzesi · A4 maket kalıpları</title>
 <style>@page{size:A4;margin:0}*{margin:0}svg{display:block;width:210mm;height:297mm;break-after:page}svg:last-child{break-after:auto}</style>
 <body>${sheets.join("")}</body></html>`);
 const overflow=await page.evaluate(()=>Array.from(document.querySelectorAll("svg text")).filter(t=>{
   const b=t.getBBox();
   return b.x+b.width>204 || b.y+b.height>292;
 }).map(t=>t.textContent));
 if(overflow.length)throw Error("Print margin: "+overflow.join(", "));
 await page.pdf({path:"public/ibmpc-kaliplar.pdf",preferCSSPageSize:true,printBackground:true});
} finally {await browser.close()}
