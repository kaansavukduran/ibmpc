import { expect, it } from "vitest";
import { execute } from "../../src/museum/early.js";

it("counts contacts independently of the relay addition and validates input",()=>{
  for(let n=0;n<16;n++){
    expect(execute("hollerith",n).value).toBe([8,4,2,1].filter(mask=>mask&n).length);
    expect(execute("z3",n).value).toBe(2*n);
  }
  for(const n of [1.5,16,-1,NaN])expect(()=>execute("z3",n)).toThrow();
  expect(()=>execute("unknown",1)).toThrow();
});
