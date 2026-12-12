// Stable IDs let old bookmarks open the matching guided lesson.
export const walkthroughs = [
  ["altair","cpu",4,"8080 içinde toplama","Addition inside the 8080",
    "Programı belleğe yükle. CPU penceresinde tek adım ilerleyerek yazmaçların nasıl değiştiğini izle.",
    "Load the program. Step through it in the CPU window and watch the registers change."],
  ["ibmpc","ibmpc","ibm-pc.html?lesson=boot","Disketten DOS’a","From floppy to DOS",
    "Disketi tak, sürücü kolunu kapat ve PC’yi aç. DOS istemi göründüğünde ilk komutu birlikte yazalım.",
    "Insert the disk, close the latch and start the PC. Type your first command at the DOS prompt."],
  ["c64","basic",2,"BASIC ile ilk döngü","A first BASIC loop",
    "İlk satır ekrana yazar. İkinci satır ilkine döner. RUN ile döngüyü başlat, durdur ve LIST ile satırları oku.",
    "Line one prints a message. Line two jumps back. Use RUN, stop the loop and read both lines with LIST."],
  ["spectrum","tape",5,"Kasetten program yükleme","Loading a program from tape",
    "Kaseti seç. LOAD ile yükle, RUN ile çalıştır. SAVE ile kendi programını da kaydedebilirsin.",
    "Choose a tape, load it with LOAD and start it with RUN. Use SAVE for your own program."],
  ["win3","bios",1,"BIOS açılış sırası","BIOS boot order",
    "Bilgisayar açılırken BIOS’a gir. İlk okunacak sürücüyü seç ve ayarları kaydet. Yeniden açılışta seçtiğin sürücüyü izle.",
    "Open BIOS during startup. Choose the first drive, save and watch which drive is read on restart."],
  ["win3","dos",2,"DOS’ta klasörler","Folders in DOS",
    "DIR ile dosyaları gör. MD ile klasör oluştur, CD ile içine gir. WIN ile Windows’u başlat.",
    "List files with DIR. Create a folder with MD, enter it with CD and start Windows with WIN."],
  ["linux","bash",2,"Bash’te dosya oluşturma","Creating a file in Bash",
    "pwd ile konumunu gör. ls ile klasörü incele. Bir satırı dosyaya yönlendir ve cat ile tekrar oku.",
    "See where you are with pwd, list files with ls, redirect a line to a file and read it back with cat."],
  ["pentium","pc","lab.html?era=1993#builder","Dönemin PC’sini kur","Build a period PC",
    "İşlemciyle uyumlu belleği ve kartları seç. Açılışta POST satırları parçaların nasıl tanındığını gösterir.",
    "Match memory and cards to the processor. Watch the POST messages as the computer detects them."],
  ["win11","pc-post","pc-topla.html?build=compact","Mini-ITX montajı","Mini-ITX assembly",
    "Anakarttan başlayıp güç kablolarına kadar sırayla ilerle. Sistemi açıp parçaları yeniden sökebilirsin.",
    "Follow the build from the motherboard to the power leads. Start the system, then take it apart again."]
];

export function walkthroughLinks(device, en) {
  return walkthroughs.filter(([id])=>device===id).map(([id,key,target,tr,title,body,description])=>{
    const href=typeof target==="number" ? "device.html?d="+id+"&amp;ders="+target : target;
    return `<details class="m-practice" data-guide="${key}">
      <summary>${en ? title : tr}</summary><p>${en ? description : body}</p>
      <a href="${href}">${en ? "Follow the steps" : "Birlikte yapalım"} →</a>
    </details>`;
  }).join("");
}
