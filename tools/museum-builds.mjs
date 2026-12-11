// Upgrade, break and recover a saved build. No clean profile is required.
import assert from "node:assert/strict";
import { chromium } from "playwright";

const base = process.env.BASE || "http://localhost:4173";
const browser = await chromium.launch({ args:["--enable-unsafe-swiftshader"] });
try {
  for (const [lang,theme,width] of [["tr","dark",390],["en","light",1200]]) {
    const page = await browser.newPage({viewport:{width,height:840}});
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    await page.addInitScript(([l,t])=>{
      localStorage.setItem("muze-dil",l);
      localStorage.setItem("muze-tema",t);
      const legacy = {cpu:0,ram:0,gpu:0,disk:0,psu:0};
      for(const year of [1981,1993,2006,2026]){
        const key="atolye-pick-"+year;
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(legacy));
      }
    },[lang,theme]);
    const output=page.locator("#builder .l-post");
    const pick=async (part,index)=>{
      const selector=`#builder input[name="${part}"][value="${index}"]`;
      await page.locator(selector).check();
      assert.equal(await page.locator(selector).evaluate(el=>document.activeElement===el),true);
    };
    for(const [year,initial,upgrade,kb] of [[1981,64,1,256],[1993,8192,3,16384]]){
      await page.goto(base+"/lab.html?era="+year+"#builder");
      assert.match(await output.innerText(),new RegExp(initial+" KB OK"));
      await pick("ram",upgrade);
      assert.ok((await output.innerText()).includes(kb+" KB OK"));
      for(const [k,i,pattern] of [["gpu",2,year===1981?/ISA16/:/AGP/],["rom",1,/ROM/],["disk",year===1981?1:2,/MFM|SATA/],...(year===1993?[["psu",1,/ATX/]]:[])]){
        await pick(k,i);
        assert.equal(await output.count(),0);
        assert.match(await page.locator("#builder .bad").innerText(),pattern);
        await pick(k,0);
        assert.ok((await output.innerText()).includes(kb+" KB OK"));
      }
      await page.reload();
      assert.ok((await output.innerText()).includes(kb+" KB OK"));
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    }
    for(const year of [2006,2026]){
      await page.locator(`[data-era="${year}"]`).click();
      assert.ok((await output.innerText()).includes(lang==="en"?"Memory":"Bellek"));
    }
    assert.deepEqual(errors,[]);
    console.log(lang,width,"saved builds, upgrades, failed POST and recovery passed");
    await page.close();
  }
} finally { await browser.close(); }
