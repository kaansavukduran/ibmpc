import { CatmullRomCurve3, TubeGeometry, Vector3 } from "three";
import { TAU, box, cylinder, group, brass, iron, solid, wood } from "./mechanics.js";
import { content as axle } from "./wheel.js";

// One step unwinds a quarter turn. Interpolate the path rather than the sign,
// so the direction actually reverses when a peg changes the winding.
const program = [1,1,1,-1,-1,1];
export function cartAt(step) {
  const turns = program.reduce((t,dir,i)=>t+dir*Math.min(1,Math.max(0,step-i))/4,0);
  return {turns, line:step*TAU/4, distance:turns*TAU*4};
}
export function content(lang) {
  const T=(tr,en)=>lang==="en"?en:tr;
  const q=axle(lang,false,buildDrum);
  q.title=T("Heron’un programlanabilir arabası","Hero’s programmable cart");
  for(const p of q.parts) p.group=q.title;
  const drum=q.parts.find(p=>p.id==="shaft");
  drum.name=T("Pimli program tamburu","Pegged program drum");
  drum.plain=T("İp ilk pimde geri sarılır, ikincide yeniden ileri sarılır. İki teker birlikte yön değiştirir.",
    "The line reverses at the first peg and winds forward again at the second. Both wheels reverse together.");
  drum.make.materials.push(T("İp ve kâğıt pimler","Thread and paper pegs"));
  drum.make.steps.splice(2,0,T("Pimlere sırayla ¾ tur ileri, ½ tur geri, ¼ tur ileri ip sar.","Wind ¾ turn forward, ½ back and ¼ forward around the pegs."));
  function buildDrum() {
    const rod=cylinder(.5,10,iron),core=cylinder(1,5,wood);
    rod.rotation.z=core.rotation.z=Math.PI/2;
    const g=group(rod,core);
    const point=(n,r)=>{
      const a=cartAt(n).turns*TAU;
      return new Vector3(.72*(n-3),r*Math.cos(a),r*Math.sin(a));
    };
    for(const i of [0,3,5,6]) {
      const peg=box(.14,.47,.15,brass);
      peg.position.copy(point(i,1.2));peg.rotation.x=TAU*cartAt(i).turns;
      g.add(peg);
    }
    for(const [a,b] of [[0,3],[3,5],[5,6]]) {
      const path=new CatmullRomCurve3(Array.from({length:33},(_,i)=>point(a+(b-a)*i/32,1.05)));
      g.add(solid(new TubeGeometry(path,48,.055,8,false),a===3?0x68b8bb:0xffdc83,0,0,0));
    }
    return g;
  }
  const rotate=q.pose;
  q.pose=n=>rotate(cartAt(n).turns);
  q.motions=[{name:T("Sarımı izle","Trace winding"),duration:8,apply(t){q.pose(t*6);}}];
  q.note=T("Deney sehpasında arabanın dingili gösterilir. İp renkleri yönü kodlar. Düşen ağırlık ve ipin çözülmesi gösterilmez. Yol kaymasız hesaplanır.",
    "The cart axle is shown on a stand. Thread colours encode direction. Falling weight and unwinding are omitted. Travel assumes no slip.");
  return q;
}
