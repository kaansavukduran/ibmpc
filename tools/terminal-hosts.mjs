import { chromium } from "playwright";
import assert from "node:assert/strict";
const base=process.env.BASE||"http://localhost:4173";
const browser=await chromium.launch();
try{
 const p=await browser.newPage({viewport:{width:360,height:695},isMobile:true,hasTouch:true});
 const errors=[];
 p.on("pageerror",e=>errors.push(e.message));
 const shot=async id=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+"/"+id+".png"})};
 await p.goto(base+"/terminal.html?lang=tr");
 await p.locator(".ob-card").first().tap();
 await shot("setup");
 await p.locator(".ob-card").first().tap();
 await p.locator(".ob-nav .primary").tap();
 await shot("distro");
 await p.locator(".ob-nav .primary").tap();
 await shot("level");
 await p.locator(".ob-nav .primary").tap();
 await p.locator(".ob-nav .primary").tap();
 const host=p.locator("#tk-host"), profile=p.locator("#tk-profile");
 await host.waitFor();
 const profiles=()=>profile.locator("option").evaluateAll(els=>els.map(el=>el.value));
 const seen=new Set();
 for(const [key,track] of Object.entries({linux:"linux",macos:"macos",windows:"windows",arch:"arch",fedora:"fedora",freebsd:"freebsd",openbsd:"openbsd",alpine:"alpine"})){
   await host.selectOption(key);
   await p.waitForFunction(track=>window.__tk.track===track && !document.querySelector("#tk-host").disabled,track);
   const ids=await profiles();
   assert.ok(ids.length);
   for(const id of ids){assert.ok(!seen.has(id),id);seen.add(id);}
   if(["macos","windows","linux"].includes(key)){
     await shot(key);
     assert.equal(await p.locator(".tabs .tab").count(),key==="linux"?3:2);
   }
   if(key==="windows"){
     assert.deepEqual(ids.sort(),["wt","wt-winps","winps","wt-cmd","conhost","wt-wsl","mintty"].sort());
     for(const [id,shell] of [["wt-wsl","wsl"],["mintty","gitbash"],["wt-cmd","cmd"],["winps","windows"]]){
       await profile.selectOption(id);
       await p.waitForFunction(track=>window.__tk.track===track && !document.querySelector("#tk-host").disabled,shell);
       assert.equal(await host.inputValue(),"windows");
     }
     await p.reload();
     await profile.waitFor();
     assert.equal(await profile.inputValue(),"winps");
   }
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1 && document.body.scrollHeight<=innerHeight+1));
 }
 assert.deepEqual(errors,[]);
 console.log(seen.size,"profiles, 8 systems, saved Windows and shell changes OK");
}finally{await browser.close()}
