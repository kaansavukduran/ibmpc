// Course (PLAN §9), first slice. Each lesson: goal, steps, a "in real life" note, one recall question,
// and an action that opens the part of the app where the lesson is practised.
import type { L } from "../data/schema";

const l = (tr: string, en: string): L => ({ tr, en });

export type Action = "guide" | "bios" | "bench" | "lab" | "none";

export interface Lesson {
  id: string;
  chapter: number;
  title: L;
  goal: L;
  steps: L[];
  real: L;
  question: { q: L; options: L[]; answer: number; explain: L };
  action: Action;
}

export const CHAPTERS: Record<number, L> = {
  1: l("PC neden bu parçalardan oluşur", "Why a PC is made of these parts"),
  2: l("Parça seçimi", "Choosing parts"),
  3: l("Rehberli kurulum", "Guided build"),
  5: l("İlk açılış ve BIOS", "First boot and BIOS"),
  7: l("Benchmark okuma", "Reading benchmarks"),
  8: l("Arıza bulma", "Troubleshooting"),
};

export const LESSONS: Lesson[] = [
  {
    id: "c1-parts", chapter: 1, title: l("Beş ana parça", "The five main parts"),
    goal: l("İşlemci, bellek, depolama, ekran kartı ve güç kaynağının görevini söyleyebilmek.", "Say what the CPU, memory, storage, graphics card and power supply do."),
    steps: [
      l("İşlemci (CPU) komutları çalıştırır.", "The CPU runs the instructions."),
      l("Bellek (RAM) çalışan işin verisini tutar; elektrik kesilince silinir.", "Memory (RAM) holds the data of the running work; it is erased when power goes off."),
      l("Depolama (SSD) dosyaları kalıcı tutar.", "Storage (SSD) keeps files permanently."),
      l("Ekran kartı (GPU) görüntüyü hesaplar.", "The graphics card (GPU) computes the picture."),
      l("Güç kaynağı (PSU) prizdeki elektriği parçaların gerilimlerine çevirir.", "The power supply (PSU) turns mains power into the voltages the parts use."),
    ],
    real: l("Anakart hepsini birbirine bağlar; kendisi hesap yapmaz.", "The motherboard connects them all; it does not compute itself."),
    question: { q: l("Elektrik kesilince hangi parçadaki veri silinir?", "Which part loses its data when power goes off?"), options: [l("SSD", "SSD"), l("RAM", "RAM"), l("Ekran kartı BIOS'u", "Graphics card BIOS")], answer: 1, explain: l("RAM geçicidir. SSD ve BIOS yongaları kalıcıdır.", "RAM is volatile. SSD and BIOS chips are permanent.") },
    action: "none",
  },
  {
    id: "c2-socket", chapter: 2, title: l("Soket ve yonga seti", "Socket and chipset"),
    goal: l("İşlemci ile anakartın uyumunu iki adımda kontrol edebilmek.", "Check CPU and motherboard compatibility in two steps."),
    steps: [
      l("İşlemcinin soketini bulun (ör. AM5, LGA1700).", "Find the CPU's socket (e.g. AM5, LGA1700)."),
      l("Anakartın soketi aynı olmalı.", "The board's socket must be the same."),
      l("Yonga setinin o işlemci neslini desteklediğini kontrol edin.", "Check that the chipset supports that CPU generation."),
      l("Destek \"BIOS güncellemesi gerekir\" ise kartın BIOS Flashback özelliği olup olmadığına bakın.", "If support says \"BIOS update needed\", check that the board has BIOS Flashback."),
    ],
    real: l("Aynı soket her işlemciyi garanti etmez. Uyumluluk panelindeki sarı uyarılar bu durumu gösterir.", "The same socket does not guarantee every CPU. The yellow warnings in the compatibility panel show this case."),
    question: { q: l("AM4 kartta yeni bir AM4 işlemci POST vermiyor; CPU LED'i yanık. En olası neden?", "A new AM4 CPU does not POST on an AM4 board; the CPU LED is on. Most likely cause?"), options: [l("Soket farklı", "Different socket"), l("BIOS sürümü eski", "Old BIOS version"), l("RAM hızı düşük", "Low RAM speed")], answer: 1, explain: l("Soket aynı; işlemci kartın BIOS'undan yeni. BIOS güncellemesi gerekir.", "The socket is the same; the CPU is newer than the board's BIOS. A BIOS update is needed.") },
    action: "bios",
  },
  {
    id: "c2-psu", chapter: 2, title: l("Güç kaynağını boyutlamak", "Sizing the power supply"),
    goal: l("Tepe gücü bulup uygun güç kaynağını seçebilmek.", "Find peak power and pick a suitable power supply."),
    steps: [
      l("İşlemcinin kısa süreli güç sınırını alın (yoksa TDP).", "Take the CPU's short-term power limit (TDP if missing)."),
      l("Ekran kartının kart gücünü ekleyin.", "Add the graphics card's board power."),
      l("Geri kalan sistem için pay ekleyin.", "Add a margin for the rest of the system."),
      l("Toplamın üstünde pay bırakın; kablo sayısını da kontrol edin.", "Leave headroom above the total; check the cable count too."),
    ],
    real: l("Güç yetse bile kablo eksikse kart çalışmaz. 8 pin PCIe kablosu 150 W taşır.", "Even with enough watts, a missing cable stops the card. An 8-pin PCIe cable carries 150 W."),
    question: { q: l("8 pin PCIe kablosu kaç W taşır?", "How many W does an 8-pin PCIe cable carry?"), options: [l("75 W", "75 W"), l("150 W", "150 W"), l("600 W", "600 W")], answer: 1, explain: l("8 pin: 150 W; yuva: 75 W; 12V-2x6: 600 W.", "8-pin: 150 W; slot: 75 W; 12V-2x6: 600 W.") },
    action: "none",
  },
  {
    id: "c3-ram", chapter: 3, title: l("Bellek doğru yuvaya", "Memory in the right slots"),
    goal: l("İki modülü çift kanal yuvalarına takabilmek.", "Fit two modules in the dual-channel slots."),
    steps: [
      l("Kılavuzda çift kanal için önerilen yuvaları bulun (çoğu kartta A2 ve B2).", "Find the slots the manual gives for dual channel (A2 and B2 on most boards)."),
      l("Mandalları açın.", "Open the latches."),
      l("Çentiği hizalayın ve iki ucuna eşit bastırın.", "Line up the notch and press both ends evenly."),
      l("Tık sesini duyun; mandal kendiliğinden kapanır.", "Hear the click; the latch closes by itself."),
    ],
    real: l("Yan yana iki yuva çoğu kartta aynı kanaldır: bant genişliği yarıya iner.", "On most boards two neighbouring slots share a channel: bandwidth halves."),
    question: { q: l("4 yuvalı kartta iki modül için en sık önerilen yuvalar?", "Most common slots for two modules on a 4-slot board?"), options: [l("A1 ve A2", "A1 and A2"), l("A2 ve B2", "A2 and B2"), l("B1 ve B2", "B1 and B2")], answer: 1, explain: l("A2 ve B2 iki ayrı kanaldır. Her zaman kartın kılavuzuna bakın.", "A2 and B2 are two different channels. Always check the board's manual.") },
    action: "guide",
  },
  {
    id: "c5-post", chapter: 5, title: l("POST ve hata ayıklama LED'leri", "POST and debug LEDs"),
    goal: l("POST'un hangi aşamada durduğunu LED'den okuyabilmek.", "Read from the LED where POST stopped."),
    steps: [
      l("Bilgisayarı açın ve LED'leri izleyin: CPU → DRAM → VGA → BOOT.", "Power on and watch the LEDs: CPU → DRAM → VGA → BOOT."),
      l("Bir LED yanık kalırsa o aşamada sorun var.", "If one LED stays lit, that stage has a problem."),
      l("Önce o aşamanın kablolarını ve parçasını kontrol edin.", "First check the cables and part of that stage."),
    ],
    real: l("İlk açılışta bellek eğitimi bir dakikadan uzun sürebilir; DRAM LED'i bu sürede yanar. Hemen müdahale etmeyin.", "On first boot, memory training can take over a minute; the DRAM LED is lit meanwhile. Do not act at once."),
    question: { q: l("VGA LED'i yanık kalıyor. İlk kontrol?", "The VGA LED stays lit. First check?"), options: [l("Ekran kartı güç kabloları", "Graphics card power cables"), l("Fan yönleri", "Fan directions"), l("SATA modu", "SATA mode")], answer: 0, explain: l("VGA aşaması ekran kartını başlatır; eksik güç kablosu en sık nedendir.", "The VGA stage starts the graphics card; a missing power cable is the most common cause.") },
    action: "bios",
  },
  {
    id: "c5-xmp", chapter: 5, title: l("XMP/EXPO ve Windows 11 ayarları", "XMP/EXPO and Windows 11 settings"),
    goal: l("Yeni bir PC'de BIOS'ta ilk üç ayarı yapabilmek.", "Make the first three BIOS settings on a new PC."),
    steps: [
      l("Del veya F2 ile kuruluma girin.", "Enter setup with Del or F2."),
      l("Bellek profilini (XMP veya EXPO) açın.", "Enable the memory profile (XMP or EXPO)."),
      l("Güvenlik sekmesinde TPM ve Secure Boot'u açın; CSM'yi kapatın.", "In the security tab enable TPM and Secure Boot; disable CSM."),
      l("F10 ile kaydedin ve değişiklik listesini okuyun.", "Save with F10 and read the change list."),
    ],
    real: l("Profil kapalıyken bellek JEDEC hızında çalışır; kutudaki hıza ulaşmaz.", "With the profile off, memory runs at JEDEC speed; it does not reach the speed on the box."),
    question: { q: l("Windows 11 kurulumunu hangi ayar engeller?", "Which setting blocks Windows 11 setup?"), options: [l("CSM açık", "CSM enabled"), l("Fan modu sessiz", "Fan mode silent"), l("ReBAR açık", "ReBAR enabled")], answer: 0, explain: l("CSM eski açılış yoludur; Secure Boot ile birlikte çalışmaz.", "CSM is the legacy boot path; it does not work with Secure Boot.") },
    action: "bios",
  },
  {
    id: "c7-read", chapter: 7, title: l("Benchmark'ı doğru okumak", "Reading a benchmark correctly"),
    goal: l("Tek çekirdek, çok çekirdek ve bellek sonucunun neye bağlı olduğunu söyleyebilmek.", "Say what single-core, multi-core and memory results depend on."),
    steps: [
      l("Bir kurulumu A olarak saklayın.", "Keep one build as A."),
      l("Yalnız bir parçayı veya bir BIOS ayarını değiştirin.", "Change only one part or one BIOS setting."),
      l("Yüzde farka bakın: hangi ölçüt değişti, hangisi değişmedi?", "Look at the percentage: which metric changed, which did not?"),
    ],
    real: l("Bu uygulamanın sayıları model tahminidir. Gerçek testlerde de tek değişken değiştirmek temel kuraldır.", "This app's numbers are model estimates. In real testing, changing one variable at a time is also the basic rule."),
    question: { q: l("XMP/EXPO'yu açmak hangi sonucu değiştirir?", "Which result does enabling XMP/EXPO change?"), options: [l("Ekran kartı TFLOPS", "Graphics card TFLOPS"), l("Bellek bant genişliği", "Memory bandwidth"), l("İşlemci tek çekirdek", "CPU single core")], answer: 1, explain: l("Profil bellek hızını yükseltir; bant genişliği hızla doğru orantılıdır.", "The profile raises memory speed; bandwidth is proportional to speed.") },
    action: "bench",
  },
  {
    id: "c8-method", chapter: 8, title: l("Arıza bulma yöntemi", "A method for troubleshooting"),
    goal: l("Belirtiden nedene giden sırayı uygulayabilmek.", "Follow the order from symptom to cause."),
    steps: [
      l("Belirtiyi yazın: ışık var mı, fan dönüyor mu, hangi LED yanık?", "Write down the symptom: is there light, do fans spin, which LED is on?"),
      l("Kolay ve geri alınabilir kontrolle başlayın (kablo, anahtar).", "Start with easy, reversible checks (cable, switch)."),
      l("Her seferde tek şeyi değiştirin.", "Change one thing at a time."),
      l("Tanıyı ancak bir kontrol onu gösterince verin.", "Give the diagnosis only when a check shows it."),
    ],
    real: l("Aynı belirti birden çok nedenden gelebilir: CPU LED'i hem eksik EPS'te hem eski BIOS'ta yanar.", "One symptom can have several causes: the CPU LED lights both with a missing EPS and with an old BIOS."),
    question: { q: l("Kartta hiç ışık yok, düğme bir şey yapmıyor. İlk kontrol?", "No light on the board, the button does nothing. First check?"), options: [l("BIOS sürümü", "BIOS version"), l("Güç kaynağı anahtarı ve fiş", "PSU switch and plug"), l("Bellek yuvaları", "Memory slots")], answer: 1, explain: l("Bekleme ışığı bile yoksa elektrik karta gelmiyor.", "With not even a standby light, no power reaches the board.") },
    action: "lab",
  },
];

/** Course progress: lessons answered correctly, kept in localStorage. */
export const PROGRESS_KEY = "pctopla.course.v1";

export function loadProgress(store: Pick<Storage, "getItem"> | undefined): Set<string> {
  try {
    const v = JSON.parse(store?.getItem(PROGRESS_KEY) ?? "[]");
    return new Set(Array.isArray(v) ? v.filter((x) => LESSONS.some((ls) => ls.id === x)) : []);
  } catch {
    return new Set();
  }
}

export function saveProgress(store: Pick<Storage, "setItem"> | undefined, done: Set<string>) {
  try {
    store?.setItem(PROGRESS_KEY, JSON.stringify([...done]));
  } catch {
    /* private mode: progress lives for this visit only */
  }
}
