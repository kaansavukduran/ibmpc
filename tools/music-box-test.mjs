// Observe real Web Audio starts without substituting a fake oscillator or audio context.
import assert from "node:assert/strict";
import { chromium } from "playwright";

const base = process.env.BASE || "http://localhost:4173";
const browser = await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try {
  const page = await browser.newPage({viewport:{width:390,height:844},reducedMotion:"reduce"});
  const errors = [];
  page.on("pageerror",e=>errors.push(e.message));
  await page.addInitScript(()=>{
    window.played = [];
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function(...args) {
      start.apply(this,args);
      window.played.push(Math.round(this.frequency.value*100)/100);
    };
  });
  await page.goto(base+"/device.html?d=music-box&lang=en");
  await page.waitForFunction(()=>window.__dev);
  await page.click(".tools .more summary");
  await page.click("#btn-panel");
  assert.deepEqual(await page.evaluate(()=>window.played),[]);
  const expected = [261.63,329.63,293.66,440,null,392,329.63,261.63];
  for (let i=0;i<expected.length;i++) {
    await page.click('#devpanel button[data-n="1"]');
    assert.deepEqual(await page.evaluate(()=>window.played),expected.slice(0,i+1).filter(Boolean));
    if (i===4) await page.waitForFunction(()=>document.querySelector("#devpanel output").textContent.includes("5/8 · Rest"));
  }
  assert.deepEqual(errors,[]);
  console.log("Music box: 7 Web Audio starts, silent fifth beat, no autoplay or page errors");
} finally {
  await browser.close();
}
