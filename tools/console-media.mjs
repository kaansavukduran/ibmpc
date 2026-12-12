// Real canvas and device OS without a WebGL scene. Drive the public input
// and lesson APIs, reboot and remove the appropriate physical medium.
import { chromium } from "playwright";
import { build } from "esbuild";
import assert from "node:assert/strict";

const bundle=await build({
  stdin:{contents:`
    import {LOADERS} from "./src/museum/devices/index.js";
    import {DEVICES} from "./src/museum/catalog.js";
    window.consoles=DEVICES.filter(d=>d.kind==="konsol"||["steamdeck","deckoled"].includes(d.id)).map(d=>d.id);
    window.getDevice=async id=>(await LOADERS[id]()).default;
  `, resolveDir:process.cwd()},
  platform:"browser",bundle:true,write:false,format:"iife",
  loader:{".css":"empty",".woff2":"empty",".wasm":"empty"},logLevel:"error"
});
const browser=await chromium.launch();
try{
  for(const lang of ["tr","en"]){
    const page=await browser.newPage();
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    await page.route("http://localhost/**",r=>r.fulfill({contentType:"text/html",body:'<html lang="'+lang+'"></html>'}));
    await page.goto("http://localhost/?lang="+lang);
    await page.addScriptTag({content:bundle.outputFiles[0].text});
    const ids=await page.evaluate(()=>window.consoles);
    for(const id of ids){
      await page.evaluate(async id=>{
        const dev=await window.getDevice(id);
        const profile=dev.consoleProfile;
        const check=(ok,msg)=>{if(!ok)throw Error(id+" "+msg)};
        const data=new Map(),removed=new Set();
        const canvas=document.createElement("canvas");
        const ctx={g:canvas.getContext("2d"),W:canvas.width=dev.screen.w,H:canvas.height=dev.screen.h,
          missing:k=>removed.has(k),toast:()=>{},store:{
            get:(k,fallback)=>structuredClone(data.get(k)??fallback),
            set:(k,v)=>data.set(k,structuredClone(v))
          }};
        const os=dev.createOS(ctx);
        const boot=()=>{os.off();os.boot();os.frame(performance.now()+10000)};
        const play=()=>{
          if(os.phase!=="game")os.key({key:"Enter"});
          os.frame(performance.now()+20000);
          os.key({key:"ArrowUp"});
          os.frame(performance.now()+20040);
        };
        boot();play();
        if(id==="switch"||id==="switch2"){
          os.action("dock");check(os.state.docked&&os.state.inGame,"dock interrupted game");
          os.action("dock");check(!os.state.docked&&os.state.inGame,"undock interrupted game");
        }
        const gid=profile.games[0];
        check(os.state.inGame && os.state.played.includes(gid),"controller launch");
        os.cheat(7);os.end();
        const saved=profile.save!=="volatile";
        check(os.state.saved===saved,"record write");
        boot();
        check((os.state.best[gid]||0)===(saved?7:0),"record after restart");
        if(profile.media!=="digital"){
          removed.add(profile.media);boot();play();
          os.play(gid);os.action("reset");
          check(!os.state.inGame,"missing media");
          removed.clear();boot();
        }
        if(saved){
          const part={cartridge:"cart",memcard:"memcard",internal:"storage"}[profile.save];
          removed.add(part);boot();
          check(!os.state.best[gid],"missing save medium still readable");
          if(profile.media==="digital"||profile.install){
            play();os.play(gid);os.finishDemo(gid,10);
            check(!os.state.inGame&&!os.state.saved,"launch without installation");
          }else if(part!==profile.media){
            os.finishDemo(gid,10);
            check(os.state.saveFailed && !os.state.saved,"write to missing medium");
          }
          removed.clear();boot();
          check(os.state.best[gid]===7,"saved score was lost");
          os.finishDemo(gid);
          check(os.state.saved && os.state.best[gid]===8,"repeated lesson");
        }else check(!data.has("rekor"),"persistent score on volatile hardware");
        os.off();
      },id);
    }
    assert.deepEqual(errors,[]);
    console.log(lang,ids.length,"controllers, media removal, saves and power cycles passed");
    await page.close();
  }
}finally{await browser.close()}
