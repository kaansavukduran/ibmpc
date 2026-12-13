// Follow a real-world example from the museum search through touch control,
// a change of period and back to the same lesson. Requires a running build.
import { chromium } from "playwright";
import assert from "node:assert/strict";
const base=process.env.BASE||"http://localhost:4173";
const browser=await chromium.launch({args:["--enable-unsafe-swiftshader"]});
try{
  const p=await browser.newPage({viewport:{width:360,height:740},hasTouch:true,isMobile:true,reducedMotion:"reduce"});
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  await p.addInitScript(()=>sessionStorage.setItem("muze-dilnot","1"));
  await p.goto(base+"/index.html?lang=tr");
  await p.locator(".find-use").tap();
  const input=p.locator(".use-finder input");
  const hits=p.locator(".use-results a");
  await input.fill("vinc");
  assert.match(await hits.nth(0).getAttribute("href"),/d=pulley/);
  assert.match(await hits.nth(1).getAttribute("href"),/d=windlass/);
  await input.fill("zzzzzzzz"); // no match
  assert.equal(await hits.count(),0);
  await input.fill("DOLUM");
  await hits.first().tap();
  await p.waitForSelector(".uses-sketch input");
  await p.waitForFunction(()=>window.__dev?.built.drive.current===0);
  const state=()=>p.evaluate(()=>[window.__dev.prog.l,window.__dev.prog.s,window.__dev.camera.position.toArray()]);
  const before=await state();
  const strip=p.locator(".uses-sketch canvas");
  const clip=await strip.boundingBox();
  const cdp=await p.context().newCDPSession(p);
  for(const [type,f] of [["touchStart",.12],["touchMove",.71],["touchEnd",0]]){
    await cdp.send("Input.dispatchTouchEvent",{type,touchPoints:f?[{x:clip.x+clip.width*f,y:clip.y+clip.height/2}]:[]});
  }
  await p.waitForFunction(()=>window.__dev.built.drive.current>16);
  assert.equal(await p.locator(".uses-copy h2").textContent(),"Dolum makinesi");
  if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+"/ibmpc-4.64-dolum.png"});
  await p.locator(".uses-head button").first().tap();
  assert.equal(await p.locator(".uses-copy h2").textContent(),"Film projektörü");
  await p.locator(".uses-sketch input").focus();
  await p.keyboard.press("Home");
  await p.waitForFunction(()=>window.__dev.built.drive.current===0);
  await p.keyboard.press("ArrowRight");
  await p.waitForFunction(()=>window.__dev.built.drive.current===1);
  await p.keyboard.press("Escape");
  assert.deepEqual(await state(),before);
  assert.ok(await p.locator(".uses-open").isVisible());
  await p.locator(".uses-open").tap();
  await p.locator(".desk-tabs button:nth-child(2)").tap();
  await p.waitForSelector("#tour:not([hidden])");
  assert.ok(await p.locator("#uses").isHidden());
  await p.goto(base+"/ibm-pc.html?lang=en&ornek=eskiden");
  await p.waitForSelector("#uses:not([hidden])");
  assert.match(await p.locator(".uses-copy h2").textContent(),/DOS/);
  await p.locator(".uses-head button").nth(1).tap();
  assert.equal(await p.locator(".uses-copy h2").textContent(),"File manager");
  await p.goto(base+"/device.html?lang=tr&d=apple2&ornek=bugun");
  await p.locator(".try-example").tap();
  await p.waitForFunction(()=>window.__dev.os.state.printed.includes("42"));
  assert.ok(await p.locator("#uses").isHidden());
  assert.deepEqual(errors,[]);
  console.log("Chronological search, touch scrub, keyboard, return to parts, IBM and Apple II passed");
}finally{await browser.close();}
