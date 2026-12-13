import {Box3,Vector3,MeshBasicMaterial} from "three";

// Illustrate separation in one render pass. Never tell the simulator that
// something has been unplugged, or disturb real removal, pose and cable state.
export function partStudy(root){
  const ghost=new MeshBasicMaterial({color:0x948674,transparent:true,opacity:.075,depthWrite:false});
  const offset=new Vector3(), home=new Vector3();
  let current=null,rest=[],t=0;
  const clear=()=>{current=null;rest=[];t=0;};
  function select(obj,direction){
    clear();
    if(!obj?.parent)return;
    current=obj;
    const extent=new Box3().setFromObject(obj).getSize(new Vector3()).length();
    const travel=Math.max(.8,Math.min(12,extent*.42));
    offset.fromArray(direction||[0,1,0]);
    if(!offset.lengthSq())offset.set(1,0,0);
    offset.setLength(travel);
    const inside=new Set();
    obj.traverse(m=>inside.add(m));
    root.traverse(m=>{if(m.isMesh&&!inside.has(m))rest.push({mesh:m});});
  }
  function draw(renderer,scene,camera,dt,reduced,apart){
    if(!current)return renderer.render(scene,camera);
    t=reduced?Number(apart):Math.max(0,Math.min(1,t+(apart?1:-1)*dt/.85));
    if(!t)return renderer.render(scene,camera);
    const f=t*t*(3-2*t);
    home.copy(current.position);
    current.position.addScaledVector(offset,f);
    for(const item of rest){
      item.original=item.mesh.material;
      item.mesh.material=ghost;
    }
    try {renderer.render(scene,camera);}
    finally {
      current.position.copy(home);
      current.updateWorldMatrix(false,true);
      for(const item of rest)item.mesh.material=item.original;
    }
  }
  return {select,clear,draw,path(obj){
    return obj===current?[obj.position,obj.position.clone().add(offset)]:[];
  }};
}

// Lives on the stage, outside the paginated lesson. The toggle reuses the
// same camera framing for both ends of the motion.
export function studyToggle(study,en){
  const toggle=document.createElement("button");
  toggle.className="study-part";
  toggle.hidden=true;
  document.querySelector(".model-stage").append(toggle);
  let apart=false;
  function set(on){
    apart=on;
    toggle.textContent=on?(en?"See in place":"Yerinde gör"):(en?"Separate":"Ayrı göster");
    toggle.setAttribute("aria-pressed",String(on));
  }
  toggle.onclick=()=>set(!apart);
  return {
    show(obj,direction){
      toggle.hidden=!obj;
      study.select(obj,direction);
      set(!!obj);
    },
    get apart(){return apart;}
  };
}
