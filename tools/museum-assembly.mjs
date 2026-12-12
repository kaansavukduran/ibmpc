// Exercise the public navigation and the real fitting gesture on a phone.
import { chromium } from "playwright";
import assert from "node:assert/strict";
const base=process.env.BASE||"http://localhost:4173";
const browser=await chromium.launch({args:["--enable-unsafe-swiftshader"]});
try {
  for (const [width,height,lang] of [[390,844,"tr"],[320,660,"en"]]) {
    const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,locale:lang,
      reducedMotion: lang==="en"?"reduce":"no-preference"});
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    await page.addInitScript(()=>sessionStorage.setItem("muze-dilnot","1"));
    const shot=async name=>{ if(process.env.SHOTS) await page.screenshot({path:process.env.SHOTS+"/"+width+"-"+name+".png"}); };
    const checkWidth=async()=>assert.ok(await page.evaluate(()=>innerWidth===screen.width && document.documentElement.scrollWidth<=innerWidth+1 &&
      document.documentElement.scrollHeight<=innerHeight+1 && ![...document.querySelectorAll("#lesson,#learn,#main,.bench-tabs,#tabs,#topics,#extras,.turn")].some(el=>el.scrollWidth>el.clientWidth+1 || el.scrollHeight>el.clientHeight+1)));
    const next=page.locator("#forward");
    await page.goto(base+"/device.html?d=potters-wheel&lang="+lang);
    await page.waitForSelector(".desk-tabs a");
    await checkWidth();
    await shot("lesson");
    await page.locator(".desk-tabs a").tap();
    await page.waitForSelector("#choosePart");
    assert.equal(new URL(page.url()).searchParams.get("montaj"),"1");
    assert.equal(await page.locator("#tabBuild").getAttribute("aria-selected"),"true");
    assert.equal(await page.locator("#tabBuild").textContent(),lang==="tr"?"Montaj":"Assembly");
    const file=await page.locator("#extras a").getAttribute("href");
    const template=await page.request.get(new URL(file,page.url()).href);
    assert.equal(template.status(),200);
    assert.ok(template.headers()["content-type"].includes(lang==="tr"?"application/pdf":"image/svg+xml"));
    for (const [i,id] of ["base","rim","shaft","plate","clay"].entries()) {
      await page.waitForFunction(id=>{
        const {S,P,ORDER}=window.__exploded;
        return S.sel===id && [...P.values()].filter(p=>p.obj.visible).length===ORDER.indexOf(id)+1;
      },id);
      await checkWidth();
      assert.ok(await page.locator("#leaf p").count()>=2);
      assert.equal(await page.locator("#extras a").count(),1);
      if (!i) {
        await shot("start");
        await page.locator("#topics button").nth(1).tap();
        await shot("instructions");
        await page.evaluate(()=>window.scrollTo(0,0));
        await page.locator("#tabBom").tap();
        assert.equal(await page.locator("#choosePart option[data-supply=true]").count(),5);
        assert.ok(await page.locator("#leaf").innerText());
        await page.locator("#tabBuild").tap();
        await page.locator("#selfBuild").tap();
        await page.waitForFunction(()=>document.querySelector("#manualFit input").value==="0");
        await page.locator("#fitPart").tap();
        await page.waitForFunction(()=>document.querySelector("#manualFit input").value==="100");
        await page.locator("#selfBuild").tap();
      }
      if (id==="shaft") {
        assert.equal(new URL(page.url()).searchParams.get("part"),"shaft");
        await page.reload();
        await page.waitForSelector("#choosePart");
        assert.equal(await page.evaluate(()=>window.__exploded.S.sel),id);
        await page.locator("#sectionToggle").tap();
        assert.ok(await page.locator("#sectionView svg").isVisible());
        await shot("section");
        await page.locator("#sectionToggle").tap();
        await page.locator("#fitPart").tap();
        await page.waitForFunction(()=>window.__exploded.P.get("shaft").obj.position.y>4);
        await shot("sleeve");
        await page.locator("#fitPart").tap();
        await page.waitForFunction(()=>window.__exploded.P.get("shaft").obj.position.y===0);
        await page.locator("#tabPart").tap();
        await page.locator("#solo").tap();
        await page.waitForFunction(()=>[...window.__exploded.P.values()].filter(p=>p.obj.visible).length===1);
        assert.equal(await page.locator("#choosePart").inputValue(),id);
        await page.locator("#assembleSelected").tap();
        assert.equal(await page.evaluate(()=>window.__exploded.S.sel),id);
      }
      for(let count=0;count<30 && await page.locator("#choosePart").inputValue()===id;count++) await next.tap();
      assert.notEqual(await page.locator("#choosePart").inputValue(),id);
    }
    assert.equal(await page.evaluate(()=>window.__exploded.S.step),null);
    assert.equal(new URL(page.url()).searchParams.get("montaj"),"all");
    if (lang==="tr") {
      await page.locator("#playModel").tap();
      await page.waitForFunction(()=>window.__exploded.S.playing && window.__exploded.S.mt>0);
      await shot("finish");
    }
    await page.locator("#rebuild").tap();
    assert.equal(await page.evaluate(()=>window.__exploded.S.step),0);
    await page.goto(base+"/parca.html?d=ibmpc&montaj=1&part=cpu&lang="+lang);
    await page.waitForSelector("#choosePart");
    assert.match(await page.locator("#leaf").innerText(),/8088 DIP-40/);
    await checkWidth();
    await page.locator("#sectionToggle").tap();
    assert.match(await page.locator("#sectionView").textContent(),/FDC/);
    await page.locator("#sectionToggle").tap();
    await page.goto(base+"/parca.html?d=rpi4&montaj=1&part=ram&lang="+lang);
    await page.waitForSelector("#choosePart");
    assert.equal(await page.locator("#leaf p:first-child").textContent(),lang==="tr"?"Kartla gelir":"On board");
    assert.equal(await page.evaluate(()=>window.__exploded.ORDER.at(-1)),"supply");
    await page.locator("#choosePart").selectOption("supply");
    assert.match(await page.locator("#leaf").innerText(),/3 A/);
    await checkWidth();
    await shot("pi");
    await page.locator("#tabBom").tap();
    assert.equal(await page.locator("#choosePart option[value=supply]").getAttribute("data-supply"),"true");
    assert.equal(await page.locator("#choosePart option[value=ram]").getAttribute("data-supply"),"false");
    await page.goto(base+"/parca.html?d=iphone18&montaj=all&lang="+lang);
    await page.locator("#choosePart").selectOption({index:1});
    assert.ok(await page.locator("#leaf").textContent());
    await checkWidth();
    await page.locator("#tabBom").tap();
    assert.equal(await page.locator("#choosePart option[data-supply=true]").count(),0);
    assert.doesNotMatch(await page.locator("#leaf").textContent(),/Hazır al|Alırken|Buy|buying|piyasa/);
    await page.goto(base+"/parca.html?d=kim1&montaj=all&lang="+lang);
    const lesson=page.locator('#useDevice[href*="kim1"]');
    await lesson.waitFor();
    await lesson.tap();
    await page.waitForURL(/device.html.*kim1/);
    assert.deepEqual(errors,[]);
    console.log(width,lang,"potters-wheel + ibmpc + rpi4 + iphone18 + kim1 OK");
    await page.close();
  }
  // Follow the same part across the desktop and compact layouts. A replay
  // only moves the joint. Neither pausing nor resuming may reframe the model.
  const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:"no-preference"});
  await page.goto(base+"/parca.html?d=potters-wheel&montaj=1&part=rim&lang=tr");
  await page.waitForFunction(()=>document.querySelector("#manualFit input")?.value==="100" && window.__exploded?.S.sel==="rim");
  const camera=()=>page.evaluate(()=>window.__exploded.camera.position.toArray());
  const start=await camera();
  await page.locator("#topics button").nth(1).click();
  await page.waitForFunction(()=>+document.querySelector("#manualFit input").value<65);
  await page.click("#replayFit");
  const position=()=>page.evaluate(()=>window.__exploded.P.get("rim").obj.position.toArray());
  const paused=await position();
  assert.equal(await page.textContent("#replayFit"),"Devam et");
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  assert.deepEqual(await position(),paused);
  await page.click("#replayFit");
  await page.waitForFunction(()=>document.querySelector("#replayFit").textContent==="Takılışı izle");
  assert.notDeepEqual(await position(),paused);
  assert.deepEqual(await camera(),start);
  await page.click("#preview");
  await page.waitForFunction(()=>window.__exploded.S.isolate&&[...window.__exploded.P.values()].filter(p=>p.obj.visible).length===1);
  assert.equal(await page.inputValue("#choosePart"),"rim");
  await page.click("#assembleSelected");
  for(const [width,height] of [[1366,768],[1024,600],[740,360],[320,568]]){
    await page.setViewportSize({width,height});
    await page.waitForFunction(()=>document.querySelector("#leaf").clientHeight>=40);
    const clipped=await page.evaluate(()=>[...document.querySelectorAll(
      "html, body, #learn, #lesson, #main, .bench-tabs, #tabs, #tabs button, #topics, #extras, .turn, #fitDock"
    )].filter(el=>el.scrollHeight>el.clientHeight+1||el.scrollWidth>el.clientWidth+1||el.getBoundingClientRect().bottom>innerHeight+1).map(el=>el.id||el.className||el.tagName));
    assert.deepEqual(clipped,[],width+" × "+height);
    assert.equal(await page.inputValue("#choosePart"),"rim");
  }
  await page.click("#tabBom");
  await page.click("#fullList");
  assert.match(await page.textContent("#leaf"),/Volan/);
  await page.close();
  console.log("Replay, isolation, full list and four viewport sizes OK");
} finally { await browser.close(); }
