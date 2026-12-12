// Museum-made games only. No BIOS dumps, vendor artwork or third-party ROMs.
import { consoleDevice,buildHandConsole,box,cyl,mat,tag } from "./console.js";
import { systems,mediaName,saveName } from "../console-models.js";
import { lang } from "../i18n.js";

const T=(tr,en)=>lang==="en"?en:tr;
function home(p){
  const [w,h,d]=p.shape;
  const small=w<18,rom=p.media==="cart";
  const parts=[
    {id:"cpu",label:p.cpu,x:-w*.3,z:d*.17,s:small?1.8:2.5},
    {id:"gpu",label:p.video,x:-w*.07,z:d*.24,s:small?1.8:2.3},
    {id:"ram",label:p.ram,x:w*.12,z:d*.26,s:1.65}
  ];
  if(p.apu)parts.splice(1,1);
  if(rom)parts.push({id:"cart",kind:"cart",label:p.name.split(" ")[0],x:0,z:-d*.22,s:w*.42,h:h*.92,color:0x353843});
  else if(p.media==="disc")parts.push({id:"disc",kind:"disc",x:0,z:p.year<2005 ? -d*.13 : d<18 ? 0 : -d*.1,s:small?4:6});
  if(p.store)parts.push({id:p.save==="memcard"?"memcard":"storage",kind:"box",x:w*.32,z:d*.21,s:small?1.85:2.55,h:.6,d:2.25,color:0x414952});
  return {w,h,d,color:p.color,parts,reset:true,r:1,extra(con,items,lid){
    if(p.media==="disc"){
      if(p.year<2005)lid.add(cyl(small?4.8:6.7,.18,mat(p.color,.5),48,0,h+.09,-d*.1));
      else lid.add(box(12.5,.3,.09,mat(0x0d0e10,.6),-w*.1,h*.62,d/2+.045));
    }
    if(p.apu)lid.add(cyl(4,.12,mat(0x272a30,.5),40,-w*.21,h+.06,0));
    for(let i=0;i<7;i++)lid.add(box(.24,.07,2.15,mat(0x1c1d22,.7),w*.22+i*.41,h+.035,d*.32,.025));
  }};
}
function handheld(p){
  const [w,h,d]=p.shape, dual=p.hand==="dual",umd=p.disc==="UMD";
  const parts=[
    {id:"cpu",label:p.cpu,x:-w*.29,y:h*.63,s:1.6},
    {id:"ram",label:p.ram,x:w*.28,y:h*.62,s:1.25},
    {id:"battery",kind:"box",x:-w*.31,y:h*.28,s:3.4,h:1.65,color:0x3c3c42}
  ];
  if(umd){
    parts.push({id:"disc",kind:"box",x:0,y:h*.53,s:6.4,h:5.6,color:0xb7b8ba},
      {id:"memcard",kind:"box",x:w*.3,y:h*.25,s:2.55,h:1.1,color:0x26314e});
  }else parts.push({id:"cart",kind:"cart",x:0,y:h*(dual ? .85 : .74),s:dual?3.3:5.1,h:dual?3.4:3.2,color:0x37373c});
  if(!umd&&p.save==="memcard")parts.push({id:"memcard",kind:"box",x:w*.3,y:h*.25,s:2.55,h:1.1,color:0x26314e});
  const wide=umd || p.card==="PS Vita Card";
  return {w,h,d,parts,sw:wide?9.5:6.2,sh:wide?5.35:dual?4.65:4.15,sy:h*(dual ? .76 : .53),
    layout:p.hand,bezel:.64,u:.5,r:.65,color:p.color,lean:.23};
}

