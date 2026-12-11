// Directed paths between existing tour IDs. The path describes the signal
// being followed, not the full electrical connectivity of a bidirectional bus.
const isa=[
  ["bios","cpu","ROM başlangıç vektörü → işlemci","ROM reset vector → processor"],
  ["cpu","ram","Adres ve veri yolları → DIP bellek","Address and data buses → DIP memory"],
  ["cpu","gpu","Genişleme yuvası → görüntü kartı","Expansion slot → video adapter"],
  ["psu","hdd","Sürücü güç bağlantısı → disk motoru","Drive supply → disk motor"],
];
const simm=(width,slot)=>[
  isa[0],
  ["cpu","ram",width+" bit → SIMM grubu",width+" bits → SIMM bank"],
  ["cpu","gpu",slot+" → görüntü kartı",slot+" → display adapter"],
  isa[3],
];
export const connections={
  win1:isa,win3:simm(32,"ISA"),linux:simm(32,"ISA"),pentium:simm(64,"PCI"),win95:simm(64,"PCI"),
  ibmpcxt:isa,deskpro:isa,ibmpcat:isa,
  pdp8:[
    ["input","core","Anahtarlardaki sözcük çekirdek belleğe yazılır.","The switch word is deposited into core memory."],
    ["core","output","TAD bağ bitini, DCA bellek sözcüğünü belirler.","TAD sets the link and DCA writes the memory word."],
  ],
  i4004:[
    ["input","core","ROM’dan gelen komut baytı iki yarım baytta taşınır.","A ROM instruction byte travels in two nibbles."],
    ["core","output","Ders lambaları elde bitini ve dört bitlik sonucu gösterir.","The teaching lamps expose carry and a four-bit result."],
  ],
  alto:[
    ["hdd","cpu","Diablo disk paketi → mikrokodlu işlemci","Diablo disk pack → microcoded processor"],
    ["cpu","ram","TTL mantığı → 16 bitlik bellek sözcükleri","TTL logic → 16-bit memory words"],
    ["ram","gpu","Bit eşlem → dikey ekran. Burada GPU kimliği görüntü işlevini temsil eder.","Bitmap → portrait display. The GPU ID denotes display logic here."],
  ],
  altair:[
    ["fp","bus","DEPOSIT anahtarı → S-100 yazma çevrimi","DEPOSIT switch → S-100 write cycle"],
    ["bus","ram","Adres ve veri hatları → bellek kartı","Address and data lines → memory board"],
    ["ram","cpu","S-100 üzerinden komut baytı → Intel 8080","Instruction byte via S-100 → Intel 8080"],
    ["cpu","fp","Adres ve veri yolu durumu → ön panel ışıkları","Address and data bus state → panel lights"],
  ],
  apple2:[
    ["cpu","slots","6502 adres ve veri yolları → genişleme yuvaları","6502 address and data buses → expansion slots"],
    ["slots","diskcard","6. yuva → Disk II denetleyicisi","Slot 6 → Disk II controller"],
    ["diskcard","ram","6502’nin çözümlediği disk verisi → RAM","Disk data decoded by the 6502 → RAM"],
    ["rom","cpu","Başlangıç vektörü → 6502","Reset vector → 6502"],
    ["cpu","speaker","C030 adresine erişim → hoparlör durum değişimi","Access to C030 → speaker toggle"],
  ],
  pet:[
    ["pia","cpu","Klavye matrisi ve kaset okuma hattı → 6502","Keyboard matrix and cassette read line → 6502"],
    ["rom","cpu","BASIC ve sistem komutları → 6502","BASIC and system instructions → 6502"],
    ["cpu","vram","Karakter kodu → ekran RAM’i","Character code → screen RAM"],
    ["cpu","ram","BASIC satırları ve değişkenler → kullanıcı belleği","BASIC lines and variables → user memory"],
  ],
  trs80:[
    ["kbd","cpu","Bellek adresli klavye matrisi → Z80","Memory-mapped keyboard matrix → Z80"],
    ["rom","cpu","Level II BASIC → Z80","Level II BASIC → Z80"],
    ["cpu","vram","Z80 → 64 × 16 karakterlik ekran belleği","Z80 → 64 × 16 character display memory"],
    ["vram","chargen","Karakter kodu → nokta deseni","Character code → dot pattern"],
  ],
  c64:[
    ["cpu","sid","D400–D41C yazmaçları → SID ses sentezi","D400–D41C registers → SID sound synthesis"],
    ["cpu","vic","D000–D02E yazmaçları → VIC-II görüntü denetimi","D000–D02E registers → VIC-II video control"],
    ["ram","vic","Ekran kodları ve hareketli nesne verileri → VIC-II","Screen codes and sprite data → VIC-II"],
    ["cia","drive","CIA 2 üzerinden IEC seri hatları → 1541","IEC serial lines via CIA 2 → 1541"],
  ],
  spectrum:[
    ["jacks","ula","Kaset EAR sinyali → ULA girişi","Cassette EAR signal → ULA input"],
    ["ula","cpu","FE kapısının 6. biti → Z80","Bit 6 of port FE → Z80"],
    ["cpu","ram","Z80 → alt 16 KB içinde görüntü belleği","Z80 → display file in the lower 16 KB"],
    ["ram","ula","Piksel ve renk bilgisi → ULA","Pixels and attributes → ULA"],
    ["ula","modulator","Video devresi üzerinden görüntü → UHF çıkışı","Image through video circuitry → UHF output"],
  ],
};

export function linksFor(id,part,stops,lang){
  return (connections[id]??[]).filter(([from])=>from===part).map(([,to,tr,en])=>({
    index:stops.findIndex(s=>s.part===to),label:lang==="en"?en:tr,
  })).filter(link=>link.index>=0);
}
