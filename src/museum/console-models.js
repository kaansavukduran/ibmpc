// Launch year in the first market. These are teaching profiles, not ROM
// targets. Keep display facts free of Three.js so the timeline stays light.
export const systems = {
  megadrive: {
    year:1988,name:"Mega Drive / Genesis",ref:"Sega_Genesis",color:0x24232b,shape:[28,6.5,21],
    cpu:"Motorola 68000",video:"VDP",ram:"64 KB",media:"cart",save:"cartridge",pad:"three",
    detail:["68000 oyun mantığını yürütür. Z80 ses işlerini üstlenebilir. Örnekte pil destekli bir kartuş kullanılıyor.",
      "The 68000 runs game logic. A Z80 can handle sound. This example uses a battery-backed cartridge."],
    games:["yaris","kosucu"]
  },
  snes: {
    year:1990,name:"Super Famicom / SNES",ref:"Super_Nintendo_Entertainment_System",color:0xc3c2bf,shape:[20,7,24],
    cpu:"Ricoh 5A22",video:"PPU1 + PPU2",ram:"128 KB",media:"cart",save:"cartridge",pad:"four",
    detail:["İki görüntü işlemcisi arka plan ve hareketli nesneleri birleştirir. Ses alt sisteminin ayrı belleği vardır.",
      "Two picture processors combine backgrounds and sprites. The audio subsystem has its own memory."],
    games:["kosucu","labirent"]
  },
  saturn: {
    year:1994,name:"Sega Saturn",ref:"Sega_Saturn",color:0x38383a,shape:[26,8,23],
    cpu:"2 × SH-2",video:"VDP1 + VDP2",ram:"2 MB",media:"disc",disc:"CD-ROM",save:"internal",store:"32 KB · SRAM",pad:"six",
    detail:["VDP1 nesneleri çizer, VDP2 arka planları birleştirir. CD salt okunur. Kayıt için pilli dahili RAM kullanılır.",
      "VDP1 draws objects and VDP2 composites backgrounds. The CD is read-only. Battery-backed internal RAM holds saves."],
    games:["yaris","labirent"]
  },
  n64: {
    year:1996,name:"Nintendo 64",ref:"Nintendo_64",color:0x41414b,shape:[26,7,19],
    cpu:"VR4300",video:"RCP",ram:"4 MB RDRAM",media:"cart",save:"cartridge",pad:"n64",
    detail:["RCP görüntü ve ses işlerini paylaşır. Bu örnek EEPROM içeren kartuşu temsil eder. Bazı oyunlar Controller Pak kullanır.",
      "The RCP processes graphics and sound. This example represents an EEPROM cartridge. Some titles use a Controller Pak."],
    games:["labirent","yaris"]
  },
  dreamcast: {
    year:1998,name:"Dreamcast",ref:"Dreamcast",color:0xd6d2cc,shape:[20,7.5,20],
    cpu:"Hitachi SH-4",video:"PowerVR2",ram:"16 MB",media:"disc",disc:"GD-ROM",save:"memcard",store:"VMU",pad:"modern",
    detail:["GD-ROM oyun verisini taşır. VMU gerçek cihazda kumandaya takılır. Kesitte kayıt yolunu göstermek için kartın yanında durur.",
      "GD-ROM carries the game. The VMU fits in the real controller. It sits beside the board here to illustrate the save path."],
    games:["yaris","kosucu"]
  },
  gba: {
    year:2001,name:"Game Boy Advance",ref:"Game_Boy_Advance",color:0x574b9c,shape:[14.5,8.2,2.5],hand:"landscape",
    cpu:"ARM7TDMI",video:"LCD",ram:"32 + 256 KB",media:"cart",save:"cartridge",power:"2 × AA",
    detail:["Yatay gövdede iki AA pil kullanılır. Kayıt donanımı kartuşa göre değişir. Örnekte kalıcı bellekli kartuş seçildi.",
      "Two AA cells power the landscape handheld. Save hardware varies by cartridge. This example uses persistent cartridge memory."],
    games:["kosucu","labirent"]
  },
  gamecube: {
    year:2001,name:"GameCube",ref:"GameCube",color:0x514693,shape:[15,11,16],
    cpu:"Gekko",video:"Flipper",ram:"24 MB 1T-SRAM",media:"disc",disc:"8 cm optical",save:"memcard",store:"Memory Card",pad:"modern",
    detail:["Üst kapaktan 8 cm optik disk takılır. Ön yüzdeki çıkarılabilir bellek kartı kayıtları taşır.",
      "An 8 cm optical disc loads from the top. A removable front memory card holds saves."],
    games:["labirent","yaris"]
  },
  nds: {
    year:2004,name:"Nintendo DS",ref:"Nintendo_DS",color:0xb2b7c0,shape:[14.8,16,2.2],hand:"dual",
    cpu:"ARM9 + ARM7",video:"2 × LCD",ram:"4 MB",media:"cart",save:"cartridge",power:"Li-ion",
    detail:["İki ekranlı gövdenin üstünde demo, altında dokunmatik yön alanı var. Karttaki kalıcı bellek kayıtları tutar.",
      "The upper display runs the demo. The lower touch panel provides directional controls. Saves use memory on the game card."],
    games:["labirent","kosucu"]
  },
  psp: {
    year:2004,name:"PSP-1000",ref:"PlayStation_Portable",color:0x202228,shape:[17,7.5,2.4],hand:"landscape",
    cpu:"Allegrex",video:"LCD",ram:"32 MB",media:"disc",disc:"UMD",save:"memcard",store:"Memory Stick Duo",power:"Li-ion",
    detail:["Koruyucu kabı içindeki UMD optik disktir. Kayıt Memory Stick Duo’ya gider. Kart olmadan disk okunabilir.",
      "The UMD contains an optical disc in a shell. Saves go to a Memory Stick Duo. The disc remains readable without the card."],
    games:["yaris","labirent"]
  },
  xbox360: {
    year:2005,name:"Xbox 360 Premium",ref:"Xbox_360",color:0xe0e0d7,shape:[31,8,25],
    cpu:"Xenon",video:"Xenos",ram:"512 MB GDDR3",media:"disc",disc:"DVD",save:"internal",store:"20 GB HDD",pad:"modern",
    detail:["Üç çekirdekli PowerPC ile ayrı grafik yongası ortak belleğe erişir. Bu Premium örneğinde kayıt çıkarılabilen sabit diske gider.",
      "A three-core PowerPC and a separate GPU share memory. This Premium configuration saves to a removable hard drive."],
    games:["yaris","raket"]
  },
  ps3: {
    year:2006,name:"PlayStation 3 · 60 GB",ref:"PlayStation_3",color:0x171719,shape:[32,9.8,27],
    cpu:"Cell BE",video:"RSX",ram:"256 MB XDR + 256 MB GDDR3",media:"disc",disc:"Blu-ray",save:"internal",store:"60 GB HDD",pad:"modern",
    detail:["Cell ana belleği, RSX ise kendi görüntü belleğini kullanır. Blu-ray’den okunan oyunun kaydı değiştirilebilir SATA diske yazılır.",
      "Cell uses main memory while RSX has its own video memory. The Blu-ray game saves to a replaceable SATA disk."],
    games:["kosucu","yaris"]
  },
  wii: {
    year:2006,name:"Wii · RVL-001",ref:"Wii",color:0xeae9e4,shape:[21.5,4.4,15.7],
    cpu:"Broadway",video:"Hollywood",ram:"24 MB + 64 MB",media:"disc",disc:"Wii Disc",save:"internal",store:"512 MB NAND",pad:"remote",
    detail:["Diskten okunan oyun dahili flaşa kaydeder. Örnekte kumandayı yatay tutup yön tuşlarıyla oyna. Hareket algılama modellenmedi.",
      "Disc games save to built-in flash. Hold the remote sideways and use its D-pad here. Motion sensing is omitted."],
    games:["raket","kosucu"]
  },
  n3ds: {
    year:2011,name:"Nintendo 3DS",ref:"Nintendo_3DS",color:0x227580,shape:[14,16,2.2],hand:"dual",
    cpu:"ARM11 + ARM9",video:"PICA200",ram:"128 MB",media:"cart",card:"3DS Game Card",save:"cartridge",power:"Li-ion",
    detail:["Üst ekranın stereoskopik katmanı burada düz gösteriliyor. Alt dokunmatik yüzey yön verir. Örnek oyun kartı kayıt belleğini de taşır.",
      "The stereoscopic upper panel is shown in 2D. The lower touch panel steers. This example game card also holds the save."],
    games:["labirent","yaris"]
  },
  vita: {
    year:2011,name:"PlayStation Vita · PCH-1000",ref:"PlayStation_Vita",color:0x242427,shape:[18.2,8.4,2.1],hand:"landscape",
    cpu:"Cortex-A9",video:"SGX543MP4+",ram:"512 MB + 128 MB VRAM",media:"cart",card:"PS Vita Card",save:"memcard",store:"PS Vita Memory Card",power:"Li-ion",
    detail:["OLED ekranlı ilk modelde oyun kartı ve bellek kartı ayrı yuvalara girer. Bu örnekte kaydı bellek kartı gerektiren bir oyun var.",
      "The OLED launch model has separate game and memory card slots. This demo represents a title that needs a memory card to save."],
    games:["kosucu","yaris"]
  },
  wiiu: {
    year:2012,name:"Wii U Deluxe",ref:"Wii_U",color:0x202022,shape:[26.8,4.6,17.2],
    cpu:"Espresso",video:"Latte",ram:"2 GB DDR3",media:"disc",disc:"Wii U Disc",save:"internal",store:"32 GB NAND",pad:"modern",
    detail:["Konsol görüntüyü TV’ye ve GamePad ekranına gönderebilir. Örnekte tek TV çıkışı, sadeleştirilmiş tuşlar ve dahili depolama var.",
      "The console can send images to a TV and the GamePad. This example uses one TV output, simplified controls and built-in storage."],
    games:["labirent","raket"]
  },
  xboxone: {
    year:2013,name:"Xbox One · 500 GB",ref:"Xbox_One",color:0x303130,shape:[33,8,27],
    cpu:"AMD Jaguar",video:"GCN",apu:true,ram:"8 GB DDR3 + 32 MB ESRAM",media:"disc",disc:"Blu-ray",save:"internal",store:"500 GB HDD",pad:"modern",
    detail:["CPU ile grafik aynı yongada. Oyun sabit diske kurulur. Diskli sürümde başlatırken lisans için Blu-ray gerekir. Bulut eşitlemesi modellenmedi.",
      "CPU and graphics share a chip. The game installs to disk. The optical edition checks the Blu-ray for its licence at launch. Cloud sync is omitted."],
    games:["yaris","labirent"]
  },
  ps5disc: {
    year:2020,name:"PlayStation 5 · UHD Blu-ray",ref:"PlayStation_5",color:0xe7e7eb,shape:[39,10.4,26],
    cpu:"AMD Zen 2",video:"RDNA 2",apu:true,ram:"16 GB GDDR6",media:"disc",disc:"UHD Blu-ray",save:"internal",store:"825 GB SSD",pad:"modern",
    detail:["İlk diskli modelde oyun SSD’ye kurulur. Disk açılışta lisansı doğrular. Rekor dahili SSD’de kalır. Genişleme için ayrı bir M.2 yuvası vardır.",
      "The launch disc model installs to SSD. The disc proves ownership at launch. Saves remain on the internal SSD. A separate M.2 slot allows expansion."],
    games:["kosucu","yaris"]
  },
  seriesx: {
    year:2020,name:"Xbox Series X · 1 TB",ref:"Xbox_Series_X_and_Series_S",color:0x252622,shape:[30,15,16],
    cpu:"AMD Zen 2",video:"RDNA 2",apu:true,ram:"16 GB GDDR6",media:"disc",disc:"UHD Blu-ray",save:"internal",store:"1 TB SSD",pad:"modern",
    detail:["Yatay gösterilen ilk Series X’te optik sürücü lisansı okur. Kurulu oyun SSD’den yüklenir. Kapasite özel bir genişleme kartıyla artırılabilir.",
      "Shown on its side, the original Series X checks the disc licence. Installed data loads from SSD. A dedicated card can expand storage."],
    games:["yaris","labirent"]
  },
  seriess: {
    year:2020,name:"Xbox Series S · 512 GB",ref:"Xbox_Series_X_and_Series_S",color:0xe5e4e0,shape:[27.5,6.5,15.1],
    cpu:"AMD Zen 2",video:"RDNA 2",apu:true,ram:"10 GB GDDR6",media:"digital",save:"internal",store:"512 GB SSD",pad:"modern",
    detail:["İlk Series S’te optik sürücü yok. İndirilen oyun ve kayıt aynı SSD’de. Genişleme kartı ek alan sağlar. Çevrim içi hizmetler modellenmedi.",
      "The launch Series S has no optical drive. Download and save share an SSD. An expansion card provides more space. Online services are omitted."],
    games:["yaris","labirent"]
  },
};

export function mediaName(p,en){
  if(p.disc||p.card)return p.disc||p.card;
  if(p.media==="digital")return en?"Digital":"Dijital";
  return en?"Game cartridge":"Oyun kartuşu";
}
export function saveName(p,en){
  return p.store || (en?"Cartridge memory":"Kartuş belleği");
}
export function consoleText(p,en){
  return {story:p.detail[en?1:0],specs:[p.cpu+" · "+p.video,p.ram,mediaName(p,en)+" → "+saveName(p,en)]};
}
export const consoleCards=Object.entries(systems).map(([id,p])=>({
  id,name:p.name,year:p.year,kind:"konsol",verified:false,
  sources:[[p.name,"https://en.wikipedia.org/wiki/"+p.ref]],...consoleText(p,false)
}));
