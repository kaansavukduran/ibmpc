import { SphereGeometry, TorusGeometry, ConeGeometry } from "three";
import { box, cylinder, solid, wood, bronze, brass, TAU } from "../q/mechanics.js";
import { basin, water, jet } from "./water.js";

const blue=0x16aaeb;
const ball=(size,color)=>solid(new SphereGeometry(size,16,10),color,0,0,0);
const series=(root,count,build)=>{
  const items=Array.from({length:count},(_,i)=>build(i));
  root.add(...items);
  return items;
};

// The mechanisms already pose their own working parts. Add the material being
// moved or transformed, driven by the same input (including reverse scrubbing).
export function work(id,root,parts){
  if(id==="potters-wheel"){
    const pot=parts.clay.children[0].children[0];
    const reset=()=>pot.scale.setScalar(1);
    return {hide:reset,update(n){
      // As the clay is drawn up, conserve volume to first order.
      const height=.44+.56*(1-(1-n/8)**2);
      pot.scale.set(1/Math.sqrt(height),height,1/Math.sqrt(height));
    }};
  }
  if(id==="bow-drill"){
    const dust=series(root,26,i=>box(.16,.06,.08,i%2?wood:brass));
    return {update(n){
      dust.forEach((chip,i)=>{
        const r=.45+Math.min(1,Math.max(0,n-i*.28))*(.45+.6*Math.sin(i)**2);
        chip.visible=i<n*3.5;
        chip.position.set(r*Math.cos(i*5),.99,r*Math.sin(i*5));
        chip.rotation.y=i;
      });
    }};
  }
  if(id==="jacquard"){
    const threads=parts.cloth.children[0].children;
    return {hide(){threads.forEach(m=>m.visible=true);},update(n){
      threads.forEach((m,i)=>m.visible=i<8*(n+1));
    }};
  }
  if(id==="windlass"){
    const load=box(1.5,1,1.3,bronze,0,0,1.1);
    const line=cylinder(.07,1,0xfad89e,0,0,1.1);
    root.add(load,line);
    const coils=series(root,2,i=>{
      const loop=solid(new TorusGeometry(1.07,.075,8,48),0xfad89e,-.18*i,6,0);
      loop.rotation.y=Math.PI/2;
      return loop;
    });
    return {update(n){
      // Shortened suspension for the tabletop cutaway. Readout is full size.
      load.position.y=1.45+3.4*n/8;
      line.scale.y=5.5-load.position.y;
      line.position.y=6-line.scale.y/2;
      coils.forEach((m,i)=>m.visible=n>i*4);
    }};
  }
  if(id==="wheel"||id==="hero-cart"||id==="odometer"){
    const od=id==="odometer";
    const track=series(root,12,i=>box(1.35,.08,.22,i%4?bronze:brass,od?5.24:5.36,od?.86:.85));
    return {update(){
      const wheel=parts[od?"wheel":"driver"].children[0];
      const travel=wheel.rotation.x*(od?2:4);
      track.forEach((m,i)=>m.position.z=((i*.76+travel+100.32)%9.12)-4.56);
    }};
  }
  if(id==="tide-predictor"){
    const sea=water(box(2.2,1,.38,blue,12.62,0,.08));
    root.add(sea);
    return {update(){
      sea.scale.y=parts.sum.children[0].position.y-.8;
      sea.position.y=.8+sea.scale.y/2;
    }};
  }
  if(id==="archimedes-screw"){
    const pockets=series(root,4,i=>water(ball(1,i?blue:0x86efff)));
    const fill=basin(root,6.4,.78,2.25,3.1,1.45,1.82);
    const flow=jet(root);
    return {update(n,dt,rate){
      pockets.forEach((drop,i)=>{
        const x=(i+n/2)%4*2.4-4.8;
        drop.scale.set(.84,.48,.78);
        drop.position.set(x*Math.sqrt(15)/4+.26,3.48+x/4,.45);
      });
      flow(4.95,4.68,.77,fill(.1+n*.14),rate&&n%2>1.4?1:0,dt,.58,1.45);
    }};
  }
  if(id==="saqiya"){
    const waterline=basin(root,0,.79,4.4,6.4,1.56,2.2);
    waterline(1.42);
    const fill=basin(root,-2.3,5.7,5.67,3,1.15,1.25);
    const drops=series(root,8,()=>water(ball(.37,blue)));
    const flow=jet(root);
    return {update(n,dt,rate){
      drops.forEach((m,i)=>{
        const a=(i/8+n/2)%1*TAU;
        m.visible=a>=Math.PI && a<=TAU && a<=Math.PI+n*Math.PI;
        m.position.set(-3.68*Math.sin(a),5.6+3.68*Math.cos(a),4.78);
      });
      flow(-.26,9.28,5.06,fill(.1+n*.1),n>.75&&n*4%1<.65?rate:0,dt,-1,.61);
    }};
  }
  if(id==="al-jazari"){
    const chamber=water(box(1,.62,1.54,blue,0,1.15,0));
    const outlet=box(1.13,.22,.42,brass,5.54,2.61,2.68);
    const flow=jet(root);
    root.add(box(.28,1.69,.32,brass,6.03,1.88,0),box(.28,.26,2.75,brass,6.03,2.61,1.34));
    const pool=basin(root,4.35,.82,2.96,2.5,.92,1.44);
    root.add(chamber,outlet);
    return {update(n,dt,rate){
      const x=parts.slider.children[0].position.x+1;
      chamber.position.x=(6+x)/2;
      chamber.scale.x=Math.max(.01,6-x);
      const level=pool(.1+(n>180?(x-2)*.17:0));
      flow(5,2.5,2.68,level,n>180?rate*Math.max(0,-Math.sin(n*TAU/360)):0,dt,-.25);
    }};
  }
  if(["water-mill","windmill","trip-hammer"].includes(id)){
    const wind=id==="windmill", hammer=id==="trip-hammer";
    const stream=series(root,14,()=>wind?box(.08,.08,1.45,0xd3efe8):water(box(.19,.13,.84,blue)));
    const pile=solid(new ConeGeometry(1.2,1.4,24),0xf6ddac,wind?4.2:5,0,wind?2:3.72);
    const feed=series(root,12,()=>ball(.115,brass));
    if(!hammer){
      const x=pile.position.x,z=pile.position.z;
      // The spout ends over the flour pile. The windmill's vertical spindle
      // is behind the sails, the water mill's is under the upper stone.
      const fromX=wind?0:4.8, fromZ=wind?-3:0;
      const spout=box(.62,.36,Math.hypot(x-fromX,z-fromZ),wood,(x+fromX)/2,3.5,(z+fromZ)/2);
      spout.rotation.y=Math.atan2(x-fromX,z-fromZ);
      root.add(pile,spout,cylinder(.42,.45,bronze,x,3.35,z));
    }
    return {update(n){
      stream.forEach((m,i)=>{
        const f=(n*2+i/14)%1;
        if(hammer)m.position.set(-6+8*f,1+i%3*.12,-3+.4*Math.cos(i));
        else if(wind)m.position.set(2.66+Math.sin(i),4+i%5,7-6*f);
        else m.position.set(-5.14+.4*Math.sin(i),1.72+i%3*.2,5-10*f);
        if(hammer)m.rotation.y=Math.PI/2;
      });
      pile.scale.setScalar(.06+Math.sqrt(n/8));
      pile.position.y=.8+.7*pile.scale.y;
      feed.forEach((grain,i)=>{
        const f=(i/12+n*2)%1;
        if(hammer){
          const r=.38+.83*n/8;
          grain.position.set(3.1+r*Math.cos(i*3),2.75,r*Math.sin(i*3));
          grain.scale.y=Math.min(1,.12+parts.head.children[0].position.y*5);
        }else{
          grain.visible=n>0&&n<8;
          grain.position.set(pile.position.x+.38*Math.sin(i)*f,3.15-(2.35-pile.scale.y)*f*f,pile.position.z+.35*f*Math.cos(i));
        }
      });
    }};
  }
}
