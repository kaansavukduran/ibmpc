// Lead with the job of a component. Model-specific details follow on the card.
const roles={
  board:["Kart, parçaları bir arada tutar. Üzerindeki ince iletken yollar gücü ve veriyi parçalar arasında taşır.","The board holds the components. Thin conducting tracks carry power and data between them."],
  cpu:["İşlemci, programın komutlarını okur, hesap yapar ve diğer parçaların ne zaman çalışacağını belirler.","The processor reads program instructions, performs calculations and coordinates the other components."],
  soc:["Bu çip, programları çalıştıran işlemciyle başka devreleri aynı yerde toplar.","This chip combines the processor that runs programs with other circuits."],
  ram:["Bu geçici bellek, çalışan programın o anda kullandığı verileri işlemcinin erişebileceği yerde tutar.","This temporary memory keeps the current program’s data within quick reach of the processor."],
  gpu:["Grafik işlemcisi, ekranda göreceğin görüntüyü oluşturur.","The graphics processor builds the image you see on the screen."],
  npu:["Bu işlemci, ses ve görüntü tanıma gibi işlerde çok sayıda hesabı aynı anda yapar.","This processor runs many calculations at once for tasks such as speech and image recognition."],
  storage:["Depolama birimi, cihaz kapandıktan sonra da dosyaları veya oyun kayıtlarını saklar.","Storage keeps files or saved games available after shutdown."],
  ssd:["SSD, program ve dosyaları elektronik bellek hücrelerinde kalıcı olarak saklar.","An SSD keeps programs and files in electronic memory cells even when power is off."],
  hdd:["Sabit disk, dosyaları dönen manyetik disklerin üzerine kaydeder.","A hard drive records files on spinning magnetic disks."],
  battery:["Pil, cihazı prize bağlı olmadan çalıştırmak için enerji sağlar.","The battery supplies energy so the device can run unplugged."],
  fan:["Fan, ısınan parçaların üzerinden hava geçirerek ısıyı uzaklaştırır.","The fan moves air over warm components to carry heat away."],
  camera:["Kamera, mercekten gelen ışığı görüntü verisine dönüştürür.","The camera turns light from the lens into image data."],
  radio:["Radyo devresi, antenle kablosuz sinyal gönderip alır.","The radio sends and receives wireless signals through an antenna."],
  cart:["Kartuş, konsolun okuyup çalıştıracağı oyun programını taşır.","The cartridge holds the game program for the console to read and run."],
  disc:["Oyun verileri diskte saklanır. Sürücü, diskteki bilgiyi ışıkla okur.","The disc stores game data. A drive reads it with light."],
  memcard:["Hafıza kartı oyunda kaldığın yeri kaydeder. Sonra bu kaydı yeniden yükleyebilirsin.","A memory card keeps your game progress so you can load it again."],
  psu:["Güç kaynağı, gelen elektriği parçaların kullanabileceği gerilimlere dönüştürür.","The power supply converts incoming electricity to the voltages the components need."],
  bios:["Bu çipteki açılış yazılımı donanımı hazırlar ve sistemi başlatır.","Startup software on this chip prepares the hardware and starts the system."],
};
export function partRole(id,key,name,lang){
  const en=lang==="en";
  if(key==="battery" && /CMOS|PRAM|RTC/i.test(name))return en?"This small battery powers the clock when the computer is off.":"Bu küçük pil, bilgisayar kapalıyken saatin çalışmasını sağlar.";
  if(id==="palm"&&key==="radio")return en?"The serial port exchanges records with a computer.":"Seri bağlantı, ajandadaki kayıtları bilgisayara aktarır.";
  return roles[key]?.[en?1:0];
}
