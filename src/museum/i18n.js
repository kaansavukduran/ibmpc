// Tiny TR/EN switch for the museum chrome; lessons, tours and device screens have their own EN tables.
// The language setting itself is shared with the apps (src/shared/lang.ts: "muze-dil", ?lang=, old app keys).
import { lang, setLang } from "../shared/lang.ts";
export { lang, setLang };

const EN = {
  "Oklarla döndür": "Rotate with arrows",
  "3B görünümü indir (PNG)": "Download 3D view (PNG)",
  "Ok tuşlarıyla döndür. Çıkmak için Esc.": "Rotate with the arrow keys. Press Esc to exit.",
  "Görüntü kaydedilemedi.": "Could not save the image.",
  "Mekanik": "Mechanical",
  "Parçalar ve yapım": "Parts and making",
  "Gerçek emülasyon": "Real emulation",
  "Gerçek işlemci emülasyonu": "Real CPU emulation",
  "gerçek işlemci emülasyonu": "real CPU emulation",
  "Simülasyon + gerçek emülasyon (ROM)": "Simulation + real emulation (ROM)",
  "Öğretici simülasyon": "Teaching simulation", "M · Mekanizma modeli": "M · Mechanism model", "Dişli oranları ve elde zinciri gerçekten hesaplanır; aşınma ve boşluk (oynama) yok, düzen sadeleştirildi.": "Gear ratios and the carry chain are really computed; no wear and no play, and the layout is simplified.", "Mekanik · elektrik gerekmez": "Mechanical · needs no power",
  "Gerçek makine kodu çalışır.": "Real machine code runs.",
  "Menü ve mini oyunlar simülasyon; Demo ROM ve senin ROM dosyan gerçek emülasyonla çalışır.": "The menu and mini games are simulated; the Demo ROM and your own ROM file run under real emulation.",
  "Ekran ve davranış aslına göre canlandırıldı; içinde özgün yazılım çalışmaz. Terminaller ve BASIC'ler müzenin kendi motorlarıdır, yazdığın komutlar gerçekten çalışır.": "The screen and behavior are re-created after the original; no original software runs inside. The terminals and BASICs are the museum's own engines, so the commands you type really run.",
  "Bilgisayar Müzesi": "Computer Museum",
  "1972'den bugüne. Bir cihaz seç: aç, kullan, içini aç, parçalarını sök.": "From 1972 to today. Pick a device: turn it on, use it, open it up, take parts out.",
  "Atölye: PC topla, BIOS kurcala, zaman yolculuğu →": "Workshop: build a PC, tinker with the BIOS, time travel →",
  "Hepsi": "All", "Bilgisayardan önce": "Before computers", "Bilgisayar çağı": "The computer age", "PC'yi kendin topla": "Build a PC yourself",
  "Kaldıraçtan Curta'ya 39 durak, 6 çağ. Dişli çarpar, kam program okur, elde zinciri taşar: bilgisayarın fikirleri makinelerde doğdu.": "From the lever to the Curta: 39 stops in 6 eras. A gear multiplies, a cam reads a program, a carry chain overflows: the ideas of the computer were born in machines.",
  "durak": "stops", "Duraklar müzeye taşınıyor; o zamana kadar": "The stops are moving into the museum; until then, see them", "GearsGears sitesinde": "on the GearsGears site", "Sonrası": "Next", "Öncesi": "Before",
  "Müzede kullandığın PC'lerin içini kendin kur: parçayı seç, 3B'de tak, BIOS'u ayarla, çalıştır.": "Build the inside of the PCs you used in the museum: pick the part, fit it in 3D, set up the BIOS, start it.",
  "Bu dönemi aç →": "Open this era →", "Atölye: 1981 ve 1993 PC'sini topla": "Workshop: build the 1981 and 1993 PCs",
  "1890’daki delikli kart tabülatöründen bugünün bilgisayarlarına ve konsollarına uzanan cihazları incele.": "Explore devices from the punched-card tabulator of 1890 to today’s computers and consoles.",
  "Kaldıraçtan bugünün PC'sine. Bir cihaz seç: aç, kullan, içini aç, parçalarını sök.": "From the lever to today's PC. Pick a device: switch it on, use it, open it, take its parts out.", "Bilgisayar": "Computer", "Konsol": "Console", "Telefon": "Phone", "Tablet / PDA": "Tablet / PDA", "İşletim sistemi": "Operating system", "İşlemci": "Processor",
  "'ler": "s", "Ders kartı": "Lesson card", "3 boyutlu cihaz. Buradayken tuşlar cihaza gider; fareyle girildiyse Tab da cihazındır, Shift+Tab ile çıkılır. Sürükleyerek döndür, tekerlekle yaklaş, parçalara tıkla.": "3D device. While focused here, keys go to the device; entered with the mouse, Tab does too, and Shift+Tab leaves. Drag to turn, scroll to zoom, click the parts.", "BASIC ve ekran simülasyon; yazdığın makine kodu (Apple II'de CALL -151 monitörü, Commodore'larda SYS, Spectrum ve TRS-80'de USR) gerçek bir işlemci çekirdeğinde çalışır.": "BASIC and the screen are a simulation; the machine code you write (the CALL -151 monitor on the Apple II, SYS on the Commodores, USR on the Spectrum and TRS-80) runs on a real CPU core.", "Simülasyon + gerçek işlemci (makine kodu)": "Simulation + real CPU (machine code)", "gerçek işlemci: makine kodu": "real CPU: machine code", "bölüm": "chapters", "IBM PC kursuna git →": "Go to the IBM PC course →", "Kaynaklar": "Sources", "Gerçeğinde ne yaparsın?": "What would you do on the real one?", "Bu cihaz": "This device", "Sınav": "Exam", "Rozeti kazandın! Yardım almadan yaptın.": "Badge earned! You did it without help.", "Rozetlerim →": "My badges →", "Derslere dön": "Back to lessons", "Sınavdan çık": "Leave the exam", "Kapalı kitap: adımlar, açıklamalar ve 'Benim yerime yap' gizli. Noktalar ilerledikçe doğru yoldasın.": "Closed book: the steps, explanations and 'Do it for me' are hidden. As the dots fill in, you are on the right track.", "Ustalık rozetleri": "Mastery badges", "Her rozet kapalı kitap bir sınav: yalnız hedef yazar, yardım yok.": "Each badge is a closed-book exam: only the goal is given, no help.", "Sınava gir →": "Take the exam →", "Uygulamaya git →": "Go to the app →", "Atölyeye git →": "Go to the workshop →", "kazanıldı": "earned", "dönem": "eras", "Kavram yolları": "Concept paths", "Bir fikri cihazdan cihaza izle. Her durak o cihazı doğrudan ilgili derste açar.": "Follow one idea from device to device. Each stop opens that device straight at the matching lesson.", "gerçek emülasyon": "real emulation", "gerçek emülasyon: ROM yükle": "real emulation: load a ROM", "doğrulanmadı": "not verified", "✓ kursu bitti": "✓ course done",
  "Aç ve kullan →": "Open and use →", "Bu dönemin PC'sini topla →": "Build a PC of this era →", "Hazırlanıyor": "Coming soon",
  "foot1": "<b>Real emulation</b>: real software runs inside. <b>Visual simulation</b>: the picture and behavior match the original, but no real code runs.",
  "foot2": "Source code under the MIT license. Trademarks belong to their owners; this site is not affiliated with them.",
  "foot3": "Fonts: IBM Plex Sans and Plex Mono (SIL OFL 1.1); on the screens PxPlus IBM by VileR, <a href=\"https://int10h.org/oldschool-pc-fonts/\">The Ultimate Oldschool PC Font Pack</a> (CC BY-SA 4.0).",
  "dilnot": "Everything is in English, including the texts inside the device screens. Only what you type yourself stays as you wrote it.",
  // player
  "‹ Müze": "‹ Museum", "Müzeye dön": "Back to the museum", "Yükleniyor…": "Loading…",
  "Aç": "Turn on", "Kapat": "Turn off", "Ekrana yaklaş": "Zoom to screen", "Geri çekil": "Step back",
  "İçini aç": "Open it up", "Kapağı kapat": "Close the case", "Dersler": "Lessons", "Diğer ▾": "More ▾", "Araçlar ▾": "Tools ▾", "‹ Geri": "‹ Back", "İleri ›": "Next ›", "Ders sonu": "End of the lesson", "Dersi baştan al": "Restart the lesson",
  "Atladığın adım var; bu ders bitmiş sayılmadı. İstersen baştan al.": "You skipped a step, so this lesson does not count as finished. Restart it if you like.",
  "Görünüm": "View", "Sökülen parçaları geri tak": "Put removed parts back", "Bu cihazın ilerlemesini sıfırla": "Reset this device's progress",
  "Yaz": "Type", "Buraya yaz": "Type here", "Kapalı": "Off", "Açık": "On",
  "Açık ama çalışmıyor: bir parça eksik": "On but not working: a part is missing", "Açık · ama bir parça eksik": "On · but a part is missing",
  "Önce cihazı kapat.": "Turn the device off first.", "Önce cihazı aç.": "Turn the device on first.",
  "Önce kapağı kapat: içi açıkken açmak tehlikeli.": "Close the case first: powering it while open is dangerous.",
  "Bu cihaz henüz hazır değil.": "This device is not ready yet.",
  "Genel": "Overview", "Ekran": "Screen", "İçi": "Inside", "Arka": "Back", "Klavye": "Keyboard", "Panel": "Panel",
  "Buraya tıkla": "Click here", "Buraya dokun": "Tap here", "Ekrana bak": "Look at the screen",
  "Sonraki parça →": "Next part →", "Turu bitir ✓": "Finish the tour ✓", "Yerine tak": "Put it back", "Donanım turu": "Hardware tour", "Turu kapat": "Close the tour", "Masada duruyor.": "It is on the desk.", "Kayıtları dosyaya aktar": "Export saves to a file", "Kayıtları dosyadan yükle…": "Load saves from a file…", "Kayıt dosyası indirildi": "Save file downloaded", "Bu dosya başka bir cihazın kaydı": "This file belongs to another device", "Kayıtlar yüklendi, sayfa yenileniyor…": "Saves loaded, reloading the page…", "Dosya okunamadı: müzenin kayıt dosyası değil.": "Could not read the file: it is not a museum save file.", "Başka uyumlu parçayla değiştir": "Swap for another compatible part", "fabrika": "stock",
  "İstersen kapağı kapatıp cihazı açmayı dene.": "If you like, close the case and try turning the device on.", "Sökülen tüm parçaları geri tak": "Put all removed parts back",
  "← Önceki": "← Previous", "Tebrikler": "Well done", "Kursu bitirdin:": "You finished the course:", "Müzeye dön →": "Back to the museum →", "Kartı gizle": "Hide the card",
  "Ders": "Lesson", "Bu dersi bitirdin!": "You finished this lesson!", "Sonraki ders →": "Next lesson →", "Ders listesi": "Lesson list", "Neden?": "Why?",
  "⌨ Benim yerime yaz": "⌨ Type it for me", "⚡ Benim yerime yap": "⚡ Do it for me", "Tamam": "OK", "Nerede?": "Where?", "Anladım": "Got it", "🔧 Sök": "🔧 Remove",
  // lab chrome
  "Atölye": "Workshop",
  "labintro": "Breaking things is allowed here. Build a PC, tinker with the BIOS, do the same job in different eras.",
  "lab1": "Pick an era, pick the parts. The socket, memory type, slot, connection and power rules are the real rules of that era.",
  "lab2": "Change the boot order, remove disks, turn Secure Boot on and off, kill the CMOS battery. Then restart and see the result.",
  "lab3": "Five basic jobs in six different eras. Open the device from the link in the header and try the task there.",
  "lab4": "Windows 95: MS-DOS prompt", "lab5": "Write a program in BASIC:", "lab6": "In machine language:", "lab7": "Altair 8800 (8080, front panel switches)", "lab8": "Real DOS:",
  "lab9": "Pick a shell from an era and type freely. Each shell's files are kept in this browser; they are still there when you come back.",
  "PC toplama": "PC builder", "BIOS / UEFI laboratuvarı": "BIOS / UEFI lab", "Zaman yolculuğu": "Time travel", "Serbest terminal ve kendi programın": "Free terminal and your own program",
};

export function t(s) { return lang === "en" ? (EN[s] ?? s) : s; }


// Translate every element marked with data-t (text) or data-th (html key) and add the toggle button.
export function applyStatic(root = document) {
  document.documentElement.lang = lang;
  if (lang === "en") {
    root.querySelectorAll("[data-t]").forEach((el) => { el.textContent = t(el.dataset.t || el.textContent.trim()); });
    root.querySelectorAll("[data-th]").forEach((el) => { el.innerHTML = t(el.dataset.th); });
    root.querySelectorAll("[data-tp]").forEach((el) => { el.placeholder = t(el.placeholder); });
    root.querySelectorAll("[data-tt]").forEach((el) => { el.title = t(el.title); });
  }
}

export function langButton() {
  const b = document.createElement("button");
  b.className = "lang-btn";
  b.type = "button";
  b.textContent = lang === "en" ? "TR" : "EN";
  b.title = lang === "en" ? "Türkçe" : "English";
  b.addEventListener("click", () => setLang(lang === "en" ? "tr" : "en"));
  return b;
}
