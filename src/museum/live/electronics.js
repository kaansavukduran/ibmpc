import { Mesh, MeshBasicMaterial, SphereGeometry, Vector3 } from "three";
import { practice } from "./practice.js";

import { example, sequence } from "./examples.js";

export function electronics({meta,en,scene,os,P,setPower,setSharp,dev}){
  const T=(tr,eng)=>en?eng:tr;
  const demo=dev.signal?signals(scene,os,dev.signal):sequence();
  const sample=dev.signal?null:example(meta,os,en);
  const tip=sample?.tip??(dev.signal.task+" · "+T("Girişi değiştir ve sonucu karşılaştır.","Change the input and compare the result."));
  const actions=sample?[[sample.label,()=>demo.start(sample.run)]]:
    [[T("Girişi değiştir","Change input"),()=>demo.send(true)]];
  const session=practice({en,tip,actions,cancel:()=>demo.stop(),
    start(){
      const fresh=!P.on;
      if(fresh)setPower(true);
      if(!P.booted){session.exit();return;}
      if(dev.screen&&meta.id!=="dynatac")setSharp(true);
      if(!sample)demo.send(false);
      else if(fresh)demo.start(sample.run);
    },
    finish(){
      demo.stop();
      if(P.sharp)setSharp(false);
    },
  });
  return {session,frame(dt){
    if(!session.active)return;
    if(!P.on||P.caseOpen||P.tourOn)session.exit();
    else demo.frame(dt);
  }};
}

// Trace an actual write / read cycle on the model rather than substituting
// a canned answer. The operating device owns the bits, contacts and lamps.
function signals(scene,os,spec){
  const micro=spec.byte;
  const route=(micro?[[-4.6,1.5,-3],[4.6,1.5,-3],[-4.6,1.5,2.9],[4.6,1.5,2.9]]:
    [[-7,3.9,2.5],[0,4.6,2.5],[7,4.6,2.5]]).map(v=>new Vector3(...v));
  const signal=new Mesh(new SphereGeometry(.36,16,10),new MeshBasicMaterial({color:0xffd54a}));
  signal.visible=false;
  scene.add(signal);
  let t=0,flip=false;
  return {
    send(change){
      signal.visible=true;
      t=0;
      flip=change;
      signal.position.copy(route[0]);
      if(!micro)os.load(change?os.state.input^1:spec.example);
    },
    stop(){signal.visible=false;},
    frame(dt){
      if(!signal.visible)return;
      const a=Math.floor(t);
      t=Math.min(route.length-1,t+dt*.9);
      signal.position.lerpVectors(route[a],route[a+1],t-a);
      if(micro&&a===0&&t>=1)os.set(flip?3:1);
      if(t>=route.length-1){
        if(micro)os.set(2);
        else os.process();
        signal.visible=false;
      }
    },
  };
}
