// A guided walk through the parts inside the case: one part at a time, plain words first.
// Each stop: the part, one simple sentence, an everyday comparison; the detailed card folds away.
export const TOUR = [
  { part: "psu", name: "Güç kaynağı", t: "Prizdeki elektriği, çiplerin kullanabileceği küçük gerilimlere çevirir. Fanı içeriyi serin tutar.", like: "Telefon şarj aletinin büyük ağabeyi." },
  { part: "cpu", name: "İşlemci (Intel 8088)", t: "Komutları yürütür. Saati saniyede yaklaşık 4,77 milyon kez vurur. Bir komut birkaç saat çevrimi sürer.", like: "Mutfaktaki aşçı: tarifi adım adım uygular." },
  { part: "ram", name: "RAM (çalışma belleği)", t: "Program çalışırken bilgiler burada durur. Elektrik gidince içi silinir.", like: "Masanın üstü: çalışırken kâğıtları oraya koyarsın, iş bitince toplanır." },
  { part: "rom", name: "ROM (BIOS)", t: "Elektrik gidince de silinmeyen bellek. Açılışta ilk çalışan program, BIOS, burada yazılı.", like: "Duvara çakılı talimat levhası: hep aynı, değişmez." },
  { part: "crystal", name: "Kristal", t: "Saniyede milyonlarca kez titreyen küçük bir kuvars. 8284 bu ritmi üçe bölerek işlemci saatini üretir.", like: "Orkestranın metronomu." },
  { part: "support", name: "Yardımcı çipler", t: "İşlemcinin yardımcıları: saati tutar, tuşa basınca işlemciyi uyarır, disketten okunanı belleğe taşır.", like: "Aşçının yanındaki komiler." },
  { part: "fpu", name: "Boş soket (8087)", t: "İstenirse buraya matematik yardımcısı takılırdı. Ondalıklı hesapları çok hızlandırırdı.", like: "Arabaya sonradan takılabilen turbo." },
  { part: "dipsw", name: "DIP anahtarları", t: "Ayar menüsü yoktu: bellek ve sürücü sayısı bu minik anahtarlarla elle ayarlanırdı.", like: "Sigorta kutusundaki şalterler." },
  { part: "slots", name: "Genişleme yuvaları", t: "Kartlar buraya takılır. Başka firmalar da kart yapabildiği için IBM PC çok yaygınlaştı.", like: "Duvardaki prizler: ne lazımsa takarsın." },
  { part: "cga", name: "Ekran kartı (CGA)", t: "Ekrandaki yazıyı ve resmi üretir, kablosuyla monitöre gönderir.", like: "Ressam: işlemci ne derse onu çizer." },
  { part: "fdc", name: "Disket kartı", t: "İki disket sürücüsünü yönetir. Gri şerit kablo kartı sürücülere bağlar.", like: "Kütüphanedeki görevli: rafa gider, kitabı getirir." },
  { part: "driveA", name: "Disket sürücüsü", t: "Disketi döndürür, okuma kafasıyla üstündeki bilgiyi okur ve yazar.", like: "Pikap: plak döner, iğne okur." },
  { part: "speaker", name: "Hoparlör", t: "Tek küçük hoparlör. Açılıştaki bip sesi ve basit melodiler buradan çıkar.", like: "Kapı zili kadar basit." },
];

// Parts that can come out, where they rest on the desk (world x, z) and what happens without them.
export const REMOVABLE = {
  psu: { spot: [-84, 30], out: "Güç kaynağı yok: şaltere basınca hiçbir şey olmaz, çünkü içeri elektrik gelmez." },
  cpu: { spot: [-34, 58], out: "İşlemci yok: fan döner ama hiçbir şey çalışmaz. Ekran karanlık kalır, çünkü komutları yürütecek kimse yok." },
  ram: { spot: [-38, 44], out: "Bellek yok: açılış testi (POST) daha başta durur. Gerçek 5150 bip sesleriyle uyarır, ekrana bir şey gelmez." },
  rom: { spot: [-38, 32], out: "BIOS yok: işlemci açılınca çalıştıracak ilk programı bulamaz. Ekran karanlık kalır." },
  cga: { spot: [-58, 42], out: "Ekran kartı yok: bilgisayar çalışır ama monitöre görüntü gitmez. Gerçek 5150 bir uzun, iki kısa bip verir." },
  fdc: { spot: [-48, 42], out: "Disket kartı yok: sürücüler okunamaz, DOS yüklenmez. Gerçek 5150 disket yerine ROM'daki Cassette BASIC'i açardı." },
  driveA: { spot: [-82, 56], out: "A: sürücüsü yok: sistem disketi okunamaz, DOS yüklenmez." },
  speaker: { spot: [-96, 60], out: "Hoparlör yok: bilgisayar çalışır, sadece bip sesleri çıkmaz." },
};

