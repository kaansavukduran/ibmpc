import { it, expect } from "vitest";
import { restoreBench, solveBench, validTeeth, DEFAULT_TRAIN, SIZES } from "../../src/museum/pre/engine/bench.ts";
import { content } from "../../src/museum/q/first-gears.js";

it("accepts only supported trains from links and saved progress",()=>{
  for(const input of [[],[24],[12,"20"],[12,-4],[13,24],[12,12,12,12,12,12],null]){
    expect(validTeeth(input)).toBe(false);
    expect(restoreBench({teeth:input,eighths:Infinity,offset:8})).toEqual({teeth:DEFAULT_TRAIN,eighths:0,offset:0});
  }
});

it("keeps the same five gears, directions and angles on restore and in 3D",()=>{
  const s=restoreBench({eighths:5});
  expect(restoreBench(JSON.parse(JSON.stringify(s)))).toEqual(s);
  const {ratio,wheels}=solveBench(s);
  expect(ratio).toBeCloseTo(3);
  const model=content("en",false,s.teeth);
  const gears=model.parts.slice(1,-1);
  expect(gears.length).toBe(5);
  const objects=model.parts.map(p=>p.build());
  model.pose(s.eighths/8);
  wheels.forEach((w,i)=>{
    const obj=objects[i+1]!.children[0]!;
    expect(obj.rotation.y).toBeCloseTo(-w.angle);
    if(i)expect(obj.position.x-objects[i]!.children[0]!.position.x).toBeCloseTo((w.x-wheels[i-1]!.x)/10);
  });
});

it("reverses on each mesh and distinguishes interference from an open output",()=>{
  for(const a of SIZES)for(const b of SIZES){
    const s=restoreBench({teeth:[a,b],eighths:1});
    expect(solveBench(s).ratio).toBeCloseTo(-a/b);
    expect(solveBench({...s,teeth:[a,12,b]}).ratio).toBeCloseTo(a/b);
    const jam=solveBench({...s,offset:-9}),gap=solveBench({...s,offset:9});
    expect(jam.jammed).toBe(true);
    expect(jam.wheels.every(w=>w.angle===0)).toBe(true);
    expect(gap.jammed).toBe(false);
    expect(gap.ratio).toBeNull();
    expect(gap.wheels[0]!.angle).toBeCloseTo(Math.PI/4);
    expect(gap.wheels[1]!.angle).toBe(0);
  }
});
