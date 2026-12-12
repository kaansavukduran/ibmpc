import {expect,it} from "vitest";
import {signals} from "../../src/museum/q/workshop/logic.js";
import {clearance} from "../../src/museum/q/workshop/clearance.js";
it("separates shaft headroom from bearing diameter",()=>{
  const result=clearance({pin:28,washer:1,sleeve:30,bore:4.9,rod:4});
  expect(result.head).toBe(3);
  expect(result.diameter).toBeCloseTo(.9);
});
it("shows current for the sum bit, separately from carry",()=>{
  for(const a of [0,1])for(const b of [0,1]){
    const s=signals(a,b,330);
    expect(s.carry*2+s.sum).toBe(a+b);
    expect(s.mA).toBeCloseTo(a===b?0:3.03);
  }
});
