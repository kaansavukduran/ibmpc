// The cutaway splits soldered groups for teaching. The physical shopping list
// contains one populated board plus the external items connected to its ports.
export function piWorkshop(parts,T) {
  const board = "Raspberry Pi 4 Model B · 4 GB";
  const where = T("Tek kart bilgisayar veya elektronik malzeme satıcısı","Single-board computer or electronics supplier");
  const entries = {
    board: [board,
      T("Pi 4 Model B için havalandırmalı kasa ve kendi montaj takımı.","A ventilated Pi 4 Model B case with its supplied hardware."),
      T("Güç bağlı değilken kartı kenarlarından tut. Bağlantıları kasa açıklıklarıyla hizala ve kartı kendi ayaklarına oturt. Kasaya ait sabitleyicileri kullan. Alt kart yuvası açık kalsın.","With power disconnected, hold the board by its edges. Match the ports to the case openings and seat the board on its posts. Use the supplied fasteners. Leave the underside card slot accessible."),
      T("Kart düz durmalı. Hiçbir bağlantı kasanın kenarına dayanmamalı.","The board sits flat and all ports clear the case.")],
    cpu: [null,null,
      T("Broadcom yongasını kartın üstünde bul. Fabrikada lehimlenir. Soket veya kilit kolu yoktur.","Locate the Broadcom chip on the board. It is soldered at the factory. There is no socket or locking lever.")],
    ram: [null,null,
      T("Bellek paketi işlemcinin yanındadır. Kapasiteyi kartı alırken seç. Masaüstü RAM modülü takılmaz.","The memory package sits beside the processor. Choose capacity when buying the board. There is no desktop RAM slot.")],
    gpio: [null,null,
      T("İki sıra pimi bul. Bu kurulumda boş bırak. Kasanın metal bir parçası pimlere değmesin.","Locate the two rows of pins. Leave them free for this build and keep metal clear of them.")],
    radio: [null,null,
      T("Kartın kenarındaki anten bölgesini bul. Kablosuz ağ için harici bir alıcı gerekmez.","Locate the antenna area on the board edge. Wireless networking needs no external receiver.")],
    sd: [T("Boş 32 GB microSD kart ve kart okuyucu","Blank 32 GB microSD card and reader"),
      T("A1 veya daha iyi bir kart seç. Yazma işlemi seçtiğin kartı siler. Önce yedek al.","Choose an A1 or better card. Imaging erases the selected card. Back up first."),
      T("Başka bir bilgisayarda Raspberry Pi Imager’ı aç. Pi 4 ve Raspberry Pi OS seç. Hedefin boş microSD olduğunu doğrula. Yazma ve doğrulama bitince güvenle çıkar. Pi kapalıyken kartı alt yuvanın kılavuzlarına hizala, temas yüzeyi devre kartına baksın. Zorlama.","On another computer, open Raspberry Pi Imager. Pick Pi 4 and Raspberry Pi OS. Confirm the blank microSD as the target. After writing and verification, eject safely. With the Pi off, slide the card along the underside guides with contacts facing the circuit board. Never force it."),
      T("Kart yuvaya düz girmeli ve kasaya takılmamalı.","The card sits straight without catching on the case.")],
    hdmi: [T("Micro HDMI → HDMI kablosu ve HDMI ekran","Micro HDMI to HDMI cable and HDMI display"),
      T("Pi tarafındaki uç micro HDMI (tip D) olmalı. Mini HDMI daha büyüktür.","The Pi end is micro HDMI (type D). Mini HDMI is larger."),
      T("Küçük ucu USB-C’ye yakın HDMI0 çıkışına tak. Büyük ucu ekrana bağla ve ekranda aynı HDMI girişini seç.","Plug the small end into HDMI0 nearest USB-C. Connect the large end to the display and select that HDMI input.")],
    usb: [T("USB-A klavye ve fare","USB-A keyboard and mouse"),null,
      T("Klavye ve fareyi iki siyah USB 2.0 yuvasına bağla. Mavi yuvaları hızlı depolama için boş bırakabilirsin.","Connect the keyboard and mouse to the black USB 2.0 ports. You can keep the blue ports free for fast storage.")],
    lan: [T("İsteğe bağlı RJ45 ağ kablosu","Optional RJ45 Ethernet cable"),null,
      T("Kablolu ağ kullanacaksan kablonun bir ucunu Ethernet yuvasına, diğerini yönlendiricinin LAN yuvasına tak. Wi-Fi kullanacaksan bu adımı geç.","For wired networking connect the Ethernet port to a LAN port on the router. Skip this step for Wi-Fi.")],
    supply: [T("Pi 4 uyumlu USB-C güç adaptörü","Pi 4 compatible USB-C power supply"),
      T("Kapalı, regüleli 5,1 V / 3 A Pi 4 adaptörü seç.","Choose a sealed, regulated 5.1 V / 3 A Pi 4 supply."),
      T("Bağlantıları gözden geçir. Ekran açıkken en son adaptörü USB-C girişine ve ardından prize tak. Kart kendiliğinden açılır.","Check the connections. With the display on, connect power last, first to USB-C and then to the wall. The board starts automatically."),
      T("Ekranda ilk kurulum veya masaüstü görünür. Görüntü yoksa önce ekranın girişini kontrol et.","Look for initial setup or the desktop. If blank, check the selected display input first.")]
  };
  const hints={
    board:T("Kart eğiliyorsa ayakların aynı yükseklikte ve deliklerle hizalı olduğunu doğrula.","If the board flexes, check standoff height and alignment."),
    sd:T("Açılış başlamazsa gücü kes. Kartın oturuşunu ve yazma doğrulamasını kontrol et.","If boot fails, power down. Check seating and image verification."),
    supply:T("Düşük gerilim uyarısında gücü kesip Pi 4 uyumlu adaptör kullan.","If a low-voltage warning appears, shut down and use a Pi 4 compatible supply."),
    hdmi:T("Görüntü yoksa giriş seçimini ve açılıştan önce HDMI0 bağlantısını kontrol et.","If blank, confirm the input and connect HDMI0 before powering up."),
    usb:T("Giriş yoksa diğer USB yuvasında tek bir aygıtı dene.","If input fails, try one device in a different USB port."),
    lan:T("Bağlantı yoksa iki uçtaki tırnakları ve yönlendiricinin LAN ışığını kontrol et.","If offline, check both latches and the router LAN indicator.")
  };
  for(const part of parts) {
    const [item,spec,joins,check]=entries[part.id];
    part.order=Object.keys(entries).indexOf(part.id);
    const included=T("Kartla gelir","On board");
    Object.assign(part.make,{
      joins,check:check || part.plain,
      remedy:hints[part.id] || T("Kartla birlikte gelir. Sökmeden modelde bağlantı noktasını izle.","Supplied on the board. Trace the connection on the model and leave the part in place."),
      label:item ? undefined : included,
      source:{names:[item||board],where:[item ? where : included],search:[item||board],spec},
      why:item ? T("Modelde bağlantı yerini görüyorsun.","The model shows the connection point.") :
        T("Bu parça karta lehimlidir. Ayrı satın alma.","This part comes soldered to the board. No separate purchase is needed."),
      safety:part.id==="supply" ? T("Adaptörü açma. Gövde veya kablo hasarlıysa kullanma.","Keep the adapter sealed. Do not use a damaged adapter or cable.") :
        T("Bağlantıları güç kesikken yap.","Keep power disconnected while making connections.")
    });
  }
  return {
    intro:T("Çizim kartın içini gösterir. Gerçek kurulumda hazır kartı kullan. Kasa, kablolar ve ekran çizimde yok.","The cutaway shows the board. Use a populated board for the physical build. Case, leads and display are omitted."),
    finish:T("İlk kurulumu tamamla. İşin bitince sistem menüsünden kapat. Tamamen kapanmasını bekleyip güç bağlantısını çıkar. microSD’yi bundan sonra çıkarabilirsin.","Complete first setup. When finished, shut down from the system menu, wait for shutdown to finish and unplug power before removing the microSD.")
  };
}
