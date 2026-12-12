import assert from "node:assert/strict";
import { chromium } from "playwright";
const base=process.env.BASE||"http://localhost:4173";
const browser=await chromium.launch({args:["--enable-unsafe-swiftshader"]});
try {
  const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:360,height:780},reducedMotion:"reduce"});
  await p.addInitScript(()=>sessionStorage.setItem("muze-dilnot","1"));
  await p.goto(base+"/parca.html?d=wedge&montaj=1&part=load&lang=tr");
  const range=p.locator("#manualFit input");
  await range.waitFor();
  await p.waitForFunction(()=>window.__exploded.P.get("load").fade>.98);
  await range.press("Home");
  await p.waitForFunction(()=>window.__exploded.P.get("load").obj.position.y>0);
  if(process.env.SHOTS) await p.screenshot({path:process.env.SHOTS+"/fit.png"});
  const {x,y,cam}=await p.evaluate(()=>{
    const {P,camera,THREE}=window.__exploded;
    const v=new THREE.Box3().setFromObject(P.get("load").obj).getCenter(new THREE.Vector3()).project(camera);
    const r=document.querySelector("#c").getBoundingClientRect();
    return {x:r.left+(v.x+1)*r.width/2,y:r.top+(1-v.y)*r.height/2,cam:camera.position.toArray()};
  });
  const session=await p.context().newCDPSession(p);
  const touch=(type,dy)=>session.send("Input.dispatchTouchEvent",{type,touchPoints:type==="touchEnd"?[]:[{x,y:y+dy}]});
  await touch("touchStart",0);
  await touch("touchMove",26);
  await p.waitForFunction(()=>{const n=+document.querySelector("#manualFit input").value;return n>5&&n<95;});
  await touch("touchMove",88);
  await touch("touchEnd",88);
  await p.waitForFunction(()=>window.__exploded.P.get("load").obj.position.y===0);
  assert.deepEqual(await p.evaluate(()=>window.__exploded.camera.position.toArray()),cam);
  assert.ok(await p.evaluate(()=>window.__exploded.controls.enabled));
  await p.goto(base+"/parca.html?d=potters-wheel&montaj=1&lang=tr");
  await p.locator("#tryModel").tap();
  await p.locator("dialog .gauge input[name=bore]").fill("3,7");
  assert.match(await p.locator("dialog .gauge output").innerText(),/sıkışır/);
  console.log("Manual touch fit, stable camera and measured clearance OK");
} finally {await browser.close();}
