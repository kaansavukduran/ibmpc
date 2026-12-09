// "What would you do on the real one?" (plan section 5, Kurs): a short practical checklist per device group, shown when
// the course is finished and in the lesson list. Only well-established, general facts; no prices, no model-specific claims.
const L = (tr, en) => ({ tr, en });

export const REAL_GROUPS = {
  vintage8: [
    L("Fişe takmadan önce güç kaynağına bak: 40 yıldan eski kondansatörler kuruyup patlayabilir. C64'ün kapalı güç kaynağı arızalanınca bilgisayara fazla voltaj verebilir.", "Check the power supply before you plug in: capacitors over 40 years old can dry out and fail. A failing C64 power brick can send too much voltage to the computer."),
    L("Spectrum, C64 ve Apple II televizyona ya da monitöre RF veya kompozit kabloyla bağlanır; birçok modern televizyonda RF girişi yoktur. PET'in ekranı kendi içindedir, Altair ise ayrı bir terminal ister.", "The Spectrum, C64 and Apple II connect to a TV or monitor with an RF or composite cable; many modern TVs have no RF input. The PET has its own built-in screen, and the Altair needs a separate terminal."),
    L("Kaset ve disketler yaşlanır: önemli bir şey bulursan önce kopyasını al (sesi kaydet ya da disket görüntüsü çıkar), sonra çalıştır.", "Tapes and floppies age: if you find something important, copy it first (record the audio or image the disk), then run it."),
    L("Kursta yazdığın komutlar ve programlar gerçek makinede de aynı çalışır. Fark klavyededir: Spectrum'da komutlar tek tuşla gelir, Altair'de ise program ön panelden girilir.", "The commands and programs from the course work the same on the real machine. The difference is the keyboard: on the Spectrum keywords come from single keys, and on the Altair programs go in through the front panel."),
  ],
  vintage16: [
    L("Disketleri kullanmadan önce kopyala: manyetik yüzey zamanla bozulur ve bir kez okunamayan disket bir daha okunmayabilir.", "Copy floppies before using them: the magnetic surface decays over time, and a disk that fails once may never read again."),
    L("İçini açıp pile bak: bu dönemin bazı makinelerinde ayar ve saat pili sızdırıp devre kartını aşındırabilir.", "Open it and look at the battery: in some machines of this era the clock battery can leak and corrode the circuit board."),
    L("Fareler bilyelidir: imleç takılıyorsa alttaki bilyeyi ve içindeki makaraları temizlersin.", "Mice use a ball: if the pointer sticks, you clean the ball and the rollers inside."),
    L("Pencere, menü ve sürükle-bırak gerçeğinde de kursta olduğu gibidir. Mac'te menü çubuğu her zaman ekranın en üstündedir.", "Windows, menus and drag and drop work just like in the course. On the Mac, the menu bar is always at the very top of the screen."),
  ],
  alto: [
    L("Gerçek bir Alto'yu ancak müzelerde görürsün: hiçbir zaman normal bir ürün olarak satılmadı, araştırmacılara ve üniversitelere verildi.", "You will only see a real Alto in a museum: it was never sold as a regular product; it went to researchers and universities."),
    L("Ekranı dik (portre) durur, bir kâğıt sayfasını tam gösterecek biçimde.", "Its screen stands upright (portrait), so it can show a whole page of paper."),
    L("Bravo editörü belgeyi ekranda basılacağı gibi gösteren (WYSIWYG) ilk programlardandır; bir müzede çalışırken görürsen buna dikkat et.", "The Bravo editor was one of the first programs to show a document on screen as it would print (WYSIWYG); look for that if you see one running in a museum."),
    L("Bugün kullandığın pencere, simge ve fare fikrinin kökü burada: Mac ve Windows bu fikirleri ürüne dönüştürdü.", "The windows, icons and mouse you use today start here: the Mac and Windows turned these ideas into products."),
  ],
  dospc: [
    L("Ayarları tutan pil bitince saat sıfırlanır ve 'CMOS checksum error' gibi bir uyarı çıkar: ilk iş pili değiştirirsin.", "When the battery that keeps the settings dies, the clock resets and a warning like 'CMOS checksum error' appears: the first fix is a new battery."),
    L("BIOS'a girme tuşu üreticiye göre değişir (Del, F1, F2, Ctrl+Alt+Esc gibi): açılışta ekranın altındaki yazıyı oku.", "The key to enter the BIOS depends on the maker (Del, F1, F2, Ctrl+Alt+Esc and others): read the line at the bottom of the start-up screen."),
    L("Bu kuşakta sabit disk ayarları elle girilebiliyordu; pil biterse yeniden girmen gerekebilir, o yüzden diskin üstündeki etiketi not et.", "In this generation hard disk settings could be entered by hand; if the battery dies you may need them again, so note the label on the drive."),
    L("Kursta yazdığın DOS komutları (dir, cd, mkdir) bugün Windows'un komut isteminde, bash komutları da her Linux'ta ve macOS terminalinde hâlâ çalışır.", "The DOS commands from the course (dir, cd, mkdir) still work in today's Windows command prompt, and the bash commands work in every Linux and the macOS terminal."),
  ],
  winpc: [
    L("UEFI/BIOS'a açılışta F2, Del ya da F10 gibi bir tuşla girilir. Windows 10 ve 11'de Ayarlar > Kurtarma > Gelişmiş başlangıç yolu da UEFI ayarlarına götürür.", "You enter UEFI/BIOS with a key such as F2, Del or F10 at start-up. In Windows 10 and 11, Settings > Recovery > Advanced startup also leads to the UEFI settings."),
    L("Secure Boot ya da TPM ayarını değiştirmeden önce BitLocker kurtarma anahtarını kaydet: bu ayarlar değişince Windows açılışta anahtarı isteyebilir.", "Save your BitLocker recovery key before changing Secure Boot or TPM settings: after such a change Windows may ask for the key at start-up."),
    L("Parça değiştirmeden önce fişi çek ve kasaya dokunarak statik elektriği boşalt. Bellek modülü çentiği sayesinde tek yönde oturur; dizüstülerde bellek çoğu zaman lehimlidir ve değişmez.", "Unplug before changing parts and touch the case to discharge static. A memory module fits only one way thanks to its notch; in laptops memory is often soldered and cannot be changed."),
    L("Görev Yöneticisi (Ctrl+Shift+Esc) işlemci, bellek ve disk kullanımını gösterir: kursta gördüğün değerleri kendi bilgisayarında karşılaştır.", "Task Manager (Ctrl+Shift+Esc) shows processor, memory and disk use: compare what you saw in the course with your own computer."),
  ],
  mac: [
    L("Mac'te BIOS ekranı yoktur: Intel Mac'lerde açılışta Option tuşu disk seçtirir, Apple Silicon Mac'lerde güç düğmesini basılı tutmak başlangıç seçeneklerini açar.", "A Mac has no BIOS screen: on Intel Macs, holding Option at start-up lets you pick a disk; on Apple silicon Macs, holding the power button opens the startup options."),
    L("Apple menüsündeki 'Bu Mac Hakkında' işlemciyi, belleği ve macOS sürümünü gösterir.", "'About This Mac' in the Apple menu shows the processor, memory and macOS version."),
    L("Terminal (Uygulamalar > İzlenceler) açılır ve Linux kursundaki ls, cd, mkdir komutları burada da çalışır.", "Open Terminal (Applications > Utilities) and the ls, cd and mkdir commands from the Linux course work there too."),
    L("Apple Silicon'da bellek yongayla aynı paketin içindedir ve sonradan artırılamaz: satın alırken ihtiyacını baştan seç.", "On Apple silicon the memory sits in the same package as the chip and cannot be upgraded later: choose what you need when you buy."),
  ],
  retroconsole: [
    L("Kartuş çalışmıyorsa sorun çoğu zaman kirli kontaklardır: izopropil alkollü pamuklu çubukla temizlenir. Üflemek nem bırakır ve işi bozar.", "If a cartridge will not start, the contacts are usually dirty: clean them with a cotton swab and isopropyl alcohol. Blowing into it leaves moisture and makes it worse."),
    L("Eski konsollar TV'ye RF ya da kompozit kabloyla bağlanır; modern düz ekranlarda görüntü gecikebilir ya da hiç alınamayabilir.", "Old consoles connect with RF or composite cables; on modern flat screens the picture may lag or not appear at all."),
    L("Kayıt tutan kartuşların içinde küçük bir pil vardır; pil bitince kayıtlar silinir. Pilli el konsolunda pili uzun süre içinde bırakma, sızabilir.", "Cartridges that keep saves have a small battery inside; when it dies the saves are lost. Do not leave batteries in a handheld for long, they can leak."),
    L("Burada çalışan demo ROM'lar müzenin kendi programlarıdır. Gerçek konsolda kendi yazdığın bir ROM'u çalıştırmak için yazılabilir 'flash kartuş' kullanılır.", "The demo ROMs here are the museum's own programs. To run a ROM you wrote on a real console, you use a writable 'flash cartridge'."),
  ],
  discconsole: [
    L("Disk okunmuyorsa önce diski ortadan dışa doğru düz çizgilerle temizle; sorun sürerse lazer kafası yaşlanmış olabilir.", "If a disc will not read, first wipe it in straight lines from the center outward; if it still fails, the laser may be worn."),
    L("Kayıtlar hafıza kartında (PlayStation) ya da dahili diskte (Xbox) durur: kayıt yapılırken kartı çıkarma.", "Saves live on a memory card (PlayStation) or the internal disk (Xbox): do not remove the card while saving."),
    L("Modeline göre kompozit yerine S-Video ya da komponent kablo çok daha net görüntü verir.", "Depending on the model, S-Video or component cables give a much sharper picture than composite."),
    L("Isı eski elektroniğin düşmanıdır: havalandırma deliklerini kapatma, tozu temizle.", "Heat is the enemy of old electronics: keep the vents clear and clean out the dust."),
  ],
  modernconsole: [
    L("Depolama gerçekten yükseltilebilir: PS4'te 2,5 inç disk, PS5'te M.2 yuvası, Switch'te microSD, Switch 2'de microSD Express, Steam Deck'te M.2 2230 SSD.", "Storage really can be upgraded: a 2.5-inch drive in the PS4, the M.2 slot in the PS5, microSD in the Switch, microSD Express in the Switch 2, an M.2 2230 SSD in the Steam Deck."),
    L("Yükseltmeden önce sistem yazılımını güncelle ve kayıtlarını yedekle (bulut ya da harici disk).", "Before upgrading, update the system software and back up your saves (cloud or external drive)."),
    L("Kasayı açmadan önce üreticinin kendi kılavuzunu oku; Steam Deck'te ilk adım pili depolama moduna almaktır.", "Read the maker's own guide before opening the case; on the Steam Deck the first step is putting the battery into storage mode."),
    L("Ebeveyn denetimleri ve oyun süresi sınırları konsolun ayarlarında ve üreticinin telefon uygulamasında bulunur.", "Parental controls and play-time limits are in the console settings and in the maker's phone app."),
  ],
  oldphone: [
    L("Bu telefonların kullandığı analog (1G) şebekeler kapatıldı, 2G de birçok ülkede kapatılıyor: çoğu bugün arama yapamaz.", "The analog (1G) networks these phones used have been shut down, and 2G is closing in many countries: most cannot make calls today."),
    L("Eski şarjlı piller (NiCd, NiMH) şişebilir ya da akabilir: cihazı saklayacaksan pili çıkar.", "Old rechargeable batteries (NiCd, NiMH) can swell or leak: take the battery out if you store the device."),
    L("Analog görüşmeler şifresizdi: o yıllarda basit bir telsiz alıcısıyla dinlenebiliyordu. Sayısal (2G) şebekeler şifrelemeyi getirdi.", "Analog calls were not encrypted: back then they could be overheard with a simple radio scanner. Digital (2G) networks brought encryption."),
  ],
  pda: [
    L("Pilleri uzun süre içinde bırakma, akabilir. Bazı modellerde veriler bellekte pille tutulur: piller uzun süre çıkarılınca kayıtlar silinir.", "Do not leave batteries in for long, they can leak. On some models data is kept in battery-backed memory: if the batteries stay out too long, it is erased."),
    L("Palm verileri HotSync ile masaüstü bilgisayara eşitlenirdi; bugün bunun için eski bir bilgisayar ve beşik (cradle) gerekir.", "Palm data was synced to a desktop computer with HotSync; today that needs an old computer and the cradle."),
    L("Palm'da harfler kursta olduğu gibi tek darbeyle (Graffiti) çizilir; Newton ise el yazısını bütün olarak tanımaya çalışırdı. Ekran basınca duyarlıdır, kalemle hafifçe bastırmak yeter.", "On the Palm, letters are drawn in single strokes (Graffiti) as in the course; the Newton tried to read whole handwritten words. The screen is pressure-sensitive, so a light touch with the stylus is enough."),
  ],
  smart: [
    L("Cihazı satmadan ya da vermeden önce yedek al, hesabından çıkış yap ve sıfırla; yoksa yeni sahibi cihazı etkinleştiremez (Etkinleştirme Kilidi).", "Before selling or giving the device away, back it up, sign out of your account and reset it; otherwise the new owner cannot activate it (Activation Lock)."),
    L("Güncelleme almayan eski iPhone ve Android'lerle bankacılık gibi önemli işler yapma.", "Do not use old iPhones and Androids that no longer get updates for important things like banking."),
    L("Pil durumunu Ayarlar > Pil bölümünde görürsün; şişen pil tehlikelidir, cihazı kullanmayı bırak.", "You can see battery health under Settings > Battery; a swollen battery is dangerous, stop using the device."),
    L("Kaydırma ve iki parmakla büyütme gerçeğinde de kursta olduğu gibidir. İlk iPhone'da kopyala-yapıştır yoktu, 2009'da iPhone OS 3.0 ile geldi.", "Swiping and pinch to zoom work just like in the course. The first iPhone had no copy and paste; it arrived with iPhone OS 3.0 in 2009."),
  ],
};

