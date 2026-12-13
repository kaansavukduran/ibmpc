import { micros } from "../micro.js";
import { box,group,cylinder } from "./mechanics.js";
import { label } from "../kit3d.js";

function caption(text,x,y,z,w,h){
  const m=label(text,w,h,{fg:"#fff2dd",bg:"#23232a"});
  m.rotation.x=-Math.PI/2;m.position.set(x,y,z);
  return m;
}
const ink=0x242228;
function chip(name,x,z,width,pins){
  const g=group(box(width,.65,1.9,ink,x,.825,z),caption(name,x,1.16,z,width-.25,.72));
  for(let i=0;i<pins;i++)for(const side of [-1,1])
    g.add(box(.12,.23,.46,0xc4b899,x+width*((i+.5)/pins-.5),.615,z+1.1*side));
  return g;
}
export function microModel(id){
 return {content(lang){
  const T=(tr,en)=>lang==="en"?en:tr;
  const [,title,cpu,ram,io,,sample]=micros[id];
  const note=T("Öğretim kartı. Soket yerleri ve sekiz izleme ışığı ders için çizildi. Bir baytın yolunu gösterir. Tarihî ROM çalıştırmaz.",
    "Teaching board. Socket positions and eight probe lamps are illustrative. This traces one byte without running historical firmware.");
  const parts=[],lights=[];
  function add(key,name,plain,joins,links,colour,build){
    const i=parts.length;
    parts.push({id:key,name,plain,group:title,build,color:colour,mass:i?.03:.35,stage:i?0:1,order:i,explode:[0,i?3+i:0,0],
      without:name+T(" ayrıldı. Veri yolu kesildi."," removed. The data path is incomplete."),
      make:{mode:"buy",inspect:true,qty:1,label:i?T("Modelde göster","On the model"):T("Eğitim kartı","Teaching board"),
        why:note,joins,connects:links,
        source:{names:[title+" · "+name],spec:plain,search:[],where:[T("Öğretim kartında","On the teaching board")]},
        check:plain,remedy:T("Modelde sinyali izlemek için eksik grubu geri tak.","Refit the missing group to trace the signal in the model.")}});
  }
  add("board",title,T("Kart parçaları taşır ve birbirine bağlar. Sekiz paralel iz, bir baytın bitlerini temsil eder.","The board holds and connects the components. Eight parallel tracks represent the bits of one byte."),
    T("Kartın isimli kenarını kendine çevir. Giriş solda, gösterge sağda.","Face the nameplate towards you. Input is on the left, probes on the right."),
    ["cpu","ram","io","probes"],0x347b59,()=>{
      const g=group(box(20,.5,12,0x266247,0,.25),caption(title,0,.515,5.2,7,.95));
      for(let i=0;i<8;i++) g.add(box(17,.025,.084,0xce9c48,0,.5125,-.8+i*.21));
      for(const x of [-9.3,9.3])for(const z of [-5.3,5.3])g.add(cylinder(.26,.06,0xe2b563,x,.53,z));
      return g;
    });
  add("cpu",cpu,T("İşlemci hangi verinin aktarılacağını belirler.","The processor selects the data for transfer."),
    T("İşlemci grubunu sol arkada, yazısı öne bakacak şekilde izle.","Locate the processor at the back left with its label forward."),
    ["board","ram"],0x948158,()=>chip(cpu,-4.6,-3,7,20));
  add("ram",ram+" RAM",T("Bellek yazılan baytı okuma anına kadar tutar.","RAM holds the byte for the next read."),
    T("İki temsili bellek paketini işlemcinin sağına hizala.","Align the two symbolic memory packages to the right of the processor."),
    ["board","cpu"],0x688e9a,()=>group(chip("RAM",2.5,-3,3.6,8),chip(ram,6.8,-3,3.6,8)));
  add("io",io,T("Çevre birimi veriyi cihaza özgü biçime dönüştürür.","The interface gives the byte a machine-specific interpretation."),
    T("Ön soldaki grubu, işlemci ile gösterge arasındaki yollara göre konumlandır.","Locate the front-left group between the processor and the display probes."),
    ["board","probes"],0xcb9a57,()=>chip(io,-4.6,2.9,7,16));
  add("probes",T("Sekiz bit göstergesi","Eight probe lamps"),T("Bu ek ders göstergesinde soldaki bit 128, sağdaki 1 değerindedir.","In this teaching overlay the left bit weighs 128, the right bit 1."),
    T("Göstergeyi sağ öne oturt. En sağdaki ışık en düşük biti izler.","Seat the probes at the front right. The rightmost lamp tracks the low bit."),
    ["board","io"],0xd8593e,()=>{
      const g=group(box(8.4,.32,2.1,ink,4.6,.66,2.9));
      for(let i=0;i<8;i++){
        const led=cylinder(.34,.32,0x703c29,1.1+i,.98,2.9);
        lights.push(led);g.add(led);
      }
      return g;
    });
  function display(n){
    lights.forEach((m,i)=>{const on=!!(n&(128>>i));m.material.color.setHex(on?0xffba61:0x703c29);m.material.emissive.setHex(on?0xff4708:0);m.material.userData.glow=true;});
  }
  return {title,parts,note,display,workshop:{intro:note,finish:T("İşlemci, RAM ve çıkışı izle. Derse dönerek örnek baytı değiştir.","Trace CPU, RAM and output. Return to the lesson to change the example byte.")},
    motions:[{name:T("Bitleri göster","Show bits"),duration:5,apply(t){display(t<.25?0:t<.75?sample:sample^1);}}]};
 }};
}
