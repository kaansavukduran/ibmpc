// 2024: a Copilot+ PC: an ARM or x86 laptop with a 40+ TOPS NPU running Windows 11 and on-device AI features.
import { pcDevice } from "../kits/pcdevice.js";
import { BOOT_UEFI } from "../kits/bios.js";
import { barSplash } from "../kits/splashes.js";

export const AI_RULES = [
  [/npu|nöral|neural/, "NPU, yapay zekâ hesaplarını (çoğunlukla matris çarpımı) çok az enerjiyle yapan özel birimdir. Copilot+ PC'ler en az 40 TOPS, yani saniyede 40 trilyon işlem ister."],
  [/pil|batarya|enerji|battery|power|energy/, "Yapay zekâ işini NPU'ya verince işlemci ve ekran kartı dinlenir: pil daha uzun gider."],
  [/gizlilik|internet|bulut|veri|privacy|cloud|data/, "Bazı özellikler (canlı altyazı, görüntü düzenleme, arama) cihaz üstünde çalışır: veri buluta gitmeden işlenir. Bazıları ise hâlâ bulut ister."],
  [/işlemci|cpu|arm|snapdragon|intel|amd|processor|chip/, "İlk Copilot+ PC'ler 2024'te ARM tabanlı Snapdragon X yongalarıyla çıktı; sonra Intel ve AMD de 40+ TOPS NPU'lu yongalar getirdi."],
  [/merhaba|selam|hello|\bhi\b|hey/, "Merhaba! Bana NPU, pil, gizlilik ya da işlemci hakkında soru sorabilirsin."],
];

export default pcDevice({
  form: "laptop",
  pc: { color: 0x2b2d33, rough: 0.35, metal: 0.5, cpu: "Snapdragon X", soldered: true, npu: true, w: 31, d: 22 },
  screen: { lw: 1024, lh: 640, scale: 1.25, size: [28, 17.5] },
  os: {
    theme: "win11",
    post: { style: "uefi", modern: true, badge: "MÜZE", cpu: "Snapdragon X Elite, 12 çekirdek (ARM)", memKB: 16777216, setupKey: "F2", setupKeyName: "F2", boot: BOOT_UEFI },
    splash: barSplash("Windows 11", { style: "spinner", sub: "(müze canlandırması)" }), splashMs: 2000,
    shell: "ps7", termName: "Terminal", host: "COPILOT-PC",
    apps: ["assistant", "files", "notes", "paint", "calc", "browser", "term", "taskmgr", "settings", "about"],
    icons: ["assistant", "files"],
    names: { assistant: "Yapay zekâ asistanı", files: "Dosya Gezgini", settings: "Ayarlar", about: "Sistem bilgisi" },
    assistantRules: AI_RULES, cores: 12,
    about: ["Windows 11 Home, 24H2", "Copilot+ PC", "", "Yonga: ARM tabanlı, 12 çekirdek", "NPU: 45 TOPS", "Bellek: 16 GB", "", "(Müze canlandırması)"],
    shutdownLabel: "Güç: Kapat",
  },
  swaps: {
    "ram": [
      {
        "id": "16",
        "name": "16 GB",
        "t": "Copilot+ PC için en az bellek."
      },
      {
        "id": "32",
        "name": "32 GB",
        "t": "Satın alırken seçilir (lehimli). Yerel yapay zekâ modelleri ve çok sekme için daha rahat.",
        "about": [
          "Bellek: 16 GB",
          "Bellek: 32 GB"
        ],
        "memKB": 33554432
      }
    ]
  },
  tour: {
    cpu: { name: "Yonga üstü sistem (ARM)", t: "İşlemci, ekran kartı ve NPU tek yongada. Telefon yongaları gibi verimli.", like: "Her şeyin olduğu küçük mutfak.", out: "Yonga yok.", effect: "dead" },
    npu: { name: "NPU: 40+ TOPS", t: "'Copilot+' etiketinin şartı: saniyede en az 40 trilyon işlem yapan yapay zekâ birimi.", like: "Hızlı hesap yapan yardımcı.", out: "NPU yok: yapay zekâ özellikleri çalışmaz (burada asistan sessiz kalır)." },
    ram: { name: "Bellek (16 GB, lehimli)", t: "Copilot+ PC'ler en az 16 GB ister: yerel yapay zekâ modelleri belleğe sığmalı.", like: "Geniş masa.", out: "Bellek yok: açılmaz.", effect: "dead" },
  },
  tourOrder: ["cpu", "npu", "ram", "ssd", "battery", "fan", "kbd"],
  lessons: [
    { title: "Cihaz üstünde yapay zekâ", steps: [
      { t: "<b>Yapay zekâ asistanı</b>'nı aç.", check: (S, os) => S.opened.includes("assistant") && !!os?.wins().some((w) => w.app === "assistant"), doIt: (os) => os.open("assistant") },
      { t: "Ona <b>npu nedir</b> diye sor (yaz, Enter). Üstteki NPU çubuğunun dolduğunu izle.", type: "npu nedir\n", check: (S) => (S.asked || 0) >= 1, why: "Bu müze asistanı basit kurallarla cevap verir; gerçek Copilot+ özellikleri cihazdaki küçük yapay zekâ modellerini NPU'da çalıştırır." },
      { t: "Bir de <b>gizlilik</b> hakkında sor.", type: "gizlilik\n", check: (S) => (S.asked || 0) >= 2 },
    ] },
  ],
  simNote: "Görsel simülasyon: Windows 11 ve cihaz üstü yapay zekâ fikri canlandırıldı. Asistan gerçek bir yapay zekâ değildir: birkaç konuda hazır cevaplar verir ve NPU yükünü temsilî gösterir.",
});
