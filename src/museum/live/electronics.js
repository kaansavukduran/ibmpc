import { Mesh, MeshBasicMaterial, SphereGeometry, Vector3 } from "three";
import { practice } from "./practice.js";

export function electronics({meta,en,scene,os,P,setPower,setSharp,typeText,dev}){
  const {id,kind}=meta;
  const T=(tr,eng)=>en?eng:tr;
  const actions=[];
  let tip=T("Açılışı izle. Ekrandaki simgeleri veya klavyeyi kullan.","Watch it boot. Try the icons or the keyboard.");
  let demo;
  if(dev.signal){
    tip=T("Işık veri yolunu izler. Girişi değiştirip sonucu yeniden gör.","Follow the signal, change the input and watch the new result.");
    demo=signals(scene,os,dev.signal);
    actions.push([T("Girişi değiştir","Change input"),()=>demo.send(true)]);
  }else if(kind==="konsol"){
    tip=T("Oyun açılınca yön vermek için ekranda parmağını basılı tutup kaydır. Ortaya dokunarak eylemi dene.",
      "Once the game starts, hold and drag on the screen to steer. Tap the middle for action.");
    actions.push([T("Oyunu başlat","Start game"),()=>os.key?.({key:"Enter"})]);
  }else if(id==="altair"){
    tip=T("Adres anahtarlarını kaldır. EXAMINE ile seçtiğin bellek adresini ışıklardan oku.",
      "Raise address switches. Use EXAMINE to read the selected address on the lamps.");
    actions.push(["EXAMINE",()=>os.action("exam")]);
  }else if(id==="dynatac"){
    tip=T("Açılıştan sonra örnek aramayı başlat. Kırmızı END tuşuyla kapat.","After startup try a call. Hang up with the red END key.");
    actions.push([T("Örnek arama","Call"),()=>os.dial("5551234")]);
  }else if(kind==="telefon"||kind==="tablet"){
    tip=T("Ekrana dokun, kilit varsa aç. Bir uygulamaya girip ekranı parmağınla kullan.",
      "Touch the display, unlock if needed and open an app. Use your finger on the display.");
  }else if(["c64","apple2","pet","trs80"].includes(id)){
    tip=T("BASIC hazır olunca çarpma işlemini çalıştır. Klavyeden başka sayılar da deneyebilirsin.",
      "When BASIC is ready, run the multiplication. Try other numbers on the keyboard.");
    if(id==="trs80")tip=T("MEMORY SIZE? için Enter’a bas. BASIC hazır olunca çarpımı dene.","Press Enter at MEMORY SIZE? Then try the multiplication.");
    actions.push(["PRINT 6*7",()=>typeText("PRINT 6*7\n")]);
  }
  const session=practice({en,tip,actions,
    start(){
      if(!P.on)setPower(true);
      if(!P.booted){session.exit();return;}
      if(dev.screen&&id!=="dynatac")setSharp(true);
      demo?.send(false);
    },
    finish(){
      demo?.stop();
      if(P.sharp)setSharp(false);
    },
  });
  return {session,frame(dt){
    if(!session.active)return;
    if(!P.on||P.caseOpen||P.tourOn)session.exit();
    else demo?.frame(dt);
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
