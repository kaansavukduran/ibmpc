// Real touch events on the projected 3D objects. Do not drive the simulation
// through the lesson's helper buttons or internal state.
import {chromium} from "playwright";
import assert from "node:assert/strict";

const base=process.env.BASE||"http://localhost:4173";
const browser=await chromium.launch({args:["--enable-unsafe-swiftshader"]});
try {
  const page=await browser.newPage({viewport:{width:390,height:810},isMobile:true,hasTouch:true,reducedMotion:"reduce"});
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  const cdp=await page.context().newCDPSession(page);
  const touch=(type,x,y)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:type==="touchEnd"?[]:[{x,y}]});
  const point=coords=>page.evaluate(coords=>{
    const {built,camera}=window.__dev;
    const v=built.root.position.clone().fromArray(coords).project(camera);
    const r=document.querySelector("#scene").getBoundingClientRect();
    return [r.x+r.width*(1+v.x)/2,r.y+r.height*(1-v.y)/2];
  },coords);
  const move=async(a,b)=>{
    await touch("touchStart",...a);
    await touch("touchMove",...b);
    await touch("touchEnd");
  };
  const open=async id=>{
    await page.goto(base+"/device.html?lang=tr&d="+id);
    await page.waitForSelector(".live-play");
    await page.locator("#guide [data-ack]").tap();
    await page.waitForFunction(()=>window.__dev.prog.s===1);
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))));
  };
  const play=page.locator(".live-play");
  const status=page.locator("#status");
  await open("shaduf");
  const camera=()=>page.evaluate(()=>window.__dev.camera.position.toArray());
  const initial=await camera();
  for(let i=1;i<=2;i++){
    const [x,y]=await point(i===1?[5,3.2,1.48]:[3.24,7.45,1.48]);
    await move([x,y],[x,y+160]);
    await page.waitForFunction(()=>document.querySelector("#status").textContent.includes("doldu"));
    const [u,v]=await point([4.87,1.91,1.48]);
    await move([u,v],[u,v-160]);
    await page.waitForFunction(n=>document.querySelector("#status").textContent.includes(n+",0 kova"),i);
    assert.equal(await page.evaluate(()=>window.__dev.prog.s),1);
    assert.deepEqual(await camera(),initial);
    console.log("Bucket",i,await status.innerText());
    await page.waitForTimeout(900);
  }
  await open("ctesibius");
  const rate=page.locator(".live-controls button:last-child");
  assert.equal(await rate.getAttribute("aria-label"),"Akış hızı 1×");
  await play.tap();
  await page.waitForFunction(()=>window.__dev.built.drive.current>.6);
  await rate.tap();
  assert.equal(await rate.getAttribute("aria-label"),"Akış hızı 2×");
  await play.tap();
  const paused=await status.innerText();
  await page.waitForTimeout(450);
  assert.equal(await status.innerText(),paused);
  await page.locator(".live-controls button:first-child").tap();
  await page.waitForFunction(()=>window.__dev.built.drive.current===0);
  await move(await point([2,14.52,.76]),await point([4.52,12,.76]));
  await page.waitForFunction(()=>window.__dev.built.drive.current>2);
  const [n,angle,rise,step]=await page.evaluate(()=>{
    const {built,prog}=window.__dev;
    return [built.drive.current,built.parts.hand.children[0].rotation.z,built.parts.float.children[0].position.y,prog.s];
  });
  assert.ok(Math.abs(n-3)<.25 && Math.abs(angle+n*Math.PI/6)<1e-6 && Math.abs(rise+1.5*angle)<1e-6);
  assert.equal(step,1);
  console.log("Turned hand",await status.innerText());
  await open("wedge");
  await move(await point([-4,2.7,0]),await point([4,4.7,0]));
  await page.waitForFunction(()=>window.__dev.os.state.position===4);
  assert.equal(await page.evaluate(()=>window.__dev.prog.s),1);
  await open("geneva");
  const baseCam=await camera();
  const [gx,gy]=await point([-5.12,1.4,0]);
  await touch("touchStart",gx,gy);
  await page.waitForFunction(()=>window.__dev.built.drive.current>1);
  await touch("touchEnd");
  const held=await page.evaluate(()=>window.__dev.built.drive.current);
  await page.waitForTimeout(350);
  assert.equal(await page.evaluate(()=>window.__dev.built.drive.current),held);
  assert.equal(await page.evaluate(()=>window.__dev.prog.s),1);
  assert.deepEqual(await camera(),baseCam);
  await page.locator(".live-controls button:first-child").tap();
  await page.waitForFunction(()=>window.__dev.built.drive.current===0);
  await move([gx,gy],[gx+115,gy]);
  await page.waitForFunction(()=>window.__dev.built.drive.current>8);
  assert.equal(await page.evaluate(()=>window.__dev.prog.s),1);
  console.log("Film drive, hold, reset and repeat OK");
  await page.goto(base+"/device.html?lang=tr&d=apple2");
  await page.locator(".practice-open").tap();
  await page.waitForFunction(()=>window.__dev.os.buf?.length>0);
  await page.locator("#screen2d canvas").tap();
  await page.waitForTimeout(1200);
  assert.equal(await page.evaluate(()=>window.__dev.os.buf),"");
  assert.equal(await page.evaluate(()=>window.__dev.os.state.printed.length),0);
  await page.locator(".practice-panel button:first-child").tap();
  await page.waitForFunction(()=>window.__dev.os.state.printed.includes("42"));
  await page.locator(".practice-panel .primary-next").tap();
  await page.waitForSelector("#guide");
  console.log("BASIC takeover and replay OK");
  assert.deepEqual(errors,[]);
  console.log("Sled drag, stable camera, manual lesson advance OK");
} finally {await browser.close();}
