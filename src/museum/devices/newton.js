// 1993: Apple Newton MessagePad. A pen computer: write anywhere, the ink is turned into text, a button bar sits under the screen.
import { handDevice, box, mat, tag } from "../kits/handdevice.js";
import { recognize } from "../kits/strokes.js";
import { tone } from "../kits/sound.js";

const BG = "#a9b59c", FG = "#16200f";
// the printed button bar under the screen: Names, Dates, Extras, Undo, Find, Assist
const BAR = [["Kişiler", "contacts"], ["Tarihler", "calendar"], ["Ekstra", "home"], ["Geri al", "undo"], ["Bul", "find"], ["Yardım", "assist"]];
const bar = {
  h: 30,
  draw(g, W, H) {
    g.fillStyle = BG; g.fillRect(0, 0, W, H); g.fillStyle = FG; g.fillRect(0, 0, W, 1);
    const w = W / BAR.length;
    g.font = "9px Arial"; g.textAlign = "center"; g.textBaseline = "middle";
    BAR.forEach(([n], i) => { g.strokeStyle = FG; g.strokeRect(i * w + 3.5, 4.5, w - 7, H - 9); g.fillText(n, i * w + w / 2, H / 2); });
    g.textAlign = "left";
  },
  pointer(type, x, y, os) {
    if (type !== "down" || os.phase !== "home") return;
    const a = BAR[Math.floor(x / (os.LW / BAR.length))]?.[1];
    tone(1400, 0.02, { vol: 0.02 });
    if (a === "home") os.home();
    else if (a === "undo") { os.app?.undo?.(); }
    else if (a === "find" || a === "assist") os.open(a);
    else if (a) os.open(a);
  },
};
const GUESS = ["merhaba", "müze", "not", "kalem", "yarın", "toplantı", "Newton"];