const GROUP_OF = {
  altair: "vintage8", apple2: "vintage8", pet: "vintage8", trs80: "vintage8", c64: "vintage8", spectrum: "vintage8",
  mac128: "vintage16", amiga: "vintage16", atarist: "vintage16", alto: "alto",
  ibmpcat: "dospc", win1: "dospc", win3: "dospc", linux: "dospc", pentium: "dospc", win95: "dospc",
  winxp: "winpc", tabletpc: "winpc", athlon64: "winpc", core: "winpc", win10: "winpc", win11: "winpc", copilotpc: "winpc", pantherlake: "winpc",
  macosx: "mac", m1: "mac",
  odyssey: "retroconsole", atari2600: "retroconsole", nes: "retroconsole", gameboy: "retroconsole",
  ps1: "discconsole", ps2: "discconsole", xbox: "discconsole",
  ps4: "modernconsole", ps5: "modernconsole", switch: "modernconsole", switch2: "modernconsole", steamdeck: "modernconsole",
  dynatac: "oldphone", simon: "oldphone", nokia9000: "oldphone", gridpad: "pda", newton: "pda", palm: "pda",
  iphone: "smart", htcdream: "smart", iphone18: "smart", ipad: "smart", ipadpro: "smart",
};

/** Checklist lines for a device in the given language, or [] if it has none. */
export function realChecklist(id, lang) { return (REAL_GROUPS[GROUP_OF[id]] || []).map((x) => x[lang === "en" ? "en" : "tr"]); }
