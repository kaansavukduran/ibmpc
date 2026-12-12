// First-generation 4 GB Model B. A cutaway under the PCB leaves the card
// visible from the side. All distances in the board group are in cm.
import { THREE, M, board, box, cyl, group, mat, squareChip, tag } from "../kit3d.js";
import { lcdMonitor, pcKeyboard } from "../kits/pc3d.js";
import { desktopOS } from "../kits/desktop.js";
import { lang } from "../i18n.js";

const T=(tr,en)=>lang==="en"?en:tr;
function build({scr}){
  const root=group(), parts={};
  const monitor=lcdMonitor(scr,{sw:35,sh:21.875});
  monitor.obj.position.set(0,0,-11);
  const keyboard=pcKeyboard({w:46});
  keyboard.position.set(0,0,16);
  root.add(monitor.obj,keyboard);
  const carrier=group();
  carrier.position.set(0,0,1);
  root.add(carrier);
  const pcb=board(8.56,5.65);
  pcb.position.y=.32;
  carrier.add(pcb);
  for(const x of [-3.93,1.87])for(const z of [-2.47,2.47]){
    carrier.add(cyl(.16,.32,M.steel,16,x,.16,z));
    carrier.add(cyl(.14,.025,M.steel,16,x,.4925,z));
  }
  const put=(id,o,x,z,y=.48)=>{
    o.position.set(x,y,z);
    carrier.add(o);parts[id]=o;tag(o,{part:id});
  };
  put("cpu",squareChip(1.5,"BCM2711",M.steel,.16),-1.52,-.25);
  put("ram",squareChip(1.13,"4 GB",M.chip,.13),.12,-.18);
  put("radio",squareChip(.88,"WLAN",M.steel,.1),-3.42,-1.36);
  const pins=group(box(5.04,.23,.52,M.chip,0,.115,0,.02));
  const brass=mat(0xd4af5b,.32,.65);
  for(let i=0;i<20;i++)for(const z of [-.127,.127])pins.add(box(.06,.57,.06,brass,(i-9.5)*.254,.515,z,0));
  put("gpio",pins,-1.02,-2.42);
  function jack(width,height,depth,color){
    const jack=group(box(width,height,depth,M.steel,0,height/2,0,.04));
    jack.add(box(.035,height*.75,depth*.8,mat(color,.5),width/2+.0175,height/2,0,0));
    return jack;
  }
  const usb=group();
  for(const [z,c] of [[-1.81,0x232326],[0,0x224c99]]){
    const pair=jack(1.72,1.58,1.31,c);
    pair.position.z=z;usb.add(pair);
    usb.add(box(.045,.13,1.08,M.steel,.9,.79,z,0));
  }
  put("usb",usb,3.6,0);
  put("lan",jack(2.08,1.34,1.6,0x1a2023),3.48,1.86);
  const ports=group();
  for(const x of [-1.15,.21]){
    const socket=jack(.72,.34,.74,0x242224);
    socket.rotation.y=-Math.PI/2;socket.position.set(x,0,2.52);ports.add(socket);
  }
  put("hdmi",ports,0,0);
  const input=jack(.7,.34,.9,0x202124);
  input.rotation.y=-Math.PI/2;
  put("supply",input,-3.06,2.52);
  const card=group(box(1.5,.1,1.1,M.chip,0,0,0,.03));
  for(let i=0;i<8;i++)card.add(box(.33,.02,.074,brass,.48,-.06,(i-3.5)*.12,0));
  put("sd",card,-3.88,.25,.27);
  const cover=box(8.56,.08,5.65,mat(0xa5cacf,.3),0,2.14,0,.035);
  cover.material.transparent=true;cover.material.opacity=.22;
  tag(cover,{action:"lid"});root.add(cover);cover.position.z=1;
  tag(monitor.power,{action:"power"});
  return {root,parts,screen:monitor.screen,power:monitor.power,
    lid:p=>{cover.position.x=p*10;cover.position.y=2.14+Math.sin(Math.PI*p)*2-p*2.1;},
    outDir:key=>key==="sd"?{dir:new THREE.Vector3(-1,0,0),dist:7}:{dir:new THREE.Vector3(0,1,0),dist:5}
  };
}

