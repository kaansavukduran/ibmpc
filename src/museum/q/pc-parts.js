// PC Topla and the parts page share builders and component identifiers.
// Offsets on the study page keep the ATA lead clear of the socket on lift.
import { Group } from "three";
import { MODELS } from "../../apps/pctopla/src/explore/models.ts";
import { box,iron } from "./mechanics.js";
import { box as panel, mat } from "../../apps/pctopla/src/scene/kit.ts";

export function pcParts(id) {
  const model=MODELS.find(m=>m.id===id);
  return {content(lang) {
    const en=lang==="en", pick=s=>s[lang], T=(tr,eng)=>en?eng:tr;
    const title=pick(model.title);
    const {comps}=model.build();
    const drive=id==="hdd", plugs=id==="power-old";
    const pieces=new Map(comps.map(c=>[c.id,c]));
    // Heads pass between the two platters. Lift the stack as one teaching
    // section. The original view still lets visitors select each component.
    if(plugs){
      const tray=new Group();
      tray.add(panel(25,.32,7,mat(0x496052,.65),0,.16,.5));
      pieces.set("tray",{id:"tray",obj:tray,
        label:{tr:"Sergi tablası",en:"Display tray"},
        text:{tr:"Fişleri karşılaştırmak için yalıtılmış örnek tablası. Bilgisayarın parçası değildir.",en:"Insulated display surface for comparing plugs. Separate from the computer."}});
    }
    const order=drive?["base","pcb","conn","coil","platter","cover"]:
      plugs?["tray","at","atx20","atx24","p4","switch"]:[...pieces.keys()].filter(k=>k!=="ribbon").concat("ribbon");
    const note=pick(model.where)+" "+T("Temsili eğitim kesiti. Boyut ve kütleler yaklaşık.","Teaching cutaway. Dimensions and masses are estimates.")+" "+
      (drive?T("Gerçek disk kapalı kalır. Kafa ve plaklar burada birlikte ayrılır.","Keep a real drive sealed. Heads and platters lift together here."):
       plugs?T("Fişler karşılaştırma için yan yana. Renkler temsili. Bağlantı şeması olarak kullanma.","Plugs shown side by side for comparison. Colours are illustrative. Do not use as a wiring diagram."):
        T("Bu örnek AGP ve ISA içeren geçiş dönemi kartıdır.","This example represents a transitional board with AGP and ISA."));
    const parts=order.map((key,i)=>{
      const c=pieces.get(key), root=new Group();
      root.add(c.obj);
      let name=pick(c.label), plain=pick(c.text);
      if(plugs && i) c.obj.position.y+=.32;
      if (drive) {
        // Chassis rails support the underside PCB. The controller moves
        // clear of the casting. All other parts lift off the casting.
        if(key==="base")for (const x of [-6.8,6.8]) root.add(box(.65,.45,9.5,iron,x,-.225));
        if(key==="platter"){
          const arm=pieces.get("arm");
          root.add(arm.obj);
          name+=" + "+pick(arm.label);
          plain+=" "+pick(arm.text);
        }
        for (const obj of root.children) obj.position.y+=.45;
      }
      const anchor=key==="ribbon"?"ide":order[0];
      const connects=i===0?order.slice(1).filter(k=>k!=="ribbon"):[anchor];
      const sourceName=plugs?name:title;
      const offset=drive?{base:[0,3,0],pcb:[0,0,0],conn:[3,3,0],coil:[0,5,0],platter:[0,8,0],cover:[0,12,0]}[key]:
        plugs?[0,i?1+i*.45:0,0]:key==="ribbon"?[3,8,0]:i?[0,3+(i%5)*.64,0]:[0,0,0];
      const joins=plugs?plain:drive?T("Kapalı SATA sürücüsünün iç düzeni. Yalnız model üzerinde incele.","Internal layout of the sealed SATA drive. Inspect only on the model."):
        key==="ribbon"?T("Kırmızı çizgiyi IDE pin 1 ile eşleştir.","Align the stripe with IDE pin 1."):
        i===0?pick(model.where):T("Anakart üzerinde sabit bileşen. Modeldeki konumuna oturt.","Fixed board component. Match the position shown on the model.");
      return {id:key,name,group:title,plain,build:()=>root,order:i,
        color:[0x27745c,0x426b96,0xa36129,0x606974][i%4],
        explode:offset,stage:drive?(key==="cover"?0:key==="platter"?2:4):key==="ribbon"?0:2,
        mass:drive?[.24,.048,.009,.04,.111,.024][i]:plugs ? (i ? .032 : .18) : i ? .017 : .32,
        make:{mode:"buy",joins,connects,why:note,source:{names:[sourceName],
          where:[T("Bilgisayar parçası satıcısı","Computer parts supplier")],search:[pick(model.title)+" "+name]}}};
    });
    return {title,note,parts,explore:id};
  }};
}
