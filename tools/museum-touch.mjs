// Real pointer events, not the lesson's "do it for me" shortcut.
import { chromium } from "playwright";
import assert from "node:assert/strict";
const base=process.env.BASE||"http://localhost:4173";
const browser=await chromium.launch({args:["--enable-unsafe-swiftshader"]});
try {
  for (const [width,height,lang] of [[390,786,"tr"],[360,740,"tr"],[430,860,"en"]]) {
    const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,locale:lang});
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    await page.addInitScript(()=>sessionStorage.setItem("muze-dilnot","1"));
    const shot=async name=>{
      assert.ok(await page.evaluate(()=>innerWidth===screen.width && document.documentElement.scrollHeight<=innerHeight+1 &&
        ![...document.querySelectorAll(".study,#guide,#tour,.one-stop .current-stop")].some(el=>el.clientHeight && el.scrollHeight>el.clientHeight+1)),name);
      if(process.env.SHOTS) await page.screenshot({path:process.env.SHOTS+"/"+width+"-"+name+".png"}); };
    await page.goto(base+"/index.html?lang="+lang);
    await page.waitForSelector("#stop-picker");
    await page.locator(".stop-nav button:last-child").tap();
    await page.waitForSelector("#st-wedge");
    assert.equal(await page.locator("#stop-picker").inputValue(),"st-wedge");
    await page.locator(".stop-nav button:first-child").tap();
    await shot("home");
    await page.locator("#st-lever .m-go").tap();
    await page.waitForFunction(()=>window.__dev?.os);
    await page.locator(".desk-steps a:last-child").tap();
    await page.waitForFunction(()=>window.__dev?.os);
    assert.equal(new URL(page.url()).searchParams.get("d"),"wedge");
    if(width===390){
      await page.locator(".desk-tabs #btn-panel").tap();
      await page.waitForSelector("#devpanel:not([hidden])");
      await page.locator(".desk-tabs button:first-child").tap();
      assert.ok(await page.locator("#devpanel").isHidden());
      await page.locator(".expand-model").tap();
      const stage=await page.locator("#scene").boundingBox();
      assert.equal(stage.height,height);
      await page.locator(".expand-model").tap();
      await page.locator("#btn-lessons").tap();
      await page.waitForSelector("#lessons:not([hidden])");
      await page.locator("#lessons-close").tap();
    }
    await page.locator("#guide [data-ack]").tap();
    const set = async n => {
      const button=page.getByRole("button",{name:n+" cm",exact:true});
      const rect=await button.boundingBox();
      assert.ok(rect && rect.height>=43 && rect.y>=0 && rect.y+rect.height<=height,JSON.stringify(rect));
      await button.tap();
      await page.waitForFunction(n=>window.__dev.S().rise===n/4,n);
    };
    await set(2);
    await page.locator("#guide [data-next]").tap();
    await shot("manual");
    await set(4);
    await page.waitForFunction(()=>window.__dev.prog.s===1);
    await shot("four");
    assert.equal(await page.locator(".measurements b").last().textContent(),"1 cm");
    assert.equal(await page.locator("#guide .g-choices button[aria-pressed=true]").innerText(),"4 cm");
    if(width===390){
      await page.locator("#guide .g-nav .link").tap();
      await page.waitForSelector(".choice-note:not([hidden]) [data-do]");
      await page.locator("#guide .g-nav .link").tap();
    }
    await set(8);
    await page.locator("#guide [data-next]").tap();
    if(width===390) {
      await page.waitForSelector('#guide [data-tool="inside"]');
      await page.locator(".desk-tabs button:nth-child(2)").tap();
    } else await page.locator('#guide [data-tool="inside"]').tap();
    await page.waitForSelector("#tour:not([hidden])");
    for(let i=0; i<4 && !await page.locator("#tour [data-out]").count(); i++) await page.locator('#tour [data-go="1"]').tap();
    const inFrame = async out => {
      await page.waitForFunction(out=>{
        const {built,camera}=window.__dev;
        const obj=built.parts.load.children[0];
        const v=obj.getWorldPosition(obj.position.clone()).project(camera);
        const rect=document.querySelector("#scene").getBoundingClientRect();
        const y=rect.top+(1-v.y)*rect.height/2;
        return Math.abs(v.x)<0.95 && Math.abs(v.y)<0.95 && y>document.querySelector(".bar").getBoundingClientRect().bottom &&
          y<document.querySelector("#tour").getBoundingClientRect().top && (built.parts.load.position.x>5)===out;
      },out,{timeout:25000});
    };
    await page.locator("#tour [data-out]").tap();
    await page.waitForSelector("#tour [data-in]");
    assert.deepEqual(errors,[]);
    await inFrame(true);
    await page.waitForTimeout(1300);
    await inFrame(true);
    await shot("out");
    await page.locator("#tour [data-in]").tap();
    await inFrame(false);
    await page.waitForTimeout(1600);
    await inFrame(false);
    await shot("in");
    await page.locator("#tour-end").tap();
    await page.waitForFunction(()=>!window.__dev.P.tourOn && !window.__dev.P.caseOpen);
    await page.locator("#guide [data-next]").tap();
    assert.equal(await page.locator("#guide a.primary-next").getAttribute("href"),
      new URL("device.html?d=bow-drill",page.url()).href);
    await page.locator(".brand .home").tap();
    await page.waitForSelector("#stop-picker");
    assert.equal(await page.locator(".m-start a").first().getAttribute("href"),"device.html?d=wedge");
    await page.goto(base+"/device.html?d=win3&sinav=bios");
    await page.waitForFunction(()=>window.__dev?.prog.l===1);
    assert.equal(new URL(page.url()).searchParams.has("sinav"),false);
    assert.ok(await page.locator("#guide .g-steps").count());
    assert.deepEqual(errors,[]);
    console.log(width,lang,"timeline, manual incline, removal, refit and guided BIOS passed");
    await page.close();
  }
} catch(error) {
  if(process.env.GITHUB_ACTIONS) console.error("::error title=Touch::"+String(error.stack).split("\n").slice(0,6).join(" ").replaceAll("%","%25"));
  throw error;
} finally {await browser.close();}
