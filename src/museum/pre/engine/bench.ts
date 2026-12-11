import { emptyMachine, pitchRadius } from "./model.ts";
import { solve } from "./solve.ts";

export const SIZES = [12,16,20,24,32,36,40,48];
export const DEFAULT_TRAIN = [36,20,24,16,12];
export type Bench = { teeth: number[], offset: number, eighths: number };

// Keep hand-edited links and stale browser data out of the physical model.
export function validTeeth(input: unknown): input is number[] {
  return Array.isArray(input) && input.length >= 2 && input.length <= 5 &&
    input.every(n => SIZES.includes(n));
}
export function restoreBench(input: unknown): Bench {
  const s=input as Partial<Bench> | null;
  return {
    teeth: validTeeth(s?.teeth) ? [...s.teeth] : [...DEFAULT_TRAIN],
    offset: s?.offset===-9 || s?.offset===9 ? s.offset : 0,
    eighths: typeof s?.eighths==="number" && Number.isSafeInteger(s.eighths) && s.eighths>=0 && s.eighths<=80 ? s.eighths : 0,
  };
}
export function solveBench({teeth,offset,eighths}:Bench) {
  const machine=emptyMachine();
  let edge=0;
  teeth.forEach((z,i)=>{
    const id=String(i+1),r=pitchRadius(z);
    machine.axles.push({id,x:edge+r+(i===teeth.length-1?offset:0),y:0,
      driver:i===0?{kind:"motor",rpm:60}:undefined,output:i===teeth.length-1});
    machine.elements.push({id:"g"+id,kind:"gear",teeth:z,axle:id,layer:0});
    edge+=2*r;
  });
  const solution=solve(machine), out=String(teeth.length);
  const jammed=solution.jams.length>0;
  const running=!jammed && solution.driven(out);
  const ratio=running ? solution.omega(out,0)/solution.omega("1",0) : null;
  const wheels=machine.axles.map(({id,x},i)=>({
    id,x,teeth:teeth[i]!,radius:pitchRadius(teeth[i]!),
    angle:solution.angle(id,eighths/8)-solution.angle(id,0),
  }));
  return {jammed,ratio,wheels,width:edge+Math.max(0,offset)};
}
