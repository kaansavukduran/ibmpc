// Each example drives the real app. Generators yield a delay (seconds) or
// a readiness condition. Closing practice or taking over stops the sequence.
export function sequence(){
  let steps,wait;
  return {
    start(run){steps?.return();steps=run();wait=0;},
    stop(){steps?.return();steps=null;},
    frame(dt){
      if(!steps)return;
      if(typeof wait==="function"?!wait():(wait-=dt)>0)return;
      const next=steps.next();
      if(next.done)steps=null;
      else wait=next.value;
    },
  };
}

function* stroke(width,height,send,round){
  // Draw a house or a spiral, leaving the pen with the user afterwards.
  const house=[[.2,.54],[.5,.26],[.8,.54],[.73,.54],[.73,.81],[.27,.81],[.27,.54],[.73,.54]];
  const count=42;
  try{
    for(let i=0;i<=count;i++){
      const j=Math.min(6,Math.floor(i/6)), f=i/6-j;
      let [x,y]=house[j].map((v,k)=>v+(house[j+1][k]-v)*f);
      if(round){
        const angle=i*Math.PI/7;
        x=.5+.007*i*Math.cos(angle);
        y=.54+.006*i*Math.sin(angle);
      }
      send(i?"move":"down",Math.round(x*width),Math.round(y*height));
      yield .03;
    }
  }finally{send("up",0,0);}
}

const shellCommands={ibmpcxt:"dir",deskpro:"dir",ibmpcat:"dir",linux:"pwd",rpi4:"ls",
  athlon64:"uname -m",m1:"uname -m",macosx:"pwd",steamdeck:"uname -a",deckoled:"uname -a"};
const paint=["alto","mac128","tabletpc","win1","win3","pentium","win95","winxp","win10","win11"];
const pocket={gridpad:"sketch",simon:"sketch",ipad:"sketch",ipadpro:"sketch",newton:"sketch",
  palm:"calc",nokia9000:"calc",iphone:"camera",htcdream:"camera",iphone18:"music"};

