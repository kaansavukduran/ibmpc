// A guided walk through the parts inside the case: one part at a time, plain words first.
// Each stop: the part, one simple sentence, an everyday comparison; the detailed card folds away.
export const TOUR = [
  { part: "psu", name: "Güç kaynağı", t: "Prizdeki elektriği, çiplerin kullanabileceği küçük gerilimlere çevirir. Fanı içeriyi serin tutar.", like: "Telefon şarj aletinin büyük ağabeyi." },
  { part: "cpu", name: "İşlemci (Intel 8088)", t: "Bilgisayarın beyni. Yazdığın her komutu o yürütür, saniyede yaklaşık 4,77 milyon adımla.", like: "Mutfaktaki aşçı: tarifi adım adım uygular." },
  { part: "ram", name: "RAM (çalışma belleği)", t: "Program çalışırken bilgiler burada durur. Elektrik gidince içi silinir.", like: "Masanın üstü: çalışırken kâğıtları oraya koyarsın, iş bitince toplanır." },
  { part: "rom", name: "ROM (BIOS)", t: "Elektrik gidince de silinmeyen bellek. Açılışta ilk çalışan program, BIOS, burada yazılı.", like: "Duvara çakılı talimat levhası: hep aynı, değişmez." },
  { part: "crystal", name: "Kristal", t: "Saniyede milyonlarca kez titreyen küçük bir kuvars. Bütün çipler bu ritimle aynı anda çalışır.", like: "Orkestranın metronomu." },
  { part: "support", name: "Yardımcı çipler", t: "İşlemcinin yardımcıları: saati tutar, tuşa basınca işlemciyi uyarır, disketten okunanı belleğe taşır.", like: "Aşçının yanındaki komiler." },
  { part: "fpu", name: "Boş soket (8087)", t: "İstenirse buraya matematik yardımcısı takılırdı. Ondalıklı hesapları çok hızlandırırdı.", like: "Arabaya sonradan takılabilen turbo." },
  { part: "dipsw", name: "DIP anahtarları", t: "Ayar menüsü yoktu: bellek ve sürücü sayısı bu minik anahtarlarla elle ayarlanırdı.", like: "Sigorta kutusundaki şalterler." },
  { part: "slots", name: "Genişleme yuvaları", t: "Kartlar buraya takılır. Başka firmalar da kart yapabildiği için IBM PC çok yaygınlaştı.", like: "Duvardaki prizler: ne lazımsa takarsın." },
  { part: "cga", name: "Ekran kartı (CGA)", t: "Ekrandaki yazıyı ve resmi üretir, kablosuyla monitöre gönderir.", like: "Ressam: işlemci ne derse onu çizer." },
  { part: "fdc", name: "Disket kartı ve kablosu", t: "İki disket sürücüsünü yönetir. Gri şerit kablo kartı sürücülere bağlar.", like: "Kütüphanedeki görevli: rafa gider, kitabı getirir." },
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
