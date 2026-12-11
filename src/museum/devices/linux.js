// 1991: Linux 0.01 on a 386 PC. Text-mode boot messages, then a real bash prompt (Terminal Kadıköy engine).
import { pcDevice } from "../kits/pcdevice.js";
import { BOOT_OLD } from "../kits/bios.js";

export default pcDevice({
  form: "desktop",
  pc: { era: "386", color: 0xd8d2c0, monitor: "crt", sw: 29, sh: 22, cpu: "80386DX", ram: "4MB", gpu: "VGA", drives: ["fd525", "fd35", "hdd"], label: "386/33", noWin: true },
  screen: { lw: 640, lh: 400, scale: 2, size: [29, 22], aspect: 4 / 3 },
  swaps: {
    "ram": [
      {
        "id": "4",
        "name": "4 MB",
        "t": "1991'de Linux'un rahat çalıştığı bellek."
      },
      {
        "id": "8",
        "name": "8 MB",
        "t": "Daha çok program aynı anda açık kalır.",
        "memKB": 8192
      },
      {
        "id": "16",
        "name": "16 MB",
        "t": "O yıllarda çok bellek: X pencere sistemi için iyiydi.",
        "memKB": 16384
      }
    ],
    "cpu": [
      {
        "id": "386",
        "name": "80386DX-33",
        "t": "Linux'un ilk yazıldığı işlemci ailesi: Torvalds'ın bilgisayarı bir 386'ydı."
      },
      {
        "id": "486",
        "name": "80486DX2-66",
        "t": "1992 model DX2 için anakart da değişir. İç saat, dış saatin iki katıdır.",
        "cpu": "80486DX2-66 işlemci"
      }
    ],
    "hdd": [
      {
        "id": "80",
        "name": "80 MB",
        "t": "Sabit disk."
      },
      {
        "id": "210",
        "name": "210 MB",
        "t": "Daha büyük disk: daha çok program kurulur.",
        "disk": [
          "80 MB",
          "210 MB"
        ]
      }
    ]
  },
  os: {
    theme: "win95", textOnly: true,
    post: { style: "text", header: ["Müze BIOS (C) 1991"], cpu: "80386DX-33 işlemci", memKB: 4096, setupKey: "Delete", setupKeyName: "Del",
      lines: ["Sabit disk C: 80 MB", "Disket A: 1.44M 3.5 in.", "", "Önyükleme diskinden yükleniyor..."], boot: BOOT_OLD },
    text: {
      shell: "bash", cwd: "/home/dunya", lessonTitle: "Kabuk: bash ile ilk komutlar",
      intro: "Linux çekirdeği açılış mesajlarını yazdı ve <b>bash</b> kabuğunu başlattı. 1991'de Linux'un grafik arayüzü yoktu: her şey komutla yapılırdı.",
      msgs: ["Loading.....", "", "Partition table ok.", "39200/62000 free blocks", "19937/20666 free inodes", "1125 buffers = 1152000 bytes buffer space", "Free mem: 3145728 bytes", "", "Linux 0.01 (müze canlandırması). Komutları dene: ls, pwd, uname -a, help", ""],
      msgDelay: 220,
    },
    host: "muze",
  },
  tourOrder: ["cpu", "ram", "bios", "gpu", "hdd", "psu", "battery", "kbd"],
  tour: {
    psu: { name: "AT PSU", t: "AT güç kaynağı +5 V ve +12 V ile eksi gerilimleri sağlar. ATX 3,3 V çıkışı bu dönemde yoktur." },
    cpu: { name: "İşlemci: Intel 80386", t: "Linus Torvalds Linux'u 386'nın korumalı kipini ve bellek yönetimini öğrenmek için yazdı. Linux 0.01 sadece 386'da çalışıyordu.", like: "Görev paylaştıran aşçı." },
    hdd: { name: "Sabit disk", t: "Linux 0.01 Minix dosya sistemini kullanıyordu. Kurmak için önce Minix gerekiyordu.", like: "Kitaplık." },
  },
  simNote: "Görsel simülasyon: açılış mesajları Linux 0.01'e göre canlandırıldı. Kabuk gerçek bir bash yorumlayıcısı değil, Terminal Kadıköy'ün bash motoru: ls, cd, mkdir, echo, cat, grep ve daha fazlasını gerçekten çalıştırır (modern Linux davranışıyla).",
});
