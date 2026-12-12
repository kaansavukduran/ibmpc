import { expect, it } from "vitest";
import { micros, readByte } from "../../src/museum/micro.js";

it("shows the byte before and after a low-bit change for each teaching board", () => {
  const examples = {
    kim1:["2A","2B"], apple1:["A","@"], atari800:["■□■□□■□■","■□■□□■□□"],
    vic20:["C","B"], zx81:["A","B"], bbcmicro:["■□■□■□■□","■□■□■□■■"],
    pc9801:["K","J"], msx:["M","L"], cpc464:["■■□□■■□□","■■□□■■□■"]
  };
  for(const [id,outputs] of Object.entries(examples)){
    const [,,,,,,value,encoding]=micros[id as keyof typeof micros];
    const n=Number(value);
    expect([readByte(encoding,n),readByte(encoding,n^1)],id).toEqual(outputs);
  }
});
