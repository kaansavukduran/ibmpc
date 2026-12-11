// A DOS desk in the existing PC kit. All artwork and ROM messages are
// educational reconstructions. The shell is the museum's local CMD engine.
import { pcDevice, dosInit } from "./pcdevice.js";
import { BOOT_OLD } from "./bios.js";
import { lang } from "../i18n.js";

export function xtDesk(clone=false) {
  const T=(tr,en)=>lang==="en"?en:tr;
  const name=clone?"Deskpro":"XT 5160",year=clone?1984:1983;
  const cpu=clone?"8086":"8088",clock=clone?"7.14":"4.77";
  const dos=clone?"MS-DOS 2.11":"PC DOS 2.0";
  const full=cpu+" · "+clock+" MHz";
  const spec=pcDevice({
    form:"desktop",
    pc:{era:"xt",color:clone?0xc9bd9e:0xded5bf,monitor:"crt",sw:27,sh:20,cpu,ram:"256K",gpu:"CGA",
      drives:["fd525","hdd"],label:name,noWin:true,mouse:false},
    screen:{lw:640,lh:400,scale:2,size:[27,20],aspect:4/3},
    swaps:{ram:[
      {id:"256",name:"256 KB",t:T("Anakart üzerindeki ders belleği.","On-board memory for this exercise.")},
      {id:"640",name:"640 KB",memKB:640,t:T("Ek bellek kartıyla 640 KB. POST sayımı değişir.","A memory card brings the total to 640 KB. Watch the POST count.")},
    ]},
    os:{theme:"win95",textOnly:true,host:name,
      post:{style:"text",header:[name+" · "+year+" · "+T("öğretim BIOS’u","teaching BIOS")],cpu:full,memKB:256,
        lines:["A: 360 KB 5.25","C: 10 MB MFM",dos],boot:BOOT_OLD},
      text:{shell:"cmd",cwd:"/",lessonTitle:dos+" · DIR",
        intro:T("Sabit diskten açılan komut satırında dosyaları listele.","List the files from the hard disk prompt."),
        msgs:["",dos+" · "+T("ders modeli","teaching model"),""],msgDelay:150},
      fsInit:dosInit({diskMB:10})},
    tour:{
      cpu:{name:full,t:clone?T("8086’nın veri yolu 16 bittir. Genişleme yuvaları 8 bit kalır.","The 8086 has a 16-bit data bus. Expansion slots remain 8-bit."):
        T("8088, 16 bitlik yazmaçlarla ve 8 bitlik dış veri yoluyla çalışır.","The 8088 uses 16-bit registers and an 8-bit external bus.")},
      bios:{name:clone?"Compaq BIOS":"XT BIOS",t:T("POST sonrasında disk denetleyicisinin ek ROM’u devreye girer.","After POST the disk controller’s option ROM takes over.")},
      gpu:{name:"CGA",t:T("8 bit yuvadan renkli görüntü adaptörüne.","The colour display adapter uses an 8-bit slot.")},
      psu:{name:clone?"PSU":"130 W",t:T("Güç kaynağı anakartı ve iki sürücüyü besler.","The supply powers the board and both drives.")},
      hdd:{name:"10 MB MFM",t:T("Sabit disk için ayrı denetleyici gerekir. Denetleyici kartı bu kesitte gösterilmez.","The hard disk needs a separate controller, omitted from the cutaway.")},
      fd525:{name:"5¼″ · 360 KB",t:T("Çift taraflı disket dosya taşır.","A double-sided floppy carries files between computers.")},
    },
    tourOrder:["cpu","ram","bios","gpu","fd525","hdd","psu","kbd"],
    simNote:"Dönem sınıfı masa modeli. Kasa ve klavye temsili. POST ve DOS ekranı öğretici simülasyon. Komutlar yerel CMD motoruyla çalışır.",
  });
  spec.simNoteEn="Period desk model with illustrative case and keyboard. POST and DOS screens are teaching simulations using the local CMD engine.";
  return spec;
}
