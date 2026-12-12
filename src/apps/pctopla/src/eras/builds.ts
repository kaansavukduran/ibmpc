// Reference combinations for the timeline. Isolated from the priced parts
// database and the benchmark. Named systems illustrate one configuration.
import { legacy, type PeriodBuild } from "../data/period";
import type { L } from "../data/schema";

export const l=(tr:string,en:string):L=>({tr,en});
export interface Station {
  id:string;
  label:L;
  fit:string;
  other:string;
  hint:L;
  part?:string;
}
export interface Profile {
  id:string;
  era:string;
  year:number;
  board:string;
  cpu:string;
  role?:PeriodBuild["role"];
  stations:Station[];
  reference:string;
  url:string;
}
export const station=(id:string,label:L,fit:string,other:string,hint:L,part?:string):Station=>
  ({id,label,fit,other,hint,part});

const cpu=l("İşlemci","Processor"),ram=l("Bellek","Memory"),gpu=l("Görüntü","Graphics");
const ide=[
  station("disk",l("Ortak IDE kanalı","Shared IDE channel"),"40 pin IDE","7 pin SATA",
    l("İki sürücüyü tek şerit kabloya bağla. Kırmızı çizgi pin 1’e gelir.","Use a single ribbon for two drives. The stripe marks pin 1."),"board-old"),
  station("jumper",l("Disk ve CD atlama teli","Disk and CD jumpers"),"HDD Master + CD Slave","HDD Master + CD Master",
    l("Aynı kanalda iki aygıt aynı rolü kullanamaz. Disk ana, CD ikinci aygıt olsun.","Devices sharing a channel need different roles. Use the disk as master and the CD as slave."),"board-old")
];
const atx=station("power",l("Anakart gücü","Board power"),"ATX 20","AT P8 + P9",
  l("Bu kart tek 20 pinli ATX fişi kullanır. AT’nin iki ayrı fişi uymaz.","This board takes a single 20-pin ATX connector. The pair of AT plugs is incompatible."),"power-old");
const sdram=station("ram",ram,"168 pin SDRAM","184 pin DDR",
  l("Bu SDRAM yuvası iki çentiklidir. DDR modülü oturmaz.","This SDRAM slot is keyed for two notches. DDR will not fit."),"board-old");
const agp=station("gpu",gpu,"AGP 2× · 3.3 V","PCIe ×16",
  l("440BX kartındaki AGP yuvasına aynı gerilimde bir kart tak.","Match the card to the 440BX board’s AGP voltage."),"board-old");
const start=station("front",l("Ön panel","Front panel"),"PWR_SW","HDD_LED",
  l("ATX’te güç düğmesi anakarttaki anahtar girişine gider. Disk ışığı açma sinyali vermez.","The ATX switch goes to the board’s switch input. The disk LED cannot start it."),"power-old");
export const profiles:Profile[]=[
  {id:"s7",era:"1995",year:1997,board:"430TX · Socket 7 · ATX",cpu:"Pentium MMX 200",
    reference:"Intel 430TX PCIset",url:"https://en.wikipedia.org/wiki/List_of_Intel_chipsets",
    stations:[
      station("cpu",cpu,"Pentium MMX · Socket 7","Pentium II · Slot 1",l("Kare soket pinli işlemci alır. Kartuş için dikey yuva gerekir.","A pin grid fits this square socket. A cartridge needs a vertical slot.")),
      sdram,station("gpu",gpu,"PCI VGA","AGP 2×",l("Bu 430TX kartında AGP yuvası yok.","This 430TX board has no AGP slot.")),...ide,atx,start]},
  {id:"slot1",era:"1995",year:1998,board:"440BX · Slot 1 · ATX",cpu:"Pentium II 350",
    reference:"Intel 440BX",url:"https://en.wikipedia.org/wiki/Intel_440BX",
    stations:[
      station("cpu",cpu,"Pentium II · Slot 1","Pentium MMX · Socket 7",l("Bu kart işlemci kartuşunu dikey olarak alır.","This board takes a vertical processor cartridge.")),
      sdram,agp,...ide,atx,start]},
  {id:"socket-a",era:"1995",year:2003,board:"KT600 / VT8237 · Socket A · ATX",cpu:"Athlon XP 2500+",
    reference:"VIA KT600 / VT8237",url:"https://en.wikipedia.org/wiki/List_of_VIA_chipsets",
    stations:[
      station("cpu",cpu,"Athlon XP · Socket A","Athlon 64 · Socket 754",l("462 pinli Soket A için Athlon XP seç.","Select Athlon XP for the 462-pin Socket A.")),
      station("ram",ram,"184 pin DDR-333","240 pin DDR2",l("DDR2 farklı pin sayısı ve gerilim kullanır.","DDR2 uses a different pin count and voltage.")),
      station("gpu",gpu,"AGP 8×","PCIe ×16",l("Bu KT600 kartında ekran kartı için AGP var.","This KT600 board provides AGP graphics."),"board-old"),
      station("disk",l("VT8237 disk bağlantısı","VT8237 drive link"),"SATA 1.5 Gb/s","M.2 NVMe",
        l("Bu SATA hattı tek disk taşır. IDE master/slave ayarı gerekmez.","This SATA link carries one drive. No IDE master/slave setting is needed."),"hdd"),
      atx,start]},
  ...legacy.map(periodProfile),
];

