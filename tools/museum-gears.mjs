// Exercise the complete workshop → parts → workshop path on the built site.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createRequire } from "node:module";

const base=process.env.BASE || "http://localhost:4173";
const browser=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try {
  for(const [lang,theme,width] of [["tr","dark",390],["en","light",1200]]){
    const page=await browser.newPage({viewport:{width,height:800}});
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    await page.addInitScript(([l,t])=>{
      localStorage.setItem("muze-dil",l);
      localStorage.setItem("muze-tema",t);
      sessionStorage.setItem("muze-dilnot","1");
    },[lang,theme]);
    await page.goto(base+"/lab.html#gears");
    const byId=id=>page.locator("#gear-"+id);
    const read=()=>byId("report").textContent();
    assert.match(await read(),/3\.000/);
    await byId("count").selectOption("4");
    assert.match(await read(),/ters yön|opposite direction/);
    await byId("count").selectOption("5");
    await page.locator("[data-index='0']").selectOption("48");
    await byId("turn").click();
    const report=await read();
    assert.match(report,/4\.000.*45° → 180°/);
    await page.reload();
    assert.equal(await read(),report);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await page.addScriptTag({path:createRequire(import.meta.url).resolve("axe-core/axe.min.js")});
    const problems=await page.evaluate(async()=>(await window.axe.run("#gears")).violations
      .filter(v=>["serious","critical"].includes(v.impact)).map(v=>v.id));
    assert.deepEqual(problems,[]);
    await byId("parts").click();
    await page.waitForFunction(()=>window.__exploded?.P?.size===7);
    assert.deepEqual(await page.evaluate(()=>window.__exploded.PARTS.slice(1,-1).map(p=>Number(p.name.split(" · ").at(-1)))),[48,20,24,20,12]);
    await page.locator("#q-back").click();
    assert.equal(await read(),report);
    await byId("gap").selectOption("-9");
    assert.ok(await byId("turn").isDisabled());
    assert.ok(await byId("parts").isHidden());
    await byId("gap").selectOption("9");
    await byId("turn").click();
    assert.match(await read(),/45° → 0°/);
    await byId("align").click();
    assert.ok(await byId("parts").isVisible());
    await byId("reset").click();
    assert.match(await read(),/3\.000/);
    assert.deepEqual(errors,[]);
    await page.close();
    console.log(lang,width,"gear train, storage, 3D, jam, gap and repair passed");
  }
}finally{await browser.close();}
