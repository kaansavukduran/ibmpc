// 1983 (Famicom) / 1985 (NES): 8-bit cartridge console that brought side-scrolling platform games into homes.
import { consoleDevice } from "../kits/console.js";

export default consoleDevice({
  screen: { lw: 256, lh: 192, scale: 3, size: [28, 21] },
  tv: "crt",
  pad: "pad", padColor: 0x9a9a9a,
  os: {
    fs: 9, media: "cart", noMediaText: "Kartuş yok: ekran yanıp söner",
    games: ["kosucu", "labirent"],
    look: { bg: "#5c94fc", sky: "#5c94fc", fg: "#fcfcfc", a: "#f83800", b: "#00a800", c: "#ac7c00" },
    boot: (g, W, H) => { g.fillStyle = "#000"; g.fillRect(0, 0, W, H); },
    bootMs: 500,
    emu: { kind: "nes", system: "NES", accept: ".nes", demo: "roms/muze-demo.nes", demoName: "Müze demo (NES)" },
  },
  body: {
    w: 26, h: 9, d: 20, color: 0xb4b4b0, top: 0xc4c4c0, r: 0.4, stripe: 0x3a3a3a, reset: true, pwColor: 0x444444,
    parts: [
      { id: "cpu", label: "2A03", x: -5, z: 4, s: 2.4 },
      { id: "gpu", label: "PPU", x: 1, z: 4, s: 2.4 },
      { id: "ram", label: "2 KB", x: 6, z: 4, s: 1.6 },
      { id: "cart", kind: "cart", label: "KOŞUCU", x: 0, z: -3, s: 11, h: 7, color: 0x4a4a4a },
    ],
  },
  swaps: {
    "tv": [
      {
        "id": "color",
        "name": "Renkli TV",
        "t": "NES'in resmi renkli televizyon için çizilir (fabrika durumu)."
      },
      {
        "id": "bw",
        "name": "Siyah-beyaz TV",
        "t": "1980'lerde evlerin bir kısmında hâlâ siyah-beyaz televizyon vardı: aynı oyun gri tonlarda görünür. Renkleri ayırt etmek zorlaşır.",
        "gray": true
      }
    ]
  },
  tour: {
    tv: {"name": "Televizyon", "t": "NES görüntüyü anten girişi (RF) ya da AV kablosuyla evdeki televizyona verir.", "like": "Konsolun penceresi."},
    cpu: { name: "Ricoh 2A03 (6502 tabanlı), 1,79 MHz", t: "Apple II ve C64'teki 6502'nin akrabası; içinde ses devresi de var.", like: "Tanıdık beyin, şarkı da söyler." },
    gpu: { name: "PPU (resim işlem birimi)", t: "Ekranı 8×8 piksellik karolardan kurar, üstüne 64 hareketli 'sprite' koyar. Kaydırmalı (scroll) oyunlar bu sayede akıcıydı.", like: "Fayans döşeyen usta." },
    ram: { name: "2 KB RAM", t: "Oyun kodu kartuşta durduğu için az RAM yetiyordu.", like: "Küçük masa." },
    cart: { name: "Oyun kartuşu", t: "Bazı kartuşlarda ek bellek ve kayıt için pil vardı. Kartuşa üflemek efsanesi: temas sorunlarına çözüm sanılırdı, aslında nem bağlantıyı daha da bozabiliyordu.", like: "Takılan kitap." },
  },
  tourOrder: ["cart", "cpu", "gpu", "ram"],
  bootHint: "Açılış ekranı yok: oyunun başlık ekranı gelir.",
  simNoteEn: "Two layers: the menu's mini games are a visual simulation (original games, no Nintendo characters or logo). <b>Demo ROM</b> and <b>ROM yükle</b> (load ROM) are real emulation: jsnes (Apache-2.0) runs the real NES processor, picture chip and sound. The file you load never leaves your device.",
  simNote: "İki katman: menüdeki mini oyunlar görsel simülasyon (özgün oyunlar, Nintendo karakteri ve logosu yok). <b>Demo ROM</b> ve <b>ROM yükle</b> ise gerçek emülasyon: jsnes (Apache-2.0) gerçek NES işlemcisini ve görüntü yongasını çalıştırır, sesi de. Yüklediğin dosya cihazından dışarı çıkmaz.",
});
