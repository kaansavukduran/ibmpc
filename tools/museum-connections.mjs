// Check each signal path against live meshes and the bilingual hardware tour.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { connections } from "../src/museum/connections.js";

const base=process.env.BASE || "http://localhost:4173";
const browser=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const ids=process.argv.slice(2);
try {
  for(const id of ids.length?ids:Object.keys(connections)){
    for(const lang of ["tr","en"]){
      const page=await browser.newPage({viewport:{width:lang==="tr"?1200:390,height:800}});
      const errors=[];
      page.on("pageerror",e=>errors.push(e.message));
      await page.goto(base+"/device.html?d="+id+"&lang="+lang);
      await page.waitForFunction(()=>window.__dev?.tourStops);
      await page.evaluate(()=>window.__dev.startTour());
      for(const [from,to,tr,en] of connections[id]){
        const target=await page.evaluate(([from,to])=>{
          const {built,tourStops,tourGo}=window.__dev;
          const index=key=>tourStops.findIndex(st=>st.part===key);
          if(!built.parts[from]||!built.parts[to]||index(from)<0||index(to)<0)return null;
          tourGo(index(from));return index(to);
        },[from,to]);
        assert.notEqual(target,null,id+" "+from+" → "+to);
        const button=page.locator('#tour [data-route="'+target+'"]');
        assert.equal(await button.textContent(),lang==="en"?en:tr);
        await button.click();
        assert.ok(await page.evaluate(to=>window.__dev.P.seen.has(to)&&document.activeElement?.matches("#tour .t-name"),to));
        assert.ok(await page.evaluate(()=>document.querySelector("#tour").scrollWidth<=document.querySelector("#tour").clientWidth+1));
      }
      assert.deepEqual(errors,[]);
      console.log(id,lang,connections[id].length,"paths ok");
      await page.close();
    }
  }
}finally{await browser.close();}
