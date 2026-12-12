import { describe,it,expect } from "vitest";
import { post,profiles } from "../src/eras/builds";
import { ERAS } from "../src/eras/eras";
describe("timeline builds",()=>{
  it("uses unique keys for saved builds",()=>expect(new Set(profiles.map(p=>p.id)).size).toBe(profiles.length));
  for(const p of profiles) it(p.id+" checks every fit, fault and recovery",()=>{
    const era=ERAS.find(e=>e.id===p.era)!;
    expect(p.year).toBeGreaterThanOrEqual(era.from);
    expect(p.year).toBeLessThanOrEqual(era.to);
    const parts:Record<string,string>={};
    for(const s of p.stations) {
      expect(post(p,parts).issue).toBe(s);
      expect(s.hint.tr && s.hint.en).toBeTruthy();
      parts[s.id]=s.fit;
    }
    for(const s of p.stations){
      parts[s.id]=s.other;
      expect(post(p,parts)).toEqual({issue:s,output:""});
      parts[s.id]=s.fit;
      expect(post(p,parts).output).toContain("POST OK");
    }
    for(const s of p.stations.slice().reverse()){
      delete parts[s.id];
      expect(post(p,parts).issue).toBe(s);
    }
  });
});

import { legacy, conroe } from "../src/data/period";
it("covers every build year, both LGA775 memory families and legacy sockets",()=>{
  expect([...new Set(legacy.map(x=>x.year))]).toEqual(Array.from({length:10},(_,i)=>2006+i));
  expect(legacy.filter(x=>x.socket==="LGA775").map(x=>x.ram)).toEqual(["DDR2","DDR3"]);
  expect(new Set(legacy.map(x=>x.socket))).toEqual(new Set(["LGA775","LGA1156","LGA1155","LGA1150","AM2","AM2+","AM3","AM3+","FM1","FM2","FM2+"]));
  expect(profiles.find(x=>x.id===conroe.id)?.cpu).toBe(conroe.cpu);
  for(const b of legacy){
    expect(b.source).toMatch(/^https:/);
    expect(b.status).toBe("ASSUMED");
  }
});
