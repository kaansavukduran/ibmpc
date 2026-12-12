// The simulated microSD is both the boot medium and the virtual home folder.
import assert from "node:assert/strict";
import { chromium } from "playwright";
const base=process.env.BASE||"http://localhost:4173";
const browser=await chromium.launch({args:["--enable-unsafe-swiftshader"]});
try{
  for(const lang of ["tr","en"]){
    const p=await browser.newPage({viewport:{width:390,height:844}});
    const faults=[];
    p.on("pageerror",e=>faults.push(e.message));
    await p.goto(base+"/device.html?d=rpi4&lang="+lang);
    const boot=async()=>{
      await p.waitForFunction(()=>window.__dev?.os);
      await p.evaluate(()=>window.__dev.setPower(true));
      await p.waitForFunction(()=>window.__dev.os.term);
    };
    await boot();
    await p.evaluate(()=>window.__dev.os.typeLine("echo pi4 > model.txt"));
    await p.waitForFunction(()=>window.__dev.os.state.cmds.includes("echo pi4 > model.txt"));
    await p.reload();
    await boot();
    const restored=await p.evaluate(()=>window.__dev.os.term.fs.readFile("/home/dunya/model.txt"));
    assert.equal(restored.trim(),"pi4");
    for(const part of ["sd","supply","ram"]){
      const results=await p.evaluate(key=>{
        const d=window.__dev;
        const cycle=out=>{d.setPower(false);d.setPartOut(key,out);d.setPower(true);return d.P.booted};
        return [cycle(true),cycle(false)];
      },part);
      assert.deepEqual(results,[false,true],part);
    }
    assert.deepEqual(faults,[]);
    await p.close();
    console.log(lang,"microSD restore and three boot faults passed");
  }
}finally{await browser.close()}
