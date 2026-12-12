import { cableMap } from "./ibm.js";
// External kit and a concrete observation for each reference configuration.
// Internal parts remain a teaching cutaway. The model is not a service guide.
export const paths={
 odyssey:["RF TV · kart / card","Bir oyun kartı takınca mevcut devrelerin bağlantısı değişir. Kartta çalışan bir program yoktur.","A game card reroutes existing circuitry. It carries no executable program."],
 alto:["Bitmap · Ethernet","Bellekteki bir bit ekranda bir pikseli belirler. Fareyi oynatınca değişen alanı izle.","A memory bit represents a pixel. Follow the area that changes when the mouse moves."],
 altair:["S-100 · 8080","Ön panelden adresi seç, baytı belleğe yaz ve aynı adresten oku. Ekran yerine veri ışıklarını izle.","Select an address on the panel, deposit a byte and examine the same address. Watch the data lamps."],
 apple2:["6502 · Disk II","Disk II sürücüsünü denetleyici kartıyla eşleştir. Açılışta ROM’dan diske geçişi izle.","Match the Disk II drive to its controller. Trace the handoff from ROM to disk."],
 pet:["6502 · IEEE-488","BASIC açılınca bir karakter yaz. Ekran belleği ile karakter deseninin rolünü ayır.","Enter a character in BASIC. Distinguish the screen byte from its glyph pattern."],
 trs80:["Z80 · Level II","Klavye satırı seçildiğinde gelen kodu izle. Ekran belleği ve karakter üreteci birlikte görüntü verir.","Trace the key matrix value. Screen RAM and the character generator work together."],
 atari2600:["VCS · TIA · RF","Kartuş kodunu 6507 okur. TIA görüntüyü satır satır üretir. Kumanda girişini değiştirip sonucu gözle.","The 6507 reads the cartridge. TIA draws one line at a time. Change the controller input to see the result."]
};

