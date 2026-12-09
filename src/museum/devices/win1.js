// 1985: Windows 1.0 on an IBM PC/AT-class machine with EGA: DOS first, then WIN, tiled windows.
import { pcDevice, dosInit } from "../kits/pcdevice.js";
import { BOOT_OLD } from "../kits/bios.js";
import { winSplash } from "./win3.js";

export default pcDevice({
  form: "desktop",
  pc: { era: "386", color: 0xd6d0bf, monitor: "crt", sw: 27, sh: 20, cpu: "80286", ram: "512K", gpu: "EGA", drives: ["fd525", "fd525", "hdd"], label: "AT", noWin: true },
  screen: { lw: 640, lh: 350, scale: 2, size: [27, 20], aspect: 4 / 3 },
  os: {
    theme: "win1",
    post: { style: "text", header: ["Müze BIOS (C) 1985", "AT uyumlu"], cpu: "80286 işlemci, 6 MHz", memKB: 640, setupKey: "F1", setupKeyName: "F1",
      lines: ["Sabit disk C: 20 MB", "Disket A: 1.2M 5.25 in.", "", "MS-DOS 3.1 başlatılıyor..."], boot: BOOT_OLD, vendorSetup: "AT KURULUM PROGRAMI" },
    text: { shell: "cmd", cwd: "/", launch: "win", msgs: ["", "Current date is Mon 11-18-1985", "Current time is 9:00:00.00", ""], lessonTitle: "MS-DOS ve WIN", launchWhy: "Windows 1.0 açılır: o yıllarda 'MS-DOS'a grafik bir kabuk' olarak tanıtıldı." },
    fsInit: dosInit({ win: "1.01" }), termCwd: "/", docsDir: "/BELGELER", home: "/",
    splash: winSplash("1.01"), splashMs: 2000,
    shell: null,
    apps: ["files", "notes", "paint", "calc", "about"],
    icons: ["files", "notes", "paint", "calc"],
    names: { files: "MS-DOS Yöneticisi", notes: "Not Defteri", paint: "Paint", calc: "Hesap Makinesi", about: "Windows Hakkında" },
    about: ["Microsoft Windows", "Sürüm 1.01", "", "Pencereler yan yana dizilir,", "üst üste binmez.", "", "(Müze canlandırması)"],
    shutdownLabel: "Windows'tan çık",
  },
  tour: {
    cpu: { name: "İşlemci: Intel 80286", t: "IBM PC/AT'nin işlemcisi. 16 MB'a kadar bellek adresleyebilirdi, ama DOS bunun sadece 640 KB'ını kullanabiliyordu.", like: "Büyük mutfakta küçük tezgâha sıkışmış aşçı." },
    ram: { name: "Bellek: 640 KB", t: "Windows 1.0 en az 256 KB isterdi; birkaç pencere açınca bellek hemen dolardı.", like: "Küçük çalışma masası." },
    gpu: { name: "EGA ekran kartı", t: "640×350 çözünürlük, 16 renk. Windows 1.0'ın renkli görüntüsü buradan.", like: "16 boya kalemli ressam." },
    hdd: { name: "Sabit disk: 20 MB", t: "AT'lerle sabit disk yaygınlaştı. Windows 1.0 disketten de çalışırdı.", like: "Kitaplık." },
  },
  simNote: "Görsel simülasyon: AT BIOS'u, MS-DOS ve Windows 1.0'ın yan yana dizilen (döşeme) pencereleri yeniden çizildi. Özgün görseller kullanılmadı.",
});