export function example({id,kind},os,en){
  const T=(tr,eng)=>en?eng:tr;
  const key=key=>os.key({key});
  const s=os.state;
  let alternate=false;
  if(kind==="konsol")return {
    label:T("Oyunu başlat","Start game"),
    tip:T("Oyun başlayınca yön vermek için ekranda sürükle. Ortaya dokunarak eylemi dene.",
      "Drag on the game screen to steer. Tap the centre for action."),
    *run(){
      yield ()=>["title","dash","game"].includes(os.phase);
      os.play();
    },
  };
  if(id==="altair")return {
    label:"EXAMINE",
    tip:T("Anahtarlardan adres seç. EXAMINE ile belleği ışıklardan oku.","Set an address on the switches. EXAMINE reads it into the lamps."),
    *run(){os.action("exam");yield .85;os.action("examnext");},
  };
  if(id==="dynatac")return {
    label:T("Örnek arama","Call"),
    tip:T("Numarayı ve konuşma süresini izle. Kırmızı END tuşuyla kapat.","Watch the number and talk time. Press the red END key to hang up."),
    *run(){yield ()=>s.started;key("END");key("END");for(const digit of "5551234"){key(digit);yield .2;}key("SND");},
  };
  if(["c64","apple2","pet","trs80","spectrum"].includes(id))return {
    label:"PRINT 6*7",
    tip:T("BASIC çarpımı ekrana yazar. Başka bir işlem yazıp Enter’a bas.","BASIC prints the product. Type another calculation and press Enter."),
    *run(){
      if(id==="trs80"||id==="spectrum"){
        yield 1.4;
        if(!s.started)key("Enter");
      }
      yield ()=>id==="c64"||id==="pet"?os.ready:s.started;
      // Replaying midway must never submit a user's unfinished command.
      const line=()=>id==="spectrum"?os.edit:os.buf;
      if(line()||os.basic.running||os.inputCb)return;
      let typed="";
      try{
        for(const ch of "PRINT 6*7"){key(ch);typed+=ch;yield .1;}
        key("Enter");
        typed="";
      }finally{
        if(typed&&line()===typed)for(let i=0;i<typed.length;i++)key("Backspace");
      }
    },
  };
  const app=pocket[id];
  if(app){
    const [label,tip]={
      sketch:[T("Çiz","Draw"),T("Çizgiyi izle. Parmağınla şekle bir şeyler ekle.","Follow the stroke. Add details with your finger.")],
      calc:["7 × 8",T("İşlem tuşlarını izle. C ile temizleyip başka sayılar dene.","Watch the calculation. Tap C and try your own numbers.")],
      camera:[T("Fotoğraf çek","Take photo"),T("Beyaz düğmeye dokunup hareketi dondur. Görüntü simülasyondur.","Tap the shutter to freeze the scene. This is a simulated view.")],
      music:[T("Melodi çal","Play tune"),T("Tuşlara dokunarak kendi melodini çal.","Tap the keys to play your own tune.")],
    }[app];
    return {label,tip,*run(){
      yield ()=>os.phase==="home"||os.phase==="lock";
      if(os.phase==="lock"){os.unlock();yield .38;}
      if(os.appName!==app)os.open(app);
      const pen=os.app;
      yield .35;
      if(app==="sketch"){
        alternate=!alternate;
        yield* stroke(os.LW,os.LH,(t,x,y)=>pen[t==="down"?"tap":t](x,y),!alternate);
      }else if(app==="calc"){
        for(const k of "C7×8="){pen.press(k);yield .46;}
      }else if(app==="camera"){
        yield .5;
        pen.tap(os.LW/2,os.LH*.9);
      }else for(const i of [1,3,5,3,2,1]){pen.tap(os.LW*i/8);yield .3;}
    }};
  }
  const command=shellCommands[id];
  if(command)return {
    label:command,
    tip:command==="dir"||command==="ls"?T("Komut dosyaları listeler. Bir dizin seçip cd ile içine gir.","The command lists files. Use cd to enter a directory."):
      command==="pwd"?T("pwd bulunduğun dizini yazar. ls ile içeriğini gör.","pwd prints your location. Use ls to list files."):
      T("Sistem bilgisini oku. pwd ile bulunduğun dizini gör.","Read the system information. Try pwd to see your location."),
    *run(){
      if(os.switchTo){yield ()=>os.state.started||os.state.desktop;os.switchTo("desk");}
      const desk=os.desk||os;
      yield ()=>desk.phase==="desktop"||desk.phase==="text"&&desk.term;
      if(desk.phase==="desktop"){desk.open("term");yield .45;}
      if(!desk.term?.line&&!desk.term?.busy)desk.typeLine(command);
    },
  };
  const task=paint.includes(id)?"paint":{amiga:"ball",atarist:"piano",core:"taskmgr",pantherlake:"taskmgr",copilotpc:"assistant"}[id];
  if(!task)throw Error("Missing practice example: "+id);
  const [label,tip]={
    paint:[T("Çiz","Draw"),T("Çizimin nasıl oluştuğunu izle. Kalemi sürükleyip sen de çiz.","Watch the drawing, then drag the pen to add your own strokes.")],
    ball:[T("Topu oynat","Bounce"),T("Topun gölgesini izle. Başlık çubuğundan pencereyi sürükle.","Watch the shadow. Drag the window by its title bar.")],
    piano:[T("Melodi çal","Play tune"),T("Piyano tuşlarına dokun veya A S D F ile çal.","Tap the piano keys or play with A S D F.")],
    taskmgr:[T("İşlemciyi izle","Show CPU"),T("Her grafik bir çekirdeği gösterir. Pencereyi sürükleyerek masaüstünü keşfet.","Each graph shows a core. Drag the window to explore the desktop.")],
    assistant:[T("Asistanı aç","Assistant"),T("Yerel asistanı dene. Bir soru yazıp Enter’a bas.","Try the local assistant. Enter a question and press Return.")],
  }[task];
  let win;
  return {label,tip,*run(){
    if(id==="amiga"||id==="mac128"){
      yield ()=>["pre","splash","desktop"].includes(os.phase);
      if(os.phase==="pre"){
        yield .8;
        os.action("disk");
        if(id==="amiga"){yield 2.3;os.action("disk");}
      }
    }
    yield ()=>os.phase==="desktop"||os.phase==="text"&&os.term;
    if(os.phase==="text"){os.typeLine("win");yield ()=>os.phase==="desktop";}
    if(win&&os.wins().includes(win))os.showWindow(win);
    else win=os.open(task);
    yield .32;
    const w=win;
    if(task==="paint"){
      alternate=!alternate;
      yield* stroke(w.w-10,w.h-30,(t,x,y)=>w.inst.pointer(t,x,y,w.w,w.h),!alternate);
    }else if(task==="piano"){
      for(const k of "adgfda"){w.inst.key({key:k});yield .28;}
    }else if(task==="assistant"){
      for(const k of "merhaba"){w.inst.key({key:k});yield .1;}
      w.inst.key({key:"Enter"});
    }
  }};
}