const roles={
 cpu:["İşlemci, bellekteki komutları okuyup sonucu geri yazar.","The processor reads instructions and writes the result back."],
 soc:["Yonga içinde işlemci, görüntü ve çevre birimi bağlantıları birleşir.","The chip integrates compute, graphics and peripheral interfaces."],
 ram:["İşlemciyle bellek arasındaki adres ve veri hatlarını izle. Kapasite ve bellek nesli karta bağlıdır.","Trace the address and data buses. Capacity and memory generation depend on the board."],
 gpu:["Görüntü biriminden ekran çıkışına giden yolu takip et.","Follow the display path from graphics logic to the screen."],
 rom:["Açılış komutları karttaki salt okunur bellekte başlar.","Startup instructions reside in read-only memory."],
 bios:["Açılış yazılımı belleği ve önyükleme aygıtlarını hazırlar.","Firmware prepares memory and boot devices."],
 battery:["Pilin bu modelde hangi bölümü beslediğini izle. Pil grubunu açma.","Identify the circuit powered by this battery. Leave the pack sealed."],
 fan:["Hava girişi ile çıkışını izle. Kablo ve kapaklar hava yolunu kapatmamalı.","Follow intake and exhaust. Keep leads and panels clear of the path."],
 psu:["Kapalı güç modülünün yalnız dış bağlantılarını izle. Kutuyu açma.","Trace only external leads of the sealed supply. Keep the enclosure closed."],
 cart:["Kartuşun temas kenarını yuvayla eşleştir. Yönü çentik ve kılavuz belirler.","Match the contact edge to the cartridge slot. Use its key and guide for orientation."],
 disc:["Optik okuyucu ile disk ortamını ayır. Disk biçimi sürücüyle eşleşmeli.","Distinguish media from the reader. The drive must support the disc format."],
 storage:["Kalıcı depolamadan çalışma belleğine hangi verinin aktarıldığını izle.","Follow data from persistent storage into working memory."],
 ssd:["Depolama arayüzünü modelin kartıyla eşleştir. Aynı kapasite uyumluluk anlamına gelmez.","Match the storage interface to the board. Capacity alone cannot establish compatibility."],
 memcard:["Kayıt kartını oyun ortamından ayır. Yuvanın fiziksel biçimini kontrol et.","Distinguish a save card from game media. Check the slot shape."],
 npu:["Sayısal işlemin ana işlemciden hızlandırıcıya ve belleğe gidişini izle.","Trace data from the CPU to the accelerator and memory."],
 hdd:["Veri kablosunu denetleyiciye, beslemeyi kapalı güç modülüne kadar izle.","Follow the data cable to the controller and the power lead to the sealed supply."],
 radio:["Kablosuz birim ile anten arasındaki hattı izle.","Follow the connection between the radio and antenna."],
 camera:["Görüntü algılayıcısından işlemciye uzanan bağlantıyı izle.","Trace the link from image sensor to processor."],
 board:["Dış bağlantı kenarını bul. Kasanın açıklıkları kartın yönünü gösterir.","Locate the port edge. Case openings show which way the board faces."]
};
const remedies={
  cpu:["Kartın destek listesinde tam işlemci kodunu ve gereken BIOS sürümünü bul.","Look up the exact CPU code and minimum BIOS version on the support list."],
  ram:["Bellek neslini kartın teknik belgesinden doğrula. Lehimli belleği yerinden çıkarma.","Verify memory generation in the board specification. Leave soldered memory in place."],
  gpu:["Görüntü yoksa seçilen ekran girişini ve kabloyu kontrol et.","If the screen stays blank, check the selected display input and lead."],
  battery:["Şişmiş veya sızıntılı pil kullanma. Kapalı pil grubu için servise başvur.","Stop using swollen or leaking batteries. Refer sealed packs to service."],
  psu:["Gerilim ve fiş bilgisini üretici etiketinden doğrula. Güç kutusunu açma.","Confirm voltage and connector on the manufacturer label. Leave the supply closed."],
  disc:["Ortamın biçimini ve bölgesini doğrula. Okuyucuyu açma.","Check media format and region. Keep the reader closed."],
  cart:["Kartuşun neslini kontrol et. Yuvaya uymuyorsa zorlama.","Check cartridge generation. Stop if the shell does not fit."],
  memcard:["Kayıt görünmüyorsa kullanıcıyı, yuvayı ve kalan alanı kontrol et. Kartı biçimlendirme.","For missing saves, check the profile, slot and free space. Avoid formatting the card."],
  storage:["Açılış ortamını ve boş alanı kontrol et. Veriyi silmeden önce yedeği doğrula.","Check the boot medium and free space. Verify a backup before erasing data."],
  fan:["Hava girişlerini açık tut. Aşırı ısınırsa cihazı kapat.","Keep intake vents clear. Shut down if overheating occurs."]
};
export function systemGuide(id,c,T){
  const profile=paths[id];
  if(!profile)return;
  const [kit,tr,en]=profile;
  const scope=T("Eğitim kesiti. Modelde ayrılan lehimli veya kapalı gruplar gerçek cihazda sökülmez.",
    "Teaching cutaway. Leave soldered and sealed groups intact on real devices.");
  const intro=kit+" · "+scope;
  const focus=T(tr,en);
  const detailed=id==="ibmpc"||id.startsWith("pc-");
  const board=c.parts.find(p=>p.id==="board");
  const conceptual=id==="iphone18";
  for(const p of c.parts){
    const m=p.make;
    const role=roles[p.id]?T(...roles[p.id]):p.plain;
    const external=["cart","card","memcard"].includes(p.id) ||
      (p.id==="disc" && !["ps1","ps2","xbox"].includes(id)) ||
      (id==="gameboy" && p.id==="battery");
    const view=conceptual || id.startsWith("pc-") || (!detailed && !external);
    if(view) m.label=conceptual?T("Kavram","Concept"):T("Kesit","Cutaway");
    if(!detailed){
      if(p===board)p.plain=focus;
      if(roles[p.id])m.joins=role+" "+m.joins;
      if(!view)m.why=T("Sürümü ve bağlantı şeklini kullanım kılavuzundan karşılaştır.","Match the revision and connector against the manual.");
    }
    m.source.spec=conceptual?T("Boyut ve uyumluluk tahminîdir. Satın alma için kullanma.","Speculative dimensions and fit. Do not use for purchases."):
      kit+" · "+T("Model ve revizyonu etiketten doğrula.","Verify model and revision on the label.");
    m.check=p===board?T("Arka ve ön bağlantıları karşılaştır.","Compare front and rear connections."):p.without || role;
    m.remedy=remedies[p.id] ? T(...remedies[p.id]) : T("Eşleşme belirsizse bağlantıyı zorlama. Modelin parça kodunu ve yön işaretini kontrol et.",
      "If the fit is uncertain, avoid force. Check the model’s part number and orientation marks.");
    if(view){
      m.inspect=true;
      m.source={...m.source,where:[T("Model üzerinde incele","Inspect on the model")],search:[]};
    }
    if(conceptual)m.source={names:[p.name],where:[T("Yalnız kavramsal çizim","Concept illustration only")],spec:m.source.spec,search:[]};
  }
  c.workshop={intro,finish:focus,trace:true};
  if(id==="ibmpc"){c.workshop.section=cableMap(T);c.workshop.sectionName=T("Kablo yolu","Cable map");}
}

