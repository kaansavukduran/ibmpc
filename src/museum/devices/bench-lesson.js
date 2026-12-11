import { mechanism, T } from "./mechanism.js";

// A guided run of a finite sequence. The same numeric stops are available
// from the input part, the keyboard-accessible panel and the lesson solver.
export function benchLesson({model,input,output,max,stops,unit="",read,views,title,steps,recap}) {
  return mechanism({
    model,input,output,min:0,max,increment:1,views,
    pose:(q,n)=>q.pose(n),read,
    controls:[["−1",n=>n-1],["+1",n=>n+1],...stops.map(n=>[n+unit,()=>n])],
    first:{text:T("Giriş parçasına dokun veya Araçlar → Mekanizma ile bir adım ilerle.",
      "Tap the input part or advance one step in Tools → Mechanism."),target:"act:turn",value:1,check:s=>s.turns>0},
    lessons:[{title,steps,recap}],
  });
}
