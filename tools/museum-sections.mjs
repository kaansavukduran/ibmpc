import assert from "node:assert/strict";
import { chromium } from "playwright";
const base=process.env.BASE||"http://localhost:4173";
const browser=await chromium.launch({args:["--enable-unsafe-swiftshader"]});
try {
  for(const lang of ["tr","en"]){
    const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:lang==="tr"?360:320,height:700},reducedMotion:"reduce"});
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    await page.addInitScript(()=>sessionStorage.setItem("muze-dilnot","1"));
    for(const [id,result] of Object.entries({wedge:"1 cm",lever:"5 mm",shaduf:"5 mm",wheel:"1 mm",windlass:"62.8 mm","bow-drill":"31.4 mm",pulley:"2 cm",pascaline:"= 10",curta:"= 10",ibmpc:"B:",rpi4:"USB-C"})){
      await page.goto(base+"/parca.html?d="+id+"&montaj=1&lang="+lang+(id==="wedge"?"&kesit=1":""));
      const toggle=page.locator("#sectionToggle"), slider=page.locator("#sectionRange");
      if(id!=="wedge")await toggle.tap();
      await slider.waitFor();
      assert.equal(new URL(page.url()).searchParams.get("kesit"),"1");
      if(id==="wedge"){
        const box=await slider.boundingBox();
        await page.touchscreen.tap(box.x+box.width*.4,box.y+box.height/2);
        assert.equal(await slider.inputValue(),"4");
      }else await slider.press("End");
      const value=await page.locator("#sectionView output").textContent();
      assert.ok(value.endsWith(result),value);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+"/"+lang+"-"+id+".png"});
      await toggle.tap();
      assert.ok(await slider.isHidden());
      assert.ok(!new URL(page.url()).searchParams.has("kesit"));
      assert.deepEqual(errors,[]);
      console.log(lang,id,value);
    }
    await page.close();
  }
} finally { await browser.close(); }
