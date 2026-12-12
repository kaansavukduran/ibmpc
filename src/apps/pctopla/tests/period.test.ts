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