export function forSystem(id){
  const p=systems[id],en=lang==="en",hand=!!p.hand,disc=p.media==="disc";
  const media=mediaName(p,en),save=saveName(p,en);
  const body=hand?handheld(p):home(p);
  const saveKey=p.save==="memcard"?"memcard":p.save==="internal"?"storage":"cart";
  const record=T("Rekor burada tutulur. Kayıt ortamı yokken yazma işlemi başarısız olur.",
    "This holds the best score. A write fails when the save medium is absent.");
  const tour={
    cpu:{name:p.apu?p.cpu+" + "+p.video:p.cpu,t:p.detail[en?1:0]},
    ram:{name:p.ram,t:T("Ana bellek oyun sırasında değişen veriyi tutar. Güç kesilince içerik silinir.",
      "Main memory holds changing game data. Its contents disappear on power loss.")},
    gpu:{name:p.video,t:T("Görüntü verisini işler ve ekran çıkışına yollar.","Processes graphics and sends a picture to the display.")},
    battery:{name:p.power,t:T("Elde kullanım için güç sağlar. Kayıt ortamı ayrı bir parçadır.",
      "Supplies handheld power. Game saves use a separate medium.")},
    cart:{name:media,t:T("Oyun kodu buradan okunur. Kayıt ortamı ayrı.","Game code is read here. Saves use a separate card.")},
    disc:{name:media,t:p.apu?p.detail[en?1:0]:T("Oyun bu ortamdan okunur. Kayıt için ","Games are read from this medium. Save target · ")+save+"."},
    [saveKey]:{name:saveKey==="cart"?media+" · "+save:save,t:saveKey==="cart"?T("Kart oyun kodunu ve ayrı kayıt belleğini taşır.","The card carries game code and separate save memory."):record}
  };
  const name=p.name,first=p.games[0];
  const learn={
    title:T("Oyun verisi ve kayıt","Game data and saves"),
    steps:[
      {t:T("Bir demo aç. Verinin okunduğu ortam ","Start a demo. Source · ")+media+".",
        check:S=>S.inGame,doIt:os=>os.play(first)},
      {t:T("Oyunu yeni rekorla bitir. Kaydın gittiği yer ","Finish with a new record. Save target · ")+save+".",
        check:S=>S.saved,doIt:os=>os.finishDemo(first),why:p.detail[en?1:0]}
    ]
  };
  const look={bg:"#0d1723",fg:"#fff5d9",a:"#ffcb69",b:"#51d1b9",c:"#ff7069",sky:"#5e92ae",ground:"#385640",road:"#5a5660"};
  const hd=!hand&&p.year>=2005;
  const size=hand?[body.sw,body.sh]:hd?[36,20.25]:[28,21];
  const os={fs:10,install:p.apu,media:p.media,save:p.save,games:p.games,look,bootMs:700,
    noMediaText:media+T(" takılı değil"," missing"),loadMs:p.apu?650:disc?1600:0,
    loadText:(p.apu?save:media)+T(" okunuyor…"," loading…"),
    boot(g,w,h){
      g.fillStyle=look.bg;g.fillRect(0,0,w,h);g.fillStyle=look.a;
      g.textAlign="center";g.font="bold 16px monospace";g.fillText(name,w/2,h/2,w*.93);
      g.font="11px monospace";g.fillStyle=look.fg;g.fillText(media+" → "+save,w/2,h*.68,w*.93);
      g.textAlign="left";
    }};
  if(disc||p.media==="digital")os.dash={bg:["#233441","#111923"],accent:look.a,tile:.17,font:"Arial",hue:176,
    apps:[{id:"saves",name:T("Kayıtlar","Saves"),icon:"▤",desc:save}]};
  return {default:consoleDevice({
    ...(hand?{build:buildHandConsole,minDistance:7,spotBase:[18,8],
      views:{genel:{pos:[14,16,25],target:[0,body.h/2,0]},ekran:{pos:[0,body.h/2+5,17],target:[0,body.h/2,0]}}}:{}),
    body,screen:{lw:hd||hand&&p.store?384:320,lh:hd||hand&&p.store?216:hand&&p.hand!=="dual"?214:240,scale:2,size},
    pad:p.pad,padColor:p.color,padPos:[13,22],tv:hd?"flat":"crt",os,tour,lessons:[learn],
    simNote:"Öğretici kesit ve özgün mini oyunlar. Kasa, kontrolcü, medya konumları ve süreler temsili. ROM emülasyonu yok. Rekor bu tarayıcıda saklanır.",
    simNoteEn:"Teaching cutaway with original mini-games. Enclosure, controller, media positions and timings are illustrative. No ROM emulation. Scores stay in this browser."
  })};
}
