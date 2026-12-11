// 1973: Xerox Alto. Research computer at Xerox PARC: portrait bitmap screen, three-button mouse, overlapping windows.
import { pcDevice } from "../kits/pcdevice.js";

const splash = (g, W, H, p) => {
  g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.fillStyle = "#000"; g.font = "16px Georgia, serif";
  ["Alto", "", "Disk paketinden önyükleniyor" + ".".repeat(Math.max(0, Math.floor(p * 5))), "", "(müze canlandırması)"].forEach((l, i) => g.fillText(l, 30, 60 + i * 24));
};

export default pcDevice({
  form: "tower",
  pc: { era: "alto", color: 0xcfc6b2, monitor: "crt", sw: 20, sh: 26.7, cpu: "TTL CPU", ram: "128K", gpu: "Bitmap", drives: ["hdd"], label: "ALTO", noWin: true, kbColor: 0xd0c7b4, keyColor: 0xf0ebe0, keyFg: "#333" },
  screen: { lw: 404, lh: 538, scale: 1.5, size: [20, 26.7], aspect: 404 / 538 },
  os: {
    theme: "alto",
    splash, splashMs: 2200,
    shell: null,
    apps: ["notes", "paint", "files", "calc", "about"],
    icons: ["notes", "paint", "files"],
    names: { notes: "Bravo (metin)", paint: "Çizim", files: "Dosyalar", calc: "Hesap", about: "Alto hakkında" },
    about: ["Xerox Alto, 1973", "Xerox PARC araştırma bilgisayarı", "", "606×808 dikey ekran", "Bellek: 128 KB", "Üç düğmeli fare", "Ethernet ile lazer yazıcıya bağlı", "", "(Müze canlandırması)"],
    shutdownLabel: "Kapat",
  },
  swaps: {
    "ram": [
      {
        "id": "128",
        "name": "128 KB",
        "t": "Fabrika belleği: 16 bitlik sözcüklerle 64K sözcük."
      },
      {
        "id": "256",
        "name": "256 KB",
        "t": "Bellek kartı eklenince büyük Smalltalk görüntüleri ve uzun belgeler sığar.",
        "about": [
          "Bellek: 128 KB",
          "Bellek: 256 KB"
        ]
      },
      {
        "id": "512",
        "name": "512 KB",
        "t": "Sonraki Alto II'lerde ulaşılan en yüksek bellek. Bellek o yıllarda çok pahalıydı; her Alto'da yoktu.",
        "about": [
          "Bellek: 128 KB",
          "Bellek: 512 KB"
        ]
      }
    ]
  },
  tour: {
    cpu: { name: "İşlemci: TTL yongalardan kurulu", t: "Tek bir mikroişlemci yoktu: işlemci, kartlara dizilmiş onlarca basit mantık yongasından (TTL) ve mikrokoddan oluşuyordu. Aynı işlemci ekranı ve diski de sürüyordu.", like: "Tek beyin yerine bir orkestra." },
    ram: { name: "Bellek: 128 KB (512 KB'a kadar)", t: "Ekranın her pikseli bellekte bir bitti: bit eşlem (bitmap) ekran, bugünkü tüm grafik arayüzlerin temeli.", like: "Her noktanın kaydedildiği defter." },
    gpu: { name: "Bit eşlem ekran", t: "Kâğıt gibi dikey duran ekran: bir A4 sayfası olduğu gibi görülebiliyordu. 'Ne görürsen onu basarsın' (WYSIWYG) fikri buradan.", like: "Dijital kâğıt." },
    hdd: { name: "Diablo disk paketi (2,5 MB)", t: "Çıkarılabilir disk paketi: herkes kendi paketini takıp kendi ortamını açardı.", like: "Taşınabilir kitaplık." },
  },
  tourOrder: ["cpu", "ram", "gpu", "hdd", "kbd"],
  lessons: [
    { title: "Her şeyin başladığı yer", steps: [
      { t: "Masaüstünde iki pencere aç ve birini diğerinin üstüne sürükle.", check: (S) => S.opened.length >= 2 && S.moved, doIt: (os) => { os.open("notes"); os.open("paint"); os.moveTop(-80, 40); }, why: "Üst üste binen pencereler, fare ve simgeler Alto'da Smalltalk ile denendi. Steve Jobs 1979'da PARC'ı ziyaret etti; Lisa ve Macintosh bu fikirlerden etkilendi. Windows da sonra aynı yolu izledi." },
    ] },
  ],
  simNote: "Görsel simülasyon: Alto'nun dikey siyah-beyaz ekranı ve Smalltalk tarzı üst üste binen pencereleri yeniden çizildi. Alto'nun gerçek yazılımı (Smalltalk, Bravo) çalışmaz. Xerox logosu kullanılmadı.",
});
