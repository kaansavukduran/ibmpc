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
  }
};

export function mediaName(p,en){
  if(p.disc)return p.disc;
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
