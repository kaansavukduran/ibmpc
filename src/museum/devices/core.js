// 2006: an Intel Core 2 Duo laptop with Windows XP: two cores side by side in the Task Manager.
import { pcDevice } from "../kits/pcdevice.js";
import { BOOT_CD } from "../kits/bios.js";
import { barSplash } from "../kits/splashes.js";

export default pcDevice({
  form: "laptop",
  pc: { disk25:true, color: 0x1c1c1e, rough: 0.7, metal: 0, cpu: "Core 2 Duo", w: 33, d: 24, h: 2.6 },
  screen: { lw: 800, lh: 600, scale: 1.25, size: [28, 21], aspect: 4 / 3 },
  swaps: {
    "ram": [
      {
        "id": "1024",
        "name": "1 GB",
        "t": "Windows XP için bol bellek."
      },
      {
        "id": "512",
        "name": "512 MB",
        "t": "Ucuz yapılandırma.",
        "memKB": 524288,
        "speed": 0.85
      },
      {
        "id": "2048",
        "name": "2 GB",
        "t": "İki 1 GB modül: XP için fazlasıyla yeterli.",
        "memKB": 2097152,
        "speed": 1.1
      }
    ],
    "ssd": [
      {
        "id": "100",
        "name": "Sabit disk 100 GB",
        "t": "Fabrika diski."
      },
      {
        "id": "ssd",
        "name": "SSD 128 GB",
        "t": "2010'larda eski dizüstülere en çok yapılan yükseltme: açılış yarıya iner.",
        "disk": [
          "Sabit disk: 100 GB SATA",
          "SSD: 128 GB SATA"
        ],
        "speed": 2
      }
    ]
  },
  os: {
    theme: "xp",
    post: { style: "text", header: ["Müze Dizüstü BIOS", "Telif (C) 2006"], cpu: "Intel Core 2 Duo T7200 @ 2.00GHz", memKB: 1048576, setupKey: "F2", setupKeyName: "F2", lines: ["Sabit disk: 100 GB SATA", "Optik: DVD±RW", "", "Önyükleme..."], boot: BOOT_CD },
    splash: barSplash("Windows XP", { sub: "Professional (müze canlandırması)" }), splashMs: 2600,
    shell: "cmd", termName: "Komut İstemi", host: "DIZUSTU",
    home: "/Documents and Settings/dunya", termCwd: "/Documents and Settings/dunya", docsDir: "/Documents and Settings/dunya/Belgelerim",
    fsInit: (fs) => { fs.mkdir("/Documents and Settings/dunya/Belgelerim", true); try { fs.remove("/Users", true); } catch { /* none */ } },
    apps: ["taskmgr", "files", "notes", "paint", "calc", "mines", "browser", "term", "about"],
    icons: ["about", "files", "taskmgr"],
    names: { about: "Bilgisayarım", files: "Belgelerim", taskmgr: "Görev Yöneticisi", browser: "İnternet Gezgini" },
    cores: 2,
    about: ["Microsoft Windows XP", "Professional, Sürüm 2002, SP2", "", "Intel Core 2 Duo T7200", "2,00 GHz, 1 GB RAM", "", "(Müze canlandırması)"],
    shutdownLabel: "Bilgisayarı Kapat",
  },
  tour: {
    cpu: { name: "İşlemci: Core 2 Duo", t: "Tek pakette iki çekirdek. Pentium 4'ün 'daha yüksek GHz' yarışı bitti: daha düşük hızda, daha çok iş ve çok daha az ısı. Dizüstüler bu yüzden serinledi ve pil süresi uzadı.", like: "İki aşçılı sakin mutfak." },
    ram: { name: "Bellek: SO-DIMM DDR2", t: "Dizüstüne özel küçük bellek modülü. Alttaki kapaktan değiştirilebilirdi.", like: "Katlanır çalışma masası." },
    ssd: { name: "Sabit disk (2,5 inç, SATA)", t: "Dizüstü diskleri küçük ve sarsıntıya dayanıklıydı. SSD'ler birkaç yıl sonra geldi.", like: "Kitaplık.", out: "Disk yok: 'sistem diski bulunamadı'." },
    battery: { name: "Çıkarılabilir pil", t: "Lityum-iyon. Arkadan kaydırılarak değiştirilebilirdi.", like: "Yakıt deposu." },
  },
  tourOrder: ["cpu", "ram", "ssd", "battery", "fan", "kbd"],
  lessons: [
    { title: "İki çekirdek: aynı anda iki iş", steps: [
      { t: "Masaüstündeki <b>Görev Yöneticisi</b>'ni aç: iki ayrı grafik, iki ayrı çekirdek.", check: (S) => S.taskmgr, doIt: (os) => os.open("taskmgr") },
      { t: "Birkaç program daha aç (Paint, Mayın Tarlası, Not Defteri). Grafiklerdeki yükün arttığını izle.", check: (S) => S.opened.length >= 4, doIt: (os) => { os.open("paint"); os.open("mines"); os.open("notes"); }, why: "İşletim sistemi işleri çekirdeklere dağıtır. Bir program takılsa bile diğer çekirdek arayüzü akıcı tutar." },
    ] },
  ],
  simNote: "Görsel simülasyon: dizüstü BIOS'u, Windows XP ve Görev Yöneticisi'ndeki iki çekirdek grafiği canlandırıldı (yük değerleri temsilidir).",
});