const tour=[
  ["sd","microSD",T("Kartın altındaki yuvada sistem ve kullanıcı dosyaları var.","The underside slot holds the system and user files."),T("microSD yok. Bu profilde başka açılış ortamı seçilmedi.","No microSD. No alternate boot medium is configured.")],
  ["cpu","Broadcom BCM2711",T("Dört Cortex-A72 çekirdeği ve VideoCore VI aynı yongada. Sürekli yükte ısı artar. Soğutucu isteğe bağlı.","Four Cortex-A72 cores and VideoCore VI share a chip. Sustained load raises temperatures. Cooling is optional."),T("İşlemci eksik.","Processor missing.")],
  ["ram","4 GB LPDDR4",T("Bellek lehimli. Kapasiteyi kartı seçerken belirlersin.","Soldered memory. Choose the capacity when selecting a board."),T("Bellek eksik.","Memory missing.")],
  ["supply","USB-C",T("5 V besleme girişi. Önerilen kaynak 3 A sağlar.","5 V input. The recommended supply provides 3 A."),T("Besleme girişi eksik.","Power input missing.")],
  ["hdmi","2 × micro HDMI",T("İki ayrı görüntü çıkışı. Bu örnekte yalnızca bir monitör var.","Two display outputs. This example uses one monitor."),T("Ekrana sinyal gitmiyor.","No display signal."),"noScreen"],
  ["gpio","GPIO",T("40 uçlu başlıkta besleme, toprak ve sayısal sinyaller bulunur.","The 40-pin header combines supply, ground and digital signals.")],
  ["usb","USB",T("İki mavi USB 3.0 ve iki USB 2.0 bağlantısı. Klavye bunlardan birine bağlı.","Two blue USB 3.0 and two USB 2.0 ports. One connects the keyboard."),T("USB klavye bağlı değil.","USB keyboard disconnected."),"noKeys"],
  ["lan","Gigabit Ethernet",T("Yerel ağa kablolu bağlantı.","Wired local networking.")],
  ["radio","Wi-Fi + Bluetooth",T("Kablosuz ağ ve kısa mesafe bağlantısı.","Wireless networking and short-range connections.")]
].map(([part,name,t,out,effect])=>({part,name,t,...(out?{out,effect:effect||"dead"}:{})}));

export default {
  build,tour,screen:{w:960,h:600,size:[35,21.875]},minDistance:4,spotBase:[7,4],
  views:{genel:{pos:[36,43,68],target:[0,11,0]},ekran:{pos:[0,24,26],target:[0,24,-11]}},
  createOS:ctx=>desktopOS(ctx,{lw:960,lh:600,theme:"kde",host:"pi4",noCursor:true,
    text:{shell:"bash",cwd:"/home/dunya",msgs:["microSD  >  boot  >  Linux","BCM2711 / 4096 MB",T("Müze kabuğu","Museum shell")]}}),
  firstSteps:[{t:T("Gücü aç ve microSD üzerinden kabuğun gelmesini bekle.","Switch on and wait for the microSD boot to reach the shell."),check:s=>s.on&&s.started,target:"power"}],
  lessons:[{title:T("Karttaki dosyalar","Files on the card"),steps:[
    ["pwd",T("Çalışma dizinini bul.","Find the working directory.")],
    ["echo pi4 > model.txt",T("Model adını dosyaya yaz.","Write the model name to a file.")],
    ["cat model.txt",T("Dosyadaki model adını oku.","Read the model name back.")]
  ].map(([line,hint])=>({t:hint+" <code>"+line+"</code>",check:s=>s.cmds.includes(line),doIt:os=>os.typeLine(line)}))}],
  simNote:"Tek kartlı bilgisayar kesiti. Koruyucu kapak ve stand öğretim ekidir. Kablolar gösterilmez. Açılış canlandırılır. Komutlar Terminal Kadıköy sanal dosya sisteminde çalışır.",
  simNoteEn:"Single-board computer cutaway. Cover and supports are teaching aids. Cables are omitted. Boot is simulated. Commands use the Terminal Kadıköy virtual filesystem."
};
