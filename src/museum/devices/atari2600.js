// 1977: Atari VCS / 2600. A cartridge console with a joystick, wood-grain front and almost no memory (128 bytes).
import { consoleDevice, box, mat, tag, label } from "../kits/console.js";

export default consoleDevice({
  screen: { lw: 160, lh: 120, scale: 4, size: [28, 21] },
  tv: "crt",
  pad: "stick",
  padPort: "back", // joystick ports on the back panel
  os: {
    lw: 160, lh: 120, fs: 7, media: "cart", noMediaText: "Kartuş yok: ekran boş kalır",
    direct: true, games: ["yildiz", "raket"],
    look: { bg: "#10103a", fg: "#e8e8e8", a: "#e8b030", b: "#3a70e0", c: "#e04848" },
    boot: (g, W, H) => { g.fillStyle = "#000"; g.fillRect(0, 0, W, H); },
    bootMs: 400,
  },
  body: {
    w: 34, h: 8, d: 22, color: 0x1d1d1d, top: 0x1d1d1d, r: 0.8, stripe: 0x6b4423, reset: true, pw: [-12, 6, 3],
    parts: [
      { id: "cpu", label: "6507", x: -6, z: 2, s: 2.6 },
      { id: "gpu", label: "TIA", x: 2, z: 2, s: 3 },
      { id: "ram", label: "RIOT", x: 8, z: 2, s: 2.2 },
      { id: "cart", kind: "cart", label: "YILDIZ", x: 0, z: -5, s: 9, h: 7, color: 0x2a2a2a },
    ],
    extra: (con, parts, lid = con) => {
      // the switches sit on the top shell and come off with it
      // the row of metal switches: TV type, difficulty, select
      [["Tab", -6, "SELECT"], [null, 0, "RENK"], [null, 6, "ZORLUK"]].forEach(([k, x, n]) => {
        const s = box(1.6, 1.2, 1.2, mat(0x9a9a9a, 0.3, 0.8), x, 8.6, 9, 0.2); if (k) tag(s, { key: k }); lid.add(s);
        const l = label(n, 3.5, 0.7, { fg: "#ddd" }); l.rotation.x = -Math.PI / 2; l.position.set(x, 8.05, 10.4); lid.add(l);
      });
    },
  },
  swaps: {
    "tv": [
      {
        "id": "color",
        "name": "COLOR",
        "t": "Renkli resim (fabrika ayarı)."
      },
      {
        "id": "bw",
        "name": "B·W (siyah-beyaz)",
        "t": "Anahtar B·W konumunda: resim gri tonlara döner. Sonraki oyunlar bu anahtarı oyun içi seçim için de kullandı.",
        "gray": true
      }
    ]
  },
  tour: {
    tv: {"name": "TV TYPE anahtarı", "t": "Konsolun önündeki anahtar: COLOR ya da B·W. Siyah-beyaz televizyonu olanlar için oyunlar gri tonlarla daha okunaklı çizilebiliyordu.", "like": "Ekran ayarı."},

    cpu: { name: "MOS 6507, 1,19 MHz", t: "6502'nin ucuz bir sürümü: daha az bacak, sadece 8 KB adresleyebilir.", like: "Çok kısıtlı bir beyin." },
    gpu: { name: "TIA (televizyon arayüz yongası)", t: "Ekran belleği yoktu! İşlemci, TV ışını her satırı çizerken TIA'ya o satırda ne çizileceğini anlık söylemek zorundaydı. Programcılar buna 'ışınla yarışmak' derdi.", like: "Ressam ama tuvali yok, her an söylenmesi gerek." },
    ram: { name: "RIOT: 128 bayt RAM", t: "128 bayt: bu cümle bile daha uzun. Oyunun tüm durumu buraya sığmak zorundaydı.", like: "Kibrit kutusu kadar masa." },
    cart: { name: "Oyun kartuşu (2-4 KB ROM)", t: "Oyunun kodu kartuştaki ROM yongasındaydı. Kartuşu değiştirmek, konsolu başka bir makineye çevirmekti.", like: "Takılan kitap." },
  },
  tourOrder: ["cart", "cpu", "gpu", "ram"],
  powerHint: "Konsolun sol üstündeki güç anahtarına ya da <b>Aç</b>'a bas.",
  bootHint: "Açılış ekranı yok: konsol doğrudan kartuştaki oyunu çalıştırır.",
  lessons: [
    { title: "Kartuşu çıkar", steps: [
      { t: "Konsolu kapat, <b>İçini aç</b> ile turu aç ve kartuşu <b>Sök</b>. Sonra konsolu aç: ne görüyorsun?", check: (S) => S.on && S.removedCount > 0, offOk: true, doIt: (os) => os.museum?.swapPart("cart", true), why: "2600'ün içinde işletim sistemi yoktu. Kartuş yoksa çalıştırılacak tek bir komut bile yok: ekran boş kalır." },
      { t: "Kartuşu <b>Yerine tak</b>.", check: (S) => S.removedCount === 0, offOk: true, doIt: (os) => os.museum?.swapPart("cart", false) },
    ] },
  ],
  simNote: "Görsel simülasyon: 2600 tarzı renkli bloklarla çizilmiş özgün mini oyunlar (Yıldız avcısı, Raket). Gerçek Atari oyunları ve logosu kullanılmadı.",
});