export default handDevice({
  slab: {
    w: 11.4, h: 18.4, d: 1.9, color: 0x26282a, rough: 0.6, metal: 0.1, sw: 7.2, sh: 11.0, sy: 10.4, r: 0.6, soc: "ARM610", camera: false,
    glass: 0x3a3d3a, offColor: 0x8e9a83, lean: 0.4,
    extra: (body) => {
      const pen = box(0.4, 12, 0.4, mat(0x111111, 0.3, 0.4), 6.0, 9, -0.2, 0.18); tag(pen, { act: "pen" }); body.add(pen);
      body.add(box(9.5, 0.12, 0.1, mat(0x0d0d0d, 0.8), 0, 3.5, 0.97, 0));
    },
  },
  screen: { lw: 240, lh: 336 + 30, scale: 2, size: [7.2, 11.0] },
  os: {
    mono: true, bg: BG, fg: FG, fs: 12, lock: null, status: false, cols: 3, iconSize: 44, keyboard: "hw", stylus: true,
    pad: bar, title: "Ekstralar",
    apps: ["notepad", "contacts", "calendar", "calc", "clock", "sketch", "settings", "find", "assist"],
    names: { notepad: "Not defteri", contacts: "Kişiler", calendar: "Tarihler", calc: "Hesap", clock: "Saat", sketch: "Çizim", settings: "Tercihler", find: "Bul", assist: "Yardımcı" },
    settingsInfo: ["Newton OS 1.0", "MessagePad (ilk model)", "4 adet AAA pil"],
    walls: [BG],
    boot: (g, W, H, p) => { g.fillStyle = BG; g.fillRect(0, 0, W, H); g.fillStyle = FG; g.font = "italic bold 26px Georgia"; g.textAlign = "center"; g.fillText("Newton", W / 2, H / 2); g.font = "10px Arial"; g.fillText("müze kopyası", W / 2, H / 2 + 20); g.textAlign = "left"; },
    bootMs: 1800,
    extraApps: ({ ctx, state, T, R, header, top, LW, LH, fs }) => ({
      notepad: () => {
        const lines = ctx.store.get("newton", ["Kalemle buraya yaz."]);
        let ink = [], cur = null, idle = 0, typing = "";
        const recog = () => {
          if (!ink.length) return;
          const one = ink.length === 1 ? recognize(ink[0]).ch : null;
          const word = one && one.length === 1 && one !== "." && one !== " " && one !== "⌫" ? one : GUESS[(ink.length + Math.round(ink.flat().length / 7)) % GUESS.length];
          lines.push(word); ink = []; ctx.store.set("newton", lines.slice(-14));
          state.recognized = (state.recognized || 0) + 1; tone(1600, 0.03, { vol: 0.03 });
        };
        return {
          draw() {
            const h = header("Not defteri", false);
            for (let y = top + h + fs * 2; y < LH; y += fs * 1.7) { ctx.g.fillStyle = "rgba(22,32,15,0.25)"; ctx.g.fillRect(6, y, LW - 12, 1); }
            lines.slice(-12).forEach((l, i) => T(l, 10, top + h + fs * 1.3 + i * fs * 1.7, { size: fs * 1.05 }));
            if (typing) T(typing + "|", 10, top + h + fs * 1.3 + Math.min(12, lines.length) * fs * 1.7);
            ctx.g.strokeStyle = FG; ctx.g.lineWidth = 1.6; ctx.g.lineCap = "round";
            [...ink, ...(cur ? [cur] : [])].forEach((s) => { ctx.g.beginPath(); s.forEach(([x, y], i) => (i ? ctx.g.lineTo(x, y) : ctx.g.moveTo(x, y))); ctx.g.stroke(); });
            ctx.g.lineWidth = 1;
            if (!cur && ink.length && performance.now() - idle > 1000) recog();
          },
          tap(x, y) { cur = [[x, y]]; },
          move(x, y) { if (cur) cur.push([x, y]); },
          up() { if (cur && cur.length > 1) { ink.push(cur); state.drew = true; } cur = null; idle = performance.now(); },
          key(k) {
            if (k.key === "Enter") { if (typing) { lines.push(typing); ctx.store.set("newton", lines.slice(-14)); typing = ""; state.recognized = (state.recognized || 0) + 1; } return true; }
            if (k.key === "Backspace") { typing = typing.slice(0, -1); return true; }
            if (k.key.length === 1) { typing += k.key; state.typed += k.key; return true; }
            return false;
          },
          undo() { if (ink.length) ink.pop(); else if (lines.length > 1) { lines.pop(); ctx.store.set("newton", lines); } state.undid = true; },
        };
      },
      find: () => ({
        draw() {
          const h = header("Bul");
          T("Tüm notlarda ara (temsilî):", 10, top + h + fs * 1.4);
          (ctx.store.get("newton", []) || []).slice(-6).forEach((l, i) => T("• " + l, 14, top + h + fs * (3 + i * 1.5)));
        },
      }),
      assist: () => ({
        draw() {
          const h = header("Yardımcı");
          ["Newton'a 'yarın Ayşe ile öğle yemeği'", "yazıp Yardımcı'ya basınca takvime", "randevu eklemeye çalışırdı.", "", "Bu simülasyonda bilgi kartıdır."].forEach((l, i) => T(l, 10, top + h + fs * (1.4 + i * 1.4), { size: fs * 0.9 }));
        },
      }),
    }),
  },
  swaps: {
    "battery": [
      {
        "id": "aaa",
        "name": "4 adet AAA pil",
        "t": "Fabrika durumu: market pilleri."
      },
      {
        "id": "nicd",
        "name": "Şarj edilebilir NiCd pil paketi",
        "t": "Apple'ın ayrıca sattığı şarjlı paket: pil almak gerekmez, cihazda şarj olur.",
        "info": [
          "4 adet AAA pil",
          "Şarj edilebilir NiCd pil paketi"
        ]
      }
    ]
  },
  tour: {
    soc: { name: "ARM 610, 20 MHz", t: "Apple, Acorn ve VLSI ortaklığıyla kurulan ARM'ın ilk büyük ürünlerinden biri. Bugün telefonların neredeyse hepsi ARM tabanlıdır.", like: "Bugünkü telefon yongalarının dedesi." },
    ram: { name: "Bellek: 640 KB", t: "El yazısı tanıma bu kadar küçük bellekle zorlanıyordu.", like: "Dar masa." },
    storage: { name: "ROM 4 MB + PCMCIA yuvası", t: "Ek bellek ve modem kartları takılabiliyordu.", like: "Kitaplık ve ek raf." },
    battery: { name: "4 × AAA pil", t: "Şarjlı paket de satılıyordu.", like: "Kalem pil." },
    radio: { name: "Kızılötesi bağlantı", t: "İki Newton yan yana konunca kızılötesiyle not alışverişi yapabiliyordu.", like: "Işıkla fısıldaşmak." },
  },
  tourOrder: ["soc", "ram", "storage", "battery", "radio"],
  views: { genel: { pos: [16, 20, 30], target: [0, 8, 0] }, ekran: { pos: [0, 12, 16], target: [0, 9.5, 1] } },
  homeHint: "Ekranın altındaki şeritte <b>Ekstra</b>'ya dokun.",
  bootHint: "Açılış kısa sürer: Newton uyku modundan uyanır.",
  special: [["Ekstra", "Home"], ["⌫", "Backspace"], ["↵", "Enter"]],
  lessons: [
    { title: "El yazısı tanıma", steps: [
      { t: "<b>Not defteri</b>'ni aç.", check: (S) => S.opened.includes("notepad"), doIt: (os) => os.open("notepad") },
      { t: "Fareyle bir sözcük yaz ve bir saniye bekle: Newton mürekkebi yazıya çevirir.", check: (S) => (S.recognized || 0) >= 1, doIt: (os) => { if (os.appName !== "notepad") os.open("notepad"); os.typeText("merhaba"); os.app.key({ key: "Enter" }); }, why: "Newton, serbest el yazısını tanımaya çalışan ilk yaygın cihazlardandı. 1993'te tanıma sık yanılıyordu; bu, cihazın ününü zedeledi. Palm üç yıl sonra tersini yaptı: insana kolay bir alfabe öğretti. Not: bu simülasyon gerçek tanıma yapmaz; tek çizgilik harfleri tanır, uzun yazıyı tahminî bir sözcüğe çevirir." },
      { t: "Alttaki şeritte <b>Geri al</b>'a dokun: son satır geri alınır.", check: (S) => S.undid, doIt: (os) => { if (os.appName !== "notepad") os.open("notepad"); os.app.undo(); } },
    ] },
  ],
  simNote: "Görsel simülasyon: Newton'ın not defteri, alt şerit (Kişiler, Tarihler, Ekstra, Geri al, Bul, Yardım) yeniden çizildi. El yazısı tanıma temsilîdir: tek çizgilik harfler tanınır, uzun yazı tahminî bir sözcüğe çevrilir. Apple logosu ve özgün simgeler kullanılmadı.",
});