export function post(p:Profile,parts:Record<string,string>) {
  const issue=p.stations.find(s=>parts[s.id]!==s.fit);
  if(issue) return {issue,output:""};
  const output=[p.board,p.cpu,parts.ram,parts.gpu,parts.disk,parts.jumper,"POST OK"].filter(Boolean).join("\n");
  return {issue:undefined,output};
}

function periodProfile(b:PeriodBuild):Profile{
  const intel=b.socket.startsWith("LGA"), integrated=b.socket.startsWith("FM");
  const part=b.cpu+" · "+b.socket;
  const power=b.watts+" W ATX · 24 + "+b.pins;
  const family=b.chipset==="nForce 570 Ultra"?"NVIDIA nForce":intel?"Intel":"AMD";
  return {id:b.id,era:"2006",year:b.year,board:b.chipset+" · "+b.socket,cpu:b.cpu,role:b.role,
    reference:family+" · "+b.chipset,url:b.source,
    stations:[
      station("cpu",cpu,part,intel?"Athlon 64 X2 · AM2":"Core 2 Duo · LGA775",
        l("Kartın soketi "+b.socket+". İşlemci paketinin oturması ilk koşul.",
          "The socket is "+b.socket+". Match the processor package first.")),
      station("bios",l("BIOS işlemci desteği","Processor support in BIOS"),
        b.chipset+" · "+b.cpu,"BIOS · CPU ID ?",
        l("Soket eşleşse de bu BIOS işlemciyi başlatamıyor. Destek listesinde işlemcisi olan kart sürümünü seç.",
          "The socket fits but this BIOS cannot initialise the CPU. Select a board revision listing this processor.")),
      station("ram",ram,b.gb+" GB "+b.ram,b.gb+" GB "+(b.ram==="DDR2"?"DDR3":"DDR2"),
        l("DDR2 ve DDR3 masaüstü modüllerinde 240 pin bulunur. Çentik ve gerilim farklıdır.",
          "DDR2 and DDR3 desktop DIMMs both have 240 pins. The key and voltage differ.")),
      station("cooler",l("Soğutucu","Cooler"),b.socket+" · CPU_FAN",b.socket+" · HDD_LED",
        l("Soğutucu bağlantısını sokete uydur. Fan hızını CPU_FAN üzerinden izle.",
          "Match the cooler mount to the socket. Monitor fan speed on CPU_FAN.")),
      station("disk",l("Disk ve güç","Drive and power"),b.disk+" · 7 + 15","M.2 NVMe",
        l("SATA için 7 pin veri ve 15 pin güç bağlantısı gerekir. Bu kartta M.2 yok.",
          "SATA uses a 7-pin data lead and 15-pin power. This board has no M.2."),"hdd"),
      station("gpu",gpu,b.gpu+(integrated?" · APU":" · PCIe ×16"),"AGP 8×",
        integrated?l("Bu APU’nun grafik birimi için anakart görüntü çıkışını kullan.",
          "Use the motherboard video output for this APU."):
          l("Kartın uzun ekran yuvası PCIe ×16. AGP kartını kabul etmez.",
            "The long graphics slot takes PCIe ×16 cards. AGP will not fit.")),
      station("power",l("Ana güç ve işlemci gücü","Board and CPU power"),power,b.watts+" W ATX · 24",
        l("Ana güç tek başına yeterli değil. Bu örnek kart işlemci için "+b.pins+" pin ister.",
          "Main power alone is insufficient. This example needs "+b.pins+" pins for CPU power."),"power-old"),
      start]};
}