Object.assign(paths,{
 ibmpc:["IBM 5150 · 8088 · CGA · FDC","A: sürücüsüne sistem disketi takıp masada aç. POST’tan sonra ROM, denetleyici üzerinden açılış kaydını okur. DOS isteminde DIR yaz.","Insert a system disk in A: and start the desk. After POST the ROM reads the boot record through the controller. Type DIR at the DOS prompt."],
 c64:["6510 · VIC-II · SID","Bir BASIC satırı yaz. KERNAL klavyeyi okur, VIC-II karakteri çizer. SID ses için ayrı bir yol kullanır.","Enter a BASIC line. KERNAL scans the keyboard and VIC-II draws the character. SID has a separate audio path."],
 spectrum:["Z80 · ULA · EAR/MIC","Kaset çıkışını EAR girişiyle eşleştir. ULA darbelerini işlemci okur ve programı RAM’e taşır.","Match the tape output to EAR. The ULA supplies pulses to the CPU, which loads the program into RAM."],
 ibmpcxt:["5160 · 8-bit ISA · MFM","Sabit diski denetleyiciyle eşleştir. Veri ve kontrol kablolarını ayrı izle. ROM açılış ortamını bulur.","Match the drive to the controller. Follow separate control and data ribbons. Firmware locates the boot medium."],
 dynatac:["DynaTAC · AMPS","Tuşlardan gelen numarayı denetleyici işler. Frekans sentezleyici radyo kanalını belirler. Arama simülasyondur.","The controller processes digits and the synthesizer selects a radio channel. Calls are simulated."],
 nes:["Famicom 60 · NES 72","Famicom ve NES kartuşlarının temas sayısı farklıdır. Modeline uygun ortamı seç ve görüntü biriminin döşemeleri okuyuşunu izle.","Famicom and NES cartridges differ in contact count. Match media to the console and trace tile reads."],
 deskpro:["8086 · ISA","16 bit işlemcinin bellek erişimi ile genişleme yuvasının veri genişliğini ayrı incele.","Compare the 16-bit processor’s memory access with expansion bus width."],
 ibmpcat:["5170 · 80286 · ISA","16 bit ISA uzantısını kısa 8 bit yuvayla karşılaştır. Sabit disk tipi ve kapasitesini açılış ayarıyla eşleştir.","Compare the extra 16-bit ISA section with the shorter 8-bit slot. Match the disk type to setup."],
 mac128:["68000 · IWM · 400 KB","Sistem disketinden IWM üzerinden belleğe giden yolu izle. CRT gövdesi kapalı kalır.","Follow the system floppy into memory through the IWM. Keep the CRT enclosure closed."],
 amiga:["68000 · Kickstart · OCS","Amiga 1000’de önce Kickstart, ardından Workbench disketi okunur. İki yükleme aşamasını ayır.","On the Amiga 1000, Kickstart loads before Workbench. Distinguish the two reads."],
 atarist:["68000 · TOS · GLUE","Örnek kartta TOS ile adres seçimini yapan GLUE devresinin görevlerini ayır.","Distinguish TOS from GLUE address decoding on the example board."]
});

