// 2020: MacBook Air with the Apple M1: an ARM system-on-chip, no fan, unified memory, macOS Big Sur.
import { pcDevice } from "../kits/pcdevice.js";
import { barSplash } from "../kits/splashes.js";

export default pcDevice({
  form: "laptop",
  pc: { color: 0xc9ccd1, rough: 0.35, metal: 0.6, cpu: "M1", soldered: true, fanless: true, npu: true, mac: true, key: 0x1a1a1a, keyBg: "#1a1a1a", pad: 0xbfc2c7, w: 30.4, d: 21.2 },
  screen: { lw: 1152, lh: 720, scale: 1.1, size: [27.6, 17.6] },
  os: {
    theme: "macos",
    splash: barSplash("macOS", { style: "line", sub: "(müze canlandırması)" }), splashMs: 2200,
    shell: "zsh", termName: "Terminal", host: "MacBook-Air",
    apps: ["files", "notes", "browser", "calc", "paint", "term", "taskmgr", "settings", "about"],
    icons: [],
    names: { files: "Finder", notes: "TextEdit", browser: "Safari benzeri tarayıcı", settings: "Sistem Tercihleri", about: "Bu Mac hakkında", taskmgr: "Etkinlik Monitörü" },
    cores: 8,
    about: ["macOS Big Sur", "Sürüm 11.0", "", "MacBook Air (M1, 2020)", "Yonga: Apple M1 (8 çekirdekli CPU, 7-8 çekirdekli GPU)", "Bellek: 8 GB birleşik bellek", "", "(Müze canlandırması)"],
    finder: "Finder",
    shutdownLabel: "Kapat...",
  },
  swaps: {
    "ram": [
      {
        "id": "8",
        "name": "8 GB",
        "t": "Temel model."
      },
      {
        "id": "16",
        "name": "16 GB",
        "t": "Satın alırken seçilir: bellek yonganın yanında aynı pakette, sonradan eklenemez.",
        "about": [
          "Bellek: 8 GB birleşik bellek",
          "Bellek: 16 GB birleşik bellek"
        ]
      }
    ]
  },
  tour: {
    cpu: { name: "Apple M1 (yonga üstü sistem)", t: "İşlemci, ekran kartı, Neural Engine ve bellek denetleyicisi tek pakette. ARM mimarisi: telefonlardaki gibi az enerji harcar, bu yüzden fansız çalışabilir.", like: "Mutfak, ressam ve hesap makinesi aynı odada.", out: "Yonga yok: hiçbir şey çalışmaz.", effect: "dead" },
    ram: { name: "Birleşik bellek (8 GB)", t: "İşlemci ve ekran kartı aynı belleği paylaşır: veri kopyalanmaz. Gerçekte yonga paketine lehimlidir, sonradan artırılamaz (burada eğitim için sökülebilir).", like: "Herkesin ortak masası.", out: "Bellek yok: açılmaz.", effect: "dead" },
    ssd: { name: "SSD (anakarta lehimli)", t: "Saniyede gigabaytlarca veri. Değiştirilemez.", like: "Cepteki not defteri.", out: "SSD yok: macOS bulunamaz.", effect: "dead" },
    battery: { name: "Pil", t: "M1'in verimliliği sayesinde 15-18 saat. Aynı boyutta Intel'li modelin yaklaşık iki katı.", like: "Yakıt deposu." },
    npu: { name: "Neural Engine (16 çekirdek)", t: "Fotoğraf tanıma, dikte gibi yapay zekâ işleri için saniyede 11 trilyon işlem.", like: "Hızlı hesap yapan yardımcı." },
  },
  tourOrder: ["cpu", "ram", "ssd", "battery", "npu", "kbd"],
  lessons: [
    { title: "ARM'a geçiş: hangi mimarideyim?", steps: [
      { t: "Dock'tan <b>Terminal</b>'i aç.", check: (S) => S.opened.includes("term"), doIt: (os) => os.open("term") },
      { t: "<b>uname -m</b> yaz. Cevap <b>arm64</b>: Intel Mac'lerde x86_64 yazardı.", type: "uname -m", check: (S) => S.cmds.includes("uname -m"), doIt: (os) => os.typeLine("uname -m"), why: "Apple, eski Intel programlarını Rosetta 2 ile ARM'da çevirerek çalıştırdı; kullanıcı farkı neredeyse hiç görmedi." },
      { t: "<b>Etkinlik Monitörü</b>'nü aç: 8 çekirdek (4 performans + 4 verimlilik) ayrı ayrı görünür.", check: (S) => S.taskmgr, doIt: (os) => os.open("taskmgr") },
    ] },
  ],
  simNote: "Görsel simülasyon: macOS Big Sur masaüstü, menü çubuğu, Dock ve pencereler yeniden çizildi; Apple logosu ve özgün duvar kâğıdı kullanılmadı. Terminal, Terminal Kadıköy'ün zsh motoruyla gerçekten komut çalıştırır.",
});
