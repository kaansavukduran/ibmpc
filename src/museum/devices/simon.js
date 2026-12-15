// 1994: IBM Simon Personal Communicator. A mobile phone with a monochrome touch screen, apps and a stylus.
import { handDevice, box, mat, tag, cyl } from "../kits/handdevice.js";
import { tone } from "../kits/sound.js";

const BG = "#b4bfa6", FG = "#16210f";

export default handDevice({
  slab: {
    w: 6.4, h: 20, d: 3.8, color: 0x202020, rough: 0.7, metal: 0.05, sw: 3.7, sh: 6.8, sy: 11.4, r: 0.9, soc: "Vadem", camera: false,
    glass: 0x2c2c2c, offColor: 0x8c977f, lean: 0.25,
    extra: (body) => {
      // earpiece grille and microphone; a short antenna
      for (let i = 0; i < 5; i++) body.add(box(2.2, 0.12, 0.1, mat(0x0a0a0a, 0.8), 0, 17.4 + i * 0.35, 1.9, 0));
      body.add(box(1.4, 0.3, 0.1, mat(0x0a0a0a, 0.8), 0, 2.2, 1.9, 0.05));
      const ant = cyl(0.25, 4, mat(0x111111, 0.5), 12, 2.4, 22, 1.0); body.add(ant); // on the front shell's top, clear of the back cover
      const pen = box(0.3, 9, 0.3, mat(0x444444, 0.4, 0.4), 3.4, 9, -0.6, 0.12); tag(pen, { act: "pen" }); body.add(pen);
    },
  },
  screen: { lw: 160, lh: 293, scale: 2, size: [3.7, 6.8] },
  os: {
    mono: true, bg: BG, fg: FG, fs: 10, lock: null, cols: 3, iconSize: 34, keyboard: "screen", carrier: "AT",
    apps: ["phone", "contacts", "calendar", "notes", "mail", "fax", "sketch", "calc", "clock", "settings"],
    names: { phone: "Telefon", contacts: "Rehber", calendar: "Takvim", notes: "Not", mail: "E-posta", fax: "Faks", sketch: "Çizim", calc: "Hesap", clock: "Dünya saati", settings: "Ayarlar" },
    settingsInfo: ["Simon, IBM ve BellSouth, 1994", "Ekran: 160×293, tek renk", "Pil: yaklaşık 1 saat konuşma"],
    walls: [BG],
    stylus: true,
    boot: (g, W, H, p) => { g.fillStyle = BG; g.fillRect(0, 0, W, H); g.fillStyle = FG; g.font = "bold 22px Arial"; g.textAlign = "center"; g.fillText("Simon", W / 2, H / 2 - 10); g.font = "9px Arial"; g.fillText("Kişisel İletişimci", W / 2, H / 2 + 8); g.fillRect(W * 0.2, H * 0.66, W * 0.6 * p, 4); g.strokeStyle = FG; g.strokeRect(W * 0.2 - 0.5, H * 0.66 - 0.5, W * 0.6 + 1, 5); g.textAlign = "left"; },
    bootMs: 2200,
    extraApps: ({ ctx, state, T, R, header, top, LW, LH, fs }) => ({
      fax: () => {
        let t0 = 0;
        const note = ctx.store.get("not", "") || "(Not boş: önce Not'a bir şey yaz)";
        return {
          draw() {
            const h = header("Faks");
            T("Gönderilecek belge:", 8, top + h + fs, { b: true });
            ctx.g.strokeStyle = FG; ctx.g.strokeRect(8.5, top + h + fs * 2 + 0.5, LW - 17, LH * 0.35);
            ctx.g.font = `${fs * 0.9}px Arial`;
            T(note.slice(0, 120), 14, top + h + fs * 3, { size: fs * 0.9 });
            const by = LH - fs * 4;
            if (!t0) { ctx.g.strokeRect(LW / 2 - 40.5, by + 0.5, 80, fs * 2.4); T("Gönder", LW / 2, by + fs * 1.2, { a: "center", b: true }); return; }
            const p = Math.min(1, (performance.now() - t0) / 4000);
            T(p < 1 ? `Gönderiliyor... %${Math.round(p * 100)}` : "Faks gitti ✓", LW / 2, by + fs * 1.2, { a: "center", b: true });
            if (p < 1 && Math.random() < 0.3) tone(1100 + Math.random() * 1000, 0.03, { type: "square", vol: 0.015 });
            if (p >= 1) state.faxed = true;
          },
          tap(x, y) { if (y > LH - fs * 4.5 && !t0) { t0 = performance.now(); tone(2100, 0.4, { vol: 0.03 }); } },
        };
      },
    }),
  },
  tour: {
    soc: { name: "İşlemci: 16 MHz, x86 uyumlu (Vadem)", t: "İçinde DOS'a benzeyen bir işletim sistemi ve üstünde dokunmatik bir arayüz vardı.", like: "Ceplik PC beyni." },
    ram: { name: "Bellek: 1 MB", t: "Uygulamalar ve veriler için. Bugünün telefonlarının binde birinden az.", like: "Küçük masa." },
    storage: { name: "Flash: 1 MB", t: "Notlar, rehber ve takvim burada.", like: "Çekmece." },
    battery: { name: "NiCd pil", t: "Yaklaşık 1 saat konuşma, 8-12 saat bekleme.", like: "Küçük depo." },
    radio: { name: "Analog hücresel radyo (AMPS)", t: "Ses analog gidiyordu; faks ve e-posta için içinde bir modem vardı.", like: "Kulak ve ağız." },
  },
  tourOrder: ["soc", "ram", "storage", "battery", "radio"],
  views: { genel: { pos: [14, 20, 28], target: [0, 9, 0] }, ekran: { pos: [0, 12.5, 12], target: [0, 11.5, 1] } },
  homeHint: "Herhangi bir uygulamada üstteki <b>◀</b>'ye dokun ya da alttaki Ana ekran düğmesine bas.",
  bootHint: "Açılışı izle: Simon ana menüsüyle açılır.",
  lessons: [
    { title: "Faks göndermek", steps: [
      { t: "Önce <b>Not</b>'a kısa bir şey yazıp <b>Kaydet</b>'e dokun.", check: (S) => S.saved, doIt: (os) => { os.open("notes"); os.typeText("Toplanti 15:00"); os.app.tap(9999, 20); } },
      { t: "Ana menüye dön, <b>Faks</b>'ı aç ve <b>Gönder</b>'e dokun.", check: (S) => S.faxed, doIt: (os) => { os.open("fax"); os.app.tap(80, 280); }, why: "1994'te e-posta herkeste yoktu ama faks her ofisteydi. Simon telefon hattından faks gönderebiliyordu: 'akıllı telefon' fikrinin ilk adımı, birden çok iletişim yolunu tek cihazda toplamaktı." },
    ] },
  ],
  simNote: "Görsel simülasyon: Simon'un tek renkli dokunmatik menüsü, telefon, rehber, not, faks ve kalemle çizim uygulamaları yeniden çizildi. IBM logosu ve özgün simgeler kullanılmadı.",
});