Object.assign(paths,{
 "win1":["MS-DOS · WIN.COM", "Önce DOS’u başlat. WIN komutu grafik ortamını yükler. Yan yana açılan pencerelerin ekranı nasıl paylaştığını izle.", "Start DOS first. WIN loads the graphical environment. Observe how tiled windows share the screen."],
 "megadrive":["68000 · VDP · Mega Drive", "Konsolun bölgesine uygun kartuşu seç. Oyun kodu ROM’dan, varsa kayıt verisi kartuşun ayrı belleğinden gelir.", "Match the cartridge region. Code comes from ROM. Saves, when supported, use separate cartridge memory."],
 "gameboy":["DMG-01 · 4 × AA", "Güç kapalıyken kartuşun yönünü ve pil yuvasındaki kutupları kontrol et. Dört aynı tip AA kullan. Açılışta kontrastı ayarla.", "With power off, check cartridge orientation and battery polarity. Use four matching AA cells. Adjust contrast at startup."],
 "gridpad":["80C86 · MS-DOS · 1 MB", "Kalemin temas noktası ile ekrandaki işareti karşılaştır. Sayısallaştırıcı koordinatları DOS programına iletir.", "Compare the pen tip with the on-screen mark. The digitizer sends coordinates to the DOS program."],
 "win3":["386 · VGA · MS-DOS", "DOS’tan Windows’a geç. Program Yöneticisi’nde üst üste gelen iki pencerenin önceliğini değiştir. 386 gelişmiş modu ek belleği kullanır.", "Launch Windows from DOS. Switch between overlapping windows in Program Manager. 386 enhanced mode uses extended memory."],
 "snes":["5A22 · PPU1 + PPU2", "Kartuş kasası ve bölgeyi eşleştir. Görüntü katmanlarını PPU’lar oluşturur. Kayıt destekli kartuşlarda oyun verisiyle kaydı ayır.", "Match cartridge shell and region. The PPUs compose layers. Distinguish game data from saves on supported cartridges."],
 "linux":["80386 · BIOS · Linux", "Açılış ortamından çekirdeğin RAM’e yüklenişini izle. Kabukta pwd ile dizini bul ve ls ile içeriği gör.", "Trace the kernel from the boot medium into RAM. Use pwd for the current directory and ls to see its contents."],
 "newton":["MessagePad · ARM610", "Kalem izini metne dönüşen sözcükle karşılaştır. Dokunma katmanı çizgiyi alır, işlemci el yazısını yorumlar.", "Compare a pen stroke with the recognized word. The touch layer captures the line and the processor interprets handwriting."],
 "pentium":["P5 · Socket 4 · 60/66 MHz", "İlk Pentium’un soketini sonraki Socket 5 ile karşılaştır. Çentik, besleme ve kart desteğini birlikte doğrula. PCI kartlarını ayrı incele.", "Compare the original Pentium socket with later Socket 5. Check keying, voltage and board support together. Locate PCI separately."],
 "simon":["Simon · PCMCIA · LCD", "Ekranda bir takvim girdisi aç. Kalem verisi dokunma katmanından gelir. Telefon işlevi ise ayrı radyo bağlantısı kullanır.", "Open a calendar entry. The touch layer carries pen input. Telephone functions use a separate radio link."],
 "ps1":["PlayStation · CD · 128 KB", "Oyun CD’sini sürücüyle, kayıt kartını ön yuvayla eşleştir. Kaydederken kartı çıkarmadan yazmanın bitmesini bekle.", "Match the game CD to the drive and the save card to the front slot. Leave it seated until writing finishes."],
 "saturn":["2 × SH-2 · CD-ROM · SRAM", "CD’den yüklenen oyun ile pil destekli dahili kayıt belleğini karşılaştır. Diskin çıkarılması kaydı silmez.", "Compare CD loading with battery-backed internal save memory. Ejecting the disc leaves the save intact."],
 "win95":["Windows 95 · BIOS · PCI", "Açılışta BIOS’un diski bulmasını ve Windows’un aygıtları tanımasını sırayla izle. Ekran çözünürlüğünü uygun sürücü belirler.", "Trace BIOS disk discovery followed by Windows device detection. The display driver determines available resolutions."],
 "palm":["PalmPilot · Graffiti · HotSync", "Kalemle yazı alanını kullan. Kayıt önce eldeki cihazda oluşur. Yuvaya oturunca seri bağlantı üzerinden PC ile eşitlenir.", "Use the Graffiti area. The record starts on the handheld. The cradle connects it to the PC for serial synchronization."],
 "nokia9000":["9000 Communicator · GSM", "Kapağı aç ve klavyeden bir ileti oluştur. Yerel taslağın bellekte tutulmasıyla GSM üzerinden iletilmesini ayrı izle.", "Open the clamshell and compose a message. Distinguish local draft storage from GSM transmission."],
 "n64":["VR4300 · RCP · 4 MB", "Kartuşu üst yuvayla eşleştir. Örnekte kayıt kartuşta tutulur. Controller Pak kullanan oyunlarda kayıt kumandadaki modüle gider.", "Match the game to the top slot. This example saves on cartridge. Games using a Controller Pak save to the controller module."],
 "dreamcast":["GD-ROM · VMU", "Oyun diskini konsolla, VMU’yu kumandanın yuvasıyla eşleştir. Kayıt sırasında verinin hangi bağlantıdan geçtiğini izle.", "Match the game disc to the console and the VMU to the controller slot. Trace the save path through the controller."],
 "pc-board-old":["AGP · PCI · ISA · IDE", "Modelde bellek çentiğini, AGP yuvasını ve IDE şeridini bul. Şeridin işaretli kenarını karttaki 1 numaralı uçla eşleştir.", "Locate the memory key, AGP slot and IDE ribbon. Align the marked ribbon edge with pin 1 on the board."],
 "pc-power-old":["AT · ATX 20/24 · ATX12V", "Yalnız modelde kilit konumlarını ve uç sayılarını karşılaştır. AT ve ATX kablolarını birbirine dönüştürme. Güç kutusunu kapalı tut.", "Compare latches and pin counts on the model only. Keep AT and ATX leads separate and the power supply sealed."],
 "pc-hdd":["SATA · 7 + 15", "Kapalı sürücüde kısa veri ve uzun güç soketini ayır. L biçimli anahtarların yönünü modelle karşılaştır. Kapağı açma.", "Identify the short data and longer power connectors on a sealed drive. Compare the L-shaped keys with the model. Keep the cover closed."]
});

