// 1983 (Famicom) / 1985 (NES): 8-bit cartridge console that brought side-scrolling platform games into homes.
import { consoleDevice } from "../kits/console.js";

export default consoleDevice({
  screen: { lw: 256, lh: 192, scale: 3, size: [28, 21] },
  tv: "crt",
  pad: "pad", padColor: 0x9a9a9a,
  os: {
    fs: 9, media: "cart", save:"cartridge", noMediaText: "Kartuş yok: ekran yanıp söner",
    games: ["kosucu", "labirent"],
    look: { bg: "#5c94fc", sky: "#5c94fc", fg: "#fcfcfc", a: "#f83800", b: "#00a800", c: "#ac7c00" },
    boot: (g, W, H) => { g.fillStyle = "#000"; g.fillRect(0, 0, W, H); },
    bootMs: 500,
    emu: { kind: "nes", system: "NES", accept: ".nes", demo: "roms/muze-demo.nes", demoName: "Müze demo (NES)" },
  },
  cpuPanel: true,
  lessons: [
    { title: "CPU penceresi: 6502'nin içi", steps: [
      { t: "Üst çubuktaki <b>CPU penceresi</b> düğmesine bas.", check: (S) => S.panelOpen, doIt: () => document.getElementById("btn-panel")?.click() },
      { t: "Alttaki <b>Demo ROM</b> ile gerçek NES programını başlat. Pencerede yazmaçlar canlı akar.", check: (S, os) => !!os.emuHost?.(), doIt: (os) => os.runRom("demo"),
        why: "Bu bir canlandırma değil: jsnes emülatörü NES'in 6502 işlemcisini komut komut çalıştırır; pencere değerleri doğrudan ondan okur." },
      { t: "Pencerede <b>Durdur</b>'a bas. Oyun donar; ▶ işaretli satır işlemcinin sıradaki komutu.", check: (S, os) => !!os.emuHost?.()?.paused,
        doIt: (os) => { os.emuHost?.()?.pause(true); os.state.cpuPaused = true; },
        why: "Programın çoğu zamanı ekranın çizilmesini bekleyen küçük bir döngüde geçer: aynı birkaç satırın döndüğünü görürsün." },
      { t: "<b>Tek komut</b>'a 3 kez bas. Her basışta PC ilerler; değişen yazmaç camgöbeği yanar, altta komutun ne yaptığı yazar.", check: (S, os) => (os.state.cpuSteps || 0) >= 3,
        doIt: (os) => { const h = os.emuHost?.(); for (let i = 0; i < 3; i++) h?.step(); os.state.cpuSteps = (os.state.cpuSteps || 0) + 3; },
        why: "LDA, STA, BNE gibi kısaltmalar komutların adları (mnemonic). Her biri 1-3 bayttır; ilk bayt komutun kodu, gerisi sayı ya da adres." },
      { t: "<b>Bir kare</b>'ye bas: işlemci bir görüntü karesi boyunca (yaklaşık 29.780 çevrim) çalışıp yine durur.", check: (S, os) => (os.state.cpuFrames || 0) >= 1,
        doIt: (os) => { os.emuHost?.()?.stepFrame(); os.state.cpuFrames = (os.state.cpuFrames || 0) + 1; },
        why: "NES saniyede 60 kare çizer. Her karenin başında PPU (görüntü yongası) işlemciyi NMI kesmesiyle dürter; oyunlar ekranı bu kısa anda günceller." },
      { t: "<b>Çalıştır</b> ile devam ettir.", check: (S, os) => !!os.emuHost?.() && !os.emuHost().paused, doIt: (os) => os.emuHost?.()?.pause(false) },
    ], recap: "Gerçek bir 6502'nin içini gördün: yazmaçlar (A, X, Y), program sayacı (PC), yığın (SP) ve bayraklar. Aynı işlemci ailesi Apple II, Commodore 64 ve Atari 2600'de de vardı." },
  ],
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
