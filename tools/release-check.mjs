// Production-subfolder and migration checks. The full WebGL suites exercise
// device internals. Here verify routes, card destinations and persisted work.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { DEVICES,deviceUrl } from "../src/museum/catalog.js";
import { LOADERS } from "../src/museum/devices/index.js";
import { Q_LOADERS } from "../src/museum/q/index.js";
import { PATHS } from "../src/museum/paths.js";
import { gzipSync } from "node:zlib";

const base=new URL((process.env.BASE||"http://127.0.0.1:4491/ibmpc").replace(/\/?$/,"/"));
const home=new URL("index.html",base);
const url=s=>new URL(s,base).href;
const routes=new Set();
for(const d of DEVICES){
  assert.ok(d.page||Object.hasOwn(LOADERS,d.id),d.id);
  assert.ok(Object.hasOwn(Q_LOADERS,d.id),d.id);
  routes.add(url(deviceUrl(d)));
}
for(const id of Object.keys(Q_LOADERS))routes.add(url("parca.html?d="+id));
for(const path of PATHS)for(const [id,index] of path.stops)routes.add(url("device.html?d="+id+"&ders="+index));
const legacy={
  "muze-rozet":{dos:"2025-01-02"},
  "gearsgears.done":["pascaline","jacquard","difference-engine"],
  "muze-altair-ilerleme":{done:[2]},
  "ibmpc-kurs-v2":{done:["boot"]},
  "atolye-built":{"1993":true},
  "terminal-kadikoy.v1":{lang:"tr",os:"linux",user:"student",done:{"linux:m1.l1":true}},
  "muze-ilerleme":{badges:{},done:{pctopla:{"reference-compact":"2025-03-04"}}}
};
const browser=await chromium.launch();
try{
  for(const [lang,theme,width] of [["tr","dark",360],["en","light",390],["tr","light",430],["en","dark",1280]]){
    const p=await browser.newPage({viewport:{width,height:844}});
    const errors=[],loaded=new Set();
    p.on("pageerror",e=>errors.push(e.message));
    p.on("response",r=>{
      if(r.status()>=400)errors.push(r.status()+" "+r.url());
      if(r.request().resourceType()==="script")loaded.add(r.url());
    });
    await p.addInitScript(({legacy,theme})=>{
      if(sessionStorage.getItem("seeded"))return;
      sessionStorage.setItem("seeded","1");
      for(const [k,v] of Object.entries(legacy))localStorage.setItem(k,JSON.stringify(v));
      localStorage.setItem("muze-tema",theme);
    },{legacy,theme});
    await p.goto(home.href+"?lang="+lang);
    await p.waitForSelector("#st-pascaline",{state:"attached"});
    assert.equal(await p.locator(".m-card").count(),DEVICES.length);
    assert.equal(await p.locator(".p-st").count(),39);
    assert.equal(await p.locator(".m-practice").count(),9);
    assert.equal(await p.locator(".app-nav a").count(),5);
    const links=await p.locator("a[href]").evaluateAll(nodes=>nodes.map(a=>a.href));
    for(const s of links){
      const u=new URL(s);
      if(u.origin!==base.origin)continue;
      assert.ok(u.pathname.startsWith(base.pathname),s);
      if(u.pathname===home.pathname&&u.hash){
        assert.ok(await p.evaluate(hash=>!!document.getElementById(hash.slice(1)),u.hash),s);
      }
      u.searchParams.delete("lang");
      routes.add(u.href);
    }
    for(const d of DEVICES)assert.ok(links.includes(url(deviceUrl(d))),d.id);
    if(width<760)await p.locator("#stop-picker").selectOption("st-altair");
    await p.locator("#st-altair .m-practice summary").focus();
    await p.keyboard.press("Enter");
    assert.ok(await p.locator("#st-altair .m-practice[open]").count());
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),lang+" "+width);
    const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem("muze-ilerleme")));
    assert.equal(saved.badges.dos,legacy["muze-rozet"].dos);
    assert.equal(saved.done.pctopla["reference-compact"],"2025-03-04");
    await p.reload();
    await p.waitForSelector("#st-pascaline",{state:"attached"});
    assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem("muze-ilerleme"))),saved);
    if(process.env.PREVIOUS && width===390){
      const prior=new URL(process.env.PREVIOUS,base);
      assert.equal(prior.origin,base.origin);
      await p.goto(prior.href);
      await p.waitForSelector("#st-pascaline",{state:"attached"});
      assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem("muze-ilerleme"))),saved);
      await p.goto(home.href);
      await p.waitForSelector("#st-pascaline",{state:"attached"});
      assert.equal(await p.locator(".m-practice").count(),9);
      assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem("muze-ilerleme"))),saved);
      console.log("Simulated same-origin rollback and upgrade preserved progress");
    }
    assert.deepEqual(errors,[]);
    if(width===1280){
      const scripts=[...loaded].map(s=>new URL(s).pathname);
      assert.ok(!scripts.some(s=>/\/(three\.core|addon-fit|pctopla-|ibmpc-|app-)/.test(s)),scripts.join(", "));
      const sizes=await Promise.all([...loaded].map(async s=>gzipSync(await (await p.request.get(s)).body()).length));
      const size=sizes.reduce((a,b)=>a+b,0);
      console.log("Home scripts incl. station and source data",size,"bytes gzip");
      assert.ok(size<110*1024,"initial scripts exceeded the 110 KiB regression threshold");
    }
    await p.close();
    console.log(lang,theme,width,"legacy saves, keyboard and links passed");
  }
  const context=await browser.newContext();
  const pending=[...routes];
  await Promise.all(Array.from({length:6},async()=>{
    while(pending.length){
      const s=pending.pop();
      const r=await context.request.get(s);
      assert.equal(r.status(),200,s);
      const html=await r.text();
      const entry=html.match(/<script[^>]*type="module"[^>]* src="([^"]+)"/)?.[1];
      assert.ok(entry,s);
      assert.ok(new URL(entry,s).pathname.startsWith(base.pathname),s);
    }
  }));
  console.log(routes.size,"route responses passed under",base.pathname);
  await context.close();
}finally{await browser.close()}