Object.assign(paths,{
 "ps2":["PS2 · DVD · 8 MB", "Oyun diskini okuyucuyla, PS2 kayıt kartını ön yuvayla eşleştir. PS1 kayıt kartının biçimi benzer olsa da PS2 oyunlarının kaydı için PS2 kartı gerekir.", "Match the disc to the reader and the PS2 card to the front slot. A similar-looking PS1 card cannot store PS2 game saves."],
 "winxp":["Pentium 4 · DDR · AGP", "Kartın DDR çentiğini ve AGP gerilim anahtarını kontrol et. XP kurulumu için CD’den aç, kurulumdan sonra sistem diskini öne al.", "Check DDR keying and AGP voltage compatibility. Boot the XP installer from CD, then give the system disk priority."],
 "macosx":["Mac OS X · PowerPC", "Kurulum ortamının Mac modelini desteklediğini kontrol et. Sistem diskinden açılışı izle. Dock’tan Terminal’e geçip pwd yaz.", "Check installation media against the Mac model. Follow startup from the system drive. Open Terminal from the Dock and type pwd."],
 "xbox":["Xbox · DVD · IDE", "DVD okuyucu ile dahili diski bul. Oyunu optik ortamdan başlat ve kaydın sabit diske yazılmasını izle. Orijinal disk konsolla eşleştirilmiştir.", "Locate the DVD drive and internal disk. Start the game from optical media and follow a save to the hard disk. The original disk is paired with the console."],
 "gba":["AGB-001 · ARM7TDMI · 2 × AA", "Klasik GBA’da kartuşun kılavuzunu ve iki AA pilin yönünü kontrol et. Bu modelin ekranında dahili aydınlatma bulunmaz.", "Check cartridge guides and both AA cells on the original GBA. Its screen relies on ambient light."],
 "gamecube":["DOL · 8 cm · Memory Card", "8 cm oyun diskini okuyucuyla, kayıt kartını A yuvasıyla eşleştir. Yazma bitene kadar kartı yerinde bırak.", "Match the 8 cm game disc to the reader and the save card to slot A. Leave it seated until writing finishes."],
 "tabletpc":["Tablet PC · XP Tablet PC Edition", "Kalemi ekranın köşelerine götür. Ekranı döndürünce işaretçi kayarsa önce yönü ayarla, sonra kalemi kalibre et.", "Move the pen to the corners. If the pointer drifts after rotation, set orientation first and recalibrate the pen."],
 "athlon64":["Athlon 64 · DDR", "754 ve 939 soketleri farklı işlemciler kullanır. İşlemciyi kartın destek listesi ve BIOS sürümüyle eşleştir. Bellek hattı CPU’ya gider.", "Sockets 754 and 939 take different processors. Check board support and BIOS revision. Follow the memory path to the CPU."],
 "nds":["Nintendo DS · Slot-1", "DS kartını Slot-1 ile eşleştir. İlk DS’teki Slot-2 daha geniş GBA kartuşları içindir. Kalem yalnız alt ekranda çalışır.", "Match the DS card to Slot-1. Slot-2 on the original DS accepts wider GBA cartridges. The stylus works on the lower screen."],
 "psp":["PSP-1000 · UMD · Memory Stick Duo", "UMD’yi koruyucu kasasıyla arka okuyucuya, kayıt kartını yan yuvaya eşleştir. Kayıt için Memory Stick’te boş alan olmalı.", "Match the enclosed UMD to the rear reader and the save card to the side slot. Check free space on the Memory Stick."],
 "xbox360":["Xbox 360 · DVD · 20 GB HDD", "Bu örnekte oyunu DVD’den başlat. Kaydı çıkarılabilir sabit diske yönlendir. Disk modülü konsol kasasının sürümüyle eşleşmeli.", "Start from DVD and save to the detachable hard drive in this example. Match the drive enclosure to the console revision."],
 "core":["Intel Core · 2 çekirdek / cores", "İki çekirdeğin aynı işlemci paketinde bulunduğunu izle. Mobil ve masaüstü sürümleri seçerken soketle birlikte yonga seti desteğini kontrol et.", "Locate both cores in one package. Check chipset support as well as socket type when comparing mobile and desktop versions."],
 "ps3":["Cell · Blu-ray · 60 GB", "Oyun diskini ve dahili diski ayır. Oyun verisi ile kullanıcı kaydı farklıdır. Disk değişiminden önce kayıtları yedekle.", "Identify the optical disc and internal drive. Game data and user saves are separate. Back up saves before drive replacement."],
 "wii":["Wii Disc · NAND · Sensor Bar", "Oyun diskini okuyucuyla eşleştir. Kumandanın işaretleme özelliği için sensör çubuğunu ekranın üstüne veya altına hizala. Kaydı dahili bellekte bul.", "Match the disc to the reader. Align the sensor bar above or below the display for pointing. Locate the save in internal memory."],
 "iphone":["iPhone 2007 · 30-pin", "Alt kenardaki 30 uçlu bağlantıyı bul. Şarj ve veri aynı soketi kullanır. Dokunma katmanı giriş alır, LCD görüntüyü gösterir.", "Find the 30-pin connector on the bottom edge. It carries charging and data. The touch layer senses input and the LCD displays output."],
 "htcdream":["HTC Dream · Android · microSD", "Klavyeyi açınca ekranın yönünü izle. Fotoğrafların tutulduğu microSD ile aboneliği tanımlayan SIM’in görevlerini ayır.", "Slide out the keyboard and observe display orientation. Distinguish the microSD for photos from the SIM identifying the subscription."]
});
