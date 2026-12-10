// Fault lab (PLAN §9): the PC comes with one hidden fault. The user reads the symptoms, runs checks and names the cause.
// The texts are general troubleshooting knowledge, not one maker's manual: LED and beep meanings differ between boards.
import type { L } from "../data/schema";
import type { DebugLed } from "../bios/model";

const l = (tr: string, en: string): L => ({ tr, en });

export type CheckId = "psuSwitch" | "fpanel" | "eps" | "atx24" | "ram" | "gpuPower" | "monitor" | "biosVer" | "fans" | "xmp" | "slots";

export interface Symptoms {
  /** Lights on the board when the PSU is switched on (standby). */
  standby: boolean;
  /** Fans turn after the power button. */
  fans: boolean;
  led: DebugLed | null;
  screen: L;
  extra?: L;
}

export interface Fault {
  id: string;
  title: L;
  symptoms: Symptoms;
  /** The check that shows the cause, and what it shows. */
  reveal: CheckId;
  finding: L;
  fix: L;
  why: L;
}

export const CHECKS: Record<CheckId, { label: L; normal: L }> = {
  psuSwitch: { label: l("Güç kaynağı anahtarı ve fiş", "PSU switch and plug"), normal: l("Anahtar I konumunda, fiş prizde.", "The switch is at I, the plug is in the socket.") },
  fpanel: { label: l("Ön panel pinleri (PWR_SW)", "Front-panel pins (PWR_SW)"), normal: l("Güç düğmesi kablosu PWR_SW pinlerinde.", "The power button lead is on the PWR_SW pins.") },
  eps: { label: l("İşlemci güç kablosu (EPS 8 pin)", "CPU power cable (EPS 8-pin)"), normal: l("EPS fişi takılı ve mandalı kapalı.", "The EPS plug is in and its latch is closed.") },
  atx24: { label: l("24 pin ana güç kablosu", "24-pin main power cable"), normal: l("24 pin fiş tam oturmuş.", "The 24-pin plug is fully seated.") },
  ram: { label: l("Bellek modülleri yerine oturmuş mu", "Memory modules seated"), normal: l("İki modül de oturmuş, mandallar kapalı.", "Both modules are seated, the latches are closed.") },
  slots: { label: l("Bellek hangi yuvalarda", "Which memory slots"), normal: l("Modüller kılavuzdaki çift kanal yuvalarında (A2 ve B2).", "The modules are in the manual's dual-channel slots (A2 and B2).") },
  gpuPower: { label: l("Ekran kartı güç kabloları", "Graphics card power cables"), normal: l("Kartın tüm güç girişleri dolu.", "All of the card's power inputs are filled.") },
  monitor: { label: l("Monitör kablosu hangi çıkışta", "Which output has the monitor cable"), normal: l("Kablo ekran kartının çıkışında; monitör doğru girişe ayarlı.", "The cable is on the graphics card's output; the monitor is set to the right input.") },
  biosVer: { label: l("BIOS sürümü ve işlemci desteği", "BIOS version and CPU support"), normal: l("BIOS sürümü bu işlemciyi destekliyor.", "The BIOS version supports this CPU.") },
  fans: { label: l("Fan yönleri ve kabloları", "Fan directions and cables"), normal: l("Önden emiş, arkadan ve üstten atış; işlemci fanı CPU_FAN'da.", "Intake at the front, exhaust at the back and top; the CPU fan is on CPU_FAN.") },
  xmp: { label: l("BIOS bellek ayarı ve bellek testi", "BIOS memory setting and memory test"), normal: l("Bellek varsayılan hızda; bellek testinde hata yok.", "Memory at default speed; no errors in the memory test.") },
};

const noScreen = l("Görüntü yok.", "No picture.");

