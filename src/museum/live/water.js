import * as THREE from "three";
import { box, cylinder, bronze, wood, iron, brass, TAU } from "../q/mechanics.js";

const blue=0x1bb9ef;
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>clamp(x)**2*(3-2*clamp(x));
export function water(mesh,opacity=.85) {
  Object.assign(mesh.material,{metalness:0,roughness:.18,transparent:true,opacity,depthWrite:false});
  mesh.material.emissive.setHex(0x0068a0);
  mesh.material.emissiveIntensity=.65;
  return mesh;
}

// A narrowing jet with moving highlights and expanding ripples at impact.
// Positions are in the model's coordinates. The fall time varies as sqrt(height).
export function jet(root){
  const stream=water(cylinder(1,1,blue),.74);
  const drops=Array.from({length:9},()=>water(cylinder(.07,.25,0xbdefff)));
  const ring=new THREE.Mesh(new THREE.TorusGeometry(1,.035,6,36),new THREE.MeshBasicMaterial({color:0xc7ffff,transparent:true}));
  ring.rotation.x=Math.PI/2;
  root.add(stream,ring,...drops);
  let phase=0;
  return (x,y,z,bottom,rate,dt,drift=0,depth=0)=>{
    const h=Math.max(0,y-bottom);
    stream.visible=ring.visible=rate>0 && h>0;
    drops.forEach(d=>d.visible=stream.visible);
    if(!stream.visible)return;
    phase+=dt*3/Math.sqrt(h);
    const w=.13*Math.sqrt(rate);
    stream.position.set(x+drift/2,y-h/2,z+depth/2);
    stream.rotation.set(-Math.atan2(depth,h),0,Math.atan2(drift,Math.hypot(h,depth)));
    stream.scale.set(w,Math.hypot(h,drift,depth),w);
    drops.forEach((m,i)=>{
      const f=(phase+i/9)%1;
      m.position.set(x+drift*f*f+Math.cos(i*5)*w,y-h*f*f,z+depth*f*f+Math.sin(i*5)*w);
      m.scale.set(.75, .4+f*2,.75);
    });
    const pulse=phase*2%1;
    ring.position.set(x+drift,bottom+.03,z+depth);
    ring.scale.setScalar(.12+pulse*.5);
    ring.material.opacity=1-pulse;
  };
}

export function basin(root,x,y,z,w,h,d){
  const liquid=water(box(w-.12,1,d-.12,blue,x,y,z));
  const wall=box(w,h,d,0x8fdced,x,y+h/2,z);
  Object.assign(wall.material,{transparent:true,opacity:.13,depthWrite:false,metalness:0});
  root.add(liquid,wall,box(w,.12,d,iron,x,y,z));
  for(const side of [-1,1]){
    root.add(box(.11,h,d,wood,x+side*w/2,y+h/2,z),
      box(w,.1,.1,bronze,x,y+h,z+side*d/2));
  }
  return level=>{
    liquid.visible=level>0;
    liquid.scale.y=Math.max(.001,level);
    liquid.position.y=y+level/2;
    return y+level;
  };
}

