// Keyboard camera and PNG regression. Needs a production preview on BASE.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const browser=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const base=process.env.BASE || "http://localhost:4173";
try {
  for (const [id,lang,width] of [["lever","tr",390],["apple2","en",1200]]) {
    const page=await browser.newPage({viewport:{width,height:844},reducedMotion:"reduce"});
    page.setDefaultTimeout(60000);
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    await page.goto(base+"/device.html?d="+id+"&lang="+lang);
    await page.waitForFunction(()=>window.__dev?.camera);
    await page.evaluate(()=>{ window.__dev.setCase(true); });
    await page.waitForFunction(()=>window.__dev.P.lidP===1);
    const open=async()=>{ if (!await page.locator(".tools details.more").evaluate(el=>el.open)) await page.click(".tools details.more summary"); };
    const png=async()=>{
      await open();
      const [file]=await Promise.all([page.waitForEvent("download"),page.click("#btn-png")]);
      assert.equal(file.suggestedFilename(),id+".png");
      const data=await readFile(await file.path());
      assert.equal(data.subarray(0,8).toString("hex"),"89504e470d0a1a0a");
      assert.ok(data.readUInt32BE(16)>0 && data.readUInt32BE(20)>0);
      return data;
    };
    const before=await png();
    const angle=()=>page.evaluate(()=>window.__dev.controls.getAzimuthalAngle());
    const a=await angle();
    await open();
    await page.click("#btn-orbit");
    assert.ok(await page.evaluate(()=>document.activeElement.id==="scene"));
    await page.keyboard.press("ArrowLeft");
    await page.waitForFunction(start=>Math.abs(window.__dev.controls.getAzimuthalAngle()-start)>0.1,a);
    const b=await angle();
    await page.keyboard.press("Escape");
    assert.equal(await page.getAttribute("#btn-orbit","aria-pressed"),"false");
    await page.keyboard.press("ArrowRight");
    // OrbitControls converts between spherical and Cartesian coordinates on
    // each frame. Round-off must not count as an extra 10 degree key step.
    assert.ok(Math.abs(await angle()-b)<1e-9,"ArrowRight moved the camera after Escape");
    assert.ok(!before.equals(await png()),"Camera change must change the PNG");
    assert.deepEqual(errors,[]);
    await page.close();
    console.log(id,lang,width,"camera, escape, reduced motion and PNG passed");
  }
} catch (error) {
  if (process.env.GITHUB_ACTIONS) {
    const reason=String(error.stack||error).split("\n").slice(0,8).join(" ").replaceAll("%","%25");
    console.error("::error title=Camera::"+reason);
  }
  throw error;
} finally { await browser.close(); }
