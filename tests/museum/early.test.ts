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

it("distinguishes a pulse match, decimal rollover, low bits of negation and a stored sum",()=>{
  for(let n=0;n<16;n++){
    expect(execute("colossus",n).value).toBe(4-(n^10).toString(2).replaceAll("0","").length);
    expect(execute("eniac",n).value).toBe((n+7)%10);
    expect(execute("baby",n).value).toBe((32-n)%32);
    expect(execute("edsac",n).value).toBe(n+3);
  }
  expect(execute("baby",3).trace).toContain("Y = -3");
  expect(execute("edsac",6).trace).toContain("ACC = 0");
});
