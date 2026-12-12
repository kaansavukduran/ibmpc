// 1989: Game Boy. A pocket console with a four-shade green-gray screen, cartridges and a very long battery life.
import { consoleDevice, buildHandConsole } from "../kits/console.js";

export default consoleDevice({
  build: buildHandConsole,
  screen: { lw: 160, lh: 144, scale: 4, size: [4.8, 4.3] },
  os: {
    fs: 8, media: "cart", save:"cartridge", noMediaText: "Kartuş yok",
    games: ["kosucu", "labirent", "yildiz"],
    look: { bg: "#9bbc0f", sky: "#9bbc0f", fg: "#0f380f", a: "#0f380f", b: "#306230", c: "#306230", ground: "#8bac0f", road: "#306230", sound: true },
    boot: (g, W, H, p) => { g.fillStyle = "#9bbc0f"; g.fillRect(0, 0, W, H); g.fillStyle = "#0f380f"; g.font = "bold 14px Arial"; g.textAlign = "center"; g.fillText("MÜZE", W / 2, -10 + Math.min(1, p * 1.4) * H * 0.5); g.textAlign = "left"; if (p > 0.85) { g.fillStyle = "#0f380f"; } },
    bootMs: 2200,
    emu: { kind: "gb", system: "Game Boy", accept: ".gb", demo: "roms/muze-demo.gb", demoName: "Müze demo (Game Boy)" },
  },
  body: {
    w: 9, h: 14.8, d: 3.2, color: 0xc4c2bb, back: 0xb8b6af, sw: 4.8, sh: 4.3, sy: 10.6, bezel: 2.2, bezelColor: 0x55575e, offColor: 0x8a9a3a, r: 0.6, u: 0.75, lean: 0.35, outUp: 0.5,
    parts: [
      { id: "cpu", label: "SoC", x: 0, y: 9.5, s: 1.8 },
      { id: "ram", label: "8 KB", x: 2.4, y: 10.5, s: 1.0 },
      { id: "battery", kind: "box", x: 0, y: 4.5, s: 6, h: 4, color: 0x2a2a2a },
      { id: "cart", kind: "cart", x: 0, y: 13.5, s: 5.6, h: 4.2, color: 0x8a8a8a },
    ],
  },
  views: { genel: { pos: [14, 17, 24], target: [0, 7, 0] }, ekran: { pos: [0, 13, 12], target: [0, 10, 1] } },
  minDistance: 6, spotBase: [12, 4],
  swaps: {
    "lcd": [
      {
        "id": "dmg",
        "name": "Yeşil LCD (1989)",
        "t": "İlk Game Boy'un yeşilimsi ekranı."
      },
      {
        "id": "pocket",
        "name": "Game Boy Pocket ekranı (1996)",
        "t": "Daha küçük kasa, gerçek siyah-beyaz ekran: yeşil tonlar griye döner.",
        "gray": true
      }
    ]
  },
  tour: {
    lcd: {"name": "Ekran (LCD)", "t": "Arka ışığı olmayan, yeşilimsi dört tonlu LCD. Işığa doğru tutarak oynanırdı.", "like": "Cam üstüne çizilmiş resim."},

    cpu: { name: "Sharp SM83 tabanlı yonga, 4,19 MHz", t: "Z80 ve 8080'e benzeyen 8 bitlik bir çekirdek; ses ve ekran denetimi aynı yongada.", like: "Az yiyen beyin." },
    ram: { name: "8 KB RAM + 8 KB görüntü belleği", t: "Az ama yeterli: oyunun kodu kartuşta.", like: "Küçük masa." },
    battery: { name: "4 × AA pil", t: "Renkli ve arka ışıklı rakiplerine göre çok daha uzun pil ömrü: tek renkli, ışıksız ekran sayesinde.", like: "Uzun yol deposu.", out: "Pil yok: açılmaz.", effect: "dead" },
    cart: { name: "Oyun kartuşu", t: "Arkadan takılır. Bazılarında kayıt için pil vardı.", like: "Cep kitabı.", out: "Kartuş yok: açılış ekranı tamamlanır ama oyun başlamaz." },
  },
  tourOrder: ["cart", "cpu", "ram", "battery"],
  special: [["◀", "ArrowLeft"], ["▲", "ArrowUp"], ["▼", "ArrowDown"], ["▶", "ArrowRight"], ["A", " "], ["B", "x"], ["Start", "Enter"], ["Select", "Tab"]],
  powerHint: "Güç anahtarı üst kenarda. Ona ya da <b>Aç</b>'a bas.",
  bootHint: "Yukarıdan aşağı kayan yazı: Game Boy'un ünlü açılışına benzer bir canlandırma.",
  cpuPanel: true,
  lessons: [
    { title: "CPU penceresi: Game Boy işlemcisinin içi", steps: [
      { t: "Üst çubuktaki <b>CPU penceresi</b> düğmesine bas.", check: (S) => S.panelOpen, doIt: () => document.getElementById("btn-panel")?.click() },
      { t: "Alttaki <b>Demo ROM</b> ile gerçek Game Boy programını başlat.", check: (S, os) => !!os.emuHost?.(), doIt: (os) => os.runRom("demo"),
        why: "Pencere, emülatörün çalıştırdığı SM83 işlemcisinin yazmaçlarını doğrudan okur: canlandırma değil." },
      { t: "Pencerede <b>Durdur</b>'a bas.", check: (S, os) => !!os.emuHost?.()?.paused, doIt: (os) => { os.emuHost?.()?.pause(true); os.state.cpuPaused = true; },
        why: "Demo programı zamanının çoğunu <code>LD A,($FF44)</code> / <code>CP $90</code> / <code>JR NZ</code> döngüsünde geçirir: $FF44 (LY) ekranda şu an çizilen satırdır; işlemci 144. satıra (ekranın sonu) gelinmesini bekler." },
      { t: "<b>Tek komut</b>'a 3 kez bas; A yazmacının ve PC'nin nasıl değiştiğini izle.", check: (S, os) => (os.state.cpuSteps || 0) >= 3,
        doIt: (os) => { const h = os.emuHost?.(); for (let i = 0; i < 3; i++) h?.step(); os.state.cpuSteps = (os.state.cpuSteps || 0) + 3; },
        why: "Yazmaç adları (A, B, C, D, E, H, L) Intel 8080'den gelir: Altair'deki işlemciyle aynı aile. Game Boy'unki Sharp yapımı bir akrabadır." },
      { t: "<b>Bir kare</b>'ye bas: işlemci 70.224 çevrim (bir görüntü karesi) çalışıp durur.", check: (S, os) => (os.state.cpuFrames || 0) >= 1,
        doIt: (os) => { os.emuHost?.()?.stepFrame(); os.state.cpuFrames = (os.state.cpuFrames || 0) + 1; } },
      { t: "<b>Çalıştır</b> ile devam ettir.", check: (S, os) => !!os.emuHost?.() && !os.emuHost().paused, doIt: (os) => os.emuHost?.()?.pause(false) },
    ], recap: "Game Boy'un işlemcisi 8080/Z80 ailesindendir: aynı yazmaç adları, benzer komutlar. Ekranın hangi satırı çizdiği bile ($FF44) işlemcinin okuyabildiği bir bellek adresidir." },
    { title: "Dört ton yeşil", steps: [
      { t: "Bir oyun aç ve ekrana bak: sadece 4 ton var.", check: (S) => S.played.length > 0, doIt: (os) => os.play("labirent"), why: "Renkli ekran o gün pahalıydı ve pili hızla bitirirdi. Game Boy dört tonla yetindi; karşılığında ucuz, sağlam ve uzun pil ömürlü oldu. Bazen 'daha az teknoloji' daha iyi üründür." },
    ] },
  ],
  simNoteEn: "Two layers: the menu's mini games are a visual simulation (original games, no Nintendo logo or characters). <b>Demo ROM</b> and <b>ROM yükle</b> (load ROM) are real emulation: gameboy-emulator (ISC) runs the real Game Boy processor, display circuit and sound chip (4 channels). Supported cartridges: no mapper, MBC1, MBC3. In the demo ROM, A plays a note. The file you load never leaves your device.",
  simNote: "İki katman: menüdeki mini oyunlar görsel simülasyon (özgün oyunlar; Nintendo logosu ve karakterleri yok). <b>Demo ROM</b> ve <b>ROM yükle</b> gerçek emülasyon: gameboy-emulator (ISC) gerçek Game Boy işlemcisini, görüntü devresini ve ses yongasını (4 kanal) çalıştırır. Desteklenen kartuşlar: MBC yok, MBC1, MBC3. Demo ROM'da A nota çalar. Yüklediğin dosya cihazından dışarı çıkmaz.",
});
