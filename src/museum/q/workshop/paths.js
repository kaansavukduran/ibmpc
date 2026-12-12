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
    const view=conceptual||id==="pc-hdd"||(!detailed && !["cart","card","disc","memcard"].includes(p.id));
    if(view) m.label=conceptual?T("Kavram","Concept"):T("Kesit","Cutaway");
    if(!detailed){
      if(p===board)p.plain=focus;
      const specific=m.joins.split(/Model (?:boyutu|size) [0-9. ×]+ cm /)[1];
      m.joins=[role,specific].filter(Boolean).join(" ");
      m.why=view?scope:T("Sürümü ve bağlantı şeklini kullanım kılavuzundan karşılaştır.","Match the revision and connector against the manual.");
    }
    m.source.spec=conceptual?T("Boyut ve uyumluluk tahminîdir. Satın alma için kullanma.","Speculative dimensions and fit. Do not use for purchases."):
      kit+" · "+T("Model ve revizyonu etiketten doğrula.","Verify model and revision on the label.");
    m.check=p===board?T("Arka ve ön bağlantıları karşılaştır.","Compare front and rear connections."):detailed?role:p.plain;
    m.remedy=T("Eşleşme belirsizse bağlantıyı zorlama. Modelin parça kodunu ve yön işaretini kontrol et.",
      "If the fit is uncertain, avoid force. Check the model’s part number and orientation marks.");
    if(conceptual)m.source={names:[p.name],where:[T("Yalnız kavramsal çizim","Concept illustration only")],spec:m.source.spec,search:[]};
  }
  c.workshop={intro,finish:focus,trace:true};
}
