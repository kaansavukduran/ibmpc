// Exercise the catalogue with the actual device OS and joints. No WebGL
// screenshots needed here. The separate 5150 emulator has its own page.
import { build } from "esbuild";
import { chromium } from "playwright";
import { uses } from "../src/museum/live/uses.js";
import { DEVICES } from "../src/museum/catalog.js";
import assert from "node:assert/strict";

const bundle=await build({stdin:{resolveDir:process.cwd(),contents:`
  import { LOADERS } from "./src/museum/devices/index.js";
  import { applications } from "./src/museum/live/applications.js";
  import { electronics } from "./src/museum/live/electronics.js";
  import { liveBench } from "./src/museum/live/bench.js";
  import { Group } from "three";
  Object.assign(window,{LOADERS,applications,electronics,liveBench,Group});
`},define:{"import.meta.env.BASE_URL":'"/"'},loader:{".css":"empty"},bundle:true,write:false,format:"iife"});
const browser=await chromium.launch();
try{
  const p=await browser.newPage();
  await p.route("http://localhost/**",r=>r.fulfill({contentType:"text/html",body:'<html lang="tr"></html>'}));
  await p.goto("http://localhost/?lang=tr");
  await p.addScriptTag({content:bundle.outputFiles[0].text});
  const ids=process.argv.slice(2);
  let total=0;
  for(const meta of DEVICES){
    const {id}=meta;
    for(const en of [false,true]){
      const pair=uses(id,en);
      assert.equal(pair.length,2);
      assert.notEqual(pair[0].title,pair[1].title);
      for(const {title,body} of pair)assert.ok(title.length&&body.length>20,id);
    }
    if(id==="ibmpc"||ids.length&&!ids.includes(id))continue;
    const result=await p.evaluate(async meta=>{
      document.body.innerHTML='<div class="study"><div class="model-stage"><canvas id="scene"></canvas></div></div>';
      const {id}=meta;
      const guide=document.createElement("section");
      guide.innerHTML='<div class="g-head"><span class="g-title"></span></div>';
      document.querySelector(".study").append(guide);
      const applications=window.applications(id,false,meta.kind==="mekanik",guide);
      document.querySelector(".uses-open").click();
      if(!guide.inert||!document.querySelector(".uses-copy p").textContent)return "no example";
      const {default:dev}=await window.LOADERS[id]();
      const g=document.createElement("canvas").getContext("2d");
      const W=g.canvas.width=dev.screen?.w||2,H=g.canvas.height=dev.screen?.h||2;
      const P={},noop=()=>{};
      const ctx={g,W,H,get on(){return P.on;},store:{get:(k,d)=>d,set:noop},
        toast:noop,setStatus:noop,missing:()=>false,swap:k=>dev.swaps?.[k]?.[0]?.id,flag:noop,redraw:noop};
      const built=dev.mechanical||dev.signal?dev.build({scr:g.canvas,W,H}):null;
      const os=dev.createOS(ctx),scene=new window.Group();
      if(dev.mechanical){
        const bench=window.liveBench({applications,id,built,scene,canvas:document.querySelector("#scene"),os,P,
          en:false,setStatus:noop,missing:ctx.missing});
        const button=document.querySelector(".live-play");
        if(!button||button.textContent.includes("undefined"))return "missing action";
        button.click();
        for(let i=0;i<12;i++){
          bench.before(.1);built.tick?.(.1,performance.now(),P);bench.after(.1);
        }
        if(id==="pascaline")return os.state.turns>0;
        const drive=built.drive;
        if(!drive.current)return "drive idle";
        for(const era of [...document.querySelectorAll(".uses-head button")].slice(0,2)){
          era.click();
          const slider=document.querySelector("#uses input");
          slider.value=slider.max*.63;
          slider.dispatchEvent(new Event("input"));
          built.tick(0);bench.after(.01);
          if(Math.abs(drive.current-slider.max*.63)>1e-5)return "unlinked control";
          const drawing=document.querySelector("#uses canvas");
          const frame=drawing.toDataURL();
          drive.seek(os,0);built.tick(0);bench.after(.01);
          if(frame===drawing.toDataURL())return "static sketch";
        }
        for(const n of [0,drive.max/4,drive.max,drive.min]){
          drive.seek(os,n);built.tick(0);bench.after(.01);
          if(id==="orrery"&&Math.abs(built.parts.arm.children[0].rotation.y-os.state.earth)>1e-6)return "orbit mismatch";
          for(const tree of [built.root,scene]){
            tree.updateMatrixWorld(true);
            tree.traverse(m=>{if(!m.matrixWorld.elements.every(Number.isFinite))throw Error(id+" transform");});
          }
        }
        return true;
      }
      const free=window.electronics({meta,scene,os,P,dev,en:false,setSharp:noop,
        setPower(){P.on=P.booted=true;os.boot();}});
      let now=performance.now();
      performance.now=()=>now;
      document.querySelector(".practice-open").click();
      for(let i=0;i<200;i++){
        now+=100;free.frame(.1);os.frame?.(now,.1);
        // DOS boot messages and shell promises use the host event loop.
        if(os.phase==="text"&&!os.term)await new Promise(r=>setTimeout(r,125));
      }
      await new Promise(r=>setTimeout(r,20));
      const s=os.state;
      free.session.exit();
      if(dev.signal)return dev.signal.byte?s.position===2&&!!s.result:s.answer!=null;
      if(meta.kind==="konsol")return os.phase==="game";
      if(id==="altair")return s.examNext===1;
      if(id==="dynatac")return s.called==="5551234";
      if(s.printed)return s.printed.some(text=>text.trim()==="42");
      if(os.phase==="text"||s.opened?.includes("term"))return s.cmds.length>0;
      if(s.opened?.includes("paint")||s.opened?.includes("sketch"))return s.drew;
      if(s.opened?.includes("calc"))return s.calc==="56";
      return !!(s.shot||s.played===6||s.taskmgr||s.opened?.includes("ball")||s.opened?.includes("assistant"));
    },meta);
    assert.equal(result,true,id+" example");
    total++;
  }
  console.log(total,"device examples ran through their own controls");
}finally{await browser.close();}
