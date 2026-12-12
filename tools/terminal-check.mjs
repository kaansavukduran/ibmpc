// Test in a fresh profile, with a legacy lesson and a neighbouring cache.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import axe from "axe-core";
const base=(process.env.BASE||"http://localhost:4173").replace(/\/$/,"");
const browser=await chromium.launch({args:["--enable-unsafe-swiftshader"]});
try{
  for(const [lang,theme,width] of [["tr","light",360],["en","dark",390],["tr","dark",430],["en","light",1280]]){
    const ctx=await browser.newContext({viewport:{width,height:844}});
    const page=await ctx.newPage(),errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    await page.goto(base+"/tk-favicon.svg");
    await page.evaluate(async theme=>{
      await caches.open("other-app");
      localStorage.setItem("muze-tema",theme);
      localStorage.setItem("terminal-kadikoy.v1",JSON.stringify({lang:"tr",os:"linux",level:0,user:"student",profile:"gnome",mode:"sandbox",done:{"linux:m1.l2":true},current:{},review:{}}));
    },theme);
    await page.addInitScript(()=>navigator.serviceWorker?.addEventListener("message",e=>{
      if(e.data.type==="terminal-ready")window.readyForOffline=true;
    }));
    page.on("requestfailed",r=>console.error(r.url(),r.failure()?.errorText));
    await page.goto(base+"/terminal.html?lesson=linux:m1.l1&lang="+lang);
    await page.waitForFunction(()=>window.__tk?.runner?.lesson.id==="m1.l1");
    assert.ok(await page.evaluate(()=>window.__tk.runner.lesson.steps.every(s=>s.kind!=="quiz")));
    const info=await page.evaluate(async()=>{
      const reg=await navigator.serviceWorker.ready;
      return {lang:document.documentElement.lang,progress:JSON.parse(localStorage.getItem("muze-ilerleme")).done.terminal,
        scope:reg.scope,caches:await caches.keys(),width:document.documentElement.scrollWidth};
    });
    assert.equal(info.lang,lang);
    assert.ok(info.progress["linux:m1.l2"]);
    assert.ok(info.caches.includes("other-app"));
    assert.equal(info.scope,base+"/terminal.html");
    assert.ok(info.width<=width+1,JSON.stringify(info));
    await page.addScriptTag({content:axe.source});
    const violations=await page.evaluate(async()=>(await axe.run(document)).violations
      .filter(v=>["serious","critical"].includes(v.impact)).map(v=>[v.id,v.nodes.map(n=>n.target[0]).slice(0,6)]));
    assert.deepEqual(violations,[]);
    if(width===1280){
      await page.locator(".tabs .tab").nth(2).click();
      await page.locator(".lab-empty button").click();
      await page.waitForFunction(()=>["ready","error"].includes(window.__tk.labState.s),null,{timeout:120000});
      const lab=await page.evaluate(()=>window.__tk.labState);
      assert.equal(lab.s,"ready",JSON.stringify(lab));
      console.log("v86 Linux booted");
    }
    if(width===390){
      await page.waitForFunction(()=>window.readyForOffline);
      await ctx.setOffline(true);
      await page.reload();
      await page.waitForFunction(()=>window.__tk?.runner?.lesson.id==="m1.l1");
      await ctx.setOffline(false);
      console.log("Offline terminal lesson loaded");
    }
    await page.locator('.app-nav a[href="./index.html"]').click();
    await page.waitForURL(base+"/index.html");
    assert.equal(await page.evaluate(()=>!!navigator.serviceWorker.controller),false);
    assert.deepEqual(errors,[]);
    console.log(lang,theme,width,"progress, layout, axe and scope passed");
    await ctx.close();
  }
}catch(error){
  if(process.env.GITHUB_ACTIONS){
    const reason=String(error.stack||error).split("\n").slice(0,8).join(" ").replaceAll("%","%25");
    console.error("::error title=Terminal::"+reason);
  }
  throw error;
}finally{await browser.close()}
