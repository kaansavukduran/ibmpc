// 2026: a laptop with Intel Core Ultra series 3 (Panther Lake), the first client chips made on Intel 18A.
import { pcDevice } from "../kits/pcdevice.js";
import { BOOT_UEFI } from "../kits/bios.js";
import { barSplash } from "../kits/splashes.js";
import { AI_RULES } from "./copilotpc.js";

export default pcDevice({
  form: "laptop",
  pc: { color: 0x3a3f4a, rough: 0.35, metal: 0.55, cpu: "Core Ultra 3", soldered: true, npu: true, w: 31.5, d: 22 },
  screen: { lw: 1024, lh: 640, scale: 1.25, size: [28.4, 17.8] },
  os: {
    theme: "win11",
    post: { style: "uefi", modern: true, badge: "MÜZE", cpu: "Intel Core Ultra X9 388H (16 çekirdek: 4P + 8E + 4LP-E)", memKB: 33554432, setupKey: "F2", setupKeyName: "F2", boot: BOOT_UEFI },
    splash: barSplash("Windows 11", { style: "spinner", sub: "(müze canlandırması)" }), splashMs: 2000,
    shell: "ps7", termName: "Terminal", host: "PANTHER",
    apps: ["assistant", "taskmgr", "files", "notes", "paint", "calc", "browser", "term", "settings", "about"],
    icons: ["taskmgr", "assistant", "files"],
    names: { assistant: "Yapay zekâ asistanı", taskmgr: "Görev Yöneticisi", files: "Dosya Gezgini", about: "Sistem bilgisi" },
    assistantRules: AI_RULES, cores: 16,
    about: ["Windows 11", "", "Intel Core Ultra X9 388H (Panther Lake)", "Üretim: Intel 18A süreci", "16 çekirdek, Xe3 grafik", "NPU: 50 TOPS'a kadar", "Bellek: 32 GB LPDDR5X", "", "(Müze canlandırması)"],
    shutdownLabel: "Güç: Kapat",
  },
  swaps: {
    "ram": [
      {
        "id": "32",
        "name": "32 GB",
        "t": "Bu dizüstünün belleği."
      },
      {
        "id": "16",
        "name": "16 GB",
        "t": "Daha ucuz yapılandırma: lehimli, sonradan artırılamaz. Yapay zekâ özellikleri yine çalışır.",
        "about": [
          "Bellek: 32 GB LPDDR5X",
          "Bellek: 16 GB LPDDR5X"
        ],
        "memKB": 16777216
      }
    ]
  },
  tour: {
    cpu: { name: "Core Ultra seri 3 (Panther Lake)", t: "Ocak 2026'da (CES) tanıtıldı; Intel'in 18A sürecinde üretilen ilk istemci yongası. Üç tür çekirdek: güçlü P, verimli E ve çok az enerji harcayan LP-E.", like: "Üç farklı vardiyalı mutfak.", out: "Yonga yok.", effect: "dead" },
    npu: { name: "NPU (50 TOPS'a kadar)", t: "Intel'in açıkladığı değer. Yerel yapay zekâ işlerini işlemciden alır.", like: "Hızlı hesap yardımcısı." },
    ram: { name: "LPDDR5X bellek", t: "Yongaya yakın lehimli, düşük güçlü bellek.", like: "Geniş masa.", out: "Bellek yok.", effect: "dead" },
  },
  tourOrder: ["cpu", "npu", "ram", "ssd", "battery", "fan", "kbd"],
  lessons: [
    { title: "Üç çeşit çekirdek", steps: [
      { t: "<b>Görev Yöneticisi</b>'ni aç: 16 çekirdek ayrı ayrı görünür.", check: (S) => S.taskmgr, doIt: (os) => os.open("taskmgr"), why: "Hafif işler (müzik, e-posta) LP-E çekirdeklerde, ağır işler P çekirdeklerde çalışır: pil uzar. Bu düzen 2021'den beri Intel'de var; Panther Lake'te üçüncü tür çekirdek öne çıktı." },
    ] },
  ],
  simNote: "Görsel simülasyon. Yonga bilgileri Intel'in açıklamalarına dayanır (Ocak 2026, CES); performans ve TOPS değerleri üretici beyanıdır. Asistan gerçek bir yapay zekâ değildir.",
});
