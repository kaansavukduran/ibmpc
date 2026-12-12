import {chromium} from "playwright";
import assert from "node:assert/strict";
import {DEVICES} from "../src/museum/catalog.js";
const base=process.env.BASE||"http://localhost:4173";
const b=await chromium.launch();
try{
 for(const [width,height,lang] of [[320,568,"tr"],[320,568,"en"],[390,844,"tr"],[740,360,"tr"]]){
  const p=await b.newPage({viewport:{width,height},hasTouch:true,isMobile:true});
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  await p.goto(base+"/index.html?lang="+lang);
  const select=p.locator("#stop-picker");
  await select.waitFor();
  await p.evaluate(()=>document.fonts.ready);
  assert.deepEqual(await select.locator("option").evaluateAll(options=>options.map(o=>o.value)),DEVICES.map(d=>"st-"+d.id));
  const clipped=await p.evaluate(()=>{
    const picker=document.querySelector("#stop-picker"),bad=[];
    for(let i=0;i<picker.length;i++){
      picker.selectedIndex=i;
      picker.dispatchEvent(new Event("change"));
      const card=document.querySelector(".current-stop");
      if(card.scrollWidth>card.clientWidth+1 || card.scrollHeight>card.clientHeight+1 ||
         document.documentElement.scrollHeight>innerHeight+1 || innerWidth>screen.width)bad.push(card.id);
    }
    return bad;
  });
  assert.deepEqual(clipped,[]);
  await select.selectOption("st-potters-wheel");
  await p.locator(".stop-model").evaluate(image=>image.decode());
  await p.locator(".current-stop .m-info>summary").tap();
  const copy=p.locator(".info-copy");
  await copy.waitFor();
  const forward=p.locator(".info-tools .lesson-pages button:last-child");
  if(await forward.isVisible()){
    await forward.tap();
    assert.ok(await copy.evaluate(el=>el.scrollLeft>0));
  }
  await p.locator(".info-tools>button").tap();
  await copy.waitFor({state:"detached"});
  await p.reload();
  assert.equal(await select.inputValue(),"st-potters-wheel");
  await p.locator("#filter").selectOption("konsol");
  assert.equal(await select.locator("option").count(),DEVICES.filter(d=>d.kind==="konsol").length);
  assert.deepEqual(errors,[]);
  console.log(width,height,lang,"timeline, model, paging, filtering OK");
  await p.close();
 }
}finally{await b.close()}
