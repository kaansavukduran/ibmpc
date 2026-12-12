// 2002: a convertible Tablet PC with a pen, running Windows XP Tablet PC Edition: handwriting on screen.
import { pcDevice } from "../kits/pcdevice.js";
import { BOOT_CD } from "../kits/bios.js";
import { barSplash } from "../kits/splashes.js";

export default pcDevice({
  form: "laptop",
  pc: { disk25:true, color: 0x9aa0a8, rough: 0.5, metal: 0.4, cpu: "Pentium III-M", w: 29, d: 23, h: 3, pen: true, lidAngle: 0.15 },
  screen: { lw: 800, lh: 600, scale: 1.25, size: [26.6, 20], aspect: 4 / 3 },
  swaps: {
    "ram": [
      {
        "id": "256",
        "name": "256 MB",
        "t": "Tablet PC için olağan bellek."
      },
      {
        "id": "512",
        "name": "512 MB",
        "t": "Yükseltme yuvasına ikinci modül takılınca.",
        "memKB": 524288,
        "speed": 1.1
      },
      {
        "id": "128",
        "name": "128 MB",
        "t": "Az bellek: el yazısı tanıma yavaşlar.",
        "memKB": 131072,
        "speed": 0.75
      }
    ],
    "ssd": [
      {
        "id": "30",
        "name": "Sabit disk 30 GB",
        "t": "Fabrika diski."
      },
      {
        "id": "60",
        "name": "Sabit disk 60 GB",
        "t": "Aynı boyda daha büyük disk.",
        "disk": [
          "30 GB",
          "60 GB"
        ]
      },
      {
        "id": "ssd",
        "name": "SSD (sonradan)",
        "t": "Yıllar sonra eski dizüstülere SSD takmak popüler oldu: açılış çok kısalır.",
        "disk": [
          "Sabit disk: 30 GB",
          "SSD: 32 GB"
        ],
        "speed": 1.8
      }
    ]
  },
  os: {
    theme: "xp",
    post: { style: "text", header: ["Müze Tablet BIOS", "Telif (C) 2002"], cpu: "Mobile Pentium III-M 866MHz", memKB: 262144, setupKey: "F2", setupKeyName: "F2", lines: ["Sabit disk: 30 GB", "Sayısallaştırıcı (kalem): hazır", "", "Önyükleme..."], boot: BOOT_CD },
    splash: barSplash("Windows XP", { sub: "Tablet PC Edition (müze canlandırması)" }), splashMs: 2400,
    shell: "cmd", termName: "Komut İstemi", host: "TABLET",
    home: "/Documents and Settings/dunya", termCwd: "/Documents and Settings/dunya", docsDir: "/Documents and Settings/dunya/Belgelerim",
    fsInit: (fs) => { fs.mkdir("/Documents and Settings/dunya/Belgelerim", true); try { fs.remove("/Users", true); } catch { /* none */ } },
    apps: ["paint", "notes", "files", "calc", "mines", "term", "about"],
    icons: ["paint", "notes", "files"],
    names: { paint: "Not Kâğıdı (kalem)", notes: "Not Defteri", files: "Belgelerim", about: "Bilgisayarım" },
    about: ["Microsoft Windows XP", "Tablet PC Edition", "", "Ekran döner ve klavyenin üstüne katlanır.", "Kalemle yazı ve el yazısı tanıma.", "", "(Müze canlandırması)"],
    shutdownLabel: "Bilgisayarı Kapat",
  },
  tour: {
    cpu: { name: "İşlemci: Mobile Pentium III-M", t: "Az enerji harcayan dizüstü işlemcisi; tablet kullanımda pil önemliydi.", like: "Tutumlu aşçı." },
    ssd: { name: "Sabit disk (2,5 inç)", t: "30 GB.", like: "Kitaplık.", out: "Disk yok: Windows bulunamaz." },
    kbd: { name: "Klavye", t: "Ekran döndürülüp katlanınca klavye altta kalır: cihaz bir tablete dönüşür.", like: "Kulak.", out: "Klavye yok: kalemle yine yazabilirsin, ama BIOS 'klavye hatası' der.", effect: "noKeys" },
  },
  tourOrder: ["cpu", "ram", "ssd", "battery", "fan", "kbd"],
  lessons: [
    { title: "Kalemle yazmak", steps: [
      { t: "<b>Not Kâğıdı (kalem)</b>'ni aç ve ekranın üstüne parmağınla ya da fareyle yaz. Gerçek cihazda ekranın altındaki sayısallaştırıcı kalemin ucunu algılardı.", check: (S) => S.drew, doIt: (os) => os.scribble(), why: "Tablet PC'ler bir iş aracıydı: doktorlar, mühendisler sahada not alırdı. Parmakla kullanılan tabletler 2010'da iPad ile yaygınlaştı." },
    ] },
  ],
  simNote: "Görsel simülasyon: Windows XP Tablet PC Edition masaüstü ve kalemle not alma canlandırıldı. El yazısı tanıma bu müze sürümünde yoktur.",
});
