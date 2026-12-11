import { expect, it } from "vitest";
import { increment12, addNibble } from "../../src/museum/minis.js";
import { execute } from "../../src/museum/early.js";

it("executes direct TAD and DCA across the 12-bit word boundary",()=>{
  for(let n=0;n<4096;n++){
    const {stored,link,ac}=increment12(n);
    expect(stored+4096*link).toBe(n+1);
    expect(ac).toBe(0);
  }
  expect(increment12(4095).trace.map(s=>s.ac)).toEqual([0,4095,0,0]);
  expect(execute("pdp8",4095).value).toBe(4096);
  expect(()=>execute("pdp8",4096)).toThrow();
});

it("exchanges the ROM literal into R0 and preserves carry from ADD",()=>{
  for(let n=0;n<16;n++){
    const {r0,acc,carry}=addNibble(n);
    expect(r0).toBe(n);
    expect(acc+16*carry).toBe(n+7);
  }
  expect(addNibble(9).code).toEqual([0xd9,0xb0,0xd7,0x80]);
  expect(execute("i4004",9).value).toBe(16);
});