// Slice the tapered vessel into circular sections. In each slice the free
// surface cuts off a circular segment. The lowest point of the rim limits the
// head, so a partially filled bucket starts spilling later than a full one.
function bucketWater(pail){
  const layers=24, sides=32;
  const geometry=new THREE.CylinderGeometry(.62,.44,.84,sides,layers,true);
  const fill=water(new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:blue,side:THREE.DoubleSide})),.98);
  fill.position.y=-.71;
  pail.add(fill);
  const pos=geometry.attributes.position;
  function fraction(head,slope,draw){
    let volume=0,total=0;
    for(let i=0;i<=layers;i++){
      const f=i/layers, r=.44+.18*f;
      const cut=THREE.MathUtils.clamp((head-.84*f)/(r*slope),-1,1);
      const half=Math.sqrt(1-cut*cut);
      const weight=r*r*((i===0||i===layers) ? .5 : 1);
      volume+=weight*(Math.PI-Math.acos(cut)+cut*half)/Math.PI;
      total+=weight;
      if(draw){
        // One side of the ring follows the wall, the rest closes along
        // the chord. Connecting adjacent chords forms a horizontal surface.
        for(let j=0;j<=sides;j++){
          const a=TAU*j/sides, x=Math.cos(a), z=Math.sin(a);
          pos.setXYZ((layers-i)*(sides+1)+j,r*Math.min(x,cut),.84*f,r*(x>cut?Math.sign(z)*half:z));
        }
      }
    }
    return volume/total;
  }
  let lastAngle=-1,lastAmount=-1;
  return (amount,angle)=>{
    fill.visible=amount>.001;
    if(!fill.visible||angle>=Math.PI/2){fill.visible=false;return 0;}
    if(angle===lastAngle&&amount===lastAmount)return amount;
    const slope=Math.max(.0001,Math.tan(angle));
    let low=-.44*slope, high=.84-.62*slope;
    if(!angle)high=.841;
    const remaining=angle ? Math.min(amount,fraction(high,slope,false)) : amount;
    if(remaining===amount)for(let i=0;i<12;i++){
      const mid=(low+high)/2;
      if(fraction(mid,slope,false)<amount)low=mid;
      else high=mid;
    }
    fraction(high,slope,true);
    pos.needsUpdate=true;
    geometry.computeVertexNormals();
    lastAngle=angle;
    lastAmount=remaining;
    return remaining;
  };
}

export function shaduf(root,parts,en) {
  const hanger=parts.effort.getObjectByName("hanger"), pail=hanger.getObjectByName("pail");
  const vessel=pail.children[0].geometry, count=vessel.index.count;
  const liquid=bucketWater(pail);
  const source=basin(root,5,.84,1.48,2.5,1.85,2.45);
  const sink=basin(root,1.8,3.55,1.48,3.84,.93,1.8);
  for(const x of [.3,3.28])root.add(box(.27,2.76,.42,wood,x,2.18,1.48));
  const pour=jet(root), irrigate=jet(root);
  root.add(box(2.4,.46,1.55,wood,-1.28,1.08,2.08),box(.88,.17,.35,bronze,-.39,3.65,1.8));
  const soil=box(2.22,.14,1.4,0x6d4126,-1.28,1.33,2.08);
  root.add(soil);
  for(const x of [-2,-1.32]) {
    root.add(cylinder(.05,.8,0x507638,x,1.73,2.07));
    for(const sign of [-1,1]){
      const leaf=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),new THREE.MeshStandardMaterial({color:0x71ad49}));
      leaf.position.set(x+.18*sign,1.92+.16*sign,2.07);
      leaf.scale.set(.33,.13,.17);
      leaf.rotation.z=sign*.68;
      root.add(leaf);
    }
  }
  let stored=0;
  const lip=new THREE.Vector3();
  let amount=0, delivered=0, tip=0, pouring=false, spilling=false;
  const ripple=new THREE.Mesh(new THREE.TorusGeometry(1,.027,6,40),new THREE.MeshBasicMaterial({color:0xc4f9ff}));
  ripple.rotation.x=Math.PI/2;
  root.add(ripple);
  return {
    reset(){stored=amount=delivered=tip=0;pouring=spilling=false;},
    hide(){vessel.setDrawRange(0,count);liquid(0,0);hanger.rotation.z=pail.rotation.z=0;},
    get pouring(){return pouring;},
    get full(){return amount>=.999;},
    update(n,dt){
      // Open a viewing window only on the working bench. Assembly and
      // part inspection retain the original, complete brass shell.
      vessel.setDrawRange(count/8,3*count/4);
      const angle=-n*TAU/120;
      hanger.rotation.z=-angle;
      // The pail can fill only when its lip dips below the source surface.
      const y=4.5+6*Math.sin(angle), rim=y-.87;
      const level=source(1.74-amount*.08);
      const wet=rim<level;
      ripple.visible=wet;
      if(wet) {
        amount=clamp(amount+dt*2.1*clamp((level-rim)*12));
        ripple.position.set(-1+6*Math.cos(angle),level+.035,1.48);
        ripple.scale.setScalar(.74+.22*(amount*2%1));
      }
      if(!pouring && tip===0 && n<=-14.7 && amount>0)pouring=true;
      if(pouring && n> -14)pouring=false;
      tip=clamp(tip+dt*(pouring ? .54 : -1.5));
      pail.rotation.z=1.7*smooth(tip);
      const remaining=liquid(amount,pail.rotation.z);
      if(dt)spilling=remaining<amount;
      delivered+=amount-remaining;
      stored+=amount-remaining;
      amount=remaining;
      if(tip===1)pouring=false;
      const drain=Math.min(stored,dt*.35);
      stored-=drain;
      const surface=sink(.05+Math.min(.79,stored*.69));
      irrigate(-.8,3.61,1.8,1.42,drain>0?.52:0,dt,-.05);
      soil.material.color.setHex(delivered>0?0x402b20:0x6d4126);
      lip.set(-.7,.12,0).applyQuaternion(pail.quaternion);
      pour(-1+6*Math.cos(angle)+lip.x,y-1+lip.y,1.48,surface,
        spilling ? Math.min(1,2*amount+.2) : 0,dt,-.74);
      if(!wet && n>0 && !amount) {
        const drop=-6*Math.sin(angle);
        return (en?"Bucket":"Kova")+" ↓ "+drop.toFixed(2)+" cm · "+(en?"Weight":"Ağırlık")+" ↑ "+(drop/2).toFixed(2)+" cm";
      }
      const text= en ?
        (pouring?"Pouring into the trough":wet?(amount>=1?"Full · lift the bucket":"Filling"):amount?"Lift to the trough":delivered?"Lower it again":"Lower the bucket") :
        (pouring?"Oluğa dökülüyor":wet?(amount>=1?"Kova doldu · yukarı çek":"Kova doluyor"):amount?"Oluğa kadar kaldır":delivered?"Yeniden indir":"Kovayı aşağı çek");
      return text+" · "+(en?"Delivered ":"Taşınan ")+(en?delivered.toFixed(1):delivered.toFixed(1).replace(".",","))+(en?" buckets":" kova");
    },
  };
}

