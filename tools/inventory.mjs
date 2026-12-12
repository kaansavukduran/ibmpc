// Run the same lazy model factories as the parts bench. Keep the publication
// register reproducible without storing geometry, browser state or screenshots.
import { build } from "esbuild";
import { chromium } from "playwright";
import { readFile,writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { DEVICES,deviceUrl } from "../src/museum/catalog.js";
import { Q_LOADERS } from "../src/museum/q/index.js";
import { service } from "../src/museum/service.js";
import { queued } from "../src/museum/catalog-queue.js";
const bundle=await build({stdin:{resolveDir:process.cwd(),contents:`
  import {contentCheck} from "./tools/q-rules.mjs";
  import {Q_LOADERS} from "./src/museum/q/index.js";
  import {lessonTopics} from "./src/museum/q/assembly.js";
  window.inventory=async id=>{
    const model=await Q_LOADERS[id]();
    return ["tr","en"].map(lang=>{
      const c=model.content(lang);
      if(!c.workshop?.intro || !c.workshop?.finish)throw Error([id,lang,"missing workshop"].join(" "));
      const P=new Map(c.parts.map(def=>[def.id,{def}]));
      const ORDER=[...P.keys()];
      const electronic=c.parts.every(p=>p.make.mode==="buy");
      const T=(tr,en)=>lang==="en"?en:tr;
      for(const p of c.parts){
        const m=p.make;
        for(const tab of ["card","bom","build"]){
          const topics=lessonTopics({part:p,P,ORDER,workshop:c.workshop,tab,T,electronic,note:c.note});
          if(!topics.some(t=>t.lines.length) || topics.some(t=>t.lines.some(line=>typeof line!=="string")))
            throw Error([id,lang,p.id,tab,"invalid lesson text"].join(" "));
          if(tab==="build" && topics.some(t=>!t.lines.length))
            throw Error([id,lang,p.id,"missing assembly step"].join(" "));
        }
        if(!m?.check || !m.remedy)throw Error([id,lang,p.id,"missing observation or remedy"].join(" "));
        if(m.inspect && (!m.label || m.source?.search?.length))throw Error([id,lang,p.id,"invalid inspection part"].join(" "));
      }
      const {errors}=contentCheck(c.parts);
      if(errors.length)throw Error([id,lang,...errors].join(" "));
      return c.parts.map(p=>p.id);
    });
  };
`},platform:"browser",format:"iife",bundle:true,write:false,logLevel:"error",
  loader:{".css":"empty",".woff2":"empty",".wasm":"empty"}});
const browser=await chromium.launch();
const records=new Map();
try{
  const page=await browser.newPage();
  await page.route("http://localhost/**",r=>r.fulfill({contentType:"text/html",body:'<html lang="tr"></html>'}));
  await page.goto("http://localhost/?lang=tr");
  await page.addScriptTag({content:bundle.outputFiles[0].text});
  for(const id of Object.keys(Q_LOADERS)){
    const [tr,en]=await page.evaluate(id=>window.inventory(id),id);
    assert.ok(tr.length>0,id);
    assert.equal(tr.length,new Set(tr).size,id);
    assert.deepEqual(tr,en,id);
    records.set(id,tr);
  }
}finally{await browser.close()}
const esc=s=>String(s).replaceAll("|","&#124;");
const site="https://kaansavukduran.github.io/ibmpc/";
const link=(id,parts)=>`[${parts.length}](${site}parca.html?d=${id}) · `+parts.map(p=>"`"+p+"`").join(", ");
const total=[...records.values()].reduce((n,p)=>n+p.length,0);
const lines=[
  "# Müze ve parça sicili", "",
  `${DEVICES.length} cihaz, ${records.size} parça sayfası, ${total} parça kaydı. Sayı her modelde ayrı hesaplanır. Aynı parça başka cihazda tekrar sayılabilir.`,
  "",
  "Cihaz adı çalışan sayfaya, sayı parça görünümüne gider. Kimlikler Türkçe ve İngilizce içerikten üretilir. Tarih sütununda gösterim aralığı varsa sıralama yılı yerine o aralık yazılır.",
  "",
  "Kaynaklar katalogdaki başvuru bağlantılarıdır. Bekleyen kayıtlar ayrıca işaretlidir. Bir bağlantının bulunması veya 3B denetimin geçmesi, ölçülerin ve tarihlerin birincil kaynakla doğrulandığı anlamına gelmez. Kesitlerde lehimli parçalar da eğitim için ayrılır. Kütleler ve boyutlar yaklaşık değerlerdir. [Lisanslar](LISANSLAR.md) · [Sürüm ölçütleri](SURUM-ZINCIRI.md)",
  "",
  "| Tarih | Cihaz ve erişim | Çalışma biçimi | Kaynak | Parçalar |","|---|---|---|---|---|"
];
for(const d of DEVICES){
  const parts=records.get(d.id);
  assert.ok(parts,d.id);
  const mode=d.level==="mech"?"Mekanizma":d.level==="emu"?"Emülasyon":d.level==="cpu"?"İşlemci emülasyonu":d.rom?"Simülasyon ve ROM":d.mon?"Simülasyon ve CPU kodu":"Simülasyon";
  const access=service(d.id,false);
  const refs=(d.sources||[]).map(([,u],i)=>`[${i+1}](<${u}>)`).join(" ")||"Yok";
  const year=d.period?.[0]??(d.year<0?"MÖ "+-d.year:d.year);
  lines.push(`| ${year} | [${esc(d.name)}](${site}${deviceUrl(d)}) · \`${d.id}\`${access?"<br>"+access:""} | ${mode} | ${refs}${d.verified===false?" · Bekliyor":""} | ${link(d.id,parts)} |`);
  records.delete(d.id);
}
lines.push("","## PC Topla keşif parçaları","");
for(const [id,parts] of records){
  assert.ok(id.startsWith("pc-"),id);
  lines.push("- "+id+" · "+link(id,parts));
}
if(queued.length)lines.push("","## Araştırma sırası","","Bu kartlar çalışan cihaz ve parça toplamına girmez.","");
for(const item of queued)lines.push(`- ${item.year} · [${esc(item.name)}](<${item.url}>) · ${item.hardware}`);
const content=lines.join("\n")+"\n";
const path="docs/ENVANTER.md";
if(process.argv.includes("--check")){
  if(await readFile(path,"utf8")!==content)throw Error("Rebuild docs/ENVANTER.md with node tools/inventory.mjs");
}else await writeFile(path,content);
console.log(lines[2]);
