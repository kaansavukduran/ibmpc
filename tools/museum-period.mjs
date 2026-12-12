// Exercise the timeline through the same public UI as a visitor.
import {chromium} from "playwright";
import {build} from "esbuild";
import assert from "node:assert/strict";
const {outputFiles}=await build({entryPoints:["src/apps/pctopla/src/eras/builds.ts"],bundle:true,write:false,format:"esm"});
const {profiles}=await import("data:text/javascript;base64,"+Buffer.from(outputFiles[0].contents).toString("base64"));
const base=process.env.BASE||"http://localhost:4173";
const browser=await chromium.launch({args:["--enable-unsafe-swiftshader"]});
try{
  for(const [lang,width] of [["tr",390],["en",1280]]){
    const page=await browser.newPage({viewport:{width,height:852}});
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    for(const era of new Set(profiles.map(p=>p.era))){
      const host=page.locator("#era-"+era+" .era-bench");
      await page.goto(base+"/pc-topla.html?view=eras&era="+era+"&lang="+lang);
      if(era==="2006"){
        await host.locator('[data-filter="year"]').selectOption("2006");
        await host.locator('[data-filter="role"]').selectOption("office");
        assert.equal(await host.locator("[data-profile]").count(),1);
        assert.equal(await host.locator("[data-profile]").getAttribute("data-profile"),"windsor");
        await host.locator('[data-filter="year"]').selectOption("");
        await host.locator('[data-filter="role"]').selectOption("");
      }
      for(const p of profiles.filter(x=>x.era===era)){
        console.log(lang, p.id);
        await host.locator('[data-profile="'+p.id+'"]').click();
        for(const s of p.stations){
          const press=v=>host.getByRole("button",{name:v,exact:true}).click();
          await press(s.other);
          assert.equal(await host.getByRole("alert").innerText(),s.hint[lang]);
          await press(s.fit);
        }
        assert.match(await host.locator("pre").innerText(),/POST OK/);
        await host.locator("[data-fault]").click();
        assert.equal(await host.locator("pre").count(),0);
        await host.getByRole("button",{name:p.stations.find(s=>s.id==="ram").fit,exact:true}).click();
        assert.match(await host.locator("pre").innerText(),/POST OK/);
        assert.ok(await host.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
        await host.locator("[data-remove]").click();
        assert.equal(await host.locator("pre").count(),0);
      }
      await page.reload();
      assert.equal(await host.locator("ol li").count(),profiles.find(x=>x.era===era).stations.length-1);
    }
    await page.goto(base+"/pc-topla.html?view=explore&part=board-old&lang="+lang);
    await page.locator('.explore a[href*="pc-board-old"]').click();
    await page.waitForFunction(()=>window.__exploded);
    await page.locator("#q-back").click();
    await page.locator('.explore [data-x="part:board-old"].on').waitFor();
    assert.deepEqual(errors,[]);
    console.log(lang,width,profiles.length,"builds, faults, repairs, removal, resume and board round trip passed");
    await page.close();
  }
}finally{await browser.close();}