export function waterClock(root,parts,en,tower){
  const run=jet(root);
  if(tower){
    const fixed=parts.control.children[0].children.at(-1);
    const scoop=water(box(.35,.3,.73,blue));
    root.add(scoop);
    return {
      hide(){fixed.visible=true;},
      update(n,dt,rate){
        fixed.visible=false;
        const f=Math.min(1,(n%1)/.8);
        scoop.position.set(3.13,9.63+.1*f,.08);
        scoop.scale.y=f;
        run(3.13,13.2,.05,9.63+.23*f,rate,dt);
        return Math.floor(n)+(en?" fills":" dolum")+" · "+Math.round(-parts.wheel.children[0].rotation.z*360/TAU)+"°";
      },
    };
  }
  water(parts.water.children[0].children[0]);
  const tube=cylinder(1.24,10.4,0xa2e5ff,-1.18,6.2,1);
  Object.assign(tube.material,{transparent:true,opacity:.12,metalness:0,depthWrite:false});
  root.add(tube,cylinder(.28,12,bronze,-4.45,6.8,1),box(2.8,.48,.54,bronze,-3.2,12.7,1),
    cylinder(.29,.64,brass,-1.94,12.38,1));
  const valve=box(1.42,.19,.32,iron,-4.45,13.17,1);
  root.add(valve,cylinder(.12,.5,iron,-4.45,13,1));
  for(let i=0;i<=12;i++)root.add(box(i%3?.28:.5,.075,.09,brass,-2.5,1.2+i*Math.PI/4,1.25));
  return {
    update(n,dt,rate){
      valve.rotation.y=rate*Math.PI/4;
      const rise=parts.float.children[0].position.y;
      run(-1.94,12.1,1.42,1.6+rise,rate,dt);
      const mins=Math.round(n*60);
      const elapsed=Math.floor(mins/60)+(en?" h ":" sa ")+mins%60+(en?" min":" dk");
      return elapsed+" · ↑ "+(10*rise).toFixed(1)+" mm · "+Math.round(n*30)+"°";
    },
  };
}
