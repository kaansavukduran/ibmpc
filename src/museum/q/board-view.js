import { piWorkshop } from "./pi-workshop.js";
import { service } from "../service.js";
// An isolated board view built from a fresh copy of the player's real model.
// Keep each part in board-local coordinates, including its rotation and scale.
// Non-board peripherals stay on the full desk unless explicitly mounted here.
import { Box3, Group, Matrix4, Mesh, Vector3 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { LOADERS } from "../devices/index.js";
import { TOUR_EN } from "../tour-en.js";
import { DEVICES } from "../catalog.js";
import { connections } from "../connections.js";
import { box as shell, M } from "../kit3d.js";
import { box, iron } from "./mechanics.js";

// The physics audit cannot inspect instances. Bake pin locations into one
// geometry so pin clearance and board contact are actually measured.
function bakePins(root){
  const batches=[];
  root.traverse(m=>{if(m.isInstancedMesh)batches.push(m);});
  for(const m of batches){
    const matrix=new Matrix4(), geometries=[];
    for(let i=0;i<m.count;i++){
      m.getMatrixAt(i,matrix);
      geometries.push(m.geometry.clone().applyMatrix4(matrix));
    }
    const pins=new Mesh(mergeGeometries(geometries),m.material);
    for(const g of geometries)g.dispose();
    m.updateMatrix();pins.applyMatrix4(m.matrix);
    m.parent.add(pins);m.removeFromParent();
  }
}

export async function boardView(id){
  const dev=(await LOADERS[id]()).default;
  const meta=DEVICES.find(d=>d.id===id);
  return {content(lang){
    const en=lang==="en",T=(tr,english)=>en?english:tr,translate=s=>en?(TOUR_EN[s]??s):s;
    const title=(en&&meta.nameEn)||meta.name;
    const scr=document.createElement("canvas");
    scr.width=dev.screen?.w||2;scr.height=dev.screen?.h||2;
    const built=dev.build({scr,W:scr.width,H:scr.height});
    const board=(built.parts.cpu??built.parts.logic??built.parts.soc).parent;
    board.removeFromParent();
    board.position.set(0,0,0);board.quaternion.identity();
    const consoleModel=dev.consoleProfile;
    if(consoleModel || built.carrier){
      // Orient the handheld's back towards the viewer, using the front
      // shell as a horizontal carrier. TV systems retain their lower tray.
      const {w,h,d,depth=d*.5,front=0}=built.carrier??consoleModel.body;
      if(built.carrier || consoleModel.hand){
        for(const obj of board.children){
          obj.rotateOnWorldAxis(new Vector3(1,0,0),Math.PI/2);
          obj.position.applyAxisAngle(new Vector3(1,0,0),Math.PI/2);
          obj.position.z-=h/2;
          obj.position.y+=front+depth;
        }
        board.add(built.carrier?shell(w,depth,h,M.steel,0,depth/2,0,depth*.4):box(w,depth,h,iron,0,depth/2));
      }else{
        const floor=new Box3().setFromObject(board,true).min.y;
        board.add(box(w,floor,d,iron,0,floor/2));
      }
    }
    if(id==="nokia9000")board.add(box(17.3,.25,6.4,iron,0,.125));
    const notebook=!!built.parts.ssd && built.parts.battery?.parent===board;
    if(notebook){
      const bottom=new Box3().setFromObject(board,true).min.y;
      // Thin section of the base underneath the mounting rails.
      const size=new Box3().setFromObject(board,true).getSize(new Vector3());
      board.add(box(size.x+2,bottom,size.z+2,iron,0,bottom/2));
    }
    bakePins(board);
    const stops=dev.tour.filter(st=>built.parts[st.part]?.parent===board);
    const ids=stops.map(st=>st.part);
    const groups=new Map();
    for(const key of ids){
      const obj=built.parts[key];
      obj.removeFromParent();
      const group=new Group();group.add(obj);
      groups.set(key,group);
    }
    if(id==="altair"){
      // Backplane and supply rest on a cutaway of the chassis floor.
      board.add(box(43,1,45,iron,0,.5),box(30,.15,12,iron,-2,1.075,-4));
    }
    const frame=new Group();frame.add(board);
    const name=T("Taşıyıcı kart","Carrier board");
    const note=(service(id,en)+" ").trimStart()+(consoleModel?T("Konsolun alt gövdesi ve kartı. İşlem birimleri öğretim için ayrılır. Ölçü ve kütleler yaklaşık.",
      "Console shell and board. Functional blocks separate for study. Dimensions and masses are estimates."):(notebook?T("Dizüstü kesitinde taban ve destekler dahildir. NPU ve birleşik bellek işlevsel olarak ayrı gösterilir. ",
      "Includes notebook base and supports. NPU and unified memory are separated for illustration. "):"")+T("Oynatıcıdaki kartın eğitim kesiti. Kasa ve çevre birimleri hariç. Ölçü ve kütleler yaklaşık. Lehimli parçalar da inceleme için ayrılır.",
      "Teaching cutaway of the player’s board. Case and peripherals excluded. Dimensions and masses are estimates. Soldered parts separate for study."));
    const base={id:"board",name,plain:note,group:title,order:0,stage:4,explode:[0,0,0],mass:id==="altair"?2:.42,color:0x337354,
      build:()=>frame,make:{mode:"buy",joins:T("Yataklar kasaya sabitlenir. Yönü bağlantı kenarından bul.","Mounts to the chassis. Orient by the connector edge."),
        connects:ids,why:T("Baskılı devre yolları modele özgüdür.","The printed traces are specific to this machine."),
        source:{names:[title+" PCB"],where:[T("Tarihi bilgisayar koleksiyonları","Vintage computer collections")],search:[title+" board"]}}};
    const parts=[base];
    for(const st of stops){
      const key=st.part,obj=groups.get(key);
      const liftFirst=consoleModel && ["cart","disc","card","umd"].includes(key);
      const item=translate(st.name);
      const links=(connections[id]??[]).filter(([a,b])=>a===key&&ids.includes(b));
      const parent=key==="diskcard"?"slots":id==="altair"&&["cpu","ram","fp"].includes(key)?"bus":"board";
      const fromBoard=parent==="board";
      const size=new Box3().setFromObject(obj,true).getSize(new Vector3());
      const dimensions=[size.x,size.y,size.z].map(n=>n.toFixed(1)).join(" × ")+" cm";
      const location=fromBoard?T("Kart üzerindeki konumunu dış bağlantılara göre kontrol et.","Check its position against the board connectors."):
        T("Önce yuva grubunu yerleştir. Kartı yuva doğrultusunda oturt.","Fit the slot assembly first. Align the card with its slot.");
      const locationText=key==="sd"?T("Kartı alt yuvadan yana doğru çıkar.","Slide the card out of the underside slot."):
        service(id,en)?service(id,en):key==="psu"?T("Güç kaynağı kapalı bir modüldür. İçini açma.","Keep the power supply sealed."):location;
      const market=title+" · "+item;
      parts.push({id:key,name:item,plain:translate(st.t),group:title,without:translate(st.out),order:fromBoard?parts.length:ids.length+parts.length,
        build:()=>obj,stage:liftFirst||(notebook&&key==="cpu")?0:fromBoard?2:0,explode:key==="sd"?[-5,0,0]:[0,liftFirst||(notebook&&key==="cpu")?15:(fromBoard?4:12)+parts.length*.8,0],
        mass:key==="psu"?1.1:key==="bus" ? .12:!fromBoard ? .16:.035,
        color:["cpu","sid","ula","vic"].includes(key)?0x363433:fromBoard?0x997847:0x267a60,
        make:{mode:"buy",joins:[locationText,T("Model boyutu ","Model size ")+dimensions,...links.map(link=>link[en?3:2])].join(" "),
          connects:[...new Set([parent,...links.map(link=>link[1])])],
          why:T("Özgün parçanın bağlantıları ve sürümü kartla eşleşmelidir.","Original part connections and revision must match the board."),
          source:{names:[market],where:[T("Dönem parçası satıcıları","Vintage parts suppliers")],search:[market]}}});
    }
    const workshop = id==="rpi4" ? piWorkshop(parts,T) : undefined;
    return {title,parts,note,workshop};
  }};
}