export const FAULTS: Fault[] = [
  {
    id: "psu-off", title: l("Güç kaynağı anahtarı kapalı", "PSU switch off"),
    symptoms: { standby: false, fans: false, led: null, screen: noScreen, extra: l("Düğmeye basınca hiçbir şey olmuyor; kartta hiç ışık yok.", "Nothing happens at the button; no light on the board at all.") },
    reveal: "psuSwitch", finding: l("Güç kaynağının arkasındaki anahtar O (kapalı) konumunda.", "The switch at the back of the PSU is at O (off)."),
    fix: l("Anahtarı I konumuna alın.", "Set the switch to I."),
    why: l("Kartta bekleme ışığı bile yoksa elektrik karta hiç gelmiyor. İlk bakılacak yer fiş ve anahtardır.", "With not even a standby light, no power reaches the board. Look at the plug and the switch first."),
  },
  {
    id: "fpanel", title: l("Güç düğmesi yanlış pinlerde", "Power button on the wrong pins"),
    symptoms: { standby: true, fans: false, led: null, screen: noScreen, extra: l("Kartın bekleme ışığı yanıyor ama düğmeye basınca hiçbir şey olmuyor.", "The board's standby light is on, but nothing happens at the button.") },
    reveal: "fpanel", finding: l("Güç düğmesi kablosu RESET pinlerine takılmış.", "The power button lead is on the RESET pins."),
    fix: l("Kabloyu kılavuzdaki PWR_SW pinlerine takın.", "Move the lead to the PWR_SW pins in the manual."),
    why: l("Bekleme ışığı varsa güç kaynağı çalışıyor. Düğme sinyali karta ulaşmıyor: ön panel kablosu yanlış yerde.", "A standby light means the PSU works. The button signal does not reach the board: the front-panel lead is in the wrong place."),
  },
  {
    id: "no-eps", title: l("İşlemci güç kablosu takılı değil", "CPU power cable not connected"),
    symptoms: { standby: true, fans: true, led: "CPU", screen: noScreen },
    reveal: "eps", finding: l("Kartın sol üstündeki 8 pin EPS girişi boş.", "The 8-pin EPS input at the board's top left is empty."),
    fix: l("Güç kaynağının CPU/EPS kablosunu takın (PCIe kablosunu değil).", "Connect the PSU's CPU/EPS cable (not a PCIe cable)."),
    why: l("Fanlar döner çünkü 24 pin takılı. İşlemci EPS'ten beslenir; besleme yoksa POST CPU aşamasında durur.", "The fans spin because the 24-pin is in. The CPU is fed through EPS; without it POST stops at the CPU stage."),
  },
  {
    id: "loose-ram", title: l("Bellek modülü tam oturmamış", "Memory module not fully seated"),
    symptoms: { standby: true, fans: true, led: "DRAM", screen: noScreen, extra: l("Bazı kartlarda tekrarlayan uzun bip.", "On some boards, repeated long beeps.") },
    reveal: "ram", finding: l("B2'deki modülün bir ucu kalkık; mandal kapanmamış.", "One end of the module in B2 is raised; its latch did not close."),
    fix: l("Modülü çıkarın, çentiği hizalayın, iki ucuna eşit bastırıp tık sesini duyun.", "Take the module out, line up the notch, press both ends evenly until it clicks."),
    why: l("DRAM ışığı bellek eğitiminde takıldığını gösterir. En sık neden: tam oturmamış modül.", "The DRAM light shows a stop in memory training. The most common cause: a module not fully seated."),
  },
  {
    id: "gpu-power", title: l("Ekran kartı güç kablosu eksik", "Graphics card power cable missing"),
    symptoms: { standby: true, fans: true, led: "VGA", screen: noScreen, extra: l("Bazı kartlar \"güç kablosunu takın\" uyarı ışığı yakar.", "Some cards light a \"connect power\" warning light.") },
    reveal: "gpuPower", finding: l("Kartın iki 8 pin girişinden biri boş.", "One of the card's two 8-pin inputs is empty."),
    fix: l("Ayrı PCIe kablolarıyla tüm girişleri doldurun.", "Fill all inputs with separate PCIe cables."),
    why: l("VGA ışığı ekran kartının başlatılamadığını gösterir. Yuvadan 75 W gelir; büyük kartlar ek kablo ister.", "The VGA light shows the graphics card did not start. The slot gives 75 W; large cards need extra cables."),
  },
  {
    id: "monitor-igpu", title: l("Monitör anakart çıkışına takılı", "Monitor on the motherboard output"),
    symptoms: { standby: true, fans: true, led: null, screen: noScreen, extra: l("Tüm LED'ler sönüyor (POST tamam); tek kısa bip. Monitör \"sinyal yok\" diyor.", "All LEDs go off (POST done); one short beep. The monitor says \"no signal\".") },
    reveal: "monitor", finding: l("Kablo anakartın HDMI çıkışında. Ekran kartı takılıyken görüntü kartın çıkışından gelir.", "The cable is on the motherboard's HDMI output. With a graphics card in, the picture comes from the card's output."),
    fix: l("Kabloyu ekran kartının çıkışına takın.", "Move the cable to the graphics card's output."),
    why: l("POST tamamlandıysa donanım çalışıyor. Sorun görüntünün yolunda: kablo, giriş seçimi veya yanlış çıkış.", "If POST completes, the hardware works. The problem is on the picture's path: cable, input setting or wrong output."),
  },
  {
    id: "bios-old", title: l("BIOS yeni işlemciyi tanımıyor", "BIOS does not know the new CPU"),
    symptoms: { standby: true, fans: true, led: "CPU", screen: noScreen, extra: l("Kart ve işlemci yeni alındı; kablolar takılı.", "Board and CPU are new; the cables are in.") },
    reveal: "biosVer", finding: l("Kutudaki BIOS sürümü bu işlemci neslinden eski.", "The BIOS version in the box is older than this CPU generation."),
    fix: l("USB belleğe yeni BIOS'u yükleyin ve BIOS Flashback ile güncelleyin (işlemci gerekmez).", "Put the new BIOS on a USB stick and update with BIOS Flashback (no CPU needed)."),
    why: l("Yonga seti işlemciyi destekler ama eski BIOS onu tanımaz. Belirti eksik EPS ile aynıdır; bu yüzden önce kablolar, sonra BIOS sürümü kontrol edilir.", "The chipset supports the CPU, but the old BIOS does not know it. The symptom is the same as a missing EPS cable; check the cables first, then the BIOS version."),
  },
  {
    id: "fan-reversed", title: l("Ön fanlar ters takılmış", "Front fans mounted backwards"),
    symptoms: { standby: true, fans: true, led: null, screen: l("Sistem açılıyor.", "The system boots."), extra: l("Oyunda 10 dakika sonra işlemci 95 °C'ye çıkıyor ve saat düşüyor (kısma).", "After 10 minutes of gaming the CPU reaches 95 °C and the clock drops (throttling).") },
    reveal: "fans", finding: l("Ön fanlar havayı kasadan dışarı üflüyor; kasaya serin hava girmiyor.", "The front fans blow air out of the case; no cool air comes in."),
    fix: l("Fanları çevirin: çerçevedeki ok hava yönünü gösterir. Önden emiş, arkadan atış.", "Turn the fans round: the arrow on the frame shows the airflow. Intake at the front, exhaust at the back."),
    why: l("Yük altında aşırı ısınma hava akışı sorunudur. Fanın açık (ızgarasız) yüzü havayı çeker.", "Overheating under load is an airflow problem. The open (grille-free) side of a fan pulls air in."),
  },
  {
    id: "xmp-unstable", title: l("Bellek profili kararsız", "Memory profile unstable"),
    symptoms: { standby: true, fans: true, led: null, screen: l("Sistem açılıyor.", "The system boots."), extra: l("Oyunlarda rastgele çökme ve mavi ekran; boştayken sorun yok.", "Random crashes and blue screens in games; no problem at idle.") },
    reveal: "xmp", finding: l("BIOS'ta bellek profili işlemcinin desteğinin çok üstünde açık; bellek testi hata buluyor.", "In the BIOS the memory profile runs far above the CPU's support; the memory test finds errors."),
    fix: l("Profili kapatın veya bir alt hıza indirin; sonra testi tekrarlayın.", "Turn the profile off or set one step lower; then repeat the test."),
    why: l("XMP/EXPO bir hız aşırtmadır. İşlemcinin bellek denetleyicisi her hızı taşımayabilir; hata yükte görünür.", "XMP/EXPO is an overclock. The CPU's memory controller may not carry every speed; errors show under load."),
  },
  {
    id: "single-channel", title: l("Bellek yanlış yuvalarda (tek kanal)", "Memory in the wrong slots (single channel)"),
    symptoms: { standby: true, fans: true, led: null, screen: l("Sistem açılıyor.", "The system boots."), extra: l("Benchmark'ta bellek bant genişliği beklenenin yarısı.", "In the benchmark, memory bandwidth is half of what is expected.") },
    reveal: "slots", finding: l("Modüller A1 ve A2'de: ikisi aynı kanalda.", "The modules are in A1 and A2: both on the same channel."),
    fix: l("Modülleri kılavuzdaki A2 ve B2 yuvalarına alın.", "Move the modules to slots A2 and B2 in the manual."),
    why: l("İki modül farklı kanallarda olunca bant genişliği iki katına çıkar. Yan yana iki yuva çoğu kartta aynı kanaldır.", "Two modules on different channels double the bandwidth. On most boards two neighbouring slots are on the same channel."),
  },
];

export class Lab {
  readonly fault: Fault;
  readonly done: CheckId[] = [];
  answer: string | null = null;

  constructor(seedOrId: number | string) {
    this.fault = typeof seedOrId === "string" ? FAULTS.find((f) => f.id === seedOrId)! : FAULTS[Math.abs(Math.floor(seedOrId)) % FAULTS.length]!;
  }

  check(id: CheckId): L {
    if (!this.done.includes(id)) this.done.push(id);
    return id === this.fault.reveal ? this.fault.finding : CHECKS[id].normal;
  }

  diagnose(id: string): boolean {
    this.answer = id;
    return id === this.fault.id;
  }

  get solved() {
    return this.answer === this.fault.id;
  }
}