// Reuse the tour ids on the parts bench and keep the same desk positions in both languages.
const EN = {
  psu: ["Power supply", "Converts mains power to low voltages and draws air through the case.", "A large charger.", "Without power the switch has no effect."],
  cpu: ["Intel 8088 processor", "Executes instructions. Its clock ticks 4.77 million times per second. Instructions take several ticks.", "A cook following a recipe.", "The fan can run, but no instructions execute."],
  ram: ["Working memory", "Holds live programs and data until power goes off.", "Papers on a workbench.", "The power-on memory test cannot finish."],
  rom: ["BIOS and BASIC ROM", "Retains code without power. The BIOS starts first and checks the machine.", "A permanent instruction card.", "The processor has no startup code."],
  crystal: ["Quartz crystal", "Provides a timing reference for the 8284 clock generator.", "A metronome."],
  support: ["Support chips", "Time events, signal key presses and transfer data to memory.", "Kitchen assistants."],
  fpu: ["Empty 8087 socket", "An optional coprocessor accelerated floating-point arithmetic.", "An extra calculator."],
  dipsw: ["DIP switches", "Tiny switches tell the BIOS how much memory and how many drives to expect.", "A row of light switches."],
  slots: ["Expansion slots", "Five 8-bit connectors let other companies add hardware to the PC.", "Sockets on a power strip."],
  cga: ["CGA video adapter", "Converts video memory into text and pictures on the monitor.", "An artist following instructions.", "The PC has no video output."],
  fdc: ["Diskette adapter", "Controls two floppy drives via a separate ribbon cable.", "A librarian fetching a book.", "DOS cannot load from either drive."],
  driveA: ["Floppy drive A", "Spins the disk under a magnetic read/write head.", "A record player.", "The system disk cannot be read."],
  speaker: ["Speaker", "Plays beeps and simple tunes from the timer.", "A doorbell.", "The computer can run silently."],
};

export function hardware(lang) {
  if (lang !== "en") return { TOUR, REMOVABLE };
  return {
    TOUR: TOUR.map(({ part }) => {
      const [name, t, like] = EN[part];
      return { part, name, t, like };
    }),
    REMOVABLE: Object.fromEntries(Object.entries(REMOVABLE).map(([id, item]) => [id, { ...item, out: EN[id][3] }])),
  };
}

export const extraParts = {
  keyboard: ["83 tuşlu klavye", "83-key keyboard", "Tuş hareketini tarama kodu olarak PC’ye yollar.", "Sends scan codes to the PC when you press or release a key."],
  monitor: ["5153 renkli monitör", "5153 colour display", "CGA kartının sayısal sinyalini renkli görüntüye çevirir.", "Turns the digital CGA signal into a colour picture."],
  chassis: ["Şasi ve ön çerçeve", "Chassis and bezel", "Kartları ve sürücüleri taşır.", "Supports the board and drives."],
  board: ["Anakart", "System board", "İşlemci, bellek ve kartlar arasında elektriksel bağlantı kurar.", "Routes signals between processor, memory and adapters."],
  leads: ["Güç kabloları", "Power leads", "Anakarta ve sürücülere düşük gerilim taşır.", "Deliver low voltages to the board and drives."],
  ribbon: ["Veri şeridi", "Data ribbon", "Sürücüler ile disket kartı arasında veri ve denetim sinyallerini taşır.", "Carries data and control signals between drives and adapter."],
  cover: ["Kasa kapağı", "Case cover", "İç parçaları korur ve hava akışını yönlendirir.", "Protects components and guides cooling air."],
  driveB: ["Disket sürücüsü B", "Floppy drive B", "İkinci disketi okur ve yazar.", "Reads and writes the second disk."],
};
