// Course (PLAN §9), first slice. Each lesson: goal, steps, an "in real life" note, a part shown in 3D
// and an action that opens the part of the app where the lesson is practised. No quiz, no score (Kaan, 2026-12-09).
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
  action: Action;
  /** Part shown in 3D in "Parts up close" (src/explore/models.ts). */
  show?: string;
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
    id: "c1-parts", show: "ssd", chapter: 1, title: l("Beş ana parça", "The five main parts"),
    goal: l("İşlemci, bellek, depolama, ekran kartı ve güç kaynağının görevini söyleyebilmek.", "Say what the CPU, memory, storage, graphics card and power supply do."),
    steps: [
      l("İşlemci (CPU) komutları çalıştırır.", "The CPU runs the instructions."),
      l("Bellek (RAM) çalışan işin verisini tutar; elektrik kesilince silinir.", "Memory (RAM) holds the data of the running work; it is erased when power goes off."),
      l("Depolama (SSD) dosyaları kalıcı tutar.", "Storage (SSD) keeps files permanently."),
      l("Ekran kartı (GPU) görüntüyü hesaplar.", "The graphics card (GPU) computes the picture."),
      l("Güç kaynağı (PSU) prizdeki elektriği parçaların gerilimlerine çevirir.", "The power supply (PSU) turns mains power into the voltages the parts use."),
    ],
    real: l("Anakart hepsini birbirine bağlar; kendisi hesap yapmaz.", "The motherboard connects them all; it does not compute itself."),
    action: "none",
  },
  {
    id: "c2-socket", show: "cpu", chapter: 2, title: l("Soket ve yonga seti", "Socket and chipset"),
    goal: l("İşlemci ile anakartın uyumunu iki adımda kontrol edebilmek.", "Check CPU and motherboard compatibility in two steps."),
    steps: [
      l("İşlemcinin soketini bulun (ör. AM5, LGA1700).", "Find the CPU's socket (e.g. AM5, LGA1700)."),
      l("Anakartın soketi aynı olmalı.", "The board's socket must be the same."),
      l("Yonga setinin o işlemci neslini desteklediğini kontrol edin.", "Check that the chipset supports that CPU generation."),
      l("Destek \"BIOS güncellemesi gerekir\" ise kartın BIOS Flashback özelliği olup olmadığına bakın.", "If support says \"BIOS update needed\", check that the board has BIOS Flashback."),
    ],
    real: l("Aynı soket her işlemciyi garanti etmez. Uyumluluk panelindeki sarı uyarılar bu durumu gösterir.", "The same socket does not guarantee every CPU. The yellow warnings in the compatibility panel show this case."),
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
    action: "none",
  },
  {
    id: "c3-ram", show: "ram", chapter: 3, title: l("Bellek doğru yuvaya", "Memory in the right slots"),
    goal: l("İki modülü çift kanal yuvalarına takabilmek.", "Fit two modules in the dual-channel slots."),
    steps: [
      l("Kılavuzda çift kanal için önerilen yuvaları bulun (çoğu kartta A2 ve B2).", "Find the slots the manual gives for dual channel (A2 and B2 on most boards)."),
      l("Mandalları açın.", "Open the latches."),
      l("Çentiği hizalayın ve iki ucuna eşit bastırın.", "Line up the notch and press both ends evenly."),
      l("Tık sesini duyun; mandal kendiliğinden kapanır.", "Hear the click; the latch closes by itself."),
    ],
    real: l("Yan yana iki yuva çoğu kartta aynı kanaldır: bant genişliği yarıya iner.", "On most boards two neighbouring slots share a channel: bandwidth halves."),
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
    action: "bios",
  },
  {
    id: "c5-xmp", show: "ram", chapter: 5, title: l("XMP/EXPO ve Windows 11 ayarları", "XMP/EXPO and Windows 11 settings"),
    goal: l("Yeni bir PC'de BIOS'ta ilk üç ayarı yapabilmek.", "Make the first three BIOS settings on a new PC."),
    steps: [
      l("Del veya F2 ile kuruluma girin.", "Enter setup with Del or F2."),
      l("Bellek profilini (XMP veya EXPO) açın.", "Enable the memory profile (XMP or EXPO)."),
      l("Güvenlik sekmesinde TPM ve Secure Boot'u açın; CSM'yi kapatın.", "In the security tab enable TPM and Secure Boot; disable CSM."),
      l("F10 ile kaydedin ve değişiklik listesini okuyun.", "Save with F10 and read the change list."),
    ],
    real: l("Profil kapalıyken bellek JEDEC hızında çalışır; kutudaki hıza ulaşmaz.", "With the profile off, memory runs at JEDEC speed; it does not reach the speed on the box."),
    action: "bios",
  },
  {
    id: "c7-read", show: "gpu", chapter: 7, title: l("Benchmark'ı doğru okumak", "Reading a benchmark correctly"),
    goal: l("Tek çekirdek, çok çekirdek ve bellek sonucunun neye bağlı olduğunu söyleyebilmek.", "Say what single-core, multi-core and memory results depend on."),
    steps: [
      l("Bir kurulumu A olarak saklayın.", "Keep one build as A."),
      l("Yalnız bir parçayı veya bir BIOS ayarını değiştirin.", "Change only one part or one BIOS setting."),
      l("Yüzde farka bakın: hangi ölçüt değişti, hangisi değişmedi?", "Look at the percentage: which metric changed, which did not?"),
    ],
    real: l("Bu uygulamanın sayıları model tahminidir. Gerçek testlerde de tek değişken değiştirmek temel kuraldır.", "This app's numbers are model estimates. In real testing, changing one variable at a time is also the basic rule."),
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
    action: "lab",
  },
];

/** Course progress: lessons the user opened ("seen"), kept in localStorage. */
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
